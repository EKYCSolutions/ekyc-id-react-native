import type { RefObject } from 'react';

import {
  type LivenessDetectionOptionsInput,
  type LivenessDetectionResult,
  LivenessPromptType,
  livenessDetectionOptionsToMap,
  livenessDetectionResultFromNative,
  resolveLivenessDetectionOptions,
} from './values';
import { FrameStatus, parseEnum } from '../core/models';
import type { NativeLivenessDetectionResult } from '../native/EkycIdReactNativeModule';

/** Functions exposed by the native view (EkycIdLivenessDetection module). */
export type LivenessDetectionNativeMethods = {
  start(options: Record<string, unknown>): Promise<void>;
  nextImage(): Promise<void>;
  reset(): Promise<void>;
  dispose(): Promise<void>;
};

export type LivenessDetectionStartParams = {
  onInitialized: () => void;
  onFocusChanged: (isFocusing: boolean) => void;
  onProgressChanged: (progress: number) => void;
  onCountDownChanged: (current: number, max: number) => void;
  onFrameStatusChanged: (frameStatus: FrameStatus) => void;
  onActivePromptChanged: (prompt: LivenessPromptType | undefined) => void;
  onLivenessTestCompleted: (result: LivenessDetectionResult) => void;
  options: LivenessDetectionOptionsInput;
};

export type LivenessDetectionNativeEvents = {
  onInitialized: Record<string, never>;
  onFocusChanged: { isFocusing: boolean };
  onProgressChanged: { progress: number };
  onCountDownChanged: { current: number; max: number };
  onFrameStatusChanged: { frameStatus: string };
  /** `prompt` is absent/null when no prompt is active. */
  onActivePromptChanged: { prompt?: string | null };
  onLivenessTestCompleted: NativeLivenessDetectionResult;
};

/** Mirrors LivenessDetectionController in liveness_detection_controller_mobile.dart. */
export class LivenessDetectionController {
  private handlers?: Omit<LivenessDetectionStartParams, 'options'>;

  /** @internal Created by <LivenessDetection>; use its `onCreated` callback to get one. */
  constructor(private readonly nativeRef: RefObject<LivenessDetectionNativeMethods | null>) {}

  async start({ options, ...handlers }: LivenessDetectionStartParams): Promise<void> {
    if (!this.nativeRef.current) {
      throw new Error('LivenessDetection is not mounted');
    }
    this.handlers = handlers;
    await this.nativeRef.current.start(livenessDetectionOptionsToMap(resolveLivenessDetectionOptions(options)));
  }

  async dispose(): Promise<void> {
    this.handlers = undefined;
    await this.nativeRef.current?.dispose();
  }

  async nextImage(): Promise<void> {
    await this.nativeRef.current?.nextImage();
  }

  async reset(): Promise<void> {
    await this.nativeRef.current?.reset();
  }

  /** @internal */
  handleEvent<K extends keyof LivenessDetectionNativeEvents>(type: K, event: LivenessDetectionNativeEvents[K]): void {
    const handlers = this.handlers;
    switch (type) {
      case 'onLivenessTestCompleted': {
        const result = livenessDetectionResultFromNative(event as LivenessDetectionNativeEvents['onLivenessTestCompleted']);
        handlers?.onLivenessTestCompleted(result);
        return;
      }
      case 'onInitialized':
        handlers?.onInitialized();
        return;
      case 'onFocusChanged':
        handlers?.onFocusChanged((event as LivenessDetectionNativeEvents['onFocusChanged']).isFocusing);
        return;
      case 'onProgressChanged':
        handlers?.onProgressChanged((event as LivenessDetectionNativeEvents['onProgressChanged']).progress);
        return;
      case 'onCountDownChanged': {
        const { current, max } = event as LivenessDetectionNativeEvents['onCountDownChanged'];
        handlers?.onCountDownChanged(current, max);
        return;
      }
      case 'onFrameStatusChanged': {
        const { frameStatus } = event as LivenessDetectionNativeEvents['onFrameStatusChanged'];
        handlers?.onFrameStatusChanged(parseEnum(FrameStatus, 'FrameStatus', frameStatus));
        return;
      }
      case 'onActivePromptChanged': {
        const { prompt } = event as LivenessDetectionNativeEvents['onActivePromptChanged'];
        handlers?.onActivePromptChanged(
          prompt ? parseEnum(LivenessPromptType, 'LivenessPromptType', prompt) : undefined
        );
        
      }
    }
  }
}
