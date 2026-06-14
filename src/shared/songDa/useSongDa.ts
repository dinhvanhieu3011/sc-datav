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
