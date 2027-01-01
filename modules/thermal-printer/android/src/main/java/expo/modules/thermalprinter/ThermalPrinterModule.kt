package expo.modules.thermalprinter

import android.Manifest
import android.content.Context
import android.graphics.Bitmap
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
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
  /** Previews only: show the page as printFile lays it out, never longer than A4. */
  @Field val fitPage: Boolean = false
  /** Sheet or black mark paper: each page stays on its own sheet. The rest places the page (src/lib/printer/paper.ts). */
  @Field val sheets: Boolean = false
  @Field val sheetMm: Double = 297.0
  @Field val rollLength: String = "a4"
  @Field val rollMm: Double = 297.0
  @Field val topMm: Double = 0.0
  @Field val leftMm: Double = 0.0
  @Field val lengthPct: Double = 100.0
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

  /** Short printer commands (info, auto-off, test page), off the UI thread and never behind a long render. */
  private val commands: ExecutorService = Executors.newSingleThreadExecutor()

  @Volatile
  private var jobRunning = false

  /** Set by cancelPrint: the job ends after the page that is printing. */
  @Volatile
  private var cancelRequested = false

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
      commands.shutdown()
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
        requireLocationForScan()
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
      if (jobRunning) {
        // Between two pages the printer looks idle; questions must not slip into the job.
        promise.resolve(emptyMap<String, String>())
      } else {
        command(promise) { session.queryInfo { info -> promise.resolve(info) } }
      }
    }

    AsyncFunction("setAutoOff") { minutes: Int, promise: Promise ->
      if (jobRunning) {
        promise.reject("ERR_PRINT", "The printer is still printing.", null)
      } else {
        command(promise) { session.setAutoOff(minutes, promiseResult(promise)) }
      }
    }

    AsyncFunction("printTestPage") { promise: Promise ->
      if (jobRunning) {
        promise.reject("ERR_PRINT", "The printer is still printing.", null)
      } else {
        command(promise) { session.printTestPage(promiseResult(promise)) }
      }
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
     * at the printer's own resolution: drawn smaller, thin lines and photo dots came out different on paper.
     */
    AsyncFunction("renderPreview") { uri: String, page: Int, options: PrintOptionsRecord, promise: Promise ->
      worker.execute {
        try {
          Doc.open(context, uri).use { doc ->
            val index = page.coerceIn(0, doc.pageCount - 1)
            val result = try {
              savePreview(previewDots(doc, index, options, session.pageWidthDots()), doc.pageCount, index)
            } catch (_: OutOfMemoryError) {
              // A very long strip on a small phone: a smaller picture is better than none.
              savePreview(previewDots(doc, index, options, SMALL_PREVIEW_WIDTH), doc.pageCount, index)
            }
            promise.resolve(result)
          }
        } catch (error: OutOfMemoryError) {
          promise.reject("ERR_PREVIEW", "This page is too large to preview.", error)
        } catch (error: Throwable) {
          promise.reject("ERR_PREVIEW", error.message ?: "Could not draw the preview.", error)
        }
      }
    }

    /** Stops the running job once the page being printed is out (a page is never cut in half). */
    Function("cancelPrint") {
      val running = jobRunning
      if (running) {
        cancelRequested = true
        main.post { session.skipRemainingCopies() }
      }
      running
    }

    /** Lets the printer find where its sheets start and end. */
    AsyncFunction("learnSheets") { blackMark: Boolean, promise: Promise ->
      if (jobRunning) {
        promise.reject("ERR_PRINT", "The printer is still printing.", null)
      } else {
        command(promise) { session.learnSheets(blackMark, promiseResult(promise)) }
      }
    }

    AsyncFunction("printFile") { uri: String, options: PrintOptionsRecord, promise: Promise ->
      if (!startJob(promise)) return@AsyncFunction
      val doc = try {
        Doc.open(context, uri)
      } catch (error: Throwable) {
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
      val dotsPerMm = session.dotsPerMm().toFloat()
      val maxHeight = maxPageHeight(width, dotsPerMm, options)
      printPages(doc, indexes.size, options, promise, keepScale = false) { position ->
        renderPage(doc, indexes[position], width, options.landscape, options.mirrored, dotsPerMm, maxHeight)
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
              Plans.renderFit(doc, spec, layout, session.pageWidthDots())
            } else {
              Plans.renderTile(doc, spec, layout, sheet.coerceIn(0, layout.sheets - 1), session.pageWidthDots())
            }
            val dots = Dots.prepareForPreview(bitmap, options.dither, options.threshold, options.paperType != 3)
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
      } catch (error: Throwable) {
        jobRunning = false
        promise.reject("ERR_PRINT", error.message ?: "Could not read the plan.", error)
        return@AsyncFunction
      }
      // A plan that cannot be laid out (odd page size, out of memory) must not leave the job flag set,
      // or every later print would fail with "still printing" until the app is killed.
      val spec: Plans.Spec
      val layout: Plans.Layout
      val count: Int
      val width: Int
      try {
        spec = spec(doc, plan)
        layout = Plans.layout(doc, spec)
        count = if (spec.mode == "fit") 1 else layout.sheets
        width = session.pageWidthDots()
      } catch (error: Throwable) {
        try {
          doc.close()
        } catch (_: Exception) {
        }
        jobRunning = false
        val message = if (error is OutOfMemoryError) "This plan is too large to print." else error.message ?: "Could not lay out the plan."
        promise.reject("ERR_PRINT", message, error)
        return@AsyncFunction
      }
      printPages(doc, count, options, promise, keepScale = spec.mode != "fit") { position ->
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

  /** The same steps as printing, so the preview is what comes out. */
  private fun previewDots(doc: Doc, index: Int, options: PrintOptionsRecord, width: Int): Bitmap {
    val dotsPerMm = session.dotsPerMm() * width / session.pageWidthDots().toFloat()
    val maxHeight = if (options.fitPage) maxPageHeight(width, dotsPerMm, options) else 0
    val rendered = renderPage(doc, index, width, options.landscape, options.mirrored, dotsPerMm, maxHeight)
    val placed = if (options.fitPage && maxHeight > 0) placeOnPaper(rendered, placeOf(options, false), dotsPerMm, showSheet = true) else rendered
    return Dots.prepareForPreview(placed, options.dither, options.threshold, options.paperType != 3)
  }

  private fun placeOf(options: PrintOptionsRecord, keepScale: Boolean) = PaperPlace(
    sheets = options.sheets,
    sheetMm = options.sheetMm.toFloat().coerceIn(100f, 400f),
    rollLength = options.rollLength,
    rollMm = options.rollMm.toFloat().coerceIn(30f, 600f),
    topMm = options.topMm.toFloat().coerceIn(-15f, 15f),
    leftMm = options.leftMm.toFloat().coerceIn(-15f, 15f),
    lengthPct = options.lengthPct.toFloat().coerceIn(90f, 110f),
    keepScale = keepScale
  )

  @Synchronized
  private fun startJob(promise: Promise): Boolean {
    if (!session.isConnected()) {
      promise.reject("ERR_PRINT", "Connect the printer first.", null)
      return false
    }
    if (jobRunning || session.isPrinting()) {
      promise.reject("ERR_PRINT", "The printer is still printing.", null)
      return false
    }
    cancelRequested = false
    jobRunning = true
    return true
  }

  /** One A4 sheet in dots on the A4 printers; no limit (0) on narrow label printers. */
  private fun maxPageHeight(width: Int, dotsPerMm: Float, options: PrintOptionsRecord): Int {
    if (width / dotsPerMm < 200f) return 0
    // A Legal page keeps its size on Legal paper.
    val length = when {
      options.sheets -> options.sheetMm
      options.rollLength == "custom" -> options.rollMm
      else -> 0.0
    }
    return Math.round(maxOf(Plans.SHEET_H_MM.toDouble(), length.coerceAtMost(400.0)).toFloat() * dotsPerMm)
  }

  /** Android 11 and older find nothing while Location is switched off, without any error: say so instead. */
  private fun requireLocationForScan() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P || Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) return
    val location = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return
    check(location.isLocationEnabled) { "Turn on Location, then search again. This Android version needs it to find Bluetooth printers." }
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
                "Allow Nearby devices for Seznik A4 in Settings so it can reach the printer."
              } else {
                "Allow Location for Seznik A4 in Settings so it can find nearby printers."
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

  /**
   * Runs a short printer command on the command thread. Anything the vendor SDK throws (socket closed
   * between the connected check and the send, Nearby devices permission revoked) rejects the promise
   * instead of crashing the app.
   */
  private fun command(promise: Promise, block: () -> Unit) {
    try {
      commands.execute {
        try {
          block()
        } catch (error: SecurityException) {
          promise.reject("ERR_PERMISSION", "Allow Nearby devices for Seznik A4 in Settings.", error)
        } catch (error: Throwable) {
          promise.reject("ERR_PRINTER", error.message ?: "The printer did not answer.", error)
        }
      }
    } catch (error: java.util.concurrent.RejectedExecutionException) {
      promise.reject("ERR_PRINTER", "The printer connection is closing.", error)
    }
  }

  private fun guarded(promise: Promise, block: () -> Unit) {
    try {
      block()
    } catch (error: IllegalStateException) {
      promise.reject("ERR_BLUETOOTH", error.message ?: "Bluetooth is not available.", error)
    } catch (error: SecurityException) {
      promise.reject("ERR_PERMISSION", "Allow Nearby devices for Seznik A4 in Settings.", error)
    } catch (error: RuntimeException) {
      // Anything else from the vendor SDK or the phone's Bluetooth must not close the app.
      promise.reject("ERR_BLUETOOTH", error.message ?: "Bluetooth did not respond. Try again.", error)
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
  private fun printPages(doc: Doc, count: Int, options: PrintOptionsRecord, promise: Promise, keepScale: Boolean, render: (Int) -> Bitmap) {
    val place = placeOf(options, keepScale)
    val dotsPerMm = session.dotsPerMm().toFloat()
    val pool: ExecutorService = Executors.newSingleThreadExecutor()
    val sdkOptions = A80Printer.PrintOptions().apply {
      density = options.density
      paperType = options.paperType
      // Dithered pages are already pure black and white.
      threshold = if (options.dither) 128 else options.threshold
      // The app counts feeds at 8 dots per mm.
      feedDots = if (session.model() == A80Printer.Model.TSPL) options.feedDots else options.feedDots * session.dotsPerMm() / 8
    }
    val copies = options.copies.coerceIn(1, 9)
    // The pages were laid out for this printer; if another one is connected meanwhile, stop.
    val printerAddress = session.connectedAddress()
    val paced = session.model() == A80Printer.Model.TSPL
    var finished = false

    fun finish(error: String?, code: String = "ERR_PRINT") {
      if (finished) return
      finished = true
      pool.execute {
        try {
          doc.close()
        } catch (_: Exception) {
        }
      }
      pool.shutdown()
      jobRunning = false
      sendEvent("onPrintProgress", mapOf("page" to count, "total" to count, "done" to true, "error" to error))
      keepScreenOn(false)
      if (error == null) promise.resolve(null) else promise.reject(code, error, null)
    }

    fun step(position: Int) {
      if (position >= count) {
        finish(null)
        return
      }
      if (cancelRequested) {
        finish("Printing stopped after page $position of $count.", STOPPED)
        return
      }
      sendEvent("onPrintProgress", mapOf("page" to position + 1, "total" to count, "done" to false, "error" to null))
      pool.execute {
        val page = try {
          val rendered = render(position)
          // Label printers have their own paper; only the A4 printers use sheets and calibration.
          val placed = if (paced) rendered else placeOnPaper(rendered, place, dotsPerMm)
          Dots.prepareForPrint(placed, options.dither, options.threshold, options.paperType != 3)
        } catch (error: Throwable) {
          finish(if (error is OutOfMemoryError) "This page is too large to print." else error.message ?: "Could not render the page.")
          return@execute
        }
        // Tattoo paper needs the heat it was given; label printers set their own.
        val heat = if (paced || options.paperType == 3) sdkOptions.density else Dots.safeDensity(page, sdkOptions.threshold, sdkOptions.density)
        main.post {
          if (printerAddress == null || session.connectedAddress() != printerAddress) {
            finish("The printer was disconnected.")
            return@post
          }
          if (cancelRequested) {
            finish(if (position == 0) "Printing was stopped." else "Printing stopped after page $position of $count.", STOPPED)
            return@post
          }
          // Pages butt together (each exactly its own length, 297 mm for A4); feed once, after the last page.
          val pageOptions = A80Printer.PrintOptions().apply {
            density = heat
            paperType = sdkOptions.paperType
            threshold = sdkOptions.threshold
            feedDots = if (position == count - 1) sdkOptions.feedDots else 0
            firstPage = position == 0
            lastPage = position == count - 1
            // Black mark sheets are joined: no paper means the pack is empty, not that the next sheet is due.
            sheets = options.sheets && !paced && options.paperType != 2
            waitSink = A80Printer.WaitSink { waiting ->
              sendEvent("onPrintProgress", mapOf("page" to position + 1, "total" to count, "done" to false, "error" to null, "waiting" to waiting))
            }
          }
          try {
            session.printBitmap(page, copies, pageOptions, object : A80Printer.Result {
              override fun onDone(message: String?) {
                // Already printed: free its 16 MB now rather than when the garbage collector gets to it.
                // (Label printers report "done" while the SDK may still be reading the bitmap.)
                if (!paced) page.recycle()
                if (cancelRequested && copies > 1 && position == count - 1) {
                  finish("Printing was stopped.", STOPPED)
                } else {
                  step(position + 1)
                }
              }

              override fun onFailed(message: String?) {
                if (cancelRequested && message == A80Printer.STOPPED_MESSAGE) finish(message, STOPPED)
                else if (message == A80Printer.NO_EDGE) finish(message, NO_EDGE)
                else if (message == LOST) finish("The printer switched off or lost the connection on page ${position + 1} of $count. Charge it, switch it on and connect again, then print from page ${position + 1}.")
                else finish(message ?: "Printing failed.")
              }
            })
          } catch (error: Throwable) {
            finish(if (error is OutOfMemoryError) "This page is too large to print." else error.message ?: "Printing failed.")
          }
        }
      }
    }

    keepScreenOn(true)
    step(0)
  }

  /** With the screen off, Android may pause the app half way through a sheet. */
  private fun keepScreenOn(on: Boolean) {
    main.post {
      try {
        val window = appContext.currentActivity?.window ?: return@post
        if (on) {
          window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
          window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
      } catch (_: RuntimeException) {
        // Only a convenience: never fail a print over it.
      }
    }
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
    /** Preview width in pixels when the printer's own size does not fit in memory. */
    const val SMALL_PREVIEW_WIDTH = 832

    /** What A80Printer and DirectPrinter say when the connection breaks. */
    private const val LOST = "The printer was disconnected."

    /** Promise code when the person stopped the job (cancelPrint), so the app does not show it as a fault. */
    const val STOPPED = "ERR_PRINT_STOPPED"

    /** Promise code when the page is out but the paper has no mark or sheet end: the wrong paper is chosen. */
    const val NO_EDGE = "ERR_PAPER_EDGE"
  }
}
