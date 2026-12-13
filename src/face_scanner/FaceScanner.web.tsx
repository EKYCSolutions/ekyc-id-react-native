import type { StyleProp, ViewStyle } from 'react-native';

import type { FaceScannerController } from './FaceScannerController';
import { PlatformNotSupported } from '../core/PlatformNotSupported';

export type FaceScannerProps = {
  onCreated: (controller: FaceScannerController) => void;
  style?: StyleProp<ViewStyle>;
};

/** Web is not supported yet; renders a notice like the Flutter plugin on unsupported platforms. */
export function FaceScanner({ style }: FaceScannerProps) {
  return <PlatformNotSupported style={style} />;
}
