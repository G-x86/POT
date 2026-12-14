import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from './config/env.js';
import { getPool, initDb, closePool } from './db/postgres.js';
import { createUserRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createRequireAuth, requireInstructor } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { seedDemoUsers } from './db/seed.js';
import { seedCoreData } from './db/seedCore.js';
import { createPotRepository } from './modules/pot/pot.repository.js';
import { createAssignmentsRouter } from './modules/pot/assignments.routes.js';
import { createCanvasRouter } from './modules/pot/canvas.routes.js';
import { createStudentRouter } from './modules/pot/student.routes.js';
import { createInstructorRouter } from './modules/pot/instructor.routes.js';
import { createAiRouter, resolveGeminiConfig } from './modules/pot/ai.routes.js';
import { socraticService } from './services/socraticService.js';

const app = express();
const server = http.createServer(app);
const PORT = config.port;

const pool = getPool();
const users = createUserRepository(pool);
const potRepo = createPotRepository(pool);
const authService = createAuthService({
  users,
  jwtSecret: config.jwtSecret,
  bcryptRounds: config.bcryptRounds,
});
const requireAuth = createRequireAuth({ users, authService });

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// -----------------------------------------------------------------------------
// WebSocket Server for Live Classroom Radar & Real-time Interventions
// -----------------------------------------------------------------------------
const wss = new WebSocketServer({ server, path: '/ws' });
const activeClients = new Map();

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

function emitIntervention(targetStudentId, quest) {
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
}

function notifyStudentProgress({ userId, assignmentId, depth, status }) {
  let updated = false;
  for (const [, info] of activeClients.entries()) {
    if (info.userId === userId) {
      info.assignmentId = assignmentId || info.assignmentId;
      info.depth = depth ?? info.depth;
      info.status = status || info.status;
      info.lastPing = Date.now();
      updated = true;
    }
  }
  if (updated) broadcastClassroomRadar();
}

wss.on('connection', (ws) => {
  ws.on('message', async (messageRaw) => {
    try {
      const msg = JSON.parse(messageRaw);
      switch (msg.type) {
        case 'REGISTER_CLIENT': {
          activeClients.set(ws, {
            userId: msg.userId,
            name: msg.name,
            role: msg.role,
            assignmentId: msg.assignmentId || 'a2',
            status: msg.status || 'in_flow',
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
          const { targetStudentId, prompt, assignmentId, instructorId = null, kind = 'targeted_push' } = msg;
          if (!targetStudentId || !prompt) break;
          const quest = await potRepo.createRemedialQuest({
            studentId: targetStudentId,
            assignmentId: assignmentId || null,
            instructorId,
            kind,
            prompt,
          });
          await potRepo.createNotification({
            userId: targetStudentId,
            title: 'คำถามเจาะลึกจากอาจารย์ผู้สอน',
            description: prompt,
            tone: 'brand',
            assignmentId: assignmentId || null,
          });
          emitIntervention(targetStudentId, quest);
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error('WebSocket message handling error:', err.message);
    }
  });

  ws.on('close', () => {
    activeClients.delete(ws);
    broadcastClassroomRadar();
  });
});

// -----------------------------------------------------------------------------
// Health & Legacy Socratic Endpoints (backed by DB assignment context)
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

app.post('/api/socratic/evaluate', async (req, res) => {
  try {
    const { assignmentId = 'a2', userText = '', history = [], codeSnippet = '' } = req.body || {};
    const { apiKey, model } = await resolveGeminiConfig(req, potRepo);

    if (!String(userText).trim() && !String(codeSnippet).trim()) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุข้อความหรือโค้ด' } });
    }

    const assignment = await potRepo.getAssignmentById(assignmentId).catch(() => null);
    const result = await socraticService.evaluate({
      assignmentId,
      userText,
      history,
      codeSnippet,
      apiKey,
      model,
      assignment,
      questions: assignment?.questions || [],
    });

    res.json(result);
  } catch (err) {
    console.error('Error evaluating Socratic response:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดในการประมวลผล Socratic' } });
  }
});

app.post('/api/socratic/hint', async (req, res) => {
  const { assignmentId = 'a2', level = 1 } = req.body || {};
  const assignment = await potRepo.getAssignmentById(assignmentId).catch(() => null);
  const { apiKey, model } = await resolveGeminiConfig(req, potRepo);
  const hintResult = await socraticService.generateHintWithGemini({
    apiKey,
    model,
    assignment: assignment || { id: assignmentId },
    level: Number(level),
  });
  res.json(hintResult);
});

// -----------------------------------------------------------------------------
// API Routers
// -----------------------------------------------------------------------------
app.use('/api/auth', createAuthRouter({ authService, requireAuth }));
app.use('/api/ai', createAiRouter({ potRepo, requireAuth, requireInstructor }));
app.use('/api/assignments', createAssignmentsRouter({ potRepo, authService, users, requireAuth, requireInstructor }));
app.use('/api', createCanvasRouter({ potRepo, requireAuth, notifyStudentProgress }));
app.use('/api', createStudentRouter({ potRepo, requireAuth }));
app.use('/api', createInstructorRouter({ potRepo, users, requireAuth, requireInstructor, emitIntervention }));

app.use(errorHandler);

try {
  await initDb();
  if (config.seedDemoUsers) {
    await seedDemoUsers(users, { bcryptRounds: config.bcryptRounds });
  }
  await seedCoreData(pool, {
    seedDemoUsers: config.seedDemoUsers,
    bcryptRounds: config.bcryptRounds,
  });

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
