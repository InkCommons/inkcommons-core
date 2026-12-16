/** Inspect dimensions before decoding to bound memory use for compressed bitmaps. */
function dimensions(bytes: Uint8Array, png: boolean): [number, number] {
  const u16 = (at: number): number => (bytes[at]! << 8) | bytes[at + 1]!;
  if (png) {
    if (bytes.length < 24 || bytes[8] !== 0 || bytes[9] !== 0 || bytes[10] !== 0 || bytes[11] !== 13 || String.fromCharCode(...bytes.subarray(12, 16)) !== 'IHDR') throw new Error('Invalid PNG');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return [view.getUint32(16), view.getUint32(20)];
  }
  let at = 2;
  while (at + 3 < bytes.length) {
    if (bytes[at++] !== 0xff) throw new Error('Invalid JPEG');
    while (bytes[at] === 0xff) at++;
    const marker = bytes[at++];
    if (marker === undefined || marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (at + 2 > bytes.length) break;
    const length = u16(at);
    if (length < 2 || at + length > bytes.length) throw new Error('Invalid JPEG segment');
    if (((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) && length >= 8) return [u16(at + 5), u16(at + 3)];
    at += length;
  }
  throw new Error('JPEG dimensions not found');
}
function validDimensions(width: number, height: number): boolean {
  return width > 0 && height > 0 && width <= 8192 && height <= 8192 && width * height <= 16_000_000;
}

/** Read a user-selected bitmap without external requests. The result is self-contained. */
export async function readBitmap(file: File): Promise<{ href: string; width: number; height: number }> {
  if (file.size < 8 || file.size > 1_000_000) throw new Error('Unsupported image size');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length !== file.size) throw new Error('Incomplete image');
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => bytes[i] === v);
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!png && !jpeg) throw new Error('Unsupported image format');
  const [encodedWidth, encodedHeight] = dimensions(bytes, png);
  if (!validDimensions(encodedWidth, encodedHeight)) throw new Error('Unsupported image dimensions');
  let encoded = '';
  for (let i = 0; i < bytes.length; i += 0x8000) encoded += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const href = `data:image/${png ? 'png' : 'jpeg'};base64,${btoa(encoded)}`;
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Invalid image'));
    image.src = href;
  });
  const { naturalWidth: width, naturalHeight: height } = image;
  image.onload = null; image.onerror = null;
  if (!validDimensions(width, height)) throw new Error('Unsupported image dimensions');
  return { href, width, height };
}
