import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { ScannerViewHandle } from './DocumentScannerView';
import { type Instruction, runUserCallback, useInstructionPlayer, useLatest, vibrate } from './shared';
import { FrameStatus } from '../core/models';
import { LivenessDetection } from '../liveness_detection/LivenessDetection';
import type { LivenessDetectionController } from '../liveness_detection/LivenessDetectionController';
import {
  type LivenessDetectionOptionsInput,
  type LivenessDetectionResult,
  LivenessPromptType,
  resolveLivenessDetectionOptions,
} from '../liveness_detection/values';
import { useAnimatedValue } from '../ui/overlays/minimal/animation';

export type LivenessDetectionOverlayState = {
  frameStatus: FrameStatus;
  countDown: number;
  progress: number;
  activePrompt: LivenessPromptType | undefined;
  isFocusing: boolean;
};

export type LivenessDetectionViewProps = {
  onLivenessTestCompleted: (result: LivenessDetectionResult) => Promise<void> | void;
  options?: LivenessDetectionOptionsInput;
  /** Flutter's `overlayBuilder`. Rendered over the camera, filling it. */
  renderOverlay?: (state: LivenessDetectionOverlayState) => ReactNode;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ScannerViewHandle>;
};

const PROMPT_AUDIO: Record<LivenessPromptType, Instruction> = {
  BLINKING: 'blink',
  LOOK_LEFT: 'look_left',
  LOOK_RIGHT: 'look_right',
};

/** Progress animates at 5 s per full turn, like Flutter's progressController. */
const PROGRESS_DURATION_MS = 5000;

/** Mirrors LivenessDetectionView in liveness_detection_view.dart. */
export function LivenessDetectionView({ onLivenessTestCompleted, options, renderOverlay, style, ref }: LivenessDetectionViewProps) {
  const resolved = resolveLivenessDetectionOptions(options);
  const [frameStatus, setFrameStatus] = useState<FrameStatus>(FrameStatus.INITIALIZING);
  const [countDown, setCountDown] = useState(resolved.promptTimerCountDownSec);
  const [activePrompt, setActivePrompt] = useState<LivenessPromptType | undefined>();
  const [isFocusing, setIsFocusing] = useState(false);
  // `progressTarget.key` restarts the animation even when the target value repeats;
  // `jump` sets the value without animating (Flutter's `progressController.value = 0`).
  const [progressTarget, setProgressTarget] = useState({ value: 0, key: 0, jump: true });
  const onProgressDone = useRef<(() => void) | null>(null);
  const controllerRef = useRef<LivenessDetectionController | null>(null);
  const latest = useLatest({ onLivenessTestCompleted, options: resolved });
  const playRef = useLatest(useInstructionPlayer(resolved.language));

  const progress = useAnimatedValue(
    progressTarget.value,
    progressTarget.jump ? 0 : PROGRESS_DURATION_MS,
    () => {
      const done = onProgressDone.current;
      onProgressDone.current = null;
      done?.();
    },
    0,
    progressTarget.key
  );

  const animateProgressTo = (value: number, then: () => void) => {
    onProgressDone.current = then;
    setProgressTarget((p) => ({ value, key: p.key + 1, jump: false }));
  };
  const resetProgress = () => {
    onProgressDone.current = null;
    setProgressTarget((p) => ({ value: 0, key: p.key + 1, jump: true }));
  };

  const start = async () => {
    const controller = controllerRef.current;
    if (!controller) return;
    await controller.start({
      options: latest.current.options,
      onInitialized: () => {},
      onFocusChanged: (focusing) => {
        if (!focusing) resetProgress();
        setIsFocusing(focusing);
      },
      onProgressChanged: (p) => animateProgressTo(p, () => void controller.nextImage()),
      onCountDownChanged: (current) => setCountDown(current),
      onFrameStatusChanged: setFrameStatus,
      onActivePromptChanged: (prompt) => {
        setActivePrompt(prompt);
        if (!prompt) return;
        vibrate();
        playRef.current(PROMPT_AUDIO[prompt]);
      },
      onLivenessTestCompleted: (result) => {
        vibrate();
        animateProgressTo(1, () => {
          void runUserCallback(
            () => latest.current.onLivenessTestCompleted(result),
            () => {
              resetProgress();
              void controller.reset().then(() => controller.nextImage());
            }
          );
        });
      },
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
      <LivenessDetection
        style={StyleSheet.absoluteFill}
        onCreated={(controller) => {
          controllerRef.current = controller;
          setCountDown(latest.current.options.promptTimerCountDownSec);
          start().catch((e: unknown) => console.error('[ekyc-id] LivenessDetectionView failed to start', e));
        }}
      />
      {renderOverlay && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {renderOverlay({ frameStatus, countDown, progress, activePrompt, isFocusing })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
});
