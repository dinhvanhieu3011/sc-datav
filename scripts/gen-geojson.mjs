// scripts/gen-geojson.mjs
import fs from "node:fs";
import path from "node:path";
import { geoCentroid } from "d3-geo";
import { union } from "@turf/union";
import { featureCollection } from "@turf/helpers";
import { spaceName } from "./lib/geo.mjs";

// Diện tích ring theo công thức shoelace (đơn vị: độ vuông) — để lọc sliver vụn.
function ringArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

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
// GADM ghép tên không dấu cách ("AnGiang", "HàNội"...) — phải match đúng literal không space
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
if (!merged) throw new Error("union trả về null — không gộp được polygon các quận");
// Chuẩn hoá về MultiPolygon (union có thể trả Polygon)
const coords =
  merged.geometry.type === "Polygon"
    ? [merged.geometry.coordinates]
    : merged.geometry.coordinates;

// Lọc bỏ sliver: trong mỗi polygon, giữ ring có diện tích >= 1% ring lớn nhất.
const cleanedCoords = coords
  .map((poly) => {
    const areas = poly.map(ringArea);
    const maxA = Math.max(...areas);
    const kept = poly.filter((_, i) => areas[i] >= maxA * 0.01);
    return kept;
  })
  .filter((poly) => poly.length > 0);

const ringsBefore = coords.reduce((s, p) => s + p.length, 0);
const ringsAfter = cleanedCoords.reduce((s, p) => s + p.length, 0);
console.log(`outline rings: ${ringsBefore} -> ${ringsAfter} sau khi lọc sliver`);

// geoCentroid(merged) bị sai (toạ độ đối cực) vì @turf/union đảo chiều winding
// của ring so với d3-geo. Dùng centroid của FeatureCollection 30 quận gốc
// (đúng winding GADM) để tính tâm thành phố.
const cityCentroid = geoCentroid({ type: "FeatureCollection", features: hn });

const outline = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        adcode: 100000,
        name: "Hà Nội",
        center: cityCentroid,
        centroid: cityCentroid,
        childrenNum: 30,
        level: "city",
        parent: { adcode: 100000 },
        acroutes: [100000],
      },
      geometry: { type: "MultiPolygon", coordinates: cleanedCoords },
    },
  ],
};
fs.writeFileSync(
  path.join(OUT_DIR, "hn_outline.json"),
  JSON.stringify(outline)
);
console.log(`hn_outline.json: ${coords.length} polygon(s)`);
