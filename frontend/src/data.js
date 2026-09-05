export const course = {
  code: 'CS211',
  name: 'Algorithm Design',
  options: [
    'CS211: Algorithm Design',
    'CS230: Operating Systems',
    'CS318: Distributed Systems',
  ],
};

export const student = { name: 'Nattapat S.', role: 'Student', initials: 'NS' };

export const assignment = {
  code: 'A2',
  title: 'Concurrent Task Scheduler',
  statement:
    'ออกแบบและพัฒนาระบบจัดตารางงาน (Scheduler) ที่รับงานเข้ามาและประมวลผลพร้อมกันได้ โดยต้องรองรับการเพิ่มงานใหม่แบบไดนามิก และหลีกเลี่ยงการเกิด Race Condition',
  constraints: [
    'งานสูงสุด 10⁵ งาน',
    'รองรับการเพิ่มงานแบบเรียลไทม์',
    'ต้อง Thread-Safe ทุกเส้นทาง',
    'เวลาตอบสนองต่อหนึ่งงานไม่เกิน 100ms',
  ],
  rubric: [
    { label: 'Correctness', weight: 40 },
    { label: 'Efficiency', weight: 30 },
    { label: 'Concurrency Handling', weight: 20 },
    { label: 'Explanation Quality', weight: 10 },
  ],
};

export const dialogue = [
  {
    id: 'm1',
    from: 'tutor',
    time: '10:21',
    text: 'ถ้า input มีขนาดเพิ่มขึ้นอีก 2 เท่า แต่ละขั้นตอนที่คุณวางไว้จะใช้เวลาเพิ่มขึ้นเท่าไร?',
  },
  {
    id: 'm2',
    from: 'you',
    time: '10:22',
    text: 'ผมคิดว่าไม่เท่าเดิมครับ เพราะจำนวนรอบการสแกนคิวของแต่ละ worker จะเพิ่มขึ้นตามงานที่เข้ามา',
  },
  {
    id: 'm3',
    from: 'tutor',
    time: '10:22',
    text: 'อะไรคือสาเหตุที่ทำให้จำนวนรอบการสแกนเพิ่มขึ้น?',
  },
  {
    id: 'm4',
    from: 'you',
    time: '10:23',
    text: 'เพราะงานถูกเพิ่มเข้ามาระหว่างที่ worker ยังทำงานค้างอยู่ ทำให้หลาย thread แย่งเข้าถึงคิวเดียวกัน',
  },
  {
    id: 'm5',
    from: 'tutor',
    time: '10:24',
    text: 'แล้วถ้าเราถอดการล็อก (lock) ออก จะช่วยได้หรือไม่ และต้องแลกกับอะไร?',
  },
  {
    id: 'm6',
    from: 'you',
    time: '10:26',
    revision: true,
    text: 'ถอดออกแล้วเร็วขึ้นก็จริง แต่จะเกิด Race Condition ทันที ผมเลยจะใช้ Fine-grained Lock ร่วมกับ Concurrent Data Structure แทนครับ',
  },
  {
    id: 'm7',
    from: 'tutor',
    time: '10:27',
    text: 'แนวคิดดีมาก ลองอธิบายต่อว่าคุณจะแบ่งโครงสร้างข้อมูลออกเป็นส่วนย่อยอย่างไร ให้ยัง Thread-Safe และไม่เสียประสิทธิภาพ',
  },
];

// Graph laid out on a 520 x 620 canvas, drawn as SVG then overlaid with HTML cards.
export const nodes = [
  {
    id: 1,
    kind: 'start',
    title: 'Initial Algorithm Idea',
    meta: 'Round 2 · 10:10 AM',
    x: 148,
    y: 18,
  },
  {
    id: 2,
    kind: 'start',
    title: 'Task Queue + Worker Pool',
    meta: 'Round 2 · 10:12 AM',
    x: 34,
    y: 132,
  },
  {
    id: 3,
    kind: 'friction',
    title: 'Concurrency Edge Case',
    note: 'Deterministic order? Shared resource?',
    meta: 'Round 2 · 10:15 AM',
    x: 282,
    y: 122,
    flag: true,
  },
  {
    id: 4,
    kind: 'resolution',
    title: 'Lock-Based Solution',
    note: 'Use Mutex around queue and shared state',
    meta: 'Round 2 · 10:18 AM',
    x: 44,
    y: 262,
  },
  {
    id: 5,
    kind: 'dead',
    title: 'Logic Loop (Deadlock)',
    note: 'Worker waits for a lock the queue never releases',
    meta: 'Round 2 · 10:20 AM',
    x: 288,
    y: 288,
    flag: true,
  },
  {
    id: 6,
    kind: 'resolution',
    title: 'Thread-Safe Solution',
    note: 'Concurrent Queue + Fine-grained Lock',
    meta: 'Round 2 · 10:25 AM',
    x: 46,
    y: 396,
    solved: true,
  },
  {
    id: 7,
    kind: 'planned',
    title: 'Performance Analysis',
    note: 'Coming next…',
    meta: '',
    x: 96,
    y: 520,
  },
];

export const edges = [
  { from: 1, to: 2, path: 'M 200 82 C 180 106 150 112 122 132', flow: true },
  { from: 1, to: 3, path: 'M 270 82 C 320 96 342 100 366 120', flow: true },
  { from: 2, to: 4, path: 'M 122 196 C 122 224 128 240 132 260', flow: true },
  { from: 3, to: 5, path: 'M 370 206 C 372 240 374 258 376 286', dashed: true },
  { from: 4, to: 6, path: 'M 132 346 C 132 366 133 380 134 394', flow: true },
  { from: 5, to: 6, path: 'M 286 330 C 240 340 208 382 224 432', dashed: true, ghost: true },
  { from: 6, to: 7, path: 'M 134 480 C 138 500 150 510 168 518', dashed: true },
];

export const legend = [
  { kind: 'start', label: 'Starting Point' },
  { kind: 'friction', label: 'Friction · Challenge' },
  { kind: 'resolution', label: 'Resolution' },
  { kind: 'dead', label: 'Dead End' },
  { kind: 'planned', label: 'Planned · Next' },
];

export const metrics = [
  { id: 'steps', label: 'Reasoning Steps', value: 12, icon: 'route' },
  { id: 'friction', label: 'Friction Resolved', value: 4, icon: 'shield' },
  { id: 'iter', label: 'Iterations', value: '2 / 3', icon: 'refresh' },
];

// Progress rail view: one entry per assignment in the course, newest last.
// `criteria` mirrors assignment.rubric so a graded row can show where the
// points actually landed; ungraded rows carry score: null.
export const assignments = [
  {
    id: 'a0',
    code: 'A0',
    title: 'Complexity Warm-up',
    status: 'graded',
    progress: 100,
    rounds: '2 / 2',
    steps: 9,
    friction: 3,
    updated: '3 สัปดาห์ที่แล้ว',
    due: '18 ส.ค.',
    score: 95,
    summary: 'อธิบาย Big-O ของ loop ซ้อนได้ครบ และไล่เคสที่ทำให้เป็น O(n log n) ได้เอง',
    criteria: [
      { label: 'Correctness', weight: 40, score: 39 },
      { label: 'Efficiency', weight: 30, score: 28 },
      { label: 'Concurrency Handling', weight: 20, score: 19 },
      { label: 'Explanation Quality', weight: 10, score: 9 },
    ],
  },
  {
    id: 'a1',
    code: 'A1',
    title: 'Graph Traversal Trade-offs',
    status: 'graded',
    progress: 100,
    rounds: '3 / 3',
    steps: 14,
    friction: 5,
    updated: '6 วันที่แล้ว',
    due: '29 ส.ค.',
    score: 88,
    summary: 'เลือก BFS ถูกจังหวะ แต่ยังอธิบายต้นทุนหน่วยความจำของ queue ได้ไม่ชัด',
    criteria: [
      { label: 'Correctness', weight: 40, score: 36 },
      { label: 'Efficiency', weight: 30, score: 26 },
      { label: 'Concurrency Handling', weight: 20, score: 17 },
      { label: 'Explanation Quality', weight: 10, score: 9 },
    ],
  },
  {
    id: 'a2',
    code: 'A2',
    title: 'Concurrent Task Scheduler',
    status: 'active',
    progress: 64,
    rounds: '2 / 3',
    steps: 12,
    friction: 4,
    updated: 'กำลังทำอยู่',
    due: '12 ก.ย.',
    score: null,
    summary: 'แก้ deadlock ได้แล้วด้วย fine-grained lock — เหลือรอบวิเคราะห์ประสิทธิภาพ',
    criteria: [
      { label: 'Correctness', weight: 40, score: null },
      { label: 'Efficiency', weight: 30, score: null },
      { label: 'Concurrency Handling', weight: 20, score: null },
      { label: 'Explanation Quality', weight: 10, score: null },
    ],
  },
  {
    id: 'a3',
    code: 'A3',
    title: 'Cache Eviction Policy',
    status: 'review',
    progress: 100,
    rounds: '3 / 3',
    steps: 16,
    friction: 6,
    updated: 'ส่งเมื่อ 2 วันก่อน',
    due: '5 ก.ย.',
    score: null,
    summary: 'ส่งครบทุกรอบแล้ว รอผู้สอนตรวจรายงาน PoT',
    criteria: [
      { label: 'Correctness', weight: 40, score: null },
      { label: 'Efficiency', weight: 30, score: null },
      { label: 'Concurrency Handling', weight: 20, score: null },
      { label: 'Explanation Quality', weight: 10, score: null },
    ],
  },
  {
    id: 'a4',
    code: 'A4',
    title: 'Distributed Consensus Sketch',
    status: 'todo',
    progress: 0,
    rounds: '0 / 3',
    steps: 0,
    friction: 0,
    updated: 'ยังไม่เริ่ม',
    due: '26 ก.ย.',
    score: null,
    summary: 'เปิดให้เริ่มได้หลังส่ง A3 — ยังไม่มีบทสนทนาในงานนี้',
    criteria: [
      { label: 'Correctness', weight: 40, score: null },
      { label: 'Efficiency', weight: 30, score: null },
      { label: 'Concurrency Handling', weight: 20, score: null },
      { label: 'Explanation Quality', weight: 10, score: null },
    ],
  },
];
