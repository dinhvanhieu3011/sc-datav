# Hanoi Map (Demo0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay bản đồ 3D Tứ Xuyên trong Demo0 bằng Thành phố Hà Nội (30 quận/huyện), giữ nguyên toàn bộ kỹ thuật render (texture PBR, extrude shader quét sáng, flyline).

**Architecture:** Hai phần tách biệt. (A) Pipeline offline trong `scripts/` sinh ra 5 assets HN từ GADM + ESRI tiles + AWS terrain tiles. (B) Đổi import trong 4 file Demo0 từ `sc.*` sang `hn.*` — logic render không đổi vì schema `CityProperties` tương thích.

**Tech Stack:** Node 25 (global fetch), sharp (ghép/decode/encode PNG), @turf/union (gộp viền), d3-geo (centroid), Three.js + R3F (đã có).

---

## File Structure

```
scripts/
├── lib/
│   ├── geo.mjs          # bbox, lng/lat ↔ tile xyz, slug tên có dấu cách
│   └── tiles.mjs        # tải 1 tile có retry, ghép lưới tile bằng sharp
├── gen-geojson.mjs      # GADM VNM_2 → src/assets/hn.json + hn_outline.json
├── gen-satellite.mjs    # ESRI tiles → src/assets/hn_map.png
└── gen-terrain.mjs      # terrain-RGB → hn_displacement_map.png + hn_normal_map.png

src/assets/   (output, không commit script tmp)
├── hn.json
├── hn_outline.json
├── hn_map.png
├── hn_displacement_map.png
└── hn_normal_map.png

src/pages/Demo0/map/   (sửa import)
├── index.tsx, baseMap.tsx, outline.tsx, flyLine.tsx
```

Pipeline chạy bằng `node scripts/<file>.mjs`. Nguồn GADM tải về `scripts/.cache/gadm_vnm2.json` (gitignore) để khỏi tải lại 2.3MB mỗi lần.

---

## Task 1: Thư viện geo helper

**Files:**
- Create: `scripts/lib/geo.mjs`
- Test: `scripts/lib/geo.test.mjs`

- [ ] **Step 1: Viết test thất bại**

```js
// scripts/lib/geo.test.mjs
import assert from "node:assert";
import { lngLatToTile, tileToLngLat, bboxOf, spaceName } from "./geo.mjs";

// Hà Nội ~ (105.83, 21.03) tại zoom 11
const t = lngLatToTile(105.83, 21.03, 11);
assert.equal(t.x, 1626, `x expected 1626 got ${t.x}`);
assert.equal(t.y, 901, `y expected 901 got ${t.y}`);

// round-trip: góc trên-trái (NW) của tile phải ra lng/lat hợp lý
const ll = tileToLngLat(t.x, t.y, 11);
assert.ok(Math.abs(ll.lng - 105.82) < 0.2, `lng ${ll.lng}`);
assert.ok(Math.abs(ll.lat - 21.13) < 0.2, `lat ${ll.lat}`);

// bbox từ ring polygon
const ring = [[105.0, 21.0], [106.0, 21.0], [106.0, 21.5], [105.0, 21.5]];
const b = bboxOf([[ring]]);
assert.deepEqual([b.minLng, b.minLat, b.maxLng, b.maxLat], [105, 21, 106, 21.5]);

// tách tên dính chữ hoa (gồm cả tên có dấu)
assert.equal(spaceName("BaĐình"), "Ba Đình");
assert.equal(spaceName("HoànKiếm"), "Hoàn Kiếm");
assert.equal(spaceName("BắcTừLiêm"), "Bắc Từ Liêm");
assert.equal(spaceName("HaiBàTrưng"), "Hai Bà Trưng");
assert.equal(spaceName("ĐốngĐa"), "Đống Đa");

console.log("geo.test OK");
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `node scripts/lib/geo.test.mjs`
Expected: FAIL — `Cannot find module './geo.mjs'`

- [ ] **Step 3: Viết implementation tối thiểu**

```js
// scripts/lib/geo.mjs

// Web Mercator: lng/lat -> tile x/y (Slippy map)
export function lngLatToTile(lng, lat, z) {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

// Góc trên-trái (NW) của tile -> lng/lat
export function tileToLngLat(x, y, z) {
  const n = 2 ** z;
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lng, lat };
}

// bbox từ MultiPolygon coordinates: number[][][][]  (poly -> ring -> [lng,lat])
export function bboxOf(multiPolygon) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  for (const poly of multiPolygon) {
    for (const ring of poly) {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lat < minLat) minLat = lat;
        if (lng > maxLng) maxLng = lng;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }
  return { minLng, minLat, maxLng, maxLat };
}

// "BaĐình" -> "Ba Đình": chèn space khi gặp chữ HOA thật đứng ngay sau chữ THƯỜNG.
// Không dùng dải Unicode À-Ỹ vì nó lẫn cả chữ thường có dấu (ế, à...) -> tách sai.
// Cách đúng: so sánh toUpperCase()/toLowerCase() để nhận biết hoa/thường thực sự.
export function spaceName(s) {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const prev = s[i - 1];
    const isUpper = c !== c.toLowerCase() && c === c.toUpperCase();
    const prevLower = prev && prev !== prev.toUpperCase() && prev === prev.toLowerCase();
    if (i > 0 && isUpper && prevLower) out += " ";
    out += c;
  }
  return out;
}
```

> Vì sao không dùng regex range: dải `À-Ỹ` (U+00C0–U+1EF9) chứa CẢ chữ thường có dấu (ví dụ `ế` U+1EBF), nên `/([a-zà-ỹ])([A-ZÀ-Ỹ])/` cắt nhầm giữa "Ki" và "ếm". Dùng `toUpperCase()/toLowerCase()` mới phân biệt hoa/thường chính xác cho tiếng Việt.

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `node scripts/lib/geo.test.mjs`
Expected: `geo.test OK`

- [ ] **Step 5: Commit**

```bash
git add scripts/lib/geo.mjs scripts/lib/geo.test.mjs
git commit -m "feat(scripts): geo helpers cho tile/bbox/tên"
```

---

## Task 2: Thư viện tải & ghép tile

**Files:**
- Create: `scripts/lib/tiles.mjs`
- Test: `scripts/lib/tiles.test.mjs`
- Modify: `.gitignore` (thêm `scripts/.cache/`)

- [ ] **Step 1: Viết test thất bại** (test thật, có network — tải 1 tile ESRI nhỏ)

```js
// scripts/lib/tiles.test.mjs
import assert from "node:assert";
import sharp from "sharp";
import { fetchTile, stitchTiles } from "./tiles.mjs";

const ESRI = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

// 1 tile Hà Nội zoom 11
const buf = await fetchTile(ESRI(11, 1612, 906));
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
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `node scripts/lib/tiles.test.mjs`
Expected: FAIL — `Cannot find module './tiles.mjs'`

- [ ] **Step 3: Viết implementation**

```js
// scripts/lib/tiles.mjs
import sharp from "sharp";

const UA = { "User-Agent": "Mozilla/5.0 (sc-datav asset pipeline)" };

// Tải 1 tile, retry 3 lần. Trả về Buffer PNG/JPEG.
export async function fetchTile(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    } catch (err) {
      if (attempt === retries) throw new Error(`fetchTile fail ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
}

// grid: Buffer[rows][cols], mỗi tile tileSize px. Ghép thành 1 ảnh lớn.
export async function stitchTiles(grid, tileSize = 256) {
  const rows = grid.length;
  const cols = grid[0].length;
  const width = cols * tileSize;
  const height = rows * tileSize;

  const composites = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // chuẩn hoá mọi tile về PNG để composite an toàn
      const png = await sharp(grid[r][c]).png().toBuffer();
      composites.push({ input: png, left: c * tileSize, top: r * tileSize });
    }
  }

  return sharp({
    create: { width, height, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .composite(composites)
    .png()
    .toBuffer();
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `node scripts/lib/tiles.test.mjs`
Expected: `tiles.test OK`
(Nếu network fail: chạy lại; retry trong code xử lý lỗi tạm thời.)

- [ ] **Step 5: Thêm gitignore và commit**

```bash
echo "scripts/.cache/" >> .gitignore
git add scripts/lib/tiles.mjs scripts/lib/tiles.test.mjs .gitignore
git commit -m "feat(scripts): tải tile có retry + ghép tile bằng sharp"
```

---

## Task 3: Sinh GeoJSON Hà Nội

**Files:**
- Create: `scripts/gen-geojson.mjs`
- Output: `src/assets/hn.json`, `src/assets/hn_outline.json`
- Cache: `scripts/.cache/gadm_vnm2.json`

- [ ] **Step 1: Viết script**

```js
// scripts/gen-geojson.mjs
import fs from "node:fs";
import path from "node:path";
import { geoCentroid } from "d3-geo";
import { union } from "@turf/union";
import { featureCollection } from "@turf/helpers";
import { spaceName } from "./lib/geo.mjs";

const CACHE = "scripts/.cache/gadm_vnm2.json";
const GADM_URL =
  "https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_VNM_2.json";
const OUT_DIR = "src/assets";

async function loadGadm() {
  if (fs.existsSync(CACHE)) return JSON.parse(fs.readFileSync(CACHE, "utf8"));
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  console.log("Tải GADM VNM_2...");
  const res = await fetch(GADM_URL);
  if (!res.ok) throw new Error(`GADM HTTP ${res.status}`);
  const json = await res.json();
  fs.writeFileSync(CACHE, JSON.stringify(json));
  return json;
}

const gadm = await loadGadm();
const hn = gadm.features.filter((f) => f.properties.NAME_1 === "HàNội");
if (hn.length !== 30) throw new Error(`Mong đợi 30 quận HN, có ${hn.length}`);

// Build hn.json theo schema CityProperties của project
const features = hn.map((f, i) => {
  const name = spaceName(f.properties.NAME_2);
  const centroid = geoCentroid(f); // [lng, lat]
  return {
    type: "Feature",
    properties: {
      adcode: 100001 + i,
      name,
      center: centroid,
      centroid,
      childrenNum: 0,
      level: "district",
      parent: { adcode: 100000 },
      subFeatureIndex: i,
      acroutes: [100000],
    },
    geometry: f.geometry, // MultiPolygon
  };
});

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(
  path.join(OUT_DIR, "hn.json"),
  JSON.stringify({ type: "FeatureCollection", features })
);
console.log(`hn.json: ${features.length} features`);

// Build hn_outline.json: gộp 30 polygon thành 1 viền
let merged = hn[0];
for (let i = 1; i < hn.length; i++) {
  merged = union(featureCollection([merged, hn[i]]));
}
// Chuẩn hoá về MultiPolygon (union có thể trả Polygon)
const coords =
  merged.geometry.type === "Polygon"
    ? [merged.geometry.coordinates]
    : merged.geometry.coordinates;

const outline = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        adcode: 100000,
        name: "Hà Nội",
        center: geoCentroid(merged),
        centroid: geoCentroid(merged),
        childrenNum: 30,
        level: "city",
        parent: { adcode: 100000 },
        acroutes: [100000],
      },
      geometry: { type: "MultiPolygon", coordinates: coords },
    },
  ],
};
fs.writeFileSync(
  path.join(OUT_DIR, "hn_outline.json"),
  JSON.stringify(outline)
);
console.log(`hn_outline.json: ${coords.length} polygon(s)`);
```

- [ ] **Step 2: Chạy script**

Run: `node scripts/gen-geojson.mjs`
Expected:
```
Tải GADM VNM_2...
hn.json: 30 features
hn_outline.json: 1 polygon(s)
```

- [ ] **Step 3: Verify output đúng schema**

Run:
```bash
node -e "const d=require('./src/assets/hn.json'); const f=d.features[0]; console.log('features',d.features.length); console.log('keys',Object.keys(f.properties).sort().join(',')); console.log('name0',f.properties.name); console.log('centroid0',f.properties.centroid); console.log('geom',f.geometry.type);"
```
Expected: `features 30`; keys gồm `acroutes,adcode,center,centroid,childrenNum,level,name,parent,subFeatureIndex`; name0 là tên có dấu cách (vd `Ba Đình`); centroid0 ~ `[105.8x, 21.0x]`; geom `MultiPolygon`.

- [ ] **Step 4: Commit**

```bash
git add src/assets/hn.json src/assets/hn_outline.json scripts/gen-geojson.mjs
git commit -m "feat(assets): sinh hn.json + hn_outline.json từ GADM"
```

---

## Task 4: Sinh ảnh vệ tinh (hn_map.png)

**Files:**
- Create: `scripts/gen-satellite.mjs`
- Output: `src/assets/hn_map.png`

- [ ] **Step 1: Viết script**

```js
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
```

> Ghi chú: project tự tính UV theo bbox của geometry (xem `shape.tsx`), nên không cần crop ảnh theo viền — chỉ cần ảnh phủ bbox tile. `fit:"fill"` ép về vuông khớp cách map dùng UV [0,1].

- [ ] **Step 2: Chạy script**

Run: `node scripts/gen-satellite.mjs`
Expected: in `zoom 12: <cols>x<rows> = N tiles` (N ≤ 500), progress đếm tile, kết thúc `Đã ghi src/assets/hn_map.png`.

- [ ] **Step 3: Verify ảnh**

Run: `node -e "require('sharp')('src/assets/hn_map.png').metadata().then(m=>console.log(m.width,m.height,m.format))"`
Expected: `2048 2048 png`

- [ ] **Step 4: Commit**

```bash
git add scripts/gen-satellite.mjs src/assets/hn_map.png
git commit -m "feat(assets): sinh hn_map.png từ ESRI tiles"
```

---

## Task 5: Sinh displacement + normal map từ DEM

**Files:**
- Create: `scripts/gen-terrain.mjs`
- Output: `src/assets/hn_displacement_map.png`, `src/assets/hn_normal_map.png`

- [ ] **Step 1: Viết script**

```js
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
const span = Math.max(1, hMax - hMin);
console.log(`DEM height ${hMin.toFixed(0)}..${hMax.toFixed(0)}m`);

// Displacement: grayscale 8-bit
const disp = Buffer.alloc(N);
for (let i = 0; i < N; i++) disp[i] = Math.round(((height[i] - hMin) / span) * 255);
await sharp(disp, { raw: { width: SIZE, height: SIZE, channels: 1 } }).png().toFile(DISP);
console.log(`Đã ghi ${DISP}`);

// Normal map từ height field (Sobel). Z scale điều chỉnh độ "gồ".
const ZS = 2.0;
const at = (x, y) => height[Math.min(SIZE - 1, Math.max(0, y)) * SIZE + Math.min(SIZE - 1, Math.max(0, x))];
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
```

- [ ] **Step 2: Chạy script**

Run: `node scripts/gen-terrain.mjs`
Expected: in `DEM height <min>..<max>m`, rồi 2 dòng `Đã ghi ...`.

- [ ] **Step 3: Verify**

Run:
```bash
node -e "const s=require('sharp'); Promise.all([s('src/assets/hn_displacement_map.png').metadata(),s('src/assets/hn_normal_map.png').metadata()]).then(([a,b])=>console.log('disp',a.width,a.channels,'normal',b.width,b.channels))"
```
Expected: `disp 1024 1` (hoặc channels do sharp tối ưu) `normal 1024 3`.

- [ ] **Step 4: Commit**

```bash
git add scripts/gen-terrain.mjs src/assets/hn_displacement_map.png src/assets/hn_normal_map.png
git commit -m "feat(assets): sinh displacement+normal map từ DEM terrarium"
```

---

## Task 6: Đổi import Demo0 sang Hà Nội

**Files:**
- Modify: `src/pages/Demo0/map/index.tsx`
- Modify: `src/pages/Demo0/map/baseMap.tsx`
- Modify: `src/pages/Demo0/map/outline.tsx`
- Modify: `src/pages/Demo0/map/flyLine.tsx`

- [ ] **Step 1: index.tsx — đổi nguồn dữ liệu**

Trong `src/pages/Demo0/map/index.tsx`:
- Đổi `import scMapData from "@/assets/sc.json";` → `import scMapData from "@/assets/hn.json";`

(Biến `data`, projection center=`features[0].properties.centroid` giữ nguyên — tự lấy centroid HN.)

- [ ] **Step 2: baseMap.tsx — đổi data + 3 texture**

Trong `src/pages/Demo0/map/baseMap.tsx`:
- `import scMapData from "@/assets/sc.json";` → `import scMapData from "@/assets/hn.json";`
- `import textureMap from "@/assets/sc_map.png";` → `import textureMap from "@/assets/hn_map.png";`
- `import scNormalMap from "@/assets/sc_normal_map.png";` → `import scNormalMap from "@/assets/hn_normal_map.png";`
- `import scDisplacementMap from "@/assets/sc_displacement_map.png";` → `import scDisplacementMap from "@/assets/hn_displacement_map.png";`

- [ ] **Step 3: outline.tsx — đổi viền**

Trong `src/pages/Demo0/map/outline.tsx`:
- `import scOutlineData from "@/assets/sc_outline.json";` → `import scOutlineData from "@/assets/hn_outline.json";`

- [ ] **Step 4: flyLine.tsx — đổi viền**

Trong `src/pages/Demo0/map/flyLine.tsx`:
- `import scOutlineData from "@/assets/sc_outline.json";` → `import scOutlineData from "@/assets/hn_outline.json";`

- [ ] **Step 5: Kiểm tra typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | head -20`
Expected: không lỗi liên quan Demo0 (hn.json phải khớp `CityProperties`; nếu lỗi type về geometry, ép kiểu `as CityGeoJSON` đã có sẵn trong file).

- [ ] **Step 6: Commit**

```bash
git add src/pages/Demo0/map/index.tsx src/pages/Demo0/map/baseMap.tsx src/pages/Demo0/map/outline.tsx src/pages/Demo0/map/flyLine.tsx
git commit -m "feat(demo0): trỏ bản đồ sang Hà Nội (hn.*)"
```

---

## Task 7: Verify chạy thật trong trình duyệt

**Files:** none (kiểm thử thủ công)

- [ ] **Step 1: Khởi động dev server**

Run: `pnpm dev` (nền). Mở `http://localhost:5173/sc-datav/#/demo0`.

- [ ] **Step 2: Checklist quan sát**

- [ ] Bản đồ hiện hình **Hà Nội** (nhận ra sông Hồng / Hồ Tây), KHÔNG phải Tứ Xuyên.
- [ ] 30 quận/huyện có **nhãn tên tiếng Việt** (Ba Đình, Hoàn Kiếm...).
- [ ] Texture vệ tinh phủ mặt bản đồ, không đen/trắng vỡ.
- [ ] Thành đùn khối + hiệu ứng **quét sáng** chạy.
- [ ] **Flyline** (hạt sáng) chạy dọc viền HN.
- [ ] Console trình duyệt không có lỗi đỏ.

- [ ] **Step 3: Nếu bản đồ lệch tâm / lộn ngược**

Kiểm tra centroid: `node -e "const d=require('./src/assets/hn.json');console.log(d.features[0].properties.centroid)"` phải ~`[105.8x, 21.0x]`. Nếu bản đồ lộn dọc, xác nhận `-y` vẫn còn trong baseMap/outline/flyLine (không được sửa). Camera `minDistance/maxDistance` trong `demo.tsx` có thể cần nới nếu HN có tỉ lệ khác — chỉ chỉnh nếu thật sự cần.

- [ ] **Step 4: Commit (nếu có chỉnh nhỏ ở Step 3)**

```bash
git add -A && git commit -m "fix(demo0): tinh chỉnh hiển thị bản đồ Hà Nội"
```

---

## Self-Review Notes

- **Spec coverage:** GeoJSON (T3), satellite (T4), DEM normal+disp (T5), code render (T6), verify (T7), helper/test (T1,T2). Tất cả mục spec §3–§6 có task.
- **Type consistency:** schema output `hn.json` (T3) khớp `CityProperties` (acroutes, adcode, center, centroid, childrenNum, level, name, parent, subFeatureIndex) đã đối chiếu với `src/types/map.d.ts`. `stitchTiles`/`fetchTile` dùng nhất quán T2→T4→T5.
- **Rủi ro còn lại:** tile service có thể đổi; T4/T5 có fallback + retry + chặn MAX_TILES. DEM nếu fail toàn bộ → T5 throw sớm, chưa kịp đụng code render.
