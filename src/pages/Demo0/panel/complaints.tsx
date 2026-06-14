// src/pages/Demo0/panel/complaints.tsx
import SeamVirtualScroll from "@/components/seamVirtualScroll";
import { useWaterStore } from "@/shared/water/waterStore";
import { STATUS_COLOR } from "@/shared/water/waterMock";

export default function Complaints() {
  const complaints = useWaterStore((s) => s.complaints);

  const data = complaints.map((c) => ({
    time: new Date(c.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    district: c.district,
    type: c.type,
    status: <span style={{ color: STATUS_COLOR[c.status] }}>{c.status}</span>,
  }));

  return (
    <SeamVirtualScroll
      rowHeight={44}
      column={[
        { title: "Giờ", dataIndex: "time" },
        { title: "Khu vực", dataIndex: "district" },
        { title: "Loại", dataIndex: "type" },
        { title: "Trạng thái", dataIndex: "status" },
      ]}
      data={data}
    />
  );
}
