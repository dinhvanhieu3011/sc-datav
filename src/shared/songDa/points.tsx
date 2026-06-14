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
