// Public API of ekyc-id-react-native. Mirrors the exports of ekyc-id-flutter/lib/ekyc_id_flutter.dart.

export * from './core/models';
export { EkycImage, type EkycImageSource } from './core/image';
export { getCameraPermissionsAsync, requestCameraPermissionsAsync } from './core/permissions';

export * from './document_scanner/values';
export { DocumentScanner, type DocumentScannerProps } from './document_scanner/DocumentScanner';
export { DocumentScannerController, type DocumentScannerStartParams } from './document_scanner/DocumentScannerController';
export { DocumentDetection } from './document_scanner/DocumentDetection';

export * from './face_scanner/values';
export { FaceScanner, type FaceScannerProps } from './face_scanner/FaceScanner';
export { FaceScannerController, type FaceScannerStartParams } from './face_scanner/FaceScannerController';
export { FaceDetection } from './face_scanner/FaceDetection';

export * from './liveness_detection/values';
export { LivenessDetection, type LivenessDetectionProps } from './liveness_detection/LivenessDetection';
export {
  LivenessDetectionController,
  type LivenessDetectionStartParams,
} from './liveness_detection/LivenessDetectionController';

export {
  DocumentScannerView,
  type DocumentScannerViewProps,
  type DocumentScannerOverlayState,
  type ScannerViewHandle,
} from './views/DocumentScannerView';
export { FaceScannerView, type FaceScannerViewProps, type FaceScannerOverlayState } from './views/FaceScannerView';
export {
  LivenessDetectionView,
  type LivenessDetectionViewProps,
  type LivenessDetectionOverlayState,
} from './views/LivenessDetectionView';
export {
  LivenessDetectionViewWithRandomPrompts,
  type LivenessDetectionViewWithRandomPromptsProps,
  type RandomPromptsViewHandle,
} from './views/LivenessDetectionViewWithRandomPrompts';

export {
  DocumentMinimalOverlay,
  FaceScannerOverlayMinimal,
  LivenessOverlayMinimal,
  type DocumentMinimalOverlayProps,
  type FaceScannerOverlayMinimalProps,
  type LivenessOverlayMinimalProps,
} from './ui/overlays/minimal/overlays';
export {
  MinimalOverlayTheme,
  kMinimalOverlayThemeDefault,
  useMinimalOverlayTheme,
  type MinimalOverlayThemeData,
} from './ui/overlays/minimal/theme';

export { EkycIDServices, EkycIDServicesError, parseJsonBigIntSafe, type EkycAPI } from './services';
export * from './models/api_models';
export * from './models/liveness_api_result';
