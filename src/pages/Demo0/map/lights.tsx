import { useControls } from "leva";

export const AmbientLight = () => {
  const controls = useControls({
    intensity: {
      label: "Ánh sáng môi trường",
      value: 2,
      min: 0,
      max: 10,
    },
  });
  return <ambientLight intensity={controls.intensity} />;
};

export const PointLight = () => {
  const controls = useControls({
    intensity1: {
      label: "Nguồn sáng điểm",
      value: 1000,
      min: 0,
      max: 2000,
    },
  });

  return (
    <pointLight
      intensity={controls.intensity1}
      position={[-5, 20, 0]}
      distance={50}
    />
  );
};
