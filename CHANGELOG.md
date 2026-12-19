# Changelog

## 1.1.25

- Android: sharper document captures (Android SDK `com.github.EKYCSolutions:ekyc-id-android:1.0.63`). The
  scanner now focuses on the centre of the frame (it focused on the top-left corner of the preview) and,
  when the countdown ends, waits for focus before capturing the document. iOS gets the same fix with the
  next iOS SDK release.

## 1.1.24

- Android: landscape support (Android SDK `com.github.EKYCSolutions:ekyc-id-android:1.0.62`). The camera views
  follow the screen rotation, landscape frames are padded to portrait shape before document detection,
  and `minDocWidthPercentage` / `maxDocWidthPercentage` / `minFaceWidthPercentage` / `maxFaceWidthPercentage`
  are now fractions of the camera frame's shorter side, so they mean the same distance in portrait and
  landscape (portrait behaves as before). iOS landscape support comes with the next iOS SDK release.
- The example app allows all orientations.

## 1.1.23

- Fix: front-only scanning (`secondarySide` missing or `null`) no longer fails to start on Android
  with "Value is null, expected an Object".
- Fix: on Android, `DocumentDetection.initialize(options)` now applies its options (e.g.
  `minDocWidthPercentage`); before, still images always used the native defaults.
- Android SDK `com.github.EKYCSolutions:ekyc-id-android:1.0.61`.

## 1.1.22

Replaces the 2023 `ekyc-id-react-native` (0.1.x) with a new SDK; the API is not compatible.

- Initial React Native / Expo SDK (Expo SDK 58, React Native 0.88, New Architecture), modeled on the
  `ekyc_id_flutter` API: `DocumentScanner`, `FaceScanner` and `LivenessDetection` camera views and
  controllers, the ready-made `*View` components, minimal overlays, `DocumentDetection` /
  `FaceDetection`, and `EkycIDServices`. iOS and Android only; web renders a "not supported" notice.
- Uses the published native SDKs: Android `com.github.EKYCSolutions:ekyc-id-android:1.0.60`
  (JitPack), iOS `EkycID ~> 2.0.42` (CocoaPods).
