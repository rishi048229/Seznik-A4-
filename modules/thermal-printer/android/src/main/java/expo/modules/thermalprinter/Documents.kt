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

    /**
     * Decodes the whole image upright, keeping about `width` pixels across the paper (its height when it
     * prints sideways). Going by the long side made tall screenshots a few hundred pixels wide: unreadable.
     */
    fun decodeUpright(width: Int, sideways: Boolean): Bitmap {
      val across = if (sideways) this.height else this.width
      var sample = 1
      while (across / (sample * 2) >= width * 3 / 4) sample *= 2
      while ((rawWidth / sample).toLong() * (rawHeight / sample) > MAX_DECODED_PIXELS) sample *= 2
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
    /** 96 MB once decoded: more risks running out of memory on a budget phone. */
    private const val MAX_DECODED_PIXELS = 24_000_000L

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

/** Page indexes for "all", "2", "1-3, 5", "4-" (to the end). Same rules as pagesInRange in src/lib/printer/settings.ts. */
fun pageIndexes(count: Int, range: String): List<Int> {
  val text = range.trim().lowercase()
  if (text.isEmpty() || text == "all") return (0 until count).toList()
  val pages = mutableListOf<Int>()
  text.split(",").forEach { part ->
    val piece = part.trim()
    if (piece.contains("-")) {
      val bounds = piece.split("-")
      val from = bounds[0].trim()
      val to = bounds[1].trim()
      val start = if (from.isEmpty()) 1 else from.toIntOrNull()
      val end = if (to.isEmpty()) count else to.toIntOrNull()
      if (bounds.size == 2 && start != null && end != null && (from.isNotEmpty() || to.isNotEmpty())) {
        // Clamped to the file first, so "1-999999999" does not count to a billion.
        for (number in maxOf(1, minOf(start, end))..minOf(count, maxOf(start, end))) pages.add(number - 1)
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
 *
 * With `maxHeight` > 0 (one A4 sheet), a longer page is shrunk onto that sheet and centred. Strips
 * more than two sheets long (till rolls, scrolling screenshots) would become unreadable, so they keep
 * the full width and run on.
 */
fun renderPage(
  doc: Doc,
  index: Int,
  width: Int,
  landscape: Boolean,
  mirrored: Boolean,
  dotsPerMm: Float = 0f,
  maxHeight: Int = 0
): Bitmap {
  var trueSize = false
  val page = when (doc) {
    is Doc.Pdf -> doc.renderer.openPage(index).use { page ->
      val across = if (landscape) page.height else page.width
      val along = if (landscape) page.width else page.height
      val actual = dotsPerMm * 25.4f / 72f // dots per PDF point
      trueSize = dotsPerMm > 0f && across * actual - width <= 8 * dotsPerMm
      val full = if (trueSize) actual else width / across.toFloat()
      val shrink = sheetShrink(along * full, maxHeight)
      if (shrink < 1f) trueSize = true // narrower than the head now: centre it, do not stretch it back
      val scale = full * shrink
      val bitmap = Bitmap.createBitmap(
        Math.round(page.width * scale).coerceAtLeast(1),
        Math.round(page.height * scale).coerceAtLeast(1),
        Bitmap.Config.ARGB_8888
      )
      bitmap.eraseColor(Color.WHITE)
      page.render(bitmap, null, Matrix().apply { setScale(scale, scale) }, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
      bitmap
    }
    is Doc.Image -> doc.decodeUpright(width, landscape)
  }
  val turned = A80Printer.transform(page, mirrored, landscape)
  if (trueSize) return centreOnWidth(turned, width)
  val shrink = sheetShrink(turned.height * (width / turned.width.toFloat()), maxHeight)
  return if (shrink < 1f) fitSheet(turned, width, maxHeight) else fitWidth(turned, width)
}

/** How a page is placed on the paper. Mirrors PlaceOptions in src/lib/printer/paper.ts. */
class PaperPlace(
  val sheets: Boolean,
  /** Length of one sheet: A4 297, Letter 279, Legal 355. */
  val sheetMm: Float,
  /** "a4", "fit" or "custom" (roll only). */
  val rollLength: String,
  val rollMm: Float,
  val topMm: Float,
  val leftMm: Float,
  val lengthPct: Float,
  /** Plans and posters are joined together: never shrink them, cut the empty end instead. */
  val keepScale: Boolean
)

private const val SHEET_END_MM = 4f
/** Blank paper left for the printer to find the edge in. The page is sent this long however short it is: when a short label ended half way down and the edge was missed once, the next copy landed on the same sheet. */
private const val SHEET_TAIL_MM = 10f
private const val FIT_TAIL_MM = 5f

/** First and last rows with anything on them, or null for a blank page. */
private fun inkRows(page: Bitmap): Pair<Int, Int>? {
  val row = IntArray(page.width)
  fun hasInk(y: Int): Boolean {
    page.getPixels(row, 0, page.width, 0, y, page.width, 1)
    // Very light greys never print (the highest threshold is 172).
    return row.any { Color.alpha(it) > 8 && (Color.red(it) * 3 + Color.green(it) * 6 + Color.blue(it)) < 2450 }
  }
  val first = (0 until page.height).firstOrNull { hasInk(it) } ?: return null
  val last = (page.height - 1 downTo first).first { hasInk(it) }
  return Pair(first, last)
}

/**
 * Puts a rendered page on the paper: the same rules as `placePage` in src/lib/printer/paper.ts (keep the two the same).
 * With `showSheet`, the result is as tall as the whole sheet, for the preview.
 */
fun placeOnPaper(page: Bitmap, place: PaperPlace, dotsPerMm: Float, showSheet: Boolean = false): Bitmap {
  val stretch = place.lengthPct / 100f
  val plainRoll = !place.sheets && (place.keepScale || place.rollLength == "a4")
  if (plainRoll && stretch == 1f && place.leftMm == 0f) return page
  val ink = if (plainRoll) null else inkRows(page)
  val first = (ink?.first ?: 0) * stretch
  val last = if (ink == null) 0f else (ink.second + 1) * stretch
  val full = Math.round(page.height * stretch).coerceAtLeast(1)
  var y = 0f
  var shrink = 1f
  var height = full
  if (place.sheets) {
    val max = Math.round((place.sheetMm - SHEET_END_MM) * dotsPerMm)
    y = maxOf(-first, place.topMm * dotsPerMm)
    val end = last + y
    if (end > max && !place.keepScale) shrink = max / end
    height = Math.ceil((end * shrink).toDouble()).toInt().coerceAtLeast(Math.round((place.sheetMm - SHEET_TAIL_MM) * dotsPerMm)).coerceAtMost(max)
  } else if (!plainRoll && place.rollLength == "fit") {
    height = Math.ceil((last + FIT_TAIL_MM * dotsPerMm).toDouble()).toInt().coerceAtLeast(Math.round(10 * dotsPerMm)).coerceAtMost(full)
  } else if (!plainRoll) {
    height = Math.round(place.rollMm * dotsPerMm).coerceAtLeast(1)
    if (last > height) shrink = height / last
  }
  val x = place.leftMm * dotsPerMm + page.width * (1 - shrink) / 2f
  val outHeight = if (place.sheets && showSheet) Math.round(place.sheetMm * dotsPerMm) else height
  val out = Bitmap.createBitmap(page.width, outHeight, Bitmap.Config.ARGB_8888)
  out.eraseColor(Color.WHITE)
  val canvas = Canvas(out)
  canvas.clipRect(0, 0, page.width, height)
  canvas.drawBitmap(
    page,
    Matrix().apply {
      setScale(shrink, shrink * stretch)
      postTranslate(x, y * shrink)
    },
    Paint(Paint.FILTER_BITMAP_FLAG)
  )
  out.setHasAlpha(false)
  page.recycle()
  return out
}

/** How much a page `length` dots long must shrink to fit on one sheet of `maxHeight` (1 = not at all). */
fun sheetShrink(length: Float, maxHeight: Int): Float =
  if (maxHeight <= 0 || length <= maxHeight + 1f || length > maxHeight * 2f) 1f else maxHeight / length

/** The whole picture on one sheet of `width` x `height` dots: as tall as the sheet, centred across. */
fun fitSheet(source: Bitmap, width: Int, height: Int): Bitmap {
  val scale = height / source.height.toFloat()
  val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
  out.eraseColor(Color.WHITE)
  val matrix = Matrix().apply {
    setScale(scale, scale)
    postTranslate((width - source.width * scale) / 2f, 0f)
  }
  Canvas(out).drawBitmap(source, matrix, Paint(Paint.FILTER_BITMAP_FLAG))
  out.setHasAlpha(false)
  source.recycle()
  return out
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
  private const val FAINT_BLOCK = 16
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

  /**
   * Grey and gold words on white paper are lighter than the threshold and would vanish: they are made black. A tinted
   * area is left alone, or the words on it would drown, so only marks with mostly white paper around them count. The
   * website does the same (keepFaintText in A4 web/src/lib/printer/encode.ts).
   */
  fun keepFaintText(bitmap: Bitmap, threshold: Int) {
    val limit = minOf(threshold + 72, 215)
    val w = bitmap.width
    val h = bitmap.height
    val cols = (w + FAINT_BLOCK - 1) / FAINT_BLOCK
    val rows = (h + FAINT_BLOCK - 1) / FAINT_BLOCK
    val sums = FloatArray(cols * rows)
    val row = IntArray(w)
    for (y in 0 until h) {
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      val at = y / FAINT_BLOCK * cols
      for (x in 0 until w) sums[at + x / FAINT_BLOCK] += if (row[x] == WHITE) 255f else luminance(row[x])
    }
    val open = BooleanArray(cols * rows)
    for (r in 0 until rows) for (c in 0 until cols) {
      var sum = 0f
      var count = 0
      for (rr in maxOf(0, r - 1)..minOf(rows - 1, r + 1)) for (cc in maxOf(0, c - 1)..minOf(cols - 1, c + 1)) {
        sum += sums[rr * cols + cc]
        count += minOf(FAINT_BLOCK, w - cc * FAINT_BLOCK) * minOf(FAINT_BLOCK, h - rr * FAINT_BLOCK)
      }
      open[r * cols + c] = sum / count > 222f
    }
    // Which dots print anyway, for the rows around the one being looked at (read before any of them is changed).
    val reach = if (w > 2000) 3 else 2
    val dark = Array(reach * 2 + 1) { BooleanArray(w) }
    fun readDark(y: Int) {
      val into = dark[y % dark.size]
      if (y >= h) return into.fill(false)
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      for (x in 0 until w) into[x] = row[x] != WHITE && luminance(row[x]) < threshold
    }
    for (y in 0 until reach) readDark(y)
    for (y in 0 until h) {
      readDark(y + reach)
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      val at = y / FAINT_BLOCK * cols
      var changed = false
      for (x in 0 until w) {
        if (row[x] == WHITE || !open[at + x / FAINT_BLOCK]) continue
        if (luminance(row[x]) < limit) {
          // The soft edge of a black letter is not a faint word: blackened too, every letter came out fat and smudged.
          val from = maxOf(0, x - reach)
          val to = minOf(w - 1, x + reach)
          if (dark.any { line -> (from..to).any { line[it] } }) continue
          row[x] = BLACK
          changed = true
        }
      }
      if (changed) bitmap.setPixels(row, 0, w, 0, y, w, 1)
    }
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
   * print darker, but less and less towards white, and white paper gets no dots at all. The website
   * does the same (A4 web/src/lib/printer/encode.ts). Works a row at a time so it needs almost no extra memory.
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
        val lum = luminance(row[x])
        if (lum >= 250f) {
          row[x] = WHITE
          continue
        }
        val value = lum - darker * minOf(1f, (255f - lum) / 64f) + current[x + 1]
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

  /**
   * Heat for this page, lowered where a lot of it is black. A wide black area at high heat draws the most power the
   * head can take, and a printer whose battery is not full may switch off in the middle of it. Looks at the blackest
   * 8 mm of the page.
   */
  fun safeDensity(bitmap: Bitmap, threshold: Int, density: Int): Int {
    if (density <= 6) return density
    val w = bitmap.width
    val row = IntArray(w)
    val band = IntArray(64)
    var sum = 0
    var most = 0
    for (y in 0 until bitmap.height) {
      bitmap.getPixels(row, 0, w, 0, y, w, 1)
      val black = row.count { it != WHITE && luminance(it) < threshold }
      sum += black - band[y % 64]
      band[y % 64] = black
      if (sum > most) most = sum
    }
    val share = most / (w * 64f)
    return when {
      share > 0.7f -> minOf(density, 6)
      share > 0.4f -> minOf(density, 8)
      else -> density
    }
  }

  /** Applies the job's look. Text pages are left grey; the SDK applies the threshold itself. */
  fun prepareForPrint(bitmap: Bitmap, dither: Boolean, threshold: Int, faint: Boolean): Bitmap {
    val page = if (bitmap.isMutable) bitmap else bitmap.copy(Bitmap.Config.ARGB_8888, true).also { bitmap.recycle() }
    if (dither) dither(page, threshold - 128) else if (faint) keepFaintText(page, threshold)
    return page
  }

  /** What the preview shows: exactly the dots that will print. */
  fun prepareForPreview(bitmap: Bitmap, dither: Boolean, threshold: Int, faint: Boolean): Bitmap {
    val page = if (bitmap.isMutable) bitmap else bitmap.copy(Bitmap.Config.ARGB_8888, true).also { bitmap.recycle() }
    if (dither) {
      dither(page, threshold - 128)
    } else {
      if (faint) keepFaintText(page, threshold)
      threshold(page, threshold)
    }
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
