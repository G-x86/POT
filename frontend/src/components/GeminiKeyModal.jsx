import React, { useCallback, useEffect, useState } from 'react';
import { getLocalGeminiKey } from '../lib/apiClient.js';
import { getAiStatus, saveAiConfig, testAiConnection } from '../lib/potApi.js';
import { IconCheck, IconAlert, IconSpark } from './PotIcons.jsx';

const MODEL_OPTIONS = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-4-argon',
];

export default function GeminiKeyModal({ open, onClose, isInstructor = false, onSaved }) {
  const [status, setStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [model, setModel] = useState('gemini-4-hydrogen');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await getAiStatus();
      setStatus(res);
      if (res?.model) setModel(res.model);
    } catch {
      setStatus(null);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    setTestResult(null);
    setFeedback(null);
    setApiKey(getLocalGeminiKey());
    void loadStatus();

    const onEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, loadStatus, onClose]);

  if (!open) return null;

  const notifyAiUpdated = () => {
    window.dispatchEvent(new Event('pot:ai-updated'));
    onSaved?.();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setFeedback(null);
    try {
      const payload = { model };
      if (apiKey.trim()) payload.apiKey = apiKey.trim();
      const res = await testAiConnection(payload);
      setTestResult(res);
    } catch (err) {
      setTestResult({ ok: false, error: err?.message || 'เชื่อมต่อไม่สำเร็จ' });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveBrowser = () => {
    const trimmed = apiKey.trim();
    try {
      if (trimmed) window.localStorage.setItem('pot.gemini.key', trimmed);
      else window.localStorage.removeItem('pot.gemini.key');
    } catch {
      /* ignore storage errors */
    }
    setFeedback({
      tone: 'ok',
      text: trimmed
        ? 'บันทึก Gemini API Key ในเบราว์เซอร์นี้แล้ว (จะส่งเป็น x-gemini-key อัตโนมัติ)'
        : 'ล้าง Gemini API Key จากเบราว์เซอร์นี้แล้ว',
    });
    notifyAiUpdated();
    void loadStatus();
  };

  const handleSaveServer = async () => {
    if (!isInstructor) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await saveAiConfig({ apiKey: apiKey.trim(), model });
      setStatus(res);
      setFeedback({
        tone: 'ok',
        text: apiKey.trim()
          ? `บันทึกค่าโมเดล ${model} และ API Key ลงระบบเซิร์ฟเวอร์แล้ว`
          : `อัปเดตโมเดล ${model} และล้าง Server Key แล้ว`,
      });
      notifyAiUpdated();
    } catch (err) {
      setFeedback({ tone: 'error', text: err?.message || 'บันทึกการตั้งค่าระบบไม่สำเร็จ' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่า Gemini AI"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(520px, 100%)',
          borderRadius: 'var(--r-xl, 20px)',
          border: '1px solid var(--line)',
          background: 'var(--surface)',
          boxShadow: 'var(--sh-3)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                display: 'grid',
                placeItems: 'center',
                background: 'var(--brand-tint)',
                color: 'var(--brand)',
              }}
            >
              <IconSpark size={17} />
            </span>
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--ink)' }}>
                ตั้งค่า Gemini Socratic AI
              </h3>
              <p style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                เชื่อมต่อ Gemini จริงหรือเลือกใช้โหมด Local Fallback
              </p>
            </div>
          </div>
          <button type="button" className="pot-ghost-btn" onClick={onClose}>
            ปิด
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '9px 12px',
            borderRadius: 'var(--r-md, 11px)',
            border: '1px solid var(--line)',
            background: status?.configured ? 'var(--resolution-tint)' : 'var(--surface-2)',
            fontSize: 12.5,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: status?.configured ? 'var(--resolution)' : 'var(--friction)',
              }}
            />
            {statusLoading
              ? 'กำลังตรวจสอบสถานะ AI…'
              : status?.configured
                ? `Gemini Live · ${status.model || model}`
                : 'Local Fallback (ยังไม่ได้ตั้งค่า API Key)'}
          </span>
          {status?.configured && (
            <span style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>
              {status.source ? `${status.source}` : ''}
              {status.maskedKey ? ` · ${status.maskedKey}` : ''}
            </span>
          )}
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span style={{ fontWeight: 600, color: 'var(--ink-2)' }}>โมเดล Gemini</span>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            style={{
              height: 38,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--line)',
              background: 'var(--surface-2)',
              fontSize: 13,
            }}
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span style={{ fontWeight: 600, color: 'var(--ink-2)' }}>Gemini API Key</span>
          <div style={{ display: 'flex', gap: 7 }}>
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={status?.maskedKey ? `คงคีย์เดิม (${status.maskedKey}) หรือวางคีย์ใหม่` : 'AIza...'}
              autoComplete="off"
              style={{
                flex: 1,
                height: 38,
                padding: '0 11px',
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: 'var(--surface-2)',
                fontSize: 13,
              }}
            />
            <button
              type="button"
              className="pot-ghost-btn"
              onClick={() => setShowKey((v) => !v)}
              style={{ padding: '0 11px', fontSize: 12 }}
            >
              {showKey ? 'ซ่อน' : 'แสดง'}
            </button>
          </div>
          <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>
            ลำดับความสำคัญ: Key ในเบราว์เซอร์ (x-gemini-key) → Key ของ Server → Environment Variable
          </span>
        </label>

        {testResult && (
          <div
            role="status"
            style={{
              padding: '9px 11px',
              borderRadius: 10,
              border: `1px solid ${testResult.ok ? '#bfe6d3' : '#f6cdcc'}`,
              background: testResult.ok ? 'var(--resolution-tint)' : 'var(--dead-tint)',
              color: testResult.ok ? '#116241' : '#a8272c',
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              {testResult.ok ? <IconCheck size={14} /> : <IconAlert size={14} />}
              {testResult.ok
                ? `เชื่อมต่อสำเร็จ (${testResult.model || model} · ${testResult.latencyMs ?? 0}ms)`
                : 'ทดสอบการเชื่อมต่อไม่ผ่าน'}
            </div>
            {(testResult.preview || testResult.error) && (
              <p style={{ marginTop: 4 }}>{testResult.preview || testResult.error}</p>
            )}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            style={{
              padding: '8px 11px',
              borderRadius: 10,
              border: `1px solid ${feedback.tone === 'ok' ? '#bfe6d3' : '#f6cdcc'}`,
              background: feedback.tone === 'ok' ? 'var(--resolution-tint)' : 'var(--dead-tint)',
              color: feedback.tone === 'ok' ? '#116241' : '#a8272c',
              fontSize: 12,
            }}
          >
            {feedback.text}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', paddingTop: 4 }}>
          <button
            type="button"
            className="pot-ghost-btn"
            onClick={handleTest}
            disabled={testing || saving}
          >
            {testing ? 'กำลังทดสอบ…' : 'ทดสอบการเชื่อมต่อ'}
          </button>

          <button
            type="button"
            className="pot-ghost-btn"
            onClick={handleSaveBrowser}
            disabled={testing || saving}
            style={
              !isInstructor
                ? { background: 'var(--brand)', color: '#fff', borderColor: 'var(--brand)' }
                : undefined
            }
          >
            บันทึกในเบราว์เซอร์นี้
          </button>

          {isInstructor && (
            <button
              type="button"
              className="pot-ghost-btn"
              onClick={handleSaveServer}
              disabled={testing || saving}
              style={{
                background: 'var(--brand)',
                color: '#fff',
                borderColor: 'var(--brand)',
              }}
            >
              {saving ? 'กำลังบันทึก…' : 'บันทึกสำหรับทั้งระบบ (Server)'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
