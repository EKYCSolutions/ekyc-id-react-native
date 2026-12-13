import type { StyleProp, ViewStyle } from 'react-native';

import type { LivenessDetectionController } from './LivenessDetectionController';
import { PlatformNotSupported } from '../core/PlatformNotSupported';

export type LivenessDetectionProps = {
  onCreated: (controller: LivenessDetectionController) => void;
  style?: StyleProp<ViewStyle>;
};

/** Web is not supported yet; renders a notice like the Flutter plugin on unsupported platforms. */
export function LivenessDetection({ style }: LivenessDetectionProps) {
  return <PlatformNotSupported style={style} />;
}
