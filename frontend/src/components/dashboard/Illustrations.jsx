import React from 'react';

/**
 * ภาพประกอบสองชิ้นของหน้า Dashboard — ตู้เซฟคลังคำตอบ และเป้าซ้อมยิง
 * วาดด้วย SVG ล้วนเพื่อให้คมทุกความละเอียดและใช้จานสีเดียวกับทั้งแอป
 */

/** ตู้เซฟ "Buffer Vault" — ที่เก็บคำตอบที่ AI ช่วยขัดเกลาแล้ว */
export function VaultArt() {
  return (
    <svg className="art art--vault" viewBox="0 0 168 138" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="vault-body" x1="30" y1="20" x2="140" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE3C7" />
          <stop offset="1" stopColor="#F6C193" />
        </linearGradient>
        <linearGradient id="vault-dial" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FF9A55" />
          <stop offset="1" stopColor="#F0531C" />
        </linearGradient>
        <linearGradient id="vault-gold" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFDA8A" />
          <stop offset="1" stopColor="#F5A623" />
        </linearGradient>
      </defs>

      <ellipse cx="84" cy="122" rx="58" ry="9" fill="#E9713A" opacity=".16" />

      {/* ตัวตู้ */}
      <rect x="26" y="18" width="116" height="94" rx="18" fill="url(#vault-body)" />
      <rect x="26" y="18" width="116" height="94" rx="18" stroke="#E2A075" strokeWidth="2.5" />
      <rect x="37" y="29" width="94" height="72" rx="12" fill="#FFF7F0" stroke="#EBB894" strokeWidth="2" />

      {/* หน้าปัดหมุน */}
      <circle cx="84" cy="65" r="21" fill="#FFEBD9" stroke="#EBB894" strokeWidth="2" />
      <circle cx="84" cy="65" r="12" fill="url(#vault-dial)" />
      <path d="M84 47v-6M84 89v-6M102 65h6M60 65h6" stroke="#E2A075" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M76 57l16 16M92 57 76 73" stroke="#FFF7F0" strokeWidth="2.6" strokeLinecap="round" />

      {/* บานพับและขา */}
      <path d="M132 40v12M132 78v12" stroke="#E2A075" strokeWidth="3" strokeLinecap="round" />
      <path d="M42 112v8M126 112v8" stroke="#E2A075" strokeWidth="4" strokeLinecap="round" />

      {/* แท่งทองด้านหน้า = คำตอบที่เก็บไว้แล้ว */}
      <path d="M52 118h34l-5-13H57l-5 13Z" fill="url(#vault-gold)" stroke="#E39412" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M84 118h34l-5-13H89l-5 13Z" fill="url(#vault-gold)" stroke="#E39412" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M68 105h34l-5-13H73l-5 13Z" fill="url(#vault-gold)" stroke="#E39412" strokeWidth="1.8" strokeLinejoin="round" />

      {/* ประกาย */}
      <path d="M146 26c0 5-2 7-7 7 5 0 7 2 7 7 0-5 2-7 7-7-5 0-7-2-7-7Z" fill="#FFC64A" />
      <path d="M20 60c0 3.4-1.4 4.8-4.8 4.8 3.4 0 4.8 1.4 4.8 4.8 0-3.4 1.4-4.8 4.8-4.8-3.4 0-4.8-1.4-4.8-4.8Z" fill="#FFB25E" />
    </svg>
  );
}

/** เป้าปาลูกดอก — ใช้คู่กับสถานการณ์ที่ระบบแนะนำให้ฝึกต่อ */
export function TargetArt() {
  return (
    <svg className="art art--target" viewBox="0 0 140 132" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="target-ring" x1="20" y1="16" x2="118" y2="112" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9A55" />
          <stop offset="1" stopColor="#F0531C" />
        </linearGradient>
      </defs>

      <ellipse cx="68" cy="118" rx="44" ry="8" fill="#E9713A" opacity=".16" />

      <circle cx="68" cy="62" r="48" fill="url(#target-ring)" />
      <circle cx="68" cy="62" r="36" fill="#FFF7F0" />
      <circle cx="68" cy="62" r="25" fill="#FF7A2F" />
      <circle cx="68" cy="62" r="13" fill="#FFF7F0" />
      <circle cx="68" cy="62" r="5" fill="#F0531C" />

      {/* ลูกดอกปักกลางเป้า */}
      <path d="M68 62 118 22" stroke="#3B2C22" strokeWidth="5" strokeLinecap="round" />
      <path d="M112 16h14v14l-8-6-6-8Z" fill="#FFC64A" stroke="#E39412" strokeWidth="2" strokeLinejoin="round" />
      <path d="M96 34l10 10" stroke="#FF7A2F" strokeWidth="5" strokeLinecap="round" />

      <path d="M24 22c0 4.6-1.9 6.5-6.5 6.5 4.6 0 6.5 1.9 6.5 6.5 0-4.6 1.9-6.5 6.5-6.5-4.6 0-6.5-1.9-6.5-6.5Z" fill="#FFB25E" />
      <path d="M122 88c0 3.4-1.4 4.8-4.8 4.8 3.4 0 4.8 1.4 4.8 4.8 0-3.4 1.4-4.8 4.8-4.8-3.4 0-4.8-1.4-4.8-4.8Z" fill="#FFC64A" />
    </svg>
  );
}
