# Dashboard Nhà máy cấp nước — Design

**Ngày:** 2026-06-14
**Phạm vi:** Tái thiết kế Demo0 thành dashboard điều hành nhà máy cấp nước Hà Nội. Giữ bản đồ 3D + hover + viền quận đã có.

## 1. Mục tiêu

Biến Demo0 (đang là "giám sát kinh tế") thành **Trung tâm điều hành cấp nước**: theo dõi sản lượng, thất thoát (NRW), chất lượng & áp lực nước, phản ánh khách hàng, và bảo trì/xúc xả đường ống. Dữ liệu mock + mô phỏng realtime. Bản đồ Hà Nội 3D hiển thị mạng lưới (nhà máy, bể chứa, điểm bơm, điểm sự cố).

## 2. Bố cục (cổ điển: KPI trên + 2 cột)

```
┌─────────────── TRUNG TÂM ĐIỀU HÀNH CẤP NƯỚC + đồng hồ ──────────────┐
│ [Sản lượng hôm nay] [NRW %] [Phản ánh chờ] [Sự cố đang xử lý]  KPI  │
├──────────┬──────────────────────────────────────┬──────────────────┤
│ Sản lượng│                                       │ Chất lượng &     │
│ & thất   │         BẢN ĐỒ 3D HÀ NỘI              │ áp lực (gauge)   │
│ thoát    │      + marker nhà máy/bể/sự cố        │                  │
├──────────┤                                       ├──────────────────┤
│ Phản ánh │                                       │ Bảo trì &        │
│ khách    │                                       │ xúc xả (timeline)│
│ hàng     │                                       │                  │
└──────────┴──────────────────────────────────────┴──────────────────┘
```

Grid 4 cột × 4 hàng (giữ `GridWrapper` hiện tại). Cột 1 = 2 thẻ trái, cột 4 = 2 thẻ phải, cột 2-3 = bản đồ (đã render sẵn ở layer dưới). Dải KPI nằm ở hàng 1 trải ngang dưới tiêu đề.

## 3. Nội dung từng khối

| Khối | Vị trí | Biểu đồ | Dữ liệu |
|------|--------|---------|---------|
| **KPI strip** | dưới tiêu đề | 4 số lớn + nhãn + mũi tên xu hướng | sản lượng hôm nay (m³), NRW %, số phản ánh chờ, số sự cố |
| **Sản lượng & thất thoát** | trái-trên | line/area kép: sản xuất vs tiêu thụ theo **30 ngày** | series m³/ngày + đường NRW% |
| **Phản ánh khách hàng** | trái-dưới | danh sách cuộn (seamVirtualScroll có sẵn) + mini bar theo loại | list: thời gian, quận, loại, trạng thái |
| **Chất lượng & áp lực** | phải-trên | 3-4 gauge: pH, độ đục (NTU), clo dư (mg/L), áp lực (bar) | giá trị hiện tại + ngưỡng an toàn |
| **Bảo trì & xúc xả** | phải-dưới | timeline/list các công việc + tiến độ | nhật ký: thời gian, hạng mục, khu vực, % hoàn thành |

## 4. Bản đồ — marker mạng lưới

Component mới `map/sites.tsx`: render marker tại toạ độ (lng/lat → projection như các layer khác, đặt trên mặt z cao). Toạ độ do ta tự đặt hợp lý theo địa lý HN (hardcode trong `waterMock.ts`):
- 🏭 **Nhà máy nước** (1-2 điểm, vd Nhà máy nước sông Đà phía tây ~[105.5, 21.0], nhà máy Yên Phụ gần trung tâm)
- 🛢 **Bể chứa/trạm bơm** (vài điểm rải các quận nội thành + ngoại thành)
- ⚠️ **Điểm sự cố/xúc xả** (marker nhấp nháy, đổi trạng thái theo realtime)

Marker dùng `<Billboard>` + `<Text>`/sprite (đã có drei). Hover marker hiện tooltip tên + chỉ số. Sự cố đang xử lý: chấm đỏ pulse (scale animate qua useFrame hoặc GSAP yoyo).

## 5. Dữ liệu & mô phỏng realtime

**`data/waterMock.ts`** — sinh dữ liệu mẫu deterministic-ish:
- KPI khởi tạo
- series sản lượng/tiêu thụ (24 mốc giờ), NRW theo ngày
- mảng điểm đo chất lượng (pH/đục/clo/áp lực) + ngưỡng
- mảng phản ánh (20-30 mục: id, ts, quận ∈ tên trong hn.json, loại ∈ [mất nước, nước đục, rò rỉ, áp lực yếu], trạng thái ∈ [mới, đang xử lý, xong])
- mảng bảo trì/xúc xả (id, ts, hạng mục, khu vực, tiến độ %)
- mảng site (toạ độ lng/lat trong HN, loại, tên)

**`stores/waterStore.ts`** — Zustand store + `setInterval` (vài giây/lần):
- nhích KPI (sản lượng tăng dần, NRW dao động nhẹ)
- thỉnh thoảng thêm 1 phản ánh mới vào đầu list, hoặc chuyển trạng thái 1 phản ánh
- cập nhật giá trị gauge chất lượng quanh ngưỡng
- nhích tiến độ bảo trì; bật/tắt trạng thái pulse của 1 site sự cố
- Interval clear khi unmount. Tránh `Math.random` ở module top-level gây mismatch — chỉ random trong store actions/effects.

## 6. Kiến trúc & file

```
src/pages/Demo0/
├── data/waterMock.ts        # mock data + factory
├── stores/waterStore.ts     # zustand realtime sim (giữ useMapStyleStore cũ)
├── map/sites.tsx            # marker điểm trên bản đồ (mới)
├── map/index.tsx           # + thêm <Sites/> vào group bản đồ
├── panel/index.tsx         # layout mới: tiêu đề + KPI strip + 4 thẻ
├── panel/kpiStrip.tsx      # mới: dải 4 KPI
├── panel/production.tsx    # thay chart1: sản lượng & thất thoát
├── panel/complaints.tsx    # thay chart2: phản ánh (list cuộn)
├── panel/quality.tsx       # thay chart3: gauge chất lượng & áp lực
└── panel/maintenance.tsx   # thay chart4: bảo trì & xúc xả
```

Chart cũ (chart1-4.tsx) được thay bằng các file đặt tên theo nghĩa. Component `Chart`, `seamVirtualScroll`, `autoFit`, `button` dùng lại nguyên. ECharts import theo tree-shake (`use=[...]`) như pattern hiện tại.

## 7. Ngôn ngữ & nhãn

Toàn bộ nhãn tiếng Việt (tiêu đề khối, đơn vị, loại phản ánh, trạng thái). Tên quận lấy từ `hn.json` để phản ánh/marker khớp bản đồ.

## 8. Xử lý lỗi & edge

- Store interval phải clear khi unmount (tránh leak + setState sau unmount).
- List phản ánh giới hạn độ dài (vd ≤ 50) để không phình vô hạn khi sim chạy lâu.
- Gauge giá trị clamp trong min/max để không vỡ.
- Marker dùng chung `projection` từ map/index để khớp toạ độ bản đồ.

## 9. Kiểm thử (verification)

1. `pnpm exec tsc -b --noEmit` sạch; `pnpm build` sạch.
2. Mở `#/demo0`:
   - Tiêu đề + 4 KPI số lớn hiển thị, số liệu **thay đổi theo thời gian** (quan sát vài giây).
   - 4 thẻ: line sản lượng, list phản ánh cuộn, gauge chất lượng, timeline bảo trì — đều có dữ liệu.
   - Bản đồ HN có marker nhà máy/bể/sự cố; marker sự cố nhấp nháy.
   - Hover quận vẫn nổi lên (không vỡ tính năng cũ).
   - Không lỗi console.
3. Chụp ảnh headless verify (script `verify-demo0.cjs` đã có), so sánh 2 ảnh cách nhau vài giây để xác nhận realtime cập nhật.

## 10. Không làm (YAGNI / out of scope)

- Demo1/2/3 (giữ nguyên).
- Backend/API thật.
- Đăng nhập, phân quyền, lưu trữ.
- Dữ liệu địa lý mạng lưới ống thật (chỉ marker điểm tượng trưng, không vẽ tuyến ống chi tiết).
- Dữ liệu thật về sản lượng/chất lượng (dùng mock hợp lý).
