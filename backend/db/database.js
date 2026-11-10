import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_FILE = path.join(DATA_DIR, 'pot_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed data
function getInitialSeed() {
  const salt = bcrypt.genSaltSync(10);
  return {
    users: [
      {
        id: 'u_student_1',
        email: 'student@pot.edu',
        passwordHash: bcrypt.hashSync('student123', salt),
        name: 'Nattapat S.',
        initials: 'NS',
        role: 'student',
        studentId: 'B6501234',
        major: 'Computer Science',
        department: 'Engineering',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
        integrityScore: 98,
        enrolledCourses: ['CS211: Algorithm Design', 'CS230: Operating Systems'],
        createdAt: '2026-09-01T00:00:00.000Z',
      },
      {
        id: 'u_instructor_1',
        email: 'instructor@pot.edu',
        passwordHash: bcrypt.hashSync('instructor123', salt),
        name: 'Dr. Nattapong K.',
        initials: 'NK',
        role: 'instructor',
        department: 'Computer Engineering',
        title: 'Associate Professor',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
        integrityScore: 100,
        teachingCourses: ['CS211: Algorithm Design', 'CS318: Distributed Systems'],
        createdAt: '2026-08-15T00:00:00.000Z',
      },
    ],
    assignments: [
      {
        id: 'a0',
        code: 'A0',
        title: 'Complexity & Recurrence Relations',
        courseId: 'CS211',
        goal: 'Analyze algorithmic growth rates and prove time bounds using Master Theorem.',
        constraints: 'O(N log N) asymptotic barrier; no exponential recursive fan-out.',
        starterPrompt: 'จงวิเคราะห์ความสัมพันธ์เวียนเกิด T(n) = 2T(n/2) + O(n) ว่าได้ Time Complexity เท่าใดและเพราะเหตุใด?',
        starterCode: '# Complexity Verification\ndef count_iterations(n):\n    total = 0\n    for i in range(n):\n        for j in range(n):\n            total += 1\n    return total\n',
        deadline: '2026-12-01T23:59:59.000Z',
        status: 'open',
      },
      {
        id: 'a1',
        code: 'A1',
        title: 'Graph Traversal & Shortest Path',
        courseId: 'CS211',
        goal: 'Formulate minimal hop traversals while avoiding infinite cycles in cyclic digraphs.',
        constraints: 'O(V + E) memory limit; visited state deduplication invariant.',
        starterPrompt: 'ทำไม BFS จึงรับประกัน Shortest Path บนกราฟที่ไม่มี Weight แต่วิธี DFS ไม่สามารถรับประกันได้?',
        starterCode: 'from collections import deque\ndef shortest_path_bfs(graph, start, end):\n    queue = deque([[start]])\n    visited = set([start])\n',
        deadline: '2026-12-05T23:59:59.000Z',
        status: 'open',
      },
      {
        id: 'a2',
        code: 'A2',
        title: 'Concurrent Task Scheduler',
        courseId: 'CS211',
        goal: 'Design a thread-safe task queue capable of handling parallel workers without race conditions.',
        constraints: 'Mutual exclusion on critical sections; zero lost updates; no deadlocks.',
        starterPrompt: 'หากมี Worker สองตัวพยายาม popTask() ออกจากคิวพร้อมกัน คุณจะป้องกันการหยิบงานซ้ำได้อย่างไร?',
        starterCode: 'class SafeQueue {\n  constructor() {\n    this.queue = [];\n    this.locked = false;\n  }\n  async popTask(workerId) {\n    while (this.locked) {\n      await sleep(1);\n    }\n    this.locked = true;\n    try {\n      if (this.queue.length > 0) return this.queue.shift();\n      return null;\n    } finally {\n      this.locked = false;\n    }\n  }\n}\n',
        deadline: '2026-12-10T23:59:59.000Z',
        status: 'open',
      },
      {
        id: 'a3',
        code: 'A3',
        title: 'Cache Eviction Policy',
        courseId: 'CS211',
        goal: 'Implement an LRU Cache with strict O(1) time complexity for get and put operations.',
        constraints: 'O(1) time complexity invariant; doubly linked list + hash map sync.',
        starterPrompt: 'ทำไมการใช้ Array ธรรมดาในการทำ LRU จึงไม่สามารถรักษาความเร็ว O(1) ได้ และโครงสร้างข้อมูลใดที่แก้ปัญหานี้ได้?',
        starterCode: 'class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.map = new Map();\n  }\n}\n',
        deadline: '2026-12-15T23:59:59.000Z',
        status: 'open',
      },
      {
        id: 'a4',
        code: 'A4',
        title: 'Distributed Consensus & Raft Election',
        courseId: 'CS211',
        goal: 'Prevent split-brain anomalies and guarantee quorum agreement across unreliable networks.',
        constraints: 'Quorum size = floor(N/2) + 1; monotonic term progression; leader heartbeat heartbeat interval.',
        starterPrompt: 'ในคลัสเตอร์ 5 โหนด หากเกิด Network Partition แบ่งโหนดเป็นกลุ่ม 2 โหนด และ 3 โหนด กลุ่มไหนสามารถเลือก Leader ได้ และเพราะเหตุใด?',
        starterCode: '// Raft Node Election State Machine\nclass RaftNode {\n  constructor(nodeId, peers) {\n    this.nodeId = nodeId;\n    this.peers = peers;\n    this.currentTerm = 0;\n    this.role = "Follower"; // Follower, Candidate, Leader\n    this.votedFor = null;\n  }\n}\n',
        deadline: '2026-12-20T23:59:59.000Z',
        status: 'open',
      },
    ],
    // Keyed by `${userId}_${assignmentId}` to prevent overwriting
    submissions: {},
    thoughtNodes: [],
    telemetryLogs: [],
    keystrokeSessions: [],
    remedialQuests: [],
    annotations: {},
  };
}

class Database {
  constructor() {
    this.data = null;
    this.init();
  }

  init() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = getInitialSeed();
        this.persist();
      }
    } catch (err) {
      console.error('Failed to read db file, initializing with fresh seed:', err);
      this.data = getInitialSeed();
      this.persist();
    }
  }

  persist() {
    try {
      const tmpFile = `${DB_FILE}.tmp.${Date.now()}`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpFile, DB_FILE); // Atomic write
    } catch (err) {
      console.error('CRITICAL: Failed to persist database to disk:', err);
    }
  }

  // --- Users ---
  findUserByEmail(email) {
    if (!email) return null;
    return this.data.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) || null;
  }

  findUserById(id) {
    return this.data.users.find((u) => u.id === id) || null;
  }

  createUser(userData) {
    this.data.users.push(userData);
    this.persist();
    return userData;
  }

  updateUser(id, updates) {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.persist();
      return this.data.users[idx];
    }
    return null;
  }

  // --- Assignments ---
  getAllAssignments() {
    return this.data.assignments;
  }

  getAssignmentById(id) {
    return this.data.assignments.find((a) => a.id === id) || null;
  }

  createAssignment(assignment) {
    this.data.assignments.push(assignment);
    this.persist();
    return assignment;
  }

  // --- Submissions (Fixed: User-specific Key) ---
  saveSubmission(userId, assignmentId, record) {
    const key = `${userId}_${assignmentId}`;
    this.data.submissions[key] = {
      ...record,
      userId,
      assignmentId,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.data.submissions[key];
  }

  getSubmission(userId, assignmentId) {
    const key = `${userId}_${assignmentId}`;
    return this.data.submissions[key] || null;
  }

  getSubmissionByHash(potHash) {
    if (!potHash) return null;
    return Object.values(this.data.submissions).find((s) => s.potHash === potHash) || null;
  }

  getAllSubmissions() {
    return Object.values(this.data.submissions);
  }

  updateSubmission(userId, assignmentId, updates) {
    const key = `${userId}_${assignmentId}`;
    if (this.data.submissions[key]) {
      this.data.submissions[key] = { ...this.data.submissions[key], ...updates };
      this.persist();
      return this.data.submissions[key];
    }
    return null;
  }

  // --- Telemetry & Keystrokes (User-tied) ---
  logTelemetry(userId, assignmentId, log) {
    const entry = {
      id: `tel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      assignmentId: assignmentId || 'a2',
      createdAt: new Date().toISOString(),
      ...log,
    };
    this.data.telemetryLogs.unshift(entry);
    if (this.data.telemetryLogs.length > 500) this.data.telemetryLogs.pop();
    this.persist();
    return entry;
  }

  getTelemetryByUser(userId) {
    return this.data.telemetryLogs.filter((t) => t.userId === userId);
  }

  getAllTelemetry() {
    return this.data.telemetryLogs;
  }

  logKeystrokeSession(userId, assignmentId, sessionData) {
    const entry = {
      id: `key_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      assignmentId,
      createdAt: new Date().toISOString(),
      ...sessionData,
    };
    this.data.keystrokeSessions.unshift(entry);
    if (this.data.keystrokeSessions.length > 300) this.data.keystrokeSessions.pop();
    this.persist();
    return entry;
  }

  // --- Remedial Quests ---
  createRemedialQuest(quest) {
    const record = {
      id: `rem_${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      ...quest,
    };
    this.data.remedialQuests.unshift(record);
    this.persist();
    return record;
  }

  getRemedialQuestsForUser(userId) {
    return this.data.remedialQuests.filter((q) => q.studentId === userId || q.userId === userId);
  }

  getAllRemedialQuests() {
    return this.data.remedialQuests;
  }

  resolveRemedialQuest(id) {
    const q = this.data.remedialQuests.find((item) => item.id === id);
    if (q) {
      q.status = 'resolved';
      this.persist();
      return q;
    }
    return null;
  }
}

export const db = new Database();
