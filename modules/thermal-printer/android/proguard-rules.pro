-keep class com.print.** { *; }
-keep class expo.modules.thermalprinter.RfcommSockets { *; }
-keep class com.print.libnative.** { *; }

# The Expo module and its printer classes are reached by name (module registry, SDK callbacks).
-keep class expo.modules.thermalprinter.** { *; }

# Reanimated 4 / worklets: the runtime looks classes up by name (release builds minify).
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.worklets.** { *; }
-keep class com.facebook.jni.** { *; }
