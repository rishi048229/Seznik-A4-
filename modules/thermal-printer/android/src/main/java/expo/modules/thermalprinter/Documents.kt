package expo.modules.thermalprinter

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapRegionDecoder
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.pdf.PdfRenderer
import android.media.ExifInterface
import android.net.Uri
import android.os.ParcelFileDescriptor
import java.io.File
import java.io.InputStream

/** A PDF or an image the printer can turn into pages. */
sealed class Doc : AutoCloseable {
  /** A PdfRenderer is not thread-safe: use it from one thread at a time. */
  class Pdf(val renderer: PdfRenderer) : Doc() {
    override fun close() = renderer.close()
  }

  class Image(
    private val open: () -> InputStream,
    /** Size as stored in the file, before EXIF rotation. */
    val rawWidth: Int,
    val rawHeight: Int,
    /** Clockwise degrees from EXIF that make the photo upright. */
    val rotation: Int
  ) : Doc() {
    val width get() = if (rotation % 180 == 0) rawWidth else rawHeight
    val height get() = if (rotation % 180 == 0) rawHeight else rawWidth

    fun stream(): InputStream = open()

    /** Decodes the whole image upright, at least `minShortSide` pixels on its short side when possible. */
    fun decodeUpright(minLongSide: Int): Bitmap {
      var sample = 1
      val long = maxOf(rawWidth, rawHeight)
      while (long / (sample * 2) >= minLongSide) sample *= 2
      val options = BitmapFactory.Options().apply {
        inSampleSize = sample
        inMutable = true
      }
      val decoded = stream().use { BitmapFactory.decodeStream(it, null, options) }
        ?: throw IllegalArgumentException("Could not read that image.")
      if (rotation == 0) return decoded
      val matrix = Matrix().apply { postRotate(rotation.toFloat()) }
      val upright = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
      if (upright !== decoded) decoded.recycle()
      return upright
    }

    /** A region decoder over the stored (not rotated) pixels. */
    @Suppress("DEPRECATION")
    fun regionDecoder(): BitmapRegionDecoder =
      stream().use { BitmapRegionDecoder.newInstance(it, false) }
        ?: throw IllegalArgumentException("Could not read that image.")

    override fun close() {}
  }

  val pageCount: Int
    get() = when (this) {
      is Pdf -> renderer.pageCount
      is Image -> 1
    }

  companion object {
    fun open(context: Context, uri: String): Doc {
      val parsed = Uri.parse(uri)
      if (parsed.scheme == "content") {
        val resolver = context.contentResolver
        val isPdf = resolver.openInputStream(parsed)?.use { hasPdfHeader(it) } ?: false
        if (isPdf) {
          val descriptor = resolver.openFileDescriptor(parsed, "r")
            ?: throw IllegalArgumentException("Could not open the file.")
          return pdf(descriptor)
        }
        return image({ resolver.openInputStream(parsed) ?: throw IllegalArgumentException("Could not open the file.") })
      }
      val path = when (parsed.scheme) {
        "file" -> parsed.path
        null -> uri
        else -> null
      } ?: throw IllegalArgumentException("Preview the page first so it becomes an image or PDF the printer can send.")
      val file = File(path)
      if (!file.exists()) {
        throw IllegalArgumentException("The file is no longer on this phone. Pick it again.")
      }
      if (file.extension.equals("pdf", true) || file.inputStream().use { hasPdfHeader(it) }) {
        return pdf(ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY))
      }
      return image({ file.inputStream() })
    }

    private fun pdf(descriptor: ParcelFileDescriptor): Doc {
      return try {
        Pdf(PdfRenderer(descriptor))
      } catch (error: Exception) {
        descriptor.close()
        throw IllegalArgumentException("This PDF could not be opened. It may be password protected or damaged.")
      }
    }

    private fun image(open: () -> InputStream): Doc {
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      open().use { BitmapFactory.decodeStream(it, null, bounds) }
      if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
        throw IllegalArgumentException("Could not read that file. Preview it so it becomes an image or PDF first.")
      }
      val rotation = try {
        open().use { stream ->
          when (ExifInterface(stream).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90
            ExifInterface.ORIENTATION_ROTATE_180 -> 180
            ExifInterface.ORIENTATION_ROTATE_270 -> 270
            else -> 0
          }
        }
      } catch (_: Exception) {
        0
      }
      return Image(open, bounds.outWidth, bounds.outHeight, rotation)
    }

    private fun hasPdfHeader(stream: InputStream): Boolean {
      val buffer = ByteArray(5)
      var read = 0
      while (read < 5) {
        val n = stream.read(buffer, read, 5 - read)
        if (n < 0) break
        read += n
      }
      return read == 5 && buffer.decodeToString() == "%PDF-"
    }
  }
}

/** Page indexes for "all", "2", "1-3, 5". */
fun pageIndexes(count: Int, range: String): List<Int> {
  val text = range.trim().lowercase()
  if (text.isEmpty() || text == "all") return (0 until count).toList()
  val pages = mutableListOf<Int>()
  text.split(",").forEach { part ->
    val piece = part.trim()
    if (piece.contains("-")) {
      val bounds = piece.split("-")
      val start = bounds.getOrNull(0)?.trim()?.toIntOrNull()
      val end = bounds.getOrNull(1)?.trim()?.toIntOrNull()
      if (start != null && end != null) {
        for (number in start..end) if (number in 1..count) pages.add(number - 1)
      }
    } else {
      val number = piece.toIntOrNull()
      if (number != null && number in 1..count) pages.add(number - 1)
    }
  }
  return pages.distinct()
}

/**
 * Renders one page of a document at `width` pixels across (after an optional 90° turn),
 * on white, mirrored if asked.
 *
 * With `dotsPerMm` > 0, a PDF page at most 8 mm wider than the head (A4: 210 mm on the 208 mm
 * head) prints at true size, centred: the 1 mm a side beyond the head is cropped (always inside
 * the page margins) and an A4 page is exactly 297 mm long. Wider pages and images fit the width.
 */
fun renderPage(doc: Doc, index: Int, width: Int, landscape: Boolean, mirrored: Boolean, dotsPerMm: Float = 0f): Bitmap {
  var trueSize = false
  val page = when (doc) {
    is Doc.Pdf -> doc.renderer.openPage(index).use { page ->
      val across = if (landscape) page.height else page.width
      val actual = dotsPerMm * 25.4f / 72f // dots per PDF point
      trueSize = dotsPerMm > 0f && across * actual - width <= 8 * dotsPerMm
      val scale = if (trueSize) actual else width / across.toFloat()
      val bitmap = Bitmap.createBitmap(
        Math.round(page.width * scale).coerceAtLeast(1),
        Math.round(page.height * scale).coerceAtLeast(1),
        Bitmap.Config.ARGB_8888
      )
      bitmap.eraseColor(Color.WHITE)
      page.render(bitmap, null, Matrix().apply { setScale(scale, scale) }, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
      bitmap
    }
    is Doc.Image -> doc.decodeUpright(width)
  }
  val turned = A80Printer.transform(page, mirrored, landscape)
  return if (trueSize) centreOnWidth(turned, width) else fitWidth(turned, width)
}

/** Exactly `width` wide, centred: crops both sides evenly (or pads with white). Height unchanged. */
fun centreOnWidth(source: Bitmap, width: Int): Bitmap {
  if (source.width == width && source.isMutable && !source.hasAlpha()) return source
  val out = Bitmap.createBitmap(width, source.height, Bitmap.Config.ARGB_8888)
  out.eraseColor(Color.WHITE)
  Canvas(out).drawBitmap(source, (width - source.width) / 2f, 0f, null)
  out.setHasAlpha(false)
  if (out !== source) source.recycle()
  return out
}

/** Scales to exactly `width` pixels wide on an opaque white background. */
fun fitWidth(source: Bitmap, width: Int): Bitmap {
  if (source.width == width && source.isMutable && !source.hasAlpha()) return source
  val scale = width / source.width.toFloat()
  val height = (source.height * scale).toInt().coerceAtLeast(1)
  val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
  out.eraseColor(Color.WHITE)
  Canvas(out).drawBitmap(source, Matrix().apply { setScale(scale, scale) }, Paint(Paint.FILTER_BITMAP_FLAG))
  out.setHasAlpha(false)
  if (out !== source) source.recycle()
  return out
}

/** Turns a page into what the thermal head prints: pure black and white dots. */
object Dots {
  private const val BLACK = 0xFF000000.toInt()
  private const val WHITE = 0xFFFFFFFF.toInt()

  private fun luminance(color: Int): Float {
    val a = (color ushr 24) and 0xFF
    val r = (color shr 16) and 0xFF
    val g = (color shr 8) and 0xFF
    val b = color and 0xFF
    val lum = 0.299f * r + 0.587f * g + 0.114f * b
    // Transparent pixels count as paper.
    return lum * a / 255f + 255f * (1f - a / 255f)
  }

  /** Sharp edges for text and line art: dark below the threshold. */
  fun threshold(bitmap: Bitmap, threshold: Int) {
    val w = bitmap.width
    val row = IntArray(w)
    for (y in 0 until bitmap.height) {
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      for (x in 0 until w) row[x] = if (luminance(row[x]) < threshold) BLACK else WHITE
      bitmap.setPixels(row, 0, w, 0, y, w, 1)
    }
    bitmap.setHasAlpha(false)
  }

  /**
   * Floyd–Steinberg dithering for photos. `darker` shifts the result: positive values
   * print darker. Works a row at a time so it needs almost no extra memory.
   */
  fun dither(bitmap: Bitmap, darker: Int) {
    val w = bitmap.width
    val row = IntArray(w)
    var current = FloatArray(w + 2)
    var next = FloatArray(w + 2)
    for (y in 0 until bitmap.height) {
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      next.fill(0f)
      for (x in 0 until w) {
        val value = luminance(row[x]) - darker + current[x + 1]
        val black = value < 128f
        val error = value - (if (black) 0f else 255f)
        row[x] = if (black) BLACK else WHITE
        current[x + 2] += error * 7f / 16f
        next[x] += error * 3f / 16f
        next[x + 1] += error * 5f / 16f
        next[x + 2] += error / 16f
      }
      bitmap.setPixels(row, 0, w, 0, y, w, 1)
      val swap = current
      current = next
      next = swap
    }
    bitmap.setHasAlpha(false)
  }

  /** Applies the job's look. Text pages are left grey; the SDK applies the threshold itself. */
  fun prepareForPrint(bitmap: Bitmap, dither: Boolean, threshold: Int): Bitmap {
    val page = if (bitmap.isMutable) bitmap else bitmap.copy(Bitmap.Config.ARGB_8888, true).also { bitmap.recycle() }
    if (dither) dither(page, threshold - 128)
    return page
  }

  /** What the preview shows: exactly the dots that will print. */
  fun prepareForPreview(bitmap: Bitmap, dither: Boolean, threshold: Int): Bitmap {
    val page = if (bitmap.isMutable) bitmap else bitmap.copy(Bitmap.Config.ARGB_8888, true).also { bitmap.recycle() }
    if (dither) dither(page, threshold - 128) else threshold(page, threshold)
    return page
  }
}

/** Region of the stored image, clamped, that maps onto a rectangle of the upright image. */
fun Doc.Image.storedRect(left: Float, top: Float, right: Float, bottom: Float): Rect {
  // Map an upright-space rectangle back to stored pixels.
  val (l, t, r, b) = when (rotation) {
    90 -> listOf(top, rawHeight - right, bottom, rawHeight - left)
    180 -> listOf(rawWidth - right, rawHeight - bottom, rawWidth - left, rawHeight - top)
    270 -> listOf(rawWidth - bottom, left, rawWidth - top, right)
    else -> listOf(left, top, right, bottom)
  }
  return Rect(
    l.toInt().coerceIn(0, rawWidth),
    t.toInt().coerceIn(0, rawHeight),
    kotlin.math.ceil(r).toInt().coerceIn(0, rawWidth),
    kotlin.math.ceil(b).toInt().coerceIn(0, rawHeight)
  )
}

/** Matrix from stored image pixels to upright image pixels. */
fun Doc.Image.uprightMatrix(): Matrix = Matrix().apply {
  when (rotation) {
    90 -> { postRotate(90f); postTranslate(rawHeight.toFloat(), 0f) }
    180 -> { postRotate(180f); postTranslate(rawWidth.toFloat(), rawHeight.toFloat()) }
    270 -> { postRotate(270f); postTranslate(0f, rawWidth.toFloat()) }
  }
}
