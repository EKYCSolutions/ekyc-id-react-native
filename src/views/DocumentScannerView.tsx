import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { runUserCallback, useDelayedMount, useFullScreen, useInstructionPlayer, useLatest, vibrate } from './shared';
import { FrameStatus } from '../core/models';
import { DocumentScanner } from '../document_scanner/DocumentScanner';
import type { DocumentScannerController } from '../document_scanner/DocumentScannerController';
import {
  type DocumentScannerOptionsInput,
  type DocumentScannerResult,
  DocumentSide,
  resolveDocumentScannerOptions,
} from '../document_scanner/values';

export type DocumentScannerOverlayState = {
  frameStatus: FrameStatus;
  currentSide: DocumentSide;
  countDown: number;
};

export type ScannerViewHandle = {
  /** Starts (or restarts) scanning. Called automatically once the camera mounts. */
  start(): Promise<void>;
  /** Stops the camera, like the Flutter views' `pause()`. */
  pause(): Promise<void>;
};

export type DocumentScannerViewProps = {
  onDocumentScanned: (mainSide: DocumentScannerResult, secondarySide: DocumentScannerResult | undefined) => Promise<void> | void;
  options?: DocumentScannerOptionsInput;
  /** Flutter's `overlayBuilder`. Rendered over the camera, filling it. */
  renderOverlay?: (state: DocumentScannerOverlayState) => ReactNode;
  /** Hide the status bar while mounted. Default true. */
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ScannerViewHandle>;
};

/** Mirrors DocumentScannerView in document_scanner_view.dart. */
export function DocumentScannerView({
  onDocumentScanned,
  options,
  renderOverlay,
  fullScreen = true,
  style,
  ref,
}: DocumentScannerViewProps) {
  const resolved = resolveDocumentScannerOptions(options);
  const [frameStatus, setFrameStatus] = useState<FrameStatus>(FrameStatus.INITIALIZING);
  const [currentSide, setCurrentSide] = useState<DocumentSide>(DocumentSide.MAIN);
  const [countDown, setCountDown] = useState(0);
  const controllerRef = useRef<DocumentScannerController | null>(null);
  const currentSideRef = useRef<DocumentSide>(DocumentSide.MAIN);
  const latest = useLatest({ onDocumentScanned, options: resolved });
  const play = useInstructionPlayer(resolved.language);
  const playRef = useLatest(play);
  const shouldRenderCamera = useDelayedMount();
  useFullScreen(fullScreen);

  const playInstruction = () =>
    playRef.current(currentSideRef.current === DocumentSide.MAIN ? 'scan_front' : 'scan_back');

  const start = async () => {
    const controller = controllerRef.current;
    if (!controller) return;
    await controller.start({
      options: latest.current.options,
      onInitialized: () => {
        vibrate();
        playInstruction();
      },
      onFrameStatusChanged: setFrameStatus,
      onCurrentSideChanged: (side) => {
        currentSideRef.current = side;
        setCurrentSide(side);
        vibrate();
        playInstruction();
      },
      onCaptureCountDownChanged: (current) => setCountDown(current),
      onDocumentScanned: (main, secondary) =>
        runUserCallback(
          () => {
            vibrate();
            return latest.current.onDocumentScanned(main, secondary);
          },
          () => {
            void controller.reset().then(() => controller.nextImage());
          }
        ),
    });
  };

  // Native views also stop the camera when detached; this covers unmounts that keep them attached.
  useEffect(
    () => () => {
      void controllerRef.current?.dispose();
    },
    []
  );

  useImperativeHandle(ref, () => ({
    start,
    pause: async () => {
      await controllerRef.current?.dispose();
    },
  }));

  return (
    <View style={[styles.container, style]}>
      {shouldRenderCamera && (
        <DocumentScanner
          style={StyleSheet.absoluteFill}
          onCreated={(controller) => {
            controllerRef.current = controller;
            start().catch((e: unknown) => console.error('[ekyc-id] DocumentScannerView failed to start', e));
          }}
        />
      )}
      {renderOverlay && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {renderOverlay({ frameStatus, currentSide, countDown })}
        </View>
      )}
    </View>
  );
}

export const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
});
