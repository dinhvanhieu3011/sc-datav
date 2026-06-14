# Asset pipeline — bản đồ Hà Nội

Bộ script sinh dữ liệu & texture cho bản đồ 3D Hà Nội (Demo0), thay cho bản đồ Tứ Xuyên gốc.

## Thứ tự chạy (quan trọng)

`gen-geojson` phải chạy **trước** vì hai script còn lại đọc `src/assets/hn_outline.json` để tính bbox.

```bash
node scripts/gen-geojson.mjs    # 1. GADM → hn.json (30 quận) + hn_outline.json (viền TP)
node scripts/gen-satellite.mjs  # 2. ESRI tiles → hn_map.png (ảnh vệ tinh 2048²)
node scripts/gen-terrain.mjs    # 3. AWS terrarium DEM → hn_displacement_map.png + hn_normal_map.png
```

Đầu ra ghi vào `src/assets/`. Demo0 import các file `hn.*` này.

## Nguồn dữ liệu

| Script | Nguồn | Ghi chú |
|--------|-------|---------|
| gen-geojson | GADM 4.1 `gadm41_VNM_2.json` | Cache ở `scripts/.cache/` (gitignored, ~2.3MB). Lọc `NAME_1 === "HàNội"` → 30 quận/huyện. |
| gen-satellite | ESRI World Imagery XYZ tiles (fallback Google) | Zoom 12. |
| gen-terrain | AWS Terrain Tiles (terrarium RGB) | Zoom 11. |

> **Lưu ý reproducibility:** ESRI/AWS phục vụ ảnh "sống" theo thời gian, nên chạy lại có thể ra pixel khác (ảnh vệ tinh/địa hình cập nhật). Cấu trúc & schema thì ổn định. `hn.json`/`hn_outline.json` từ GADM cache là deterministic.

## Tham số chỉnh (đầu mỗi script)

- `Z` — mức zoom tile (nét hơn = nhiều tile hơn).
- `MAX_TILES` — chặn cứng số tile (mặc định 500) phòng zoom quá cao.
- `TARGET` / `SIZE` — kích thước ảnh đầu ra.

## Helper dùng chung (`lib/`)

- `geo.mjs` — toán tile Web Mercator, bbox, tách tên tiếng Việt. Test: `node scripts/lib/geo.test.mjs`.
- `tiles.mjs` — tải tile (retry) + ghép lưới bằng sharp. Test: `node scripts/lib/tiles.test.mjs` (cần mạng).

## Verify render

Khởi động `pnpm dev`, rồi:

```bash
node scripts/verify-demo0.cjs [outPath]   # chụp ảnh Demo0 bằng Chrome headless, báo lỗi console
```
