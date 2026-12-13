# Changelog

## 1.1.22

Replaces the 2023 `ekyc-id-react-native` (0.1.x) with a new SDK; the API is not compatible.

- Initial React Native / Expo SDK (Expo SDK 58, React Native 0.88, New Architecture), modeled on the
  `ekyc_id_flutter` API: `DocumentScanner`, `FaceScanner` and `LivenessDetection` camera views and
  controllers, the ready-made `*View` components, minimal overlays, `DocumentDetection` /
  `FaceDetection`, and `EkycIDServices`. iOS and Android only; web renders a "not supported" notice.
- Uses the published native SDKs: Android `com.github.EKYCSolutions:ekyc-id-android:1.0.60`
  (JitPack), iOS `EkycID ~> 2.0.42` (CocoaPods).
