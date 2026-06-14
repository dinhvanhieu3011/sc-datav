// src/pages/Demo0/panel/production.tsx
import Chart from "@/components/chart";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { useWaterStore } from "@/shared/water/waterStore";

export default function Production() {
  const days = useWaterStore((s) => s.days);
  const produced = useWaterStore((s) => s.produced);
  const consumed = useWaterStore((s) => s.consumed);
  const nrw = useWaterStore((s) => s.nrwSeries);

  return (
    <Chart
      use={[LineChart, GridComponent, TooltipComponent, LegendComponent]}
      option={{
        tooltip: { trigger: "axis", backgroundColor: "rgba(0,40,50,0.8)", textStyle: { color: "#fff" } },
        legend: { textStyle: { color: "#cfe" }, top: 4 },
        grid: { left: 50, right: 50, top: 40, bottom: 30 },
        xAxis: { type: "category", data: days, axisLabel: { color: "#9cc" } },
        yAxis: [
          { type: "value", name: "m³", axisLabel: { color: "#9cc" }, splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } } },
          { type: "value", name: "NRW %", min: 0, max: 40, axisLabel: { color: "#f6a" } },
        ],
        series: [
          { name: "Sản xuất", type: "line", smooth: true, symbol: "none", data: produced, itemStyle: { color: "#00eaff" }, areaStyle: { opacity: 0.15 } },
          { name: "Tiêu thụ", type: "line", smooth: true, symbol: "none", data: consumed, itemStyle: { color: "#7fe5a8" }, areaStyle: { opacity: 0.12 } },
          { name: "Thất thoát NRW", type: "line", yAxisIndex: 1, smooth: true, symbol: "none", data: nrw, itemStyle: { color: "#ff5a8a" }, lineStyle: { type: "dashed" } },
        ],
      }}
    />
  );
}
