import crypto from 'node:crypto';
import express from 'express';
import { asyncHandler } from '../../middleware/error.js';
import { generatePotSignature, verifyPotSignature } from '../../services/cryptoService.js';
import { socraticService } from '../../services/socraticService.js';
import { resolveGeminiConfig } from './ai.routes.js';
import { makeId } from './pot.repository.js';

function hhmmNow() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function createCanvasRouter({ potRepo, requireAuth, notifyStudentProgress }) {
  const router = express.Router();

  // ---------------------------------------------------------------------------
  // Canvas Session Lifecycle
  // ---------------------------------------------------------------------------
  router.get('/canvas/:assignmentId', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId } = req.params;
    const assignment = await potRepo.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }

    const session = await potRepo.getOrCreateCanvasSession(req.user.id, assignment);
    const submission = await potRepo.getSubmission(req.user.id, assignmentId);
    const remedials = await potRepo.listRemedialsForStudent(req.user.id, assignmentId);
    const pasteSummary = await potRepo.getPasteSummary(req.user.id, assignmentId);

    res.json({
      assignment,
      session,
      submission,
      remedials,
      pasteCount: pasteSummary.pasteCount,
      latestPasteAt: pasteSummary.latestPasteAt,
    });
  }));

  router.post('/canvas/:assignmentId/turn', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId } = req.params;
    const { text = '', codeSnippet = '' } = req.body || {};

    if (!String(text).trim() && !String(codeSnippet).trim()) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุข้อความหรือแนวคิดของคุณก่อนส่ง' },
      });
    }

    const assignment = await potRepo.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }

    const session = await potRepo.getOrCreateCanvasSession(req.user.id, assignment);
    const hasPriorUserTurn = session.messages.some((m) => m.from === 'you' || m.from === 'user');
    const userMessage = {
      id: makeId('m'),
      from: 'you',
      time: hhmmNow(),
      text: String(text).trim(),
      revision: hasPriorUserTurn,
    };

    const { apiKey, model } = await resolveGeminiConfig(req, potRepo);
    const evaluation = await socraticService.evaluate({
      assignmentId,
      userText: String(text).trim(),
      history: session.messages,
      codeSnippet: String(codeSnippet || ''),
      apiKey,
      model,
      assignment,
      questions: assignment.questions || [],
      currentDepth: session.depth,
    });

    if (evaluation.questionUsedId) {
      await potRepo.incrementQuestionStats(evaluation.questionUsedId, {
        breakthrough: evaluation.node.kind === 'resolution',
      });
    }

    const tutorMessage = {
      id: evaluation.node.id,
      from: 'tutor',
      time: evaluation.node.time,
      text: evaluation.text,
      nodeKind: evaluation.node.kind,
      nodeLabel: evaluation.node.label,
      depth: evaluation.newDepth,
    };

    const nextMessages = [...session.messages, userMessage, tutorMessage];
    const userTurns = nextMessages.filter((m) => m.from === 'you' || m.from === 'user').length;
    const nextFriction = session.frictionCount + (evaluation.node.kind === 'friction' ? 1 : 0);
    const nextEffort = Math.min(99, Math.max(session.effort, 55 + userTurns * 8));
    const nextRounds = Math.min(assignment.maxRounds || 3, userTurns);

    const updatedSession = await potRepo.updateCanvasSession(req.user.id, assignmentId, {
      messages: nextMessages,
      depth: evaluation.newDepth,
      effort: nextEffort,
      frictionCount: nextFriction,
      roundsCompleted: nextRounds,
    });

    if (notifyStudentProgress) {
      notifyStudentProgress({
        userId: req.user.id,
        assignmentId,
        depth: evaluation.newDepth,
        status: evaluation.node.kind === 'friction'
          ? 'friction'
          : evaluation.node.kind === 'resolution'
            ? 'breakthrough'
            : 'in_flow',
      });
    }

    res.json({
      session: updatedSession,
      userMessage,
      tutorMessage,
      node: evaluation.node,
      isLiveAI: evaluation.isLiveAI,
    });
  }));

  router.post('/canvas/:assignmentId/hint', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId } = req.params;
    const assignment = await potRepo.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }

    const session = await potRepo.getOrCreateCanvasSession(req.user.id, assignment);
    const nextLevel = Math.min(3, (session.hintsUsed || 0) + 1);
    const { apiKey, model } = await resolveGeminiConfig(req, potRepo);
    const hintResult = await socraticService.generateHintWithGemini({
      apiKey,
      model,
      assignment,
      history: session.messages,
      level: nextLevel,
    });
    const nextDepth = Math.max(15, (session.depth ?? 20) - hintResult.depthPenalty);

    const hintMessage = {
      id: makeId('hint'),
      from: 'tutor',
      time: hhmmNow(),
      text: `คำใบ้ระดับ ${nextLevel}: ${hintResult.hint}`,
      isHint: true,
      hintLevel: nextLevel,
      nodeKind: 'friction',
      nodeLabel: `Hint Level ${nextLevel}`,
    };

    const updatedSession = await potRepo.updateCanvasSession(req.user.id, assignmentId, {
      messages: [...session.messages, hintMessage],
      hintsUsed: nextLevel,
      depth: nextDepth,
    });

    res.json({
      hint: hintResult.hint,
      level: nextLevel,
      depthPenalty: hintResult.depthPenalty,
      session: updatedSession,
    });
  }));

  router.put('/canvas/:assignmentId/notes', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId } = req.params;
    const { notes } = req.body || {};
    if (!Array.isArray(notes)) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'notes must be an array' } });
    }
    const assignment = await potRepo.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }
    await potRepo.getOrCreateCanvasSession(req.user.id, assignment);
    const session = await potRepo.updateCanvasSession(req.user.id, assignmentId, { notes });
    res.json({ session });
  }));

  router.post('/canvas/remedials/:id/resolve', requireAuth, asyncHandler(async (req, res) => {
    const resolved = await potRepo.resolveRemedial(req.params.id, req.user.id);
    if (!resolved) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบคำถามเสริมที่ระบุ' } });
    }
    res.json({ success: true, remedial: resolved });
  }));

  // ---------------------------------------------------------------------------
  // Submissions & Cryptographic PoT Proof
  // ---------------------------------------------------------------------------
  router.post('/submissions', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId, dialogue, graphNodes, depth, effort, codeSnippet = '' } = req.body || {};
    const userId = req.user.id;

    if (!assignmentId) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'assignmentId is required' } });
    }

    const assignment = await potRepo.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }

    const existingSub = await potRepo.getSubmission(userId, assignmentId);
    const isRetake = existingSub?.status === 'returned_for_revision';
    if (!isRetake && assignment.phase === 'closed') {
      return res.status(403).json({ error: { code: 'DEADLINE_PASSED', message: 'การบ้านนี้ปิดรับการส่งแล้ว' } });
    }
    if (!isRetake && assignment.deadline && new Date() > new Date(assignment.deadline)) {
      return res.status(403).json({ error: { code: 'DEADLINE_PASSED', message: 'การบ้านนี้หมดเขตการส่งแล้ว' } });
    }

    const session = await potRepo.getOrCreateCanvasSession(userId, assignment);
    const pasteSummary = await potRepo.getPasteSummary(userId, assignmentId);

    const finalDialogue = Array.isArray(dialogue) && dialogue.length > 0 ? dialogue : session.messages;
    const finalDepth = depth !== undefined ? Number(depth) : session.depth;
    const finalEffort = effort !== undefined ? Number(effort) : session.effort;
    const finalGraphNodes = Array.isArray(graphNodes) && graphNodes.length > 0
      ? graphNodes
      : finalDialogue
          .filter((m) => m.from === 'tutor')
          .map((m, i) => ({
            id: m.id || `n_${i + 1}`,
            label: m.nodeLabel || 'Socratic Probe',
            kind: m.nodeKind || 'hypothesis',
            time: m.time,
            depth: m.depth || finalDepth,
          }));

    const baseScore = Math.min(100, Math.max(35, Math.round(finalDepth * 0.7 + finalEffort * 0.3)));
    const criteria = Array.isArray(assignment.rubricCriteria) && assignment.rubricCriteria.length > 0
      ? assignment.rubricCriteria
      : [
          { title: 'Correctness', weight: 40 },
          { title: 'Reasoning', weight: 35 },
          { title: 'Trade-offs', weight: 25 },
        ];
    const rubricScores = {};
    for (const c of criteria) {
      const label = c.title || c.label || c.key;
      const weight = Number(c.weight) || 0;
      rubricScores[label] = Math.round((baseScore / 100) * weight);
    }

    const pasteCount = pasteSummary.pasteCount;
    const triageBand = pasteCount > 0 || finalDepth < 45
      ? 'flagged'
      : finalDepth >= 82
        ? 'green'
        : 'growth';
    const flagReason = pasteCount > 0
      ? 'Paste Detected'
      : finalDepth < 45
        ? 'Low reasoning depth'
        : null;
    const weakTopic = triageBand === 'green' ? null : (assignment.topic || 'General');

    const potHash = `0x${crypto.randomBytes(20).toString('hex')}`;
    const submittedAt = new Date().toISOString();
    const signature = generatePotSignature({
      potHash,
      userId,
      assignmentId,
      depth: finalDepth,
      score: baseScore,
      submittedAt,
    });

    const submission = await potRepo.saveSubmission({
      userId,
      assignmentId,
      depth: finalDepth,
      effort: finalEffort,
      score: baseScore,
      rubricScores,
      feedback: triageBand === 'flagged'
        ? 'ตรวจพบความผิดปกติระหว่างการคิด — รอผู้สอนตรวจสอบเพิ่มเติม'
        : 'กระบวนการคิดได้รับการรับรองโดย Socratic Engine — บันทึก PoT Hash เรียบร้อยแล้ว',
      turnCount: finalDialogue.length,
      dialogue: finalDialogue,
      graphNodes: finalGraphNodes,
      codeSnippet,
      potHash,
      signature,
      status: 'submitted',
      triageBand,
      flagReason,
      weakTopic,
      submittedAt,
    });

    res.status(201).json({ success: true, submission });
  }));

  router.get('/submissions/:assignmentId', requireAuth, asyncHandler(async (req, res) => {
    const sub = await potRepo.getSubmission(req.user.id, req.params.assignmentId);
    if (!sub) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ยังไม่มีประวัติการส่งการบ้านข้อนี้' } });
    }
    res.json(sub);
  }));

  // ---------------------------------------------------------------------------
  // Public PoT Verification
  // ---------------------------------------------------------------------------
  router.get('/verify/:potHash', asyncHandler(async (req, res) => {
    const submission = await potRepo.getSubmissionByHash(req.params.potHash);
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

    res.json({
      verified: isValid,
      tampered: !isValid,
      certificate: {
        potHash: submission.potHash,
        studentName: submission.studentName,
        studentId: submission.studentId,
        assignmentTitle: submission.assignmentTitle || submission.assignmentId,
        courseCode: submission.courseId || 'CS211',
        depth: submission.depth,
        score: submission.score,
        submittedAt: submission.submittedAt,
        dialogueTrajectory: submission.dialogue,
        graphNodes: submission.graphNodes,
        signature: submission.signature,
      },
    });
  }));

  router.post('/verify/certificate-file', asyncHandler(async (req, res) => {
    const { certificate } = req.body || {};
    if (!certificate || !certificate.cryptographicHash || !certificate.signature) {
      return res.status(422).json({ verified: false, message: 'โครงสร้างไฟล์ JSON ไม่ถูกต้อง' });
    }

    const submission = await potRepo.getSubmissionByHash(certificate.cryptographicHash);
    if (!submission) {
      return res.status(404).json({ verified: false, message: 'ไม่พบ Hash ในระบบการรับรอง' });
    }

    const isValid = verifyPotSignature(
      {
        potHash: submission.potHash,
        userId: submission.userId,
        assignmentId: submission.assignmentId,
        depth: certificate.cognitiveMetrics?.depth ?? submission.depth,
        score: certificate.cognitiveMetrics?.score ?? submission.score,
        submittedAt: submission.submittedAt,
      },
      certificate.signature
    );

    res.json({ verified: isValid, tampered: !isValid });
  }));

  // ---------------------------------------------------------------------------
  // Telemetry
  // ---------------------------------------------------------------------------
  router.post('/telemetry/paste', requireAuth, asyncHandler(async (req, res) => {
    const { charCount = 0, lines = 0, isCodeSnippet = false, snippet = '', assignmentId = null } = req.body || {};
    const entry = await potRepo.logTelemetry({
      userId: req.user.id,
      assignmentId,
      eventType: 'paste',
      payload: { charCount, lines, isCodeSnippet, snippet },
    });
    res.status(201).json({ logged: true, entry });
  }));

  router.post('/telemetry/keystrokes', requireAuth, asyncHandler(async (req, res) => {
    const { assignmentId = null, dwellTimeAvg, flightTimeAvg, variance, wpm, anomalyScore, diffSnapshots } = req.body || {};
    const entry = await potRepo.logTelemetry({
      userId: req.user.id,
      assignmentId,
      eventType: 'keystrokes',
      payload: { dwellTimeAvg, flightTimeAvg, variance, wpm, anomalyScore, diffSnapshots },
    });
    res.status(201).json({ logged: true, session: entry });
  }));

  return router;
}
