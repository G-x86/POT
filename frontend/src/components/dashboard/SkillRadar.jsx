import React, { useId } from 'react';
import Icon from './Icon.jsx';

/**
 * เรดาร์ทักษะ 4 ด้าน
 * แกนเรียงตามเข็มนาฬิกา: บน → ขวา → ล่าง → ซ้าย ตามลำดับที่ส่งเข้ามาใน skills
 * รูปสี่เหลี่ยมข้าวหลามตัดถูกวาดจากศูนย์กลางออกมาตอนโหลดหน้า (ดู .radar__area ใน CSS)
 */

const SIZE = 200;
const CENTER = SIZE / 2;
const RADIUS = 58;
const RINGS = [0.25, 0.5, 0.75, 1];
const ANGLES = [-90, 0, 90, 180]; // องศาของแต่ละแกน

const ICONS = ['bolt', 'chat', 'craft', 'guard'];

/** แปลงค่า 0–1 บนแกนที่ i ให้เป็นพิกัดใน viewBox */
function point(ratio, index) {
  const rad = (ANGLES[index] * Math.PI) / 180;
  return [CENTER + Math.cos(rad) * RADIUS * ratio, CENTER + Math.sin(rad) * RADIUS * ratio];
}

function polygon(ratios) {
  return ratios.map((r, i) => point(r, i).map((n) => n.toFixed(1)).join(',')).join(' ');
}

/** ป้ายรอบกราฟใช้คำแรกพอ ชื่อเต็มอยู่ในแถบคะแนนด้านข้างอยู่แล้ว */
function shortName(label) {
  return label.split(' ')[0];
}

export default function SkillRadar({ skills }) {
  const gradientId = useId();
  const ratios = skills.map((s) => Math.max(0, Math.min(100, s.score)) / 100);

  return (
    <div className="radar">
      <svg className="radar__plot" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
        aria-label={skills.map((s) => `${s.labelTh} ${s.score} จาก 100`).join(', ')}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFB25E" stopOpacity=".85" />
            <stop offset="100%" stopColor="#FF7A2F" stopOpacity=".55" />
          </linearGradient>
        </defs>

        {/* วงกริดชั้นนอกไปใน */}
        {RINGS.map((ring) => (
          <polygon
            key={ring}
            className="radar__ring"
            points={polygon([ring, ring, ring, ring])}
          />
        ))}

        {/* เส้นแกนจากศูนย์กลาง */}
        {ANGLES.map((_, i) => {
          const [x, y] = point(1, i);
          return <line key={i} className="radar__axis" x1={CENTER} y1={CENTER} x2={x} y2={y} />;
        })}

        <g className="radar__area">
          <polygon points={polygon(ratios)} fill={`url(#${gradientId})`} stroke="#F0531C" strokeWidth="2" strokeLinejoin="round" />
          {ratios.map((r, i) => {
            const [x, y] = point(r, i);
            return <circle key={i} cx={x} cy={y} r="3.4" fill="#fff" stroke="#F0531C" strokeWidth="2" />;
          })}
        </g>
      </svg>

      {/* ป้ายกำกับวางทับมุมว่างรอบกราฟ ตำแหน่งจริงกำหนดใน .radar__tag--* ของ CSS */}
      {skills.map((skill, i) => (
        <div key={skill.key} className={`radar__tag radar__tag--${skill.key}`} data-skill={skill.key}>
          <span className="radar__chip"><Icon name={ICONS[i]} /></span>
          <span className="radar__score">{skill.score}</span>
          <span className="radar__name">{shortName(skill.label)}</span>
        </div>
      ))}
    </div>
  );
}
