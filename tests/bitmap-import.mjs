import { strict as assert } from 'node:assert';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const bundled = await build({ entryPoints:['src/editor/draw/image-import.ts'], bundle:true, format:'esm', write:false, platform:'browser' });
const { readBitmap } = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
let decodeCount = 0;
globalThis.Image = class {
  naturalWidth = 400; naturalHeight = 250;
  set src(value) { assert.match(value, /^data:image\/(png|jpeg);base64,/); decodeCount++; queueMicrotask(() => this.onload()); }
};
const file = bytes => ({ size:bytes.length, arrayBuffer: async () => Uint8Array.from(bytes).buffer });
const realPng = await readFile('tests/fixtures/synthetic-bitmap.png');
const png = await readBitmap(file(realPng));
assert.equal(png.width, 400); assert.match(png.href, /^data:image\/png;base64,/);
const realJpeg = await readFile('tests/fixtures/synthetic-bitmap.jpg');
const jpeg = await readBitmap(file(realJpeg)); assert.match(jpeg.href, /^data:image\/jpeg;base64,/);
const before = decodeCount;
await assert.rejects(readBitmap(file(Buffer.from('<svg></svg>'))));
await assert.rejects(readBitmap({ size: 24, arrayBuffer: async () => new Uint8Array(4).buffer }));
await assert.rejects(readBitmap(file(Buffer.alloc(1_000_001))));
const huge = Buffer.from(realPng); huge.writeUInt32BE(9000, 16);
await assert.rejects(readBitmap(file(huge)));
await assert.rejects(readBitmap(file(Uint8Array.from([0xff,0xd8,0xff,0xc0,0x00,0x20,0,0]))));
assert.equal(decodeCount, before, 'invalid files must be rejected before image decode');
console.log('Bitmap signatures, dimensions, self-contained data and limits: PASS');
