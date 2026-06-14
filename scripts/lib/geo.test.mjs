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
