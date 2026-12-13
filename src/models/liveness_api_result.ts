import { parseEnum } from '../core/models';
import { LivenessPromptType } from '../liveness_detection/values';

// Mirrors ekyc-id-flutter/lib/src/models/liveness_api_result.dart.

type Json = Record<string, unknown>;

export type LivenessTask = {
  /** Kept as a string: task ids can exceed Number.MAX_SAFE_INTEGER (Flutter uses json_bigint). */
  id?: string;
  prompts?: LivenessPromptType[];
};

const prompts = (value: unknown): LivenessPromptType[] =>
  Array.isArray(value) ? value.map((p) => parseEnum(LivenessPromptType, 'LivenessPromptType', p)) : [];

export function livenessTaskFromJson(json: Json | null | undefined): LivenessTask {
  if (!json) {
    return {};
  }
  return {
    id: json.id != null ? String(json.id) : undefined,
    prompts: prompts(json.prompts),
  };
}

export type VerifyLivenessResult = {
  livenessTask?: LivenessTask;
  detectedPrompts?: LivenessPromptType[];
  promptsMatch?: boolean;
};

export function verifyLivenessResultFromJson(json: Json | null | undefined): VerifyLivenessResult {
  if (!json) {
    return {};
  }
  return {
    livenessTask: livenessTaskFromJson(json.task as Json | undefined),
    detectedPrompts: prompts(json.detected_prompts),
    promptsMatch: typeof json.match === 'boolean' ? json.match : undefined,
  };
}
