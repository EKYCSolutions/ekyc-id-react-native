import {
  type DocumentScannerCameraOptions,
  type DocumentScannerResult,
  defaultDocumentScannerCameraOptions,
  documentScannerCameraOptionsToMap,
  documentScannerResultFromNative,
} from './values';
import { toBytes } from '../core/bytes';
import type { EkycImageSource } from '../core/image';
import type { ObjectDetectionObjectType } from '../core/models';
import EkycIdReactNativeModule from '../native/EkycIdReactNativeModule';

/**
 * Detects a document in a still image. Mirrors DocumentDetection in document_detection.dart.
 * One detector is shared per app (as in the Flutter plugin's single method channel).
 */
export class DocumentDetection {
  /** Flutter default: the camera defaults with `minDocWidthPercentage: 0.1`. */
  async initialize(options: Partial<DocumentScannerCameraOptions> = { minDocWidthPercentage: 0.1 }): Promise<void> {
    await EkycIdReactNativeModule.documentDetectionInitialize(
      documentScannerCameraOptionsToMap({ ...defaultDocumentScannerCameraOptions, ...options })
    );
  }

  async detect(image: EkycImageSource): Promise<DocumentScannerResult> {
    return fromNative(await EkycIdReactNativeModule.documentDetectionDetect(await toBytes(image)));
  }

  async detectWarped(image: EkycImageSource): Promise<DocumentScannerResult> {
    return fromNative(await EkycIdReactNativeModule.documentDetectionDetectWarped(await toBytes(image)));
  }

  async setWhiteList(whiteList: ObjectDetectionObjectType[]): Promise<void> {
    await EkycIdReactNativeModule.documentDetectionSetWhiteList([...whiteList]);
  }

  async dispose(): Promise<void> {
    await EkycIdReactNativeModule.documentDetectionDispose();
  }
}

function fromNative(raw: Awaited<ReturnType<typeof EkycIdReactNativeModule.documentDetectionDetect>>) {
  if (!raw) {
    throw new Error('No document detected');
  }
  return documentScannerResultFromNative(raw);
}
