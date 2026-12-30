# Kurd Fit Release ProGuard / R8 Rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Keep Capacitor JavaScript bridge annotations
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
    @com.getcapacitor.PluginMethod <methods>;
}

# Keep Firebase App Check / Play Integrity / Functions reflection metadata
-keep class com.google.firebase.appcheck.** { *; }
-keep class com.google.firebase.functions.** { *; }
-keep class com.google.android.play.core.integrity.** { *; }

# Keep Kotlin Coroutines
-dontwarn kotlinx.coroutines.**
