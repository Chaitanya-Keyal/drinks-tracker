// Saves a copy of every linked pack photo into static/packs, so the app keeps working if a
// shop takes one down. They're credited in the README and on the privacy and credits page.
// Photos already saved are kept. Run again after adding a drink: bun run photos
import { mkdir, rename } from 'node:fs/promises';
import { photos } from '../src/lib/photos';

const folder = new URL('../static/packs/', import.meta.url).pathname;
await mkdir(folder, { recursive: true });
const wanted = new Map(Object.values(photos).map((p) => [p.file, p.src]));
let failed = 0;

await Promise.all(
  [...wanted].map(async ([file, src]) => {
    const path = folder + file;
    if (await Bun.file(path).exists()) return;
    try {
      const response = await fetch(src, { signal: AbortSignal.timeout(30_000) });
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok || !type.startsWith('image/')) throw Error(`${response.status} ${type}`);
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength < 2_000) throw Error('too small to be a real photo');
      // Write then rename, so an interrupted run can't leave half a photo behind.
      await Bun.write(path + '.part', bytes);
      await rename(path + '.part', path);
      console.log(`saved ${file} (${Math.round(bytes.byteLength / 1024)} KB)`);
    } catch (error) {
      failed++;
      console.error(`FAILED ${src}: ${error instanceof Error ? error.message : error}`);
    }
  }),
);
console.log(`${wanted.size - failed} of ${wanted.size} photos saved in static/packs`);
if (failed) process.exit(1);
