/* ==========================================================================
   Analytics data (/analytics)

   One cohort, one term. Every number here has to agree with what the rest of
   the app already claims: 150 enrolled / 142 submitted, depth 74 (+8%),
   2.4 avg iterations, 72% resolution, 68% stuck on Concurrency, and the
   24 / 91 / 27 triage split from the Cohort Dashboard.

   Assignments are ordered by DUE DATE, not by code — A3 closed before A2,
   which is what the assignment library already says.
   ========================================================================== */

export const cohort = {
  course: 'CS211 · Algorithm Design',
  term: 'ภาคต้น 2568',
  enrolled: 150,
  submitted: 142,
  current: 'A2 · Concurrent Task Scheduler',
};

/* Scope filters — one row, above every chart. */
export const scopeOptions = [
  { id: 'all', label: 'ทั้งเทอม', hint: 'A0 – A2' },
  { id: 'a2', label: 'A2 (ปัจจุบัน)', hint: 'Concurrent Scheduler' },
  { id: 'a3', label: 'A3', hint: 'Cache Eviction' },
  { id: 'a1', label: 'A1', hint: 'Graph Traversal' },
];

export const segmentOptions = [
  { id: 'all', label: 'ทั้งห้อง', n: 142 },
  { id: 'green', label: 'Green Pass', n: 24 },
  { id: 'growth', label: 'Growth', n: 91 },
  { id: 'flagged', label: 'Flagged', n: 27 },
];

/* ===== 1. Headline KPIs ===== */
export const kpis = [
  {
    id: 'depth',
    label: 'Cognitive Depth เฉลี่ย',
    value: 74,
    unit: '/ 100',
    delta: 8,
    deltaLabel: 'จากงานก่อนหน้า',
    tone: 'brand',
    icon: 'brain',
    spark: [61, 66, 68, 74],
    note: 'วัดจากความลึกของเหตุผล ไม่ใช่ความถูกของคำตอบ',
  },
  {
    id: 'resolution',
    label: 'Resolution Rate',
    value: 72,
    unit: '%',
    delta: 10,
    deltaLabel: 'จุดสะดุดที่นักศึกษาแก้ได้เอง',
    tone: 'green',
    icon: 'check',
    spark: [55, 61, 65, 72],
    note: '327 friction points · แก้ได้เอง 235 จุด',
  },
  {
    id: 'iterations',
    label: 'Iterations เฉลี่ย',
    value: 2.4,
    unit: 'รอบ',
    delta: 12,
    deltaLabel: 'ยอมกลับไปแก้งานตัวเองมากขึ้น',
    tone: 'blue',
    icon: 'refresh',
    spark: [1.6, 1.9, 2.1, 2.4],
    note: 'รอบที่นำไปสู่การเปลี่ยนแนวคิดจริง 1.7 รอบ',
  },
  {
    id: 'integrity',
    label: 'Integrity Flags',
    value: 27,
    unit: 'คน',
    delta: -4,
    deltaLabel: 'ลดลงจากงานก่อนหน้า',
    tone: 'red',
    icon: 'flag',
    spark: [38, 34, 31, 27],
    note: '19% ของผู้ส่ง · ส่วนใหญ่มาจาก paste-detect',
  },
];

/* ===== 2. Depth trend — cohort average with a p25–p75 band ===== */
export const depthTrend = {
  points: [
    { code: 'A0', label: 'Complexity Warm-up', due: '18 ส.ค.', avg: 61, p25: 48, p75: 74, n: 148 },
    { code: 'A1', label: 'Graph Traversal', due: '29 ส.ค.', avg: 66, p25: 52, p75: 79, n: 145 },
    { code: 'A3', label: 'Cache Eviction', due: '5 ก.ย.', avg: 68, p25: 53, p75: 82, n: 143 },
    { code: 'A2', label: 'Concurrent Scheduler', due: '12 ก.ย.', avg: 74, p25: 60, p75: 87, n: 142 },
  ],
  target: 70,
};

/* ===== 3. Depth distribution — 10-point bins, banded by triage ===== */
export const depthBins = [
  { from: 20, to: 29, n: 4, band: 'flagged' },
  { from: 30, to: 39, n: 9, band: 'flagged' },
  { from: 40, to: 49, n: 14, band: 'flagged' },
  { from: 50, to: 59, n: 22, band: 'growth' },
  { from: 60, to: 69, n: 31, band: 'growth' },
  { from: 70, to: 79, n: 25, band: 'growth' },
  { from: 80, to: 89, n: 24, band: 'green' },
  { from: 90, to: 100, n: 13, band: 'green' },
];

export const bandMeta = {
  flagged: { label: 'Flagged', color: '#E5484D', n: 27 },
  growth: { label: 'Growth', color: '#FF6B11', n: 91 },
  green: { label: 'Green Pass', color: '#0E9F6B', n: 24 },
};

/* ===== 4. Concept × assignment friction heatmap =====
   value = % ของห้องที่สะดุดกับแนวคิดนั้นในงานนั้น (0 = ยังไม่เจอแนวคิดนี้) */
export const conceptCols = ['A0', 'A1', 'A3', 'A2'];
export const conceptRows = [
  { concept: 'Concurrency', values: [12, 21, 34, 68], mastery: 32 },
  { concept: 'Synchronization', values: [0, 14, 22, 41], mastery: 48 },
  { concept: 'Deadlock', values: [0, 6, 11, 29], mastery: 55 },
  { concept: 'Memory / Cache', values: [8, 17, 46, 18], mastery: 64 },
  { concept: 'Complexity (Big-O)', values: [44, 26, 15, 11], mastery: 81 },
  { concept: 'Graph Traversal', values: [6, 38, 12, 7], mastery: 86 },
];

/* ===== 5. Rubric criteria — คะแนนเฉลี่ยคิดเป็น % ของน้ำหนักเต็ม ===== */
export const rubricBars = [
  { label: 'Correctness', weight: 40, now: 84, prev: 80 },
  { label: 'Efficiency', weight: 30, now: 71, prev: 69 },
  { label: 'Concurrency Handling', weight: 20, now: 52, prev: 58 },
  { label: 'Explanation Quality', weight: 10, now: 88, prev: 79 },
];

/* ===== 6. Reasoning funnel — ordered stages, so an ordinal ramp is correct ===== */
export const funnel = [
  { stage: 'เริ่มวางแนวคิด', n: 142, hint: 'ทุกคนที่ส่งงาน' },
  { stage: 'เจอจุดสะดุด', n: 131, hint: 'ระบบตรวจพบ friction อย่างน้อย 1 จุด' },
  { stage: 'แก้แนวคิดเอง', n: 104, hint: 'มีการ revise หลังถูกถามนำ' },
  { stage: 'อธิบายเหตุผลได้', n: 86, hint: 'อธิบาย trade-off ได้ครบ' },
  { stage: 'ต่อยอดเองได้', n: 41, hint: 'ยกเคสใหม่เองโดยไม่ถูกถามนำ' },
];

/* ===== 7. Question effectiveness =====
   4 categorical hues, checked with the dataviz validator (all pairs pass). */
export const questionTypes = [
  { id: 'socratic', label: 'Socratic', color: '#F0531C', asked: 512, breakthrough: 41 },
  { id: 'edge', label: 'Edge Case', color: '#2563EB', asked: 268, breakthrough: 57 },
  { id: 'reflect', label: 'Reflect', color: '#0E9F6B', asked: 301, breakthrough: 33 },
  { id: 'concept', label: 'Concept', color: '#7C3AED', asked: 167, breakthrough: 24 },
];

export const topQuestions = [
  { text: 'ถ้าถอด lock ออก จะเร็วขึ้นจริงไหม และต้องแลกกับอะไร?', type: 'edge', asked: 118, rate: 64 },
  { text: 'อะไรคือสมมติฐานที่คุณยังไม่ได้ตรวจสอบในแนวทางนี้?', type: 'socratic', asked: 143, rate: 52 },
  { text: 'มีเคสไหนที่วิธีของคุณพัง ทั้งที่ผลลัพธ์ยังดูถูกต้อง?', type: 'edge', asked: 96, rate: 49 },
  { text: 'เทียบกับรอบก่อน อะไรคือหลักฐานที่ทำให้คุณเปลี่ยนใจ?', type: 'reflect', asked: 121, rate: 38 },
  { text: 'ถ้า input โตขึ้น 2 เท่า แต่ละขั้นตอนใช้เวลาเพิ่มเท่าไร?', type: 'concept', asked: 88, rate: 27 },
];

/* ===== 8. Engagement — เวลาที่ห้องนี้คิดจริง ===== */
export const activityHours = [
  { h: '00', v: 18 }, { h: '02', v: 9 }, { h: '04', v: 3 }, { h: '06', v: 5 },
  { h: '08', v: 22 }, { h: '10', v: 41 }, { h: '12', v: 33 }, { h: '14', v: 47 },
  { h: '16', v: 39 }, { h: '18', v: 52 }, { h: '20', v: 78 }, { h: '22', v: 96 },
];

export const timing = [
  { k: 'ส่งล่วงหน้ามากกว่า 24 ชม.', v: 38, depth: 79 },
  { k: 'ส่งภายในวันสุดท้าย', v: 61, depth: 68 },
  { k: 'ส่งใน 2 ชม. สุดท้าย', v: 43, depth: 46 },
];

/* ===== 9. Movers — ใครขยับขึ้น / ลงมากที่สุด ===== */
export const movers = {
  up: [
    { name: 'Suppakit J.', id: 'B6501120', from: 52, to: 78, note: '4 iterations · แก้ deadlock ได้เอง' },
    { name: 'Natcha P.', id: 'B6501142', from: 49, to: 76, note: 'อธิบาย trade-off ได้ชัดขึ้นมาก' },
    { name: 'Teeradon M.', id: 'B6501177', from: 44, to: 71, note: 'เลิกเดา เริ่มไล่เคสเอง' },
  ],
  down: [
    { name: 'Pimnara L.', id: 'B6501033', from: 63, to: 28, note: 'Paste detected · ไม่มีรอบแก้' },
    { name: 'Worachai R.', id: 'B6501008', from: 58, to: 32, note: 'Paste detected · Concurrency' },
    { name: 'Chanon K.', id: 'B6501045', from: 61, to: 35, note: 'Logic ไม่เปลี่ยนข้ามรอบ' },
  ],
};

/* ===== 10. สรุปที่อ่านจบใน 10 วินาที ===== */
export const takeaways = [
  {
    tone: 'good',
    title: 'ห้องคิดลึกขึ้นจริง ไม่ใช่แค่คะแนนดีขึ้น',
    body: 'Depth เฉลี่ยขึ้นจาก 68 เป็น 74 พร้อมกับ iterations ที่เพิ่มเป็น 2.4 รอบ แปลว่านักศึกษายอมกลับไปแก้แนวคิดตัวเองมากขึ้น ไม่ได้แค่ตอบให้ผ่าน',
    metric: '+8% depth · +12% iterations',
  },
  {
    tone: 'warn',
    title: 'Concurrency คือคอขวดเดียวที่ยังไม่ขยับ',
    body: '68% ของห้องสะดุดที่แนวคิดเดิม และเป็นเกณฑ์เดียวใน rubric ที่คะแนนลดลง (58% เหลือ 52%) ทั้งที่เกณฑ์อื่นดีขึ้นหมด',
    metric: '68% ของห้อง · rubric −6 จุด',
  },
  {
    tone: 'bad',
    title: '43 คนส่งใน 2 ชั่วโมงสุดท้าย และเป็นกลุ่มที่ถูก flag มากที่สุด',
    body: 'กลุ่มที่ส่งกระชั้นมี depth เฉลี่ย 46 เทียบกับ 79 ของกลุ่มที่ส่งล่วงหน้า — เลื่อน deadline ช่วยไม่ได้เท่าการบังคับส่งรอบแรกกลางทาง',
    metric: 'depth 46 เทียบกับ 79',
  },
  {
    tone: 'info',
    title: 'คำถามแบบ Edge Case คุ้มที่สุดต่อการถามหนึ่งครั้ง',
    body: 'ถามน้อยที่สุด (268 ครั้ง) แต่ทำให้เกิด breakthrough 57% ขณะที่ Socratic ถาม 512 ครั้งได้ 41% — คุ้มที่จะเพิ่มสัดส่วน Edge Case ในงานหน้า',
    metric: 'breakthrough 57%',
  },
];

/* ===== 11. ทำอะไรต่อ ===== */
export const actions = [
  { label: 'เพิ่มคำถาม Edge Case เรื่อง shared resource ใน A4', to: '/assignments', impact: 'สูง' },
  { label: 'ส่ง Remedial Quest ให้ 27 คนในกลุ่ม Flagged', to: '/dashboard', impact: 'สูง' },
  { label: 'ปรับน้ำหนัก Concurrency Handling ใน rubric รอบหน้า', to: '/rubric', impact: 'กลาง' },
  { label: 'ตั้ง checkpoint บังคับส่งรอบแรกก่อน deadline 3 วัน', to: '/assignments', impact: 'กลาง' },
];
