import { EkycImage } from '../core/image';
import { LivenessDetectionResult } from '../liveness_detection/values';
import { ocrResultFromJson } from '../models/api_models';
import { EkycIDServices, parseJsonBigIntSafe } from '../services';

const mockCreateImage = jest.fn((bytes: Uint8Array) => ({
  bytes: bytes.buffer,
  uri: 'file:///cache/tmp.jpg',
  size: bytes.length,
  release: mockRelease,
}));
const mockRelease = jest.fn();

jest.mock('../native/EkycIdReactNativeModule', () => ({
  __esModule: true,
  default: { createImage: (bytes: Uint8Array) => mockCreateImage(bytes) },
}));

/** Minimal FormData stand-in that records appended fields in order. */
class RecordingFormData {
  entries: [string, unknown][] = [];
  append(name: string, value: unknown) {
    this.entries.push([name, value]);
  }
}

const fetchMock = jest.fn();

beforeAll(() => {
  (global as any).FormData = RecordingFormData;
  (global as any).fetch = fetchMock;
});

beforeEach(() => {
  fetchMock.mockReset();
  mockRelease.mockClear();
  EkycIDServices.initialize({ apiURL: 'https://api.example.test/', apiKey: 'key-123' });
});

function respondWith(body: string, status = 200) {
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, text: async () => body });
}

function lastRequest() {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url: url as string, headers: init.headers, form: (init.body as RecordingFormData).entries };
}

describe('parseJsonBigIntSafe', () => {
  it('keeps unsafe integers as strings and leaves everything else alone', () => {
    const parsed = parseJsonBigIntSafe(
      '{"id": 1234567890123456789, "small": 42, "f": 1.5, "e": 1e3, "neg": -9007199254740993, "s": "12345678901234567890"}'
    );
    expect(parsed).toEqual({
      id: '1234567890123456789',
      small: 42,
      f: 1.5,
      e: 1000,
      neg: '-9007199254740993',
      s: '12345678901234567890',
    });
  });

  it('does not touch digits inside strings with escaped quotes', () => {
    expect(parseJsonBigIntSafe('{"a": "x\\" 99999999999999999999"}')).toEqual({ a: 'x" 99999999999999999999' });
  });
});

describe('EkycIDServices', () => {
  it('getLivenessPrompts posts prompt_count and repeated required_prompts with the API key', async () => {
    respondWith('{"id": 98765432109876543210, "prompts": ["BLINKING", "LOOK_LEFT"]}');
    const task = await EkycIDServices.getLivenessPrompts({ promptCount: 2, requiredPrompts: ['BLINKING', 'LOOK_LEFT'] });

    const req = lastRequest();
    expect(req.url).toBe('https://api.example.test/services/liveness/get_liveness_prompts');
    expect(req.headers).toEqual({ 'X-API-Key': 'key-123' });
    expect(req.form).toEqual([
      ['prompt_count', '2'],
      ['required_prompts', 'BLINKING'],
      ['required_prompts', 'LOOK_LEFT'],
    ]);
    expect(task).toEqual({ id: '98765432109876543210', prompts: ['BLINKING', 'LOOK_LEFT'] });
  });

  it('ocr maps passports to PASSPORT_0 and uploads the document image as card.jpg', async () => {
    respondWith('{"document_number": "N1", "address_km": "ភ្នំពេញ", "address_en": "Phnom Penh"}');
    const documentImage = EkycImage.fromBytes(new Uint8Array([1, 2]));
    const result = await EkycIDServices.ocr({
      document: {
        documentType: 'PASSPORT_KH_0',
        documentGroup: 'PASSPORT',
        fullImage: documentImage,
        documentImage,
      },
    });
    expect(lastRequest().url).toBe('https://api.example.test/services/ocr/warped');
    expect(lastRequest().form).toEqual([
      ['document_type', 'PASSPORT_0'],
      ['is_mrz_only', 'false'],
      ['image', { uri: 'file:///cache/tmp.jpg', name: 'card.jpg', type: 'image/jpeg' }],
    ]);
    expect(result.documentNumber).toBe('N1');
    expect(result.addressEN).toBe('Phnom Penh');
  });

  it('ocr_full sends the document type whitelist', async () => {
    respondWith('{}');
    await EkycIDServices.ocr_full({ image: 'file:///photo.jpg', return_document_image: true });
    expect(lastRequest().form).toEqual([
      ['is_mrz_only', 'false'],
      ['return_document_image', 'true'],
      ['document_types', 'PASSPORT_0'],
      ['document_types', 'NATIONAL_ID_0'],
      ['image', { uri: 'file:///photo.jpg', name: 'card.jpg', type: 'image/jpeg' }],
    ]);
  });

  it('faceCompare releases temporary images created from raw bytes', async () => {
    respondWith('{"cosine_simlarity": 0.9, "matching_score": 88, "euclidean_distance": 0.4}');
    const result = await EkycIDServices.faceCompare({
      faceImage1: new Uint8Array([1]),
      faceImage2: new Uint8Array([2]),
    });
    expect(lastRequest().url).toBe('https://api.example.test/services/identity/faces/compare');
    expect(lastRequest().form.map(([name, part]) => [name, (part as any).name])).toEqual([
      ['source', 'faceImage0.jpg'],
      ['target', 'faceImage1.jpg'],
    ]);
    expect(mockRelease).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ cosineSimlarity: 0.9, matchingScore: 88, euclideanDistance: 0.4 });
  });

  it('faceDetect posts threshold and parses a list', async () => {
    respondWith('[{"score": 0.99}]');
    const faces = await EkycIDServices.faceDetect({ faceImage: 'file:///face.jpg' });
    expect(lastRequest().form.slice(0, 2)).toEqual([
      ['threshold', '0.8'],
      ['return_face_image', 'false'],
    ]);
    expect(faces).toEqual([{ score: 0.99, faceImage: undefined }]);
  });

  it('verifyLiveness uploads the video as a file URI with the task id in the query', async () => {
    respondWith('{"task": {"id": 5, "prompts": ["BLINKING"]}, "detected_prompts": ["BLINKING"], "match": true}');
    const result = new LivenessDetectionResult({
      livenessVideoURL: '/data/user/0/app/cache/video.mp4',
      livenessTask: { id: '5', prompts: ['BLINKING'] },
    });
    const verified = await EkycIDServices.verifyLiveness({ result });
    expect(lastRequest().url).toBe('https://api.example.test/services/liveness/verify_liveness?task_id=5');
    expect(lastRequest().form).toEqual([
      ['liveness_video', { uri: 'file:///data/user/0/app/cache/video.mp4', name: 'liveness_video.mp4', type: 'video/mp4' }],
    ]);
    expect(verified).toEqual({
      livenessTask: { id: '5', prompts: ['BLINKING'] },
      detectedPrompts: ['BLINKING'],
      promptsMatch: true,
    });
  });

  it('verifyLiveness requires a video and a task, like the Dart version', async () => {
    await expect(EkycIDServices.verifyLiveness({ result: new LivenessDetectionResult() })).rejects.toThrow(
      'liveness video not found'
    );
  });

  it('surfaces HTTP errors with the status and body', async () => {
    respondWith('{"detail": "bad key"}', 401);
    await expect(EkycIDServices.getLivenessPrompts({ promptCount: 3 })).rejects.toMatchObject({
      status: 401,
      body: '{"detail": "bad key"}',
    });
  });
});

describe('models', () => {
  it('reads addressEN from address_en (the Dart model reads address_km)', () => {
    expect(ocrResultFromJson({ address_km: 'KM', address_en: 'EN' })).toMatchObject({ addressKM: 'KM', addressEN: 'EN' });
  });
});
