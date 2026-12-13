import { FrameStatus, Language } from '../core/models';
import { DocumentSide } from '../document_scanner/values';

// Mirrors ekyc-id-flutter/lib/src/ui/language.dart. The table has no CN strings; CN falls back to EN
// (Flutter would throw a null-check error instead).
export const LANGUAGE = {
  initializing: { EN: 'Initializing', KH: 'កំពុងចាប់ផ្តើម' },
  preparing: { EN: 'Preparing', KH: 'កំពុងរៀបចំ' },
  processing: { EN: 'Processing', KH: 'ដំណើរការ' },
  move_back: { EN: 'Move Back', KH: 'កាន់អោយឆ្ងាយ' },
  move_closer: { EN: 'Move Closer', KH: 'កាន់អោយជិត' },
  scan_the_front_of_the_document: { EN: 'Scan the front of the document', KH: 'ស្កេនផ្នែកខាងមុខនៃឯកសារ' },
  scan_the_back_of_the_document: { EN: 'Scan the back of the document', KH: 'ស្កេនផ្នែកខាងក្រោយនៃឯកសារ' },
  place_document_at_the_center: { EN: 'Place the object at the center', KH: 'ដាក់ឯកសារនៅកណ្តាល' },
  place_face_at_the_center: { EN: 'Place your face at the center', KH: 'ដាក់មុខរបស់អ្នកនៅកណ្តាល' },
  face_not_found: { EN: 'Can not get face from card.', KH: 'មិនអាចទាញយកមុខពីកាត' },
  multiple_faces_found: { EN: 'Multiple Faces Detected', KH: 'ចាប់បានមុខលើសពីមួយ' },
  face_blockage_found: { EN: 'Face blockage found', KH: 'មានរបស់បាំងមុខ' },
  document_not_found: { EN: 'Can not grab document from image', KH: 'មិនអាចទាញយកកាតចេញពីរូបភាព' },
  blinking: { EN: 'Blinking', KH: 'ព្រិចភ្នែក' },
  look_left: { EN: 'Turn Head - Left', KH: 'ងាកឆ្វេង' },
  look_right: { EN: 'Turn Head - Right', KH: 'ងាកស្តាំ' },
  document_blur: { EN: 'Blurry Document', KH: 'ឯកសារមានសភាពមិនច្បាស់' },
} as const satisfies Record<string, Partial<Record<Language, string>>>;

export type LanguageKey = keyof typeof LANGUAGE;

export function translate(key: LanguageKey, language: Language): string {
  const entry: Partial<Record<Language, string>> = LANGUAGE[key];
  return entry[language] ?? entry.EN ?? key;
}

/** STATUS_MAPPING of ScannerMessage (face/liveness). */
export const faceStatusMessageKey: Partial<Record<FrameStatus, LanguageKey>> = {
  PREPARING: 'preparing',
  PROCESSING: 'processing',
  FACE_FOUND: 'processing',
  FACE_TOO_BIG: 'move_back',
  INITIALIZING: 'initializing',
  FACE_TOO_SMALL: 'move_closer',
  NO_FACE_FOUND: 'place_face_at_the_center',
  FACE_BLOCKAGE_FOUND: 'face_blockage_found',
  MULTIPLE_FACES_FOUND: 'multiple_faces_found',
  FACE_NOT_IN_CENTER: 'place_face_at_the_center',
};

/** STATUS_MAPPING of ScannerMessageDoc (document). */
export function documentStatusMessageKey(frameStatus: FrameStatus, side: DocumentSide): LanguageKey | undefined {
  switch (frameStatus) {
    case FrameStatus.DOCUMENT_FOUND:
      return undefined;
    case FrameStatus.DOCUMENT_TOO_BIG:
      return 'move_back';
    case FrameStatus.DOCUMENT_TOO_SMALL:
      return 'move_closer';
    case FrameStatus.DOCUMENT_NOT_FOUND:
      return side === DocumentSide.MAIN ? 'scan_the_front_of_the_document' : 'scan_the_back_of_the_document';
    case FrameStatus.DOCUMENT_NOT_IN_CENTER:
      return 'place_document_at_the_center';
    case FrameStatus.CANNOT_GRAB_FACE:
      return 'face_not_found';
    case FrameStatus.DOCUMENT_BLUR:
      return 'document_blur';
    case FrameStatus.CANNOT_GRAB_DOCUMENT:
      return 'document_not_found';
    default:
      return faceStatusMessageKey[frameStatus];
  }
}
