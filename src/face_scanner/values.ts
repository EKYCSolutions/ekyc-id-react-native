import { Language } from '../core/models';

// Mirrors ekyc-id-flutter/lib/src/face_scanner/face_scanner_values.dart.

export type FaceScannerCameraOptions = {
  roiSize: number;
  faceCropScale: number;
  captureDurationCountDown: number;
  minFaceWidthPercentage: number;
  maxFaceWidthPercentage: number;
};

export const defaultFaceScannerCameraOptions: FaceScannerCameraOptions = {
  roiSize: 250,
  faceCropScale: 1.4,
  maxFaceWidthPercentage: 1,
  minFaceWidthPercentage: 0.7,
  captureDurationCountDown: 3,
};

export type FaceScannerOptions = {
  useFrontCamera: boolean;
  cameraOptions: FaceScannerCameraOptions;
  language: Language;
};

export const defaultFaceScannerOptions: FaceScannerOptions = {
  useFrontCamera: false,
  cameraOptions: defaultFaceScannerCameraOptions,
  language: Language.EN,
};

export type FaceScannerOptionsInput = Partial<Omit<FaceScannerOptions, 'cameraOptions'>> & {
  cameraOptions?: Partial<FaceScannerCameraOptions>;
};

export function resolveFaceScannerOptions(input: FaceScannerOptionsInput = {}): FaceScannerOptions {
  return {
    ...defaultFaceScannerOptions,
    ...input,
    cameraOptions: { ...defaultFaceScannerCameraOptions, ...input.cameraOptions },
  };
}

/** Same keys as FaceScannerCameraOptions.toMap() in Dart. */
export function faceScannerCameraOptionsToMap(options: FaceScannerCameraOptions) {
  return {
    roiSize: options.roiSize,
    faceCropScale: options.faceCropScale,
    maxFaceWidthPercentage: options.maxFaceWidthPercentage,
    minFaceWidthPercentage: options.minFaceWidthPercentage,
    captureDurationCountDown: options.captureDurationCountDown,
  };
}

/** Same keys as FaceScannerOptions.toMap() in Dart. */
export function faceScannerOptionsToMap(options: FaceScannerOptions) {
  return {
    useFrontCamera: options.useFrontCamera,
    cameraOptions: faceScannerCameraOptionsToMap(options.cameraOptions),
  };
}
