import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Center } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { gsap } from "gsap";
import type { CityGeoJSON } from "@/types/map";
import BaseMap from "./baseMap";
import OutLine from "./outline";
import FlyLine from "./flyLine";
import Sites from "@/shared/water/sites";

import scMapData from "@/assets/hn.json";

const data = scMapData as CityGeoJSON;

export default function Index() {
  const camera = useThree((state) => state.camera);

  const projection = useMemo(() => {
    const proj = geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0])
      .scale(1);

    // Tự co giãn theo độ rộng hình chiếu thực tế để bản đồ luôn vừa khung,
    // bất kể vùng trải bao nhiêu độ kinh/vĩ (HN ~1° vs Tứ Xuyên ~5°).
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of data.features) {
      for (const poly of f.geometry.coordinates) {
        for (const ring of poly) {
          for (const coord of ring) {
            const p = proj(coord as [number, number]);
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
    const TARGET = 14; // độ rộng mong muốn (đơn vị three.js), khớp cỡ bản đồ gốc
    proj.scale(TARGET / span);
    return proj;
  }, []);

  useLayoutEffect(() => {
    const tween = gsap.fromTo(
      camera.position,
      { x: -50, y: 50, z: 150 },
      { x: 0, y: 80, z: 100, duration: 1.5, ease: "sine.inOut" }
    );

    return () => {
      tween.kill();
    };
  }, [camera]);

  return (
    <Center top>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.8}>
        <BaseMap projection={projection} />

        <OutLine projection={projection} />
        <FlyLine projection={projection} />
        <Sites projection={projection} />
      </group>
    </Center>
  );
}
