package com.kurdfit.app.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.provider.Settings
import com.google.firebase.Firebase
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory
import com.google.firebase.auth.auth
import com.google.firebase.functions.FirebaseFunctionsException
import com.google.firebase.functions.functions
import kotlinx.coroutines.delay
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import java.util.UUID
import kotlin.math.min
import kotlin.random.Random

/**
 * Kurd Fit Android Gemini Proxy Client.
 *
 * Security invariants:
 * - Zero Gemini SDK dependency in the Android client.
 * - Zero API keys in source code, BuildConfig, gradle.properties, or strings.xml.
 * - All requests authenticate via Firebase Auth + Firebase App Check (Play Integrity)
 *   and execute strictly through Firebase Functions v2 ("europe-west3").
 */
data class DoctorChatResponse(
    val requestId: String,
    val reply: String,
    val replayed: Boolean,
)

sealed class ProxyResult<out T> {
    data class Success<T>(val data: T) : ProxyResult<T>()
    data class Failure(
        val code: String,
        val userMessage: String,
        val retryable: Boolean,
    ) : ProxyResult<Nothing>()
}

class GeminiProxyClient(
    private val context: Context,
    region: String = "europe-west3",
) {
    private val functions = Firebase.functions(region)
    private val auth = Firebase.auth

    companion object {
        private const val REQUEST_TIMEOUT_MS = 30_000L
        private const val MAX_ATTEMPTS = 3

        /**
         * Call once inside Application.onCreate() before any Function call.
         */
        fun initAppCheck() {
            Firebase.appCheck.installAppCheckProviderFactory(
                PlayIntegrityAppCheckProviderFactory.getInstance()
            )
        }
    }

    private fun isOnline(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun deviceId(): String {
        val raw = Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID)
            ?: "unknown-device"
        return raw.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(64).padEnd(8, '0')
    }

    private fun fallbackMessage(lang: String, key: String): String = when (lang) {
        "ku" -> when (key) {
            "offline" -> "هێڵی ئینتەرنێت نییە. تکایە پەیوەندییەکەت بپشکنە."
            "auth" -> "تکایە سەرەتا بە هەژمارەکەت بچۆ ژوورەوە."
            "rate_limit" -> "داواکارییەکانت زۆرن. تکایە چەند چرکەیەک چاوەڕوان بە."
            "timeout" -> "کاتی وەڵامدانەوە تەواو بوو. دووبارە هەوڵبدەرەوە."
            else -> "هەڵەیەکی کاتی ڕوویدا. تکایە دووبارە هەوڵبدەرەوە."
        }
        "ar" -> when (key) {
            "offline" -> "لا يوجد اتصال بالإنترنت. يرجى التحقق من الشبكة."
            "auth" -> "يرجى تسجيل الدخول بحسابك أولاً."
            "rate_limit" -> "طلبات كثيرة. يرجى الانتظار بضع ثوانٍ."
            "timeout" -> "انتهت مهلة الطلب. يرجى المحاولة مجدداً."
            else -> "حدث خطأ مؤقت. يرجى المحاولة مرة أخرى."
        }
        else -> when (key) {
            "offline" -> "You appear to be offline. Please check your connection."
            "auth" -> "Please sign in with a verified account first."
            "rate_limit" -> "Too many requests. Please wait a few seconds."
            "timeout" -> "The request timed out. Please try again."
            else -> "Temporary service issue. Please try again shortly."
        }
    }

    suspend fun askDoctor(
        prompt: String,
        language: String = "ku",
        dialect: String = "sorani",
        history: List<Map<String, String>> = emptyList(),
        idempotencyKey: String = UUID.randomUUID().toString(),
    ): ProxyResult<DoctorChatResponse> {
        if (!isOnline()) {
            return ProxyResult.Failure("offline", fallbackMessage(language, "offline"), true)
        }
        val currentUser = auth.currentUser
            ?: return ProxyResult.Failure("unauthenticated", fallbackMessage(language, "auth"), false)
        if (!currentUser.isEmailVerified) {
            return ProxyResult.Failure("unverified", fallbackMessage(language, "auth"), false)
        }

        val payload = hashMapOf(
            "prompt" to prompt.trim().take(1800),
            "language" to language,
            "dialect" to dialect,
            "deviceId" to deviceId(),
            "idempotencyKey" to idempotencyKey,
            "history" to history.take(10),
        )

        val callable = functions.getHttpsCallable("doctorChatProxy")
        var lastCode = "unavailable"
        var lastRetryable = false

        for (attempt in 1..MAX_ATTEMPTS) {
            try {
                val raw = withTimeout(REQUEST_TIMEOUT_MS) {
                    callable.call(payload).await().getData() as? Map<*, *>
                }
                val reply = (raw?.get("reply") as? String)?.trim().orEmpty()
                if (reply.isNotEmpty()) {
                    return ProxyResult.Success(
                        DoctorChatResponse(
                            requestId = raw?.get("requestId") as? String ?: idempotencyKey,
                            reply = reply,
                            replayed = raw?.get("replayed") as? Boolean ?: false,
                        )
                    )
                }
                return ProxyResult.Failure("empty", fallbackMessage(language, "generic"), true)
            } catch (ex: FirebaseFunctionsException) {
                lastCode = ex.code.name
                lastRetryable = ex.code == FirebaseFunctionsException.Code.UNAVAILABLE ||
                    ex.code == FirebaseFunctionsException.Code.DEADLINE_EXCEEDED
                if (ex.code == FirebaseFunctionsException.Code.RESOURCE_EXHAUSTED) {
                    return ProxyResult.Failure(
                        lastCode,
                        ex.message ?: fallbackMessage(language, "rate_limit"),
                        false
                    )
                }
                if (ex.code == FirebaseFunctionsException.Code.UNAUTHENTICATED ||
                    ex.code == FirebaseFunctionsException.Code.PERMISSION_DENIED ||
                    ex.code == FirebaseFunctionsException.Code.FAILED_PRECONDITION
                ) {
                    return ProxyResult.Failure(
                        lastCode,
                        ex.message ?: fallbackMessage(language, "auth"),
                        false
                    )
                }
            } catch (_: kotlinx.coroutines.TimeoutCancellationException) {
                lastCode = "timeout"
                lastRetryable = true
            } catch (_: Exception) {
                lastCode = "network"
                lastRetryable = true
            }

            if (lastRetryable && attempt < MAX_ATTEMPTS) {
                val base = min(4000L, 400L * (1L shl (attempt - 1)))
                val jitter = Random.nextLong(base)
                delay(jitter)
            } else {
                break
            }
        }

        val messageKey = if (lastCode == "timeout") "timeout" else "generic"
        return ProxyResult.Failure(lastCode, fallbackMessage(language, messageKey), lastRetryable)
    }
}
