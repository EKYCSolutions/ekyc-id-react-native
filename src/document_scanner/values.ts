import { type EkycImage, takeImage, takeOptionalImage } from '../core/image';
import {
  Language,
  ObjectDetectionObjectGroup,
  ObjectDetectionObjectType,
  parseEnum,
} from '../core/models';
import type { NativeDocumentScannerResult } from '../native/EkycIdReactNativeModule';

// Mirrors ekyc-id-flutter/lib/src/document_scanner/document_scanner_values.dart.

export const DocumentSide = {
  MAIN: 'MAIN',
  SECONDARY: 'SECONDARY',
} as const;
export type DocumentSide = (typeof DocumentSide)[keyof typeof DocumentSide];

export const DocumentScannerDocType = {
  NATIONAL_ID: 'NATIONAL_ID',
  DRIVER_LICENSE: 'DRIVER_LICENSE',
} as const;
export type DocumentScannerDocType = (typeof DocumentScannerDocType)[keyof typeof DocumentScannerDocType];

export type DocumentScannerResult = {
  documentType: ObjectDetectionObjectType;
  documentGroup: ObjectDetectionObjectGroup;
  fullImage: EkycImage;
  documentImage: EkycImage;
  faceImage?: EkycImage;
};

export type DocumentScannerCameraOptions = {
  roiSize: number;
  faceCropScale: number;
  captureDurationCountDown: number;
  minDocWidthPercentage: number;
  maxDocWidthPercentage: number;
  minBrightness: number;
  maxBrightness: number;
};

export const defaultDocumentScannerCameraOptions: DocumentScannerCameraOptions = {
  roiSize: 100,
  faceCropScale: 1.4,
  maxDocWidthPercentage: 1,
  minDocWidthPercentage: 0.7,
  captureDurationCountDown: 3,
  minBrightness: 0.3,
  maxBrightness: 0.8,
};

export type ScannableDocument = {
  mainSide: ObjectDetectionObjectType;
  secondarySide?: ObjectDetectionObjectType | null;
};

export type DocumentScannerOptions = {
  language: Language;
  cameraOptions: DocumentScannerCameraOptions;
  scannableDocuments: ScannableDocument[];
};

export const defaultDocumentScannerOptions: DocumentScannerOptions = {
  cameraOptions: defaultDocumentScannerCameraOptions,
  scannableDocuments: [
    {
      mainSide: ObjectDetectionObjectType.NATIONAL_ID_0,
      secondarySide: ObjectDetectionObjectType.NATIONAL_ID_0_BACK,
    },
  ],
  language: Language.EN,
};

/** Options as accepted by the public API: every field optional, like the Flutter constructors. */
export type DocumentScannerOptionsInput = Partial<Omit<DocumentScannerOptions, 'cameraOptions'>> & {
  cameraOptions?: Partial<DocumentScannerCameraOptions>;
};

export function resolveDocumentScannerOptions(input: DocumentScannerOptionsInput = {}): DocumentScannerOptions {
  return {
    ...defaultDocumentScannerOptions,
    ...input,
    cameraOptions: { ...defaultDocumentScannerCameraOptions, ...input.cameraOptions },
  };
}

/** Same keys as DocumentScannerCameraOptions.toMap() in Dart. */
export function documentScannerCameraOptionsToMap(options: DocumentScannerCameraOptions) {
  return {
    roiSize: options.roiSize,
    faceCropScale: options.faceCropScale,
    maxDocWidthPercentage: options.maxDocWidthPercentage,
    minDocWidthPercentage: options.minDocWidthPercentage,
    captureDurationCountDown: options.captureDurationCountDown,
    minBrightness: options.minBrightness,
    maxBrightness: options.maxBrightness,
  };
}

/**
 * Same keys as DocumentScannerOptions.toMap() in Dart (language stays on the JS side), except that
 * a missing secondary side is left out instead of sent as null: Expo's Kotlin converter rejects a
 * null inside this nested list ("Value is null, expected an Object"). Both native converters treat
 * the missing key as no secondary side.
 */
export function documentScannerOptionsToMap(options: DocumentScannerOptions) {
  return {
    cameraOptions: documentScannerCameraOptionsToMap(options.cameraOptions),
    scannableDocuments: options.scannableDocuments.map((doc) =>
      doc.secondarySide ? { mainSide: doc.mainSide, secondarySide: doc.secondarySide } : { mainSide: doc.mainSide }
    ),
  };
}

export function documentScannerResultFromNative(raw: NativeDocumentScannerResult): DocumentScannerResult {
  return {
    documentType: parseEnum(ObjectDetectionObjectType, 'ObjectDetectionObjectType', raw.documentType),
    documentGroup: parseEnum(ObjectDetectionObjectGroup, 'ObjectDetectionObjectGroup', raw.documentGroup),
    fullImage: takeImage(raw.fullImage),
    documentImage: takeImage(raw.documentImage),
    faceImage: takeOptionalImage(raw.faceImage),
  };
}
