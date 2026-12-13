import { toUploadPart } from './core/bytes';
import type { EkycImage, EkycImageSource } from './core/image';
import { ObjectDetectionObjectGroup, ObjectDetectionObjectType } from './core/models';
import type { DocumentScannerResult } from './document_scanner/values';
import type { LivenessDetectionResult, LivenessPromptType } from './liveness_detection/values';
import {
  type FaceCompareAPIResult,
  type FaceDetectAPIResult,
  type OCRResult,
  faceCompareAPIResultFromJson,
  faceDetectAPIResultFromJson,
  ocrResultFromJson,
} from './models/api_models';
import {
  type LivenessTask,
  type VerifyLivenessResult,
  livenessTaskFromJson,
  verifyLivenessResultFromJson,
} from './models/liveness_api_result';

// Port of ekyc-id-flutter/lib/src/services.dart: same endpoints, form fields and headers.

export type EkycAPI = { apiURL: string; apiKey: string };

/**
 * JSON.parse that keeps integers beyond Number.MAX_SAFE_INTEGER as strings
 * (the Flutter SDK uses json_bigint for the same reason, e.g. liveness task ids).
 */
export function parseJsonBigIntSafe(text: string): any {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      // Copy a whole string literal verbatim.
      let j = i + 1;
      while (j < text.length && text[j] !== '"') {
        j += text[j] === '\\' ? 2 : 1;
      }
      out += text.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const match = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
      const token = match ? match[0] : ch;
      const isInteger = !match?.[1] && !match?.[2];
      out += isInteger && !Number.isSafeInteger(Number(token)) ? `"${token}"` : token;
      i += token.length;
      continue;
    }
    out += ch;
    i++;
  }
  return JSON.parse(out);
}

export class EkycIDServicesError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: string
  ) {
    super(message);
    this.name = 'EkycIDServicesError';
  }
}

class EkycIDServicesImpl {
  private api?: EkycAPI;

  initialize(api: EkycAPI): void {
    this.api = { ...api, apiURL: api.apiURL.replace(/\/+$/, '') };
  }

  private async post(path: string, form: FormData): Promise<any> {
    if (!this.api) {
      throw new EkycIDServicesError('EkycIDServices.initialize({ apiURL, apiKey }) has not been called');
    }
    const response = await fetch(`${this.api.apiURL}${path}`, {
      method: 'POST',
      headers: { 'X-API-Key': this.api.apiKey },
      body: form,
    });
    const text = await response.text();
    if (!response.ok) {
      throw new EkycIDServicesError(`Request to ${path} failed with status ${response.status}`, response.status, text);
    }
    return text ? parseJsonBigIntSafe(text) : null;
  }

  /** Runs `body` and releases any temporary images it created for upload. */
  private async withTemporaries<T>(body: (temporaries: EkycImage[]) => Promise<T>): Promise<T> {
    const temporaries: EkycImage[] = [];
    try {
      return await body(temporaries);
    } finally {
      temporaries.forEach((image) => image.release());
    }
  }

  /** Calls face detect api to detect faces. */
  faceDetect({
    faceImage,
    threshold = 0.8,
    return_face_image = false,
  }: {
    faceImage: EkycImageSource | null | undefined;
    threshold?: number;
    return_face_image?: boolean;
  }): Promise<FaceDetectAPIResult[]> {
    if (faceImage == null) {
      throw new EkycIDServicesError('faceImage not found');
    }
    return this.withTemporaries(async (temporaries) => {
      const form = new FormData();
      form.append('threshold', String(threshold));
      form.append('return_face_image', String(return_face_image));
      form.append('source', toUploadPart(faceImage, 'faceImage.jpg', temporaries) as any);
      const json = await this.post('/services/identity/faces/detect', form);
      return (Array.isArray(json) ? json : []).map(faceDetectAPIResultFromJson);
    });
  }

  /** Calls face compare api to compare two faces. */
  faceCompare({
    faceImage1,
    faceImage2,
  }: {
    faceImage1: EkycImageSource | null | undefined;
    faceImage2: EkycImageSource | null | undefined;
  }): Promise<FaceCompareAPIResult> {
    if (faceImage1 == null) {
      throw new EkycIDServicesError('faceImage1 not found');
    }
    if (faceImage2 == null) {
      throw new EkycIDServicesError('faceImage2 not found');
    }
    return this.withTemporaries(async (temporaries) => {
      const form = new FormData();
      form.append('source', toUploadPart(faceImage1, 'faceImage0.jpg', temporaries) as any);
      form.append('target', toUploadPart(faceImage2, 'faceImage1.jpg', temporaries) as any);
      const json = await this.post('/services/identity/faces/compare', form);
      return faceCompareAPIResultFromJson(json);
    });
  }

  /** OCR on a scanned (warped) document image, e.g. a DocumentScannerResult's documentImage. */
  ocr({ document, mrz_only = false }: { document: DocumentScannerResult; mrz_only?: boolean }): Promise<OCRResult> {
    const documentType =
      document.documentGroup === ObjectDetectionObjectGroup.PASSPORT
        ? ObjectDetectionObjectType.PASSPORT_0
        : document.documentType;
    return this.withTemporaries(async (temporaries) => {
      const form = new FormData();
      form.append('document_type', documentType);
      form.append('is_mrz_only', String(mrz_only));
      form.append('image', toUploadPart(document.documentImage, 'card.jpg', temporaries) as any);
      const json = await this.post('/services/ocr/warped', form);
      if (json == null) {
        throw new EkycIDServicesError('cannot extract information');
      }
      return ocrResultFromJson(json);
    });
  }

  /** OCR on a full (unwarped) image; the server finds the document. */
  ocr_full({
    image,
    mrz_only = false,
    return_document_image = false,
  }: {
    image: EkycImageSource;
    mrz_only?: boolean;
    return_document_image?: boolean;
  }): Promise<OCRResult> {
    return this.withTemporaries(async (temporaries) => {
      const form = new FormData();
      form.append('is_mrz_only', String(mrz_only));
      form.append('return_document_image', String(return_document_image));
      for (const type of [ObjectDetectionObjectType.PASSPORT_0, ObjectDetectionObjectType.NATIONAL_ID_0]) {
        form.append('document_types', type);
      }
      form.append('image', toUploadPart(image, 'card.jpg', temporaries) as any);
      const json = await this.post('/services/ocr/full', form);
      if (json == null) {
        throw new EkycIDServicesError('cannot extract information');
      }
      return ocrResultFromJson(json);
    });
  }

  async getLivenessPrompts({
    promptCount,
    requiredPrompts,
  }: {
    promptCount: number;
    requiredPrompts?: LivenessPromptType[];
  }): Promise<LivenessTask> {
    const form = new FormData();
    form.append('prompt_count', String(promptCount));
    for (const prompt of requiredPrompts ?? []) {
      form.append('required_prompts', prompt);
    }
    return livenessTaskFromJson(await this.post('/services/liveness/get_liveness_prompts', form));
  }

  async verifyLiveness({ result }: { result: LivenessDetectionResult }): Promise<VerifyLivenessResult> {
    if (!result.livenessVideoURL) {
      throw new EkycIDServicesError('liveness video not found');
    }
    if (!result.livenessTask) {
      throw new EkycIDServicesError('liveness task not found');
    }
    const url = result.livenessVideoURL;
    const form = new FormData();
    form.append('liveness_video', {
      // Android reports a plain path, iOS a file:// URL; FormData needs a URI.
      uri: url.startsWith('/') ? `file://${url}` : url,
      name: 'liveness_video.mp4',
      type: 'video/mp4',
    } as any);
    const taskId = encodeURIComponent(result.livenessTask.id ?? '');
    return verifyLivenessResultFromJson(
      await this.post(`/services/liveness/verify_liveness?task_id=${taskId}`, form)
    );
  }
}

/** Singleton, like `EkycIDServices.instance` in Dart. Call `initialize` once before use. */
export const EkycIDServices = new EkycIDServicesImpl();
export type { EkycIDServicesImpl };
