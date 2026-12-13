import { type ReactNode, type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { ScannerViewHandle } from './DocumentScannerView';
import { LivenessDetectionView, type LivenessDetectionOverlayState } from './LivenessDetectionView';
import {
  type LivenessDetectionOptionsInput,
  type LivenessDetectionResult,
  LivenessPromptType,
  resolveLivenessDetectionOptions,
} from '../liveness_detection/values';
import type { LivenessTask } from '../models/liveness_api_result';
import { EkycIDServices } from '../services';
import { LivenessOverlayMinimal } from '../ui/overlays/minimal/overlays';

export type RandomPromptsViewHandle = ScannerViewHandle & {
  /** Fetches a new liveness task (Flutter's `refreshPrompts`). */
  refreshPrompts(): void;
};

export type LivenessDetectionViewWithRandomPromptsProps = {
  onLivenessTestCompleted: (result: LivenessDetectionResult) => Promise<void> | void;
  /** `recordVideo` must be true: the server verifies the recorded video. */
  options?: LivenessDetectionOptionsInput;
  promptCount?: number;
  requiredPrompts?: LivenessPromptType[];
  /** Defaults to LivenessOverlayMinimal. Flutter always used the minimal overlay. */
  renderOverlay?: (state: LivenessDetectionOverlayState) => ReactNode;
  loading?: ReactNode;
  error?: ReactNode;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<RandomPromptsViewHandle>;
};

type TaskState = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; task: LivenessTask };

const DEFAULT_REQUIRED_PROMPTS: LivenessPromptType[] = [
  LivenessPromptType.LOOK_LEFT,
  LivenessPromptType.LOOK_RIGHT,
  LivenessPromptType.BLINKING,
];

/**
 * Mirrors LivenessDetectionViewWithRandomPrompts: fetches prompts from the server
 * (EkycIDServices.getLivenessPrompts), runs them, and attaches the task to the result so it can
 * be passed to EkycIDServices.verifyLiveness. Call EkycIDServices.initialize first.
 */
export function LivenessDetectionViewWithRandomPrompts({
  onLivenessTestCompleted,
  options,
  promptCount = 3,
  requiredPrompts = DEFAULT_REQUIRED_PROMPTS,
  renderOverlay,
  loading = <CenteredText text="Retrieving Prompts" />,
  error = <CenteredText text="Fail to get prompts" />,
  style,
  ref,
}: LivenessDetectionViewWithRandomPromptsProps) {
  const resolved = resolveLivenessDetectionOptions(options);
  const [state, setState] = useState<TaskState>({ status: 'loading' });
  const viewRef = useRef<ScannerViewHandle>(null);
  const requestId = useRef(0);
  // Fetch again only when the prompt list's contents change, not its array identity.
  const requiredKey = requiredPrompts.join(',');

  const loadPrompts = useCallback(() => {
    const id = ++requestId.current;
    EkycIDServices.getLivenessPrompts({
      promptCount,
      requiredPrompts: requiredKey ? (requiredKey.split(',') as LivenessPromptType[]) : [],
    })
      .then((task) => {
        if (id === requestId.current) setState({ status: 'ready', task });
      })
      .catch((e: unknown) => {
        if (id === requestId.current) setState({ status: 'error', error: e });
      });
  }, [promptCount, requiredKey]);

  const refreshPrompts = useCallback(() => {
    setState({ status: 'loading' });
    loadPrompts();
  }, [loadPrompts]);

  useEffect(() => {
    loadPrompts();
  }, [loadPrompts]);

  useImperativeHandle(ref, () => ({
    refreshPrompts,
    start: async () => viewRef.current?.start(),
    pause: async () => viewRef.current?.pause(),
  }));

  if (!resolved.recordVideo) {
    throw new Error('LivenessDetectionOptions recordVideo parameter must be set to true.');
  }

  if (state.status === 'loading') return <View style={[styles.fill, style]}>{loading}</View>;
  if (state.status === 'error' || !state.task.prompts?.length) return <View style={[styles.fill, style]}>{error}</View>;

  const task = state.task;
  const livenessOptions = { ...resolved, prompts: task.prompts! };

  return (
    <LivenessDetectionView
      // A new task remounts the camera with the new prompts.
      key={task.id}
      ref={viewRef}
      style={style}
      options={livenessOptions}
      onLivenessTestCompleted={(result) => {
        result.livenessTask = task;
        return onLivenessTestCompleted(result);
      }}
      renderOverlay={
        renderOverlay ??
        ((s) => (
          <LivenessOverlayMinimal
            options={livenessOptions}
            frameStatus={s.frameStatus}
            progress={s.progress}
            promptTimer={s.countDown}
            isFocusing={s.isFocusing}
            activePrompt={s.activePrompt}
          />
        ))
      }
    />
  );
}

function CenteredText({ text }: { text: string }) {
  return (
    <View style={[styles.fill, styles.center]}>
      <Text>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
