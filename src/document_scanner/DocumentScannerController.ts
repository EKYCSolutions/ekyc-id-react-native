import type { RefObject } from 'react';

import {
  type DocumentScannerOptionsInput,
  type DocumentScannerResult,
  DocumentSide,
  documentScannerOptionsToMap,
  documentScannerResultFromNative,
  resolveDocumentScannerOptions,
} from './values';
import { FrameStatus, parseEnum } from '../core/models';
import type { NativeDocumentScannerResult } from '../native/EkycIdReactNativeModule';

/** Functions exposed by the native view (EkycIdDocumentScanner module). */
export type DocumentScannerNativeMethods = {
  start(options: Record<string, unknown>): Promise<void>;
  nextImage(): Promise<void>;
  reset(): Promise<void>;
  dispose(): Promise<void>;
};

export type DocumentScannerStartParams = {
  onInitialized: () => void;
  onCurrentSideChanged: (side: DocumentSide) => void;
  onFrameStatusChanged: (frameStatus: FrameStatus) => void;
  onCaptureCountDownChanged: (current: number, max: number) => void;
  onDocumentScanned: (
    mainSide: DocumentScannerResult,
    secondarySide: DocumentScannerResult | undefined
  ) => Promise<void> | void;
  options: DocumentScannerOptionsInput;
};

/** Raw native events, routed here by <DocumentScanner>. */
export type DocumentScannerNativeEvents = {
  onInitialized: Record<string, never>;
  onFrameStatusChanged: { frameStatus: string };
  onCurrentSideChanged: { side: string };
  onCaptureCountDownChanged: { current: number; max: number };
  onDocumentScanned: { mainSide: NativeDocumentScannerResult; secondarySide?: NativeDocumentScannerResult | null };
};

/** Mirrors DocumentScannerController in document_scanner_controller_mobile.dart. */
export class DocumentScannerController {
  private handlers?: Omit<DocumentScannerStartParams, 'options'>;

  /** @internal Created by <DocumentScanner>; use its `onCreated` callback to get one. */
  constructor(private readonly nativeRef: RefObject<DocumentScannerNativeMethods | null>) {}

  private get native(): DocumentScannerNativeMethods {
    if (!this.nativeRef.current) {
      throw new Error('DocumentScanner is not mounted');
    }
    return this.nativeRef.current;
  }

  async start({ options, ...handlers }: DocumentScannerStartParams): Promise<void> {
    // Listeners are attached before start() so onInitialized cannot be missed.
    this.handlers = handlers;
    await this.native.start(documentScannerOptionsToMap(resolveDocumentScannerOptions(options)));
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
  handleEvent<K extends keyof DocumentScannerNativeEvents>(type: K, event: DocumentScannerNativeEvents[K]): void {
    const handlers = this.handlers;
    switch (type) {
      case 'onDocumentScanned': {
        const { mainSide, secondarySide } = event as DocumentScannerNativeEvents['onDocumentScanned'];
        // Always claim the images, even with no listener, so native memory is released.
        const main = documentScannerResultFromNative(mainSide);
        const secondary = secondarySide ? documentScannerResultFromNative(secondarySide) : undefined;
        void handlers?.onDocumentScanned(main, secondary);
        return;
      }
      case 'onInitialized':
        handlers?.onInitialized();
        return;
      case 'onCurrentSideChanged': {
        const { side } = event as DocumentScannerNativeEvents['onCurrentSideChanged'];
        handlers?.onCurrentSideChanged(parseEnum(DocumentSide, 'DocumentSide', side));
        return;
      }
      case 'onFrameStatusChanged': {
        const { frameStatus } = event as DocumentScannerNativeEvents['onFrameStatusChanged'];
        handlers?.onFrameStatusChanged(parseEnum(FrameStatus, 'FrameStatus', frameStatus));
        return;
      }
      case 'onCaptureCountDownChanged': {
        const { current, max } = event as DocumentScannerNativeEvents['onCaptureCountDownChanged'];
        handlers?.onCaptureCountDownChanged(current, max);
        
      }
    }
  }
}
