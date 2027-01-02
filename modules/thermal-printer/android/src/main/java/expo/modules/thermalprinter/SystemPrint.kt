package expo.modules.thermalprinter

import android.Manifest
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.print.PrintManager
import android.provider.Settings
import org.json.JSONException
import org.json.JSONObject

/** What the system print service needs while the app is not open: the last printer and the saved print settings. */
internal object SystemPrint {
  private const val FILE = "a4_system_print"
  private const val OPTIONS = "options"
  private const val LAST_ADDRESS = "lastAddress"
  private const val LAST_NAME = "lastName"
  /** Settings.Secure.DISABLED_PRINT_SERVICES: from Android 7 a print service is on unless it is in this list. */
  private const val DISABLED_SERVICES = "disabled_print_services"

  class Known(val name: String, val family: String, val address: String)

  private fun prefs(context: Context) = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  /** `json`: { document, photo }, each the values of nativePrintOptions (src/lib/printer/settings.ts). */
  fun saveOptions(context: Context, json: String) {
    prefs(context).edit().putString(OPTIONS, json).apply()
  }

  /** The settings last used for documents or photos. Pages, copies and orientation come from the print menu. */
  fun options(context: Context, photo: Boolean): PrintOptionsRecord {
    val saved = try {
      JSONObject(prefs(context).getString(OPTIONS, null) ?: "{}").optJSONObject(if (photo) "photo" else "document")
    } catch (_: JSONException) {
      null
    } ?: JSONObject()
    val options = PrintOptionsRecord()
    // The app's own defaults until it has been opened once: standard heat, photos in dots.
    options.density = saved.optInt("density", 7)
    options.dither = saved.optBoolean("dither", photo)
    options.paperType = saved.optInt("paperType", options.paperType)
    options.threshold = saved.optInt("threshold", options.threshold)
    options.feedDots = saved.optInt("feedDots", options.feedDots)
    options.sheets = saved.optBoolean("sheets", options.sheets)
    options.sheetMm = saved.optDouble("sheetMm", options.sheetMm)
    options.rollLength = saved.optString("rollLength", options.rollLength)
    options.rollMm = saved.optDouble("rollMm", options.rollMm)
    options.topMm = saved.optDouble("topMm", options.topMm)
    options.leftMm = saved.optDouble("leftMm", options.leftMm)
    options.lengthPct = saved.optDouble("lengthPct", options.lengthPct)
    return options
  }

  fun rememberPrinter(context: Context, name: String, address: String) {
    if (PrinterHub.familyOf(name) == null) return
    prefs(context).edit().putString(LAST_ADDRESS, address).putString(LAST_NAME, name).apply()
  }

  /** Android 12 and later ask for "Nearby devices"; before that, Bluetooth needs no question. */
  fun allowed(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

  @Suppress("DEPRECATION")
  fun bluetoothOn(): Boolean = try {
    BluetoothAdapter.getDefaultAdapter()?.isEnabled == true
  } catch (_: SecurityException) {
    false
  }

  /** The Seznik printer used last, then the other paired ones, with the names the app shows. Main thread. */
  fun printers(context: Context): List<Known> {
    if (!allowed(context)) return emptyList()
    val paired = try {
      PrinterHub.session.pairedDevices().mapNotNull { device ->
        PrinterHub.familyOf(device.btName, device.name)?.let { Known(device.name, it, device.address) }
      }
    } catch (_: RuntimeException) {
      // Bluetooth is off: the phone lists no paired devices then.
      emptyList<Known>()
    }
    val saved = prefs(context)
    val address = saved.getString(LAST_ADDRESS, null) ?: return paired
    val name = saved.getString(LAST_NAME, null) ?: return paired
    val last = paired.firstOrNull { it.address.equals(address, ignoreCase = true) }
      ?: PrinterHub.familyOf(name)?.let { Known(name, it, address) }
      ?: return paired
    return listOf(last) + paired.filter { it !== last }
  }

  /** "on", "off", "unknown", or "unsupported" on phones without printing. */
  fun state(context: Context): String {
    val app = context.applicationContext
    if (!app.packageManager.hasSystemFeature(PackageManager.FEATURE_PRINTING)) return "unsupported"
    val service = ComponentName(app, A4PrintService::class.java)
    return try {
      val on = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val manager = app.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return "unsupported"
        manager.isPrintServiceEnabled(service)
      } else {
        val off = Settings.Secure.getString(app.contentResolver, DISABLED_SERVICES) ?: ""
        off.split(':').none { ComponentName.unflattenFromString(it) == service }
      }
      if (on) "on" else "off"
    } catch (_: RuntimeException) {
      "unknown"
    }
  }

  fun openSettings(context: Context): Boolean {
    val intent = Intent(Settings.ACTION_PRINT_SETTINGS)
    if (context !is Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return try {
      context.startActivity(intent)
      true
    } catch (_: ActivityNotFoundException) {
      false
    } catch (_: SecurityException) {
      false
    }
  }
}

/** "Settings" and "Add printer" in the phone's print menu: opens the app's printer page, and shows nothing itself. */
class PrintSettingsActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val page = Intent(Intent.ACTION_VIEW, Uri.parse("a4app://connect"))
      .setPackage(packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      startActivity(page)
    } catch (_: ActivityNotFoundException) {
      packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    }
    finish()
  }
}
