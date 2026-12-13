# Applied to apps that use this module when they shrink release builds with R8 (Expo SDK 58
# enables it by default). Without these rules R8 breaks the TFLite support library: its
# package-private ColorSpaceType overrides stop dispatching, so every frame fails with
# "getNormalizedShape() is unsupported for the color space type RGB" and nothing is detected.
-keep class org.tensorflow.lite.** { *; }
-keep class com.google.ai.edge.litert.** { *; }
-dontwarn org.tensorflow.lite.**
-dontwarn com.google.ai.edge.litert.**

# The native EkycID SDK (models, detectors, views); it is not written with shrinking in mind.
-keep class com.ekycsolutions.ekycid.** { *; }

# ML Kit face detection (the liveness detector uses it). ML Kit wires its detectors together via
# component registrars it finds by reflection; after R8 the face detector lookup came back null,
# so LivenessDetectionView crashed in FaceDetection.getClient() with an NPE.
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_** { *; }
-keep class com.google.firebase.components.** { *; }
-dontwarn com.google.mlkit.**
