// src/shared/water/sites.tsx
import { useRef } from "react";
import { Billboard, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import type { GeoProjection } from "d3-geo";
import { useWaterStore } from "./waterStore";

const COLOR = { plant: "#00eaff", tank: "#7fe5a8", incident: "#ff5a8a" } as const;

function Marker({
  x,
  y,
  z,
  color,
  name,
  pulse,
}: {
  x: number;
  y: number;
  z: number;
  color: string;
  name: string;
  pulse: boolean;
}) {
  const ref = useRef<Group>(null!);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = pulse ? 1 + Math.sin(clock.elapsedTime * 5) * 0.3 : 1;
    ref.current.scale.setScalar(s);
  });
  return (
    <group position={[x, y, z]}>
      <Billboard>
        {/* chấm tròn marker + viền trắng để nổi trên texture */}
        <group ref={ref}>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.16, 24]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh>
            <ringGeometry args={[0.16, 0.22, 24]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
        {/* nền nhãn tối + chữ trắng để đọc rõ, đặt phía trên chấm */}
        <Text
          position={[0, 0.42, 0]}
          fontSize={0.26}
          color="#ffffff"
          fontWeight={700}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#0b1418">
          {name}
        </Text>
      </Billboard>
    </group>
  );
}

export default function Sites({
  projection,
  zHeight = 1.6,
}: {
  projection: GeoProjection;
  zHeight?: number;
}) {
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
            z={zHeight}
            color={COLOR[site.type]}
            name={site.name}
            pulse={site.type === "incident" && !!site.active}
          />
        );
      })}
    </group>
  );
}
