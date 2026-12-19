import {
  defaultDocumentScannerCameraOptions,
  defaultDocumentScannerOptions,
  documentScannerOptionsToMap,
  resolveDocumentScannerOptions,
} from '../document_scanner/values';
import { defaultFaceScannerOptions, faceScannerOptionsToMap, resolveFaceScannerOptions } from '../face_scanner/values';
import {
  LivenessDetectionResult,
  defaultLivenessDetectionOptions,
  livenessDetectionOptionsToMap,
  resolveLivenessDetectionOptions,
} from '../liveness_detection/values';

jest.mock('../native/EkycIdReactNativeModule', () => ({ __esModule: true, default: {} }));

// Defaults copied from the Dart constructors in ekyc-id-flutter/lib/src/**/*_values*.dart.
describe('defaults match the Flutter SDK', () => {
  it('document scanner', () => {
    expect(defaultDocumentScannerCameraOptions).toEqual({
      roiSize: 100,
      faceCropScale: 1.4,
      maxDocWidthPercentage: 1,
      minDocWidthPercentage: 0.7,
      captureDurationCountDown: 3,
      minBrightness: 0.3,
      maxBrightness: 0.8,
    });
    expect(defaultDocumentScannerOptions.language).toBe('EN');
    expect(defaultDocumentScannerOptions.scannableDocuments).toEqual([
      { mainSide: 'NATIONAL_ID_0', secondarySide: 'NATIONAL_ID_0_BACK' },
    ]);
  });

  it('face scanner', () => {
    expect(defaultFaceScannerOptions).toEqual({
      useFrontCamera: false,
      language: 'EN',
      cameraOptions: {
        roiSize: 250,
        faceCropScale: 1.4,
        maxFaceWidthPercentage: 1,
        minFaceWidthPercentage: 0.7,
        captureDurationCountDown: 3,
      },
    });
  });

  it('liveness detection', () => {
    expect(defaultLivenessDetectionOptions).toEqual({
      cameraOptions: { roiSize: 250, faceCropScale: 1.5, maxFaceWidthPercentage: 1, minFaceWidthPercentage: 0.5 },
      promptTimerCountDownSec: 5,
      promptFailureResetType: 'MARK_AS_FAILURE',
      prompts: ['LOOK_LEFT', 'LOOK_RIGHT', 'BLINKING'],
      language: 'EN',
      recordVideo: false,
    });
  });
});

describe('option maps use the keys the native parsers read (Converters.kt / Converters.swift)', () => {
  it('document scanner', () => {
    const map = documentScannerOptionsToMap(resolveDocumentScannerOptions());
    expect(Object.keys(map).sort()).toEqual(['cameraOptions', 'scannableDocuments']);
    expect(Object.keys(map.cameraOptions)).toEqual(
      expect.arrayContaining([
        'roiSize',
        'faceCropScale',
        'minDocWidthPercentage',
        'maxDocWidthPercentage',
        'captureDurationCountDown',
      ])
    );
    expect(map.scannableDocuments[0]).toEqual({ mainSide: 'NATIONAL_ID_0', secondarySide: 'NATIONAL_ID_0_BACK' });
  });

  it('missing or null secondary side is left out (Expo rejects nested nulls on Android)', () => {
    const map = documentScannerOptionsToMap(
      resolveDocumentScannerOptions({
        scannableDocuments: [{ mainSide: 'PASSPORT_0' }, { mainSide: 'NATIONAL_ID_0', secondarySide: null }],
      })
    );
    expect(map.scannableDocuments).toStrictEqual([{ mainSide: 'PASSPORT_0' }, { mainSide: 'NATIONAL_ID_0' }]);
  });

  it('face scanner sends useFrontCamera at the top level', () => {
    const map = faceScannerOptionsToMap(resolveFaceScannerOptions({ useFrontCamera: true }));
    expect(map.useFrontCamera).toBe(true);
    expect(Object.keys(map.cameraOptions).sort()).toEqual(
      ['captureDurationCountDown', 'faceCropScale', 'maxFaceWidthPercentage', 'minFaceWidthPercentage', 'roiSize'].sort()
    );
  });

  it('liveness detection', () => {
    const map = livenessDetectionOptionsToMap(resolveLivenessDetectionOptions({ recordVideo: true }));
    expect(Object.keys(map).sort()).toEqual(
      ['cameraOptions', 'promptFailureResetType', 'promptTimerCountDownSec', 'prompts', 'recordVideo'].sort()
    );
    expect(map.recordVideo).toBe(true);
  });

  it('partial camera options merge over the defaults', () => {
    const resolved = resolveLivenessDetectionOptions({ cameraOptions: { roiSize: 300 } });
    expect(resolved.cameraOptions).toEqual({ ...defaultLivenessDetectionOptions.cameraOptions, roiSize: 300 });
  });
});

describe('LivenessDetectionResult getters', () => {
  it('counts successful prompts like the Dart getters', () => {
    const result = new LivenessDetectionResult({
      prompts: [
        { prompt: 'LOOK_LEFT', success: true },
        { prompt: 'LOOK_RIGHT', success: false },
        { prompt: 'BLINKING', success: true },
        { prompt: 'BLINKING' },
      ],
    });
    expect(result.numberOfSuccessfulPrompts).toBe(2);
    expect(result.successPercentage).toBe(0.5);
  });
});
