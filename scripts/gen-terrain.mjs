// scripts/gen-terrain.mjs
import fs from "node:fs";
import sharp from "sharp";
import { bboxOf, lngLatToTile } from "./lib/geo.mjs";
import { fetchTile, stitchTiles } from "./lib/tiles.mjs";

const Z = 11;          // DEM không cần nét bằng ảnh màu
const MAX_TILES = 500;
const SIZE = 1024;     // cạnh height field
const DISP = "src/assets/hn_displacement_map.png";
const NORMAL = "src/assets/hn_normal_map.png";

// AWS Terrarium terrain-RGB (public)
const TERR = (z, x, y) =>
  `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

const outline = JSON.parse(fs.readFileSync("src/assets/hn_outline.json", "utf8"));
const bbox = bboxOf(outline.features[0].geometry.coordinates);
const min = lngLatToTile(bbox.minLng, bbox.maxLat, Z);
const max = lngLatToTile(bbox.maxLng, bbox.minLat, Z);
const cols = max.x - min.x + 1;
const rows = max.y - min.y + 1;
if (cols * rows > MAX_TILES) throw new Error(`Quá nhiều DEM tile ${cols * rows}`);

const grid = [];
for (let r = 0; r < rows; r++) {
  const row = [];
  for (let c = 0; c < cols; c++) row.push(await fetchTile(TERR(Z, min.x + c, min.y + r)));
  grid.push(row);
}
const stitched = await stitchTiles(grid, 256);

// Decode terrarium height = (R*256 + G + B/256) - 32768  (mét)
const raw = await sharp(stitched).resize(SIZE, SIZE, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
const { data, info } = raw;
const ch = info.channels;
const N = SIZE * SIZE;
const height = new Float32Array(N);
let hMin = Infinity, hMax = -Infinity;
for (let i = 0; i < N; i++) {
  const r = data[i * ch], g = data[i * ch + 1], b = data[i * ch + 2];
  const h = r * 256 + g + b / 256 - 32768;
  height[i] = h;
  if (h < hMin) hMin = h;
  if (h > hMax) hMax = h;
}
// Một vài pixel nodata (ocean-fill ~-32768/-3466m) làm méo dải cao độ.
// Dùng phân vị 2%/98% thay cho min/max thô để giữ dynamic range cho địa hình thật.
const sorted = Float32Array.from(height).sort();
const pLo = sorted[Math.floor(N * 0.02)];
const pHi = sorted[Math.floor(N * 0.98)];
const span = Math.max(1, pHi - pLo);
console.log(`DEM height raw ${hMin.toFixed(0)}..${hMax.toFixed(0)}m, clip ${pLo.toFixed(0)}..${pHi.toFixed(0)}m`);

// Displacement: grayscale 8-bit
const disp = Buffer.alloc(N);
for (let i = 0; i < N; i++) {
  const v = ((height[i] - pLo) / span) * 255;
  disp[i] = Math.max(0, Math.min(255, Math.round(v)));
}
await sharp(disp, { raw: { width: SIZE, height: SIZE, channels: 1 } }).png().toFile(DISP);
console.log(`Đã ghi ${DISP}`);

// Normal map từ height field (Sobel). Z scale điều chỉnh độ "gồ".
const ZS = 2.0;
const clamp = (h) => Math.min(pHi, Math.max(pLo, h));
const at = (x, y) => clamp(height[Math.min(SIZE - 1, Math.max(0, y)) * SIZE + Math.min(SIZE - 1, Math.max(0, x))]);
const nrm = Buffer.alloc(N * 3);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const dzdx = (at(x + 1, y) - at(x - 1, y)) / span * ZS;
    const dzdy = (at(x, y + 1) - at(x, y - 1)) / span * ZS;
    // normal = normalize(-dzdx, -dzdy, 1)
    const len = Math.hypot(dzdx, dzdy, 1);
    const nx = -dzdx / len, ny = -dzdy / len, nz = 1 / len;
    const o = (y * SIZE + x) * 3;
    nrm[o] = Math.round((nx * 0.5 + 0.5) * 255);
    nrm[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    nrm[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
  }
}
await sharp(nrm, { raw: { width: SIZE, height: SIZE, channels: 3 } }).png().toFile(NORMAL);
console.log(`Đã ghi ${NORMAL}`);
