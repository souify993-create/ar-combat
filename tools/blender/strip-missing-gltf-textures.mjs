import fs from 'node:fs';
import path from 'node:path';

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) throw new Error('Usage: node strip-missing-gltf-textures.mjs input.glb output.glb');

const bytes = fs.readFileSync(input);
if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error('Input is not a GLB file.');
const totalLength = bytes.readUInt32LE(8);
if (totalLength !== bytes.length) throw new Error('Invalid GLB length.');

let offset = 12;
let json = null;
const otherChunks = [];
while (offset < bytes.length) {
  const length = bytes.readUInt32LE(offset);
  const type = bytes.readUInt32LE(offset + 4);
  const data = bytes.subarray(offset + 8, offset + 8 + length);
  if (type === 0x4E4F534A) json = JSON.parse(data.toString('utf8').trim());
  else otherChunks.push({ type, data: Buffer.from(data) });
  offset += 8 + length;
}
if (!json) throw new Error('GLB JSON chunk is missing.');

const images = json.images || [];
const missing = images.filter(image => {
  if (!image.uri || image.uri.startsWith('data:')) return false;
  const resolved = path.resolve(path.dirname(input), decodeURIComponent(image.uri));
  return !fs.existsSync(resolved);
});
if (missing.length) {
  console.log('Missing external images:', missing.map(image => image.uri).join(', '));
  // Preserve mesh geometry and material color factors, but remove texture
  // bindings whose source files were not supplied with the GLB.
  const stripTextureBindings = value => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const item of value) stripTextureBindings(item);
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (/Texture$/.test(key) && child && typeof child === 'object' && Number.isInteger(child.index)) {
        delete value[key];
      } else {
        stripTextureBindings(child);
      }
    }
  };
  stripTextureBindings(json.materials || []);
  json.images = [];
  json.textures = [];
  for (const key of ['KHR_texture_basisu', 'EXT_texture_webp']) {
    if (json.extensionsUsed) json.extensionsUsed = json.extensionsUsed.filter(name => name !== key);
    if (json.extensionsRequired) json.extensionsRequired = json.extensionsRequired.filter(name => name !== key);
  }
  console.log('Removed unavailable texture bindings; geometry, rig, and material base colors are retained.');
} else {
  console.log('All referenced external images are present; no texture stripping needed.');
}

const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4;
const paddedJson = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)]);
const chunks = [{ type: 0x4E4F534A, data: paddedJson }, ...otherChunks];
const chunkBuffers = chunks.map(({ type, data }) => {
  const header = Buffer.alloc(8);
  header.writeUInt32LE(data.length, 0);
  header.writeUInt32LE(type, 4);
  return Buffer.concat([header, data]);
});
const length = 12 + chunkBuffers.reduce((sum, chunk) => sum + chunk.length, 0);
const header = Buffer.alloc(12);
header.write('glTF', 0, 'ascii');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(length, 8);
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, Buffer.concat([header, ...chunkBuffers]));
console.log('Wrote', output, '(', length, 'bytes )');
