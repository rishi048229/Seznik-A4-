package expo.modules.thermalprinter

import android.app.Application
import android.content.Context
import android.os.Handler
import android.os.Looper
import java.util.Locale

/**
 * The one printer connection of this process, and who is printing on it: the app itself (ThermalPrinterModule) or Android
 * for another app (A4PrintService). The vendor SDK keeps one printer per process, so two sessions would take each
 * other's answers.
 */
internal object PrinterHub {
  enum class Owner { APP, SYSTEM }

  const val SYSTEM_BUSY = "The printer is busy with a print from another app. Try again when it is done."

  /** A connection made for another app's print is closed this long after it, so other phones can use the printer. */
  private const val IDLE_MS = 60_000L

  private val main = Handler(Looper.getMainLooper())
  private var application: Application? = null

  val session: A80Printer by lazy {
    A80Printer().apply {
      setStateSink { connected, name, address ->
        if (connected && address != null) {
          application?.let { SystemPrint.rememberPrinter(it, name ?: "", address) }
          onPrinterKnown?.invoke()
        }
        appSink?.invoke(connected, name, address)
      }
    }
  }

  @Volatile
  private var owner: Owner? = null

  /** Set to end the running job after the page that is printing. */
  @Volatile
  var cancelRequested = false

  val busy get() = owner != null
  val appBusy get() = owner == Owner.APP
  val systemBusy get() = owner == Owner.SYSTEM

  // Main thread only, from here on.
  private var appModule: Any? = null
  private var appSink: ((Boolean, String?, String?) -> Unit)? = null
  private var appVisible = false
  private var appConnects = 0
  private var openedForSystem = false

  /** The print menu is open: it lists a printer that was connected meanwhile. */
  var onPrinterKnown: (() -> Unit)? = null

  /** The app is opening a connection somebody asked for: another app's print must wait, not cut it off. */
  val appConnecting get() = appConnects > 0

  private val closeIdle = Runnable {
    if (openedForSystem && !busy && !appVisible && !appConnecting) {
      openedForSystem = false
      session.disconnect()
    }
  }

  fun install(app: Application) {
    application = app
  }

  /** Takes the printer for one job. False while another job has it. The winner calls [end]. */
  @Synchronized
  fun begin(by: Owner): Boolean {
    if (owner != null || session.isPrinting()) return false
    cancelRequested = false
    owner = by
    return true
  }

  @Synchronized
  fun end() {
    owner = null
  }

  /** The app's module started: it hears about the connection from now on. */
  fun attach(module: Any, sink: (Boolean, String?, String?) -> Unit) {
    appModule = module
    appSink = sink
  }

  /** The app closed (or reloaded). A page that is printing for another app goes on. */
  fun detach(module: Any) {
    if (appModule !== module) return
    appModule = null
    appSink = null
    appVisible = false
    session.stopScan()
    if (systemBusy) openedForSystem = true else session.disconnect()
  }

  fun appShown(visible: Boolean) {
    appVisible = visible
    // The app shows this printer as connected now: it stays connected, like one picked there.
    if (visible) openedForSystem = false
  }

  fun connectFromApp(address: String, result: A80Printer.Result) {
    appConnects++
    try {
      session.connect(address, object : A80Printer.Result {
        override fun onDone(message: String?) {
          appConnects--
          openedForSystem = false
          result.onDone(message)
        }

        override fun onFailed(message: String?) {
          appConnects--
          result.onFailed(message)
        }
      })
    } catch (error: RuntimeException) {
      appConnects--
      throw error
    }
  }

  fun connectForSystem(address: String, result: A80Printer.Result) {
    main.removeCallbacks(closeIdle)
    val hadOne = session.connectedAddress() != null
    session.connect(address, object : A80Printer.Result {
      override fun onDone(message: String?) {
        if (!hadOne && !appVisible) openedForSystem = true
        result.onDone(message)
      }

      override fun onFailed(message: String?) = result.onFailed(message)
    })
  }

  fun closeWhenIdle() {
    main.removeCallbacks(closeIdle)
    main.postDelayed(closeIdle, IDLE_MS)
  }

  /** Seznik printers only. Same rule as seznikFamily in src/lib/printer/models.ts. */
  fun familyOf(vararg names: String?): String? {
    for (raw in names) {
      val name = (raw ?: "").trim().lowercase(Locale.ROOT)
      if (name.startsWith("seznik_a4lite_") || name.startsWith("c80")) return "Seznik A4 Lite"
      if (name.startsWith("a80")) return "Seznik A4 HD"
    }
    return null
  }
}
