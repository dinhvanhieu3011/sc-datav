import SeamVirtualScroll from "@/components/seamVirtualScroll";

const data = Array.from({ length: 50 }, (_, k) => ({
  value1: ++k,
  value2: `Sự cố ${k}`,
  value3: Math.round(Math.random() * 1000),
  value4: Math.round(Math.random() * 100),
  value5: (
    <span
      style={{
        color: k % 2 === 0 ? "#ffa800" : "#ea580c",
      }}>
      {k % 2 === 0 ? "Đang xử lý" : "Đã xử lý"}
    </span>
  ),
}));

export default function Chart6() {
  return (
    <SeamVirtualScroll
      rowHeight={50}
      styles={{
        header: { color: "rgba(255, 255, 255, 0.6)" },
        body: { color: "#3061DB" },
      }}
      column={[
        { title: "STT", dataIndex: "value1", noScroll: true },
        {
          title: "Sự cố",
          dataIndex: "value2",
          align: "center",
          noScroll: true,
        },
        {
          title: "Số lần bất thường",
          dataIndex: "value3",
          align: "right",
          noScroll: true,
        },
        {
          title: "Số lần cảnh báo",
          dataIndex: "value4",
          align: "right",
          noScroll: true,
        },
        {
          title: "Đã xử lý",
          dataIndex: "value5",
          align: "right",
          noScroll: true,
        },
      ]}
      data={data}
    />
  );
}
