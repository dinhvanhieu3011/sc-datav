import { type ReactNode } from "react";
import { Line } from "@react-three/drei";
import { Box2, Shape, Vector2 } from "three";
import ShapeBox from "./shape";

export interface RegionProps {
  points: Vector2[][];
  bbox: Box2;
  /** vật liệu mặt bản đồ (texture PBR) — truyền từ BaseMap */
  children: ReactNode;
  /** style mới ẩn viền Line */
  newStyle?: boolean;
}

export default function Region({
  points,
  bbox,
  children,
  newStyle = false,
}: RegionProps) {
  return (
    <group>
      <ShapeBox bbox={bbox} args={[points.map((e) => new Shape(e))]}>
        {children}
      </ShapeBox>

      {!newStyle &&
        points.map((ring, ri) => (
          <Line
            key={`border-${ri}`}
            position={[0, 0, 0.35]}
            points={ring}
            linewidth={1.5}
            color="#00eaff"
          />
        ))}
    </group>
  );
}
