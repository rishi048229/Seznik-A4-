package expo.modules.thermalprinter

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenter
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class OcrOptionsRecord : Record {
  /** "latin" or "devanagari" (Devanagari also reads English). */
  @Field val script: String = "latin"
  @Field val page: Int = 0
}

class ScanOptionsRecord : Record {
  @Field val pageLimit: Int = 20
  @Field val gallery: Boolean = true
}

class CutoutOptionsRecord : Record {
  /** "#RRGGBB" or "transparent". */
  @Field val background: String = "transparent"
  @Field val page: Int = 0
}

class StencilOptionsRecord : Record {
  /** "lines" (pencil sketch), "outline" (edges only) or "solid" (black and white). */
  @Field val mode: String = "lines"
  /** 1 (only the strongest lines) to 5 (every detail). */
  @Field val detail: Int = 3
  /** 1 (thin) to 5 (thick). */
  @Field val thickness: Int = 2
  /** Removes tiny specks. */
  @Field val clean: Boolean = true
  @Field val page: Int = 0
}

/**
 * On-device vision: ML Kit text recognition, document scanner, subject cut-outs,
 * plus photo → tattoo stencil, handwriting off worksheets and images out of PDFs. Everything runs on the phone.
 */
class VisionModule : Module() {
  private val worker: ExecutorService = Executors.newSingleThreadExecutor()
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  @Volatile
  private var pendingScan: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("A4Vision")

    AsyncFunction("recognizeText") { uri: String, options: OcrOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          val (bitmap, pageCount) = loadBitmap(uri, options.page, 2400)
          val recognizer = if (options.script == "devanagari") {
            TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build())
          } else {
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
          }
          val text = try {
            Tasks.await(recognizer.process(InputImage.fromBitmap(bitmap, 0)), 60, TimeUnit.SECONDS)
          } finally {
            recognizer.close()
          }
          promise.resolve(textResult(text, bitmap.width, bitmap.height, pageCount))
          bitmap.recycle()
        } catch (error: Throwable) {
          promise.reject("ERR_OCR", friendly(error, "Could not read text from that file."), error)
        }
      }
    }

    AsyncFunction("scanDocuments") { options: ScanOptionsRecord, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.reject("ERR_SCAN", "Open the app and try again.", null)
        return@AsyncFunction
      }
      pendingScan?.reject("ERR_SCAN", "A new scan was started.", null)
      pendingScan = promise
      val scannerOptions = GmsDocumentScannerOptions.Builder()
        .setGalleryImportAllowed(options.gallery)
        .setPageLimit(options.pageLimit.coerceIn(1, 50))
        .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG, GmsDocumentScannerOptions.RESULT_FORMAT_PDF)
        .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL)
        .build()
      GmsDocumentScanning.getClient(scannerOptions)
        .getStartScanIntent(activity)
        .addOnSuccessListener { sender ->
          try {
            activity.startIntentSenderForResult(sender, SCAN_REQUEST, null, 0, 0, 0)
          } catch (error: Exception) {
            pendingScan = null
            promise.reject("ERR_SCAN", friendly(error, "Could not open the scanner."), error)
          }
        }
        .addOnFailureListener { error ->
          pendingScan = null
          promise.reject("ERR_SCAN", friendly(error, "The scanner is not available on this phone."), error)
        }
    }

    OnActivityResult { _: Activity, payload ->
      if (payload.requestCode != SCAN_REQUEST) return@OnActivityResult
      val promise = pendingScan ?: return@OnActivityResult
      pendingScan = null
      if (payload.resultCode != Activity.RESULT_OK) {
        promise.resolve(null)
        return@OnActivityResult
      }
      val result = GmsDocumentScanningResult.fromActivityResultIntent(payload.data)
      if (result == null) {
        promise.resolve(null)
        return@OnActivityResult
      }
      promise.resolve(
        mapOf(
          "pages" to (result.pages?.map { it.imageUri.toString() } ?: emptyList()),
          "pdf" to result.pdf?.uri?.toString(),
          "pageCount" to (result.pdf?.pageCount ?: result.pages?.size ?: 0)
        )
      )
    }

    AsyncFunction("removeBackground") { uri: String, options: CutoutOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          val (bitmap, _) = loadBitmap(uri, options.page, 1600)
          val segmenter = SubjectSegmentation.getClient(
            SubjectSegmenterOptions.Builder().enableForegroundBitmap().build()
          )
          val result = try {
            ensureModule(segmenter)
            Tasks.await(segmenter.process(InputImage.fromBitmap(bitmap, 0)), 90, TimeUnit.SECONDS)
          } finally {
            segmenter.close()
          }
          val foreground = result.foregroundBitmap
            ?: throw IllegalStateException("No person or object was found in that photo.")
          val out = onBackground(foreground, options.background)
          promise.resolve(saveImage(out, "cutout"))
          bitmap.recycle()
        } catch (error: Throwable) {
          promise.reject("ERR_CUTOUT", friendly(error, "Could not remove the background."), error)
        }
      }
    }

    AsyncFunction("extractSubjects") { uri: String, options: CutoutOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          val (bitmap, _) = loadBitmap(uri, options.page, 1600)
          val segmenter = SubjectSegmentation.getClient(
            SubjectSegmenterOptions.Builder()
              .enableMultipleSubjects(
                SubjectSegmenterOptions.SubjectResultOptions.Builder().enableSubjectBitmap().build()
              )
              .build()
          )
          val result = try {
            ensureModule(segmenter)
            Tasks.await(segmenter.process(InputImage.fromBitmap(bitmap, 0)), 90, TimeUnit.SECONDS)
          } finally {
            segmenter.close()
          }
          val items = result.subjects.mapIndexedNotNull { index, subject ->
            val piece = subject.bitmap ?: return@mapIndexedNotNull null
            val saved = saveImage(onBackground(piece, options.background), "element-$index")
            saved + mapOf(
              "x" to subject.startX,
              "y" to subject.startY,
              "sourceWidth" to bitmap.width,
              "sourceHeight" to bitmap.height
            )
          }
          promise.resolve(items)
          bitmap.recycle()
        } catch (error: Throwable) {
          promise.reject("ERR_CUTOUT", friendly(error, "Could not find objects in that image."), error)
        }
      }
    }

    AsyncFunction("extractPdfImages") { uri: String, promise: Promise ->
      worker.execute {
        try {
          val bytes = readAll(uri)
          val images = PdfImages.extract(bytes).mapIndexed { index, image ->
            when (image) {
              is PdfImages.Found.Jpeg -> {
                val file = File(context.cacheDir, "a4-pdfimg-${System.currentTimeMillis()}-$index.jpg")
                file.writeBytes(image.bytes)
                mapOf("uri" to "file://${file.absolutePath}", "width" to image.width, "height" to image.height)
              }
              is PdfImages.Found.Pixels -> saveImage(image.bitmap, "pdfimg-$index")
            }
          }
          promise.resolve(images)
        } catch (error: Throwable) {
          promise.reject("ERR_PDF_IMAGES", friendly(error, "Could not read images from that PDF."), error)
        }
      }
    }

    AsyncFunction("makeStencil") { uri: String, options: StencilOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          val (bitmap, _) = loadBitmap(uri, options.page, 1800)
          val out = Stencil.make(bitmap, options.mode, options.detail, options.thickness, options.clean)
          bitmap.recycle()
          promise.resolve(saveImage(out, "stencil"))
        } catch (error: OutOfMemoryError) {
          promise.reject("ERR_STENCIL", "This photo is too large. Try a smaller one.", error)
        } catch (error: Throwable) {
          promise.reject("ERR_STENCIL", friendly(error, "Could not make a stencil from that photo."), error)
        }
      }
    }

    // Takes pen and pencil writing off a photographed worksheet. Gives the page in even light and a map of what to rub
    // out (see PageCleaner), so the app can change the strength and keep colours without coming back here.
    AsyncFunction("cleanPage") { uri: String, maxSide: Int, promise: Promise ->
      worker.execute {
        try {
          val (bitmap, _) = loadBitmap(uri, 0, maxSide.coerceIn(400, 2400))
          val width = bitmap.width
          val height = bitmap.height
          var bytes: ByteArray? = ByteArray(width * height * 4)
          bitmap.copyPixelsToBuffer(ByteBuffer.wrap(bytes!!))
          bitmap.recycle()
          val done = PageCleaner(bytes, width, height)
          bytes = null
          val stamp = System.nanoTime()
          fun save(pixels: ByteArray, name: String, format: Bitmap.CompressFormat): String {
            val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            out.copyPixelsFromBuffer(ByteBuffer.wrap(pixels))
            val file = File(context.cacheDir, "a4-$name-$stamp.${if (format == Bitmap.CompressFormat.PNG) "png" else "jpg"}")
            FileOutputStream(file).use { out.compress(format, 95, it) }
            out.recycle()
            return "file://${file.absolutePath}"
          }
          promise.resolve(
            mapOf(
              "page" to save(done.page, "clean", Bitmap.CompressFormat.JPEG),
              "map" to save(done.map, "map", Bitmap.CompressFormat.PNG),
              "width" to width,
              "height" to height,
              "found" to done.found.toList()
            )
          )
        } catch (error: OutOfMemoryError) {
          promise.reject("ERR_CLEAN", "This photo is too large. Try a smaller one.", error)
        } catch (error: Throwable) {
          promise.reject("ERR_CLEAN", friendly(error, "Could not read that page. Try another photo."), error)
        }
      }
    }

    OnDestroy {
      worker.shutdown()
    }
  }

  /** Decodes an image (upright) or renders a PDF page, at most `maxSide` px on its long side. */
  private fun loadBitmap(uri: String, page: Int, maxSide: Int): Pair<Bitmap, Int> {
    Doc.open(context, uri).use { doc ->
      val index = page.coerceIn(0, doc.pageCount - 1)
      val raw = when (doc) {
        is Doc.Pdf -> renderPage(doc, index, maxSide * 3 / 4, landscape = false, mirrored = false)
        // Here the long side counts. decodeUpright may go down to 3/4 of what it is asked for, so ask for 4/3.
        is Doc.Image -> doc.decodeUpright(maxSide * 4 / 3, sideways = doc.height > doc.width)
      }
      return Pair(limit(raw, maxSide), doc.pageCount)
    }
  }

  private fun limit(source: Bitmap, maxSide: Int): Bitmap {
    val long = maxOf(source.width, source.height)
    val software = if (source.config == Bitmap.Config.ARGB_8888) source else source.copy(Bitmap.Config.ARGB_8888, true)
    if (long <= maxSide) return software
    val scale = maxSide / long.toFloat()
    val out = Bitmap.createScaledBitmap(
      software,
      (software.width * scale).toInt().coerceAtLeast(1),
      (software.height * scale).toInt().coerceAtLeast(1),
      true
    )
    if (out !== software) software.recycle()
    return out
  }

  /** Downloads the Play services model the first time it is needed. */
  private fun ensureModule(segmenter: SubjectSegmenter) {
    try {
      val client = ModuleInstall.getClient(context)
      val available = Tasks.await(client.areModulesAvailable(segmenter), 20, TimeUnit.SECONDS)
      if (!available.areModulesAvailable()) {
        val request = ModuleInstallRequest.newBuilder().addApi(segmenter).build()
        Tasks.await(client.installModules(request), 120, TimeUnit.SECONDS)
      }
    } catch (_: Throwable) {
      // process() reports a clear error if the model is still missing.
    }
  }

  private fun onBackground(source: Bitmap, background: String): Bitmap {
    if (background == "transparent") return source
    val color = try {
      Color.parseColor(background)
    } catch (_: Exception) {
      Color.WHITE
    }
    val out = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
    out.eraseColor(color)
    Canvas(out).drawBitmap(source, 0f, 0f, Paint(Paint.FILTER_BITMAP_FLAG))
    return out
  }

  private fun saveImage(bitmap: Bitmap, prefix: String): Map<String, Any> {
    val file = File(context.cacheDir, "a4-$prefix-${System.currentTimeMillis()}.png")
    FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    return mapOf("uri" to "file://${file.absolutePath}", "width" to bitmap.width, "height" to bitmap.height)
  }

  private fun readAll(uri: String): ByteArray {
    val parsed = android.net.Uri.parse(uri)
    val stream = if (parsed.scheme == "content") {
      context.contentResolver.openInputStream(parsed)
    } else {
      File(parsed.path ?: uri).inputStream()
    } ?: throw IllegalArgumentException("Could not open the file.")
    return stream.use { it.readBytes() }
  }

  private fun textResult(text: Text, width: Int, height: Int, pageCount: Int): Map<String, Any> {
    fun box(rect: Rect?): List<Int> = rect?.let { listOf(it.left, it.top, it.width(), it.height()) } ?: listOf(0, 0, 0, 0)
    return mapOf(
      "text" to text.text,
      "width" to width,
      "height" to height,
      "pageCount" to pageCount,
      "blocks" to text.textBlocks.map { block ->
        mapOf(
          "text" to block.text,
          "box" to box(block.boundingBox),
          "lines" to block.lines.map { line ->
            mapOf(
              "text" to line.text,
              "box" to box(line.boundingBox),
              "confidence" to line.confidence.toDouble(),
              "words" to line.elements.map { word -> mapOf("text" to word.text, "box" to box(word.boundingBox)) }
            )
          }
        )
      }
    )
  }

  private fun friendly(error: Throwable, fallback: String): String {
    val cause = (error as? java.util.concurrent.ExecutionException)?.cause ?: error
    val message = cause.message ?: return fallback
    if (message.contains("download", true) || message.contains("module", true)) {
      return "The phone is downloading the scanner models from Google. Stay online and try again in a minute."
    }
    if (cause is IllegalArgumentException || cause is IllegalStateException) return message
    return fallback
  }

  companion object {
    private const val SCAN_REQUEST = 0xA4_5C
  }
}

/** Photo → black-on-white tattoo stencil. */
object Stencil {
  fun make(source: Bitmap, mode: String, detail: Int, thickness: Int, clean: Boolean): Bitmap {
    val w = source.width
    val h = source.height
    val pixels = IntArray(w * h)
    source.getPixels(pixels, 0, w, 0, 0, w, h)
    val gray = IntArray(w * h)
    for (i in pixels.indices) {
      val c = pixels[i]
      val a = (c ushr 24) and 0xFF
      val r = (c shr 16) and 0xFF
      val g = (c shr 8) and 0xFF
      val b = c and 0xFF
      val lum = (r * 299 + g * 587 + b * 114) / 1000
      // Transparent pixels (cut-outs) count as white paper.
      gray[i] = (lum * a + 255 * (255 - a)) / 255
    }
    val d = detail.coerceIn(1, 5)
    val unit = maxOf(1, maxOf(w, h) / 400)
    val ink = BooleanArray(w * h)

    when (mode) {
      "solid" -> {
        val soft = blur(gray, w, h, unit)
        val cut = otsu(soft) + (d - 3) * 12
        for (i in soft.indices) ink[i] = soft[i] < cut
      }
      "outline" -> {
        val soft = blur(gray, w, h, unit * (7 - d) / 2 + 1)
        val mag = IntArray(w * h)
        for (y in 1 until h - 1) {
          for (x in 1 until w - 1) {
            val i = y * w + x
            val gx = -soft[i - w - 1] - 2 * soft[i - 1] - soft[i + w - 1] + soft[i - w + 1] + 2 * soft[i + 1] + soft[i + w + 1]
            val gy = -soft[i - w - 1] - 2 * soft[i - w] - soft[i - w + 1] + soft[i + w - 1] + 2 * soft[i + w] + soft[i + w + 1]
            mag[i] = minOf(2040, kotlin.math.abs(gx) + kotlin.math.abs(gy))
          }
        }
        // Keep the strongest edges: 3% of the picture at detail 1 up to 15% at detail 5.
        val cut = percentile(mag, 1.0 - (0.03 * d))
        for (i in mag.indices) ink[i] = mag[i] > maxOf(cut, 40)
      }
      else -> {
        // Pencil sketch: colour-dodge the image with its blurred negative, then threshold.
        val negative = IntArray(w * h) { 255 - gray[it] }
        val soft = blur(negative, w, h, unit * 3)
        val cut = 236 + d * 3
        for (i in gray.indices) {
          val dodge = minOf(255, gray[i] * 255 / maxOf(1, 255 - soft[i]))
          ink[i] = dodge < cut
        }
      }
    }

    if (clean) removeSpecks(ink, w, h, unit * unit * (8 - d) * 3)
    var lines = ink
    repeat(thickness.coerceIn(1, 5) - 1) { lines = dilate(lines, w, h) }

    for (i in pixels.indices) pixels[i] = if (lines[i]) Color.BLACK else Color.WHITE
    val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    out.setPixels(pixels, 0, w, 0, 0, w, h)
    return out
  }

  /** Three box blurs ≈ a Gaussian blur. */
  private fun blur(input: IntArray, w: Int, h: Int, radius: Int): IntArray {
    if (radius < 1) return input.copyOf()
    var a = input.copyOf()
    var b = IntArray(input.size)
    repeat(3) {
      boxH(a, b, w, h, radius)
      boxV(b, a, w, h, radius)
    }
    return a
  }

  private fun boxH(src: IntArray, dst: IntArray, w: Int, h: Int, r: Int) {
    val span = 2 * r + 1
    for (y in 0 until h) {
      val row = y * w
      var sum = 0
      for (k in -r..r) sum += src[row + k.coerceIn(0, w - 1)]
      for (x in 0 until w) {
        dst[row + x] = sum / span
        sum += src[row + (x + r + 1).coerceAtMost(w - 1)] - src[row + (x - r).coerceAtLeast(0)]
      }
    }
  }

  private fun boxV(src: IntArray, dst: IntArray, w: Int, h: Int, r: Int) {
    val span = 2 * r + 1
    for (x in 0 until w) {
      var sum = 0
      for (k in -r..r) sum += src[k.coerceIn(0, h - 1) * w + x]
      for (y in 0 until h) {
        dst[y * w + x] = sum / span
        sum += src[(y + r + 1).coerceAtMost(h - 1) * w + x] - src[(y - r).coerceAtLeast(0) * w + x]
      }
    }
  }

  private fun otsu(values: IntArray): Int {
    val hist = IntArray(256)
    for (v in values) hist[v.coerceIn(0, 255)]++
    val total = values.size.toDouble()
    var sumAll = 0.0
    for (i in 0..255) sumAll += i * hist[i].toDouble()
    var sumB = 0.0
    var weightB = 0.0
    var best = 0.0
    var threshold = 128
    for (t in 0..255) {
      weightB += hist[t]
      if (weightB == 0.0) continue
      val weightF = total - weightB
      if (weightF == 0.0) break
      sumB += t * hist[t].toDouble()
      val meanB = sumB / weightB
      val meanF = (sumAll - sumB) / weightF
      val between = weightB * weightF * (meanB - meanF) * (meanB - meanF)
      if (between > best) {
        best = between
        threshold = t
      }
    }
    return threshold
  }

  private fun percentile(values: IntArray, fraction: Double): Int {
    val hist = IntArray(2041)
    for (v in values) hist[v.coerceIn(0, 2040)]++
    val target = (values.size * fraction).toLong()
    var seen = 0L
    for (i in hist.indices) {
      seen += hist[i]
      if (seen >= target) return i
    }
    return 2040
  }

  private fun dilate(src: BooleanArray, w: Int, h: Int): BooleanArray {
    val out = BooleanArray(src.size)
    for (y in 0 until h) {
      for (x in 0 until w) {
        val i = y * w + x
        out[i] = src[i] ||
          (x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) ||
          (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])
      }
    }
    return out
  }

  /** Clears ink islands smaller than `minArea` pixels. */
  private fun removeSpecks(ink: BooleanArray, w: Int, h: Int, minArea: Int) {
    if (minArea <= 1) return
    val seen = BooleanArray(ink.size)
    val stack = IntArray(ink.size)
    val island = IntArray(ink.size)
    for (start in ink.indices) {
      if (!ink[start] || seen[start]) continue
      var top = 0
      var count = 0
      stack[top++] = start
      seen[start] = true
      while (top > 0) {
        val i = stack[--top]
        island[count++] = i
        val x = i % w
        if (x > 0 && ink[i - 1] && !seen[i - 1]) { seen[i - 1] = true; stack[top++] = i - 1 }
        if (x < w - 1 && ink[i + 1] && !seen[i + 1]) { seen[i + 1] = true; stack[top++] = i + 1 }
        if (i >= w && ink[i - w] && !seen[i - w]) { seen[i - w] = true; stack[top++] = i - w }
        if (i + w < ink.size && ink[i + w] && !seen[i + w]) { seen[i + w] = true; stack[top++] = i + w }
      }
      if (count < minArea) for (k in 0 until count) ink[island[k]] = false
    }
  }
}

/** Pulls photos out of a PDF: JPEG streams as they are, 8-bit Flate images rebuilt as bitmaps. */
object PdfImages {
  sealed class Found {
    class Jpeg(val bytes: ByteArray, val width: Int, val height: Int) : Found()
    class Pixels(val bitmap: Bitmap) : Found()
  }

  private const val MIN_SIDE = 48

  fun extract(pdf: ByteArray): List<Found> {
    val text = String(pdf, Charsets.ISO_8859_1)
    val found = mutableListOf<Found>()
    var from = 0
    while (found.size < 60) {
      val at = text.indexOf("/Subtype", from)
      if (at < 0) break
      from = at + 8
      val after = text.substring(at + 8, minOf(text.length, at + 20)).trimStart()
      if (!after.startsWith("/Image")) continue
      val dictStart = text.lastIndexOf("<<", at).takeIf { it >= 0 } ?: continue
      val streamAt = text.indexOf("stream", at)
      if (streamAt < 0) continue
      val dict = text.substring(dictStart, streamAt)
      if (dict.contains("/SMask") && dict.contains("/ImageMask true")) continue
      var dataStart = streamAt + 6
      if (dataStart < text.length && text[dataStart] == '\r') dataStart++
      if (dataStart < text.length && text[dataStart] == '\n') dataStart++
      val length = Regex("/Length\\s+(\\d+)(?!\\s+\\d+\\s+R)").find(dict)?.groupValues?.get(1)?.toIntOrNull()
      val end = if (length != null && dataStart + length <= pdf.size) {
        dataStart + length
      } else {
        text.indexOf("endstream", dataStart).takeIf { it > 0 } ?: continue
      }
      from = end
      val width = Regex("/Width\\s+(\\d+)").find(dict)?.groupValues?.get(1)?.toIntOrNull() ?: continue
      val height = Regex("/Height\\s+(\\d+)").find(dict)?.groupValues?.get(1)?.toIntOrNull() ?: continue
      if (width < MIN_SIDE || height < MIN_SIDE) continue
      val data = pdf.copyOfRange(dataStart, end)
      try {
        when {
          dict.contains("/DCTDecode") -> {
            if (data.size > 2 && data[0] == 0xFF.toByte() && data[1] == 0xD8.toByte()) {
              found.add(Found.Jpeg(data, width, height))
            }
          }
          dict.contains("/FlateDecode") && listOf("/JPXDecode", "/CCITTFaxDecode", "/JBIG2Decode", "/LZWDecode").none { dict.contains(it) } -> {
            flateImage(data, dict, width, height)?.let { found.add(Found.Pixels(it)) }
          }
        }
      } catch (_: Throwable) {
        // Skip images we cannot decode.
      }
    }
    return found
  }

  private fun flateImage(data: ByteArray, dict: String, width: Int, height: Int): Bitmap? {
    val bits = Regex("/BitsPerComponent\\s+(\\d+)").find(dict)?.groupValues?.get(1)?.toIntOrNull() ?: 8
    if (bits != 8) return null
    val channels = when {
      dict.contains("/DeviceRGB") -> 3
      dict.contains("/DeviceGray") -> 1
      dict.contains("/DeviceCMYK") -> 4
      else -> return null
    }
    val predictor = Regex("/Predictor\\s+(\\d+)").find(dict)?.groupValues?.get(1)?.toIntOrNull() ?: 1
    val inflater = java.util.zip.Inflater()
    inflater.setInput(data)
    val rowBytes = width * channels
    val expected = if (predictor >= 10) (rowBytes + 1) * height else rowBytes * height
    val raw = ByteArray(expected)
    var got = 0
    while (got < expected && !inflater.finished()) {
      val n = inflater.inflate(raw, got, expected - got)
      if (n == 0 && (inflater.needsInput() || inflater.needsDictionary())) break
      got += n
    }
    inflater.end()
    if (got < expected) return null
    val rows = if (predictor >= 10) unpredict(raw, rowBytes, height, channels) else raw
    val pixels = IntArray(width * height)
    for (i in 0 until width * height) {
      val o = i * channels
      pixels[i] = when (channels) {
        1 -> {
          val v = rows[o].toInt() and 0xFF
          Color.rgb(v, v, v)
        }
        3 -> Color.rgb(rows[o].toInt() and 0xFF, rows[o + 1].toInt() and 0xFF, rows[o + 2].toInt() and 0xFF)
        else -> {
          val c = rows[o].toInt() and 0xFF
          val m = rows[o + 1].toInt() and 0xFF
          val y = rows[o + 2].toInt() and 0xFF
          val k = rows[o + 3].toInt() and 0xFF
          Color.rgb(255 - minOf(255, c + k), 255 - minOf(255, m + k), 255 - minOf(255, y + k))
        }
      }
    }
    return Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
  }

  /** Undoes PNG row predictors. */
  private fun unpredict(raw: ByteArray, rowBytes: Int, height: Int, bpp: Int): ByteArray {
    val out = ByteArray(rowBytes * height)
    for (y in 0 until height) {
      val type = raw[y * (rowBytes + 1)].toInt()
      val inRow = y * (rowBytes + 1) + 1
      val outRow = y * rowBytes
      for (x in 0 until rowBytes) {
        val value = raw[inRow + x].toInt() and 0xFF
        val left = if (x >= bpp) out[outRow + x - bpp].toInt() and 0xFF else 0
        val up = if (y > 0) out[outRow - rowBytes + x].toInt() and 0xFF else 0
        val upLeft = if (y > 0 && x >= bpp) out[outRow - rowBytes + x - bpp].toInt() and 0xFF else 0
        val result = when (type) {
          1 -> value + left
          2 -> value + up
          3 -> value + (left + up) / 2
          4 -> {
            val p = left + up - upLeft
            val pa = kotlin.math.abs(p - left)
            val pb = kotlin.math.abs(p - up)
            val pc = kotlin.math.abs(p - upLeft)
            value + if (pa <= pb && pa <= pc) left else if (pb <= pc) up else upLeft
          }
          else -> value
        }
        out[outRow + x] = result.toByte()
      }
    }
    return out
  }
}
