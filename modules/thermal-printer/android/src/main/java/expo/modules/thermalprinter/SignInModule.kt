package expo.modules.thermalprinter

import android.accounts.AccountManager
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat
import com.google.android.gms.auth.api.identity.GetPhoneNumberHintIntentRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.auth.api.phone.SmsRetriever
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Status
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val PHONE_REQUEST = 48217
private const val EMAIL_REQUEST = 48218
private const val SMS_REQUEST = 48219

/**
 * Less typing while signing in. Google's own windows do the asking, so the app needs no permission for
 * phone numbers, accounts or messages, and only ever gets the one thing the person picks:
 *   - the phone's mobile numbers,
 *   - the phone's Google accounts (email address only),
 *   - the one SMS that holds the sign-in code.
 * Every function answers null when the person closes the window or the phone cannot do it.
 */
class SignInModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var pendingPhone: Promise? = null
  private var pendingEmail: Promise? = null
  private var pendingSms: Promise? = null
  private var receiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("A4SignIn")

    AsyncFunction("pickPhoneNumber") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null || pendingPhone != null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      pendingPhone = promise
      Identity.getSignInClient(activity)
        .getPhoneNumberHintIntent(GetPhoneNumberHintIntentRequest.builder().build())
        .addOnSuccessListener { intent ->
          try {
            activity.startIntentSenderForResult(intent.intentSender, PHONE_REQUEST, null, 0, 0, 0)
          } catch (_: Exception) {
            answerPhone(null)
          }
        }
        // No SIM, no number stored on it, or no Google Play services.
        .addOnFailureListener { answerPhone(null) }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("pickEmail") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null || pendingEmail != null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      pendingEmail = promise
      try {
        val intent = AccountManager.newChooseAccountIntent(null, null, arrayOf("com.google"), null, null, null, null)
        activity.startActivityForResult(intent, EMAIL_REQUEST)
      } catch (_: Exception) {
        answerEmail(null)
      }
    }.runOnQueue(Queues.MAIN)

    /** Waits up to five minutes for the next SMS with a code in it. Call it just before the code is sent. */
    AsyncFunction("waitForSms") { promise: Promise ->
      stopSms()
      pendingSms = promise
      try {
        listen()
        SmsRetriever.getClient(context).startSmsUserConsent(null).addOnFailureListener {
          if (pendingSms === promise) stopSms()
        }
      } catch (_: Exception) {
        stopSms()
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stopSms") { stopSms() }.runOnQueue(Queues.MAIN)

    OnActivityResult { activity: Activity, payload ->
      val data = if (payload.resultCode == Activity.RESULT_OK) payload.data else null
      when (payload.requestCode) {
        PHONE_REQUEST -> answerPhone(
          try {
            data?.let { Identity.getSignInClient(activity).getPhoneNumberFromIntent(it) }
          } catch (_: Exception) {
            null
          },
        )
        EMAIL_REQUEST -> answerEmail(data?.getStringExtra(AccountManager.KEY_ACCOUNT_NAME))
        SMS_REQUEST -> answerSms(data?.getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE))
      }
    }

    OnDestroy { stopSms() }
  }

  private fun answerPhone(value: String?) {
    pendingPhone?.resolve(value)
    pendingPhone = null
  }

  private fun answerEmail(value: String?) {
    pendingEmail?.resolve(value)
    pendingEmail = null
  }

  private fun answerSms(value: String?) {
    pendingSms?.resolve(value)
    pendingSms = null
  }

  private fun listen() {
    val listener = object : BroadcastReceiver() {
      override fun onReceive(from: Context, intent: Intent) {
        if (intent.action != SmsRetriever.SMS_RETRIEVED_ACTION) return
        val extras = intent.extras ?: return
        @Suppress("DEPRECATION")
        val status = extras.get(SmsRetriever.EXTRA_STATUS) as? Status ?: return
        if (status.statusCode != CommonStatusCodes.SUCCESS) {
          stopSms()
          return
        }
        @Suppress("DEPRECATION")
        val consent = extras.getParcelable<Intent>(SmsRetriever.EXTRA_CONSENT_INTENT)
        val activity = appContext.currentActivity
        unlisten()
        if (consent == null || activity == null) {
          answerSms(null)
          return
        }
        try {
          activity.startActivityForResult(consent, SMS_REQUEST)
        } catch (_: Exception) {
          answerSms(null)
        }
      }
    }
    // Only Google Play services holds SEND_PERMISSION, so no other app can hand us a made-up window.
    ContextCompat.registerReceiver(context, listener, IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION), SmsRetriever.SEND_PERMISSION, null, ContextCompat.RECEIVER_EXPORTED)
    receiver = listener
  }

  private fun unlisten() {
    receiver?.let {
      try {
        appContext.reactContext?.unregisterReceiver(it)
      } catch (_: Exception) {
        // Already gone.
      }
    }
    receiver = null
  }

  private fun stopSms() {
    unlisten()
    answerSms(null)
  }
}
