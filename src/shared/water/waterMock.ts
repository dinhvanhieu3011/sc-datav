// src/shared/water/waterMock.ts
import hn from "@/assets/hn.json";

export type ComplaintType = "Mất nước" | "Nước đục" | "Rò rỉ" | "Áp lực yếu";
export type ComplaintStatus = "Mới" | "Đang xử lý" | "Hoàn thành";

export const STATUS_COLOR: Record<ComplaintStatus, string> = {
  "Mới": "#ff5a8a",
  "Đang xử lý": "#ffd166",
  "Hoàn thành": "#7fe5a8",
};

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

export const DISTRICTS = (hn as { features: { properties: { name: string } }[] }).features.map(
  (f) => f.properties.name
);

const COMPLAINT_TYPES: ComplaintType[] = ["Mất nước", "Nước đục", "Rò rỉ", "Áp lực yếu"];
const MAINT_TASKS = ["Xúc xả tuyến ống", "Thay van", "Sửa rò rỉ", "Bảo trì máy bơm", "Vệ sinh bể chứa"];

const pick = <T,>(arr: T[]): T => {
  if (arr.length === 0) throw new Error("pick: mảng rỗng");
  return arr[Math.floor(Math.random() * arr.length)];
};

export function makeWaterData(): WaterData {
  const month = new Date().getMonth() + 1;
  const days = Array.from({ length: 30 }, (_, i) => `${i + 1}/${month}`);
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
    { id: 5, name: "Bể chứa Gia Lâm", type: "tank", lngLat: [105.94, 21.04] },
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
