// src/pages/Demo0/panel/kpiStrip.tsx
import { useEffect, useState } from "react";
import styled from "styled-components";
import { useWaterStore } from "@/shared/water/waterStore";

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  justify-content: center;
`;
const Clock = styled.div`
  font-size: 13px;
  letter-spacing: 0.5px;
  opacity: 0.65;
  text-align: right;
  font-variant-numeric: tabular-nums;
`;
const Strip = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
`;
const Item = styled.div<{ $accent: string }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px 10px 16px;
  border-radius: 8px;
  background: linear-gradient(
    135deg,
    ${(p) => p.$accent}22,
    rgba(255, 255, 255, 0.02)
  );
  border: 1px solid ${(p) => p.$accent}55;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: ${(p) => p.$accent};
  }
`;
const IconBox = styled.div<{ $accent: string }>`
  flex: none;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: ${(p) => p.$accent}22;
  color: ${(p) => p.$accent};
`;
const Texts = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.15;
`;
const Value = styled.div<{ $accent: string }>`
  font-size: 26px;
  font-weight: 700;
  color: ${(p) => p.$accent};
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;
const Unit = styled.span`
  font-size: 13px;
  font-weight: 500;
  opacity: 0.7;
  margin-left: 3px;
`;
const Label = styled.div`
  font-size: 12px;
  opacity: 0.7;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// icon 18px, dùng currentColor để ăn theo $accent
const Icons = {
  drop: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.5c4 5 7 8.2 7 11.5a7 7 0 1 1-14 0c0-3.3 3-6.5 7-11.5Z" />
    </svg>
  ),
  loss: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l6-6 4 4 7-7" />
      <path d="M14 7h6v6" />
    </svg>
  ),
  chat: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l.8-5.5A8 8 0 1 1 21 12Z" />
    </svg>
  ),
  alert: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17.5v.5" />
    </svg>
  ),
};

export default function KpiStrip() {
  const kpi = useWaterStore((s) => s.kpi);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // màu cảnh báo theo ngưỡng
  const nrwColor = kpi.nrw >= 25 ? "#ff5a8a" : kpi.nrw >= 18 ? "#ffd166" : "#7fe5a8";
  const incidentColor = kpi.activeIncidents > 0 ? "#ff5a8a" : "#7fe5a8";

  const items = [
    { icon: Icons.drop, accent: "#00eaff", value: kpi.production.toLocaleString("vi-VN"), unit: "m³", label: "Sản lượng hôm nay" },
    { icon: Icons.loss, accent: nrwColor, value: `${kpi.nrw}`, unit: "%", label: "Thất thoát (NRW)" },
    { icon: Icons.chat, accent: "#ffd166", value: kpi.pendingComplaints, unit: "", label: "Phản ánh chờ xử lý" },
    { icon: Icons.alert, accent: incidentColor, value: kpi.activeIncidents, unit: "", label: "Sự cố đang xử lý" },
  ];

  return (
    <Wrap>
      <Clock>{now.toLocaleString("vi-VN")}</Clock>
      <Strip>
        {items.map((it) => (
          <Item key={it.label} $accent={it.accent}>
            <IconBox $accent={it.accent}>{it.icon}</IconBox>
            <Texts>
              <Value $accent={it.accent}>
                {it.value}
                {it.unit && <Unit>{it.unit}</Unit>}
              </Value>
              <Label>{it.label}</Label>
            </Texts>
          </Item>
        ))}
      </Strip>
    </Wrap>
  );
}
