import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { Box2, DoubleSide, RepeatWrapping, Vector2 } from "three";
import { useMapStyleStore } from "../stores";
import Region from "./region";
import type { GeoProjection } from "d3-geo";
import type { CityGeoJSON } from "@/types/map";

import scMapData from "@/assets/hn.json";
import textureMap from "@/assets/hn_map.png";
import scNormalMap from "@/assets/hn_normal_map.png";
import scDisplacementMap from "@/assets/hn_displacement_map.png";

const data = scMapData as CityGeoJSON;

export default function BaseMap({ projection }: { projection: GeoProjection }) {
  const newStyle = useMapStyleStore((s) => s.newStyle);
  const [texture1, texture2, texture3] = useTexture(
    [textureMap, scNormalMap, scDisplacementMap],
    (tex) =>
      tex.forEach((el) => {
        el.wrapS = el.wrapT = RepeatWrapping;
      })
  );

  const { regions, bbox } = useMemo(() => {
    const regions: { points: Vector2[][] }[] = [];
    const bbox = new Box2();

    const toV2 = (coord: number[]) => {
      const [x, y] = projection(coord as [number, number])!;
      const projected = new Vector2(x, -y);
      bbox.expandByPoint(projected);
      return projected;
    };

    data.features.forEach((feature) => {
      const points = feature.geometry.coordinates.reduce<Vector2[][]>(
        (pre, cur) => [
          ...pre,
          ...cur.map<Vector2[]>((coordinates) => coordinates.map(toV2)),
        ],
        []
      );

      regions.push({ points });
    });

    return {
      regions,
      bbox,
    };
  }, [projection]);

  return (
    <group renderOrder={0} position={[0, 0, 0.51]}>
      {regions.map((reg, i) => (
        <Region
          key={i}
          points={reg.points}
          bbox={bbox}
          newStyle={newStyle}>
          <meshStandardMaterial
            map={texture1}
            normalMap={texture2}
            displacementMap={newStyle ? texture3 : undefined}
            metalness={0.2}
            roughness={0.5}
            side={DoubleSide}
          />
        </Region>
      ))}
    </group>
  );
}
