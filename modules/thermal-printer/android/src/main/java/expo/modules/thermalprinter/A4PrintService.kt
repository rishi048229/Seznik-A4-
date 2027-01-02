package expo.modules.thermalprinter

import android.bluetooth.BluetoothAdapter
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.PowerManager
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentInfo
import android.print.PrinterCapabilitiesInfo
import android.print.PrinterId
import android.print.PrinterInfo
import android.printservice.PrintJob
import android.printservice.PrintService
import android.printservice.PrinterDiscoverySession
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException

/**
 * Puts the printer in Android's own Print menu, so Chrome, WhatsApp, Gallery and the rest can print on it. Android
 * starts this by itself; the app need not be open. Jobs print one after another, through the same connection and the
 * same steps as the app's own prints (PrinterHub, runPrintJob), with the paper and darkness last used in the app.
 *
 * Android calls every method here on the main thread, and PrintJob may only be used there.
 */
class A4PrintService : PrintService() {
  private enum class Step { READING, CONNECTING, PRINTING }

  private class Work(val job: PrintJob, val address: String, val copies: Int) {
    var step = Step.READING
    var file: File? = null
    var ended = false

    @Volatile
    var cancelled = false
  }

  private val main = Handler(Looper.getMainLooper())
  private val files: ExecutorService = Executors.newSingleThreadExecutor()
  private val queue = ArrayDeque<PrintJob>()
  private var current: Work? = null
  private var closed = false
  private var wakeLock: PowerManager.WakeLock? = null
  private val retry = Runnable { next() }

  // ---------------------------------------------------------------------------
  // Printers

  override fun onCreatePrinterDiscoverySession(): PrinterDiscoverySession = Discovery()

  private inner class Discovery : PrinterDiscoverySession() {
    private var receiver: BroadcastReceiver? = null

    override fun onStartPrinterDiscovery(priorityList: List<PrinterId>) {
      refresh()
      PrinterHub.onPrinterKnown = { refresh() }
      if (receiver != null) return
      val changes = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) = refresh()
      }
      val filter = IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        registerReceiver(changes, filter, Context.RECEIVER_EXPORTED)
      } else {
        registerReceiver(changes, filter)
      }
      receiver = changes
    }

    override fun onStopPrinterDiscovery() = stop()

    override fun onValidatePrinters(printerIds: List<PrinterId>) = refresh()

    override fun onStartPrinterStateTracking(printerId: PrinterId) = refresh()

    override fun onStopPrinterStateTracking(printerId: PrinterId) {}

    override fun onDestroy() = stop()

    private fun stop() {
      val active = receiver ?: return
      receiver = null
      PrinterHub.onPrinterKnown = null
      try {
        unregisterReceiver(active)
      } catch (_: IllegalArgumentException) {
      }
    }

    private fun refresh() {
      if (isDestroyed) return
      val found = SystemPrint.printers(this@A4PrintService).map { describe(it) }
      val ids = found.map { it.id }
      val gone = printers.map { it.id }.filter { it !in ids }
      if (gone.isNotEmpty()) removePrinters(gone)
      if (found.isNotEmpty()) addPrinters(found)
    }
  }

  private fun describe(printer: SystemPrint.Known): PrinterInfo {
    val id = generatePrinterId(printer.address)
    val on = SystemPrint.bluetoothOn()
    // The head's resolution follows from the name, as when printing (A80Printer.isHd).
    val dpi = if (A80Printer.isHd(printer.name)) 300 else 203
    val can = PrinterCapabilitiesInfo.Builder(id)
      .addMediaSize(PrintAttributes.MediaSize.ISO_A4, true)
      .addResolution(PrintAttributes.Resolution("$dpi", "$dpi dpi", dpi, dpi), true)
      .setColorModes(PrintAttributes.COLOR_MODE_MONOCHROME, PrintAttributes.COLOR_MODE_MONOCHROME)
      .setDuplexModes(PrintAttributes.DUPLEX_MODE_NONE, PrintAttributes.DUPLEX_MODE_NONE)
      // In thousandths of an inch: 2 mm, and 4 mm at the end, where a sheet must stop (SHEET_END_MM).
      .setMinMargins(PrintAttributes.Margins(80, 80, 80, 160))
      .build()
    val status = when {
      !on -> PrinterInfo.STATUS_UNAVAILABLE
      PrinterHub.busy -> PrinterInfo.STATUS_BUSY
      else -> PrinterInfo.STATUS_IDLE
    }
    return PrinterInfo.Builder(id, printer.name, status)
      .setDescription(if (on) printer.family else "Turn on Bluetooth")
      .setCapabilities(can)
      .build()
  }

  // ---------------------------------------------------------------------------
  // Jobs

  override fun onPrintJobQueued(printJob: PrintJob) {
    queue.addLast(printJob)
    next()
  }

  override fun onRequestCancelPrintJob(printJob: PrintJob) {
    val work = current
    if (work == null || work.job != printJob) {
      queue.remove(printJob)
      tell { printJob.cancel() }
      return
    }
    tell { printJob.setStatus("Stopping after this page") }
    stop(work)
  }

  /** The page that is printing is always finished. */
  private fun stop(work: Work) {
    work.cancelled = true
    PrinterHub.cancelRequested = true
    when (work.step) {
      Step.READING -> Unit
      Step.CONNECTING -> PrinterHub.session.disconnect()
      Step.PRINTING -> PrinterHub.session.skipRemainingCopies()
    }
  }

  override fun onDestroy() {
    // Switched off in the phone's settings.
    closed = true
    queue.clear()
    main.removeCallbacks(retry)
    current?.let { stop(it) }
    files.shutdown()
    super.onDestroy()
  }

  private fun next() {
    main.removeCallbacks(retry)
    if (closed || current != null) return
    while (true) {
      val job = queue.firstOrNull() ?: return
      var queued = false
      tell { queued = job.isQueued }
      if (queued) break
      queue.removeFirst()
    }
    val job = queue.first()
    if (PrinterHub.appConnecting || !PrinterHub.begin(PrinterHub.Owner.SYSTEM)) {
      tell { job.setStatus("Waiting for another print to finish") }
      main.postDelayed(retry, BUSY_RETRY_MS)
      return
    }
    queue.removeFirst()
    begin(job)
  }

  private fun begin(job: PrintJob) {
    val info = job.info
    val work = Work(job, info.printerId?.localId ?: "", info.copies)
    current = work
    stayAwake()
    tell {
      job.start()
      job.setStatus("Getting the pages")
    }
    if (!SystemPrint.allowed(this)) {
      end(work, "Allow Nearby devices for Seznik A4 in the phone's settings, then print again.")
      return
    }
    val data: ParcelFileDescriptor? = try {
      job.document.data
    } catch (_: RuntimeException) {
      null
    }
    if (data == null) {
      end(work, UNREADABLE)
      return
    }
    val photo = job.document.info.contentType == PrintDocumentInfo.CONTENT_TYPE_PHOTO
    val pages: Array<PageRange>? = info.pages
    val options = SystemPrint.options(this, photo).apply { copies = work.copies }
    val file = File(File(cacheDir, FOLDER).apply { mkdirs() }, "${System.nanoTime()}.pdf")
    work.file = file
    inBackground(work) {
      // Left behind when the phone ended the app in the middle of a job.
      file.parentFile?.listFiles()?.forEach { it.delete() }
      ParcelFileDescriptor.AutoCloseInputStream(data).use { input ->
        FileOutputStream(file).use { output -> input.copyTo(output) }
      }
      main.post { connect(work, options, pages) }
    }
  }

  private fun connect(work: Work, options: PrintOptionsRecord, pages: Array<PageRange>?) {
    if (work.ended) return
    if (work.cancelled) {
      end(work, A80Printer.STOPPED_MESSAGE)
      return
    }
    work.step = Step.CONNECTING
    tell { work.job.setStatus("Connecting to the printer") }
    try {
      PrinterHub.connectForSystem(work.address, object : A80Printer.Result {
        override fun onDone(message: String?) = openFile(work, options, pages)

        override fun onFailed(message: String?) = end(work, message ?: "Could not connect to the printer.")
      })
    } catch (error: RuntimeException) {
      end(work, error.message ?: "Could not connect to the printer.")
    }
  }

  private fun openFile(work: Work, options: PrintOptionsRecord, pages: Array<PageRange>?) {
    if (work.ended) return
    if (work.cancelled) {
      end(work, A80Printer.STOPPED_MESSAGE)
      return
    }
    work.step = Step.PRINTING
    inBackground(work) {
      val doc = Doc.open(this, work.file?.absolutePath ?: throw IllegalStateException(UNREADABLE))
      val indexes = pagesOf(pages, doc.pageCount)
      main.post { print(work, doc, indexes, options) }
    }
  }

  private fun print(work: Work, doc: Doc, indexes: List<Int>, options: PrintOptionsRecord) {
    val session = PrinterHub.session
    val width = session.pageWidthDots()
    val dotsPerMm = session.dotsPerMm().toFloat()
    val maxHeight = maxPageHeight(width, dotsPerMm, options)
    runPrintJob(doc, indexes.size, options, false, Int.MAX_VALUE, object : PrintJobListener {
      override fun onPage(page: Int, total: Int) {
        main.post {
          if (work.ended) return@post
          stayAwake()
          tell {
            work.job.setProgress((page - 1f) / total)
            if (!work.cancelled) work.job.setStatus("Printing page $page of $total")
          }
        }
      }

      override fun onWaiting(page: Int, total: Int, waiting: Boolean) {
        main.post {
          if (work.ended) return@post
          tell {
            if (waiting) {
              work.job.block("Put in a sheet of paper")
            } else {
              work.job.start()
              work.job.setStatus("Printing page $page of $total")
            }
          }
        }
      }

      override fun onEnd(page: Int, total: Int, error: String?, code: String) {
        // The last page is out, and only the edge of the paper was not found: printing it again would waste a page.
        val printed = code == ThermalPrinterModule.NO_EDGE && page == total && work.copies <= 1
        val text = when {
          error == null || printed -> null
          code == ThermalPrinterModule.NO_EDGE -> "Stopped after page $page: no sheet end or black mark found. Check the paper type in Seznik A4."
          else -> error
        }
        main.post { end(work, text) }
      }
    }) { position ->
      val index = indexes[position]
      val (across, along) = Plans.sourceSize(doc, index)
      // A page lying on its side is turned, so it comes out at full size.
      val sideways = across > along && across * 25.4 / 72 > HEAD_MM
      renderPage(doc, index, width, sideways, false, dotsPerMm, maxHeight)
    }
  }

  /** Tells Android how it went and goes on with the next job. `error` is null when everything is out. */
  private fun end(work: Work, error: String?) {
    if (work.ended) return
    work.ended = true
    PrinterHub.end()
    work.file?.delete()
    tell {
      when {
        error == null -> {
          if (work.job.isBlocked) work.job.start()
          work.job.setProgress(1f)
          work.job.complete()
        }
        work.cancelled -> work.job.cancel()
        else -> work.job.fail(error)
      }
    }
    current = null
    wakeLock?.let { if (it.isHeld) it.release() }
    PrinterHub.closeWhenIdle()
    next()
  }

  private fun inBackground(work: Work, block: () -> Unit) {
    try {
      files.execute {
        try {
          block()
        } catch (error: Throwable) {
          val text = if (error is IllegalArgumentException) error.message ?: UNREADABLE else UNREADABLE
          main.post { end(work, text) }
        }
      }
    } catch (_: RejectedExecutionException) {
      end(work, A80Printer.STOPPED_MESSAGE)
    }
  }

  /** The screen may go off while pages print. Taken again for every page, so it can never be held for ever. */
  private fun stayAwake() {
    try {
      val lock = wakeLock ?: (getSystemService(Context.POWER_SERVICE) as PowerManager)
        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "seznik:system-print")
        .apply { setReferenceCounted(false) }
        .also { wakeLock = it }
      lock.acquire(WAKE_MS)
    } catch (_: RuntimeException) {
      // Only a convenience: never fail a print over it.
    }
  }

  /** The print menu may have dropped the job meanwhile: reporting on it must not close the app. */
  private fun tell(block: () -> Unit) {
    try {
      block()
    } catch (_: RuntimeException) {
    }
  }

  companion object {
    private const val FOLDER = "system-print"
    private const val UNREADABLE = "Could not read the pages from the other app. Try again."
    private const val BUSY_RETRY_MS = 2000L
    private const val WAKE_MS = 30 * 60 * 1000L
    /** The widest page the head takes at full size (renderPage: the 208 mm head and 8 mm more). */
    private const val HEAD_MM = 216.0

    /**
     * The pages to print, from 0. Android usually leaves only the chosen pages in the file and says "all"; a range that
     * is outside the file means the same.
     */
    internal fun pagesOf(ranges: Array<PageRange>?, count: Int): List<Int> {
      val all = (0 until count).toList()
      val chosen = (ranges ?: return all).flatMap { range -> (maxOf(0, range.start)..minOf(count - 1, range.end)).toList() }
      return chosen.distinct().ifEmpty { all }
    }
  }
}
