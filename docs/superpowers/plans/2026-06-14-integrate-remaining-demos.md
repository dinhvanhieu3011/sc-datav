# Tích hợp HN + nước cho Demo1/2/3 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa bản đồ Hà Nội, việt hoá, chủ đề cấp nước và marker mạng lưới (đã làm ở Demo0) sang Demo1/Demo2, và việt hoá Demo3 — giữ nguyên layout & loại biểu đồ (mức "nhẹ").

**Architecture:** Nâng `waterMock`/`waterStore`/`Sites` của Demo0 lên `src/shared/water/` để 3 demo dùng chung. Mỗi demo trỏ bản đồ sang `hn.*`, thêm auto-scale projection (HN ~1° hẹp hơn Tứ Xuyên ~5°), việt hoá chuỗi hiển thị theo glossary nước, và gắn `<Sites>` lên bản đồ.

**Tech Stack:** React 19, TypeScript, Three.js + R3F + drei, d3-geo (geoMercator), ECharts, zustand.

---

## Glossary việt hoá (điện/thuế/smart-city → nước)

Dùng cho mọi task việt hoá. Dịch nghĩa, không dịch máy móc:

| Tiếng Trung | Tiếng Việt (chủ đề nước) |
|------------|--------------------------|
| 发电汇总 | Tổng sản lượng nước |
| 用电量预测 | Dự báo nhu cầu nước |
| 上半年发电情况 | Sản lượng 6 tháng đầu năm |
| 电网设备数量 | Thiết bị mạng lưới |
| 用电大市TOP5 | TOP 5 quận tiêu thụ |
| 故障异常 | Sự cố & cảnh báo |
| 四川省智慧城市数据大脑 | Hệ thống giám sát cấp nước Hà Nội |
| 2025年规模指标分析 | Phân tích sản lượng 2025 |
| 企业税收分析 | Phân tích doanh thu nước |
| 行政处罚信息 | Sự cố & rò rỉ ghi nhận |
| 企业收益总数统计 | Tổng doanh thu nước |
| 企业能耗分析 | Tiêu thụ điện vận hành |
| 今年/去年/今年同期/去年同期 | Năm nay / Năm trước / Cùng kỳ năm nay / Cùng kỳ năm trước |
| 最大值 | Cao nhất |
| 第一/二/三/四季度 | Quý 1 / Quý 2 / Quý 3 / Quý 4 |
| 收益总计 | Tổng doanh thu |
| 故障事件 | Sự cố |
| 异常次数 | Số lần bất thường |
| 报警次数 | Số lần cảnh báo |
| 是否解决 | Đã xử lý |
| 序号 | STT |
| 省份 | Khu vực |
| 拆解/还原 | Tháo rời / Khôi phục |
| 暂无数据 | Chưa có dữ liệu (đã sửa ở component dùng chung) |

Tên thành phố Tứ Xuyên (成都市, 德阳市, 绵阳市, 宜宾市, 达州市...) → quận/huyện Hà Nội (Ba Đình, Cầu Giấy, Hà Đông, Long Biên, Đống Đa...).

---

## File Structure

```
src/shared/water/           # MỚI — dùng chung 3 demo
├── waterMock.ts            # move từ Demo0/data/
├── waterStore.ts           # move từ Demo0/stores/
└── sites.tsx               # move từ Demo0/map/ (bỏ phụ thuộc Demo0)

src/pages/Demo0/...         # đổi import sang @/shared/water/*
src/pages/Demo1/...         # bản đồ hn.*, cityData→HN, việt hoá, +Sites
src/pages/Demo2/...         # bản đồ hn.*, việt hoá, +Sites (marker có thể lùi)
src/pages/Demo3/model.tsx   # việt hoá control
```

---

## Task 1: Nâng water module lên src/shared/water

**Files:**
- Move: `src/pages/Demo0/data/waterMock.ts` → `src/shared/water/waterMock.ts`
- Move: `src/pages/Demo0/stores/waterStore.ts` → `src/shared/water/waterStore.ts`
- Move: `src/pages/Demo0/map/sites.tsx` → `src/shared/water/sites.tsx`
- Modify imports in Demo0: `panel/{kpiStrip,production,quality,complaints,maintenance,index}.tsx`, `map/index.tsx`

- [ ] **Step 1: Tạo thư mục & di chuyển file (git mv giữ lịch sử)**

```bash
cd /Users/macbook/projects/ban-do-vip/sc-datav
mkdir -p src/shared/water
git mv src/pages/Demo0/data/waterMock.ts src/shared/water/waterMock.ts
git mv src/pages/Demo0/stores/waterStore.ts src/shared/water/waterStore.ts
git mv src/pages/Demo0/map/sites.tsx src/shared/water/sites.tsx
```

- [ ] **Step 2: Sửa import nội bộ trong các file đã move**

`waterStore.ts`: đổi `from "../data/waterMock"` → `from "./waterMock"`.
`sites.tsx`: đổi `from "../stores/waterStore"` → `from "./waterStore"`.
`waterMock.ts`: import `hn.json` vẫn là `@/assets/hn.json` (alias, không đổi).

- [ ] **Step 3: Sửa import trong Demo0 (6 panel + map)**

Trong các file dưới, đổi đường dẫn tương đối thành alias shared:
- `src/pages/Demo0/panel/kpiStrip.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`
- `src/pages/Demo0/panel/production.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`
- `src/pages/Demo0/panel/quality.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`; `from "../data/waterMock"` → `from "@/shared/water/waterMock"`
- `src/pages/Demo0/panel/complaints.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`; `from "../data/waterMock"` → `from "@/shared/water/waterMock"`
- `src/pages/Demo0/panel/maintenance.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`
- `src/pages/Demo0/panel/index.tsx`: `from "../stores/waterStore"` → `from "@/shared/water/waterStore"`
- `src/pages/Demo0/map/index.tsx`: `from "./sites"` → `from "@/shared/water/sites"`

- [ ] **Step 4: Verify typecheck + build**

Run:
```bash
pnpm exec tsc -b --noEmit 2>&1 | tail -10; echo "tsc: $?"
pnpm build 2>&1 | grep -E "built|error" | tail -2
```
Expected: tsc 0, "✓ built". Nếu còn import cũ trỏ Demo0/data hoặc Demo0/stores/waterStore → sửa.

- [ ] **Step 5: Verify Demo0 vẫn chạy (không hồi quy)**

Run: `node scripts/verify-demo0.cjs /tmp/demo0-after-move.png` (dev server phải đang chạy). Expected: `console errors: none`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor(water): nâng waterMock/waterStore/Sites lên src/shared/water"
```

---

## Task 2: Demo1 — bản đồ Hà Nội + auto-scale

**Files:**
- Modify: `src/pages/Demo1/map/scene.tsx` (đổi sc.json → hn.json)
- Modify: `src/pages/Demo1/map/base.tsx` (texture + auto-scale projection)

- [ ] **Step 1: Đổi nguồn dữ liệu trong scene.tsx**

`src/pages/Demo1/map/scene.tsx`:
- `import scMapData from "@/assets/sc.json";` → `import scMapData from "@/assets/hn.json";`
- `import scOutlineData from "@/assets/sc_outline.json";` → `import scOutlineData from "@/assets/hn_outline.json";`

- [ ] **Step 2: Đổi texture trong base.tsx**

`src/pages/Demo1/map/base.tsx`:
- `import map from "@/assets/sc_map.png";` → `import map from "@/assets/hn_map.png";`
- `import normalMap from "@/assets/sc_normal_map.png";` → `import normalMap from "@/assets/hn_normal_map.png";`

- [ ] **Step 3: Auto-scale projection trong base.tsx**

Demo1 hardcode `.scale(1000)`. HN hẹp hơn Tứ Xuyên ~5× → bản đồ sẽ quá to. Thay bằng auto-scale theo bbox hình chiếu. REPLACE:
```tsx
  const projection = useMemo(() => {
    return geoMercator()
      .center(data.features[0].properties.centroid)
      .scale(1000)
      .translate([0, 0]);
  }, [data]);
```
với:
```tsx
  const projection = useMemo(() => {
    const proj = geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0])
      .scale(1);
    // tự co giãn để khớp kích thước bản đồ gốc (~150 đơn vị bề rộng)
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of data.features) {
      for (const poly of f.geometry.coordinates) {
        for (const ring of poly) {
          for (const c of ring) {
            const p = proj(c as [number, number]);
            if (!p) continue;
            if (p[0] < minX) minX = p[0];
            if (p[0] > maxX) maxX = p[0];
            if (p[1] < minY) minY = p[1];
            if (p[1] > maxY) maxY = p[1];
          }
        }
      }
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    proj.scale(150 / span);
    return proj;
  }, [data]);
```

- [ ] **Step 4: Verify typecheck + ảnh**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"`. Expected 0.
Chụp ảnh (tạo `shoot.cjs` tạm hoặc dùng verify script đổi URL sang `#/demo1`), kiểm bản đồ Hà Nội hiện, vừa khung. Nếu lệch tâm/quá to/nhỏ, chỉnh hệ số `150` cho hợp camera Demo1 (camera bay tới x60 y125 z160) và `position-x={20}` hiện có.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Demo1/map/scene.tsx src/pages/Demo1/map/base.tsx
git commit -m "feat(demo1): bản đồ Hà Nội + auto-scale projection"
```

---

## Task 3: Demo1 — cityData sang quận Hà Nội (chủ đề nước)

**Files:**
- Modify: `src/pages/Demo1/cityData.ts`

`cityData` hiện là `Record<tênTP, {population, gdp, area}>`, được `chart1`/`chart3`/`map/city.tsx` dùng (đọc `.population` và spread toàn bộ). Giữ nguyên SHAPE (population/gdp/area) để không phải sửa nơi dùng — chỉ đổi key sang quận HN và đổi nghĩa số liệu sang nước (population = dân số phục vụ; gdp = sản lượng; area giữ).

- [ ] **Step 1: Thay nội dung cityData.ts**

REPLACE toàn bộ `src/pages/Demo1/cityData.ts` với (12 quận tiêu biểu, tên khớp hn.json):
```ts
export default {
  "Ba Đình": { population: 230, gdp: "45 nghìn m³", area: "9 km²" },
  "Hoàn Kiếm": { population: 145, gdp: "30 nghìn m³", area: "5 km²" },
  "Đống Đa": { population: 420, gdp: "78 nghìn m³", area: "10 km²" },
  "Hai Bà Trưng": { population: 320, gdp: "60 nghìn m³", area: "10 km²" },
  "Cầu Giấy": { population: 290, gdp: "55 nghìn m³", area: "12 km²" },
  "Tây Hồ": { population: 170, gdp: "33 nghìn m³", area: "24 km²" },
  "Thanh Xuân": { population: 290, gdp: "54 nghìn m³", area: "9 km²" },
  "Hoàng Mai": { population: 510, gdp: "92 nghìn m³", area: "41 km²" },
  "Long Biên": { population: 340, gdp: "65 nghìn m³", area: "60 km²" },
  "Hà Đông": { population: 400, gdp: "72 nghìn m³", area: "49 km²" },
  "Bắc Từ Liêm": { population: 350, gdp: "63 nghìn m³", area: "43 km²" },
  "Nam Từ Liêm": { population: 280, gdp: "52 nghìn m³", area: "32 km²" },
} satisfies Record<string, { population: number; gdp: string; area: string }>;
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -iE "cityData|chart1|chart3|city.tsx" || echo "ok"`. Expected: `ok`.
(map/city.tsx khớp `data.city` với key cityData; vì city.tsx lấy `data.city` từ tên feature hn.json — các quận này có trong hn.json nên khớp; quận không có trong 12 key sẽ `?? 0`, không lỗi.)

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo1/cityData.ts
git commit -m "feat(demo1): cityData sang quận Hà Nội (chủ đề nước)"
```

---

## Task 4: Demo1 — việt hoá panel & chart

**Files:**
- Modify: `src/pages/Demo1/panel/headder.tsx`, `panel/index.tsx`, `panel/chart2.tsx`, `panel/chart3.tsx`, `panel/chart4.tsx`, `panel/chart5.tsx`, và mọi file Demo1 còn chuỗi CJK hiển thị.

- [ ] **Step 1: Tìm toàn bộ chuỗi CJK hiển thị trong Demo1**

Run:
```bash
cd /Users/macbook/projects/ban-do-vip/sc-datav
grep -rnP '[\x{4e00}-\x{9fff}]' src/pages/Demo1/ | grep -vP '^\s*//|^\s*\*|/\*'
```
Liệt kê mọi chuỗi. Bỏ qua comment (dòng `//` hoặc `*`).

- [ ] **Step 2: Dịch theo glossary**

Sửa từng chuỗi hiển thị sang tiếng Việt theo bảng Glossary ở đầu plan. Cụ thể tối thiểu:
- `headder.tsx`: `四川省智慧城市数据大脑` → `Hệ thống giám sát cấp nước Hà Nội`
- `panel/index.tsx` 6 panel title: theo glossary (Phân tích sản lượng 2025 / Phân tích doanh thu nước / Sự cố & rò rỉ ghi nhận / Tổng doanh thu nước / Tiêu thụ điện vận hành / Phân tích doanh thu nước). Giữ phần `<span>...</span>` tiếng Anh hoặc dịch tuỳ — đổi tiếng Anh cho khớp (vd INDICATOR ANALYSIS → OUTPUT ANALYSIS) là tuỳ chọn, không bắt buộc.
- `chart2.tsx`: `今年同期`→`Cùng kỳ năm nay`, `去年同期`→`Cùng kỳ năm trước`, `最大值`→`Cao nhất` (2 chỗ).
- `chart3.tsx` cột bảng: `省份`→`Khu vực`, `专利编号`→ (theo ngữ cảnh nước, vd `Mã sự cố`), `处罚金额`→`Mức độ`, `同比百分比`→`So cùng kỳ` — dịch sát nghĩa nước.
- `chart4.tsx`: `收益总计`→`Tổng doanh thu`.
- `chart5.tsx`: `第一季度`..`第四季度`→`Quý 1`..`Quý 4`.
- Bất kỳ chuỗi CJK hiển thị nào khác từ Step 1.
Comment trong code GIỮ NGUYÊN.

- [ ] **Step 3: Verify hết CJK hiển thị**

Run:
```bash
grep -rnP '[\x{4e00}-\x{9fff}]' src/pages/Demo1/ | grep -vP '^\s*//|^\s*\*|/\*' | grep -P 'title|text|name|label|Title|>[^<]*[\x{4e00}-\x{9fff}]'
```
Expected: rỗng (không còn chuỗi hiển thị CJK). Còn lại chỉ trong comment thì chấp nhận.

- [ ] **Step 4: Typecheck + commit**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0).
```bash
git add src/pages/Demo1/
git commit -m "i18n(demo1): việt hóa panel & chart sang chủ đề nước"
```

---

## Task 5: Demo1 — marker mạng lưới nước

**Files:**
- Modify: `src/pages/Demo1/map/base.tsx` (thêm `<Sites>` + start store)

Demo1 group bản đồ: `rotation={[-Math.PI/2,0,0]}`, `position-x={20}`, các region đặt tại `[x,-y,depth+0.1]` (depth=6). Marker đặt cùng group, z cao hơn mặt.

- [ ] **Step 1: Import Sites + waterStore vào base.tsx**

Thêm imports:
```tsx
import Sites from "@/shared/water/sites";
import { useWaterStore } from "@/shared/water/waterStore";
```

- [ ] **Step 2: Start store realtime (cho marker incident pulse + dữ liệu)**

Trong component `Base`, thêm trong thân (cạnh useLayoutEffect hiện có):
```tsx
  useEffect(() => useWaterStore.getState().start(), []);
```
(import `useEffect` từ react — file đã import `use, useLayoutEffect, useMemo, useRef`; thêm `useEffect`.)

- [ ] **Step 3: Render Sites trong group bản đồ**

Trong JSX, trong `<group ref={groupRef} rotation=... position-x={20}>`, sau `<Heatmap .../>`, thêm:
```tsx
      <Sites projection={projection} zHeight={depth + 2} />
```
`Sites` hiện hardcode z=1.6. Demo1 depth=6 nên cần z cao hơn. Sửa `src/shared/water/sites.tsx` để nhận prop `zHeight` tùy chọn:
- Thêm vào props: `zHeight?: number;`
- Default: `zHeight = 1.6`.
- Đổi `<group position={[x, y, 1.6]}>` → `<group position={[x, y, zHeight]}>`.
- Demo0 gọi `<Sites projection={projection} />` (không truyền zHeight → giữ 1.6, không đổi hành vi).

- [ ] **Step 4: Verify typecheck + ảnh**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0).
Chụp `#/demo1`, kiểm marker hiện trên bản đồ HN đúng vị trí (nhà máy/bể/sự cố). Nếu marker chìm dưới mặt hoặc lệch, chỉnh `zHeight` hoặc kiểm scale group. Nếu marker quá nhỏ/to so với Demo1 (scale khác), có thể cần bọc scale — ghi chú và xử lý.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Demo1/map/base.tsx src/shared/water/sites.tsx
git commit -m "feat(demo1): marker mạng lưới nước trên bản đồ"
```

---

## Task 6: Demo2 — bản đồ Hà Nội + auto-scale

**Files:**
- Modify: `src/pages/Demo2/map/index.tsx` (sc.json → hn.json)
- Modify: `src/pages/Demo2/map/base.tsx` (texture sc_normal_map1 → hn_normal_map + auto-scale)

- [ ] **Step 1: scene data trong map/index.tsx**

`src/pages/Demo2/map/index.tsx`:
- `import scMapData from "@/assets/sc.json";` → `import scMapData from "@/assets/hn.json";`
- `import scOutlineData from "@/assets/sc_outline.json";` → `import scOutlineData from "@/assets/hn_outline.json";`

- [ ] **Step 2: texture trong base.tsx**

`src/pages/Demo2/map/base.tsx`:
- `import scNormalMap from "@/assets/sc_normal_map1.png";` → `import scNormalMap from "@/assets/hn_normal_map.png";`

- [ ] **Step 3: Auto-scale projection trong base.tsx**

Demo2 dùng `.translate([0,0])` không scale (mặc định scale 150), trong `<Center>` scale 0.5. HN hẹp hơn nên cần auto-scale tương tự Demo1. REPLACE:
```tsx
  const projection = useMemo(() => {
    return geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0]);
  }, [data]);
```
với:
```tsx
  const projection = useMemo(() => {
    const proj = geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0])
      .scale(1);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of data.features) {
      for (const poly of f.geometry.coordinates) {
        for (const ring of poly) {
          for (const c of ring) {
            const p = proj(c as [number, number]);
            if (!p) continue;
            if (p[0] < minX) minX = p[0];
            if (p[0] > maxX) maxX = p[0];
            if (p[1] < minY) minY = p[1];
            if (p[1] > maxY) maxY = p[1];
          }
        }
      }
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    proj.scale(12 / span); // Demo2 ở trong <Center> scale 0.5 + camera gần (8-20)
    return proj;
  }, [data]);
```

- [ ] **Step 4: Verify typecheck + ảnh**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0).
Chụp `#/demo2`, kiểm bản đồ HN vừa khung. Demo2 có nhiều layer (boundary/flyLine/geoTrail/cone/beamLight) dùng chung projection — verify chúng vẫn khớp. Chỉnh hệ số `12` nếu lệch.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Demo2/map/index.tsx src/pages/Demo2/map/base.tsx
git commit -m "feat(demo2): bản đồ Hà Nội + auto-scale projection"
```

---

## Task 7: Demo2 — việt hoá panel & chart (điện → nước)

**Files:**
- Modify: `src/pages/Demo2/panel/headder.tsx`, `panel/index.tsx`, `chart1.tsx`, `chart2.tsx`, `chart5.tsx`, `chart6.tsx`, và mọi file Demo2 còn CJK hiển thị.

- [ ] **Step 1: Liệt kê chuỗi CJK hiển thị**

Run:
```bash
grep -rnP '[\x{4e00}-\x{9fff}]' src/pages/Demo2/ | grep -vP '^\s*//|^\s*\*|/\*'
```

- [ ] **Step 2: Dịch theo glossary**

Tối thiểu:
- `headder.tsx`: tiêu đề → `Trung tâm điều độ mạng lưới cấp nước`.
- `panel/index.tsx` 6 title: `发电汇总`→`Tổng sản lượng nước`, `用电量预测`→`Dự báo nhu cầu nước`, `上半年发电情况`→`Sản lượng 6 tháng đầu năm`, `电网设备数量`→`Thiết bị mạng lưới`, `用电大市TOP5`→`TOP 5 quận tiêu thụ`, `故障异常`→`Sự cố & cảnh báo`.
- `chart1.tsx`: `第一季度`..`第四季度`→`Quý 1`..`Quý 4`; `累计增长率`→`Tăng trưởng lũy kế`.
- `chart2.tsx`: `今年`→`Năm nay`, `去年`→`Năm trước`, `最大值`→`Cao nhất` (2 chỗ).
- `chart5.tsx` radar: tên TP (`成都市`,`德阳市`,`绵阳市`,`宜宾市`,`达州市`...) → quận HN (`Hoàng Mai`,`Hà Đông`,`Long Biên`,`Cầu Giấy`,`Đống Đa`...) khớp số lượng entry.
- `chart6.tsx` bảng: `序号`→`STT`, `故障事件`→`Sự cố`, `异常次数`→`Số lần bất thường`, `报警次数`→`Số lần cảnh báo`, `是否解决`→`Đã xử lý`.
- Mọi chuỗi CJK hiển thị khác từ Step 1.
Comment GIỮ NGUYÊN.

- [ ] **Step 3: Verify hết CJK hiển thị**

Run:
```bash
grep -rnP '[\x{4e00}-\x{9fff}]' src/pages/Demo2/ | grep -vP '^\s*//|^\s*\*|/\*' | grep -P 'title|text|name|label|Title|>[^<]*[\x{4e00}-\x{9fff}]'
```
Expected: rỗng.

- [ ] **Step 4: Typecheck + commit**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0).
```bash
git add src/pages/Demo2/
git commit -m "i18n(demo2): việt hóa panel & chart (điện → nước)"
```

---

## Task 8: Demo2 — marker mạng lưới nước (có thể lùi nếu lệch)

**Files:**
- Modify: `src/pages/Demo2/map/base.tsx`

Demo2 bản đồ trong `<Center top>` → `<group scale={[0.5,0.5,0.5]}>` → `<group ref={groupRef} scale={[1,1,0]}>`. Marker phải đặt trong group có cùng projection. Đặt `<Sites>` cạnh các region (trong group ngoài cùng có projection áp dụng).

- [ ] **Step 1: Import + start store**

Thêm vào `base.tsx`:
```tsx
import Sites from "@/shared/water/sites";
import { useWaterStore } from "@/shared/water/waterStore";
```
Thêm `useEffect` import (file có `useLayoutEffect, useMemo, useRef`), và trong component:
```tsx
  useEffect(() => useWaterStore.getState().start(), []);
```

- [ ] **Step 2: Render Sites**

Đọc phần return của `base.tsx` (quanh dòng 143-171). Đặt `<Sites projection={projection} zHeight={depth + 1.5} />` bên trong group chứa các region/boundary (cùng cấp với chúng, để chung phép chiếu + lật y). depth ở Demo2 = 1.

- [ ] **Step 3: Verify ảnh**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0). Chụp `#/demo2`.
Kiểm marker khớp vị trí trên bản đồ HN. **Nếu lệch/sai do scale group lồng nhau và khó sửa trong ~2 lần thử:** revert thay đổi Task 8 (`git checkout src/pages/Demo2/map/base.tsx` rồi áp lại Task 6+7 nếu cần), ghi rõ "marker Demo2 lùi lại" — KHÔNG chặn. Spec cho phép.

- [ ] **Step 4: Commit**

```bash
git add src/pages/Demo2/map/base.tsx
git commit -m "feat(demo2): marker mạng lưới nước trên bản đồ"
```
(Nếu lùi marker: commit message ghi `chore(demo2): tạm chưa gắn marker (scale group phức tạp)` và không thêm Sites.)

---

## Task 9: Demo3 — việt hoá

**Files:**
- Modify: `src/pages/Demo3/model.tsx`

- [ ] **Step 1: Dịch control label**

`src/pages/Demo3/model.tsx`: `label: "拆解/还原"` → `label: "Tháo rời / Khôi phục"`. Comment (`中心点...`) giữ nguyên.

- [ ] **Step 2: Quét CJK hiển thị còn lại trong Demo3**

Run: `grep -rnP '[\x{4e00}-\x{9fff}]' src/pages/Demo3/ | grep -vP '^\s*//|^\s*\*|/\*'`
Dịch nếu còn chuỗi hiển thị (theo glossary). Comment bỏ qua.

- [ ] **Step 3: Typecheck + commit**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` (expect 0).
```bash
git add src/pages/Demo3/
git commit -m "i18n(demo3): việt hóa control tháo rời/khôi phục"
```

---

## Task 10: Verify toàn bộ trong trình duyệt

**Files:** none

- [ ] **Step 1: Build sạch**

Run: `pnpm exec tsc -b --noEmit 2>&1 | tail -5; echo "tsc: $?"` và `pnpm build 2>&1 | grep -E "built|error" | tail -2`. Expected: tsc 0, "✓ built".

- [ ] **Step 2: Chụp 3 demo**

Với mỗi URL (`#/demo1`, `#/demo2`, `#/demo3`), tạo `shoot.cjs` tạm (puppeteer-core, headless, Chrome `/Applications/Google Chrome.app/...`, viewport 1600×900, đợi 8s, screenshot, log console errors), chụp ảnh, rồi xoá `shoot.cjs`.

- [ ] **Step 3: Checklist (đọc 3 ảnh)**

- [ ] Demo1: bản đồ Hà Nội (không phải Tứ Xuyên), vừa khung; marker hiện; tiêu đề + chart tiếng Việt; không CJK; không lỗi console.
- [ ] Demo2: bản đồ Hà Nội vừa khung; marker hiện (hoặc đã ghi lùi); chart điện→nước tiếng Việt; không CJK; không lỗi console.
- [ ] Demo3: control "Tháo rời / Khôi phục" tiếng Việt; model tua-bin chạy; không lỗi.
- [ ] Demo0 không hồi quy (chụp lại nếu cần).

- [ ] **Step 4: Commit (nếu có chỉnh nhỏ)**

```bash
git add -A && git commit -m "fix(demos): tinh chỉnh hiển thị sau tích hợp"
```

---

## Self-Review Notes

- **Spec coverage:** Trục A (T2,T6 bản đồ+auto-scale; T3 cityData), Trục B (T4,T7,T9 việt hoá theo glossary), Trục C (T5,T8 marker). Task 1 = quyết định "nâng shared" mà spec để ngỏ. Verify T10. Tất cả §2 spec có task.
- **Type nhất quán:** `Sites` thêm prop `zHeight?` (default 1.6) — Demo0 không truyền (giữ nguyên), Demo1/2 truyền. `cityData` giữ shape `{population,gdp,area}` nên chart1/3 + city.tsx không phải sửa. `waterStore.start()` trả cleanup — dùng nhất quán trong useEffect ở Demo0/1/2.
- **Rủi ro:** auto-scale hệ số (`150` Demo1, `12` Demo2) là ước lượng — verify ảnh & chỉnh. Marker Demo2 có thể lùi (cho phép). Việt hoá là judgment theo glossary — implementer grep + dịch, verify bằng grep CJK rỗng.
- **DRY:** water module dùng chung qua `@/shared/water` thay vì copy 3 lần.
