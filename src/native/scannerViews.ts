import { requireNativeModule } from 'expo';

// The scanner controllers call module functions keyed by a per-view id (see
// android/.../ScannerViewModules.kt for why these are not Expo view functions).

let lastViewId = 0;

/** A process-unique id for one mounted scanner view. */
export function newScannerViewId(): string {
  lastViewId += 1;
  return `ekycid-scanner-${lastViewId}`;
}

type ViewIdFunction = (viewId: string, ...args: any[]) => Promise<void>;

/** Binds the named module functions to one view, e.g. `start(options)` -> `module.start(viewId, options)`. */
export function bindScannerView<T>(moduleName: string, viewId: string, functions: readonly (keyof T & string)[]): T {
  const module = requireNativeModule<Record<string, ViewIdFunction>>(moduleName);
  const bound: Record<string, unknown> = {};
  for (const name of functions) {
    bound[name] = (...args: unknown[]) => module[name](viewId, ...args);
  }
  return bound as T;
}

/**
 * Resolves once the native view with this id is mounted (Flutter's onPlatformViewCreated).
 * Calling start() earlier fails, because native cannot find the view yet.
 */
export function whenScannerViewMounted(moduleName: string, viewId: string): Promise<void> {
  return requireNativeModule<Record<string, ViewIdFunction>>(moduleName).whenMounted(viewId);
}
