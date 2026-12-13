import type { StyleProp, ViewStyle } from 'react-native';

import type { DocumentScannerController } from './DocumentScannerController';
import { PlatformNotSupported } from '../core/PlatformNotSupported';

export type DocumentScannerProps = {
  onCreated: (controller: DocumentScannerController) => void;
  style?: StyleProp<ViewStyle>;
};

/** Web is not supported yet; renders a notice like the Flutter plugin on unsupported platforms. */
export function DocumentScanner({ style }: DocumentScannerProps) {
  return <PlatformNotSupported style={style} />;
}
