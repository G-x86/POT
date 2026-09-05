import React from 'react';

/**
 * ซับไตเติลคำถาม — ไล่ขึ้นทีละคำเหมือนกำลังพูดออกมา
 *
 * จังหวะทั้งหมดทำด้วย CSS (animation-delay ต่อคำ) ไม่ใช่ตัวจับเวลาใน JS
 * จะได้ไม่ re-render ทุกคำ และคำที่ "เพิ่งพูด" จะสว่างขึ้นชั่วครู่ก่อนจางเป็นสีปกติ
 *
 * ยังไม่มีเสียงอ่าน — ความเร็วจึงอ้างอิงจากจำนวนคำผ่าน stepMs
 */
export default function Subtitles({ text, stepMs = 240, speaking = false, hint = null }) {
  if (!text) return null;
  const words = text.split(' ').filter(Boolean);

  return (
    <div className={`sub${speaking ? ' is-speaking' : ''}`}>
      <p className="sub__line" style={{ '--step': `${stepMs}ms` }}>
        {/* เว้นวรรคจริงระหว่าง span ไม่ใช่ margin อย่างเดียว
            ไม่งั้นข้อความที่โปรแกรมอ่านหน้าจอได้จะติดกันหมดเป็น "SUTHackathon2026" */}
        {words.map((word, i) => (
          <React.Fragment key={i}>
            {i > 0 && ' '}
            <span className="sub__w" style={{ '--i': i }}>
              {word}
            </span>
          </React.Fragment>
        ))}
      </p>
      {hint && (
        <p className="sub__hint" style={{ '--delay': `${words.length * stepMs + 200}ms` }}>
          {hint}
        </p>
      )}
    </div>
  );
}
