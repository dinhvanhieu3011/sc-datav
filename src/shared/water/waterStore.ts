// src/shared/water/waterStore.ts
import { create } from "zustand";
import { makeWaterData, DISTRICTS, type WaterData, type Complaint, type ComplaintType } from "./waterMock";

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
        district: DISTRICTS[Math.floor(Math.random() * DISTRICTS.length)],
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
