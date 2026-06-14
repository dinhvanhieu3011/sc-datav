# Demo1 — Điểm đo hệ thống cấp nước Sông Đà — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay các chấm marker theo quận trong Demo1 bằng chuỗi điểm đo dọc tuyến cấp nước Sông Đà (NMN → trạm bơm → điểm quan trắc), có đường ống nối và tooltip số liệu khi hover.

**Architecture:** Tạo module riêng `src/pages/Demo1/map/songDa/` gồm dữ liệu tĩnh, hook tick cục bộ (zustand), component điểm đo (marker + tooltip) và component đường ống. Lắp vào `base.tsx` thay cho `Sites` + `waterStore` chung. Không đụng `src/shared/water/*` để Demo0 không bị ảnh hưởng.

**Tech Stack:** React, TypeScript, @react-three/fiber, @react-three/drei (`Billboard`, `Text`, `Html`, `Line`), zustand, d3-geo, three.

> **Lưu ý môi trường:** Thư mục này **không phải git repo** → bỏ qua mọi bước `git commit`. Xác minh bằng `pnpm build` (chạy `tsc -b && vite build`). Không có test runner trong dự án; "test" ở đây = build pass + kiểm tra mắt trên `pnpm dev`.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `src/pages/Demo1/map/songDa/data.ts` (tạo) | Kiểu `SongDaPoint`, `SongDaPointType` + mảng tĩnh các điểm dọc tuyến |
| `src/pages/Demo1/map/songDa/useSongDa.ts` (tạo) | Hook zustand: state `points`, `tick()`, `start()` (tick 2500ms) |
| `src/pages/Demo1/map/songDa/points.tsx` (tạo) | Render marker từng điểm (chấm + ring + nhãn), pulse cho `pump`, tooltip hover số liệu |
| `src/pages/Demo1/map/songDa/pipeline.tsx` (tạo) | Vẽ polyline nối các điểm theo thứ tự |
| `src/pages/Demo1/map/base.tsx` (sửa) | Bỏ `Sites`+`waterStore`, lắp `SongDaPipeline`+`SongDaPoints`, gọi `useSongDa.start()` |

---

## Task 1: Dữ liệu điểm đo Sông Đà

**Files:**
- Create: `src/pages/Demo1/map/songDa/data.ts`

- [ ] **Step 1: Tạo file dữ liệu**

```ts
// src/pages/Demo1/map/songDa/data.ts
export type SongDaPointType = "plant" | "pump" | "monitor";

export interface SongDaPoint {
  id: number;
  name: string;
  type: SongDaPointType;
  lngLat: [number, number];
  pressure: number; // bar — giá trị nền
  flow: number; // m³/h — giá trị nền
  chlorine: number; // mg/L — giá trị nền
}

// Thứ tự mảng = thứ tự nối đường ống (Tây → Đông, dọc Đại lộ Thăng Long)
export const SONG_DA_POINTS: SongDaPoint[] = [
  { id: 1, name: "NMN Sông Đà", type: "plant", lngLat: [105.40, 21.01], pressure: 4.2, flow: 13000, chlorine: 0.7 },
  { id: 2, name: "Trạm bơm Hoà Lạc", type: "pump", lngLat: [105.52, 21.01], pressure: 3.8, flow: 12500, chlorine: 0.65 },
  { id: 3, name: "Quan trắc Thạch Thất", type: "monitor", lngLat: [105.62, 21.00], pressure: 3.4, flow: 12000, chlorine: 0.6 },
  { id: 4, name: "Trạm bơm Vành đai 3", type: "pump", lngLat: [105.78, 21.00], pressure: 3.6, flow: 11500, chlorine: 0.55 },
  { id: 5, name: "Quan trắc Nam Từ Liêm", type: "monitor", lngLat: [105.77, 21.02], pressure: 2.9, flow: 8000, chlorine: 0.5 },
  { id: 6, name: "Quan trắc Cầu Giấy", type: "monitor", lngLat: [105.80, 21.03], pressure: 2.7, flow: 6500, chlorine: 0.48 },
  { id: 7, name: "Quan trắc Đống Đa", type: "monitor", lngLat: [105.83, 21.02], pressure: 2.5, flow: 5000, chlorine: 0.45 },
];

export const SONG_DA_COLOR: Record<SongDaPointType, string> = {
  plant: "#00a8ff",
  pump: "#ffd166",
  monitor: "#7fe5a8",
};
```

- [ ] **Step 2: Build kiểm tra type**

Run: `pnpm exec tsc -b`
Expected: PASS (không lỗi). File chưa được import nên chỉ kiểm tra cú pháp/type.

---

## Task 2: Hook tick cục bộ `useSongDa`

**Files:**
- Create: `src/pages/Demo1/map/songDa/useSongDa.ts`

- [ ] **Step 1: Tạo hook zustand**

Theo pattern `src/shared/water/waterStore.ts` (`start()` trả hàm dừng, dùng `setInterval`).

```ts
// src/pages/Demo1/map/songDa/useSongDa.ts
import { create } from "zustand";
import { SONG_DA_POINTS, type SongDaPoint } from "./data";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface SongDaStore {
  points: SongDaPoint[];
  tick: () => void;
  start: () => () => void; // trả về hàm dừng
}

export const useSongDa = create<SongDaStore>((set, get) => ({
  points: SONG_DA_POINTS.map((p) => ({ ...p })),

  tick: () => {
    const points = get().points.map((p) => ({
      ...p,
      pressure: +clamp(p.pressure + (Math.random() - 0.5) * 0.2, 1.5, 5).toFixed(2),
      flow: Math.round(clamp(p.flow + (Math.random() - 0.5) * 400, 1000, 15000)),
      chlorine: +clamp(p.chlorine + (Math.random() - 0.5) * 0.04, 0.2, 1).toFixed(2),
    }));
    set({ points });
  },

  start: () => {
    const id = setInterval(() => get().tick(), 2500);
    return () => clearInterval(id);
  },
}));
```

- [ ] **Step 2: Build kiểm tra type**

Run: `pnpm exec tsc -b`
Expected: PASS.

---

## Task 3: Đường ống nối điểm `pipeline.tsx`

**Files:**
- Create: `src/pages/Demo1/map/songDa/pipeline.tsx`

- [ ] **Step 1: Tạo component đường ống**

Dùng `Line` của drei. Map mỗi `lngLat` qua `projection` → `[x, -y, z]` (y đảo dấu, giống `Sites`/`Heatmap` hiện tại). Dùng `points` từ hook để khớp thứ tự (giá trị tĩnh về toạ độ).

```tsx
// src/pages/Demo1/map/songDa/pipeline.tsx
import { useMemo } from "react";
import { Line } from "@react-three/drei";
import type { GeoProjection } from "d3-geo";
import { SONG_DA_POINTS } from "./data";

export default function SongDaPipeline({
  projection,
  zHeight = 1.5,
}: {
  projection: GeoProjection;
  zHeight?: number;
}) {
  const positions = useMemo(() => {
    return SONG_DA_POINTS.map((p) => {
      const xy = projection(p.lngLat);
      if (!xy) return null;
      return [xy[0], -xy[1], zHeight] as [number, number, number];
    }).filter((v): v is [number, number, number] => v !== null);
  }, [projection, zHeight]);

  if (positions.length < 2) return null;

  return (
    <Line
      points={positions}
      color="#00a8ff"
      lineWidth={2}
      transparent
      opacity={0.85}
    />
  );
}
```

- [ ] **Step 2: Build kiểm tra type**

Run: `pnpm exec tsc -b`
Expected: PASS. (`Line` của drei chấp nhận `points: [number,number,number][]` và prop `lineWidth`.)

---

## Task 4: Điểm đo + tooltip `points.tsx`

**Files:**
- Create: `src/pages/Demo1/map/songDa/points.tsx`

Tham chiếu marker: `src/shared/water/sites.tsx` (Billboard + circle + ring + Text). Tham chiếu tooltip style: `src/pages/Demo1/map/tooltip.tsx` (nền cam nhạt, blur). Tooltip dùng `Html` của drei, mỗi marker giữ state `hover` cục bộ.

- [ ] **Step 1: Tạo component điểm đo với tooltip**

```tsx
// src/pages/Demo1/map/songDa/points.tsx
import { useRef, useState } from "react";
import { Billboard, Text, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import type { GeoProjection } from "d3-geo";
import styled from "styled-components";
import { useSongDa } from "./useSongDa";
import { SONG_DA_COLOR, type SongDaPoint } from "./data";

const TYPE_LABEL: Record<SongDaPoint["type"], string> = {
  plant: "Nhà máy nước",
  pump: "Trạm bơm tăng áp",
  monitor: "Điểm quan trắc",
};

const TooltipBox = styled.div`
  background: rgba(255, 245, 232, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 10px 14px;
  color: #656565;
  font-size: 12px;
  pointer-events: none;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  min-width: 150px;
  white-space: nowrap;
`;

const TipName = styled.div`
  font-weight: bold;
  margin-bottom: 6px;
  color: #ea580c;
`;

const TipType = styled.div`
  font-size: 11px;
  color: #9a8c7a;
  margin-bottom: 6px;
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 3px;
  &:last-child {
    margin-bottom: 0;
  }
`;

function Marker({
  point,
  x,
  y,
  z,
}: {
  point: SongDaPoint;
  x: number;
  y: number;
  z: number;
}) {
  const ref = useRef<Group>(null!);
  const [hover, setHover] = useState(false);
  const color = SONG_DA_COLOR[point.type];

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = point.type === "pump" ? 1 + Math.sin(clock.elapsedTime * 5) * 0.25 : 1;
    ref.current.scale.setScalar(hover ? s * 1.3 : s);
  });

  return (
    <group position={[x, y, z]}>
      <Billboard>
        <group
          ref={ref}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHover(false);
            document.body.style.cursor = "auto";
          }}>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.16, 24]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh>
            <ringGeometry args={[0.16, 0.22, 24]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        <Text
          position={[0, 0.42, 0]}
          fontSize={0.26}
          color="#ffffff"
          fontWeight={700}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#0b1418">
          {point.name}
        </Text>

        {hover && (
          <Html center position={[0, 1.1, 0]} distanceFactor={60} style={{ pointerEvents: "none" }}>
            <TooltipBox>
              <TipName>{point.name}</TipName>
              <TipType>{TYPE_LABEL[point.type]}</TipType>
              <Row>
                <span>Áp lực:</span>
                <span>{point.pressure} bar</span>
              </Row>
              <Row>
                <span>Lưu lượng:</span>
                <span>{point.flow.toLocaleString("vi-VN")} m³/h</span>
              </Row>
              <Row>
                <span>Clo dư:</span>
                <span>{point.chlorine} mg/L</span>
              </Row>
            </TooltipBox>
          </Html>
        )}
      </Billboard>
    </group>
  );
}

export default function SongDaPoints({
  projection,
  zHeight = 2,
}: {
  projection: GeoProjection;
  zHeight?: number;
}) {
  const points = useSongDa((s) => s.points);
  return (
    <group>
      {points.map((point) => {
        const xy = projection(point.lngLat);
        if (!xy) return null;
        return <Marker key={point.id} point={point} x={xy[0]} y={-xy[1]} z={zHeight} />;
      })}
    </group>
  );
}
```

- [ ] **Step 2: Build kiểm tra type**

Run: `pnpm exec tsc -b`
Expected: PASS.

---

## Task 5: Lắp vào `base.tsx`

**Files:**
- Modify: `src/pages/Demo1/map/base.tsx`

Hiện tại các dòng liên quan trong [base.tsx](../../../src/pages/Demo1/map/base.tsx):
- Import: `import Sites from "@/shared/water/sites";` và `import { useWaterStore } from "@/shared/water/waterStore";`
- Effect: `useEffect(() => useWaterStore.getState().start(), []);`
- JSX: `<Sites projection={projection} zHeight={depth + 2} />`

- [ ] **Step 1: Đổi import**

Thay 2 dòng import water bằng import module Sông Đà:

```tsx
import SongDaPoints from "./songDa/points";
import SongDaPipeline from "./songDa/pipeline";
import { useSongDa } from "./songDa/useSongDa";
```

(Xoá `import Sites from "@/shared/water/sites";` và `import { useWaterStore } from "@/shared/water/waterStore";`.)

- [ ] **Step 2: Đổi effect start**

Thay:

```tsx
useEffect(() => useWaterStore.getState().start(), []);
```

bằng:

```tsx
useEffect(() => useSongDa.getState().start(), []);
```

- [ ] **Step 3: Đổi JSX render**

Thay:

```tsx
<Sites projection={projection} zHeight={depth + 2} />
```

bằng:

```tsx
<SongDaPipeline projection={projection} zHeight={depth + 1.5} />
<SongDaPoints projection={projection} zHeight={depth + 2} />
```

- [ ] **Step 4: Build toàn dự án**

Run: `pnpm build`
Expected: PASS (`tsc -b && vite build` không lỗi). Không còn import `Sites`/`useWaterStore` trong `base.tsx`.

- [ ] **Step 5: Kiểm tra mắt**

Run: `pnpm dev`, mở Demo1.
Expected:
- Thấy ~7 điểm đo dọc trục Tây→Đông, có đường ống xanh nối liền.
- Không còn chấm "NMN Yên Phụ / Bể chứa / Sự cố" theo quận cũ.
- Hover một điểm → tooltip hiện Áp lực / Lưu lượng / Clo dư; số liệu đổi nhẹ mỗi ~2.5s.
- Khối quận, bar dân số, heatmap vẫn nguyên.

---

## Task 6: Xác nhận Demo0 không bị ảnh hưởng

**Files:** (chỉ kiểm tra, không sửa)

- [ ] **Step 1: Kiểm tra Demo0 vẫn dùng water chung**

Run: `grep -rn "shared/water" src/pages/Demo0`
Expected: vẫn còn các import `@/shared/water/...` — nghĩa là Demo0 không bị đụng.

- [ ] **Step 2: Kiểm tra mắt Demo0**

Run: `pnpm dev`, mở Demo0.
Expected: bản đồ + sites cũ (nhà máy/bể chứa/sự cố) + KPI "Sự cố đang xử lý" hoạt động bình thường.

---

## Self-Review (đã thực hiện khi viết plan)

- **Spec coverage:** thay marker (Task 3-5), loại điểm plant/pump/monitor (Task 1), đường ống (Task 3), tooltip số liệu + tick (Task 2,4), tách riêng không đụng Demo0 (Task 6) — đủ.
- **Type consistency:** `SongDaPoint`, `SongDaPointType`, `SONG_DA_POINTS`, `SONG_DA_COLOR` dùng nhất quán giữa data/hook/points/pipeline. `useSongDa` export đúng tên. Component default export: `SongDaPoints`, `SongDaPipeline`.
- **Placeholder scan:** không có TBD/TODO; mọi step có code đầy đủ.
- **Drei API:** `Line`, `Billboard`, `Text`, `Html` đã xác minh có trong `@react-three/drei@^10.7.6`.
