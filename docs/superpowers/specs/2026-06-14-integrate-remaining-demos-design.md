# Tích hợp Hà Nội + chủ đề nước cho Demo1/Demo2/Demo3 — Design

**Ngày:** 2026-06-14
**Phạm vi:** Áp các thay đổi đã làm ở Demo0 (bản đồ Hà Nội, việt hoá, chủ đề cấp nước, marker mạng lưới) sang các demo còn lại. Mức "nhẹ": giữ layout & loại biểu đồ, chỉ đổi nguồn bản đồ, nhãn, dữ liệu.

## 1. Hiện trạng

| Demo | Chủ đề gốc | Bản đồ | Chart/Panel | Tiếng Trung |
|------|-----------|--------|-------------|-------------|
| Demo1 | Smart city (智慧城市) | Tứ Xuyên (`sc.*`) + `cityData.ts` (21 TP) + heatmap | 6 chart (chỉ số/thuế/xử phạt/doanh thu/năng lượng) | tiêu đề + nhiều nhãn |
| Demo2 | Điện lực (发电/用电) | Tứ Xuyên (`sc.json`,`sc_outline`,`sc_normal_map1.png`) | 6 chart (phát điện/dùng điện/sự cố) | tiêu đề + nhãn |
| Demo3 | Model tua-bin gió | KHÔNG có bản đồ | 1 control "拆解/还原" | 1 chuỗi |

## 2. Ba trục thay đổi

### Trục A — Đổi bản đồ sang Hà Nội (Demo1, Demo2)

- Trỏ import: `@/assets/sc.json` → `hn.json`, `sc_outline.json` → `hn_outline.json`, `sc_map.png` → `hn_map.png`, `sc_normal_map.png`/`sc_normal_map1.png` → `hn_normal_map.png`.
- Mỗi demo dựng map theo cách riêng (Demo1: `map/scene.tsx` + `base.tsx` + `city.tsx`; Demo2: `map/index.tsx` + nhiều layer shader). Xử lý projection/scale riêng từng demo để bản đồ HN vừa khung — tái dùng kỹ thuật auto-scale của Demo0 (`map/index.tsx`): tính scale từ độ rộng hình chiếu thực tế.
- Demo1 `cityData.ts`: thay 21 thành phố Tứ Xuyên bằng các quận/huyện Hà Nội (tên lấy khớp `hn.json`), số liệu mock đổi sang ngữ cảnh nước (dân số phục vụ, sản lượng, thất thoát) thay vì gdp/area.

### Trục B — Việt hoá + đổi dữ liệu sang chủ đề nước (Demo1, Demo2, Demo3)

- **Tiêu đề:** Demo1 "四川省智慧城市数据大脑" → "Hệ thống giám sát cấp nước Hà Nội"; Demo2 → "Trung tâm điều độ mạng lưới cấp nước".
- **Chart Demo1** (giữ loại biểu đồ): đổi tiêu đề panel + series + nhãn sang tiếng Việt, nội dung hướng nước:
  - chỉ số → "Phân tích sản lượng theo quận"
  - thuế → "Phân tích doanh thu nước"
  - xử phạt → "Sự cố & rò rỉ ghi nhận"
  - doanh thu → "Tổng doanh thu nước"
  - năng lượng → "Tiêu thụ điện vận hành"
  - (mapping cụ thể chốt khi đọc từng chart; nguyên tắc: giữ kiểu chart, đổi chữ + mảng số)
- **Chart Demo2** (điện → nước): "发电汇总"→"Tổng sản lượng nước", "用电量预测"→"Dự báo nhu cầu nước", "上半年发电情况"→"Sản lượng 6 tháng đầu năm", "电网设备数量"→"Thiết bị mạng lưới", "用电大市TOP5"→"TOP 5 quận tiêu thụ", "故障异常"→"Sự cố & cảnh báo". Series/bảng (今年/去年/最大值/故障事件...) → tiếng Việt; tên TP trong chart5 (成都市...) → quận HN.
- **Demo3:** "拆解/还原" → "Tháo rời / Khôi phục".
- Mọi chuỗi tiếng Trung hiển thị còn lại trong 3 demo → tiếng Việt. Comment trong code giữ nguyên (không hiển thị).

### Trục C — Marker mạng lưới nước (Demo1, Demo2)

- Tái dùng component `map/sites.tsx` + `stores/waterStore.ts` + `data/waterMock.ts` đã có ở Demo0.
- Mỗi demo: import `Sites`, truyền `projection` của demo đó, gắn vào group bản đồ (sau các layer hiện có). Marker dùng chung danh sách sites (nhà máy/bể/sự cố) — toạ độ lng/lat đã có trong waterMock.
- **Rủi ro:** Demo1/Demo2 dựng map khác Demo0 (scale, vị trí, layer shader). Marker phải dùng đúng `projection` + quy ước lật `-y` của từng demo để khớp. Nếu một demo không expose projection tương thích, cô lập xử lý ở demo đó; nếu quá phức tạp, marker cho demo đó có thể lùi lại (ghi rõ, không chặn các trục khác).

## 3. Tái sử dụng (không tạo trùng)

- Texture `hn_map.png` / `hn_normal_map.png` / `hn_displacement_map.png`, `hn.json`, `hn_outline.json` — đã sinh, dùng lại.
- `Sites`, `waterStore`, `waterMock` (Demo0) — import lại cho Demo1/Demo2 phần marker.
- Phần chart đặc thù mỗi demo giữ store/data riêng của demo đó (Demo1 `cityData.ts`, Demo2 chart data nội bộ) — chỉ đổi nội dung, không hợp nhất.

## 4. Kiến trúc & ranh giới

- Mỗi demo độc lập: thay đổi trong `src/pages/Demo1/**` và `src/pages/Demo2/**` không ảnh hưởng Demo0.
- Texture/asset/sites dùng chung qua `@/assets` và `@/pages/Demo0/*` (import xuyên demo cho phần tái dùng marker). Nếu việc import Sites/waterStore từ Demo0 sang Demo1/2 tạo coupling khó chịu, cân nhắc nâng `sites`/`waterStore`/`waterMock` lên thư mục dùng chung (vd `src/shared/water/`) — quyết định ở bước plan sau khi xem mức phụ thuộc.

## 5. Xử lý lỗi & rủi ro

- **Bản đồ lệch/nhỏ:** mỗi demo verify riêng bằng ảnh; chỉnh scale/camera nếu cần (như Demo0).
- **Marker không khớp toạ độ:** verify bằng ảnh; nếu sai, kiểm projection + lật y của demo đó.
- **Texture cũ còn tham chiếu:** grep đảm bảo không còn `sc_*` trong demo đã đổi (trừ Demo nào chưa làm).
- **Việt hoá sót:** grep ký tự CJK trong chuỗi hiển thị sau mỗi demo.

## 6. Kiểm thử (verification)

Cho mỗi demo (Demo1, Demo2, Demo3):
1. `pnpm exec tsc -b --noEmit` sạch; `pnpm build` sạch.
2. Mở `#/demo1`, `#/demo2`, `#/demo3`:
   - (Demo1/2) Bản đồ hiện Hà Nội (không phải Tứ Xuyên), vừa khung.
   - (Demo1/2) Marker nhà máy/bể/sự cố hiện đúng vị trí trên bản đồ HN.
   - Tiêu đề + chart + nhãn tiếng Việt, chủ đề nước; không còn chữ Trung hiển thị.
   - Không lỗi console.
3. Chụp ảnh headless mỗi demo để đối chiếu.

## 7. Thứ tự thực hiện

Demo1 trước (phức tạp hơn: có cityData + heatmap), rồi Demo2, cuối cùng Demo3 (chỉ việt hoá nhỏ). Mỗi demo: đổi bản đồ → việt hoá+dữ liệu → marker → verify.

## 8. Không làm (YAGNI / out of scope)

- Tái thiết kế lại layout/loại biểu đồ của Demo1/Demo2 (giữ nguyên — mức "nhẹ").
- Đổi Demo3 thành bản đồ (nó là model tua-bin, không có bản đồ).
- Dữ liệu nước thật (dùng mock hợp lý).
- Hợp nhất Demo0/1/2 thành một codebase chung (giữ độc lập).
