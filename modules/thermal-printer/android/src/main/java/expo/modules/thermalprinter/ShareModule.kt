package expo.modules.thermalprinter

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File

/** Serves our own files to other apps (WhatsApp) when sharing a bill. */
class A4ShareFileProvider : FileProvider()

class ShareOutRecord : Record {
  @Field val uri: String = ""
  @Field val mimeType: String = "application/pdf"
  @Field val text: String? = null
  @Field val title: String? = null
  /** "whatsapp" sends straight to WhatsApp (or WhatsApp Business); anything else opens the share sheet. */
  @Field val target: String? = null
  /** Digits with country code (e.g. 919812345678): opens that WhatsApp chat. */
  @Field val phone: String? = null
}

/**
 * Files other apps send to us (WhatsApp "Share", "Open with"), and sharing our bills out.
 * Incoming files are copied into the cache right away: the permission to read them
 * ends when the other app's grant does.
 */
class ShareModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** Intents already handed to JS, so a reload does not print the same thing twice. */
  private val handled = java.util.Collections.newSetFromMap(java.util.WeakHashMap<Intent, Boolean>())

  @Volatile
  private var pending: Intent? = null

  override fun definition() = ModuleDefinition {
    Name("A4Share")

    Events("onShare")

    OnNewIntent { intent ->
      if (isIncoming(intent)) {
        pending = intent
        sendEvent("onShare", mapOf("action" to (intent.action ?: "")))
      }
    }

    /** Shared files and text waiting for the app, or null. Each share is returned once. */
    AsyncFunction("takeShared") {
      val intent = pending?.takeIf { it !in handled }
        ?: appContext.currentActivity?.intent?.takeIf { isIncoming(it) && it !in handled }
        ?: return@AsyncFunction null
      handled.add(intent)
      pending = null
      read(intent)
    }

    AsyncFunction("shareFile") { options: ShareOutRecord ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val file = File(Uri.parse(options.uri).path ?: options.uri)
      if (!file.exists()) throw IllegalArgumentException("The file to share is missing.")
      val contentUri = FileProvider.getUriForFile(context, "${context.packageName}.a4share", file)

      val send = Intent(Intent.ACTION_SEND).apply {
        type = options.mimeType
        putExtra(Intent.EXTRA_STREAM, contentUri)
        options.text?.takeIf { it.isNotBlank() }?.let { putExtra(Intent.EXTRA_TEXT, it) }
        options.title?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
        clipData = ClipData.newRawUri(file.name, contentUri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }

      if (options.target == "whatsapp") {
        val pkg = listOf("com.whatsapp", "com.whatsapp.w4b").firstOrNull { installed(it) }
        if (pkg != null) {
          send.setPackage(pkg)
          options.phone?.filter { it.isDigit() }?.takeIf { it.length >= 10 }?.let {
            send.putExtra("jid", "$it@s.whatsapp.net")
          }
          try {
            activity.startActivity(send)
            return@AsyncFunction "whatsapp"
          } catch (_: ActivityNotFoundException) {
            send.setPackage(null)
            send.removeExtra("jid")
          }
        }
      }
      activity.startActivity(Intent.createChooser(send, options.title ?: "Share"))
      "chooser"
    }

    Function("isWhatsAppInstalled") {
      installed("com.whatsapp") || installed("com.whatsapp.w4b")
    }

    /** Opens WhatsApp itself so people can pick a file to share back to us. */
    Function("openWhatsApp") {
      val activity = appContext.currentActivity ?: return@Function false
      val pkg = listOf("com.whatsapp", "com.whatsapp.w4b").firstOrNull { installed(it) } ?: return@Function false
      val launch = context.packageManager.getLaunchIntentForPackage(pkg) ?: return@Function false
      activity.startActivity(launch)
      true
    }
  }

  private fun installed(pkg: String): Boolean =
    try {
      if (Build.VERSION.SDK_INT >= 33) {
        context.packageManager.getPackageInfo(pkg, android.content.pm.PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.getPackageInfo(pkg, 0)
      }
      true
    } catch (_: Exception) {
      false
    }

  private fun isIncoming(intent: Intent): Boolean {
    val action = intent.action ?: return false
    return when (action) {
      Intent.ACTION_SEND, Intent.ACTION_SEND_MULTIPLE -> true
      Intent.ACTION_VIEW -> intent.data?.scheme.let { it == "content" || it == "file" }
      else -> false
    }
  }

  private fun read(intent: Intent): Map<String, Any?> {
    val uris = mutableListOf<Uri>()
    when (intent.action) {
      Intent.ACTION_VIEW -> intent.data?.let { uris.add(it) }
      Intent.ACTION_SEND -> streamExtra(intent)?.let { uris.add(it) }
      Intent.ACTION_SEND_MULTIPLE -> uris.addAll(streamListExtra(intent))
    }
    if (uris.isEmpty()) {
      intent.clipData?.let { clip -> for (i in 0 until clip.itemCount) clip.getItemAt(i).uri?.let { uris.add(it) } }
    }

    val folder = File(context.cacheDir, "shared").apply { mkdirs() }
    // Keep the cache small: drop what earlier shares left behind (older than a day).
    folder.listFiles()?.forEach { if (System.currentTimeMillis() - it.lastModified() > 86_400_000L) it.delete() }

    val files = uris.distinct().mapIndexedNotNull { index, uri -> copyIn(uri, intent.type, folder, index) }
    val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
    return mapOf(
      "files" to files,
      "text" to text?.takeIf { it.isNotBlank() },
      "subject" to intent.getStringExtra(Intent.EXTRA_SUBJECT),
      "source" to (intent.`package` ?: referrer()),
    )
  }

  private fun referrer(): String? =
    try {
      appContext.currentActivity?.referrer?.host
    } catch (_: Exception) {
      null
    }

  @Suppress("DEPRECATION")
  private fun streamExtra(intent: Intent): Uri? =
    if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
    else intent.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri

  @Suppress("DEPRECATION")
  private fun streamListExtra(intent: Intent): List<Uri> =
    (if (Build.VERSION.SDK_INT >= 33) intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
    else intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM))?.filterNotNull() ?: emptyList()

  private fun copyIn(uri: Uri, intentType: String?, folder: File, index: Int): Map<String, Any?>? {
    return try {
      val resolver = context.contentResolver
      var name: String? = null
      var size: Long = -1
      if (uri.scheme == "content") {
        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor ->
          if (cursor.moveToFirst()) {
            val n = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val s = cursor.getColumnIndex(OpenableColumns.SIZE)
            if (n >= 0) name = cursor.getString(n)
            if (s >= 0 && !cursor.isNull(s)) size = cursor.getLong(s)
          }
        }
      } else {
        name = uri.lastPathSegment
      }
      var mime = resolver.getType(uri)
        ?: intentType?.takeIf { !it.contains('*') }
        ?: name?.substringAfterLast('.', "")?.let { MimeTypeMap.getSingleton().getMimeTypeFromExtension(it.lowercase()) }
        ?: "application/octet-stream"
      if (mime == "application/octet-stream" && name != null) {
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(name!!.substringAfterLast('.', "").lowercase())?.let { mime = it }
      }
      val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime)
      val baseName = (name ?: "shared-${index + 1}${ext?.let { ".$it" } ?: ""}")
        .replace(Regex("[^\\w.\\- ]+"), "_").take(80)
      val target = File(folder, "${System.currentTimeMillis()}-$index-$baseName")
      resolver.openInputStream(uri)?.use { input -> target.outputStream().use { input.copyTo(it) } } ?: return null
      mapOf(
        "uri" to Uri.fromFile(target).toString(),
        "name" to (name ?: baseName),
        "mimeType" to mime,
        "size" to if (size >= 0) size.toDouble() else target.length().toDouble(),
      )
    } catch (error: Exception) {
      null
    }
  }
}
