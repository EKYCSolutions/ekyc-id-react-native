import type { RefObject } from 'react';

import { type FaceScannerOptionsInput, faceScannerOptionsToMap, resolveFaceScannerOptions } from './values';
import { FrameStatus, parseEnum } from '../core/models';
import { type LivenessFace, livenessFaceFromNative } from '../liveness_detection/values';
import type { NativeLivenessFace } from '../native/EkycIdReactNativeModule';

/** Functions exposed by the native view (EkycIdFaceScanner module). */
export type FaceScannerNativeMethods = {
  start(options: Record<string, unknown>): Promise<void>;
  nextImage(): Promise<void>;
  dispose(): Promise<void>;
};

export type FaceScannerStartParams = {
  onInitialized: () => void;
  onFrameStatusChanged: (frameStatus: FrameStatus) => void;
  onFaceScanned: (face: LivenessFace) => Promise<void> | void;
  onCaptureCountDownChanged: (current: number, max: number) => void;
  options: FaceScannerOptionsInput;
};

export type FaceScannerNativeEvents = {
  onInitialized: Record<string, never>;
  onFrameStatusChanged: { frameStatus: string };
  onCaptureCountDownChanged: { current: number; max: number };
  onFaceScanned: { face: NativeLivenessFace };
};

/** Mirrors FaceScannerController in face_scanner_controller_mobile.dart. */
export class FaceScannerController {
  private handlers?: Omit<FaceScannerStartParams, 'options'>;

  /** @internal Created by <FaceScanner>; use its `onCreated` callback to get one. */
  constructor(private readonly nativeRef: RefObject<FaceScannerNativeMethods | null>) {}

  async start({ options, ...handlers }: FaceScannerStartParams): Promise<void> {
    if (!this.nativeRef.current) {
      throw new Error('FaceScanner is not mounted');
    }
    this.handlers = handlers;
    await this.nativeRef.current.start(faceScannerOptionsToMap(resolveFaceScannerOptions(options)));
  }

  async dispose(): Promise<void> {
    this.handlers = undefined;
    await this.nativeRef.current?.dispose();
  }

  async nextImage(): Promise<void> {
    await this.nativeRef.current?.nextImage();
  }

  /** @internal */
  handleEvent<K extends keyof FaceScannerNativeEvents>(type: K, event: FaceScannerNativeEvents[K]): void {
    const handlers = this.handlers;
    switch (type) {
      case 'onFaceScanned': {
        const face = livenessFaceFromNative((event as FaceScannerNativeEvents['onFaceScanned']).face);
        void handlers?.onFaceScanned(face);
        return;
      }
      case 'onInitialized':
        handlers?.onInitialized();
        return;
      case 'onFrameStatusChanged': {
        const { frameStatus } = event as FaceScannerNativeEvents['onFrameStatusChanged'];
        handlers?.onFrameStatusChanged(parseEnum(FrameStatus, 'FrameStatus', frameStatus));
        return;
      }
      case 'onCaptureCountDownChanged': {
        const { current, max } = event as FaceScannerNativeEvents['onCaptureCountDownChanged'];
        handlers?.onCaptureCountDownChanged(current, max);
        
      }
    }
  }
}
