import type { PermissionResponse } from 'expo';

import EkycIdReactNativeModule from '../native/EkycIdReactNativeModule';

/** Camera permission status, in Expo's PermissionResponse shape. */
export function getCameraPermissionsAsync(): Promise<PermissionResponse> {
  return EkycIdReactNativeModule.getCameraPermissionsAsync();
}

/** Asks for camera permission. Call before mounting a scanner. */
export function requestCameraPermissionsAsync(): Promise<PermissionResponse> {
  return EkycIdReactNativeModule.requestCameraPermissionsAsync();
}
