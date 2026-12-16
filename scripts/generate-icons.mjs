// Generates the extension icons (PNG) with no external dependencies.
// Usage: npm run icons
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const SIZES = [16, 32, 48, 128];
const OUT_DIR = "extension/icons";
const SS = 4; // supersampling per axis, for smooth edges

// ---------- Drawing (coordinates from 0 to 1) ----------

const TOP = [0x5b, 0x9b, 0xff];
const BOTTOM = [0x2a, 0x56, 0xc6];

const HULL = [
  [0.18, 0.68],
  [0.82, 0.68],
  [0.7, 0.8],
  [0.3, 0.8],
];
const MAIN_SAIL = [
  [0.52, 0.2],
  [0.52, 0.62],
  [0.78, 0.62],
];
const JIB = [
  [0.46, 0.3],
  [0.46, 0.62],
  [0.26, 0.62],
];

function inRoundedSquare(x, y, r = 0.22) {
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
  return dx * dx + dy * dy <= r * r;
}

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// Color (r, g, b, a) at a point, with a between 0 and 1
function shade(x, y) {
  if (!inRoundedSquare(x, y)) return [0, 0, 0, 0];

  let [r, g, b] = TOP.map((c, i) => c + (BOTTOM[i] - c) * y);

  if (inPolygon(x, y, JIB)) {
    r = r + (255 - r) * 0.85;
    g = g + (255 - g) * 0.85;
    b = b + (255 - b) * 0.85;
  }
  if (inPolygon(x, y, MAIN_SAIL) || inPolygon(x, y, HULL)) {
    r = g = b = 255;
  }
  return [r, g, b, 1];
}

function render(size) {
  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          const [cr, cg, cb, ca] = shade(x, y);
          r += cr * ca;
          g += cg * ca;
          b += cb * ca;
          a += ca;
        }
      }
      const n = SS * SS;
      const i = (py * size + px) * 4;
      pixels[i] = a ? Math.round(r / a) : 0;
      pixels[i + 1] = a ? Math.round(g / a) : 0;
      pixels[i + 2] = a ? Math.round(b / a) : 0;
      pixels[i + 3] = Math.round((a / n) * 255);
    }
  }
  return pixels;
}

// ---------- Minimal PNG encoder ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 8 bits per channel
  header[9] = 6; // RGBA

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // no filter
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- Output ----------

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const file = `${OUT_DIR}/icon-${size}.png`;
  writeFileSync(file, encodePng(size, render(size)));
  console.log(`  ${file}`);
}