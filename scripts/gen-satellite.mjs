// scripts/gen-satellite.mjs
import fs from "node:fs";
import sharp from "sharp";
import { bboxOf, lngLatToTile } from "./lib/geo.mjs";
import { fetchTile, stitchTiles } from "./lib/tiles.mjs";

const Z = 12;            // zoom — đủ nét cho HN, kiểm soát số tile
const MAX_TILES = 500;
const OUT = "src/assets/hn_map.png";
const TARGET = 2048;     // cạnh dài ảnh cuối

const ESRI = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
const GOOGLE = (z, x, y) => `https://mt1.google.com/vt/lyrs=s&x=${x}&y=${y}&z=${z}`;

const outline = JSON.parse(fs.readFileSync("src/assets/hn_outline.json", "utf8"));
const bbox = bboxOf(outline.features[0].geometry.coordinates);

const min = lngLatToTile(bbox.minLng, bbox.maxLat, Z); // NW
const max = lngLatToTile(bbox.maxLng, bbox.minLat, Z); // SE
const cols = max.x - min.x + 1;
const rows = max.y - min.y + 1;
const count = cols * rows;
console.log(`zoom ${Z}: ${cols}x${rows} = ${count} tiles`);
if (count > MAX_TILES) throw new Error(`Quá nhiều tile (${count}>${MAX_TILES}), giảm Z`);

async function getTile(x, y) {
  try {
    return await fetchTile(ESRI(Z, x, y));
  } catch (e) {
    console.warn(`ESRI fail (${x},${y}) -> Google. ${e.message}`);
    return await fetchTile(GOOGLE(Z, x, y));
  }
}

const grid = [];
for (let r = 0; r < rows; r++) {
  const row = [];
  for (let c = 0; c < cols; c++) {
    row.push(await getTile(min.x + c, min.y + r));
    process.stdout.write(`\r tile ${r * cols + c + 1}/${count}`);
  }
  grid.push(row);
}
console.log();

const stitched = await stitchTiles(grid, 256);
await sharp(stitched)
  .resize(TARGET, TARGET, { fit: "fill" })
  .png()
  .toFile(OUT);
console.log(`Đã ghi ${OUT}`);
