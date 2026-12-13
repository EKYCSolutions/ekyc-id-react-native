import { NativeModule, PermissionResponse, requireNativeModule, SharedObject } from 'expo';

/** Native-backed JPEG (ios/EkycImage.swift, android/.../EkycImage.kt). Wrapped by `EkycImage` in JS. */
export declare class NativeEkycImage extends SharedObject {
  readonly bytes: ArrayBuffer;
  readonly uri: string;
  readonly size: number;
}

/** Serialized result maps sent by native code; image fields are EkycImageStore ids. */
export type NativeDocumentScannerResult = {
  documentType: string;
  documentGroup: string;
  fullImage: string;
  documentImage: string;
  faceImage?: string | null;
};

export type NativeLivenessFace = {
  image?: string | null;
  leftEyeOpenProbability?: number | null;
  rightEyeOpenProbability?: number | null;
  headEulerAngleX?: number | null;
  headEulerAngleY?: number | null;
  headEulerAngleZ?: number | null;
  headDirection?: string | null;
  eyesStatus?: string | null;
};

export type NativeLivenessDetectionResult = {
  prompts?: { prompt: string; success?: boolean | null }[];
  frontFace?: NativeLivenessFace | null;
  leftFace?: NativeLivenessFace | null;
  rightFace?: NativeLivenessFace | null;
  livenessVideoURL?: string | null;
};

declare class EkycIdReactNativeModule extends NativeModule {
  EkycImage: typeof NativeEkycImage;
  takeImage(id: string): NativeEkycImage;
  createImage(bytes: Uint8Array): NativeEkycImage;

  getCameraPermissionsAsync(): Promise<PermissionResponse>;
  requestCameraPermissionsAsync(): Promise<PermissionResponse>;

  documentDetectionInitialize(cameraOptions: Record<string, unknown>): Promise<void>;
  documentDetectionSetWhiteList(whiteList: string[]): Promise<void>;
  documentDetectionDetect(image: Uint8Array): Promise<NativeDocumentScannerResult | null>;
  documentDetectionDetectWarped(image: Uint8Array): Promise<NativeDocumentScannerResult | null>;
  documentDetectionDispose(): Promise<void>;

  faceDetectionInitialize(cameraOptions: Record<string, unknown>): Promise<void>;
  faceDetectionDetect(image: Uint8Array): Promise<NativeLivenessFace | null>;
  faceDetectionDispose(): Promise<void>;
}

export default requireNativeModule<EkycIdReactNativeModule>('EkycIdReactNative');
