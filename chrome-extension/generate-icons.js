#!/usr/bin/env node
// Run once: node generate-icons.js
// Generates minimal valid green PNG icons for the Chrome extension.

const fs   = require('fs');
const zlib = require('zlib');
const path = require('path');

// CRC32 lookup table
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c;
  }
  return t;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (const b of buf) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf  = Buffer.alloc(4); lenBuf.writeUInt32BE(data.length);
  const crcIn   = Buffer.concat([typeBuf, data]);
  const crcBuf  = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(crcIn));
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function makePNG(size, r, g, b) {
  const sig  = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = (() => {
    const d = Buffer.alloc(13);
    d.writeUInt32BE(size, 0); d.writeUInt32BE(size, 4);
    d[8] = 8; d[9] = 2; // 8-bit RGB
    return chunk('IHDR', d);
  })();
  const row  = Buffer.alloc(1 + size * 3);
  for (let i = 0; i < size; i++) { row[1 + i*3] = r; row[2 + i*3] = g; row[3 + i*3] = b; }
  const raw  = Buffer.concat(Array.from({ length: size }, () => row));
  const idat = chunk('IDAT', zlib.deflateSync(raw, { level: 9 }));
  const iend = chunk('IEND', Buffer.alloc(0));
  return Buffer.concat([sig, ihdr, idat, iend]);
}

const dir = path.join(__dirname, 'icons');
if (!fs.existsSync(dir)) fs.mkdirSync(dir);

for (const size of [16, 48, 128]) {
  // #22c55e = rgb(34, 197, 94)
  fs.writeFileSync(path.join(dir, `icon${size}.png`), makePNG(size, 34, 197, 94));
  console.log(`✓ icons/icon${size}.png`);
}
console.log('Icons generated!');
