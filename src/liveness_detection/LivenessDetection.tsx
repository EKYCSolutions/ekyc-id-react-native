import { requireNativeView } from 'expo';
import { type ComponentType, useEffect, useInsertionEffect, useRef, useState } from 'react';
import type { NativeSyntheticEvent, StyleProp, ViewStyle } from 'react-native';

import {
  LivenessDetectionController,
  type LivenessDetectionNativeEvents,
  type LivenessDetectionNativeMethods,
} from './LivenessDetectionController';
import { bindScannerView, newScannerViewId, whenScannerViewMounted } from '../native/scannerViews';

type NativeProps = {
  viewId: string;
  style?: StyleProp<ViewStyle>;
} & {
  [K in keyof LivenessDetectionNativeEvents]: (event: NativeSyntheticEvent<LivenessDetectionNativeEvents[K]>) => void;
};

const NativeLivenessDetection: ComponentType<NativeProps> = requireNativeView('EkycIdLivenessDetection');

export type LivenessDetectionProps = {
  /** Called once the native camera view is mounted, like the Flutter widget's `onCreated`. */
  onCreated: (controller: LivenessDetectionController) => void;
  style?: StyleProp<ViewStyle>;
};

/** The bare camera view. Mirrors `LivenessDetection` in liveness_detection_mobile.dart. */
export function LivenessDetection({ onCreated, style }: LivenessDetectionProps) {
  const [viewId] = useState(newScannerViewId);
  const [controller] = useState(
    () => new LivenessDetectionController({ current: bindScannerView<LivenessDetectionNativeMethods>('EkycIdLivenessDetection', viewId, ['start', 'nextImage', 'reset', 'dispose']) })
  );
  const onCreatedRef = useRef(onCreated);
  useInsertionEffect(() => {
    onCreatedRef.current = onCreated;
  });

  // Like Flutter's onPlatformViewCreated: hand out the controller once the native view is mounted.
  useEffect(() => {
    let active = true;
    void whenScannerViewMounted('EkycIdLivenessDetection', viewId).then(() => {
      if (active) onCreatedRef.current(controller);
    });
    return () => {
      active = false;
    };
  }, [viewId, controller]);

  return (
    <NativeLivenessDetection
      viewId={viewId}
      style={[{ flex: 1 }, style]}
      onInitialized={(e) => controller.handleEvent('onInitialized', e.nativeEvent)}
      onFocusChanged={(e) => controller.handleEvent('onFocusChanged', e.nativeEvent)}
      onProgressChanged={(e) => controller.handleEvent('onProgressChanged', e.nativeEvent)}
      onCountDownChanged={(e) => controller.handleEvent('onCountDownChanged', e.nativeEvent)}
      onFrameStatusChanged={(e) => controller.handleEvent('onFrameStatusChanged', e.nativeEvent)}
      onActivePromptChanged={(e) => controller.handleEvent('onActivePromptChanged', e.nativeEvent)}
      onLivenessTestCompleted={(e) => controller.handleEvent('onLivenessTestCompleted', e.nativeEvent)}
    />
  );
}
