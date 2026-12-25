import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url';
import type { Drink } from './drinks';

const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const;
type Detector = { detect(image: ImageBitmap): Promise<{ rawValue: string }[]> };
/** Android Chrome reads barcodes itself. Other browsers download a small reader. */
async function detector(): Promise<Detector> {
  const native = (globalThis as { BarcodeDetector?: any }).BarcodeDetector;
  if (native && (await native.getSupportedFormats()).includes('ean_13'))
    return new native({ formats });
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
  // From this app, not the public CDN it would use otherwise.
  prepareZXingModule({ overrides: { locateFile: () => wasm } });
  return new BarcodeDetector({ formats: [...formats] });
}
export async function readBarcode(image: ImageBitmap) {
  try {
    return (await (await detector()).detect(image))[0]?.rawValue;
  } catch (error) {
    console.warn('Barcode reader failed', error);
  }
}
/** Small enough to send quickly, sharp enough to read a label. */
export async function shrink(image: ImageBitmap, longest: number) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, longest / Math.max(image.width, image.height));
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.82, 0.65, 0.45, 0.25]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length < 480_000) return url;
  }
  return shrink(image, longest * 0.7);
}
export type Found = { matches: string[]; seen: Partial<Drink> };
export async function identify(mode: 'pack' | 'label', image: string): Promise<Found> {
  const response = await fetch('/api/photo', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode, image }),
  }).catch(() => {
    throw new Error('Photos need a connection. Search works offline.');
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message ?? 'Couldn’t check the photo. Try again.');
  return body;
}
