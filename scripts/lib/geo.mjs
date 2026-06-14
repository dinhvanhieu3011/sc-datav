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
