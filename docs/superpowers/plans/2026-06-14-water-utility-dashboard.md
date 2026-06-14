# Water Utility Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến Demo0 thành dashboard điều hành nhà máy cấp nước Hà Nội: KPI, sản lượng & thất thoát, chất lượng & áp lực, phản ánh khách hàng, bảo trì/xúc xả — dữ liệu mock + mô phỏng realtime, bản đồ 3D có marker mạng lưới.

**Architecture:** Một module dữ liệu mock thuần (`data/waterMock.ts`) + một Zustand store mô phỏng realtime (`stores/waterStore.ts`) làm nguồn sự thật. Panel và marker bản đồ đọc từ store. Giữ nguyên bản đồ 3D, hover, declutter nhãn, autofit.

**Tech Stack:** React 19, TypeScript, Zustand, ECharts (Line/Gauge/Bar tree-shaken qua `Chart` wrapper), seamVirtualScroll (list cuộn có sẵn), @react-three/drei (Billboard/Text cho marker), useRafInterval.

---

## File Structure

```
src/pages/Demo0/
├── data/
│   └── waterMock.ts        # types + factory dữ liệu mock (KPI, series, chất lượng, phản ánh, bảo trì, sites)
├── stores/
│   ├── index.ts            # useMapStyleStore (giữ nguyên)
│   └── waterStore.ts       # MỚI: zustand + interval mô phỏng realtime
├── map/
│   ├── index.tsx           # + thêm <Sites/>
│   └── sites.tsx           # MỚI: marker nhà máy/bể/sự cố trên bản đồ
└── panel/
    ├── index.tsx           # layout mới: tiêu đề + KPI strip + 4 thẻ
    ├── kpiStrip.tsx        # MỚI: dải 4 KPI
    ├── production.tsx      # MỚI (thay chart1): sản lượng & thất thoát 30 ngày
    ├── quality.tsx         # MỚI (thay chart3): gauge chất lượng & áp lực
    ├── complaints.tsx      # MỚI (thay chart2): list phản ánh cuộn
    └── maintenance.tsx     # MỚI (thay chart4): list bảo trì & xúc xả
```

Chart cũ `chart1-4.tsx` ngừng dùng (xoá ở task layout). `clock.tsx` đồng hồ gộp trong kpiStrip.

**Tên tiếng Việt** cho mọi nhãn hiển thị. Tên quận lấy từ `@/assets/hn.json`.

---

## Task 1: Module dữ liệu mock

**Files:**
- Create: `src/pages/Demo0/data/waterMock.ts`

Đây là dữ liệu thuần + factory. KHÔNG gọi `Math.random` ở top-level module (gây giá trị khác nhau mỗi import/HMR) — bọc trong factory function gọi từ store.

- [ ] **Step 1: Viết types + factory**

```ts
// src/pages/Demo0/data/waterMock.ts
import hn from "@/assets/hn.json";

export type ComplaintType = "Mất nước" | "Nước đục" | "Rò rỉ" | "Áp lực yếu";
export type ComplaintStatus = "Mới" | "Đang xử lý" | "Hoàn thành";

export interface Complaint {
  id: number;
  ts: number; // epoch ms
  district: string;
  type: ComplaintType;
  status: ComplaintStatus;
}

export interface MaintenanceItem {
  id: number;
  ts: number;
  task: string; // hạng mục
  area: string; // khu vực (tên quận)
  progress: number; // 0..100
}

export interface QualityMetric {
  key: "ph" | "turbidity" | "chlorine" | "pressure";
  label: string;
  unit: string;
  value: number;
  min: number; // ngưỡng an toàn dưới
  max: number; // ngưỡng an toàn trên
  rangeMax: number; // max của gauge
}

export type SiteType = "plant" | "tank" | "incident";
export interface Site {
  id: number;
  name: string;
  type: SiteType;
  lngLat: [number, number];
  active?: boolean; // riêng incident: đang xử lý (pulse)
}

export interface Kpi {
  production: number; // m3 hôm nay
  nrw: number; // % thất thoát
  pendingComplaints: number;
  activeIncidents: number;
}

export interface WaterData {
  kpi: Kpi;
  days: string[]; // 30 nhãn ngày
  produced: number[]; // m3/ngày
  consumed: number[]; // m3/ngày
  nrwSeries: number[]; // % theo ngày
  quality: QualityMetric[];
  complaints: Complaint[];
  maintenance: MaintenanceItem[];
  sites: Site[];
}

const DISTRICTS = (hn as { features: { properties: { name: string } }[] }).features.map(
  (f) => f.properties.name
);

const COMPLAINT_TYPES: ComplaintType[] = ["Mất nước", "Nước đục", "Rò rỉ", "Áp lực yếu"];
const MAINT_TASKS = ["Xúc xả tuyến ống", "Thay van", "Sửa rò rỉ", "Bảo trì máy bơm", "Vệ sinh bể chứa"];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function makeWaterData(): WaterData {
  const days = Array.from({ length: 30 }, (_, i) => `${i + 1}/6`);
  const produced = days.map(() => 480000 + Math.round(Math.random() * 60000));
  const consumed = produced.map((p) => Math.round(p * (0.78 + Math.random() * 0.08)));
  const nrwSeries = produced.map((p, i) => +(((p - consumed[i]) / p) * 100).toFixed(1));

  const complaints: Complaint[] = Array.from({ length: 18 }, (_, i) => ({
    id: i + 1,
    ts: Date.now() - i * 3_600_000,
    district: pick(DISTRICTS),
    type: pick(COMPLAINT_TYPES),
    status: pick<ComplaintStatus>(["Mới", "Đang xử lý", "Hoàn thành"]),
  }));

  const maintenance: MaintenanceItem[] = Array.from({ length: 14 }, (_, i) => ({
    id: i + 1,
    ts: Date.now() - i * 5_400_000,
    task: pick(MAINT_TASKS),
    area: pick(DISTRICTS),
    progress: Math.round(Math.random() * 100),
  }));

  // Toạ độ tự đặt hợp lý theo địa lý Hà Nội
  const sites: Site[] = [
    { id: 1, name: "NMN Sông Đà", type: "plant", lngLat: [105.55, 21.0] },
    { id: 2, name: "NMN Yên Phụ", type: "plant", lngLat: [105.84, 21.05] },
    { id: 3, name: "Bể chứa Cầu Giấy", type: "tank", lngLat: [105.79, 21.03] },
    { id: 4, name: "Bể chứa Hà Đông", type: "tank", lngLat: [105.77, 20.97] },
    { id: 5, name: "Trạm bơm Gia Lâm", type: "tank", lngLat: [105.94, 21.04] },
    { id: 6, name: "Sự cố Hoàng Mai", type: "incident", lngLat: [105.86, 20.98], active: true },
    { id: 7, name: "Xúc xả Đông Anh", type: "incident", lngLat: [105.85, 21.13], active: true },
  ];

  return {
    kpi: {
      production: produced[produced.length - 1],
      nrw: nrwSeries[nrwSeries.length - 1],
      pendingComplaints: complaints.filter((c) => c.status !== "Hoàn thành").length,
      activeIncidents: sites.filter((s) => s.type === "incident" && s.active).length,
    },
    days,
    produced,
    consumed,
    nrwSeries,
    quality: [
      { key: "ph", label: "pH", unit: "", value: 7.2, min: 6.5, max: 8.5, rangeMax: 14 },
      { key: "turbidity", label: "Độ đục", unit: "NTU", value: 1.2, min: 0, max: 2, rangeMax: 5 },
      { key: "chlorine", label: "Clo dư", unit: "mg/L", value: 0.5, min: 0.3, max: 0.8, rangeMax: 1.5 },
      { key: "pressure", label: "Áp lực", unit: "bar", value: 2.4, min: 1.5, max: 3.5, rangeMax: 5 },
    ],
    complaints,
    maintenance,
    sites,
  };
}
```

- [ ] **Step 2: Verify build & shape**

Run:
```bash
cd /Users/macbook/projects/ban-do-vip/sc-datav
node --input-type=module -e "import('./src/pages/Demo0/data/waterMock.ts').catch(()=>{})" 2>/dev/null; pnpm exec tsc -b --noEmit 2>&1 | grep -i "waterMock" || echo "no tsc errors in waterMock"
```
Expected: `no tsc errors in waterMock`.

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/data/waterMock.ts
git commit -m "feat(water): module dữ liệu mock nhà máy nước"
```

---

## Task 2: Store mô phỏng realtime

**Files:**
- Create: `src/pages/Demo0/stores/waterStore.ts`

- [ ] **Step 1: Viết store**

```ts
// src/pages/Demo0/stores/waterStore.ts
import { create } from "zustand";
import { makeWaterData, type WaterData, type Complaint, type ComplaintType } from "../data/waterMock";

const MAX_COMPLAINTS = 50;
const TYPES: ComplaintType[] = ["Mất nước", "Nước đục", "Rò rỉ", "Áp lực yếu"];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface WaterStore extends WaterData {
  tick: () => void;
  start: () => () => void; // trả về hàm dừng
}

export const useWaterStore = create<WaterStore>((set, get) => ({
  ...makeWaterData(),

  tick: () => {
    const s = get();

    // KPI nhích nhẹ
    const production = s.kpi.production + Math.round((Math.random() - 0.3) * 2000);
    const nrw = +clamp(s.kpi.nrw + (Math.random() - 0.5) * 0.4, 8, 28).toFixed(1);

    // chất lượng dao động quanh giá trị, clamp trong [0, rangeMax]
    const quality = s.quality.map((q) => ({
      ...q,
      value: +clamp(q.value + (Math.random() - 0.5) * (q.rangeMax * 0.04), 0, q.rangeMax).toFixed(2),
    }));

    // thỉnh thoảng thêm phản ánh mới (30% mỗi tick), giữ tối đa MAX_COMPLAINTS
    let complaints = s.complaints;
    if (Math.random() < 0.3) {
      const newC: Complaint = {
        id: (complaints[0]?.id ?? 0) + 1,
        ts: Date.now(),
        district: s.sites[Math.floor(Math.random() * s.sites.length)].name,
        type: TYPES[Math.floor(Math.random() * TYPES.length)],
        status: "Mới",
      };
      complaints = [newC, ...complaints].slice(0, MAX_COMPLAINTS);
    }

    // nhích tiến độ bảo trì
    const maintenance = s.maintenance.map((m) =>
      m.progress < 100 ? { ...m, progress: clamp(m.progress + Math.round(Math.random() * 5), 0, 100) } : m
    );

    // bật/tắt pulse 1 incident ngẫu nhiên
    const sites = s.sites.map((site) =>
      site.type === "incident" && Math.random() < 0.2 ? { ...site, active: !site.active } : site
    );

    const pendingComplaints = complaints.filter((c) => c.status !== "Hoàn thành").length;
    const activeIncidents = sites.filter((x) => x.type === "incident" && x.active).length;

    set({
      kpi: { production, nrw, pendingComplaints, activeIncidents },
      quality,
      complaints,
      maintenance,
      sites,
    });
  },

  start: () => {
    const id = setInterval(() => get().tick(), 2500);
    return () => clearInterval(id);
  },
}));
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "waterStore" || echo "no tsc errors in waterStore"`
Expected: `no tsc errors in waterStore`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/stores/waterStore.ts
git commit -m "feat(water): zustand store mô phỏng realtime"
```

---

## Task 3: KPI strip

**Files:**
- Create: `src/pages/Demo0/panel/kpiStrip.tsx`

- [ ] **Step 1: Viết component**

```tsx
// src/pages/Demo0/panel/kpiStrip.tsx
import { useEffect, useState } from "react";
import styled from "styled-components";
import { useWaterStore } from "../stores/waterStore";

const Strip = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  color: #fff;
`;
const Item = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  border: 1px solid rgba(0, 234, 255, 0.25);
  border-radius: 6px;
  background: rgba(0, 234, 255, 0.06);
`;
const Value = styled.div`
  font-size: 32px;
  font-weight: 700;
  color: #00eaff;
  line-height: 1.1;
`;
const Label = styled.div`
  font-size: 14px;
  opacity: 0.8;
`;
const Clock = styled.div`
  font-size: 14px;
  opacity: 0.7;
  text-align: right;
  margin-bottom: 8px;
`;

export default function KpiStrip() {
  const kpi = useWaterStore((s) => s.kpi);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const items = [
    { label: "Sản lượng hôm nay (m³)", value: kpi.production.toLocaleString("vi-VN") },
    { label: "Tỷ lệ thất thoát NRW", value: `${kpi.nrw}%` },
    { label: "Phản ánh chờ xử lý", value: kpi.pendingComplaints },
    { label: "Sự cố đang xử lý", value: kpi.activeIncidents },
  ];

  return (
    <div>
      <Clock>{now.toLocaleString("vi-VN")}</Clock>
      <Strip>
        {items.map((it) => (
          <Item key={it.label}>
            <Value>{it.value}</Value>
            <Label>{it.label}</Label>
          </Item>
        ))}
      </Strip>
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "kpiStrip" || echo "ok"`
Expected: `ok`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/panel/kpiStrip.tsx
git commit -m "feat(water): KPI strip + đồng hồ realtime"
```

---

## Task 4: Biểu đồ sản lượng & thất thoát

**Files:**
- Create: `src/pages/Demo0/panel/production.tsx`

- [ ] **Step 1: Viết component**

```tsx
// src/pages/Demo0/panel/production.tsx
import Chart from "@/components/chart";
import { LineChart, BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { useWaterStore } from "../stores/waterStore";

export default function Production() {
  const days = useWaterStore((s) => s.days);
  const produced = useWaterStore((s) => s.produced);
  const consumed = useWaterStore((s) => s.consumed);
  const nrw = useWaterStore((s) => s.nrwSeries);

  return (
    <Chart
      use={[LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent]}
      option={{
        tooltip: { trigger: "axis", backgroundColor: "rgba(0,40,50,0.8)", textStyle: { color: "#fff" } },
        legend: { textStyle: { color: "#cfe" }, top: 4 },
        grid: { left: 50, right: 50, top: 40, bottom: 30 },
        xAxis: { type: "category", data: days, axisLabel: { color: "#9cc" } },
        yAxis: [
          { type: "value", name: "m³", axisLabel: { color: "#9cc" }, splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } } },
          { type: "value", name: "NRW %", min: 0, max: 40, axisLabel: { color: "#f6a" } },
        ],
        series: [
          { name: "Sản xuất", type: "line", smooth: true, symbol: "none", data: produced, itemStyle: { color: "#00eaff" }, areaStyle: { opacity: 0.15 } },
          { name: "Tiêu thụ", type: "line", smooth: true, symbol: "none", data: consumed, itemStyle: { color: "#7fe5a8" }, areaStyle: { opacity: 0.12 } },
          { name: "Thất thoát NRW", type: "line", yAxisIndex: 1, smooth: true, symbol: "none", data: nrw, itemStyle: { color: "#ff5a8a" }, lineStyle: { type: "dashed" } },
        ],
      }}
    />
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "production" || echo "ok"`
Expected: `ok`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/panel/production.tsx
git commit -m "feat(water): biểu đồ sản lượng & thất thoát 30 ngày"
```

---

## Task 5: Gauge chất lượng & áp lực

**Files:**
- Create: `src/pages/Demo0/panel/quality.tsx`

- [ ] **Step 1: Viết component** (4 gauge nhỏ trong 1 grid 2×2, mỗi gauge 1 ECharts)

```tsx
// src/pages/Demo0/panel/quality.tsx
import styled from "styled-components";
import Chart from "@/components/chart";
import { GaugeChart } from "echarts/charts";
import { useWaterStore } from "../stores/waterStore";
import type { QualityMetric } from "../data/waterMock";

const Grid = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
`;

function Gauge({ m }: { m: QualityMetric }) {
  const safe = m.value >= m.min && m.value <= m.max;
  return (
    <Chart
      use={[GaugeChart]}
      option={{
        series: [
          {
            type: "gauge",
            min: 0,
            max: m.rangeMax,
            radius: "78%",
            progress: { show: true, width: 8 },
            axisLine: { lineStyle: { width: 8 } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            pointer: { width: 4 },
            anchor: { show: false },
            itemStyle: { color: safe ? "#00eaff" : "#ff5a8a" },
            detail: {
              valueAnimation: true,
              formatter: `{value}${m.unit ? " " + m.unit : ""}`,
              color: "#fff",
              fontSize: 18,
              offsetCenter: [0, "60%"],
            },
            title: { color: "#9cc", fontSize: 13, offsetCenter: [0, "88%"] },
            data: [{ value: m.value, name: m.label }],
          },
        ],
      }}
    />
  );
}

export default function Quality() {
  const quality = useWaterStore((s) => s.quality);
  return (
    <Grid>
      {quality.map((m) => (
        <Gauge key={m.key} m={m} />
      ))}
    </Grid>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "quality" || echo "ok"`
Expected: `ok`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/panel/quality.tsx
git commit -m "feat(water): gauge chất lượng & áp lực nước"
```

---

## Task 6: List phản ánh khách hàng

**Files:**
- Create: `src/pages/Demo0/panel/complaints.tsx`

- [ ] **Step 1: Viết component** (dùng seamVirtualScroll, cột render màu theo trạng thái)

```tsx
// src/pages/Demo0/panel/complaints.tsx
import SeamVirtualScroll from "@/components/seamVirtualScroll";
import { useWaterStore } from "../stores/waterStore";
import type { ComplaintStatus } from "../data/waterMock";

const STATUS_COLOR: Record<ComplaintStatus, string> = {
  "Mới": "#ff5a8a",
  "Đang xử lý": "#ffd166",
  "Hoàn thành": "#7fe5a8",
};

export default function Complaints() {
  const complaints = useWaterStore((s) => s.complaints);

  const data = complaints.map((c) => ({
    time: new Date(c.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    district: c.district,
    type: c.type,
    status: c.status,
  }));

  return (
    <SeamVirtualScroll
      rowHeight={44}
      column={[
        { title: "Giờ", dataIndex: "time" },
        { title: "Khu vực", dataIndex: "district" },
        { title: "Loại", dataIndex: "type" },
        {
          title: "Trạng thái",
          render: (i: number) => (
            <span style={{ color: STATUS_COLOR[data[i].status as ComplaintStatus] }}>
              {data[i].status}
            </span>
          ),
        },
      ]}
      data={data}
    />
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "complaints" || echo "ok"`
Expected: `ok`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/panel/complaints.tsx
git commit -m "feat(water): danh sách phản ánh khách hàng"
```

---

## Task 7: List bảo trì & xúc xả

**Files:**
- Create: `src/pages/Demo0/panel/maintenance.tsx`

- [ ] **Step 1: Viết component** (cột tiến độ render thanh progress)

```tsx
// src/pages/Demo0/panel/maintenance.tsx
import SeamVirtualScroll from "@/components/seamVirtualScroll";
import { useWaterStore } from "../stores/waterStore";

export default function Maintenance() {
  const maintenance = useWaterStore((s) => s.maintenance);

  const data = maintenance.map((m) => ({
    task: m.task,
    area: m.area,
    progress: m.progress,
  }));

  return (
    <SeamVirtualScroll
      rowHeight={44}
      column={[
        { title: "Hạng mục", dataIndex: "task" },
        { title: "Khu vực", dataIndex: "area" },
        {
          title: "Tiến độ",
          render: (i: number) => {
            const p = data[i].progress as number;
            const color = p >= 100 ? "#7fe5a8" : "#00eaff";
            return (
              <div style={{ width: "100%" }}>
                <div style={{ height: 6, background: "rgba(255,255,255,0.12)", borderRadius: 3 }}>
                  <div style={{ width: `${p}%`, height: 6, background: color, borderRadius: 3 }} />
                </div>
                <span style={{ fontSize: 12, opacity: 0.8 }}>{p}%</span>
              </div>
            );
          },
        },
      ]}
      data={data}
    />
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -i "maintenance" || echo "ok"`
Expected: `ok`

- [ ] **Step 3: Commit**

```bash
git add src/pages/Demo0/panel/maintenance.tsx
git commit -m "feat(water): danh sách bảo trì & xúc xả"
```

---

## Task 8: Marker mạng lưới trên bản đồ

**Files:**
- Create: `src/pages/Demo0/map/sites.tsx`
- Modify: `src/pages/Demo0/map/index.tsx`

- [ ] **Step 1: Viết Sites component**

`map/index.tsx` đã có `projection` (geoMercator scaled). Truyền xuống. Toạ độ lng/lat → `projection(coord)` → `[x, -y]` (lật y như các layer khác). Marker là Billboard chứa chấm + nhãn; incident active thì pulse scale qua useFrame.

```tsx
// src/pages/Demo0/map/sites.tsx
import { useRef } from "react";
import { Billboard, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import type { GeoProjection } from "d3-geo";
import { useWaterStore } from "../stores/waterStore";

const COLOR = { plant: "#00eaff", tank: "#7fe5a8", incident: "#ff5a8a" } as const;
const LABEL = { plant: "🏭", tank: "🛢", incident: "⚠" } as const;

function Marker({
  x,
  y,
  color,
  name,
  pulse,
}: {
  x: number;
  y: number;
  color: string;
  name: string;
  pulse: boolean;
}) {
  const ref = useRef<Group>(null!);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = pulse ? 1 + Math.sin(clock.elapsedTime * 5) * 0.25 : 1;
    ref.current.scale.setScalar(s);
  });
  return (
    <group position={[x, y, 1.2]}>
      <Billboard>
        <mesh ref={ref}>
          <circleGeometry args={[0.18, 24]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <Text position={[0, 0.4, 0]} fontSize={0.28} color={color} fontWeight={700} anchorX="center">
          {name}
        </Text>
      </Billboard>
    </group>
  );
}

export default function Sites({ projection }: { projection: GeoProjection }) {
  const sites = useWaterStore((s) => s.sites);
  return (
    <group>
      {sites.map((site) => {
        const p = projection(site.lngLat);
        if (!p) return null;
        return (
          <Marker
            key={site.id}
            x={p[0]}
            y={-p[1]}
            color={COLOR[site.type]}
            name={`${LABEL[site.type]} ${site.name}`}
            pulse={site.type === "incident" && !!site.active}
          />
        );
      })}
    </group>
  );
}
```

- [ ] **Step 2: Gắn Sites vào map/index.tsx**

Trong `src/pages/Demo0/map/index.tsx`, thêm import và render trong group bản đồ (sau FlyLine):
```tsx
import Sites from "./sites";
```
và trong JSX (trong `<group rotation=... scale=0.8>`):
```tsx
        <FlyLine projection={projection} />
        <Sites projection={projection} />
```

- [ ] **Step 3: Verify typecheck**

Run: `pnpm exec tsc -b --noEmit 2>&1 | grep -iE "sites|index.tsx" || echo "ok"`
Expected: `ok`

- [ ] **Step 4: Commit**

```bash
git add src/pages/Demo0/map/sites.tsx src/pages/Demo0/map/index.tsx
git commit -m "feat(water): marker nhà máy/bể/sự cố trên bản đồ 3D"
```

---

## Task 9: Layout panel mới + khởi động store

**Files:**
- Modify: `src/pages/Demo0/panel/index.tsx`
- Delete: `src/pages/Demo0/panel/chart1.tsx`, `chart2.tsx`, `chart3.tsx`, `chart4.tsx`

- [ ] **Step 1: Thay nội dung panel/index.tsx**

Giữ khung styled (Card, Title, GridWrapper, BottomBox, AutoFit, useMoveTo, nút toggle) nhưng đổi: import 5 component mới, đổi tiêu đề, đặt KPI strip ở thẻ tiêu đề, gắn 4 thẻ mới, và khởi động store realtime trong useEffect.

Đổi import block:
```tsx
import KpiStrip from "./kpiStrip";
import Production from "./production";
import Quality from "./quality";
import Complaints from "./complaints";
import Maintenance from "./maintenance";
import { useWaterStore } from "../stores/waterStore";
```
Xoá import Chart1-4.

Trong component `Panel`, thêm khởi động store (cạnh useEffect hiện có hoặc useEffect riêng):
```tsx
  useEffect(() => useWaterStore.getState().start(), []);
```

Đổi `<Title>` thành:
```tsx
<Title>Trung tâm điều hành cấp nước Hà Nội</Title>
```

Đổi 4 Card: thẻ trái-trên = Sản lượng (Production), trái-dưới = Phản ánh (Complaints), phải-trên = Chất lượng (Quality), phải-dưới = Bảo trì (Maintenance). Giữ nguyên `gridArea` và `ref`:
```tsx
<Card ref={leftBox.ref} style={{ gridArea: "1 / 1 / 3 / 2" }}>
  <CardTitle>Sản lượng & thất thoát (30 ngày)</CardTitle>
  <Production />
</Card>
<Card ref={leftBox1.ref} style={{ gridArea: "3 / 1 / 5 / 2" }}>
  <CardTitle>Phản ánh khách hàng</CardTitle>
  <Complaints />
</Card>
<Card ref={rightBox.ref} style={{ gridArea: "1 / 4 / 3 / 5" }}>
  <CardTitle style={{ textAlign: "right" }}>Chất lượng & áp lực</CardTitle>
  <Quality />
</Card>
<Card ref={rightBox1.ref} style={{ gridArea: "3 / 4 / 5 / 5" }}>
  <CardTitle style={{ textAlign: "right" }}>Bảo trì & xúc xả</CardTitle>
  <Maintenance />
</Card>
```

Thêm KPI strip vào TitleWrapper (sau `<Title>`, trước `<Github>`), hoặc đặt thành 1 Card riêng trải ngang. Đơn giản nhất: bọc trong TitleWrapper:
```tsx
<TitleWrapper ref={topBox.ref}>
  <Title>Trung tâm điều hành cấp nước Hà Nội</Title>
  <div style={{ flex: 1, padding: "0 24px" }}>
    <KpiStrip />
  </div>
  <Github href="https://github.com/knight-L/datav" target="_blank" />
</TitleWrapper>
```

- [ ] **Step 2: Xoá chart cũ**

```bash
git rm src/pages/Demo0/panel/chart1.tsx src/pages/Demo0/panel/chart2.tsx src/pages/Demo0/panel/chart3.tsx src/pages/Demo0/panel/chart4.tsx
```

- [ ] **Step 3: Verify typecheck + build**

Run:
```bash
pnpm exec tsc -b --noEmit 2>&1 | tail -10; echo "tsc: $?"
pnpm build 2>&1 | tail -3
```
Expected: tsc exit 0, build "✓ built".

- [ ] **Step 4: Commit**

```bash
git add src/pages/Demo0/panel/index.tsx
git commit -m "feat(water): layout dashboard nước + khởi động store realtime"
```

---

## Task 10: Verify chạy thật trong trình duyệt

**Files:** none

- [ ] **Step 1: Khởi động dev server (nếu chưa chạy)** và verify bằng script headless

Tạo tạm `shoot.cjs` (xoá sau) chụp 2 ảnh cách nhau 4s để kiểm tra realtime, hoặc dùng `node scripts/verify-demo0.cjs /tmp/water1.png`. Kiểm tra console errors = none.

- [ ] **Step 2: Checklist quan sát (đọc 2 ảnh)**

- [ ] Tiêu đề "Trung tâm điều hành cấp nước Hà Nội" + đồng hồ + 4 KPI số lớn.
- [ ] Thẻ trái-trên: line sản lượng/tiêu thụ/NRW. Trái-dưới: list phản ánh cuộn.
- [ ] Thẻ phải-trên: 4 gauge (pH/độ đục/clo/áp lực). Phải-dưới: list bảo trì có thanh tiến độ.
- [ ] Bản đồ HN có marker 🏭/🛢/⚠ đúng vị trí; marker sự cố pulse.
- [ ] Hover quận vẫn nổi lên; nhãn quận không đè (tính năng cũ còn nguyên).
- [ ] So 2 ảnh cách 4s: KPI/phản ánh/gauge có thay đổi (realtime chạy).
- [ ] Không lỗi console.

- [ ] **Step 3: Commit (nếu có chỉnh nhỏ)**

```bash
git add -A && git commit -m "fix(water): tinh chỉnh hiển thị dashboard"
```

---

## Self-Review Notes

- **Spec coverage:** KPI strip (T3), sản lượng&thất thoát (T4), chất lượng&áp lực (T5), phản ánh (T6), bảo trì&xúc xả (T7), marker bản đồ (T8), layout+realtime (T2,T9), mock data (T1), verify (T10). Tất cả §2-§9 của spec có task.
- **Type nhất quán:** `WaterData`/`Complaint`/`QualityMetric`/`Site` định nghĩa ở T1, dùng nguyên ở store (T2) và panel (T3-T8). `useWaterStore` selector trả đúng field. `ComplaintStatus` union dùng nhất quán T1→T6.
- **Realtime an toàn:** store `start()` trả hàm clear; gọi trong useEffect panel — interval clear khi unmount. `MAX_COMPLAINTS` chặn phình. `clamp` cho gauge/NRW. Không `Math.random` top-level (chỉ trong factory/tick).
- **Rủi ro:** ECharts cần `use=[GaugeChart]` (T5) — đã thêm. seamVirtualScroll `render(index)` trả ReactNode — khớp API đã đọc. Marker dùng chung `projection` từ map/index để khớp toạ độ.
- **Giữ nguyên:** bản đồ 3D, hover (region.tsx), declutter nhãn (labelManager.tsx), nút toggle style/pure, autofit.
