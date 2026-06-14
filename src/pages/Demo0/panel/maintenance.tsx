// src/pages/Demo0/panel/maintenance.tsx
import SeamVirtualScroll from "@/components/seamVirtualScroll";
import { useWaterStore } from "@/shared/water/waterStore";

function ProgressBar({ p }: { p: number }) {
  const color = p >= 100 ? "#7fe5a8" : "#00eaff";
  return (
    <div style={{ width: "100%" }}>
      <div style={{ height: 6, background: "rgba(255,255,255,0.12)", borderRadius: 3 }}>
        <div style={{ width: `${p}%`, height: 6, background: color, borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: 12, opacity: 0.8 }}>{p}%</span>
    </div>
  );
}

export default function Maintenance() {
  const maintenance = useWaterStore((s) => s.maintenance);

  const data = maintenance.map((m) => ({
    task: m.task,
    area: m.area,
    progress: <ProgressBar p={m.progress} />,
  }));

  return (
    <SeamVirtualScroll
      rowHeight={44}
      column={[
        { title: "Hạng mục", dataIndex: "task" },
        { title: "Khu vực", dataIndex: "area" },
        { title: "Tiến độ", dataIndex: "progress" },
      ]}
      data={data}
    />
  );
}
