import { requireNativeView } from 'expo';
import { type ComponentType, useEffect, useInsertionEffect, useRef, useState } from 'react';
import type { NativeSyntheticEvent, StyleProp, ViewStyle } from 'react-native';

import { FaceScannerController, type FaceScannerNativeEvents, type FaceScannerNativeMethods } from './FaceScannerController';
import { bindScannerView, newScannerViewId, whenScannerViewMounted } from '../native/scannerViews';

type NativeProps = {
  viewId: string;
  style?: StyleProp<ViewStyle>;
} & {
  [K in keyof FaceScannerNativeEvents]: (event: NativeSyntheticEvent<FaceScannerNativeEvents[K]>) => void;
};

const NativeFaceScanner: ComponentType<NativeProps> = requireNativeView('EkycIdFaceScanner');

export type FaceScannerProps = {
  /** Called once the native camera view is mounted, like the Flutter widget's `onCreated`. */
  onCreated: (controller: FaceScannerController) => void;
  style?: StyleProp<ViewStyle>;
};

/** The bare camera view. Mirrors `FaceScanner` in face_scanner_mobile.dart. */
export function FaceScanner({ onCreated, style }: FaceScannerProps) {
  const [viewId] = useState(newScannerViewId);
  const [controller] = useState(
    () => new FaceScannerController({ current: bindScannerView<FaceScannerNativeMethods>('EkycIdFaceScanner', viewId, ['start', 'nextImage', 'dispose']) })
  );
  const onCreatedRef = useRef(onCreated);
  useInsertionEffect(() => {
    onCreatedRef.current = onCreated;
  });

  // Like Flutter's onPlatformViewCreated: hand out the controller once the native view is mounted.
  useEffect(() => {
    let active = true;
    void whenScannerViewMounted('EkycIdFaceScanner', viewId).then(() => {
      if (active) onCreatedRef.current(controller);
    });
    return () => {
      active = false;
    };
  }, [viewId, controller]);

  return (
    <NativeFaceScanner
      viewId={viewId}
      style={[{ flex: 1 }, style]}
      onInitialized={(e) => controller.handleEvent('onInitialized', e.nativeEvent)}
      onFrameStatusChanged={(e) => controller.handleEvent('onFrameStatusChanged', e.nativeEvent)}
      onCaptureCountDownChanged={(e) => controller.handleEvent('onCaptureCountDownChanged', e.nativeEvent)}
      onFaceScanned={(e) => controller.handleEvent('onFaceScanned', e.nativeEvent)}
    />
  );
}
