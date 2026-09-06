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

/* One brief per assignment. Kept deliberately short: a one-line goal, a plain
   problem statement, three "what to do" steps, and a rubric with three rows —
   enough for a student to start without reading a spec. `seed` is the dialogue
   the workspace opens with, `replies` the tutor's follow-up questions. */
export const assignmentBriefs = {
  a0: {
    id: 'a0',
    code: 'A0',
    title: 'Complexity Warm-up',
    goal: 'อ่านลูปให้ออกว่า ถ้าข้อมูลเพิ่ม เวลาทำงานจะเพิ่มตามเท่าไร',
    statement:
      'มีโค้ดที่วนลูปซ้อนกัน 2 ชั้น ให้ตอบว่าถ้าข้อมูลเพิ่มจาก 100 ตัว เป็น 200 ตัว เวลาทำงานจะเพิ่มขึ้นกี่เท่า พร้อมบอกเหตุผล',
    steps: [
      'นับว่าลูปแต่ละชั้นวนกี่รอบ',
      'เขียนจำนวนรอบทั้งหมดเป็นสูตรของ n',
      'แทน n = 100 กับ n = 200 แล้วเทียบกัน',
    ],
    constraints: ['ข้อมูลไม่เกิน 1,000 ตัว', 'ตอบเป็นคำอธิบาย ไม่ต้องส่งโค้ด'],
    rubric: [
      { label: 'ตอบถูก', weight: 50 },
      { label: 'อธิบายที่มา', weight: 30 },
      { label: 'ยกตัวอย่างประกอบ', weight: 20 },
    ],
    seed: [
      {
        id: 'a0m1',
        from: 'tutor',
        time: '09:40',
        text: 'ลูปชั้นนอกวนกี่รอบ และลูปชั้นในวนกี่รอบต่อหนึ่งรอบของชั้นนอก?',
      },
    ],
    replies: [
      'ถ้าคูณจำนวนรอบของสองชั้นเข้าด้วยกัน จะได้สูตรหน้าตาแบบไหน?',
      'ลองแทน n = 200 ในสูตรนั้นดู ได้ตัวเลขเท่าไร เทียบกับ n = 100 แล้วต่างกันกี่เท่า?',
      'ถ้าลูปชั้นในวนแค่ครึ่งเดียว คำตอบจะเปลี่ยนไปไหม เพราะอะไร?',
    ],
  },

  a1: {
    id: 'a1',
    code: 'A1',
    title: 'Graph Traversal Trade-offs',
    goal: 'เลือกให้ถูกว่าโจทย์นี้ควรเดินกราฟด้วย BFS หรือ DFS',
    statement:
      'มีแผนที่เมืองเป็นกราฟ ต้องหาเส้นทางจากเมือง A ไปเมือง B ที่ผ่านเมืองน้อยที่สุด ให้เลือกว่าจะใช้ BFS หรือ DFS แล้วบอกเหตุผล',
    steps: [
      'บอกว่า BFS กับ DFS เดินต่างกันอย่างไร',
      'เลือกวิธีที่ตอบโจทย์ “ผ่านเมืองน้อยที่สุด”',
      'บอกว่าวิธีที่เลือกกินหน่วยความจำมากขึ้นตรงไหน',
    ],
    constraints: ['เมืองไม่เกิน 50 เมือง', 'ถนนเดินได้สองทาง', 'อธิบายเป็นภาษาคน ไม่ต้องส่งโค้ด'],
    rubric: [
      { label: 'เลือกวิธีถูก', weight: 40 },
      { label: 'เหตุผลชัดเจน', weight: 40 },
      { label: 'บอกข้อแลกเปลี่ยนได้', weight: 20 },
    ],
    seed: [
      {
        id: 'a1m1',
        from: 'tutor',
        time: '14:05',
        text: 'ถ้าเริ่มเดินจากเมือง A วิธีที่คุณเลือกจะไปถึงเมืองที่อยู่ห่าง 1 ก้าวก่อน หรือเดินลึกไปสุดทางก่อน?',
      },
      {
        id: 'a1m2',
        from: 'you',
        time: '14:07',
        text: 'BFS จะไปถึงเมืองที่ห่าง 1 ก้าวให้ครบก่อนครับ เลยเจอเส้นทางที่ผ่านเมืองน้อยที่สุดก่อน',
      },
    ],
    replies: [
      'ดีมาก แล้วถ้ากราฟกว้างมาก ๆ BFS ต้องเก็บอะไรไว้ในคิวบ้าง?',
      'มีกรณีไหนไหมที่ DFS จะดีกว่าในโจทย์นี้?',
      'ถ้าถนนแต่ละเส้นมีระยะทางไม่เท่ากัน คำตอบของคุณยังใช้ได้อยู่ไหม?',
    ],
  },

  a2: {
    id: 'a2',
    code: 'A2',
    title: 'Concurrent Task Scheduler',
    goal: 'ทำให้งานหลายชิ้นถูกหยิบไปทำพร้อมกันได้ โดยไม่มีงานไหนถูกทำซ้ำ',
    statement:
      'มีคิวงาน 1 คิว และมี worker 4 ตัวคอยหยิบงานไปทำ ให้ออกแบบว่าจะกันอย่างไรไม่ให้ worker สองตัวหยิบงานชิ้นเดียวกันไปทำพร้อมกัน',
    steps: [
      'วาดว่างานเดินจากคิวไปถึง worker อย่างไร',
      'หาจังหวะที่ worker สองตัวจะชนกัน',
      'เสนอวิธีกันการชน แล้วบอกข้อเสียของวิธีนั้น',
    ],
    constraints: [
      'worker 4 ตัว ใช้คิวเดียวกัน',
      'งานหนึ่งชิ้นต้องถูกทำแค่ครั้งเดียว',
      'เพิ่มงานใหม่เข้าคิวระหว่างทางได้',
    ],
    rubric: [
      { label: 'กันงานซ้ำได้จริง', weight: 40 },
      { label: 'อธิบายจังหวะที่ชนกัน', weight: 35 },
      { label: 'บอกข้อแลกเปลี่ยน', weight: 25 },
    ],
    seed: [
      {
        id: 'm1',
        from: 'tutor',
        time: '10:21',
        text: 'ถ้า worker สองตัวมองคิวพร้อมกันในวินาทีเดียวกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?',
      },
      {
        id: 'm2',
        from: 'you',
        time: '10:22',
        text: 'เห็นชิ้นเดียวกันครับ เพราะยังไม่มีใครหยิบออกไป งานเลยถูกทำซ้ำสองรอบ',
      },
      {
        id: 'm3',
        from: 'tutor',
        time: '10:24',
        text: 'แล้วถ้าใส่ล็อกให้หยิบได้ทีละตัว จะแก้ปัญหาได้ไหม และต้องแลกกับอะไร?',
      },
      {
        id: 'm4',
        from: 'you',
        time: '10:26',
        revision: true,
        text: 'แก้ได้ครับ แต่ worker อีก 3 ตัวต้องรอ ผมเลยจะแบ่งคิวเป็นหลายช่องแล้วล็อกทีละช่องแทน',
      },
      {
        id: 'm5',
        from: 'tutor',
        time: '10:27',
        text: 'แนวคิดดีมาก ลองอธิบายต่อว่าจะแบ่งงานลงแต่ละช่องอย่างไร ไม่ให้ช่องใดช่องหนึ่งงานล้น',
      },
    ],
    replies: [
      'ลองไล่ดูว่าถ้า worker สองตัวหยิบงานเดียวกันพร้อมกัน ระบบจะรู้ได้อย่างไรว่าใครได้งานนั้นไป?',
      'ถ้าแบ่งคิวออกเป็นหลายช่อง ต้นทุนที่เพิ่มขึ้นคืออะไร และคุ้มกับที่ได้มาไหม?',
      'สมมติว่างานพุ่งเข้ามา 10 เท่าในหนึ่งวินาที ส่วนไหนของระบบจะพังก่อน?',
    ],
  },

  a3: {
    id: 'a3',
    code: 'A3',
    title: 'Cache Eviction Policy',
    goal: 'เลือกว่าจะทิ้งข้อมูลตัวไหนออกจากแคช เมื่อแคชเต็ม',
    statement:
      'แคชเก็บได้แค่ 3 ช่อง แต่มีข้อมูลทยอยเข้ามา 10 ตัว ให้เลือกกฎว่าจะทิ้งตัวไหนออกก่อน แล้วอธิบายว่าทำไมกฎนั้นดีกว่าการสุ่มทิ้ง',
    steps: [
      'ไล่ด้วยมือว่าแคชเปลี่ยนอย่างไรในแต่ละครั้ง',
      'นับว่าเจอในแคชกี่ครั้ง (hit) และพลาดกี่ครั้ง (miss)',
      'บอกว่ากฎของคุณจะแย่ในกรณีไหน',
    ],
    constraints: ['แคชมี 3 ช่อง', 'ข้อมูลเข้ามาทีละตัวตามลำดับ', 'ยังไม่ต้องคิดเรื่องหลาย thread'],
    rubric: [
      { label: 'ไล่เคสได้ถูก', weight: 40 },
      { label: 'เหตุผลของกฎที่เลือก', weight: 35 },
      { label: 'บอกกรณีที่กฎพัง', weight: 25 },
    ],
    seed: [
      {
        id: 'a3m1',
        from: 'tutor',
        time: '16:12',
        text: 'ตอนแคชเต็มครั้งแรก คุณตัดสินใจทิ้งตัวไหน และใช้อะไรเป็นเกณฑ์?',
      },
      {
        id: 'a3m2',
        from: 'you',
        time: '16:14',
        text: 'ทิ้งตัวที่ไม่ได้ถูกเรียกใช้นานที่สุดครับ เพราะน่าจะมีโอกาสถูกเรียกอีกน้อยที่สุด',
      },
    ],
    replies: [
      'สมมติข้อมูลถูกเรียกวนเป็นรอบ ๆ 4 ตัวสลับกันไป กฎของคุณจะเจอ hit กี่ครั้ง?',
      'ถ้าเพิ่มแคชจาก 3 เป็น 4 ช่อง ผลลัพธ์เปลี่ยนไปมากไหม เพราะอะไร?',
      'ต้องเก็บข้อมูลอะไรเพิ่มบ้าง เพื่อรู้ว่าตัวไหนถูกเรียกล่าสุด?',
    ],
  },

  a4: {
    id: 'a4',
    code: 'A4',
    title: 'Distributed Consensus Sketch',
    goal: 'ทำให้เซิร์ฟเวอร์ 3 เครื่อง ตกลงกันได้ว่าใครเป็นหัวหน้า',
    statement:
      'มีเซิร์ฟเวอร์ 3 เครื่องที่ต้องเลือกหัวหน้า 1 เครื่อง ให้เสนอวิธีเลือกที่ยังใช้ได้ แม้จะมี 1 เครื่องดับไประหว่างทาง',
    steps: [
      'เสนอวิธีเลือกหัวหน้าแบบง่ายที่สุดก่อน',
      'สมมติว่ามี 1 เครื่องดับ แล้วดูว่าพังตรงไหน',
      'แก้วิธีเดิมให้รอดกรณีนั้น',
    ],
    constraints: ['เซิร์ฟเวอร์ 3 เครื่อง', 'ดับได้ไม่เกิน 1 เครื่อง', 'คุยกันผ่านข้อความ ซึ่งอาจมาช้าได้'],
    rubric: [
      { label: 'วิธีเลือกใช้ได้จริง', weight: 40 },
      { label: 'รับมือเครื่องดับ', weight: 40 },
      { label: 'อธิบายขั้นตอนชัดเจน', weight: 20 },
    ],
    seed: [
      {
        id: 'a4m1',
        from: 'tutor',
        time: '—',
        text: 'เริ่มจากวิธีง่ายที่สุดก่อน ถ้าให้ทั้ง 3 เครื่องโหวต แล้วเครื่องที่ได้เสียงข้างมากเป็นหัวหน้า จะมีปัญหาอะไรได้บ้าง?',
      },
    ],
    replies: [
      'ถ้าเครื่องที่ดับคือหัวหน้าเอง อีกสองเครื่องจะรู้ได้อย่างไรว่าต้องเลือกใหม่?',
      'เสียงข้างมากของ 3 เครื่องคือกี่เสียง และทำไมตัวเลขนี้ถึงสำคัญ?',
      'ถ้าข้อความมาช้าจนสองเครื่องคิดว่าตัวเองเป็นหัวหน้าพร้อมกัน จะกันอย่างไร?',
    ],
  },
};

export const briefList = Object.values(assignmentBriefs);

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
