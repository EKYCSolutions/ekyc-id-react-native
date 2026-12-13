import { DocumentScannerController, type DocumentScannerNativeMethods } from '../document_scanner/DocumentScannerController';
import { LivenessDetectionController, type LivenessDetectionNativeMethods } from '../liveness_detection/LivenessDetectionController';

const mockTakeImage = jest.fn((id: string) => ({ id, bytes: new ArrayBuffer(3), uri: `file:///cache/${id}.jpg`, size: 3, release: jest.fn() }));

jest.mock('../native/EkycIdReactNativeModule', () => ({
  __esModule: true,
  default: { takeImage: (id: string) => mockTakeImage(id) },
}));

function nativeMethods<T>(): jest.Mocked<T> {
  return {
    start: jest.fn().mockResolvedValue(undefined),
    nextImage: jest.fn().mockResolvedValue(undefined),
    reset: jest.fn().mockResolvedValue(undefined),
    dispose: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<T>;
}

beforeEach(() => mockTakeImage.mockClear());

describe('DocumentScannerController', () => {
  it('starts the native view with the serialized options and routes events', async () => {
    const native = nativeMethods<DocumentScannerNativeMethods>();
    const controller = new DocumentScannerController({ current: native });
    const handlers = {
      onInitialized: jest.fn(),
      onCurrentSideChanged: jest.fn(),
      onFrameStatusChanged: jest.fn(),
      onCaptureCountDownChanged: jest.fn(),
      onDocumentScanned: jest.fn(),
    };
    await controller.start({ ...handlers, options: { cameraOptions: { roiSize: 120 } } });

    expect(native.start).toHaveBeenCalledTimes(1);
    expect((native.start.mock.calls[0][0] as any).cameraOptions.roiSize).toBe(120);

    controller.handleEvent('onFrameStatusChanged', { frameStatus: 'DOCUMENT_FOUND' });
    controller.handleEvent('onCurrentSideChanged', { side: 'SECONDARY' });
    controller.handleEvent('onCaptureCountDownChanged', { current: 2, max: 3 });
    expect(handlers.onFrameStatusChanged).toHaveBeenCalledWith('DOCUMENT_FOUND');
    expect(handlers.onCurrentSideChanged).toHaveBeenCalledWith('SECONDARY');
    expect(handlers.onCaptureCountDownChanged).toHaveBeenCalledWith(2, 3);

    controller.handleEvent('onDocumentScanned', {
      mainSide: {
        documentType: 'NATIONAL_ID_0',
        documentGroup: 'NATIONAL_ID',
        fullImage: 'a',
        documentImage: 'b',
        faceImage: 'c',
      },
      secondarySide: null,
    });
    expect(mockTakeImage.mock.calls.map((c) => c[0])).toEqual(['a', 'b', 'c']);
    const [main, secondary] = handlers.onDocumentScanned.mock.calls[0];
    expect(main.documentType).toBe('NATIONAL_ID_0');
    expect(main.documentImage.uri).toBe('file:///cache/b.jpg');
    expect(main.documentImage.bytes).toBeInstanceOf(Uint8Array);
    expect(secondary).toBeUndefined();
  });

  it('claims scanned images even after dispose, so native memory is freed', async () => {
    const controller = new DocumentScannerController({ current: nativeMethods<DocumentScannerNativeMethods>() });
    await controller.dispose();
    controller.handleEvent('onDocumentScanned', {
      mainSide: { documentType: 'PASSPORT_0', documentGroup: 'PASSPORT', fullImage: 'x', documentImage: 'y' },
    });
    expect(mockTakeImage).toHaveBeenCalledTimes(2);
  });

  it('rejects unknown enum values from native', async () => {
    const controller = new DocumentScannerController({ current: nativeMethods<DocumentScannerNativeMethods>() });
    await controller.start({
      onInitialized: jest.fn(),
      onCurrentSideChanged: jest.fn(),
      onFrameStatusChanged: jest.fn(),
      onCaptureCountDownChanged: jest.fn(),
      onDocumentScanned: jest.fn(),
      options: {},
    });
    expect(() => controller.handleEvent('onFrameStatusChanged', { frameStatus: 'NOPE' })).toThrow(/FrameStatus/);
  });
});

describe('LivenessDetectionController', () => {
  it('maps prompts, missing prompts and results', async () => {
    const controller = new LivenessDetectionController({ current: nativeMethods<LivenessDetectionNativeMethods>() });
    const handlers = {
      onInitialized: jest.fn(),
      onFocusChanged: jest.fn(),
      onProgressChanged: jest.fn(),
      onCountDownChanged: jest.fn(),
      onFrameStatusChanged: jest.fn(),
      onActivePromptChanged: jest.fn(),
      onLivenessTestCompleted: jest.fn(),
    };
    await controller.start({ ...handlers, options: {} });

    controller.handleEvent('onActivePromptChanged', { prompt: 'LOOK_LEFT' });
    controller.handleEvent('onActivePromptChanged', {});
    expect(handlers.onActivePromptChanged.mock.calls).toEqual([['LOOK_LEFT'], [undefined]]);

    controller.handleEvent('onLivenessTestCompleted', {
      prompts: [{ prompt: 'BLINKING', success: true }],
      frontFace: { image: 'f', headDirection: 'FRONT', eyesStatus: 'OPEN', leftEyeOpenProbability: 0.9 },
      leftFace: null,
      livenessVideoURL: '/data/video.mp4',
    });
    const result = handlers.onLivenessTestCompleted.mock.calls[0][0];
    expect(result.prompts).toEqual([{ prompt: 'BLINKING', success: true }]);
    expect(result.frontFace.headDirection).toBe('FRONT');
    expect(result.frontFace.image.uri).toBe('file:///cache/f.jpg');
    expect(result.leftFace).toBeUndefined();
    expect(result.successPercentage).toBe(1);
  });
});
