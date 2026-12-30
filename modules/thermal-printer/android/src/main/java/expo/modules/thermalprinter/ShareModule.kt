package expo.modules.thermalprinter

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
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

class SaveOutRecord : Record {
  @Field val uri: String = ""
  @Field val name: String = "document.pdf"
  @Field val mimeType: String = "application/octet-stream"
}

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
      val file = shareOutCopy(File(Uri.parse(options.uri).path ?: options.uri))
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

    /**
     * Puts a copy in the phone's own storage, Download/A4 Seznik, where every file manager shows it. Needs no
     * permission on Android 10 and newer. Returns the folder and name, or null on older phones (the app then asks
     * for a folder).
     */
    AsyncFunction("saveToPhone") { options: SaveOutRecord ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return@AsyncFunction null
      val source = ownFile(File(Uri.parse(options.uri).path ?: options.uri))
      val resolver = context.contentResolver
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, options.name)
        put(MediaStore.MediaColumns.MIME_TYPE, options.mimeType)
        put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/$SAVE_FOLDER")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val target = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
        ?: throw IllegalStateException("The phone did not allow saving the file.")
      try {
        val out = resolver.openOutputStream(target) ?: throw IllegalStateException("The phone did not allow saving the file.")
        out.use { sink -> source.inputStream().use { it.copyTo(sink) } }
        resolver.update(target, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
      } catch (error: Throwable) {
        // Never leave half a file behind.
        resolver.delete(target, null, null)
        throw error
      }
      "${Environment.DIRECTORY_DOWNLOADS}/$SAVE_FOLDER"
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

  /**
   * The provider only serves the share-out folder (res/xml/a4_share_paths.xml), so the file being shared is copied
   * there first. Only our own cache and documents can be shared, never the databases or preferences next to them.
   */
  private fun shareOutCopy(source: File): File {
    val real = ownFile(source)
    val root = File(context.cacheDir, "share-out")
    // The other app may still be reading an earlier one: only copies older than a day are dropped.
    root.listFiles()?.forEach { if (System.currentTimeMillis() - it.lastModified() > 86_400_000L) it.deleteRecursively() }
    val folder = File(root, System.nanoTime().toString()).apply { mkdirs() }
    return real.copyTo(File(folder, source.name), overwrite = true)
  }

  /** Only our own cache and documents may leave the app. */
  private fun ownFile(source: File): File {
    val real = source.canonicalFile
    val allowed = listOf(context.cacheDir, context.filesDir).any { real.path.startsWith(it.canonicalPath + File.separator) }
    if (!allowed || !real.isFile) throw IllegalArgumentException("The file is missing. Make it again.")
    return real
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
      // Only content:// ("Open with"). file:// URIs are refused: another app could point them at our private files.
      Intent.ACTION_VIEW -> intent.data?.scheme == "content"
      else -> false
    }
  }

  /** Why an incoming URI was not copied: null when it may be read. */
  private fun refusal(uri: Uri): String? {
    if (uri.scheme != "content") return "unsupported"
    val authority = uri.authority ?: return "unsupported"
    // Our own providers (the share-out FileProvider and any library provider in this package) would give
    // another app a way to read our private files through us.
    if (authority == context.packageName || authority.startsWith("${context.packageName}.")) return "unsupported"
    val owner = try {
      if (Build.VERSION.SDK_INT >= 33) {
        context.packageManager.resolveContentProvider(authority, android.content.pm.PackageManager.ComponentInfoFlags.of(0))?.packageName
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.resolveContentProvider(authority, 0)?.packageName
      }
    } catch (_: Exception) {
      null
    }
    if (owner == context.packageName) return "unsupported"
    return null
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

    var tooLarge = 0
    var failed = 0
    val files = uris.distinct().take(MAX_FILES).mapIndexedNotNull { index, uri ->
      if (refusal(uri) != null) {
        failed += 1
        return@mapIndexedNotNull null
      }
      when (val result = copyIn(uri, intent.type, folder, index)) {
        is CopyResult.Copied -> result.file
        CopyResult.TooLarge -> { tooLarge += 1; null }
        CopyResult.Failed -> { failed += 1; null }
      }
    }
    val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
    return mapOf(
      "files" to files,
      "tooLarge" to tooLarge,
      "failed" to failed,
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

  private sealed class CopyResult {
    class Copied(val file: Map<String, Any?>) : CopyResult()
    object TooLarge : CopyResult()
    object Failed : CopyResult()
  }

  private fun copyIn(uri: Uri, intentType: String?, folder: File, index: Int): CopyResult {
    var target: File? = null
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
        return CopyResult.Failed
      }
      if (size > MAX_BYTES) return CopyResult.TooLarge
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
      val out = File(folder, "${System.currentTimeMillis()}-$index-$baseName")
      target = out
      val input = resolver.openInputStream(uri) ?: return CopyResult.Failed
      // Copy with a cap: the declared size can be missing or wrong, and a huge stream must not fill the disk.
      val copied = input.use { stream ->
        out.outputStream().use { sink ->
          val buffer = ByteArray(64 * 1024)
          var total = 0L
          while (true) {
            val read = stream.read(buffer)
            if (read < 0) break
            total += read
            if (total > MAX_BYTES) return@use -1L
            sink.write(buffer, 0, read)
          }
          total
        }
      }
      if (copied < 0) {
        out.delete()
        return CopyResult.TooLarge
      }
      CopyResult.Copied(
        mapOf(
          "uri" to Uri.fromFile(out).toString(),
          "name" to (name ?: baseName),
          "mimeType" to mime,
          "size" to out.length().toDouble(),
        )
      )
    } catch (error: Throwable) {
      // SecurityException (grant gone), IOException, OutOfMemoryError…: skip this file, never crash.
      try { target?.delete() } catch (_: Exception) {}
      CopyResult.Failed
    }
  }

  private companion object {
    /** The folder in the phone's Download folder that holds everything saved from the app. */
    const val SAVE_FOLDER = "A4 Seznik"
    /** Largest file copied in from a share (50 MB). */
    const val MAX_BYTES = 50L * 1024 * 1024
    /** Most files taken from one share. */
    const val MAX_FILES = 50
  }
}
