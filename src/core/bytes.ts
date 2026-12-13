import { EkycImage, type EkycImageSource } from './image';

/** Reads any image source into bytes (for the on-device detectors). */
export async function toBytes(source: EkycImageSource): Promise<Uint8Array> {
  if (source instanceof EkycImage) {
    return source.bytes;
  }
  if (source instanceof Uint8Array) {
    return source;
  }
  const uri = typeof source === 'string' ? source : source.uri;
  const response = await fetch(uri);
  return new Uint8Array(await response.arrayBuffer());
}

/** A React Native FormData file part. */
export type UploadPart = { uri: string; name: string; type: string };

/**
 * Turns any image source into a multipart file part, like Dio's MultipartFile in the Flutter
 * services. Raw bytes are written to a temporary EkycImage, pushed to `temporaries` so the caller
 * keeps it alive (its cache file is deleted on release) until the upload finishes.
 */
export function toUploadPart(
  source: EkycImageSource,
  name: string,
  temporaries: EkycImage[],
  type = 'image/jpeg'
): UploadPart {
  if (source instanceof EkycImage) {
    return { uri: source.uri, name, type };
  }
  if (source instanceof Uint8Array) {
    const temporary = EkycImage.fromBytes(source);
    temporaries.push(temporary);
    return { uri: temporary.uri, name, type };
  }
  return { uri: typeof source === 'string' ? source : source.uri, name, type };
}
