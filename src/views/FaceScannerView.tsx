import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { ScannerViewHandle } from './DocumentScannerView';
import { runUserCallback, useDelayedMount, useFullScreen, useInstructionPlayer, useLatest, vibrate } from './shared';
import { FrameStatus } from '../core/models';
import { FaceScanner } from '../face_scanner/FaceScanner';
import type { FaceScannerController } from '../face_scanner/FaceScannerController';
import { type FaceScannerOptionsInput, resolveFaceScannerOptions } from '../face_scanner/values';
import type { LivenessFace } from '../liveness_detection/values';

export type FaceScannerOverlayState = {
  frameStatus: FrameStatus;
  countDown: number;
};

export type FaceScannerViewProps = {
  onFaceScanned: (face: LivenessFace) => Promise<void> | void;
  options?: FaceScannerOptionsInput;
  /** Shown during the 500 ms before the camera mounts. */
  cameraPlaceholder?: ReactNode;
  /** Flutter's `overlayBuilder`. Rendered over the camera, filling it. */
  renderOverlay?: (state: FaceScannerOverlayState) => ReactNode;
  /** Hide the status bar while mounted. Default true. */
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ScannerViewHandle>;
};

/** Mirrors FaceScannerView in face_scanner_view.dart. */
export function FaceScannerView({
  onFaceScanned,
  options,
  cameraPlaceholder,
  renderOverlay,
  fullScreen = true,
  style,
  ref,
}: FaceScannerViewProps) {
  const resolved = resolveFaceScannerOptions(options);
  const [frameStatus, setFrameStatus] = useState<FrameStatus>(FrameStatus.INITIALIZING);
  const [countDown, setCountDown] = useState(0);
  const controllerRef = useRef<FaceScannerController | null>(null);
  const latest = useLatest({ onFaceScanned, options: resolved });
  const playRef = useLatest(useInstructionPlayer(resolved.language));
  const shouldRenderCamera = useDelayedMount();
  useFullScreen(fullScreen);

  const start = async () => {
    const controller = controllerRef.current;
    if (!controller) return;
    await controller.start({
      options: latest.current.options,
      onInitialized: () => {
        vibrate();
        playRef.current('face_center');
      },
      onFrameStatusChanged: setFrameStatus,
      onCaptureCountDownChanged: (current) => setCountDown(current),
      onFaceScanned: (face) =>
        runUserCallback(
          () => latest.current.onFaceScanned(face),
          () => {
            void controller.nextImage();
          }
        ),
    });
  };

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
      {shouldRenderCamera ? (
        <FaceScanner
          style={StyleSheet.absoluteFill}
          onCreated={(controller) => {
            controllerRef.current = controller;
            start().catch((e: unknown) => console.error('[ekyc-id] FaceScannerView failed to start', e));
          }}
        />
      ) : (
        cameraPlaceholder
      )}
      {renderOverlay && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {renderOverlay({ frameStatus, countDown })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
});
