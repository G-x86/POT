import React from 'react';

/**
 * Orb ผู้สัมภาษณ์ — ตัวแทน AI บนหน้าจอสัมภาษณ์สด
 *
 * ซ้อนกันหลายชั้นเพื่อให้ดูมีชีวิต:
 *   aura   — แสงฟุ้งรอบนอก หายใจตามสถานะ ขยายตามเสียงจริง
 *   blob   — ก้อนสีที่บิดรูปทรงไปเรื่อย ๆ สองชั้นหมุนสวนกัน
 *   core   — ผิวทรงกลมไล่สี
 *   gloss  — แสงสะท้อนด้านบนซ้าย ทำให้อ่านเป็นวัตถุจริง
 *   pulse  — วงคลื่นกระจายออกตอนพูดหรือกำลังฟัง
 *   ring   — วงแหวนนับถอยหลังก่อนข้ามข้อ ล้อมรอบ orb อีกที
 *
 * state: 'speaking' | 'thinking' | 'listening' | 'idle' | 'offline'
 */

const RING_R = 47;
const RING_LEN = 2 * Math.PI * RING_R;

export default function InterviewerOrb({ state = 'idle', volume = 0, countdown = null }) {
  const reactive = state === 'listening' ? volume : state === 'speaking' ? 0.22 + volume * 0.28 : 0;
  const ringActive = Boolean(countdown?.active);

  return (
    <div
      className={`orb orb--${state}${ringActive ? ' orb--counting' : ''}`}
      style={{ '--v': reactive.toFixed(3) }}
    >
      <span className="orb__aura" aria-hidden="true" />

      <svg className="orb__ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="orb__ringTrack" cx="50" cy="50" r={RING_R} />
        <circle
          className="orb__ringFill"
          cx="50"
          cy="50"
          r={RING_R}
          style={{
            strokeDasharray: RING_LEN,
            strokeDashoffset: ringActive ? RING_LEN * countdown.progress : RING_LEN,
          }}
        />
      </svg>

      <span
        className="orb__body"
        role="img"
        aria-label={
          state === 'speaking'
            ? 'ผู้สัมภาษณ์กำลังถาม'
            : state === 'thinking'
              ? 'ผู้สัมภาษณ์กำลังประมวลผล'
              : state === 'listening'
                ? 'ผู้สัมภาษณ์กำลังฟังคุณ'
                : 'ผู้สัมภาษณ์รอคุณตอบ'
        }
      >
        <span className="orb__blob orb__blob--a" aria-hidden="true" />
        <span className="orb__blob orb__blob--b" aria-hidden="true" />
        <span className="orb__core" aria-hidden="true" />
        <span className="orb__gloss" aria-hidden="true" />
      </span>

      <span className="orb__pulse orb__pulse--1" aria-hidden="true" />
      <span className="orb__pulse orb__pulse--2" aria-hidden="true" />
      <span className="orb__pulse orb__pulse--3" aria-hidden="true" />

      {ringActive && <span className="orb__count">{countdown.seconds}</span>}
    </div>
  );
}
