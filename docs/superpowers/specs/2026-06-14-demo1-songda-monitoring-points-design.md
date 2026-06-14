# Demo1 — Điểm đo trên hệ thống cấp nước Sông Đà

Ngày: 2026-06-14

## Mục tiêu

Trên bản đồ Demo1 (Hà Nội), thay các chấm marker hiện tại (nhà máy / bể chứa / sự cố theo
quận) bằng **chuỗi điểm đo dọc tuyến trục cấp nước Sông Đà**: NMN Sông Đà → trạm bơm tăng áp
→ các điểm quan trắc về nội thành, có **đường ống nối các điểm** và **tooltip số liệu** khi
hover.

Khối quận/huyện, nhãn tên quận, cột bar dân số, heatmap — **giữ nguyên**.

## Quyết định đã chốt

| Vấn đề | Quyết định |
|---|---|
| Thay cái gì | Chỉ thay các chấm marker (sites). Giữ khối quận. |
| Loại điểm | Trạm bơm + quan trắc dọc tuyến: `plant` → `pump` → `monitor` |
| Đường ống | Có — vẽ tuyến nối các điểm theo thứ tự |
| Dữ liệu điểm | Tooltip hover: áp lực (bar), lưu lượng (m³/h), clo dư (mg/L); số liệu mock cập nhật theo tick |
| Phạm vi code | Data + component **riêng cho Demo1**. Không đụng `waterStore`/`waterMock`/`sites.tsx` chung (Demo0 vẫn dùng) |

## Bối cảnh kỹ thuật

- Bản đồ HN render qua `geoMercator` trong [base.tsx](../../../src/pages/Demo1/map/base.tsx);
  projection được truyền xuống `Sites` và `Heatmap`. Đặt điểm bằng `lngLat` rồi `projection(lngLat)`
  là khớp với khối quận.
- Khung toạ độ HN: lng `105.29 → 106.02`, lat `20.56 → 21.39`. Tuyến Sông Đà nằm gọn trong khung.
- Group bản đồ xoay `rotation={[-PI/2,0,0]}`, nên trong group toạ độ điểm là `[x, -y, z]`
  (y đảo dấu — đã thấy ở `Sites` và `Heatmap` hiện tại).
- Panel Demo1 **không** dùng `waterStore`. Chỉ `base.tsx` gọi `useWaterStore.getState().start()`
  cho `Sites`. Sau thay đổi, Demo1 không còn phụ thuộc `waterStore`.
- `waterStore`/`waterMock`/`sites.tsx` vẫn được **Demo0** dùng (kpiStrip đếm `type==="incident"`,
  Demo0 map render `Sites`) → **không sửa các file này**.

## Kiến trúc

### 1. Dữ liệu — `src/pages/Demo1/map/songDa/data.ts`

Định nghĩa kiểu và mảng tĩnh các điểm đo dọc trục Sông Đà (Đại lộ Thăng Long, ~lat 21.0,
lng tăng dần từ Tây về Đông):

```ts
export type SongDaPointType = "plant" | "pump" | "monitor";

export interface SongDaPoint {
  id: number;
  name: string;
  type: SongDaPointType;
  lngLat: [number, number];
  // số liệu mock (giá trị nền, tick sẽ dao động quanh đây)
  pressure: number;   // bar
  flow: number;       // m³/h
  chlorine: number;   // mg/L
}
```

Tuyến đề xuất (theo thứ tự dòng chảy, ~7 điểm):

1. NMN Sông Đà — `plant` — `[105.40, 21.01]`
2. Trạm bơm Hoà Lạc — `pump` — `[105.52, 21.01]`
3. Quan trắc Thạch Thất — `monitor` — `[105.62, 21.00]`
4. Trạm bơm tăng áp Vành đai 3 — `pump` — `[105.78, 21.00]`
5. Quan trắc Nam Từ Liêm — `monitor` — `[105.77, 21.02]`
6. Quan trắc Cầu Giấy — `monitor` — `[105.80, 21.03]`
7. Quan trắc Đống Đa — `monitor` — `[105.83, 21.02]`

(Toạ độ tinh chỉnh khi xem thực tế; thứ tự mảng = thứ tự nối ống.)

### 2. Tick cục bộ — `src/pages/Demo1/map/songDa/useSongDa.ts`

Hook zustand nhỏ **riêng cho Demo1** (không phải `waterStore` chung):

- State: `points: SongDaPoint[]` khởi tạo từ `data.ts`.
- `tick()`: dao động nhẹ `pressure` / `flow` / `chlorine` quanh giá trị nền, clamp hợp lý.
- `start()`: `setInterval(tick, 2500)`, trả hàm dừng (giống pattern `waterStore.start`).

Lý do tách hook: tránh phụ thuộc `waterStore` chung và không ảnh hưởng Demo0.

### 3. Điểm đo — `src/pages/Demo1/map/songDa/points.tsx`

Thay vai trò của `Sites` cũ cho Demo1:

- Nhận `projection`, `zHeight`.
- Đọc `points` từ `useSongDa`.
- Mỗi điểm: marker `Billboard` (chấm tròn + ring trắng) màu theo `type`
  (`plant` xanh dương, `pump` vàng, `monitor` xanh lá), nhãn tên `Text`.
  Trạm bơm `pump` có pulse nhẹ.
- **Tooltip hover**: dùng `Html` (drei) — hiện áp lực / lưu lượng / clo. Style đồng bộ với
  [tooltip.tsx](../../../src/pages/Demo1/map/tooltip.tsx) (nền cam nhạt, blur). Hover vào marker
  thì mở, rời thì đóng (state cục bộ mỗi marker; `pointerOver/Out` + `stopPropagation`).

### 4. Đường ống — `src/pages/Demo1/map/songDa/pipeline.tsx`

- Nhận `projection`, `zHeight`, `points`.
- Tạo `Line` (three) qua các điểm theo thứ tự mảng: map mỗi `lngLat` → `projection` → `[x,-y,z]`.
- Màu xanh dương nhạt, hơi nổi trên mặt khối (z ≈ depth+1.5). Hiệu ứng dòng chảy để **sau**
  (YAGNI — bản đầu chỉ polyline tĩnh).

### 5. Lắp vào `base.tsx`

- Bỏ `import Sites from "@/shared/water/sites"` và `useWaterStore`.
- Bỏ `useEffect(() => useWaterStore.getState().start(), [])` → thay bằng `useSongDa.getState().start()`.
- Thay `<Sites projection={projection} zHeight={depth + 2} />` bằng:
  - `<SongDaPipeline projection={projection} zHeight={depth + 1.5} />`
  - `<SongDaPoints projection={projection} zHeight={depth + 2} />`

## Phạm vi không đụng tới

- `src/shared/water/*` (waterStore, waterMock, sites.tsx) — giữ nguyên cho Demo0.
- Khối quận, bar, label, heatmap, panel, tooltip city của Demo1 — giữ nguyên.
- Demo0, Demo2, Demo3 — không đổi.

## Kiểm thử / nghiệm thu

- `pnpm build` (tsc + vite) pass, không lỗi type.
- Mở Demo1: thấy ~7 điểm đo dọc trục Tây→Đông, có đường ống nối, không còn chấm
  nhà máy/bể chứa/sự cố theo quận cũ.
- Hover điểm → tooltip hiện áp lực/lưu lượng/clo; số liệu đổi nhẹ theo thời gian.
- Demo0 vẫn chạy bình thường (sites cũ + KPI sự cố không đổi).

## Rủi ro

- Toạ độ điểm có thể lệch khối quận → cần xem thực tế và tinh chỉnh `lngLat`.
- `Line` của three cần `@react-three/drei`'s `Line` hoặc `BufferGeometry` thủ công — kiểm tra
  version drei đã có `Line` (drei export `Line`).
