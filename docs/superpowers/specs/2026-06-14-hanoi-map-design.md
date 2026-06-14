# Đổi bản đồ 3D từ Tứ Xuyên sang Hà Nội — Design

**Ngày:** 2026-06-14
**Phạm vi giai đoạn 1:** Demo0 (bản đồ 3D cơ bản). Demo1/Demo2 nhân rộng sau khi Demo0 chạy thật.

## 1. Mục tiêu

Thay bản đồ tỉnh Tứ Xuyên (21 thành phố) bằng **Thành phố Hà Nội với 30 quận/huyện**, giữ nguyên toàn bộ kỹ thuật render 3D hiện có:
- Mặt bản đồ có texture PBR (ảnh vệ tinh + normal map + displacement map)
- Thành đùn khối (extrude) + shader quét sáng cạnh
- Đường bay (flyline), nhãn tên quận/huyện, camera GSAP, Leva controls

Người dùng mở `http://localhost:5173/sc-datav/#/demo0` thấy bản đồ Hà Nội 3D thay vì Tứ Xuyên.

## 2. Nguồn dữ liệu (đã verify 2026-06-14)

| Loại | Nguồn | Trạng thái |
|------|-------|-----------|
| Ranh giới quận/huyện | GADM 4.1 `gadm41_VNM_2.json`, lọc `NAME_1 == "HàNội"` | ✅ 30 features, MultiPolygon |
| Ảnh vệ tinh màu | ESRI World Imagery tile service (XYZ) | Tải tự động theo bbox |
| Địa hình (DEM) | AWS Terrain Tiles (terrain-RGB, Mapzen) `s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` | Tải tự động, public |

GADM `NAME_2` dính chữ hoa (`BaĐình`) → tách bằng regex chèn space trước chữ hoa giữa từ (`Ba Đình`).

## 3. Kiến trúc — 2 phần tách biệt

### Phần A: Pipeline sinh assets (offline, chạy 1 lần)

Đặt trong `scripts/`, chạy bằng `node`/`tsx`. Mỗi script là một unit độc lập, đầu vào/ra rõ ràng:

```
scripts/
├── gen-geojson.mjs      # GADM → hn.json (30 quận, schema CityProperties) + hn_outline.json (viền HN gộp)
├── gen-satellite.mjs    # ESRI tiles theo bbox HN → public ảnh ghép → hn_map.png
├── gen-terrain.mjs      # Terrain-RGB tiles → hn_displacement_map.png + hn_normal_map.png
└── lib/
    ├── bbox.mjs         # tính bbox từ geojson, đổi lng/lat ↔ tile x/y
    └── stitch.mjs       # ghép tile canvas (dùng sharp hoặc @napi-rs/canvas)
```

**gen-geojson.mjs** — quan trọng nhất, output phải khớp `CityProperties`:
- Mỗi feature: `{ name (tên có dấu cách), adcode (sinh tuần tự 100001+), center, centroid (tính bằng d3-geo geoCentroid hoặc bbox center), level: "district", childrenNum: 0, parent, subFeatureIndex, acroutes }`
- `hn_outline.json`: gộp 30 polygon thành 1 viền ngoài (dùng `@turf/union` hoặc lấy bao lồi đơn giản) — 1 feature `MultiPolygon`, properties `{ name: "Hà Nội", level: "city" }`.

**gen-satellite.mjs**:
- Tính bbox HN từ hn.json, chọn zoom (z≈11–12) sao cho tổng tile ≤ ~400.
- Tải tile ESRI `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`.
- Ghép thành 1 ảnh, crop về đúng bbox, resize về cạnh ~1024–2048px → `src/assets/hn_map.png`.

**gen-terrain.mjs**:
- Cùng bbox/zoom, tải terrain-RGB tiles, decode height = `-10000 + (R*256*256 + G*256 + B) * 0.1`.
- Chuẩn hoá height → grayscale → `hn_displacement_map.png`.
- Sinh normal map từ height field (Sobel) → `hn_normal_map.png`.

### Phần B: Sửa code render (Demo0)

Thay đổi tối thiểu — chỉ đổi import, giữ logic:

| File | Đổi |
|------|-----|
| `src/pages/Demo0/map/index.tsx` | `sc.json` → `hn.json` |
| `src/pages/Demo0/map/baseMap.tsx` | `sc_map/normal/displacement.png` → `hn_*`; `sc.json` → `hn.json` |
| `src/pages/Demo0/map/outline.tsx` | `sc_outline.json` → `hn_outline.json` |
| `src/pages/Demo0/map/flyLine.tsx` | chỉ đổi `sc_outline.json` → `hn_outline.json` (không hardcode toạ độ — đường bay chạy dọc viền qua projection) |

`CityProperties` type giữ nguyên (đã tương thích). Tên field `centroid`/`center`/`name` không đổi nên `baseMap`/`outline`/`flyLine` chạy nguyên — chỉ đổi nguồn import.

## 4. Luồng dữ liệu render (không đổi so với bản gốc)

```
hn.json ──geoMercator(center=HN centroid)──> [x,y] (lật -y)
   ├─> baseMap: Shape → ShapeGeometry + UV theo bbox → meshStandardMaterial(hn textures)
   ├─> outline: hn_outline → ExtrudeGeometry(depth) → shader riseLine (quét sáng)
   └─> flyLine: các quận → đường bay
```

## 5. Xử lý lỗi & rủi ro

- **Tile service rate-limit / đổi endpoint**: script retry 3 lần/tile, delay nhỏ; nếu ESRI fail → fallback Google `mt1.google.com/vt/lyrs=s`. Log rõ tile nào fail.
- **bbox quá lớn → quá nhiều tile**: chặn cứng ≤ 500 tile, cảnh báo và hạ zoom tự động.
- **DEM fail**: nếu terrain tiles không tải được, vẫn cho phép Demo0 chạy với material không có displacement (degrade gracefully), báo rõ.
- **centroid sai → bản đồ lệch tâm**: verify bằng cách so sánh centroid HN tính được với toạ độ tham chiếu (~105.83, 21.03).

## 6. Kiểm thử (verification)

1. Chạy 3 script → kiểm tra `hn.json` có 30 features đúng schema, 3 file PNG tồn tại & kích thước hợp lý.
2. `pnpm dev`, mở `#/demo0`:
   - Bản đồ hiện hình Hà Nội (không phải Tứ Xuyên), 30 quận có nhãn tiếng Việt.
   - Texture vệ tinh phủ đúng (không lệch), thành đùn + quét sáng chạy.
   - Không lỗi console, không texture đen/trắng vỡ.
3. Đối chiếu hình dạng với bản đồ Hà Nội thật (Hồ Tây, sông Hồng nhận ra được).

## 7. Không làm (YAGNI / out of scope giai đoạn 1)

- Demo1, Demo2 (làm sau khi Demo0 OK).
- Demo3 (model tua-bin gió, không có bản đồ — không liên quan).
- `cityData.ts`, `heatmapData.json`, chart panel theo tên TP (thuộc Demo1/2).
- Dữ liệu thật về dân số/GDP quận HN (dùng placeholder khi tới Demo1).
