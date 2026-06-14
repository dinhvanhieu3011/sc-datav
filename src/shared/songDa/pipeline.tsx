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
