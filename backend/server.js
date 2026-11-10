import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { db } from './db/database.js';
import { config } from './config/env.js';
import { getPool, initDb, closePool } from './db/postgres.js';
import { createUserRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createRequireAuth, requireInstructor } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { seedDemoUsers } from './db/seed.js';
import { generatePotSignature, verifyPotSignature } from './services/cryptoService.js';
import { socraticService } from './services/socraticService.js';

const app = express();
const server = http.createServer(app);
const PORT = config.port;

const users = createUserRepository(getPool());
const authService = createAuthService({
  users,
  jwtSecret: config.jwtSecret,
  bcryptRounds: config.bcryptRounds,
});
const requireAuth = createRequireAuth({ users, authService });

app.use(cors());
app.use(express.json());
app.use('/api/auth', createAuthRouter({ authService, requireAuth }));

// -----------------------------------------------------------------------------
// WebSocket Server for Live Classroom Radar & Real-time Interventions
// -----------------------------------------------------------------------------
const wss = new WebSocketServer({ server, path: '/ws' });

// Map of active connected clients: socket -> clientInfo
const activeClients = new Map();

wss.on('connection', (ws) => {
  ws.on('message', (messageRaw) => {
    try {
      const msg = JSON.parse(messageRaw);
      switch (msg.type) {
        case 'REGISTER_CLIENT': {
          activeClients.set(ws, {
            userId: msg.userId,
            name: msg.name,
            role: msg.role,
            assignmentId: msg.assignmentId || 'a2',
            status: msg.status || 'in_flow', // in_flow | friction | breakthrough
            depth: msg.depth || 65,
            lastPing: Date.now(),
          });
          broadcastClassroomRadar();
          break;
        }

        case 'STUDENT_HEARTBEAT': {
          const client = activeClients.get(ws);
          if (client) {
            client.status = msg.status || client.status;
            client.depth = msg.depth || client.depth;
            client.assignmentId = msg.assignmentId || client.assignmentId;
            client.lastPing = Date.now();
            broadcastClassroomRadar();
          }
          break;
        }

        case 'INSTRUCTOR_INTERVENTION': {
          // Instructor pushed a targeted quest to a specific student
          const { targetStudentId, studentName, prompt, assignmentId } = msg;
          const quest = db.createRemedialQuest({
            studentId: targetStudentId,
            studentName,
            prompt,
            assignmentId,
          });

          // Send directly to the target student's socket if connected
          for (const [clientWs, info] of activeClients.entries()) {
            if (info.userId === targetStudentId && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'LIVE_INTERVENTION_RECEIVED',
                  quest,
                })
              );
            }
          }
          broadcastClassroomRadar();
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error('WebSocket message parsing error:', err.message);
    }
  });

  ws.on('close', () => {
    activeClients.delete(ws);
    broadcastClassroomRadar();
  });
});

function broadcastClassroomRadar() {
  const radarData = Array.from(activeClients.values()).filter((c) => c.role === 'student');
  const payload = JSON.stringify({
    type: 'RADAR_UPDATE',
    students: radarData,
    onlineCount: radarData.length,
    frictionCount: radarData.filter((s) => s.status === 'friction').length,
    breakthroughCount: radarData.filter((s) => s.status === 'breakthrough').length,
  });

  for (const [clientWs] of activeClients.entries()) {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(payload);
    }
  }
}

// -----------------------------------------------------------------------------
// Health Check Endpoint
// -----------------------------------------------------------------------------
app.get(['/health', '/api/health'], (req, res) => {
  res.json({
    status: 'ok',
    service: 'pot-backend',
    uptime: process.uptime(),
    activeWebSockets: activeClients.size,
    timestamp: new Date().toISOString(),
  });
});

// -----------------------------------------------------------------------------
// Socratic Evaluation & Progressive Hint API
// -----------------------------------------------------------------------------
app.post('/api/socratic/evaluate', async (req, res) => {
  try {
    const { assignmentId = 'a2', userText = '', history = [], codeSnippet = '' } = req.body;
    const apiKey = req.headers['x-gemini-key'] || process.env.GEMINI_API_KEY || '';

    if (!userText.trim() && !codeSnippet.trim()) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุข้อความหรือโค้ด' } });
    }

    const result = await socraticService.evaluate({
      assignmentId,
      userText,
      history,
      codeSnippet,
      apiKey,
    });

    res.json(result);
  } catch (err) {
    console.error('Error evaluating Socratic response:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดในการประมวลผล Socratic' } });
  }
});

app.post('/api/socratic/hint', (req, res) => {
  const { assignmentId = 'a2', level = 1 } = req.body;
  const hintResult = socraticService.getHint(assignmentId, Number(level));
  res.json(hintResult);
});

// -----------------------------------------------------------------------------
// Assignment Lifecycle API
// -----------------------------------------------------------------------------
app.get('/api/assignments', (req, res) => {
  res.json({ assignments: db.getAllAssignments() });
});

app.get('/api/assignments/:id', (req, res) => {
  const assignment = db.getAssignmentById(req.params.id);
  if (!assignment) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
  }
  res.json({ assignment });
});

app.post('/api/assignments', requireAuth, requireInstructor, (req, res) => {
  const { title, courseId = 'CS211', goal, constraints, starterPrompt, starterCode, deadline, rubric } = req.body;

  if (!title || !goal) {
    return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อการบ้านและเป้าหมาย' } });
  }

  const newAssignment = {
    id: `a_${Date.now()}`,
    code: `A${db.getAllAssignments().length}`,
    title,
    courseId,
    goal,
    constraints: constraints || 'Mutual exclusion & asymptotic bounds',
    starterPrompt: starterPrompt || 'ลองอธิบายสมมติฐานเริ่มต้นของคุณ',
    starterCode: starterCode || '// Write starter code here\n',
    deadline: deadline || new Date(Date.now() + 14 * 86400000).toISOString(),
    status: 'open',
    rubric: rubric || null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  db.createAssignment(newAssignment);
  res.status(201).json({ success: true, assignment: newAssignment });
});

// -----------------------------------------------------------------------------
// Submission API with Cryptographic Proof (HMAC-SHA256)
// -----------------------------------------------------------------------------
app.post('/api/submissions', requireAuth, (req, res) => {
  try {
    const { assignmentId, dialogue = [], graphNodes = [], depth = 78, effort = 85, codeSnippet = '' } = req.body;
    const userId = req.user.id;

    if (!assignmentId) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'assignmentId is required' } });
    }

    // Check assignment deadline
    const assignment = db.getAssignmentById(assignmentId);
    if (assignment && assignment.deadline && new Date() > new Date(assignment.deadline)) {
      return res.status(403).json({ error: { code: 'DEADLINE_PASSED', message: 'การบ้านนี้หมดเขตการส่งแล้ว' } });
    }

    const baseScore = Math.min(100, Math.max(65, Math.round(depth * 0.7 + effort * 0.3)));
    const rubricScores = {
      correctness: Math.round(baseScore * 0.4),
      reasoning: Math.round(baseScore * 0.35),
      tradeOffs: Math.round(baseScore * 0.25),
    };

    const potHash = `0x${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    const submittedAt = new Date().toISOString();

    const signature = generatePotSignature({
      potHash,
      userId,
      assignmentId,
      depth,
      score: baseScore,
      submittedAt,
    });

    const submissionRecord = {
      id: `sub_${Date.now()}`,
      userId,
      studentName: req.user.name,
      studentId: req.user.studentId,
      assignmentId,
      submittedAt,
      depth,
      effort,
      score: baseScore,
      rubricScores,
      feedback: 'กระบวนการคิดได้รับการรับรองโดย Socratic Engine — การปรับปรุงสมมติฐานผ่านเกณฑ์ยอดเยี่ยม',
      turnCount: dialogue.length,
      dialogue,
      graphNodes,
      codeSnippet,
      potHash,
      signature,
      status: 'submitted',
      instructorComments: [],
    };

    // Saved with unique composite key `(userId, assignmentId)` -> NO OVERWRITE BUG!
    db.saveSubmission(userId, assignmentId, submissionRecord);

    res.status(201).json({
      success: true,
      submission: submissionRecord,
    });
  } catch (err) {
    console.error('Error saving submission:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

app.get('/api/submissions/:assignmentId', requireAuth, (req, res) => {
  const sub = db.getSubmission(req.user.id, req.params.assignmentId);
  if (!sub) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ยังไม่มีประวัติการส่งการบ้านข้อนี้' } });
  }
  res.json(sub);
});

// -----------------------------------------------------------------------------
// Public PoT Verification Route (Cryptographic HMAC Proof)
// -----------------------------------------------------------------------------
app.get('/api/verify/:potHash', (req, res) => {
  const { potHash } = req.params;
  const submission = db.getSubmissionByHash(potHash);

  if (!submission) {
    return res.status(404).json({
      verified: false,
      error: { code: 'NOT_FOUND', message: 'ไม่พบใบรับรอง Proof-of-Thought หมายเลขนี้ในฐานข้อมูล' },
    });
  }

  const isValid = verifyPotSignature(
    {
      potHash: submission.potHash,
      userId: submission.userId,
      assignmentId: submission.assignmentId,
      depth: submission.depth,
      score: submission.score,
      submittedAt: submission.submittedAt,
    },
    submission.signature
  );

  const assignment = db.getAssignmentById(submission.assignmentId);

  res.json({
    verified: isValid,
    tampered: !isValid,
    certificate: {
      potHash: submission.potHash,
      studentName: submission.studentName,
      studentId: submission.studentId,
      assignmentTitle: assignment?.title || submission.assignmentId,
      courseCode: assignment?.courseId || 'CS211',
      depth: submission.depth,
      score: submission.score,
      submittedAt: submission.submittedAt,
      dialogueTrajectory: submission.dialogue,
      graphNodes: submission.graphNodes,
      signature: submission.signature,
    },
  });
});

app.post('/api/verify/certificate-file', (req, res) => {
  const { certificate } = req.body;
  if (!certificate || !certificate.cryptographicHash || !certificate.signature) {
    return res.status(422).json({ verified: false, message: 'โครงสร้างไฟล์ JSON ไม่ถูกต้อง' });
  }

  const submission = db.getSubmissionByHash(certificate.cryptographicHash);
  if (!submission) {
    return res.status(404).json({ verified: false, message: 'ไม่พบ Hash ในระบบการรับรอง' });
  }

  const isValid = verifyPotSignature(
    {
      potHash: submission.potHash,
      userId: submission.userId,
      assignmentId: submission.assignmentId,
      depth: certificate.cognitiveMetrics?.depth || submission.depth,
      score: certificate.cognitiveMetrics?.score || submission.score,
      submittedAt: submission.submittedAt,
    },
    certificate.signature
  );

  res.json({ verified: isValid, tampered: !isValid });
});

// -----------------------------------------------------------------------------
// Human-in-the-Loop Grading & Instructor Annotations
// -----------------------------------------------------------------------------
app.post('/api/submissions/:userId/:assignmentId/annotate', requireAuth, requireInstructor, (req, res) => {
  const { userId, assignmentId } = req.params;
  const { comment, targetNodeId } = req.body;

  const sub = db.getSubmission(userId, assignmentId);
  if (!sub) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบการบ้าน' } });
  }

  const annotation = {
    id: `ann_${Date.now()}`,
    instructorName: req.user.name,
    targetNodeId: targetNodeId || null,
    comment,
    createdAt: new Date().toISOString(),
  };

  const comments = sub.instructorComments || [];
  comments.push(annotation);
  db.updateSubmission(userId, assignmentId, { instructorComments: comments });

  res.status(201).json({ success: true, annotation });
});

app.post('/api/submissions/:userId/:assignmentId/override-grade', requireAuth, requireInstructor, (req, res) => {
  const { userId, assignmentId } = req.params;
  const { score, feedback, returnForRevision } = req.body;

  const sub = db.getSubmission(userId, assignmentId);
  if (!sub) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบการบ้าน' } });
  }

  const updates = {};
  if (score !== undefined) updates.score = Number(score);
  if (feedback) updates.feedback = feedback;
  if (returnForRevision) updates.status = 'returned_for_revision';

  db.updateSubmission(userId, assignmentId, updates);
  res.json({ success: true, submission: { ...sub, ...updates } });
});

// -----------------------------------------------------------------------------
// Forensic Telemetry & Keystroke Dynamics API
// -----------------------------------------------------------------------------
app.post('/api/telemetry/paste', requireAuth, (req, res) => {
  const { charCount, lines, isCodeSnippet, snippet, assignmentId } = req.body;
  const entry = db.logTelemetry(req.user.id, assignmentId, {
    type: 'paste',
    charCount,
    lines,
    isCodeSnippet,
    snippet,
  });
  res.status(201).json({ logged: true, entry });
});

app.post('/api/telemetry/keystrokes', requireAuth, (req, res) => {
  const { assignmentId, dwellTimeAvg, flightTimeAvg, variance, wpm, anomalyScore, diffSnapshots } = req.body;
  const session = db.logKeystrokeSession(req.user.id, assignmentId, {
    dwellTimeAvg,
    flightTimeAvg,
    variance,
    wpm,
    anomalyScore,
    diffSnapshots,
  });
  res.status(201).json({ logged: true, session });
});

// -----------------------------------------------------------------------------
// Cohort Dashboard & Gradebook Export
// -----------------------------------------------------------------------------
app.get('/api/cohort/dashboard', requireAuth, (req, res) => {
  const submissions = db.getAllSubmissions();
  const avgDepth = submissions.length > 0 ? Math.round(submissions.reduce((a, b) => a + (b.depth || 0), 0) / submissions.length) : 74;

  res.json({
    stats: {
      averageDepth: avgDepth,
      totalStudents: 150,
      activeSubmissions: submissions.length,
      onlineCount: activeClients.size,
    },
    recentAlerts: db.getAllTelemetry().slice(0, 8),
    pendingRemedials: db.getAllRemedialQuests().filter((q) => q.status === 'pending').length,
  });
});

app.get('/api/dashboard/export-gradebook', requireAuth, requireInstructor, (req, res) => {
  const submissions = db.getAllSubmissions();
  const header = 'Student ID,Student Name,Assignment,Depth Score,Effort Score,Final Score,Status,Submitted At,PoT Hash\n';
  const rows = submissions.map((s) => `"${s.studentId}","${s.studentName}","${s.assignmentId}",${s.depth},${s.effort},${s.score},"${s.status}","${s.submittedAt}","${s.potHash}"`).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="PoT_Gradebook_CS211.csv"');
  res.send(header + rows);
});

app.use(errorHandler);

try {
  await initDb();
  if (config.seedDemoUsers) {
    await seedDemoUsers(users, { bcryptRounds: config.bcryptRounds });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 PoT Socratic Backend & WebSocket running on http://0.0.0.0:${PORT}`);
  });
} catch (err) {
  console.error('[server] failed to start:', err.message);
  await closePool().catch(() => {});
  process.exit(1);
}

async function shutdown(signal) {
  console.log(`[server] ${signal} received — shutting down`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
process.on('SIGINT', () => { void shutdown('SIGINT'); });
