package expo.modules.thermalprinter

import android.app.Application
import android.os.Build
import android.util.Log
import expo.modules.core.interfaces.ApplicationLifecycleListener
import java.io.File
import java.util.Date

class ThermalPrinterApplicationLifecycleListener : ApplicationLifecycleListener {
  override fun onCreate(application: Application) {
    CrashReport.install(application)
    A80Printer.initSdk(application)
    PrinterHub.install(application)
  }
}

/**
 * Keeps the last crash's details so the next launch can show them (and they can be
 * shared) without a USB cable. The crash itself still happens as normal.
 */
object CrashReport {
  private const val FILE = "last-crash.txt"
  private var file: File? = null

  fun install(application: Application) {
    file = File(application.filesDir, FILE)
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        val version = try {
          application.packageManager.getPackageInfo(application.packageName, 0).versionName
        } catch (_: Throwable) {
          "?"
        }
        file?.writeText(
          buildString {
            appendLine("Seznik A4 $version crashed")
            appendLine("Time: ${Date()}")
            appendLine("Phone: ${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
            appendLine("Thread: ${thread.name}")
            appendLine()
            append(Log.getStackTraceString(error))
          }
        )
      } catch (_: Throwable) {
      }
      previous?.uncaughtException(thread, error)
    }
  }

  /** Returns the saved report once, then forgets it. */
  fun take(): String? {
    val current = file ?: return null
    if (!current.exists()) return null
    return try {
      current.readText().also { current.delete() }
    } catch (_: Throwable) {
      null
    }
  }
}
