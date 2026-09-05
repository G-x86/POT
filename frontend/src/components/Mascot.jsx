import React from 'react';

/**
 * หุ่นยนต์มาสคอต SUT Hackathon 2026
 * ทุกส่วนที่ขยับได้ถูกแยก class ไว้ให้ CSS จับ (เสาอากาศ / ตา / หลอดไฟ / แขน)
 */
export default function Mascot({ className = '' }) {
  return (
    <svg
      className={`mascot ${className}`}
      viewBox="0 0 320 360"
      fill="none"
      role="img"
      aria-label="หุ่นยนต์ผู้ช่วยกำลังยกหลอดไฟไอเดีย"
    >
      <defs>
        <linearGradient id="m-shell" x1="80" y1="60" x2="250" y2="320" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFEFE2" />
        </linearGradient>
        <linearGradient id="m-visor" x1="105" y1="96" x2="215" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3A2C24" />
          <stop offset="1" stopColor="#1E1611" />
        </linearGradient>
        <linearGradient id="m-accent" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FF9A55" />
          <stop offset="1" stopColor="#F0531C" />
        </linearGradient>
        <radialGradient id="m-bulb" cx="0.4" cy="0.35" r="0.75">
          <stop stopColor="#FFF6C8" />
          <stop offset="1" stopColor="#FFC64A" />
        </radialGradient>
        <filter id="m-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      {/* เงาใต้ตัว */}
      <ellipse className="mascot__shadow" cx="164" cy="336" rx="76" ry="13" fill="#E9713A" opacity=".18" />

      {/* แขนขวา (ของหุ่น) วางลงข้างตัว */}
      <path
        d="M214 244c18 6 30 18 34 34"
        stroke="#2E2119"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path d="M214 244c18 6 30 18 34 34" stroke="#FFF6EE" strokeWidth="8" strokeLinecap="round" />

      {/* ลำตัว */}
      <rect x="98" y="212" width="132" height="104" rx="40" fill="url(#m-shell)" stroke="#2E2119" strokeWidth="5" />
      <rect x="122" y="238" width="84" height="52" rx="24" fill="#FFF1E6" />
      <text
        x="164"
        y="272"
        textAnchor="middle"
        fontFamily="Anuphan, sans-serif"
        fontSize="24"
        fontWeight="700"
        letterSpacing="1.5"
        fill="#F0531C"
      >
        SUT
      </text>

      {/* คอ */}
      <rect x="150" y="196" width="28" height="22" rx="8" fill="#F3E5DA" stroke="#2E2119" strokeWidth="4" />

      {/* หูข้างหัว */}
      <rect x="66" y="118" width="24" height="52" rx="12" fill="url(#m-accent)" stroke="#2E2119" strokeWidth="5" />
      <rect x="238" y="118" width="24" height="52" rx="12" fill="url(#m-accent)" stroke="#2E2119" strokeWidth="5" />

      {/* เสาอากาศ */}
      <g className="mascot__antenna">
        <path d="M164 80V48" stroke="#2E2119" strokeWidth="7" strokeLinecap="round" />
        <circle className="mascot__spark" cx="164" cy="38" r="16" fill="#FFB25E" filter="url(#m-soft)" opacity=".85" />
        <circle cx="164" cy="38" r="12" fill="url(#m-accent)" stroke="#2E2119" strokeWidth="5" />
      </g>

      {/* หัว */}
      <rect x="84" y="76" width="160" height="128" rx="50" fill="url(#m-shell)" stroke="#2E2119" strokeWidth="5" />
      <rect x="104" y="98" width="120" height="84" rx="36" fill="url(#m-visor)" />

      {/* ตา: ข้างหนึ่งกระพริบ อีกข้างขยิบค้างไว้ตามรูป */}
      <g className="mascot__eye">
        <circle cx="140" cy="140" r="15" fill="#FFFFFF" />
        <circle cx="145" cy="135" r="5" fill="#3A2C24" opacity=".25" />
      </g>
      <path
        className="mascot__wink"
        d="M182 146c5-11 17-11 22 0"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* แก้มแดง */}
      <ellipse cx="112" cy="170" rx="12" ry="7" fill="#FF9A55" opacity=".5" />
      <ellipse cx="216" cy="170" rx="12" ry="7" fill="#FF9A55" opacity=".5" />

      {/* แขนซ้ายยกหลอดไฟ */}
      <g className="mascot__arm">
        <path d="M110 238c-22-6-36-22-40-44" stroke="#2E2119" strokeWidth="15" strokeLinecap="round" />
        <path d="M110 238c-22-6-36-22-40-44" stroke="#FFF6EE" strokeWidth="8" strokeLinecap="round" />
        <g className="mascot__bulb">
          <circle cx="64" cy="176" r="28" fill="#FFD98A" filter="url(#m-soft)" opacity=".9" />
          <path
            d="M64 152c13 0 23 10 23 23 0 9-5 14-8 18-2 3-3 5-3 8H52c0-3-1-5-3-8-3-4-8-9-8-18 0-13 10-23 23-23Z"
            fill="url(#m-bulb)"
            stroke="#2E2119"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M53 205h22M56 213h16" stroke="#2E2119" strokeWidth="5" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
