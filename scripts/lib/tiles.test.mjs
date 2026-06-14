// scripts/lib/tiles.test.mjs
import assert from "node:assert";
import sharp from "sharp";
import { fetchTile, stitchTiles } from "./tiles.mjs";

const ESRI = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

// 1 tile Hà Nội zoom 11
const buf = await fetchTile(ESRI(11, 1626, 901));
const meta = await sharp(buf).metadata();
assert.equal(meta.width, 256, `tile width ${meta.width}`);
assert.equal(meta.height, 256, `tile height ${meta.height}`);

// ghép lưới 2x2 từ cùng 1 buffer -> 512x512
const grid = [
  [buf, buf],
  [buf, buf],
];
const out = await stitchTiles(grid, 256);
const m2 = await sharp(out).metadata();
assert.equal(m2.width, 512, `stitched width ${m2.width}`);
assert.equal(m2.height, 512, `stitched height ${m2.height}`);

console.log("tiles.test OK");
