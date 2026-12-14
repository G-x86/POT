import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { generatePotSignature } from '../services/cryptoService.js';

const EXTRA_DEMO_STUDENTS = [
  { id: 'u_student_2', email: 'tanawat@pot.edu', name: 'Tanawat P.', initials: 'TP', studentId: 'B6501234', integrityScore: 99 },
  { id: 'u_student_3', email: 'kanyarat@pot.edu', name: 'Kanyarat S.', initials: 'KS', studentId: 'B6501256', integrityScore: 98 },
  { id: 'u_student_4', email: 'phumin@pot.edu', name: 'Phumin T.', initials: 'PT', studentId: 'B6501291', integrityScore: 97 },
  { id: 'u_student_5', email: 'suppakit@pot.edu', name: 'Suppakit J.', initials: 'SJ', studentId: 'B6501120', integrityScore: 92 },
  { id: 'u_student_6', email: 'natcha@pot.edu', name: 'Natcha P.', initials: 'NP', studentId: 'B6501142', integrityScore: 91 },
  { id: 'u_student_7', email: 'teeradon@pot.edu', name: 'Teeradon M.', initials: 'TM', studentId: 'B6501177', integrityScore: 90 },
  { id: 'u_student_8', email: 'worachai@pot.edu', name: 'Worachai R.', initials: 'WR', studentId: 'B6501008', integrityScore: 62 },
  { id: 'u_student_9', email: 'pimnara@pot.edu', name: 'Pimnara L.', initials: 'PL', studentId: 'B6501033', integrityScore: 58 },
  { id: 'u_student_10', email: 'chanon@pot.edu', name: 'Chanon K.', initials: 'CK', studentId: 'B6501045', integrityScore: 68 },
];

const COURSES = [
  {
    id: 'cs211', code: 'CS211', title: 'Algorithm Design', dept: 'CS', level: '200',
    instructorId: 'u_instructor_1', instructorName: 'Dr. Nattapong K.', instructorInitials: 'NK',
    credits: 3, schedule: 'Mon/Wed 10:00–11:30', location: 'S-201', seatsTotal: 80,
    prerequisites: [],
    description: 'Design and analysis of algorithms, divide-and-conquer, DP, graph algorithms.',
    rating: 4.8, reviewsCount: 124, tags: ['Core', 'Theory'],
  },
  {
    id: 'cs230', code: 'CS230', title: 'Operating Systems', dept: 'CS', level: '200',
    instructorId: null, instructorName: 'Dr. Sirin P.', instructorInitials: 'SP',
    credits: 3, schedule: 'Tue/Thu 13:00–14:30', location: 'S-105', seatsTotal: 60,
    prerequisites: ['CS211'],
    description: 'Processes, threads, scheduling, memory management, file systems.',
    rating: 4.6, reviewsCount: 89, tags: ['Core', 'Systems'],
  },
  {
    id: 'cs318', code: 'CS318', title: 'Distributed Systems', dept: 'CS', level: '300',
    instructorId: null, instructorName: 'Prof. Ananda R.', instructorInitials: 'AR',
    credits: 3, schedule: 'Mon/Wed 14:00–15:30', location: 'L-302', seatsTotal: 45,
    prerequisites: ['CS230'],
    description: 'Consensus, replication, fault tolerance, distributed storage.',
    rating: 4.9, reviewsCount: 56, tags: ['Advanced', 'Systems'],
  },
  {
    id: 'cs201', code: 'CS201', title: 'Data Structures', dept: 'CS', level: '200',
    instructorId: null, instructorName: 'Dr. Chaya M.', instructorInitials: 'CM',
    credits: 3, schedule: 'Tue/Thu 09:00–10:30', location: 'S-201', seatsTotal: 90,
    prerequisites: [],
    description: 'Lists, trees, graphs, hashing, balanced structures.',
    rating: 4.7, reviewsCount: 203, tags: ['Core'],
  },
  {
    id: 'cs261', code: 'CS261', title: 'Database Systems', dept: 'CS', level: '200',
    instructorId: null, instructorName: 'Dr. Karin L.', instructorInitials: 'KL',
    credits: 3, schedule: 'Mon/Wed 09:00–10:30', location: 'L-101', seatsTotal: 70,
    prerequisites: ['CS201'],
    description: 'Relational model, SQL, indexing, transactions, normal forms.',
    rating: 4.5, reviewsCount: 67, tags: ['Systems'],
  },
  {
    id: 'cs301', code: 'CS301', title: 'Machine Learning', dept: 'CS', level: '300',
    instructorId: null, instructorName: 'Dr. Pim N.', instructorInitials: 'PN',
    credits: 3, schedule: 'Tue/Thu 14:30–16:00', location: 'AI-201', seatsTotal: 50,
    prerequisites: ['CS211', 'MA201'],
    description: 'Supervised/unsupervised learning, neural nets, evaluation.',
    rating: 4.9, reviewsCount: 142, tags: ['AI', 'Advanced'],
  },
  {
    id: 'ma201', code: 'MA201', title: 'Linear Algebra', dept: 'MA', level: '200',
    instructorId: null, instructorName: 'Dr. Somchai T.', instructorInitials: 'ST',
    credits: 3, schedule: 'Mon/Wed/Fri 11:00–12:00', location: 'M-201', seatsTotal: 120,
    prerequisites: [],
    description: 'Vector spaces, matrices, eigenvalues, applications.',
    rating: 4.3, reviewsCount: 98, tags: ['Math'],
  },
  {
    id: 'cs245', code: 'CS245', title: 'Software Engineering', dept: 'CS', level: '200',
    instructorId: null, instructorName: 'Dr. Emily W.', instructorInitials: 'EW',
    credits: 3, schedule: 'Fri 13:00–16:00', location: 'S-301', seatsTotal: 65,
    prerequisites: ['CS201'],
    description: 'Agile, testing, CI/CD, design patterns, teamwork.',
    rating: 4.4, reviewsCount: 76, tags: ['Project'],
  },
  {
    id: 'cs350', code: 'CS350', title: 'Computer Networks', dept: 'CS', level: '300',
    instructorId: null, instructorName: 'Dr. Kenji H.', instructorInitials: 'KH',
    credits: 3, schedule: 'Tue/Thu 10:30–12:00', location: 'N-201', seatsTotal: 55,
    prerequisites: ['CS230'],
    description: 'Protocols, routing, congestion, security, wireless.',
    rating: 4.6, reviewsCount: 61, tags: ['Systems'],
  },
];

const RUBRICS = [
  {
    id: 'reasoning-default',
    courseId: 'CS211',
    name: 'Default Reasoning Signals',
    note: 'PoT baseline · fits any assignment',
    version: 'v1.0',
    isPreset: true,
    criteria: [
      { key: 'understanding', title: 'Problem Understanding', sub: 'Can identify constraints and assumptions', icon: 'target', tone: '#3B72F0', weight: 25 },
      { key: 'hypothesis', title: 'Hypothesis Quality', sub: 'Forms a clear, testable approach', icon: 'lightbulb', tone: '#8B5CF6', weight: 25 },
      { key: 'friction', title: 'Response to Friction', sub: 'Recognizes and investigates contradictions or edge cases', icon: 'alert', tone: '#FF6B11', weight: 25 },
      { key: 'revision', title: 'Revision Quality', sub: 'Meaningfully updates the approach based on evidence', icon: 'refresh', tone: '#0E9F6B', weight: 25 },
    ],
  },
  {
    id: 'cs211-hw03',
    courseId: 'CS211',
    name: 'CS211 · HW03 — Concurrency',
    note: 'From Rubric Builder · 5 criteria',
    version: 'v2.1',
    isPreset: true,
    criteria: [
      {
        key: 'correctness', title: 'Concurrency Correctness',
        sub: 'Understands race conditions and prevents them with synchronization',
        intent: 'ประเมินการเข้าใจ race condition และการป้องกันด้วย synchronization',
        icon: 'target', tone: '#0E9F6B', weight: 30,
        levels: [
          { score: 5, label: 'Exemplary', desc: 'Thread-safe สมบูรณ์ อธิบาย interleaving และสาธิตการแก้ race ได้ชัดเจน' },
          { score: 4, label: 'Proficient', desc: 'ป้องกัน race ได้ แต่คำอธิบายเหตุผลยังไม่ลึกพอ' },
          { score: 3, label: 'Developing', desc: 'มีแนวคิด lock/mutex แต่ยังมีช่องโหว่หรือครอบคลุมไม่ครบ' },
          { score: 2, label: 'Beginning', desc: 'เข้าใจ race ผิวเผิน ไม่มีการแก้ไขอย่างเป็นรูปธรรม' },
          { score: 1, label: 'Incomplete', desc: 'ไม่แสดงความเข้าใจ concurrency เลย' },
        ],
      },
      {
        key: 'sync', title: 'Synchronization Reasoning',
        sub: 'Reasons about ordering and communication between threads',
        intent: 'ดูวิธีคิดเรื่องการจัดลำดับและการสื่อสารระหว่าง threads',
        icon: 'layers', tone: '#FF6B11', weight: 25,
        levels: [
          { score: 5, label: 'Exemplary', desc: 'เลือกเครื่องมือ sync ได้เหมาะ เจาะจง และอธิบาย trade-off' },
          { score: 4, label: 'Proficient', desc: 'ใช้ sync ถูกชนิด แต่ไม่อธิบายขอบเขต lock ชัดเจน' },
          { score: 3, label: 'Developing', desc: 'เริ่มใช้ sync แต่สับสนระหว่าง lock/semaphore/monitor' },
          { score: 2, label: 'Beginning', desc: 'อ้างถึง sync ลอยๆ ไม่มีโค้ดหรือเหตุผลรองรับ' },
          { score: 1, label: 'Incomplete', desc: 'ไม่พูดถึงการประสานงานระหว่าง threads' },
        ],
      },
      {
        key: 'deadlock', title: 'Deadlock Avoidance',
        sub: 'Spots circular-wait risk and designs against it',
        intent: 'ตรวจสอบการมองเห็นความเสี่ยงวงจรล็อกและการออกแบบป้องกัน',
        icon: 'shield', tone: '#2563EB', weight: 20,
        levels: [
          { score: 5, label: 'Exemplary', desc: 'วิเคราะห์ circular wait ครบ เสนอ ordering / timeout อย่างรัดกุม' },
          { score: 4, label: 'Proficient', desc: 'รู้ว่า deadlock เกิดอย่างไร แต่ทางแก้ยังทั่วไป' },
          { score: 3, label: 'Developing', desc: 'พูดถึง deadlock แต่ไม่โยงกับโค้ดจริง' },
          { score: 2, label: 'Beginning', desc: 'สับสน deadlock กับ race หรือ starvation' },
          { score: 1, label: 'Incomplete', desc: 'ไม่ตระหนักถึง deadlock เลย' },
        ],
      },
      {
        key: 'complexity', title: 'Complexity & Performance',
        sub: 'Weighs correctness against the cost of locking',
        intent: 'วัดการชั่งน้ำหนักระหว่างความถูกต้องกับต้นทุนการล็อก',
        icon: 'chart', tone: '#9333EA', weight: 15,
        levels: [
          { score: 5, label: 'Exemplary', desc: 'ประเมิน time/space ชัด พร้อมอภิปราย fine-grained vs coarse' },
          { score: 4, label: 'Proficient', desc: 'พูดถึง complexity แต่ขาดการเปรียบเทียบ concrete' },
          { score: 3, label: 'Developing', desc: 'บอกเพียงว่าโค้ดช้า/เร็ว โดยไม่มีการวิเคราะห์' },
          { score: 2, label: 'Beginning', desc: 'เข้าใจ complexity คลาดเคลื่อน' },
          { score: 1, label: 'Incomplete', desc: 'ไม่ประเมินประสิทธิภาพเลย' },
        ],
      },
      {
        key: 'evidence', title: 'Evidence & Revision',
        sub: 'Shows reasoning evidence and revises when friction appears',
        intent: 'ให้ความสำคัญกับหลักฐานการคิดและการปรับแก้เมื่อเจอ friction',
        icon: 'edit', tone: '#E11D48', weight: 10,
        levels: [
          { score: 5, label: 'Exemplary', desc: 'มีร่องรอยการแก้ความเข้าใจหลังเจอ friction อย่างเป็นระบบ' },
          { score: 4, label: 'Proficient', desc: 'มีการ revise แต่ไม่อธิบายว่าทำไมจึงเปลี่ยน' },
          { score: 3, label: 'Developing', desc: 'แก้โค้ดโดยไม่มีการสะท้อนความคิด' },
          { score: 2, label: 'Beginning', desc: 'ยึดแนวคิดเดิมแม้มีหลักฐานขัดแย้ง' },
          { score: 1, label: 'Incomplete', desc: 'ไม่มีหลักฐานกระบวนการคิดเลย' },
        ],
      },
    ],
  },
  {
    id: 'inquiry-general',
    courseId: 'CS211',
    name: 'General Inquiry',
    note: 'Discussion-led courses · 3 criteria',
    version: 'v1.0',
    isPreset: true,
    criteria: [
      { key: 'question', title: 'Question Framing', sub: 'Turns a vague prompt into an answerable question', icon: 'lightbulb', tone: '#3B72F0', weight: 40 },
      { key: 'evidence', title: 'Use of Evidence', sub: 'Grounds claims in course material rather than assertion', icon: 'shield', tone: '#0E9F6B', weight: 35 },
      { key: 'revision', title: 'Revision Under Challenge', sub: 'Changes position when the evidence warrants it', icon: 'refresh', tone: '#FF6B11', weight: 25 },
    ],
  },
];

const ASSIGNMENTS = [
  {
    id: 'a4', code: 'A4', courseId: 'CS211', title: 'Distributed Consensus Sketch', topic: 'Distributed',
    goal: 'เครื่อง 3 เครื่อง เลือกหัวหน้ายังไงไม่ให้พัง',
    statement: 'มีเซิร์ฟเวอร์ 3 เครื่อง ต้องเลือกหัวหน้า 1 เครื่อง ถ้ามี 1 เครื่องดับ ก็ต้องยังเลือกได้',
    steps: ['เสนอวิธีเลือกแบบง่ายที่สุด', 'สมมติว่ามี 1 เครื่องดับ', 'แก้วิธีให้รอด'],
    constraints: ['เซิร์ฟเวอร์ 3 เครื่อง', 'ดับได้ไม่เกิน 1 เครื่อง'],
    starterPrompt: 'เริ่มแบบง่ายก่อน ให้ทั้ง 3 เครื่องโหวต ใครได้เสียงข้างมากเป็นหัวหน้า แบบนี้พังตรงไหนได้บ้าง?',
    starterCode: '',
    deadline: '2027-02-15T23:59:59.000Z',
    phase: 'draft', sortOrder: 0, rubricId: 'cs211-hw03', rubricVersion: 'v2.1 draft',
    rubricCriteria: [
      { key: 'correctness', title: 'วิธีใช้ได้จริง', weight: 40 },
      { key: 'resilience', title: 'รับมือเครื่องดับ', weight: 40 },
      { key: 'clarity', title: 'อธิบายชัด', weight: 20 },
    ],
    summary: 'ยังเป็นร่าง — โจทย์และ rubric v2.1 รอ TA รีวิวก่อนเผยแพร่ให้ทั้ง cohort',
    maxRounds: 3,
  },
  {
    id: 'a2', code: 'A2', courseId: 'CS211', title: 'Concurrent Task Scheduler', topic: 'Concurrency',
    goal: 'ทำยังไงไม่ให้งานชิ้นเดียวถูกทำซ้ำสองรอบ',
    statement: 'มีคิวงาน 1 คิว มีคนทำงาน 4 คน ถ้าสองคนหยิบงานชิ้นเดียวกันพร้อมกัน จะกันยังไง',
    steps: ['หาจังหวะที่สองคนชนกัน', 'เสนอวิธีกันการชน', 'บอกข้อเสียของวิธีนั้น'],
    constraints: ['คิวเดียว คนทำงาน 4 คน', 'งาน 1 ชิ้น ทำได้แค่ครั้งเดียว'],
    starterPrompt: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?',
    starterCode: '',
    deadline: '2027-01-31T23:59:59.000Z',
    phase: 'open', sortOrder: 1, rubricId: 'cs211-hw03', rubricVersion: 'v2.1',
    rubricCriteria: [
      { key: 'correctness', title: 'กันงานซ้ำได้', weight: 40 },
      { key: 'reasoning', title: 'อธิบายเหตุผล', weight: 35 },
      { key: 'tradeoffs', title: 'บอกข้อเสีย', weight: 25 },
    ],
    summary: 'เปิดรับงานรอบปัจจุบัน — ฝึกวิเคราะห์ race condition, lock granularity และ trade-off',
    maxRounds: 3,
  },
  {
    id: 'a3', code: 'A3', courseId: 'CS211', title: 'Cache Eviction Policy', topic: 'Cache',
    goal: 'แคชเต็มแล้ว จะทิ้งตัวไหนออก',
    statement: 'แคชมี 3 ช่อง แต่ข้อมูลเข้ามา 10 ตัว จะเลือกทิ้งตัวไหนก่อน และทำไม',
    steps: ['ไล่ด้วยมือว่าแคชเปลี่ยนยังไง', 'นับว่าเจอกี่ครั้ง พลาดกี่ครั้ง', 'บอกว่ากฎนี้พังตอนไหน'],
    constraints: ['แคชมี 3 ช่อง', 'ข้อมูลเข้ามาทีละตัว'],
    starterPrompt: 'ตอนแคชเต็มครั้งแรก คุณทิ้งตัวไหน แล้วใช้อะไรเป็นเกณฑ์?',
    starterCode: '',
    deadline: '2026-09-05T23:59:59.000Z',
    phase: 'closed', sortOrder: 2, rubricId: 'reasoning-default', rubricVersion: 'v2.0',
    rubricCriteria: [
      { key: 'trace', title: 'ไล่เคสถูก', weight: 40 },
      { key: 'reasoning', title: 'เหตุผลชัด', weight: 35 },
      { key: 'edge', title: 'บอกจุดพัง', weight: 25 },
    ],
    summary: 'ปิดรับแล้วกำลังตรวจ — นักศึกษาทดลองเปรียบเทียบ LRU กับ LFU และ cache pollution',
    maxRounds: 3,
  },
  {
    id: 'a1', code: 'A1', courseId: 'CS211', title: 'Graph Traversal Trade-offs', topic: 'Graph',
    goal: 'เลือกระหว่าง BFS กับ DFS ให้ถูก',
    statement: 'หาเส้นทางจากเมือง A ไปเมือง B ที่ผ่านเมืองน้อยที่สุด จะใช้ BFS หรือ DFS',
    steps: ['บอกว่าสองวิธีเดินต่างกันยังไง', 'เลือกวิธีที่ผ่านเมืองน้อยที่สุด', 'บอกว่าวิธีนั้นเปลืองอะไร'],
    constraints: ['เมืองไม่เกิน 50 เมือง', 'ตอบเป็นคำอธิบาย ไม่ต้องเขียนโค้ด'],
    starterPrompt: 'วิธีที่คุณเลือก เดินให้ครบรอบตัวก่อน หรือพุ่งลึกไปสุดทางก่อน?',
    starterCode: '',
    deadline: '2026-08-29T23:59:59.000Z',
    phase: 'returned', sortOrder: 3, rubricId: 'reasoning-default', rubricVersion: 'v1.3',
    rubricCriteria: [
      { key: 'choice', title: 'เลือกถูก', weight: 40 },
      { key: 'reasoning', title: 'เหตุผลชัด', weight: 40 },
      { key: 'tradeoffs', title: 'บอกข้อเสีย', weight: 20 },
    ],
    summary: 'คืนคะแนนครบ — ห้องเลือก BFS/DFS ถูกจังหวะขึ้น แต่ยังอธิบายต้นทุนหน่วยความจำได้ไม่ชัด',
    maxRounds: 3,
  },
  {
    id: 'a0', code: 'A0', courseId: 'CS211', title: 'Complexity Warm-up', topic: 'Complexity',
    goal: 'ข้อมูลเพิ่ม 2 เท่า เวลาทำงานเพิ่มกี่เท่า',
    statement: 'โค้ดมีลูปซ้อนกัน 2 ชั้น ถ้าข้อมูลเพิ่มจาก 100 ตัว เป็น 200 ตัว เวลาทำงานเพิ่มขึ้นกี่เท่า',
    steps: ['นับรอบของลูปแต่ละชั้น', 'เขียนเป็นสูตรของ n', 'ลองแทน 100 กับ 200'],
    constraints: ['ข้อมูลไม่เกิน 1,000 ตัว', 'ตอบเป็นคำอธิบาย ไม่ต้องเขียนโค้ด'],
    starterPrompt: 'ลูปชั้นนอกวนกี่รอบ แล้วชั้นในวนกี่รอบ?',
    starterCode: '',
    deadline: '2026-08-18T23:59:59.000Z',
    phase: 'returned', sortOrder: 4, rubricId: 'reasoning-default', rubricVersion: 'v1.2',
    rubricCriteria: [
      { key: 'correctness', title: 'ตอบถูก', weight: 50 },
      { key: 'reasoning', title: 'อธิบายที่มา', weight: 30 },
      { key: 'example', title: 'ยกตัวอย่าง', weight: 20 },
    ],
    summary: 'รอบอุ่นเครื่อง — ส่งครบทุกคน ใช้เป็น baseline ของ cohort นี้',
    maxRounds: 2,
  },
  // CS230: Operating Systems
  {
    id: 'os1', code: 'OS1', courseId: 'CS230', title: 'CPU Scheduling & Starvation', topic: 'Scheduling',
    goal: 'ป้องกันไม่ให้โปรเซสความสำคัญต่ำอดตายภายใต้ Priority Scheduling',
    statement: 'ระบบปฏิบัติการมีโปรเซสงานด่วนเข้ามาต่อเนื่อง ทำให้โปรเซสพื้นหลังไม่ได้รับ CPU เลย จะปรับ scheduler อย่างไร',
    steps: ['ระบุสาเหตุของ starvation', 'เสนอวิธีปรับ priority ตามเวลาที่รอ', 'วิเคราะห์ผลกระทบต่อ response time ของงานด่วน'],
    constraints: ['งานด่วนต้องตอบสนองภายใน 20ms', 'ห้ามทำให้งานใดรอเกิน 2 วินาที'],
    starterPrompt: 'ถ้างาน Priority สูงเข้ามาเรื่อยๆ โปรเซสระดับต่ำจะติดอยู่ที่สถานะใด และมีทางออกอะไรบ้าง?',
    starterCode: '',
    deadline: '2027-02-10T23:59:59.000Z',
    phase: 'open', sortOrder: 5, rubricId: 'reasoning-default', rubricVersion: 'v1.0',
    rubricCriteria: [
      { key: 'understanding', title: 'Problem Understanding', weight: 25 },
      { key: 'hypothesis', title: 'Hypothesis Quality', weight: 25 },
      { key: 'friction', title: 'Response to Friction', weight: 25 },
      { key: 'revision', title: 'Revision Quality', weight: 25 },
    ],
    summary: 'กำลังเปิดรับงาน — วิเคราะห์ Priority Scheduling, Aging และ MLFQ',
    maxRounds: 3,
  },
  {
    id: 'os2', code: 'OS2', courseId: 'CS230', title: 'Virtual Memory & Page Replacement', topic: 'Memory',
    goal: 'ลด Page Fault โดยไม่ต้องรัน Belady Optimal ในทางปฏิบัติ',
    statement: 'เมื่อ RAM เต็มและต้องเลือกหน้าความจำออกจากเฟรม จะออกแบบอัลกอริทึมทดแทนหน้าที่ใกล้เคียง LRU ด้วยต้นทุนต่ำอย่างไร',
    steps: ['ชี้ปัญหาของ FIFO (Belady Anomaly)', 'เปรียบเทียบ Clock/Second-Chance กับ LRU แท้', 'ระบุต้นทุนฮาร์ดแวร์ที่ต้องใช้'],
    constraints: ['ห้ามสแกนทุก page table entry ทุก memory access', 'มี reference bit 1 บิตต่อหน้า'],
    starterPrompt: 'ทำไมการเก็บ timestamp ทุกครั้งที่เข้าถึงหน่วยความจำถึงทำได้ยากในระดับ CPU?',
    starterCode: '',
    deadline: '2027-02-28T23:59:59.000Z',
    phase: 'draft', sortOrder: 6, rubricId: 'reasoning-default', rubricVersion: 'v1.0',
    rubricCriteria: [
      { key: 'understanding', title: 'Problem Understanding', weight: 25 },
      { key: 'hypothesis', title: 'Hypothesis Quality', weight: 25 },
      { key: 'friction', title: 'Response to Friction', weight: 25 },
      { key: 'revision', title: 'Revision Quality', weight: 25 },
    ],
    summary: 'ร่างโจทย์สัปดาห์หน้า — เปรียบเทียบ FIFO, LRU และ Clock algorithm',
    maxRounds: 3,
  },
  // CS245: Software Engineering
  {
    id: 'se1', code: 'SE1', courseId: 'CS245', title: 'Microservice Failure Isolation & Circuit Breakers', topic: 'Architecture',
    goal: 'ป้องกันไม่ให้บริการปลายทางที่ล่มฉุดระบบทั้งหมดให้ล่มตาม (Cascading Failure)',
    statement: 'บริการชำระเงินตอบสนองช้าลงเป็น 15 วินาที ทำให้ API Gateway ค้างทั้งระบบ จะออกแบบกลไกแยกความล้มเหลวอย่างไร',
    steps: ['อธิบายสาเหตุที่ thread pool เต็ม', 'วาง state machine ของ Circuit Breaker', 'กำหนด fallback และเงื่อนไขการฟื้นตัว'],
    constraints: ['timeout สูงสุด 500ms', 'ต้องไม่ยิงซ้ำจนเกิด retry storm'],
    starterPrompt: 'ถ้าบริการปลายทางไม่ตอบภายใน 500ms แล้วทุก request พยายาม retry 3 ครั้ง จะเกิดอะไรขึ้นกับระบบ?',
    starterCode: '',
    deadline: '2027-02-12T23:59:59.000Z',
    phase: 'open', sortOrder: 7, rubricId: 'inquiry-general', rubricVersion: 'v1.0',
    rubricCriteria: [
      { key: 'question', title: 'Question Framing', weight: 40 },
      { key: 'evidence', title: 'Use of Evidence', weight: 35 },
      { key: 'revision', title: 'Revision Under Challenge', weight: 25 },
    ],
    summary: 'เปิดรับงาน — ออกแบบ Resilience pattern ด้วย Timeout, Bulkhead และ Circuit Breaker',
    maxRounds: 3,
  },
  // CS318: Distributed Systems
  {
    id: 'ds1', code: 'DS1', courseId: 'CS318', title: 'Raft Log Replication & Split-Brain', topic: 'Consensus',
    goal: 'รับประกัน Linearizability เมื่อเครือข่ายขาดเป็นสองฝั่งระหว่างการเขียน log',
    statement: 'คลัสเตอร์ 5 โหนดเกิด network partition แบ่งเป็นฝั่ง 2 โหนด (มี Leader เดิม) กับฝั่ง 3 โหนด ระบบจะจัดการ write อย่างไรไม่ให้ข้อมูลขัดแย้ง',
    steps: ['อธิบายเงื่อนไข Quorum ในการ commit log', 'วิเคราะห์สถานะของ Leader เดิมฝั่ง 2 โหนด', 'แสดงการ reconcile log เมื่อเครือข่ายกลับมาต่อกัน'],
    constraints: ['คลัสเตอร์ 5 โหนด', 'ห้ามยอมรับ stale read หรือ lost committed write'],
    starterPrompt: 'ถ้า Client ส่ง write ไปยัง Leader เดิมที่ติดอยู่ในฝั่ง 2 โหนด Leader นั้นจะ commit log ได้หรือไม่ เพราะเหตุใด?',
    starterCode: '',
    deadline: '2027-02-18T23:59:59.000Z',
    phase: 'open', sortOrder: 8, rubricId: 'reasoning-default', rubricVersion: 'v1.0',
    rubricCriteria: [
      { key: 'understanding', title: 'Problem Understanding', weight: 25 },
      { key: 'hypothesis', title: 'Hypothesis Quality', weight: 25 },
      { key: 'friction', title: 'Response to Friction', weight: 25 },
      { key: 'revision', title: 'Revision Quality', weight: 25 },
    ],
    summary: 'เปิดรับงาน — เจาะลึก Raft Term, Quorum intersection และ Log matching',
    maxRounds: 3,
  },
  // CS201: Data Structures
  {
    id: 'dsa1', code: 'DSA1', courseId: 'CS201', title: 'Balanced Trees vs Hash Tables', topic: 'Data Structures',
    goal: 'เลือกโครงสร้างข้อมูลสำหรับดัชนีค้นหาช่วงข้อมูล (Range Query) พร้อมรับประกัน Worst-case',
    statement: 'ระบบเก็บข้อมูลผู้ใช้ 1 ล้านราย ต้องรองรับทั้งการค้นหาตาม ID และค้นหาช่วงคะแนนระหว่าง 80–95 จะเลือก Balanced BST หรือ Hash Table',
    steps: ['เปรียบเทียบ lookup vs range scan', 'วิเคราะห์ worst-case ของ Hash Table เมื่อเกิด collision', 'สรุป trade-off ด้านหน่วยความจำและ cache locality'],
    constraints: ['ข้อมูล 1,000,000 แถว', 'ต้องรองรับ range query เร็วกว่า O(N)'],
    starterPrompt: 'ทำไม Hash Table ที่ค้นหาแบบจุดเดียวได้ O(1) ถึงไม่เหมาะกับการค้นหาช่วงคะแนน 80–95?',
    starterCode: '',
    deadline: '2027-02-14T23:59:59.000Z',
    phase: 'open', sortOrder: 9, rubricId: 'reasoning-default', rubricVersion: 'v1.0',
    rubricCriteria: [
      { key: 'understanding', title: 'Problem Understanding', weight: 25 },
      { key: 'hypothesis', title: 'Hypothesis Quality', weight: 25 },
      { key: 'friction', title: 'Response to Friction', weight: 25 },
      { key: 'revision', title: 'Revision Quality', weight: 25 },
    ],
    summary: 'เปิดรับงาน — เปรียบเทียบ B-Tree / AVL กับ Hash Table ในงานจริง',
    maxRounds: 3,
  },
];

const SEED_QUESTIONS = [
  { id: 'a0-q1', assignmentId: 'a0', type: 'concept', level: 'warmup', sortOrder: 0, askedCount: 88, breakthroughCount: 24, text: 'ถ้า loop ซ้อนกันสองชั้นแต่ชั้นในวิ่งแค่ log n รอบ Big-O จะเป็นเท่าไร และคุณรู้ได้อย่างไร?' },
  { id: 'a0-q2', assignmentId: 'a0', type: 'socratic', level: 'core', sortOrder: 1, askedCount: 112, breakthroughCount: 51, text: 'อะไรทำให้คุณมั่นใจว่าค่าที่คุณตัดทิ้งตอนวิเคราะห์ไม่มีผลกับ growth rate?' },
  { id: 'a0-q3', assignmentId: 'a0', type: 'edge', level: 'stretch', sortOrder: 2, askedCount: 64, breakthroughCount: 38, text: 'มี input แบบไหนบ้างที่ทำให้ algorithm นี้ช้ากว่าที่คุณประเมินไว้?' },

  { id: 'a1-q1', assignmentId: 'a1', type: 'socratic', level: 'core', sortOrder: 0, askedCount: 143, breakthroughCount: 74, text: 'ทำไมถึงเลือก BFS แทน DFS ในโจทย์นี้ — ถ้ากราฟลึกกว่านี้ 10 เท่า คำตอบจะเปลี่ยนไหม?' },
  { id: 'a1-q2', assignmentId: 'a1', type: 'concept', level: 'core', sortOrder: 1, askedCount: 79, breakthroughCount: 19, text: 'queue ที่ BFS ใช้ กินหน่วยความจำสูงสุดเท่าไรเมื่อเทียบกับจำนวน node?' },

  { id: 'a2-q1', assignmentId: 'a2', type: 'socratic', level: 'warmup', sortOrder: 0, askedCount: 135, breakthroughCount: 56, text: 'คุณกำลังสมมติอะไรอยู่เกี่ยวกับลำดับการทำงานของ thread แต่ละตัว?' },
  { id: 'a2-q2', assignmentId: 'a2', type: 'edge', level: 'core', sortOrder: 1, askedCount: 118, breakthroughCount: 75, text: 'ถ้ามีสอง worker หยิบงานใบเดียวกันพร้อมกัน ระบบของคุณจะรู้ตัวตอนไหน?' },
  { id: 'a2-q3', assignmentId: 'a2', type: 'concept', level: 'core', sortOrder: 2, askedCount: 92, breakthroughCount: 31, text: 'fine-grained lock ที่ใส่เข้าไป แลกมาด้วยต้นทุนอะไรบ้างเมื่อโหลดสูง?' },
  { id: 'a2-q4', assignmentId: 'a2', type: 'reflect', level: 'stretch', sortOrder: 3, askedCount: 121, breakthroughCount: 46, text: 'เทียบกับรอบแรกที่คุณส่ง อะไรคือหลักฐานที่ทำให้คุณเปลี่ยนวิธีคิด?' },

  { id: 'a3-q1', assignmentId: 'a3', type: 'concept', level: 'core', sortOrder: 0, askedCount: 96, breakthroughCount: 28, text: 'LRU กับ LFU ต่างกันตรงไหนในเชิงสมมติฐานเรื่องพฤติกรรมการเข้าถึงข้อมูล?' },
  { id: 'a3-q2', assignmentId: 'a3', type: 'edge', level: 'stretch', sortOrder: 1, askedCount: 86, breakthroughCount: 42, text: 'workload แบบไหนที่ทำให้ policy ที่คุณเลือกแย่กว่าการไม่มี cache เลย?' },

  { id: 'os1-q1', assignmentId: 'os1', type: 'socratic', level: 'warmup', sortOrder: 0, askedCount: 34, breakthroughCount: 18, text: 'กลไก Aging เพิ่ม priority อย่างไรโดยไม่ทำให้งาน batch แซงงาน interactive ที่เพิ่งเข้ามา?' },
  { id: 'os1-q2', assignmentId: 'os1', type: 'edge', level: 'core', sortOrder: 1, askedCount: 28, breakthroughCount: 16, text: 'ถ้าทุกโปรเซสอายุเท่ากันจน priority ชนเพดานพร้อมกัน scheduler จะตัดสินใจอย่างไร?' },
  { id: 'os2-q1', assignmentId: 'os2', type: 'concept', level: 'core', sortOrder: 0, askedCount: 0, breakthroughCount: 0, text: 'Clock algorithm ใช้ reference bit อย่างไรเพื่อประมาณพฤติกรรมของ LRU?' },

  { id: 'se1-q1', assignmentId: 'se1', type: 'socratic', level: 'core', sortOrder: 0, askedCount: 22, breakthroughCount: 14, text: 'สถานะ Half-Open ของ Circuit Breaker มีหน้าที่ป้องกันอะไรเมื่อระบบปลายทางกำลังฟื้นตัว?' },
  { id: 'se1-q2', assignmentId: 'se1', type: 'edge', level: 'stretch', sortOrder: 1, askedCount: 19, breakthroughCount: 12, text: 'ถ้า Client ทุกตัว retry พร้อมกันทันทีด้วย interval คงที่ จะเกิดอะไรขึ้นและแก้ด้วย Jitter อย่างไร?' },

  { id: 'ds1-q1', assignmentId: 'ds1', type: 'socratic', level: 'core', sortOrder: 0, askedCount: 25, breakthroughCount: 15, text: 'เมื่อ Leader เก่ากลับมาเชื่อมเครือข่ายได้และเจอ Term ใหม่กว่า มันต้องจัดการ uncommitted log ของตัวเองอย่างไร?' },
  { id: 'ds1-q2', assignmentId: 'ds1', type: 'edge', level: 'stretch', sortOrder: 1, askedCount: 20, breakthroughCount: 11, text: 'เหตุใด Read-only request ที่ Leader เก่าโดยไม่เช็ก Quorum lease ถึงเสี่ยงอ่านข้อมูลเก่า?' },

  { id: 'dsa1-q1', assignmentId: 'dsa1', type: 'concept', level: 'warmup', sortOrder: 0, askedCount: 30, breakthroughCount: 20, text: 'ลำดับข้อมูลใน Hash bucket มีผลต่อการค้นหาช่วงอย่างไรเมื่อเทียบกับ In-order traversal ของ BST?' },
  { id: 'dsa1-q2', assignmentId: 'dsa1', type: 'edge', level: 'core', sortOrder: 1, askedCount: 24, breakthroughCount: 14, text: 'ถ้ามีคีย์ชนกันซ้ำๆ จน Hash Table เสื่อมเป็น O(N) ต้นไม้แบบสมดุลรับประกันเวลาเท่าไร?' },
];

const RESOURCES = [
  { id: 'w1-v1', courseId: 'CS211', week: 1, weekTitle: 'Intro & AIS Socratic Method', weekDate: '12–18 Aug', weekStatus: 'completed', type: 'video', title: 'PoT คืออะไร? ทำไมต้องคิดเป็นกระบวนการ', duration: '12:34', size: '—', sortOrder: 1, contentPreview: 'วิดีโอแนะนำแนวคิด Proof-of-Thought: ทำไม AI ติวเตอร์จึงไม่เฉลยโค้ด แต่ถามย้อนเพื่อตรวจสมมติฐานของคุณ' },
  { id: 'w1-d1', courseId: 'CS211', week: 1, weekTitle: 'Intro & AIS Socratic Method', weekDate: '12–18 Aug', weekStatus: 'completed', type: 'doc', title: 'Syllabus — CS211 Fall 2025', duration: '6 หน้า', size: '1.2 MB', sortOrder: 2, contentPreview: 'รายละเอียดหลักสูตร CS211 การให้คะแนน Cognitive Depth และเกณฑ์ความซื่อสัตย์ทางวิชาการ' },
  { id: 'w1-s1', courseId: 'CS211', week: 1, weekTitle: 'Intro & AIS Socratic Method', weekDate: '12–18 Aug', weekStatus: 'completed', type: 'slide', title: 'Slide: Socratic Dialogue Patterns', duration: '28 สไลด์', size: '3.4 MB', sortOrder: 3, contentPreview: 'ตัวอย่างการตั้งสมมติฐาน การตอบโต้ Cognitive Friction และการเขียน Revision ที่มีเหตุผลรองรับ' },
  { id: 'w1-ws1', courseId: 'CS211', week: 1, weekTitle: 'Intro & AIS Socratic Method', weekDate: '12–18 Aug', weekStatus: 'completed', type: 'worksheet', title: 'Worksheet: Socratic Question Starters', duration: '3 แบบฝึกหัด', size: '680 KB', sortOrder: 4, contentPreview: 'แบบฝึกหัดตั้งคำถามและตรวจสอบ Boundary Conditions ก่อนเริ่มลงมือออกแบบอัลกอริทึม' },

  { id: 'w2-v1', courseId: 'CS211', week: 2, weekTitle: 'Complexity & Growth Analysis', weekDate: '19–25 Aug', weekStatus: 'completed', type: 'video', title: 'Big-O แบบเห็นภาพ: Loop ซ้อน 2 ชั้น', duration: '18:22', size: '—', sortOrder: 5, contentPreview: 'อธิบายการเติบโตของเวลาทำงานเมื่อข้อมูลเพิ่มเป็น 2 เท่า พร้อมตัวอย่าง Nested Loop และ Recursion Tree' },
  { id: 'w2-d1', courseId: 'CS211', week: 2, weekTitle: 'Complexity & Growth Analysis', weekDate: '19–25 Aug', weekStatus: 'completed', type: 'doc', title: 'Handout: Master Theorem Cheat Sheet', duration: '2 หน้า', size: '420 KB', sortOrder: 6, contentPreview: 'สรุปทั้ง 3 กรณีของ Master Theorem พร้อมเงื่อนไขการใช้งานและข้อควรระวัง' },
  { id: 'w2-ws1', courseId: 'CS211', week: 2, weekTitle: 'Complexity & Growth Analysis', weekDate: '19–25 Aug', weekStatus: 'completed', type: 'worksheet', title: 'Worksheet: วิเคราะห์ความซับซ้อนด้วยตนเอง', duration: '4 ข้อ · 2 หน้า', size: '520 KB', sortOrder: 7, contentPreview: 'ฝึกวิเคราะห์ Time และ Space Complexity โดยไม่พึ่งการเดาหรือรันโค้ด' },

  { id: 'w3-v1', courseId: 'CS211', week: 3, weekTitle: 'Graph Traversal in Action', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'video', title: 'BFS vs DFS — เดินยังไงไม่หลง', duration: '21:05', size: '—', sortOrder: 8, contentPreview: 'เปรียบเทียบการสำรวจกราฟแบบ Breadth-First และ Depth-First บน Unweighted Graph' },
  { id: 'w3-v2', courseId: 'CS211', week: 3, weekTitle: 'Graph Traversal in Action', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'video', title: 'Live: สร้าง Queue สำหรับ BFS แบบ Step-by-step', duration: '14:48', size: '—', sortOrder: 9, contentPreview: 'ไล่การทำงานของ FIFO Queue ทีละชั้นเพื่อพิสูจน์ว่าเส้นทางแรกที่เจอเป้าหมายสั้นที่สุด' },
  { id: 'w3-s1', courseId: 'CS211', week: 3, weekTitle: 'Graph Traversal in Action', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'slide', title: 'Slide: Memory Cost of BFS Queue', duration: '16 สไลด์', size: '2.1 MB', sortOrder: 10, contentPreview: 'วิเคราะห์ต้นทุนหน่วยความจำ O(V) ของ BFS เมื่อกราฟกว้างมากเทียบกับ DFS' },
  { id: 'w3-ws1', courseId: 'CS211', week: 3, weekTitle: 'Graph Traversal in Action', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'worksheet', title: 'Worksheet: ฝึกไล่ BFS/DFS ด้วยมือ', duration: '6 กราฟ · 3 หน้า', size: '740 KB', sortOrder: 11, contentPreview: 'แบบฝึกหัดวาด Traversal Tree และตรวจคำตอบเส้นทางสั้นที่สุด' },
  { id: 'w3-a1', courseId: 'CS211', week: 3, weekTitle: 'Graph Traversal in Action', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'assignment', title: 'A1 — Graph Traversal Trade-offs (PoT)', duration: 'Due 29 ส.ค.', size: '—', sortOrder: 12, contentPreview: 'โจทย์ Socratic: a1' },

  { id: 'w4-v1', courseId: 'CS211', week: 4, weekTitle: 'Concurrency & Race Conditions', weekDate: '2–8 Sep', weekStatus: 'upcoming', type: 'video', title: 'Race Condition จำลอง: 2 thread ชนกัน', duration: '16:40', size: '—', sortOrder: 13, contentPreview: 'จำลองเหตุการณ์ TOCTOU เมื่อ Worker 2 ตัวตรวจคิวว่างและหยิบงานชิ้นเดียวกันพร้อมกัน' },
  { id: 'w4-d1', courseId: 'CS211', week: 4, weekTitle: 'Concurrency & Race Conditions', weekDate: '2–8 Sep', weekStatus: 'upcoming', type: 'doc', title: 'Reading: Fine-Grained Lock vs Coarse Lock', duration: '8 หน้า', size: '1.8 MB', sortOrder: 14, contentPreview: 'เปรียบเทียบผลกระทบต่อ Throughput, Contention และความเสี่ยง Deadlock ระหว่าง Lock แบบหยาบและละเอียด' },
  { id: 'w4-ws1', courseId: 'CS211', week: 4, weekTitle: 'Concurrency & Race Conditions', weekDate: '2–8 Sep', weekStatus: 'upcoming', type: 'worksheet', title: 'Worksheet: หา Race จากโค้ดตัวอย่าง', duration: '5 โจทย์ · 2 หน้า', size: '610 KB', sortOrder: 15, contentPreview: 'ระบุ Critical Section และเสนอวิธีป้องกันด้วย Mutex, Sharded Queue หรือ Atomic CAS' },
  { id: 'w4-a1', courseId: 'CS211', week: 4, weekTitle: 'Concurrency & Race Conditions', weekDate: '2–8 Sep', weekStatus: 'upcoming', type: 'assignment', title: 'A2 — Concurrent Task Scheduler', duration: 'Due 12 ก.ย.', size: '—', sortOrder: 16, contentPreview: 'โจทย์ Socratic: a2' },

  { id: 'w5-v1', courseId: 'CS211', week: 5, weekTitle: 'Cache & Distributed Preview', weekDate: '9–15 Sep', weekStatus: 'upcoming', type: 'video', title: 'Cache Eviction: LRU ทำไมถึงฮิต', duration: '19:11', size: '—', sortOrder: 17, contentPreview: 'เจาะลึกโครงสร้าง Hash Map + Doubly Linked List ที่ทำให้ LRU ทำงานใน O(1)' },
  { id: 'w5-d1', courseId: 'CS211', week: 5, weekTitle: 'Cache & Distributed Preview', weekDate: '9–15 Sep', weekStatus: 'upcoming', type: 'doc', title: 'Template: PoT Report Structure', duration: '3 หน้า', size: '860 KB', sortOrder: 18, contentPreview: 'โครงสร้างการสรุปสมมติฐาน จุดสะดุด และข้อแลกเปลี่ยนเพื่อเตรียมส่งงาน PoT' },
  { id: 'w5-ws1', courseId: 'CS211', week: 5, weekTitle: 'Cache & Distributed Preview', weekDate: '9–15 Sep', weekStatus: 'upcoming', type: 'worksheet', title: 'Worksheet: ออกแบบ Eviction Policy', duration: '2 แบบฝึก · 2 หน้า', size: '590 KB', sortOrder: 19, contentPreview: 'จำลอง Workload ที่ทำให้ LRU เกิด Cache Pollution และออกแบบทางแก้' },

  // CS230 Resources
  { id: 'os-w1-v1', courseId: 'CS230', week: 1, weekTitle: 'Processes & CPU Scheduling', weekDate: '12–18 Aug', weekStatus: 'current', type: 'video', title: 'CPU Scheduling: FCFS, SJF, RR และ MLFQ', duration: '19:40', size: '—', sortOrder: 1, contentPreview: 'เปรียบเทียบ Turnaround Time, Response Time และความเสี่ยง Starvation ของแต่ละ Scheduler' },
  { id: 'os-w1-d1', courseId: 'CS230', week: 1, weekTitle: 'Processes & CPU Scheduling', weekDate: '12–18 Aug', weekStatus: 'current', type: 'doc', title: 'Reading: Aging & Multi-Level Feedback Queue', duration: '5 หน้า', size: '940 KB', sortOrder: 2, contentPreview: 'วิธีปรับ Priority แบบไดนามิกเพื่อลดความหน่วงของงาน Interactive และกัน Starvation' },
  { id: 'os-w1-a1', courseId: 'CS230', week: 1, weekTitle: 'Processes & CPU Scheduling', weekDate: '12–18 Aug', weekStatus: 'current', type: 'assignment', title: 'OS1 — CPU Scheduling & Starvation', duration: 'Due 10 ก.พ.', size: '—', sortOrder: 3, contentPreview: 'โจทย์ Socratic: os1' },

  // CS245 Resources
  { id: 'se-w1-s1', courseId: 'CS245', week: 1, weekTitle: 'Resilient Service Architecture', weekDate: '19–25 Aug', weekStatus: 'current', type: 'slide', title: 'Slide: Timeouts, Bulkheads & Circuit Breakers', duration: '24 สไลด์', size: '2.6 MB', sortOrder: 1, contentPreview: 'ออกแบบสถาปัตยกรรมไมโครเซอร์วิสให้ล้มเหลวอย่างจำกัดวง ไม่ลามทั้งระบบ' },
  { id: 'se-w1-a1', courseId: 'CS245', week: 1, weekTitle: 'Resilient Service Architecture', weekDate: '19–25 Aug', weekStatus: 'current', type: 'assignment', title: 'SE1 — Microservice Failure Isolation', duration: 'Due 12 ก.พ.', size: '—', sortOrder: 2, contentPreview: 'โจทย์ Socratic: se1' },

  // CS318 Resources
  { id: 'ds-w1-v1', courseId: 'CS318', week: 1, weekTitle: 'Consensus & Raft State Machine', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'video', title: 'Raft Explained: Leader Election & Log Safety', duration: '23:15', size: '—', sortOrder: 1, contentPreview: 'อธิบาย Term, Majority Quorum และ Log Matching Property ในระบบกระจายศูนย์' },
  { id: 'ds-w1-a1', courseId: 'CS318', week: 1, weekTitle: 'Consensus & Raft State Machine', weekDate: '26 Aug – 1 Sep', weekStatus: 'current', type: 'assignment', title: 'DS1 — Raft Log Replication & Split-Brain', duration: 'Due 18 ก.พ.', size: '—', sortOrder: 2, contentPreview: 'โจทย์ Socratic: ds1' },

  // CS201 Resources
  { id: 'dsa-w1-d1', courseId: 'CS201', week: 1, weekTitle: 'Indexing Structures & Complexity', weekDate: '12–18 Aug', weekStatus: 'current', type: 'doc', title: 'Notes: AVL / B-Tree vs Hash Table', duration: '4 หน้า', size: '780 KB', sortOrder: 1, contentPreview: 'เปรียบเทียบเวลา Worst-case O(log N) กับ Amortized O(1) และความสามารถในการทำ Range Query' },
  { id: 'dsa-w1-a1', courseId: 'CS201', week: 1, weekTitle: 'Indexing Structures & Complexity', weekDate: '12–18 Aug', weekStatus: 'current', type: 'assignment', title: 'DSA1 — Balanced Trees vs Hash Tables', duration: 'Due 14 ก.พ.', size: '—', sortOrder: 2, contentPreview: 'โจทย์ Socratic: dsa1' },
];

function deterministicHash(seed) {
  return `0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 40)}`;
}

function buildCohortSessionsAndSubmissions() {
  const sessions = [];
  const submissions = [];
  const telemetry = [];

  // u_student_1 (Nattapat S.) — matches data.js exactly:
  // a0: graded 95, a1: graded 88, a2: active (not yet submitted!), a3: submitted (under review)
  sessions.push(
    {
      id: 'cs_u_student_1_a0',
      userId: 'u_student_1',
      assignmentId: 'a0',
      messages: [
        { id: 'a0m1', from: 'tutor', time: '09:40', text: 'ลูปชั้นนอกวนกี่รอบ แล้วชั้นในวนกี่รอบ?' },
        { id: 'a0m2', from: 'you', time: '09:42', text: 'วน n รอบทั้งสองชั้นครับ คูณกันได้ n^2 พอ n เพิ่ม 2 เท่า เวลาทำงานเพิ่ม 4 เท่า' },
        { id: 'a0m3', from: 'tutor', time: '09:43', nodeKind: 'resolution', nodeLabel: 'Quadratic Growth Proof', text: 'ถูกต้องครับ แล้วถ้าชั้นในลดขนาดลงทีละครึ่ง (n/2, n/4, ...) จนเป็น 2T(n/2)+n ตาม Master Theorem จะเป็นเท่าไร?' },
        { id: 'a0m4', from: 'you', time: '09:45', revision: true, text: 'จะได้ O(n log n) ครับ เพราะแต่ละชั้นรวมกันได้ n และมี log n ชั้น' },
      ],
      notes: [],
      depth: 95,
      effort: 92,
      frictionCount: 3,
      hintsUsed: 0,
      roundsCompleted: 2,
      startedAt: '2026-08-15T09:40:00.000Z',
    },
    {
      id: 'cs_u_student_1_a1',
      userId: 'u_student_1',
      assignmentId: 'a1',
      messages: [
        { id: 'a1m1', from: 'tutor', time: '14:05', text: 'วิธีที่คุณเลือก เดินให้ครบรอบตัวก่อน หรือพุ่งลึกไปสุดทางก่อน?' },
        { id: 'a1m2', from: 'you', time: '14:07', text: 'BFS ครับ เดินให้ครบรอบตัวก่อน เลยเจอทางที่ผ่านเมืองน้อยที่สุดก่อน' },
        { id: 'a1m3', from: 'tutor', time: '14:08', nodeKind: 'resolution', nodeLabel: 'BFS FIFO Invariant', text: 'เฉียบคมมาก! FIFO Queue ทำให้ BFS แตกกิ่งตามลำดับความลึก แล้วข้อเสียด้านหน่วยความจำของ BFS คืออะไร?' },
        { id: 'a1m4', from: 'you', time: '14:11', revision: true, text: 'เปลืองหน่วยความจำของ queue ครับ เพราะต้องเก็บโหนดทุกตัวในระดับกว้างสุดไว้พร้อมกัน' },
      ],
      notes: [],
      depth: 88,
      effort: 86,
      frictionCount: 5,
      hintsUsed: 0,
      roundsCompleted: 3,
      startedAt: '2026-08-26T14:05:00.000Z',
    },
    {
      id: 'cs_u_student_1_a2',
      userId: 'u_student_1',
      assignmentId: 'a2',
      messages: [
        { id: 'm1', from: 'tutor', time: '10:21', text: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?' },
        { id: 'm2', from: 'you', time: '10:22', text: 'เห็นชิ้นเดียวกันครับ เพราะยังไม่มีใครหยิบออก งานเลยถูกทำซ้ำ' },
        { id: 'm3', from: 'tutor', time: '10:24', nodeKind: 'friction', nodeLabel: 'TOCTOU Race Hazard', text: 'ถ้าให้หยิบได้ทีละคน จะแก้ได้ไหม แล้วต้องแลกกับอะไร?' },
        { id: 'm4', from: 'you', time: '10:26', revision: true, text: 'แก้ได้ครับ แต่อีก 3 คนต้องรอ ผมเลยจะแบ่งคิวเป็นหลายช่อง แล้วล็อกทีละช่อง' },
      ],
      notes: [],
      depth: 64,
      effort: 78,
      frictionCount: 4,
      hintsUsed: 0,
      roundsCompleted: 2,
      startedAt: '2026-09-09T10:21:00.000Z',
    },
    {
      id: 'cs_u_student_1_a3',
      userId: 'u_student_1',
      assignmentId: 'a3',
      messages: [
        { id: 'a3m1', from: 'tutor', time: '16:12', text: 'ตอนแคชเต็มครั้งแรก คุณทิ้งตัวไหน แล้วใช้อะไรเป็นเกณฑ์?' },
        { id: 'a3m2', from: 'you', time: '16:14', text: 'ทิ้งตัวที่ไม่ได้ใช้นานที่สุดครับ เพราะน่าจะถูกเรียกอีกน้อยที่สุด' },
        { id: 'a3m3', from: 'tutor', time: '16:15', nodeKind: 'resolution', nodeLabel: 'O(1) Doubly Linked Map', text: 'ถูกต้องครับ แล้วในกรณีที่มี Batch Scan อ่านข้อมูลมหาศาลรอบเดียว LRU จะเจอปัญหา Cache Pollution อย่างไร?' },
        { id: 'a3m4', from: 'you', time: '16:18', revision: true, text: 'ข้อมูลสแกนครั้งเดียวจะไล่ข้อมูลที่ใช้งานประจำออกจากแคชหมดครับ ต้องแก้ด้วย Scan-resistant policy' },
      ],
      notes: [],
      depth: 79,
      effort: 84,
      frictionCount: 6,
      hintsUsed: 0,
      roundsCompleted: 3,
      startedAt: '2026-09-03T16:12:00.000Z',
    }
  );

  const u1Subs = [
    {
      id: 'sub_u_student_1_a0', userId: 'u_student_1', assignmentId: 'a0',
      depth: 95, effort: 92, score: 95,
      rubricScores: { Correctness: 39, Efficiency: 28, 'Concurrency Handling': 19, 'Explanation Quality': 9 },
      feedback: 'อธิบาย Big-O ของ loop ซ้อนได้ครบ และไล่เคสที่ทำให้เป็น O(n log n) ได้เอง',
      status: 'graded', triageBand: 'green', submittedAt: '2026-08-17T10:00:00.000Z',
    },
    {
      id: 'sub_u_student_1_a1', userId: 'u_student_1', assignmentId: 'a1',
      depth: 88, effort: 86, score: 88,
      rubricScores: { Correctness: 36, Efficiency: 26, 'Concurrency Handling': 17, 'Explanation Quality': 9 },
      feedback: 'เลือก BFS ถูกจังหวะ แต่ยังอธิบายต้นทุนหน่วยความจำของ queue ได้ไม่ชัด',
      status: 'graded', triageBand: 'green', submittedAt: '2026-08-28T14:20:00.000Z',
    },
    {
      id: 'sub_u_student_1_a3', userId: 'u_student_1', assignmentId: 'a3',
      depth: 79, effort: 84, score: 81,
      rubricScores: { Correctness: 33, Efficiency: 24, 'Concurrency Handling': 16, 'Explanation Quality': 8 },
      feedback: 'ส่งครบทุกรอบแล้ว รอผู้สอนตรวจรายงาน PoT',
      status: 'submitted', triageBand: 'growth', submittedAt: '2026-09-04T16:25:00.000Z',
    },
  ];
  for (const s of u1Subs) {
    const sess = sessions.find((x) => x.userId === s.userId && x.assignmentId === s.assignmentId);
    const potHash = deterministicHash(`${s.userId}|${s.assignmentId}|seed`);
    submissions.push({
      ...s,
      turnCount: sess.messages.length,
      dialogue: sess.messages,
      graphNodes: sess.messages.filter((m) => m.from === 'tutor').map((m, idx) => ({
        id: `n_${s.assignmentId}_${idx + 1}`,
        label: m.nodeLabel || 'Socratic Probe',
        kind: m.nodeKind || 'hypothesis',
        time: m.time,
        depth: s.depth,
      })),
      codeSnippet: '',
      potHash,
      signature: generatePotSignature({
        potHash,
        userId: s.userId,
        assignmentId: s.assignmentId,
        depth: s.depth,
        score: s.score,
        submittedAt: s.submittedAt,
      }),
      flagReason: null,
      weakTopic: null,
    });
  }

  // Cohort profiles for the 9 additional students on A2 (and earlier A0/A1/A3)
  const cohortProfiles = [
    // Green Pass
    { userId: 'u_student_2', band: 'green', a2: { depth: 88, effort: 92, score: 91, rounds: 3, friction: 2, paste: false, flag: null, weak: null, submittedAt: '2026-09-10T09:15:00.000Z' }, prev: [82, 85, 86] },
    { userId: 'u_student_3', band: 'green', a2: { depth: 86, effort: 90, score: 89, rounds: 3, friction: 2, paste: false, flag: null, weak: null, submittedAt: '2026-09-10T11:20:00.000Z' }, prev: [79, 83, 84] },
    { userId: 'u_student_4', band: 'green', a2: { depth: 85, effort: 89, score: 88, rounds: 3, friction: 3, paste: false, flag: null, weak: null, submittedAt: '2026-09-10T14:05:00.000Z' }, prev: [76, 80, 83] },
    // Growth
    { userId: 'u_student_5', band: 'growth', a2: { depth: 64, effort: 78, score: 74, rounds: 4, friction: 4, paste: false, flag: null, weak: 'Concurrency', submittedAt: '2026-09-11T19:40:00.000Z' }, prev: [52, 58, 60] },
    { userId: 'u_student_6', band: 'growth', a2: { depth: 62, effort: 76, score: 72, rounds: 4, friction: 4, paste: false, flag: null, weak: 'Synchronization', submittedAt: '2026-09-11T20:15:00.000Z' }, prev: [49, 55, 59] },
    { userId: 'u_student_7', band: 'growth', a2: { depth: 58, effort: 71, score: 69, rounds: 3, friction: 3, paste: false, flag: null, weak: 'Concurrency', submittedAt: '2026-09-11T21:10:00.000Z' }, prev: [44, 51, 56] },
    // Flagged
    { userId: 'u_student_8', band: 'flagged', a2: { depth: 22, effort: 32, score: 38, rounds: 1, friction: 3, paste: true, flag: 'Paste Detected', weak: 'Concurrency', submittedAt: '2026-09-12T22:50:00.000Z' }, prev: [58, 52, 41] },
    { userId: 'u_student_9', band: 'flagged', a2: { depth: 18, effort: 28, score: 34, rounds: 1, friction: 4, paste: true, flag: 'Paste Detected', weak: 'Memory Leak', submittedAt: '2026-09-12T23:10:00.000Z' }, prev: [63, 55, 39] },
    { userId: 'u_student_10', band: 'flagged', a2: { depth: 24, effort: 35, score: 42, rounds: 2, friction: 3, paste: false, flag: 'Logic unchanged across iterations', weak: 'Deadlock', submittedAt: '2026-09-12T23:30:00.000Z' }, prev: [61, 56, 44] },
  ];

  for (const p of cohortProfiles) {
    // Seed A2 session + submission
    const a2Dialogue = p.band === 'green'
      ? [
          { id: `${p.userId}_a2_1`, from: 'tutor', time: '09:00', text: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?' },
          { id: `${p.userId}_a2_2`, from: 'you', time: '09:04', text: 'เห็นชิ้นเดียวกันครับ เกิด TOCTOU race condition ต้องใช้ mutex หรือ atomic compare-and-swap ครอบขั้นตอนตรวจและหยิบงาน' },
          { id: `${p.userId}_a2_3`, from: 'tutor', time: '09:06', nodeKind: 'friction', nodeLabel: 'Lock Contention Trade-off', text: 'ถ้า 4 worker แย่ง lock เดียวกันตลอด throughput จะตกลงไหม แล้วจะลด contention ยังไง?' },
          { id: `${p.userId}_a2_4`, from: 'you', time: '09:11', revision: true, text: 'ลดด้วย work-stealing หรือ lock-free CAS queue พร้อม tagged pointer ป้องกัน ABA problem ครับ' },
          { id: `${p.userId}_a2_5`, from: 'tutor', time: '09:13', nodeKind: 'resolution', nodeLabel: 'Lock-Free CAS & ABA Guard', text: 'เยี่ยมมากครับ อธิบาย invariant และ trade-off ได้ครบถ้วน' },
        ]
      : p.band === 'growth'
        ? [
            { id: `${p.userId}_a2_1`, from: 'tutor', time: '19:10', text: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?' },
            { id: `${p.userId}_a2_2`, from: 'you', time: '19:14', text: 'อาจจะเห็นซ้ำครับ ผมคิดว่าจะใส่ boolean flag เช็กว่ามีคนหยิบหรือยัง' },
            { id: `${p.userId}_a2_3`, from: 'tutor', time: '19:16', nodeKind: 'friction', nodeLabel: 'TOCTOU Concurrency Hazard', text: 'ระวัง TOCTOU! ถ้า worker สองตัวเช็ก flag พร้อมกันตอนเป็น false ทั้งคู่ จะเกิดอะไรขึ้น?' },
            { id: `${p.userId}_a2_4`, from: 'you', time: '19:25', revision: true, text: 'จริงด้วยครับ ต้องเปลี่ยนไปใช้ mutex lock ครอบ critical section ตอน dequeue แทน' },
            { id: `${p.userId}_a2_5`, from: 'tutor', time: '19:28', nodeKind: 'resolution', nodeLabel: 'Mutex Critical Section', text: 'ดีขึ้นมากครับ ลองพิจารณาด้วยว่าถ้าถือ lock นานเกินไปจะกระทบความเร็วอย่างไร' },
          ]
        : [
            { id: `${p.userId}_a2_1`, from: 'tutor', time: '22:40', text: 'ถ้าสองคนมองคิวพร้อมกัน ทั้งคู่จะเห็นงานชิ้นเดียวกันไหม?' },
            { id: `${p.userId}_a2_2`, from: 'you', time: '22:45', text: 'ใช้ lock ป้องกันครับ' },
            { id: `${p.userId}_a2_3`, from: 'tutor', time: '22:46', nodeKind: 'friction', nodeLabel: 'Shallow Lock Justification', text: 'ล็อกตรงไหน ครอบขอบเขตเท่าไร และป้องกัน deadlock อย่างไร?' },
          ];

    sessions.push({
      id: `cs_${p.userId}_a2`,
      userId: p.userId,
      assignmentId: 'a2',
      messages: a2Dialogue,
      notes: [],
      depth: p.a2.depth,
      effort: p.a2.effort,
      frictionCount: p.a2.friction,
      hintsUsed: p.band === 'flagged' ? 2 : 0,
      roundsCompleted: p.a2.rounds,
      startedAt: p.a2.submittedAt,
    });

    const a2Hash = deterministicHash(`${p.userId}|a2|seed`);
    submissions.push({
      id: `sub_${p.userId}_a2`,
      userId: p.userId,
      assignmentId: 'a2',
      depth: p.a2.depth,
      effort: p.a2.effort,
      score: p.a2.score,
      rubricScores: {
        'Concurrency Correctness': Math.round(p.a2.score * 0.3),
        'Synchronization Reasoning': Math.round(p.a2.score * 0.25),
        'Deadlock Avoidance': Math.round(p.a2.score * 0.2),
        'Complexity & Performance': Math.round(p.a2.score * 0.15),
        'Evidence & Revision': Math.round(p.a2.score * 0.1),
      },
      feedback: p.band === 'green'
        ? 'วิเคราะห์ race condition, atomic CAS และ trade-off ได้ครบถ้วน'
        : p.band === 'growth'
          ? 'ปรับแนวคิดจาก boolean flag มาเป็น mutex ได้ดี หลังเจอ cognitive friction'
          : 'คำตอบสั้นผิดปกติหรือพบการวางโค้ดโดยไม่ผ่านการอธิบายเหตุผล',
      turnCount: a2Dialogue.length,
      dialogue: a2Dialogue,
      graphNodes: a2Dialogue.filter((m) => m.from === 'tutor').map((m, idx) => ({
        id: `n_${p.userId}_a2_${idx + 1}`,
        label: m.nodeLabel || 'Initial Probe',
        kind: m.nodeKind || 'hypothesis',
        time: m.time,
        depth: p.a2.depth,
      })),
      codeSnippet: '',
      potHash: a2Hash,
      signature: generatePotSignature({
        potHash: a2Hash,
        userId: p.userId,
        assignmentId: 'a2',
        depth: p.a2.depth,
        score: p.a2.score,
        submittedAt: p.a2.submittedAt,
      }),
      status: 'submitted',
      triageBand: p.band,
      flagReason: p.a2.flag,
      weakTopic: p.a2.weak,
      submittedAt: p.a2.submittedAt,
    });

    if (p.a2.paste) {
      telemetry.push({
        id: `tel_${p.userId}_a2_paste`,
        userId: p.userId,
        assignmentId: 'a2',
        eventType: 'paste',
        payload: { charCount: 412, lines: 18, isCodeSnippet: true, snippet: 'pthread_mutex_lock(&q->lock); ...' },
        createdAt: p.a2.submittedAt,
      });
    }

    // Seed A0, A1, A3 submissions for trend analytics & history cycles
    const prevAssignments = [
      { aid: 'a0', depth: p.prev[0], status: 'graded', at: '2026-08-18T14:00:00.000Z' },
      { aid: 'a1', depth: p.prev[1], status: 'graded', at: '2026-08-29T15:00:00.000Z' },
      { aid: 'a3', depth: p.prev[2], status: 'submitted', at: '2026-09-05T16:00:00.000Z' },
    ];
    for (const pa of prevAssignments) {
      const score = Math.min(99, Math.max(40, pa.depth + 3));
      const band = pa.depth >= 82 ? 'green' : pa.depth < 45 ? 'flagged' : 'growth';
      const potHash = deterministicHash(`${p.userId}|${pa.aid}|seed`);
      const dialogue = [
        { id: `${p.userId}_${pa.aid}_1`, from: 'tutor', time: '14:00', text: 'ลองอธิบายสมมติฐานหลักของโจทย์ข้อนี้' },
        { id: `${p.userId}_${pa.aid}_2`, from: 'you', time: '14:04', text: 'วิเคราะห์จากเงื่อนไขเวลาและโครงสร้างข้อมูลที่เหมาะสมครับ' },
      ];
      sessions.push({
        id: `cs_${p.userId}_${pa.aid}`,
        userId: p.userId,
        assignmentId: pa.aid,
        messages: dialogue,
        notes: [],
        depth: pa.depth,
        effort: Math.min(96, pa.depth + 4),
        frictionCount: band === 'flagged' ? 3 : 2,
        hintsUsed: 0,
        roundsCompleted: band === 'flagged' ? 1 : 3,
        startedAt: pa.at,
      });
      submissions.push({
        id: `sub_${p.userId}_${pa.aid}`,
        userId: p.userId,
        assignmentId: pa.aid,
        depth: pa.depth,
        effort: Math.min(96, pa.depth + 4),
        score,
        rubricScores: { Correctness: Math.round(score * 0.4), Efficiency: Math.round(score * 0.3), Explanation: Math.round(score * 0.3) },
        feedback: 'บันทึกผลการวิเคราะห์จาก Socratic Engine',
        turnCount: 2,
        dialogue,
        graphNodes: [{ id: `n_${p.userId}_${pa.aid}_1`, label: 'Core Hypothesis', kind: 'resolution', time: '14:04', depth: pa.depth }],
        codeSnippet: '',
        potHash,
        signature: generatePotSignature({ potHash, userId: p.userId, assignmentId: pa.aid, depth: pa.depth, score, submittedAt: pa.at }),
        status: pa.status,
        triageBand: band,
        flagReason: band === 'flagged' ? 'Low reasoning depth' : null,
        weakTopic: band === 'flagged' ? (pa.aid === 'a3' ? 'Memory / Cache' : 'Complexity') : null,
        submittedAt: pa.at,
      });
    }
  }

  return { sessions, submissions, telemetry };
}

export async function seedCoreData(pool, { seedDemoUsers = false, bcryptRounds = 10 } = {}) {
  // 1. Seed courses (always idempotent)
  for (const c of COURSES) {
    await pool.query(
      `INSERT INTO courses (id, code, title, dept, level, instructor_id, instructor_name, instructor_initials, credits, schedule, location, seats_total, prerequisites, description, rating, reviews_count, tags)
       VALUES ($1,$2,$3,$4,$5,(SELECT id FROM users WHERE id = $6),$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO NOTHING`,
      [
        c.id, c.code, c.title, c.dept, c.level, c.instructorId, c.instructorName, c.instructorInitials,
        c.credits, c.schedule, c.location, c.seatsTotal, JSON.stringify(c.prerequisites), c.description,
        c.rating, c.reviewsCount, JSON.stringify(c.tags),
      ]
    );
  }

  // 2. Seed rubrics
  for (const r of RUBRICS) {
    await pool.query(
      `INSERT INTO rubrics (id, course_id, name, note, version, is_preset, criteria, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,(SELECT id FROM users WHERE id = 'u_instructor_1'))
       ON CONFLICT (id) DO NOTHING`,
      [r.id, r.courseId, r.name, r.note, r.version, r.isPreset, JSON.stringify(r.criteria)]
    );
  }

  // 3. Seed assignments
  for (const a of ASSIGNMENTS) {
    await pool.query(
      `INSERT INTO assignments (id, code, course_id, title, topic, goal, statement, steps, constraints, starter_prompt, starter_code, deadline, phase, sort_order, rubric_id, rubric_version, rubric_criteria, summary, max_rounds, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,(SELECT id FROM users WHERE id = 'u_instructor_1'))
       ON CONFLICT (id) DO NOTHING`,
      [
        a.id, a.code, a.courseId, a.title, a.topic, a.goal, a.statement,
        JSON.stringify(a.steps), JSON.stringify(a.constraints), a.starterPrompt, a.starterCode,
        a.deadline, a.phase, a.sortOrder, a.rubricId, a.rubricVersion, JSON.stringify(a.rubricCriteria),
        a.summary, a.maxRounds,
      ]
    );
  }

  // 4. Seed assignment questions
  for (const q of SEED_QUESTIONS) {
    await pool.query(
      `INSERT INTO assignment_questions (id, assignment_id, text, type, level, sort_order, asked_count, breakthrough_count, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,(SELECT id FROM users WHERE id = 'u_instructor_1'))
       ON CONFLICT (id) DO NOTHING`,
      [q.id, q.assignmentId, q.text, q.type, q.level, q.sortOrder, q.askedCount, q.breakthroughCount]
    );
  }

  // 5. Seed resources
  for (const res of RESOURCES) {
    await pool.query(
      `INSERT INTO resources (id, course_id, week, week_title, week_date, week_status, type, title, duration, size, content_preview, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (id) DO NOTHING`,
      [
        res.id, res.courseId, res.week, res.weekTitle, res.weekDate, res.weekStatus,
        res.type, res.title, res.duration, res.size, res.contentPreview, res.sortOrder,
      ]
    );
  }

  // 6. Seed cycle logs (idempotent)
  const cycleLogs = [
    { id: 'cl_a4_1', assignmentId: 'a4', title: 'Cycle created', description: 'สร้างจาก template A3 แล้วปรับ constraint เป็น distributed', tone: 'blue', isFriction: false, createdAt: '2026-09-01T09:00:00.000Z' },
    { id: 'cl_a4_2', assignmentId: 'a4', title: 'Rubric v2.1 drafted', description: 'เพิ่มน้ำหนัก Explanation Quality รอ TA ยืนยัน', tone: 'orange', isFriction: false, createdAt: '2026-09-03T11:00:00.000Z' },
    { id: 'cl_a2_1', assignmentId: 'a2', title: 'Published to cohort', description: 'เผยแพร่พร้อม rubric v2.1 และเปิด Socratic 3 รอบ', tone: 'blue', isFriction: false, createdAt: '2026-08-29T08:00:00.000Z' },
    { id: 'cl_a2_2', assignmentId: 'a2', title: 'Friction alert — Concurrency', description: 'ระบบแจ้งว่าผู้เรียนสะดุดที่ shared queue ที่ยัง thread-safe ไม่ครบ', tone: 'orange', isFriction: true, createdAt: '2026-09-05T15:30:00.000Z' },
    { id: 'cl_a2_3', assignmentId: 'a2', title: 'Hint layer adjusted', description: 'ปรับ hint รอบ 2 เพื่อให้นักศึกษาไล่เหตุผลเอง', tone: 'green', isFriction: false, createdAt: '2026-09-08T10:00:00.000Z' },
    { id: 'cl_a3_1', assignmentId: 'a3', title: 'Published to cohort', description: 'เผยแพร่พร้อม rubric v2.0 (เพิ่มน้ำหนัก Efficiency)', tone: 'blue', isFriction: false, createdAt: '2026-08-22T09:00:00.000Z' },
    { id: 'cl_a3_2', assignmentId: 'a3', title: 'Submissions closed', description: 'ปิดรับงานแล้ว — กำลังตรวจคำตอบและ PoT', tone: 'orange', isFriction: false, createdAt: '2026-09-05T23:59:00.000Z' },
    { id: 'cl_a1_1', assignmentId: 'a1', title: 'Published to cohort', description: 'เผยแพร่ · rubric v1.3', tone: 'blue', isFriction: false, createdAt: '2026-08-12T09:00:00.000Z' },
    { id: 'cl_a1_2', assignmentId: 'a1', title: 'Grades returned', description: 'คืนคะแนนพร้อมรายงาน PoT รายคน', tone: 'green', isFriction: false, createdAt: '2026-08-29T18:00:00.000Z' },
    { id: 'cl_a0_1', assignmentId: 'a0', title: 'Published to cohort', description: 'งานอุ่นเครื่อง · rubric v1.2', tone: 'blue', isFriction: false, createdAt: '2026-08-05T09:00:00.000Z' },
    { id: 'cl_a0_2', assignmentId: 'a0', title: 'Grades returned', description: 'คืนคะแนนครบทุกคนแล้ว', tone: 'green', isFriction: false, createdAt: '2026-08-18T18:00:00.000Z' },
    { id: 'cl_os1_1', assignmentId: 'os1', title: 'Published to cohort', description: 'เปิดรับงาน OS1 สำหรับวิชา CS230', tone: 'blue', isFriction: false, createdAt: '2026-09-01T09:00:00.000Z' },
    { id: 'cl_os2_1', assignmentId: 'os2', title: 'Cycle created', description: 'ร่างโจทย์ Virtual Memory รอตรวจสอบ', tone: 'orange', isFriction: false, createdAt: '2026-09-05T10:00:00.000Z' },
    { id: 'cl_se1_1', assignmentId: 'se1', title: 'Published to cohort', description: 'เปิดรับงาน SE1 สำหรับวิชา CS245', tone: 'blue', isFriction: false, createdAt: '2026-09-02T09:00:00.000Z' },
    { id: 'cl_ds1_1', assignmentId: 'ds1', title: 'Published to cohort', description: 'เปิดรับงาน DS1 สำหรับวิชา CS318', tone: 'blue', isFriction: false, createdAt: '2026-09-03T09:00:00.000Z' },
    { id: 'cl_dsa1_1', assignmentId: 'dsa1', title: 'Published to cohort', description: 'เปิดรับงาน DSA1 สำหรับวิชา CS201', tone: 'blue', isFriction: false, createdAt: '2026-09-04T09:00:00.000Z' },
  ];
  for (const cl of cycleLogs) {
    await pool.query(
      `INSERT INTO cycle_logs (id, assignment_id, title, description, tone, is_friction, created_by, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,(SELECT id FROM users WHERE id = 'u_instructor_1'),$7)
       ON CONFLICT (id) DO NOTHING`,
      [cl.id, cl.assignmentId, cl.title, cl.description, cl.tone, cl.isFriction, cl.createdAt]
    );
  }

  if (!seedDemoUsers) return;

  // 7. Seed 9 extra demo students (only if missing)
  let sharedHash = null;
  for (const s of EXTRA_DEMO_STUDENTS) {
    const existing = await pool.query('SELECT id FROM users WHERE id = $1 OR email = $2', [s.id, s.email]);
    if (existing.rows.length === 0) {
      if (!sharedHash) sharedHash = await bcrypt.hash('student123', bcryptRounds);
      await pool.query(
        `INSERT INTO users (id, email, password_hash, name, initials, role, student_id, major, department, integrity_score, enrolled_courses, teaching_courses, created_at)
         VALUES ($1,$2,$3,$4,$5,'student',$6,'Computer Science','Engineering',$7,$8,'[]'::jsonb,'2026-09-01T00:00:00.000Z')
         ON CONFLICT (email) DO NOTHING`,
        [s.id, s.email, sharedHash, s.name, s.initials, s.studentId, s.integrityScore, JSON.stringify(['CS211: Algorithm Design'])]
      );
    }
  }

  // 8. Enrollments: all 10 students in cs211, plus u_student_1 in cs201 & cs230
  const allStudents = ['u_student_1', ...EXTRA_DEMO_STUDENTS.map((s) => s.id)];
  for (const uid of allStudents) {
    await pool.query(
      `INSERT INTO enrollments (id, user_id, course_id, status)
       SELECT $1, id, 'cs211', 'enrolled' FROM users WHERE id = $2
       ON CONFLICT (user_id, course_id) DO NOTHING`,
      [`enr_${uid}_cs211`, uid]
    );
  }
  for (const cid of ['cs201', 'cs230', 'cs245', 'cs318']) {
    await pool.query(
      `INSERT INTO enrollments (id, user_id, course_id, status)
       SELECT $1, id, $2, 'enrolled' FROM users WHERE id = 'u_student_1'
       ON CONFLICT (user_id, course_id) DO NOTHING`,
      [`enr_u_student_1_${cid}`, cid]
    );
  }
  const multiCourseEnrollments = [
    { cid: 'cs230', uids: ['u_student_2', 'u_student_5', 'u_student_8'] },
    { cid: 'cs245', uids: ['u_student_3', 'u_student_6', 'u_student_9'] },
    { cid: 'cs318', uids: ['u_student_2', 'u_student_4', 'u_student_10'] },
    { cid: 'cs201', uids: ['u_student_3', 'u_student_5', 'u_student_7'] },
  ];
  for (const grp of multiCourseEnrollments) {
    for (const uid of grp.uids) {
      await pool.query(
        `INSERT INTO enrollments (id, user_id, course_id, status)
         SELECT $1, id, $2, 'enrolled' FROM users WHERE id = $3
         ON CONFLICT (user_id, course_id) DO NOTHING`,
        [`enr_${uid}_${grp.cid}`, grp.cid, uid]
      );
    }
  }

  // 9. Sessions, submissions, telemetry (only when submissions table is empty so user edits/deletes stick)
  const { rows: subCountRows } = await pool.query('SELECT count(*)::int AS cnt FROM submissions');
  if (subCountRows[0].cnt === 0) {
    const { sessions, submissions, telemetry } = buildCohortSessionsAndSubmissions();
    for (const sess of sessions) {
      await pool.query(
        `INSERT INTO canvas_sessions (id, user_id, assignment_id, messages, notes, depth, effort, friction_count, hints_used, rounds_completed, started_at, updated_at)
         SELECT $1, id, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11 FROM users WHERE id = $2
         ON CONFLICT (user_id, assignment_id) DO NOTHING`,
        [
          sess.id, sess.userId, sess.assignmentId,
          JSON.stringify(sess.messages), JSON.stringify(sess.notes),
          sess.depth, sess.effort, sess.frictionCount, sess.hintsUsed, sess.roundsCompleted, sess.startedAt,
        ]
      );
    }

    for (const sub of submissions) {
      await pool.query(
        `INSERT INTO submissions (id, user_id, assignment_id, depth, effort, score, rubric_scores, feedback, turn_count, dialogue, graph_nodes, code_snippet, pot_hash, signature, status, triage_band, flag_reason, weak_topic, submitted_at, updated_at)
         SELECT $1, id, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $19 FROM users WHERE id = $2
         ON CONFLICT (user_id, assignment_id) DO NOTHING`,
        [
          sub.id, sub.userId, sub.assignmentId, sub.depth, sub.effort, sub.score,
          JSON.stringify(sub.rubricScores), sub.feedback, sub.turnCount,
          JSON.stringify(sub.dialogue), JSON.stringify(sub.graphNodes), sub.codeSnippet,
          sub.potHash, sub.signature, sub.status, sub.triageBand, sub.flagReason, sub.weakTopic, sub.submittedAt,
        ]
      );
    }

    for (const tel of telemetry) {
      await pool.query(
        `INSERT INTO telemetry_logs (id, user_id, assignment_id, event_type, payload, created_at)
         SELECT $1, id, $3, $4, $5, $6 FROM users WHERE id = $2
         ON CONFLICT (id) DO NOTHING`,
        [tel.id, tel.userId, tel.assignmentId, tel.eventType, JSON.stringify(tel.payload), tel.createdAt]
      );
    }
  }

  // 9b. Multi-course sessions, submissions & telemetry (for CS230, CS245, CS318, CS201)
  const { rows: multiSubRows } = await pool.query(
    `SELECT count(*)::int AS cnt FROM submissions WHERE assignment_id IN ('os1','se1','ds1','dsa1')`
  );
  if (multiSubRows[0].cnt === 0) {
    const multiSeeds = [
      { userId: 'u_student_2', aid: 'os1', depth: 87, effort: 90, score: 89, band: 'green', weak: null, flag: null, paste: false, topic: 'Scheduling', at: '2026-09-14T10:00:00.000Z' },
      { userId: 'u_student_5', aid: 'os1', depth: 66, effort: 78, score: 74, band: 'growth', weak: 'Scheduling', flag: null, paste: false, topic: 'Scheduling', at: '2026-09-14T11:30:00.000Z' },
      { userId: 'u_student_8', aid: 'os1', depth: 28, effort: 34, score: 39, band: 'flagged', weak: 'Starvation', flag: 'Paste Detected', paste: true, topic: 'Scheduling', at: '2026-09-14T22:15:00.000Z' },

      { userId: 'u_student_3', aid: 'se1', depth: 85, effort: 88, score: 87, band: 'green', weak: null, flag: null, paste: false, topic: 'Architecture', at: '2026-09-15T09:20:00.000Z' },
      { userId: 'u_student_6', aid: 'se1', depth: 63, effort: 74, score: 71, band: 'growth', weak: 'Circuit Breaker', flag: null, paste: false, topic: 'Architecture', at: '2026-09-15T13:10:00.000Z' },
      { userId: 'u_student_9', aid: 'se1', depth: 31, effort: 38, score: 41, band: 'flagged', weak: 'Retry Storm', flag: 'Paste Detected', paste: true, topic: 'Architecture', at: '2026-09-15T21:40:00.000Z' },

      { userId: 'u_student_2', aid: 'ds1', depth: 90, effort: 93, score: 92, band: 'green', weak: null, flag: null, paste: false, topic: 'Consensus', at: '2026-09-16T10:45:00.000Z' },
      { userId: 'u_student_4', aid: 'ds1', depth: 84, effort: 87, score: 86, band: 'green', weak: null, flag: null, paste: false, topic: 'Consensus', at: '2026-09-16T14:20:00.000Z' },
      { userId: 'u_student_10', aid: 'ds1', depth: 36, effort: 42, score: 45, band: 'flagged', weak: 'Split-Brain', flag: 'Logic unchanged across iterations', paste: false, topic: 'Consensus', at: '2026-09-16T23:05:00.000Z' },

      { userId: 'u_student_3', aid: 'dsa1', depth: 89, effort: 91, score: 90, band: 'green', weak: null, flag: null, paste: false, topic: 'Data Structures', at: '2026-09-13T09:30:00.000Z' },
      { userId: 'u_student_5', aid: 'dsa1', depth: 68, effort: 79, score: 75, band: 'growth', weak: 'Range Query', flag: null, paste: false, topic: 'Data Structures', at: '2026-09-13T16:15:00.000Z' },
      { userId: 'u_student_7', aid: 'dsa1', depth: 61, effort: 72, score: 69, band: 'growth', weak: 'Hash Collision', flag: null, paste: false, topic: 'Data Structures', at: '2026-09-13T18:50:00.000Z' },
    ];

    for (const ms of multiSeeds) {
      const dialogue = [
        { id: `${ms.userId}_${ms.aid}_1`, from: 'tutor', time: '10:00', text: `ลองอธิบายสมมติฐานหลักของโจทย์ ${ms.aid.toUpperCase()}` },
        { id: `${ms.userId}_${ms.aid}_2`, from: 'you', time: '10:05', text: `วิเคราะห์เงื่อนไขและข้อแลกเปลี่ยนเรื่อง ${ms.topic} เพื่อป้องกันความผิดพลาดครับ` },
        { id: `${ms.userId}_${ms.aid}_3`, from: 'tutor', time: '10:07', nodeKind: ms.band === 'flagged' ? 'friction' : 'resolution', nodeLabel: ms.band === 'flagged' ? 'Shallow Reasoning' : `${ms.topic} Proof`, text: 'สรุปข้อจำกัดและกรณีสุดขอบได้ชัดเจน' },
      ];
      await pool.query(
        `INSERT INTO canvas_sessions (id, user_id, assignment_id, messages, notes, depth, effort, friction_count, hints_used, rounds_completed, started_at, updated_at)
         SELECT $1, id, $3, $4, '[]'::jsonb, $5, $6, $7, 0, $8, $9, $9 FROM users WHERE id = $2
         ON CONFLICT (user_id, assignment_id) DO NOTHING`,
        [`cs_${ms.userId}_${ms.aid}`, ms.userId, ms.aid, JSON.stringify(dialogue), ms.depth, ms.effort, ms.band === 'flagged' ? 3 : 2, ms.band === 'flagged' ? 1 : 3, ms.at]
      );

      const potHash = deterministicHash(`${ms.userId}|${ms.aid}|seed`);
      const signature = generatePotSignature({
        potHash,
        userId: ms.userId,
        assignmentId: ms.aid,
        depth: ms.depth,
        score: ms.score,
        submittedAt: ms.at,
      });

      await pool.query(
        `INSERT INTO submissions (id, user_id, assignment_id, depth, effort, score, rubric_scores, feedback, turn_count, dialogue, graph_nodes, code_snippet, pot_hash, signature, status, triage_band, flag_reason, weak_topic, submitted_at, updated_at)
         SELECT $1, id, $3, $4, $5, $6, $7, $8, $9, $10, $11, '', $12, $13, 'submitted', $14, $15, $16, $17, $17 FROM users WHERE id = $2
         ON CONFLICT (user_id, assignment_id) DO NOTHING`,
        [
          `sub_${ms.userId}_${ms.aid}`,
          ms.userId,
          ms.aid,
          ms.depth,
          ms.effort,
          ms.score,
          JSON.stringify({ Understanding: Math.round(ms.score * 0.4), Reasoning: Math.round(ms.score * 0.35), Revision: Math.round(ms.score * 0.25) }),
          ms.band === 'flagged' ? 'พบความผิดปกติระหว่างการคิด รอตรวจสอบ' : `สรุปการวิเคราะห์ ${ms.topic} ผ่านเกณฑ์`,
          dialogue.length,
          JSON.stringify(dialogue),
          JSON.stringify([{ id: `n_${ms.userId}_${ms.aid}_1`, label: ms.topic, kind: ms.band === 'flagged' ? 'friction' : 'resolution', time: '10:07', depth: ms.depth }]),
          potHash,
          signature,
          ms.band,
          ms.flag,
          ms.weak,
          ms.at,
        ]
      );

      if (ms.paste) {
        await pool.query(
          `INSERT INTO telemetry_logs (id, user_id, assignment_id, event_type, payload, created_at)
           SELECT $1, id, $3, 'paste', $4, $5 FROM users WHERE id = $2
           ON CONFLICT (id) DO NOTHING`,
          [`tel_${ms.userId}_${ms.aid}_paste`, ms.userId, ms.aid, JSON.stringify({ charCount: 380, lines: 14, isCodeSnippet: true, snippet: '// pasted solution snippet ...' }), ms.at]
        );
      }
    }
  }

  // 10. Resource progress for u_student_1
  for (const rid of ['w1-v1', 'w1-d1', 'w1-s1', 'w1-ws1', 'w2-v1']) {
    await pool.query(
      `INSERT INTO resource_progress (user_id, resource_id)
       SELECT id, $1 FROM users WHERE id = 'u_student_1'
       ON CONFLICT (user_id, resource_id) DO NOTHING`,
      [rid]
    );
  }

  // 11. Notifications
  const notifs = [
    {
      id: 'notif_stu_a2', userId: 'u_student_1',
      title: 'A2 — Concurrent Task Scheduler เปิดรับงานแล้ว',
      description: 'เหลืออีก 1 รอบในการอธิบาย trade-off ของ fine-grained lock',
      tone: 'brand', assignmentId: 'a2',
    },
    {
      id: 'notif_stu_a1', userId: 'u_student_1',
      title: 'คืนคะแนน A1 — Graph Traversal Trade-offs (88/100)',
      description: 'อาจารย์ตรวจ PoT และให้ข้อเสนอแนะเรียบร้อยแล้ว',
      tone: 'green', assignmentId: 'a1',
    },
    {
      id: 'notif_inst_flag', userId: 'u_instructor_1',
      title: 'ตรวจพบ Paste Alert ใน A2 (3 คน)',
      description: 'Worachai R., Pimnara L. และ Chanon K. อยู่ในกลุ่ม Flagged รอตรวจสอบ',
      tone: 'red', assignmentId: 'a2',
    },
  ];
  for (const n of notifs) {
    await pool.query(
      `INSERT INTO notifications (id, user_id, title, description, tone, assignment_id)
       SELECT $1, id, $3, $4, $5, $6 FROM users WHERE id = $2
       ON CONFLICT (id) DO NOTHING`,
      [n.id, n.userId, n.title, n.description, n.tone, n.assignmentId]
    );
  }
}
