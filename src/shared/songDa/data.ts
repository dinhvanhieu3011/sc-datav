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
