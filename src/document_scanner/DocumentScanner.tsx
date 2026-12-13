import { requireNativeView } from 'expo';
import { type ComponentType, useEffect, useInsertionEffect, useRef, useState } from 'react';
import type { NativeSyntheticEvent, StyleProp, ViewStyle } from 'react-native';

import {
  DocumentScannerController,
  type DocumentScannerNativeEvents,
  type DocumentScannerNativeMethods,
} from './DocumentScannerController';
import { bindScannerView, newScannerViewId, whenScannerViewMounted } from '../native/scannerViews';

type NativeProps = {
  viewId: string;
  style?: StyleProp<ViewStyle>;
} & {
  [K in keyof DocumentScannerNativeEvents]: (event: NativeSyntheticEvent<DocumentScannerNativeEvents[K]>) => void;
};

const NativeDocumentScanner: ComponentType<NativeProps> = requireNativeView('EkycIdDocumentScanner');

export type DocumentScannerProps = {
  /** Called once the native camera view is mounted, like the Flutter widget's `onCreated`. */
  onCreated: (controller: DocumentScannerController) => void;
  style?: StyleProp<ViewStyle>;
};

/** The bare camera view. Mirrors `DocumentScanner` in document_scanner.dart. */
export function DocumentScanner({ onCreated, style }: DocumentScannerProps) {
  const [viewId] = useState(newScannerViewId);
  const [controller] = useState(
    () => new DocumentScannerController({ current: bindScannerView<DocumentScannerNativeMethods>('EkycIdDocumentScanner', viewId, ['start', 'nextImage', 'reset', 'dispose']) })
  );
  const onCreatedRef = useRef(onCreated);
  useInsertionEffect(() => {
    onCreatedRef.current = onCreated;
  });

  // Like Flutter's onPlatformViewCreated: hand out the controller once the native view is mounted.
  useEffect(() => {
    let active = true;
    void whenScannerViewMounted('EkycIdDocumentScanner', viewId).then(() => {
      if (active) onCreatedRef.current(controller);
    });
    return () => {
      active = false;
    };
  }, [viewId, controller]);

  return (
    <NativeDocumentScanner
      viewId={viewId}
      style={[{ flex: 1 }, style]}
      onInitialized={(e) => controller.handleEvent('onInitialized', e.nativeEvent)}
      onFrameStatusChanged={(e) => controller.handleEvent('onFrameStatusChanged', e.nativeEvent)}
      onCurrentSideChanged={(e) => controller.handleEvent('onCurrentSideChanged', e.nativeEvent)}
      onCaptureCountDownChanged={(e) => controller.handleEvent('onCaptureCountDownChanged', e.nativeEvent)}
      onDocumentScanned={(e) => controller.handleEvent('onDocumentScanned', e.nativeEvent)}
    />
  );
}
