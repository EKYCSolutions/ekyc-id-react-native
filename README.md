# ekyc-id-react-native

React Native / Expo SDK for EkycID: on-device document scanning, face scanning and liveness detection,
plus a client for the EkycID server APIs (OCR, face compare, liveness verification).

The API mirrors the Flutter plugin [`ekyc_id_flutter`](https://github.com/EKYCSolutions/ekyc-id-flutter): the same components,
controllers, options, results and enums, with the same names and defaults.

## Requirements

- Expo SDK 58 / React Native 0.88 (New Architecture).
- iOS 16.4+ and Android. Web renders a "Platform not supported." notice.
- A development build. The SDK contains native code, so it does not run in Expo Go.

## Install

### From npm

```sh
npx expo install ekyc-id-react-native expo-audio expo-asset react-native-svg
```

### From GitHub

You can also install the SDK straight from this repository. Pin a release tag (see
[Releases/Tags](https://github.com/EKYCSolutions/ekyc-id-react-native/tags)) so your builds stay reproducible:

```sh
npm install github:EKYCSolutions/ekyc-id-react-native#1.1.25
npx expo install expo-audio expo-asset react-native-svg
```

Or add it to `package.json` and run `npm install`:

```json
{
  "dependencies": {
    "ekyc-id-react-native": "github:EKYCSolutions/ekyc-id-react-native#1.1.25"
  }
}
```

npm builds the package's TypeScript during install (its `prepare` script), so no extra step is
needed. Yarn and pnpm accept the same `github:` specifier. To upgrade, change the tag and reinstall.
Everything below, including the config plugin name, is the same as for the npm install.

Add the config plugin to `app.json`. It adds the JitPack repository that the Android SDK is published on,
the camera permission, and the iOS camera and microphone usage descriptions:

```json
{
  "expo": {
    "plugins": [
      ["ekyc-id-react-native", { "cameraPermission": "Allow $(PRODUCT_NAME) to scan your ID card." }]
    ]
  }
}
```

Then rebuild: `npx expo prebuild` and `npx expo run:android` / `npx expo run:ios`.

Ask for camera permission before showing a scanner:

```ts
import { requestCameraPermissionsAsync } from 'ekyc-id-react-native';

const { granted } = await requestCameraPermissionsAsync();
```

## Usage

### Ready-made views

```tsx
import { DocumentMinimalOverlay, DocumentScannerView } from 'ekyc-id-react-native';

<DocumentScannerView
  options={{ language: 'EN' }}
  onDocumentScanned={async (mainSide, secondarySide) => {
    console.log(mainSide.documentType, mainSide.documentImage.uri);
  }}
  renderOverlay={({ frameStatus, currentSide }) => (
    <DocumentMinimalOverlay options={{ language: 'EN' }} frameStatus={frameStatus} currentSide={currentSide} />
  )}
/>;
```

`FaceScannerView`, `LivenessDetectionView` and `LivenessDetectionViewWithRandomPrompts` work the same way.
Flutter's `overlayBuilder(context, ...)` is `renderOverlay({ ... })` here.
The views draw no overlay unless you pass `renderOverlay`. Ready-made overlays: `DocumentMinimalOverlay`, `LivenessOverlayMinimal`, and `FaceScannerOverlayMinimal`. The face overlay is React Native only; the Flutter plugin has none.

### Camera views and controllers

For full control, use the bare camera views and drive their controllers, as in Flutter:

```tsx
<LivenessDetection
  onCreated={(controller) =>
    controller.start({
      options: { prompts: ['BLINKING', 'LOOK_LEFT'] },
      onInitialized: () => {},
      onFocusChanged: (isFocusing) => {},
      onProgressChanged: (progress) => controller.nextImage(),
      onCountDownChanged: (current, max) => {},
      onFrameStatusChanged: (frameStatus) => {},
      onActivePromptChanged: (prompt) => {},
      onLivenessTestCompleted: (result) => {},
    })
  }
/>
```

### Images

Scanned images are `EkycImage` objects backed by native memory:

- `image.bytes` is the JPEG as a `Uint8Array`, read over JSI with no base64 round trip.
- `image.uri` is a `file://` URI in the app cache, for `<Image source={{ uri }} />` and uploads.
- `image.release()` frees it early; otherwise it is freed on garbage collection.

### Server APIs

```ts
import { EkycIDServices } from 'ekyc-id-react-native';

EkycIDServices.initialize({ apiURL: 'https://…', apiKey: '…' });
const ocr = await EkycIDServices.ocr({ document: mainSide });
const compare = await EkycIDServices.faceCompare({ faceImage1: face.image, faceImage2: mainSide.faceImage });
```

## Differences from the Flutter plugin

- `OCRResult.addressEN` is read from `address_en`. The Dart model reads `address_km` for both addresses.
- `LivenessDetectionViewWithRandomPrompts` accepts `renderOverlay` and `options.cameraOptions`. Flutter
  always used the minimal overlay and dropped the camera options.
- Liveness task ids are kept as strings, because they can exceed JavaScript's safe integer range.
- `Language.CN` falls back to English overlay text, because the Flutter string table has no Chinese
  strings. The instruction audio does include Chinese.

## Example

```sh
npm install && npm run build
cd example && npm install && npx expo run:android   # or run:ios
```
