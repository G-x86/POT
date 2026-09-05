import React from 'react';

/**
 * โลโก้ SUT HACKATHON 2026 — ซุ้มโค้งซ้อนชั้นสื่อถึงแลนด์มาร์กของมหาวิทยาลัย
 * เส้นซุ้มถูกวาดทีละเส้นตอนโหลดหน้า (stroke-dasharray ใน CSS)
 */
export default function BrandMark() {
  return (
    <div className="brand">
      <svg className="brand__mark" viewBox="0 0 72 84" fill="none" aria-hidden="true">
        <path className="brand__stroke" d="M36 6 20 40h32L36 6Z" stroke="#F0531C" strokeWidth="4" strokeLinejoin="round" />
        <path className="brand__stroke" d="M14 50h44M10 60h52M6 70h60M12 78h48" stroke="#F0531C" strokeWidth="4" strokeLinecap="round" />
        <path className="brand__stroke" d="M36 20v22" stroke="#FF9A55" strokeWidth="4" strokeLinecap="round" />
      </svg>

      <div className="brand__type">
        <span className="brand__name">SUT</span>
        <span className="brand__sub">HACKATHON</span>
        <span className="brand__year">2026</span>
      </div>
    </div>
  );
}
