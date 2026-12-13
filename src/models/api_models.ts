import { EkycImage } from '../core/image';

// Mirrors ekyc-id-flutter/lib/src/models/{api_result,address_detail,face_compare_result,
// face_detect_result,khmer_name_suggestion_result,ocr_result,national_id,driver_license,
// vehicle_registration}.dart. Field names are kept as in Dart, including the
// `cosineSimlarity` spelling and the UPPER_CASE document fields.

type Json = Record<string, any>;

const str = (value: unknown): string | undefined => (value == null ? undefined : String(value));
const num = (value: unknown): number | undefined => (typeof value === 'number' ? value : undefined);

/** Decodes standard base64 (optionally a data: URI) to bytes. */
export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.split(',').pop() ?? '';
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const imageFromBase64 = (value: unknown): EkycImage | undefined => {
  const base64 = (value as Json | undefined)?.base64;
  return typeof base64 === 'string' ? EkycImage.fromBytes(base64ToUint8Array(base64)) : undefined;
};

export type ApiResult = {
  data?: Json;
  message?: string;
  errorCode?: string;
  isSuccess?: boolean;
  endTime?: string;
  startTime?: string;
  timeElapsedAsSec?: number;
};

export function apiResultFromJson(json: Json | null | undefined): ApiResult {
  if (!json) return {};
  return {
    data: json.data ?? undefined,
    message: undefined, // Dart's fromJson always leaves this null.
    errorCode: str(json.errorCode),
    isSuccess: typeof json.isSuccess === 'boolean' ? json.isSuccess : undefined,
    endTime: str(json.endTime),
    startTime: str(json.startTime),
    timeElapsedAsSec: num(json.timeElapsedAsSec),
  };
}

export type AddressDetail = {
  houseNumber?: string;
  streetNumber?: string;
  village?: string;
  commune?: string;
  district?: string;
  province?: string;
};

export function addressDetailFromJson(json: Json | null | undefined): AddressDetail {
  if (!json) return {};
  return {
    houseNumber: str(json.house_number),
    streetNumber: str(json.street_number),
    village: str(json.village),
    commune: str(json.commune),
    district: str(json.district),
    province: str(json.province),
  };
}

export type FaceCompareAPIResult = {
  cosineSimlarity?: number;
  matchingScore?: number;
  euclideanDistance?: number;
};

export function faceCompareAPIResultFromJson(json: Json | null | undefined): FaceCompareAPIResult {
  if (!json) return {};
  return {
    cosineSimlarity: num(json.cosine_simlarity),
    matchingScore: num(json.matching_score),
    euclideanDistance: num(json.euclidean_distance),
  };
}

export type FaceDetectAPIResult = {
  score?: number;
  faceImage?: EkycImage;
};

export function faceDetectAPIResultFromJson(json: Json | null | undefined): FaceDetectAPIResult {
  if (!json) return {};
  return { score: num(json.score), faceImage: imageFromBase64(json.face_image) };
}

export type KhmerNameSuggestionsResult = {
  firstNames?: string[];
  lastNames?: string[];
};

export function khmerNameSuggestionsResultFromJson(json: Json | null | undefined): KhmerNameSuggestionsResult {
  if (!json) return {};
  return {
    firstNames: Array.isArray(json.first_name) ? json.first_name.map(String) : undefined,
    lastNames: Array.isArray(json.last_name) ? json.last_name.map(String) : undefined,
  };
}

export type OCRResult = {
  documentNumber?: string;
  firstNameKM?: string;
  firstNameEN?: string;
  lastNameKM?: string;
  lastNameEN?: string;
  placeOfBirthKM?: string;
  placeOfBirthEN?: string;
  addressKM?: string;
  addressEN?: string;
  gender?: string;
  height?: string;
  dateOfBirth?: string;
  issueDate?: string;
  expiryDate?: string;
  countryCode?: string;
  nationality?: string;
  characteristic?: string;
  mrz?: string;
  placeOfBirthDetailKM?: AddressDetail;
  placeOfBirthDetailEN?: AddressDetail;
  addressDetailKM?: AddressDetail;
  addressDetailEN?: AddressDetail;
  khmerNameSuggestionsResult?: KhmerNameSuggestionsResult;
  documentImage?: EkycImage;
};

export function ocrResultFromJson(json: Json | null | undefined): OCRResult {
  if (!json) return {};
  const address = (value: unknown) => (value != null ? addressDetailFromJson(value as Json) : undefined);
  return {
    documentNumber: str(json.document_number),
    firstNameKM: str(json.first_name_km),
    firstNameEN: str(json.first_name_en),
    lastNameKM: str(json.last_name_km),
    lastNameEN: str(json.last_name_en),
    placeOfBirthKM: str(json.place_of_birth_km),
    placeOfBirthEN: str(json.place_of_birth_en),
    addressKM: str(json.address_km),
    // The Dart model reads `address_km` here too, which looks like a copy-paste slip.
    addressEN: str(json.address_en),
    gender: str(json.gender),
    height: str(json.height),
    dateOfBirth: str(json.date_of_birth),
    issueDate: str(json.issue_date),
    expiryDate: str(json.expiry_date),
    countryCode: str(json.country_code),
    nationality: str(json.nationality),
    characteristic: str(json.characteristic),
    mrz: str(json.mrz_raw),
    placeOfBirthDetailKM: address(json.place_of_birth_detail_km),
    placeOfBirthDetailEN: address(json.place_of_birth_detail_en),
    addressDetailKM: address(json.address_detail_km),
    addressDetailEN: address(json.address_detail_en),
    khmerNameSuggestionsResult:
      json.khmer_name_suggestions != null ? khmerNameSuggestionsResultFromJson(json.khmer_name_suggestions) : undefined,
    documentImage: imageFromBase64(json.document_image),
  };
}

export type NationalIDEng = {
  FH?: string;
  H1?: string;
  H2?: string;
  H3?: string;
  doc?: string;
  sex?: string;
  country?: string;
  fullName?: string;
  lastName?: string;
  birthDate?: string;
  firstName?: string;
  middleName?: string;
  expiryDate?: string;
  nationality?: string;
  optionalData1?: string;
  optionalData2?: string;
  documentNumber?: string;
};

export type NationalIDKhm = {
  MRZ_ENG?: string;
  NAME_KH?: string;
  HEIGHT_KH?: string;
  ADDRESS_KH?: string;
  IDENTIFY_KH?: string;
  ADDRESS_1_KH?: string;
  ADDRESS_2_KH?: string;
  VALIDITY_END_KH?: string;
  VALIDITY_START_KH?: string;
};

export type NationalID = { ENG?: NationalIDEng; KHM?: NationalIDKhm };

export function nationalIDFromJson(json: Json): NationalID {
  const eng: Json = json.ENG ?? {};
  const khm: Json = json.KHM ?? {};
  return {
    ENG: {
      FH: str(eng.FH),
      H1: str(eng.H1),
      H2: str(eng.H2),
      H3: str(eng.H3),
      sex: str(eng.sex),
      doc: str(eng.doc),
      country: str(eng.country),
      fullName: str(eng.full_name),
      lastName: str(eng.last_name),
      birthDate: str(eng.birth_date),
      firstName: str(eng.first_name),
      expiryDate: str(eng.expiry_date),
      middleName: str(eng.middle_name),
      nationality: str(eng.nationality),
      optionalData1: str(eng.optional_data_1),
      optionalData2: str(eng.optional_data_2),
      documentNumber: str(eng.document_number),
    },
    KHM: {
      ADDRESS_1_KH: str(khm.ADDRESS_1_KH),
      ADDRESS_2_KH: str(khm.ADDRESS_2_KH),
      MRZ_ENG: str(khm.MRZ_ENG),
      NAME_KH: str(khm.NAME_KH),
      HEIGHT_KH: str(khm.HEIGHT_KH),
      ADDRESS_KH: str(khm.ADDRESS_KH),
      IDENTIFY_KH: str(khm.IDENTIFY_KH),
      VALIDITY_END_KH: str(khm.VALIDITY_END_KH),
      VALIDITY_START_KH: str(khm.VALIDITY_START_KH),
    },
  };
}

/** NationalID.parsedDate in Dart: "YYYYMMDD" -> "DD/MM/YYYY", "--" when missing. */
export function parseNationalIDDate(date: string | null | undefined): string {
  if (date == null) {
    return '--';
  }
  const day = date.substring(date.length - 2);
  const month = date.substring(date.length - 4, date.length - 2);
  const year = date.substring(0, date.length - 4);
  return `${day}/${month}/${year}`;
}

const DRIVER_LICENSE_FIELDS = [
  'ADDRESS',
  'ADDRESS_ENG',
  'CARD_NUMBER',
  'CATEGORIES',
  'DATE_OF_BIRTH',
  'ENGLISH_NAME',
  'EXPIRY_DATE',
  'ID_NUMBER',
  'ISSUE_DATE',
  'KHMER_NAME',
  'NATIONALITY_ENG',
  'NATIONALITY_KHM',
  'PLACE_OF_BIRTH',
  'PLACE_OF_BIRTH_KHM',
  'SEX',
  'SPECIAL_CONDITION_ENG',
  'SPECIAL_CONDITION_KHM',
] as const;
export type DriverLicense = Partial<Record<(typeof DRIVER_LICENSE_FIELDS)[number], string>>;

const VEHICLE_REGISTRATION_FIELDS = [
  'ADDRESS',
  'BRAND',
  'COLOR',
  'ISSUE_DATE',
  'NAME_ENG',
  'NAME_KHM',
  'PLATE_NUMBER',
  'TYPE',
  'VEHICLE_TYPE',
] as const;
export type VehicleRegistration = Partial<Record<(typeof VEHICLE_REGISTRATION_FIELDS)[number], string>>;

function pickStrings<K extends string>(json: Json, fields: readonly K[]): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  for (const field of fields) {
    out[field] = str(json[field]);
  }
  return out;
}

export const driverLicenseFromJson = (json: Json): DriverLicense => pickStrings(json, DRIVER_LICENSE_FIELDS);
export const vehicleRegistrationFromJson = (json: Json): VehicleRegistration =>
  pickStrings(json, VEHICLE_REGISTRATION_FIELDS);
