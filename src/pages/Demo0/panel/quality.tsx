// src/pages/Demo0/panel/quality.tsx
import styled from "styled-components";
import Chart from "@/components/chart";
import { GaugeChart } from "echarts/charts";
import { useWaterStore } from "@/shared/water/waterStore";
import type { QualityMetric } from "@/shared/water/waterMock";

const Grid = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
`;

function Gauge({ m }: { m: QualityMetric }) {
  const safe = m.value >= m.min && m.value <= m.max;
  return (
    <Chart
      use={[GaugeChart]}
      option={{
        series: [
          {
            type: "gauge",
            min: 0,
            max: m.rangeMax,
            radius: "78%",
            progress: { show: true, width: 8 },
            axisLine: { lineStyle: { width: 8 } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            pointer: { width: 4 },
            anchor: { show: false },
            itemStyle: { color: safe ? "#00eaff" : "#ff5a8a" },
            detail: {
              valueAnimation: true,
              formatter: `{value}${m.unit ? " " + m.unit : ""}`,
              color: "#fff",
              fontSize: 18,
              offsetCenter: [0, "60%"],
            },
            title: { color: "#9cc", fontSize: 13, offsetCenter: [0, "88%"] },
            data: [{ value: m.value, name: m.label }],
          },
        ],
      }}
    />
  );
}

export default function Quality() {
  const quality = useWaterStore((s) => s.quality);
  return (
    <Grid>
      {quality.map((m) => (
        <Gauge key={m.key} m={m} />
      ))}
    </Grid>
  );
}
