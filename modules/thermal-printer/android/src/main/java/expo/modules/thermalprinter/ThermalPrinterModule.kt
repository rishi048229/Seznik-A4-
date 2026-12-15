package expo.modules.thermalprinter

import android.Manifest
import android.graphics.Bitmap
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.interfaces.permissions.PermissionsStatus
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/** Settings for one print job. Mirrors PrintSettings → nativePrintOptions in src/lib/printer/settings.ts. */
class PrintOptionsRecord : Record {
  @Field val copies: Int = 1
  @Field val pageRange: String = "all"
  @Field val mirrored: Boolean = false
  @Field val landscape: Boolean = false
  @Field val density: Int = -1
  @Field val paperType: Int = 1
  @Field val dither: Boolean = false
  @Field val threshold: Int = 128
  @Field val feedDots: Int = 160
}

/** A construction plan / large drawing job. */
class PlanRecord : Record {
  @Field val page: Int = 0
  @Field val mode: String = "tile"
  @Field val sourceWidthMm: Double = 0.0
  @Field val overlapMm: Double = 10.0
  @Field val scale: Int = 0
  @Field val title: String = ""
  @Field val rotate: Boolean = false
  @Field val north: Boolean = true
}

class ThermalPrinterModule : Module() {
  private val session = A80Printer()
  private val main = Handler(Looper.getMainLooper())

  /** Renders previews and plan sheets off the JS and UI threads. */
  private val worker: ExecutorService = Executors.newSingleThreadExecutor()

  @Volatile
  private var jobRunning = false

  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ThermalPrinter")

    Events("onDevice", "onConnectionChange", "onPrintProgress")

    Constants(
      "pageWidthDots" to A80Printer.PAGE_WIDTH_DOTS,
      "sheetWidthMm" to Plans.SHEET_W_MM,
      "sheetHeightMm" to Plans.SHEET_H_MM,
      "tileContentHeightMm" to Plans.TILE_CONTENT_H_MM
    )

    OnCreate {
      main.post {
        session.open()
        session.setStateSink { connected, name, address ->
          sendEvent(
            "onConnectionChange",
            mapOf(
              "connected" to connected,
              "name" to name,
              "address" to address,
              "model" to if (connected) session.model().label else null
            )
          )
        }
      }
    }

    OnDestroy {
      main.post { session.release() }
      worker.shutdown()
    }

    Function("isConnected") {
      session.isConnected()
    }

    /** Details of the last crash, if the app crashed since it was last opened. */
    Function("takeLastCrash") {
      CrashReport.take()
    }

    Function("getConnectedPrinter") {
      val address = session.connectedAddress() ?: return@Function null
      mapOf("name" to session.connectedName(), "address" to address, "model" to session.model().label)
    }

    /** Devices paired in the phone's Bluetooth settings, with the names shown there. */
    AsyncFunction("getPairedPrinters") { promise: Promise ->
      withBluetooth(scan = false, promise) {
        promise.resolve(session.pairedDevices().map { deviceMap(it) })
      }
    }

    /** Looks for nearby printers for a few seconds; each one arrives as an onDevice event. */
    AsyncFunction("scan") { promise: Promise ->
      withBluetooth(scan = true, promise) {
        session.scan(
          { device -> sendEvent("onDevice", deviceMap(device)) },
          promiseResult(promise)
        )
      }
    }

    AsyncFunction("stopScan") { promise: Promise ->
      main.post {
        session.stopScan()
        promise.resolve(null)
      }
    }

    AsyncFunction("connect") { address: String, promise: Promise ->
      withBluetooth(scan = false, promise) {
        session.connect(address, promiseResult(promise))
      }
    }

    AsyncFunction("disconnect") { promise: Promise ->
      main.post {
        session.disconnect()
        promise.resolve(null)
      }
    }

    /** Battery, firmware, density, paper state, serial and auto-off time, as the printer reports them. */
    AsyncFunction("getPrinterInfo") { promise: Promise ->
      main.post { session.queryInfo { info -> promise.resolve(info) } }
    }

    AsyncFunction("setAutoOff") { minutes: Int, promise: Promise ->
      main.post { session.setAutoOff(minutes, promiseResult(promise)) }
    }

    AsyncFunction("printTestPage") { promise: Promise ->
      main.post { session.printTestPage(promiseResult(promise)) }
    }

    /** Page count and size, so the app can lay out previews and plans. */
    AsyncFunction("getDocumentInfo") { uri: String, page: Int, promise: Promise ->
      worker.execute {
        try {
          Doc.open(context, uri).use { doc ->
            val index = page.coerceIn(0, doc.pageCount - 1)
            val (w, h) = Plans.sourceSize(doc, index)
            promise.resolve(
              mapOf(
                "kind" to if (doc is Doc.Pdf) "pdf" else "image",
                "pageCount" to doc.pageCount,
                "width" to w,
                "height" to h,
                // PDF pages carry their real size; images do not.
                "widthMm" to if (doc is Doc.Pdf) w * 25.4 / 72 else null,
                "heightMm" to if (doc is Doc.Pdf) h * 25.4 / 72 else null
              )
            )
          }
        } catch (error: Throwable) {
          promise.reject("ERR_FILE", error.message ?: "Could not read the file.", error)
        }
      }
    }

    /**
     * Renders one page exactly as it will print (black dots on white) to a PNG in the cache,
     * at half the printer's resolution.
     */
    AsyncFunction("renderPreview") { uri: String, page: Int, options: PrintOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          Doc.open(context, uri).use { doc ->
            val index = page.coerceIn(0, doc.pageCount - 1)
            val previewDotsPerMm = session.model().dotsPerMm * PREVIEW_WIDTH / session.pageWidthDots().toFloat()
            val bitmap = renderPage(doc, index, PREVIEW_WIDTH, options.landscape, options.mirrored, previewDotsPerMm)
            val dots = Dots.prepareForPreview(bitmap, options.dither, options.threshold)
            promise.resolve(savePreview(dots, doc.pageCount, index))
          }
        } catch (error: OutOfMemoryError) {
          promise.reject("ERR_PREVIEW", "This page is too large to preview.", error)
        } catch (error: Throwable) {
          promise.reject("ERR_PREVIEW", error.message ?: "Could not draw the preview.", error)
        }
      }
    }

    AsyncFunction("printFile") { uri: String, options: PrintOptionsRecord, promise: Promise ->
      if (!startJob(promise)) return@AsyncFunction
      val doc = try {
        Doc.open(context, uri)
      } catch (error: Exception) {
        jobRunning = false
        promise.reject("ERR_PRINT", error.message ?: "Could not read the file.", error)
        return@AsyncFunction
      }
      val indexes = pageIndexes(doc.pageCount, options.pageRange)
      if (indexes.isEmpty()) {
        doc.close()
        jobRunning = false
        promise.reject("ERR_PRINT", "That page range is outside this file (it has ${doc.pageCount} pages).", null)
        return@AsyncFunction
      }
      // Each printer family takes a different page width.
      val width = session.pageWidthDots()
      val dotsPerMm = session.model().dotsPerMm.toFloat()
      printPages(doc, indexes.size, options, promise) { position ->
        renderPage(doc, indexes[position], width, options.landscape, options.mirrored, dotsPerMm)
      }
    }

    /** How a plan splits into sheets (or fits on one), for the planner screen. */
    AsyncFunction("getPlanLayout") { uri: String, plan: PlanRecord, promise: Promise ->
      worker.execute {
        try {
          Doc.open(context, uri).use { doc ->
            val layout = Plans.layout(doc, spec(doc, plan))
            promise.resolve(
              mapOf(
                "cols" to layout.cols,
                "rows" to layout.rows,
                "sheets" to layout.sheets,
                "planWidthMm" to layout.planWidthMm,
                "planHeightMm" to layout.planHeightMm,
                "fitRatio" to layout.fitRatio
              )
            )
          }
        } catch (error: Throwable) {
          promise.reject("ERR_PLAN", error.message ?: "Could not read the plan.", error)
        }
      }
    }

    /** Preview of one printed sheet of a plan (tile index, or 0 for fit). */
    AsyncFunction("renderPlanSheet") { uri: String, plan: PlanRecord, sheet: Int, options: PrintOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          Doc.open(context, uri).use { doc ->
            val spec = spec(doc, plan)
            val layout = Plans.layout(doc, spec)
            val bitmap = if (spec.mode == "fit") {
              Plans.renderFit(doc, spec, layout, PREVIEW_WIDTH)
            } else {
              Plans.renderTile(doc, spec, layout, sheet.coerceIn(0, layout.sheets - 1), PREVIEW_WIDTH)
            }
            val dots = Dots.prepareForPreview(bitmap, options.dither, options.threshold)
            promise.resolve(savePreview(dots, if (spec.mode == "fit") 1 else layout.sheets, sheet))
          }
        } catch (error: Throwable) {
          promise.reject("ERR_PLAN", error.message ?: "Could not draw the plan.", error)
        }
      }
    }

    AsyncFunction("printPlan") { uri: String, plan: PlanRecord, options: PrintOptionsRecord, promise: Promise ->
      if (!startJob(promise)) return@AsyncFunction
      val doc = try {
        Doc.open(context, uri)
      } catch (error: Exception) {
        jobRunning = false
        promise.reject("ERR_PRINT", error.message ?: "Could not read the plan.", error)
        return@AsyncFunction
      }
      val spec = spec(doc, plan)
      val layout = Plans.layout(doc, spec)
      val count = if (spec.mode == "fit") 1 else layout.sheets
      val width = session.pageWidthDots()
      printPages(doc, count, options, promise) { position ->
        if (spec.mode == "fit") {
          Plans.renderFit(doc, spec, layout, width)
        } else {
          Plans.renderTile(doc, spec, layout, position, width)
        }
      }
    }
  }

  private fun spec(doc: Doc, plan: PlanRecord): Plans.Spec {
    val page = plan.page.coerceIn(0, doc.pageCount - 1)
    val width = if (plan.sourceWidthMm > 0) {
      plan.sourceWidthMm
    } else {
      // Unknown: PDFs carry their real size; images default to A1 width.
      if (doc is Doc.Pdf) Plans.sourceSize(doc, page).first * 25.4 / 72 else 841.0
    }
    return Plans.Spec(page, plan.mode, width, plan.overlapMm, plan.scale, plan.title, plan.rotate, plan.north)
  }

  private fun startJob(promise: Promise): Boolean {
    if (!session.isConnected()) {
      promise.reject("ERR_PRINT", "Connect the printer first.", null)
      return false
    }
    if (jobRunning || session.isPrinting()) {
      promise.reject("ERR_PRINT", "The printer is still printing.", null)
      return false
    }
    jobRunning = true
    return true
  }

  // ---------------------------------------------------------------------------
  // Permissions

  private fun requiredPermissions(scan: Boolean): Array<String> =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (scan) {
        arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
      } else {
        arrayOf(Manifest.permission.BLUETOOTH_CONNECT)
      }
    } else if (scan) {
      // Android 11 and older only report nearby devices with location permission.
      arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
    } else {
      emptyArray()
    }

  /** Asks for the Bluetooth permissions it needs, then runs [block] on the main thread. */
  private fun withBluetooth(scan: Boolean, promise: Promise, block: () -> Unit) {
    val needed = requiredPermissions(scan)
    val permissions = appContext.permissions
    if (needed.isEmpty() || permissions == null || permissions.hasGrantedPermissions(*needed)) {
      main.post { guarded(promise, block) }
      return
    }
    try {
      permissions.askForPermissions({ result ->
        val granted = needed.all { result[it]?.status == PermissionsStatus.GRANTED }
        main.post {
          if (granted) {
            guarded(promise, block)
          } else {
            promise.reject(
              "ERR_PERMISSION",
              if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                "Allow Nearby devices for A4 Print in Settings so it can reach the printer."
              } else {
                "Allow Location for A4 Print in Settings so it can find nearby printers."
              },
              null
            )
          }
        }
      }, *needed)
    } catch (error: IllegalStateException) {
      promise.reject("ERR_PERMISSION", error.message ?: "Could not ask for Bluetooth permission.", error)
    }
  }

  private fun guarded(promise: Promise, block: () -> Unit) {
    try {
      block()
    } catch (error: IllegalStateException) {
      promise.reject("ERR_BLUETOOTH", error.message ?: "Bluetooth is not available.", error)
    } catch (error: SecurityException) {
      promise.reject("ERR_PERMISSION", "Allow Nearby devices for A4 Print in Settings.", error)
    }
  }

  private fun deviceMap(device: A80Printer.Device) = mapOf(
    "name" to device.name,
    "btName" to device.btName,
    "address" to device.address,
    "type" to device.type,
    "paired" to device.paired,
    "likelyPrinter" to device.likelyPrinter,
    "model" to device.model.label
  )

  // ---------------------------------------------------------------------------
  // Printing

  /**
   * Renders and prints pages one at a time on a worker thread, so a long PDF never needs
   * every page in memory at once. Reports progress as onPrintProgress events.
   */
  private fun printPages(doc: Doc, count: Int, options: PrintOptionsRecord, promise: Promise, render: (Int) -> Bitmap) {
    val pool: ExecutorService = Executors.newSingleThreadExecutor()
    val sdkOptions = A80Printer.PrintOptions().apply {
      density = options.density
      paperType = options.paperType
      // Dithered pages are already pure black and white.
      threshold = if (options.dither) 128 else options.threshold
      feedDots = options.feedDots
    }
    val copies = options.copies.coerceIn(1, 9)

    fun finish(error: String?) {
      pool.execute {
        try {
          doc.close()
        } catch (_: Exception) {
        }
      }
      pool.shutdown()
      jobRunning = false
      sendEvent("onPrintProgress", mapOf("page" to count, "total" to count, "done" to true, "error" to error))
      if (error == null) promise.resolve(null) else promise.reject("ERR_PRINT", error, null)
    }

    fun step(position: Int) {
      if (position >= count) {
        finish(null)
        return
      }
      sendEvent("onPrintProgress", mapOf("page" to position + 1, "total" to count, "done" to false, "error" to null))
      pool.execute {
        val page = try {
          Dots.prepareForPrint(render(position), options.dither, options.threshold)
        } catch (error: Throwable) {
          finish(if (error is OutOfMemoryError) "This page is too large to print." else error.message ?: "Could not render the page.")
          return@execute
        }
        main.post {
          // Pages butt together (each exactly its own length, 297 mm for A4); feed once, after the last page.
          val pageOptions = A80Printer.PrintOptions().apply {
            density = sdkOptions.density
            paperType = sdkOptions.paperType
            threshold = sdkOptions.threshold
            feedDots = if (position == count - 1) sdkOptions.feedDots else 0
          }
          session.printBitmap(page, copies, pageOptions, object : A80Printer.Result {
            override fun onDone(message: String?) {
              step(position + 1)
            }

            override fun onFailed(message: String?) {
              finish(message ?: "Printing failed.")
            }
          })
        }
      }
    }

    step(0)
  }

  private fun savePreview(bitmap: Bitmap, pageCount: Int, page: Int): Map<String, Any> {
    val dir = File(context.cacheDir, "print-previews").apply { mkdirs() }
    dir.listFiles()?.filter { System.currentTimeMillis() - it.lastModified() > 10 * 60 * 1000 }?.forEach { it.delete() }
    val file = File(dir, "preview-${System.nanoTime()}.png")
    FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    val result = mapOf(
      "uri" to "file://${file.absolutePath}",
      "width" to bitmap.width,
      "height" to bitmap.height,
      "pageCount" to pageCount,
      "page" to page
    )
    bitmap.recycle()
    return result
  }

  private fun promiseResult(promise: Promise) = object : A80Printer.Result {
    override fun onDone(message: String?) {
      promise.resolve(message)
    }

    override fun onFailed(message: String?) {
      promise.reject("ERR_PRINTER", message ?: "Printer error.", null)
    }
  }

  companion object {
    /** Preview width in pixels: sharp on a phone, quick to draw. */
    const val PREVIEW_WIDTH = 1248
  }
}
