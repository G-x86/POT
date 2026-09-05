/**
 * Mock คำถาม AI สัมภาษณ์ — ใช้แทน GET /api/interview/questions จนกว่า backend จะเสร็จ
 * ทุกข้อมี id, text (ไทย), hint, category
 */
export const MOCK_QUESTIONS = [
  {
    id: 'q1',
    text: 'แนะนำตัวเองสั้นๆ และเล่าว่าทำไมถึงอยากมาร่วม SUT Hackathon 2026 ?',
    hint: 'ชื่อ / สาขา / แรงบันดาลใจ 30 วิ',
    category: 'intro',
    followUp: 'เยี่ยม! อยากรู้ว่าอะไรคือปัญหาที่อยากแก้ด้วย AI มากที่สุด?',
  },
  {
    id: 'q2',
    text: 'ถ้าให้คุณสร้าง AI แก้ปัญหาหนึ่งอย่างในชีวิตประจำวัน คุณจะสร้างอะไร? เพราะอะไร?',
    hint: 'เล่า problem → solution → impact',
    category: 'ideation',
    followUp: null,
  },
  {
    id: 'q3',
    text: 'เล่าประสบการณ์ทำงานเป็นทีมที่ยากที่สุด และคุณแก้มันยังไง?',
    hint: 'ใช้ STAR: Situation / Task / Action / Result',
    category: 'teamwork',
    followUp: null,
  },
  {
    id: 'q4',
    text: 'สมมติ prototype ของคุณเจ๊งกลางเดโม่ 5 นาทีก่อนพรีเซนต์ คุณจะทำยังไง?',
    hint: 'คิดเร็ว / สื่อสาร / แผนสำรอง',
    category: 'pressure',
    followUp: null,
  },
  {
    id: 'q5',
    text: 'อธิบายไอเดียของคุณให้เด็ก ม.6 เข้าใจใน 30 วินาที',
    hint: 'ห้ามศัพท์เทคนิคเยอะ',
    category: 'pitch',
    followUp: null,
  },
  {
    id: 'q6',
    text: 'ถ้า AI ของคุณต้องแลกมาด้วยการลดความเป็นส่วนตัวบางส่วน คุณจะตัดสินใจยังไง?',
    hint: 'จริยธรรม / trade-off',
    category: 'ethics',
    followUp: null,
  },
  {
    id: 'q7',
    text: 'สุดท้าย — อะไรคือสิ่งที่คุณอยากให้กรรมการจำคุณได้มากที่สุดหลังจบสัมภาษณ์นี้?',
    hint: 'ปิดจบให้คม',
    category: 'closing',
    followUp: null,
  },
];

export async function fetchMockQuestions({ signal } = {}) {
  await new Promise((r, rej) => {
    const t = setTimeout(r, 480);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      rej(Object.assign(new Error('aborted'), { code: 'ABORTED' }));
    });
  });
  return { success: true, questions: MOCK_QUESTIONS };
}

export async function postMockAnalyze(payload, { signal } = {}) {
  // จำลอง backend วิเคราะห์ frame+audio แล้วส่งคำถามถัดไปกลับมา
  await new Promise((r, rej) => {
    const t = setTimeout(r, 600 + Math.random() * 400);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      rej(Object.assign(new Error('aborted'), { code: 'ABORTED' }));
    });
  });
  return {
    success: true,
    received: {
      modelId: payload.modelId,
      questionId: payload.questionId,
      frameSize: payload.frame?.size ?? 0,
      audioSize: payload.audioChunk?.size ?? 0,
      ts: payload.ts,
    },
    nextHint: 'บันทึกแล้ว — ไปข้อต่อไป',
  };
}
