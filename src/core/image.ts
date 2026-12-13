import EkycIdReactNativeModule, { type NativeEkycImage } from '../native/EkycIdReactNativeModule';

/**
 * A scanned image (JPEG). Replaces Flutter's `Uint8List` image fields.
 *
 * - `bytes` — the JPEG as a `Uint8Array`, read from native memory over JSI (no base64).
 * - `uri` — a `file://` URI in the app cache, written on first access; use it with `<Image>`
 *   or in multipart uploads.
 *
 * The native memory (and cache file) is freed when the object is garbage-collected or when
 * `release()` is called.
 */
export class EkycImage {
  private cachedBytes?: Uint8Array;

  constructor(private readonly native: NativeEkycImage) {}

  get bytes(): Uint8Array {
    this.cachedBytes ??= new Uint8Array(this.native.bytes);
    return this.cachedBytes;
  }

  get uri(): string {
    return this.native.uri;
  }

  /** Size of the JPEG in bytes. */
  get size(): number {
    return this.native.size;
  }

  release(): void {
    this.cachedBytes = undefined;
    this.native.release();
  }

  /** Wraps encoded image bytes (JPEG/PNG) so they can be uploaded or shown via `uri`. */
  static fromBytes(bytes: Uint8Array): EkycImage {
    return new EkycImage(EkycIdReactNativeModule.createImage(bytes));
  }
}

/** Claims an image that native code parked under `id` (see EkycImageStore on each platform). */
export function takeImage(id: string): EkycImage {
  return new EkycImage(EkycIdReactNativeModule.takeImage(id));
}

export function takeOptionalImage(id: string | null | undefined): EkycImage | undefined {
  return id ? takeImage(id) : undefined;
}

/** Anything the services and detectors accept as an image. */
export type EkycImageSource = EkycImage | Uint8Array | { uri: string } | string;
