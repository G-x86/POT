import React, { useId } from 'react';

/**
 * กราฟเส้นพัฒนาการ
 * เส้นถูกวาดจากซ้ายไปขวาตอนโหลดหน้าด้วย stroke-dasharray (ดู .trend__line ใน CSS)
 * จุดสุดท้ายมีป้ายคะแนนกำกับไว้ เพราะเป็นตัวเลขที่คนดูมองหาก่อนเสมอ
 */

const W = 320;
const H = 168;
const PAD = { top: 14, right: 16, bottom: 26, left: 30 };
const TICKS = [100, 75, 50, 25, 0];

const dayMonth = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'numeric' });

/** เปลี่ยนชุดจุดให้เป็นเส้นโค้งนุ่ม ๆ แบบ Catmull-Rom แปลงเป็น cubic bezier */
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;

  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;

    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export default function TrendChart({ series }) {
  const fillId = useId();

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const pts = series.map((d, i) => [
    PAD.left + (plotW * i) / Math.max(1, series.length - 1),
    PAD.top + plotH * (1 - Math.max(0, Math.min(100, d.score)) / 100),
  ]);

  const line = smoothPath(pts);
  const area = `${line} L${pts.at(-1)[0].toFixed(1)},${PAD.top + plotH} L${pts[0][0]},${PAD.top + plotH} Z`;

  const last = pts.at(-1);
  const lastScore = series.at(-1).score;

  // โชว์ป้ายวันที่แค่ 5 จุด ไม่งั้นตัวหนังสือทับกันบนจอแคบ
  const labelEvery = Math.max(1, Math.round((series.length - 1) / 4));

  return (
    <svg
      className="trend"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`คะแนนเฉลี่ยล่าสุด ${lastScore} จาก 100`}
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7A2F" stopOpacity=".26" />
          <stop offset="100%" stopColor="#FF7A2F" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* เส้นกริดแนวนอน + ตัวเลขแกน y */}
      {TICKS.map((t) => {
        const y = PAD.top + plotH * (1 - t / 100);
        return (
          <g key={t}>
            <line className="trend__grid" x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} />
            <text className="trend__tick" x={PAD.left - 7} y={y + 3} textAnchor="end">{t}</text>
          </g>
        );
      })}

      <path className="trend__area" d={area} fill={`url(#${fillId})`} />
      <path className="trend__line" d={line} />

      {pts.map(([x, y], i) => (
        <circle key={series[i].date} className="trend__dot" cx={x} cy={y} r={i === pts.length - 1 ? 4 : 2.8} />
      ))}

      {/* ป้ายคะแนนล่าสุด */}
      <g className="trend__flag" transform={`translate(${Math.min(last[0], W - PAD.right - 12)}, ${last[1]})`}>
        <rect x="-16" y="-27" width="32" height="18" rx="9" />
        <text x="0" y="-14" textAnchor="middle">{lastScore}</text>
      </g>

      {/* ป้ายวันที่แกน x */}
      {series.map((d, i) =>
        i % labelEvery === 0 || i === series.length - 1 ? (
          <text key={d.date} className="trend__tick" x={pts[i][0]} y={H - 8} textAnchor="middle">
            {dayMonth.format(new Date(d.date))}
          </text>
        ) : null
      )}
    </svg>
  );
}
