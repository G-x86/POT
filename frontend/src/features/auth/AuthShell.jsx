import React from 'react';
import './Auth.css';

function BrandMark() {
  return (
    <span className="auth-brand__mark" aria-hidden="true">
      <svg viewBox="0 0 44 44">
        <rect width="44" height="44" rx="13" fill="var(--auth-orange)" />
        <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11 14 26h16L22 11Z" />
          <path d="M12 31h20" />
          <path d="M15 35h14" />
        </g>
      </svg>
    </span>
  );
}

function ReasoningPath() {
  return (
    <div className="auth-path" aria-hidden="true">
      <svg className="auth-path__art" viewBox="0 0 440 190" role="presentation">
        <path
          className="auth-path__line"
          d="M28 120 C 92 118, 118 54, 196 66 S 300 142, 408 84"
        />
        <g className="auth-node auth-node--1">
          <circle cx="28" cy="120" r="13" />
          <circle cx="28" cy="120" r="4.5" />
        </g>
        <g className="auth-node auth-node--2">
          <circle cx="196" cy="66" r="13" />
          <circle cx="196" cy="66" r="4.5" />
        </g>
        <g className="auth-node auth-node--3">
          <circle cx="408" cy="84" r="13" />
          <circle cx="408" cy="84" r="4.5" />
        </g>
      </svg>
      <div className="auth-path__labels">
        <span>คำถาม</span>
        <span>จุดสะดุด</span>
        <span>ความเข้าใจ</span>
      </div>
    </div>
  );
}

export default function AuthShell({ mode = 'login', note, headline, sub, children }) {
  const isRegister = mode === 'register';

  return (
    <main className={`auth-page auth-page--${mode}`}>
      <div className="auth-glow" aria-hidden="true" />

      <header className="auth-brand">
        <BrandMark />
        <span className="auth-brand__text">
          <strong>PoT</strong>
          <small>Perplexity of Things</small>
        </span>
      </header>

      <section className="auth-story">
        <p className="auth-note">{note}</p>
        <h1>{headline}</h1>
        <p className="auth-sub">{sub}</p>        <ReasoningPath />
        <p className="auth-footnote">เรียนรู้จากคำถาม ไม่ใช่คำตอบ</p>
      </section>

      <section className="auth-panel" aria-label={isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}>
        <div className="auth-sheet">
          <div className="auth-sheet__tab">{isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</div>
          <div className="auth-sheet__head">
            <h2>{isRegister ? 'สร้างบัญชี' : 'เข้าสู่ระบบ'}</h2>
            <p>{isRegister ? 'เริ่มจากคำถามแรกของคุณ' : 'กลับมาต่อจากความคิดเดิม'}</p>
          </div>
          {children}
          <div className="auth-sheet__seal" aria-hidden="true">
            <strong>PoT</strong>
            <span>proof of thought</span>
          </div>
        </div>
      </section>
    </main>
  );
}
