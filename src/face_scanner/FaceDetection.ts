import { type FaceScannerCameraOptions, defaultFaceScannerCameraOptions, faceScannerCameraOptionsToMap } from './values';
import { toBytes } from '../core/bytes';
import type { EkycImageSource } from '../core/image';
import { type LivenessFace, livenessFaceFromNative } from '../liveness_detection/values';
import EkycIdReactNativeModule from '../native/EkycIdReactNativeModule';

/**
 * Detects a face in a still image. Mirrors FaceDetection in face_detection.dart.
 * One detector is shared per app (as in the Flutter plugin's single method channel).
 */
export class FaceDetection {
  /** Flutter default: the camera defaults with `minFaceWidthPercentage: 0.1`. */
  async initialize(options: Partial<FaceScannerCameraOptions> = { minFaceWidthPercentage: 0.1 }): Promise<void> {
    await EkycIdReactNativeModule.faceDetectionInitialize(
      faceScannerCameraOptionsToMap({ ...defaultFaceScannerCameraOptions, ...options })
    );
  }

  async detect(image: EkycImageSource): Promise<LivenessFace> {
    const raw = await EkycIdReactNativeModule.faceDetectionDetect(await toBytes(image));
    if (!raw) {
      throw new Error('No face detected');
    }
    return livenessFaceFromNative(raw);
  }

  async dispose(): Promise<void> {
    await EkycIdReactNativeModule.faceDetectionDispose();
  }
}
