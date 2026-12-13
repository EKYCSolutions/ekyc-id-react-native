import { type EkycImage, takeOptionalImage } from '../core/image';
import { Language, parseEnum } from '../core/models';
import type { LivenessTask } from '../models/liveness_api_result';
import type { NativeLivenessDetectionResult, NativeLivenessFace } from '../native/EkycIdReactNativeModule';

// Mirrors ekyc-id-flutter/lib/src/liveness_detection/liveness_detection_values_mobile.dart.

export const LivenessPromptType = {
  BLINKING: 'BLINKING',
  LOOK_LEFT: 'LOOK_LEFT',
  LOOK_RIGHT: 'LOOK_RIGHT',
} as const;
export type LivenessPromptType = (typeof LivenessPromptType)[keyof typeof LivenessPromptType];

export const LivenessDetectionFailureResetType = {
  MARK_AS_FAILURE: 'MARK_AS_FAILURE',
  RESET_CURRENT: 'RESET_CURRENT',
  RESET_FROM_START: 'RESET_FROM_START',
} as const;
export type LivenessDetectionFailureResetType =
  (typeof LivenessDetectionFailureResetType)[keyof typeof LivenessDetectionFailureResetType];

export const FaceDetectionHeadDirection = {
  FRONT: 'FRONT',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
} as const;
export type FaceDetectionHeadDirection = (typeof FaceDetectionHeadDirection)[keyof typeof FaceDetectionHeadDirection];

export const FaceDetectionEyesStatus = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
} as const;
export type FaceDetectionEyesStatus = (typeof FaceDetectionEyesStatus)[keyof typeof FaceDetectionEyesStatus];

export type LivenessDetectionCameraOptions = {
  roiSize: number;
  faceCropScale: number;
  minFaceWidthPercentage: number;
  maxFaceWidthPercentage: number;
};

export const defaultLivenessDetectionCameraOptions: LivenessDetectionCameraOptions = {
  roiSize: 250,
  faceCropScale: 1.5,
  maxFaceWidthPercentage: 1,
  minFaceWidthPercentage: 0.5,
};

export type LivenessDetectionOptions = {
  cameraOptions: LivenessDetectionCameraOptions;
  promptTimerCountDownSec: number;
  prompts: LivenessPromptType[];
  promptFailureResetType: LivenessDetectionFailureResetType;
  recordVideo: boolean;
  language: Language;
};

export const defaultLivenessDetectionOptions: LivenessDetectionOptions = {
  cameraOptions: defaultLivenessDetectionCameraOptions,
  promptTimerCountDownSec: 5,
  promptFailureResetType: LivenessDetectionFailureResetType.MARK_AS_FAILURE,
  prompts: [LivenessPromptType.LOOK_LEFT, LivenessPromptType.LOOK_RIGHT, LivenessPromptType.BLINKING],
  language: Language.EN,
  recordVideo: false,
};

export type LivenessDetectionOptionsInput = Partial<Omit<LivenessDetectionOptions, 'cameraOptions'>> & {
  cameraOptions?: Partial<LivenessDetectionCameraOptions>;
};

export function resolveLivenessDetectionOptions(input: LivenessDetectionOptionsInput = {}): LivenessDetectionOptions {
  return {
    ...defaultLivenessDetectionOptions,
    ...input,
    cameraOptions: { ...defaultLivenessDetectionCameraOptions, ...input.cameraOptions },
  };
}

/** Same keys as LivenessDetectionOptions.toMap() in Dart. */
export function livenessDetectionOptionsToMap(options: LivenessDetectionOptions) {
  return {
    cameraOptions: {
      roiSize: options.cameraOptions.roiSize,
      faceCropScale: options.cameraOptions.faceCropScale,
      maxFaceWidthPercentage: options.cameraOptions.maxFaceWidthPercentage,
      minFaceWidthPercentage: options.cameraOptions.minFaceWidthPercentage,
    },
    promptTimerCountDownSec: options.promptTimerCountDownSec,
    promptFailureResetType: options.promptFailureResetType,
    prompts: [...options.prompts],
    recordVideo: options.recordVideo,
  };
}

export type LivenessFace = {
  image: EkycImage;
  leftEyeOpenProbability?: number;
  rightEyeOpenProbability?: number;
  headEulerAngleX?: number;
  headEulerAngleY?: number;
  headEulerAngleZ?: number;
  headDirection?: FaceDetectionHeadDirection;
  eyesStatus?: FaceDetectionEyesStatus;
};

export type LivenessPrompt = {
  prompt: LivenessPromptType;
  success?: boolean;
};

/** Mirrors LivenessDetectionResult in Dart, including its two computed getters. */
export class LivenessDetectionResult {
  frontFace?: LivenessFace;
  rightFace?: LivenessFace;
  leftFace?: LivenessFace;
  prompts: LivenessPrompt[];
  /** Path (Android) or file URL (iOS) of the recorded video when `recordVideo` is on. */
  livenessVideoURL?: string;
  /** Set by LivenessDetectionViewWithRandomPrompts; required by EkycIDServices.verifyLiveness. */
  livenessTask?: LivenessTask;

  constructor(init: Partial<Omit<LivenessDetectionResult, 'successPercentage' | 'numberOfSuccessfulPrompts'>> = {}) {
    this.frontFace = init.frontFace;
    this.rightFace = init.rightFace;
    this.leftFace = init.leftFace;
    this.prompts = init.prompts ?? [];
    this.livenessVideoURL = init.livenessVideoURL;
    this.livenessTask = init.livenessTask;
  }

  get successPercentage(): number {
    return this.numberOfSuccessfulPrompts / this.prompts.length;
  }

  get numberOfSuccessfulPrompts(): number {
    return this.prompts.filter((p) => p.success === true).length;
  }
}

const orUndefined = <T>(value: T | null | undefined): T | undefined => value ?? undefined;

export function livenessFaceFromNative(raw: NativeLivenessFace): LivenessFace {
  const image = takeOptionalImage(raw.image);
  if (!image) {
    throw new Error('LivenessFace from native has no image');
  }
  return {
    image,
    leftEyeOpenProbability: orUndefined(raw.leftEyeOpenProbability),
    rightEyeOpenProbability: orUndefined(raw.rightEyeOpenProbability),
    headEulerAngleX: orUndefined(raw.headEulerAngleX),
    headEulerAngleY: orUndefined(raw.headEulerAngleY),
    headEulerAngleZ: orUndefined(raw.headEulerAngleZ),
    headDirection: raw.headDirection
      ? parseEnum(FaceDetectionHeadDirection, 'FaceDetectionHeadDirection', raw.headDirection)
      : undefined,
    eyesStatus: raw.eyesStatus ? parseEnum(FaceDetectionEyesStatus, 'FaceDetectionEyesStatus', raw.eyesStatus) : undefined,
  };
}

export function livenessDetectionResultFromNative(raw: NativeLivenessDetectionResult): LivenessDetectionResult {
  const face = (f: NativeLivenessFace | null | undefined) => (f ? livenessFaceFromNative(f) : undefined);
  return new LivenessDetectionResult({
    frontFace: face(raw.frontFace),
    leftFace: face(raw.leftFace),
    rightFace: face(raw.rightFace),
    prompts: (raw.prompts ?? []).map((p) => ({
      prompt: parseEnum(LivenessPromptType, 'LivenessPromptType', p.prompt),
      success: orUndefined(p.success),
    })),
    livenessVideoURL: orUndefined(raw.livenessVideoURL),
  });
}
