package expo.modules.thermalprinter

import android.graphics.Bitmap
import android.os.Handler
import android.os.Looper
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/** What A80Printer and DirectPrinter say when the connection breaks. */
private const val LOST = "The printer was disconnected."

/** Told how a print goes: the app's own prints (ThermalPrinterModule) and those from other apps (A4PrintService). Called on any thread. */
internal interface PrintJobListener {
  /** A page is being prepared and sent. Pages count from 1. */
  fun onPage(page: Int, total: Int)

  /** Separate sheets: waiting for the next one (true), or going on (false). */
  fun onWaiting(page: Int, total: Int, waiting: Boolean)

  /** Once, at the end. `page` is the last page that was started; `error` is null when everything is out. */
  fun onEnd(page: Int, total: Int, error: String?, code: String)
}

internal fun placeOf(options: PrintOptionsRecord, keepScale: Boolean) = PaperPlace(
  sheets = options.sheets,
  sheetMm = options.sheetMm.toFloat().coerceIn(100f, 400f),
  rollLength = options.rollLength,
  rollMm = options.rollMm.toFloat().coerceIn(30f, 600f),
  topMm = options.topMm.toFloat().coerceIn(-15f, 15f),
  leftMm = options.leftMm.toFloat().coerceIn(-15f, 15f),
  lengthPct = options.lengthPct.toFloat().coerceIn(90f, 110f),
  keepScale = keepScale
)

/** One A4 sheet in dots on the A4 printers; no limit (0) on narrow label printers. */
internal fun maxPageHeight(width: Int, dotsPerMm: Float, options: PrintOptionsRecord): Int {
  if (width / dotsPerMm < 200f) return 0
  // A Legal page keeps its size on Legal paper.
  val length = when {
    options.sheets -> options.sheetMm
    options.rollLength == "custom" -> options.rollMm
    else -> 0.0
  }
  return Math.round(maxOf(Plans.SHEET_H_MM.toDouble(), length.coerceAtMost(400.0)).toFloat() * dotsPerMm)
}

/**
 * Renders and prints pages one at a time on a worker thread, so a long PDF never needs
 * every page in memory at once. The caller holds the printer (PrinterHub.begin) and lets go of it in onEnd.
 */
internal fun runPrintJob(
  doc: Doc,
  count: Int,
  options: PrintOptionsRecord,
  keepScale: Boolean,
  maxCopies: Int,
  listener: PrintJobListener,
  render: (Int) -> Bitmap
) {
  val session = PrinterHub.session
  val main = Handler(Looper.getMainLooper())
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
  val copies = options.copies.coerceIn(1, maxCopies)
  // The pages were laid out for this printer; if another one is connected meanwhile, stop.
  val printerAddress = session.connectedAddress()
  val paced = session.model() == A80Printer.Model.TSPL
  var finished = false
  var tried = 0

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
    listener.onEnd(tried, count, error, code)
  }

  fun step(position: Int) {
    if (position >= count) {
      finish(null)
      return
    }
    if (PrinterHub.cancelRequested) {
      finish("Printing stopped after page $position of $count.", ThermalPrinterModule.STOPPED)
      return
    }
    tried = position + 1
    listener.onPage(position + 1, count)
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
        if (PrinterHub.cancelRequested) {
          finish(if (position == 0) "Printing was stopped." else "Printing stopped after page $position of $count.", ThermalPrinterModule.STOPPED)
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
          waitSink = A80Printer.WaitSink { waiting -> listener.onWaiting(position + 1, count, waiting) }
        }
        try {
          session.printBitmap(page, copies, pageOptions, object : A80Printer.Result {
            override fun onDone(message: String?) {
              // Already printed: free its 16 MB now rather than when the garbage collector gets to it.
              // (Label printers report "done" while the SDK may still be reading the bitmap.)
              if (!paced) page.recycle()
              if (PrinterHub.cancelRequested && copies > 1 && position == count - 1) {
                finish("Printing was stopped.", ThermalPrinterModule.STOPPED)
              } else {
                step(position + 1)
              }
            }

            override fun onFailed(message: String?) {
              if (PrinterHub.cancelRequested && message == A80Printer.STOPPED_MESSAGE) finish(message, ThermalPrinterModule.STOPPED)
              else if (message == A80Printer.NO_EDGE) finish(message, ThermalPrinterModule.NO_EDGE)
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

  step(0)
}
