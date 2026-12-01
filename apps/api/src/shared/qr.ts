import { randomBytes } from "node:crypto";
import { deflateSync } from "node:zlib";
import { encode } from "uqr";

export const QR_TOKEN_PREFIX = "kcf:ev:";

export function generateQrToken(): string {
  return `${QR_TOKEN_PREFIX}${randomBytes(16).toString("base64url")}`;
}

export function generateShortCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `KCF-26-${suffix}`;
}

// CRC-32 table for PNG chunk checksums
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, Buffer.from(data)]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([length, typeBuf, Buffer.from(data), crcBuf]);
}

/**
 * Pure-JS, Cloudflare Workers-compatible PNG encoder for QR codes.
 * Produces a crisp 8-bit grayscale PNG with a 4-module white quiet zone.
 */
export function renderQrPngBuffer(
  value: string,
  scale = 8,
  margin = 4,
): Buffer {
  const qr = encode(value, { ecc: "M", border: margin });
  const modules = qr.size;
  const width = modules * scale;
  const height = modules * scale;

  // Each scanline: 1 filter byte (0 = None) + width grayscale bytes
  const raw = Buffer.alloc((width + 1) * height);
  for (let my = 0; my < modules; my++) {
    const row = qr.data[my];
    for (let sy = 0; sy < scale; sy++) {
      const y = my * scale + sy;
      const offset = y * (width + 1);
      raw[offset] = 0; // filter type 0
      for (let mx = 0; mx < modules; mx++) {
        const shade = row[mx] ? 0x09 : 0xff; // deep obsidian ink on white
        const xStart = offset + 1 + mx * scale;
        raw.fill(shade, xStart, xStart + scale);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth: 8
  ihdr[9] = 0; // color type: 0 (grayscale)
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: adaptive
  ihdr[12] = 0; // interlace: none

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = deflateSync(raw);

  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}
