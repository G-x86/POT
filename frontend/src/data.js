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

/* One brief per assignment, written to be read in about ten seconds: a one-line
   goal, a one-sentence problem, three short steps, two constraints and three
   scoring rows. `seed` is the dialogue the workspace opens with and `replies`
   the tutor's follow-up questions — both feed the cognitive graph. */
export const assignmentBriefs = {
  a0: {
    id: 'a0',
    code: 'A0',
    title: 'Complexity Warm-up',
    goal: 'ข้อมูลเพิ่ม 2 เท่า เวลาทำงานเพิ่มกี่เท่า',
    statement: 'โค้ดมีลูปซ้อนกัน 2 ชั้น ถ้าข้อมูลเพิ่มจาก 100 ตัว เป็น 200 ตัว เวลาทำงานเพิ่มขึ้นกี่เท่า',
    steps: ['นับรอบของลูปแต่ละชั้น', 'เขียนเป็นสูตรของ n', 'ลองแทน 100 กับ 200'],
    constraints: ['ข้อมูลไม่เกิน 1,000 ตัว', 'ตอบเป็นคำอธิบาย ไม่ต้องเขียนโค้ด'],
    rubric: [
      { label: 'ตอบถูก', weight: 50 },
      { label: 'อธิบายที่มา', weight: 30 },
      { label: 'ยกตัวอย่าง', weight: 20 },
    ],
    seed: [
      { id: 'a0m1', from: 'tutor', time: '09:40', text: 'ลูปชั้นนอกวนกี่รอบ แล้วชั้นในวนกี่รอบ?' },
    ],
    replies: [
      'ถ้าเอาสองชั้นคูณกัน ได้สูตรหน้าตาแบบไหน?',
      'ลองแทน n = 200 ดู ได้เท่าไร เทียบกับ n = 100 แล้วต่างกันกี่เท่า?',
      'ถ้าชั้นในวนแค่ครึ่งเดียว คำตอบเปลี่ยนไหม?',
    ],
  },

  a1: {
    id: 'a1',
    code: 'A1',
    title: 'Graph Traversal Trade-offs',
    goal: 'เลือกระหว่าง BFS กับ DFS ให้ถูก',
    statement: 'หาเส้นทางจากเมือง A ไปเมือง B ที่ผ่านเมืองน้อยที่สุด จะใช้ BFS หรือ DFS',
    steps: ['บอกว่าสองวิธีเดินต่างกันยังไง', 'เลือกวิธีที่ผ่านเมืองน้อยที่สุด', 'บอกว่าวิธีนั้นเปลืองอะไร'],
    constraints: ['เมืองไม่เกิน 50 เมือง', 'ตอบเป็นคำอธิบาย ไม่ต้องเขียนโค้ด'],
    rubric: [
      { label: 'เลือกถูก', weight: 40 },
      { label: 'เหตุผลชัด', weight: 40 },
      { label: 'บอกข้อเสีย', weight: 20 },
    ],
    seed: [
      { id: 'a1m1', from: 'tutor', time: '14:05', text: 'วิธีที่คุณเลือก เดินให้ครบรอบตัวก่อน หรือพุ่งลึกไปสุดทางก่อน?' },
      { id: 'a1m2', from: 'you', time: '14:07', text: 'BFS ครับ เดินให้ครบรอบตัวก่อน เลยเจอทางที่ผ่านเมืองน้อยที่สุดก่อน' },
    ],
    replies: [
      'ถ้ากราฟกว้างมาก BFS ต้องเก็บอะไรไว้บ้าง?',
      'มีกรณีไหนที่ DFS ดีกว่าไหม?',
      'ถ้าถนนแต่ละเส้นยาวไม่เท่ากัน คำตอบยังใช้ได้อยู่ไหม?',
    ],
  },

  a2: {
    id: 'a2',
    code: 'A2',
    title: 'Concurrent Task Scheduler',
    goal: 'ทำยังไงไม่ให้งานชิ้นเดียวถูกทำซ้ำสองรอบ',
    statement: 'มีคิวงาน 1 คิว มีคนทำงาน 4 คน ถ้าสองคนหยิบงานชิ้นเดียวกันพร้อมกัน จะกันยังไง',
    steps: ['หาจังหวะที่สองคนชนกัน', 'เสนอวิธีกันการชน', 'บอกข้อเสียของวิธีนั้น'],
    constraints: ['คิวเดียว คนทำงาน 4 คน', 'งาน 1 ชิ้น ทำได้แค่ครั้งเดียว'],
    rubric: [
      { label: 'กันงานซ้ำได้', weight: 40 },
      { label: 'อธิบายเหตุผล', weight: 35 },
      { label: 'บอกข้อเสีย', weight: 25 },
    ],
    seed: [
      {
        id: 'm1',
        from: 'tutor',
        time: '10:21',
        text: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?',
      },
      {
        id: 'm2',
        from: 'you',
        time: '10:22',
        text: 'เห็นชิ้นเดียวกันครับ เพราะยังไม่มีใครหยิบออก งานเลยถูกทำซ้ำ',
      },
      {
        id: 'm3',
        from: 'tutor',
        time: '10:24',
        text: 'ถ้าให้หยิบได้ทีละคน จะแก้ได้ไหม แล้วต้องแลกกับอะไร?',
      },
      {
        id: 'm4',
        from: 'you',
        time: '10:26',
        revision: true,
        text: 'แก้ได้ครับ แต่อีก 3 คนต้องรอ ผมเลยจะแบ่งคิวเป็นหลายช่อง แล้วล็อกทีละช่อง',
      },
    ],
    replies: [
      'แล้วจะแบ่งงานลงแต่ละช่องยังไง ไม่ให้ช่องไหนงานล้น?',
      'แบ่งเป็นหลายช่องแล้ว ต้องจ่ายอะไรเพิ่มบ้าง?',
      'ถ้างานพุ่งเข้ามา 10 เท่าในวินาทีเดียว ตรงไหนพังก่อน?',
    ],
  },

  a3: {
    id: 'a3',
    code: 'A3',
    title: 'Cache Eviction Policy',
    goal: 'แคชเต็มแล้ว จะทิ้งตัวไหนออก',
    statement: 'แคชมี 3 ช่อง แต่ข้อมูลเข้ามา 10 ตัว จะเลือกทิ้งตัวไหนก่อน และทำไม',
    steps: ['ไล่ด้วยมือว่าแคชเปลี่ยนยังไง', 'นับว่าเจอกี่ครั้ง พลาดกี่ครั้ง', 'บอกว่ากฎนี้พังตอนไหน'],
    constraints: ['แคชมี 3 ช่อง', 'ข้อมูลเข้ามาทีละตัว'],
    rubric: [
      { label: 'ไล่เคสถูก', weight: 40 },
      { label: 'เหตุผลชัด', weight: 35 },
      { label: 'บอกจุดพัง', weight: 25 },
    ],
    seed: [
      { id: 'a3m1', from: 'tutor', time: '16:12', text: 'ตอนแคชเต็มครั้งแรก คุณทิ้งตัวไหน แล้วใช้อะไรเป็นเกณฑ์?' },
      { id: 'a3m2', from: 'you', time: '16:14', text: 'ทิ้งตัวที่ไม่ได้ใช้นานที่สุดครับ เพราะน่าจะถูกเรียกอีกน้อยที่สุด' },
    ],
    replies: [
      'ถ้าข้อมูลถูกเรียกวนกัน 4 ตัว กฎของคุณจะเจอกี่ครั้ง?',
      'ถ้าเพิ่มเป็น 4 ช่อง ผลต่างกันมากไหม?',
      'ต้องเก็บอะไรเพิ่ม ถึงจะรู้ว่าตัวไหนถูกใช้ล่าสุด?',
    ],
  },

  a4: {
    id: 'a4',
    code: 'A4',
    title: 'Distributed Consensus Sketch',
    goal: 'เครื่อง 3 เครื่อง เลือกหัวหน้ายังไงไม่ให้พัง',
    statement: 'มีเซิร์ฟเวอร์ 3 เครื่อง ต้องเลือกหัวหน้า 1 เครื่อง ถ้ามี 1 เครื่องดับ ก็ต้องยังเลือกได้',
    steps: ['เสนอวิธีเลือกแบบง่ายที่สุด', 'สมมติว่ามี 1 เครื่องดับ', 'แก้วิธีให้รอด'],
    constraints: ['เซิร์ฟเวอร์ 3 เครื่อง', 'ดับได้ไม่เกิน 1 เครื่อง'],
    rubric: [
      { label: 'วิธีใช้ได้จริง', weight: 40 },
      { label: 'รับมือเครื่องดับ', weight: 40 },
      { label: 'อธิบายชัด', weight: 20 },
    ],
    seed: [
      {
        id: 'a4m1',
        from: 'tutor',
        time: '—',
        text: 'เริ่มแบบง่ายก่อน ให้ทั้ง 3 เครื่องโหวต ใครได้เสียงข้างมากเป็นหัวหน้า แบบนี้พังตรงไหนได้บ้าง?',
      },
    ],
    replies: [
      'ถ้าเครื่องที่ดับคือหัวหน้าเอง อีกสองเครื่องจะรู้ได้ยังไง?',
      'เสียงข้างมากของ 3 เครื่องคือกี่เสียง ทำไมต้องเป็นเลขนี้?',
      'ถ้าสองเครื่องคิดว่าตัวเองเป็นหัวหน้าพร้อมกัน จะกันยังไง?',
    ],
  },
};

export const briefList = Object.values(assignmentBriefs);

export const legend = [
  { kind: 'start', label: 'จุดเริ่มต้น' },
  { kind: 'friction', label: 'คำถามจาก AI' },
  { kind: 'resolution', label: 'คำตอบของคุณ' },
  { kind: 'planned', label: 'รอตอบ · โน้ตใหม่' },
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
