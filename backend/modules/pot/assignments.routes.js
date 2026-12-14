import express from 'express';
import { asyncHandler } from '../../middleware/error.js';

async function resolveOptionalUser(req, { authService, users }) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.query.token;
    if (!token || !authService || !users) return null;
    const decoded = authService.verifyToken(token);
    return await users.findById(decoded.userId);
  } catch {
    return null;
  }
}

export function createAssignmentsRouter({ potRepo, authService, users, requireAuth, requireInstructor }) {
  const router = express.Router();

  router.get('/', asyncHandler(async (req, res) => {
    const user = await resolveOptionalUser(req, { authService, users });
    const wantsDrafts = req.query.includeDrafts === 'true';
    const includeDrafts = Boolean(wantsDrafts && user?.role === 'instructor');
    const courseId = req.query.courseId || null;

    const assignments = await potRepo.listAssignments({ includeDrafts, courseId });
    res.json({ assignments });
  }));

  router.put('/reorder', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุลำดับ orderedIds' },
      });
    }
    await potRepo.reorderAssignments(orderedIds);
    const assignments = await potRepo.listAssignments({ includeDrafts: true });
    res.json({ success: true, assignments });
  }));

  router.get('/:id', asyncHandler(async (req, res) => {
    const assignment = await potRepo.getAssignmentById(req.params.id);
    if (!assignment) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' },
      });
    }
    res.json({ assignment });
  }));

  router.post('/', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const goal = String(body.goal || body.statement || '').trim();

    if (!title || !goal) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อการบ้านและเป้าหมายการเรียนรู้' },
      });
    }

    let rubricCriteria = Array.isArray(body.rubricCriteria) ? body.rubricCriteria : [];
    let rubricVersion = body.rubricVersion || 'v1.0';
    if (body.rubricId && rubricCriteria.length === 0) {
      const rubric = await potRepo.getRubricById(body.rubricId);
      if (rubric) {
        rubricCriteria = rubric.criteria;
        rubricVersion = rubric.version;
      }
    }

    const phase = ['draft', 'scheduled', 'open', 'closed', 'returned'].includes(body.phase)
      ? body.phase
      : 'open';

    const assignment = await potRepo.createAssignment({
      code: body.code ? String(body.code).trim() : undefined,
      courseId: body.courseId || 'CS211',
      title,
      topic: body.topic || 'General',
      goal,
      statement: String(body.statement || goal).trim(),
      steps: Array.isArray(body.steps) && body.steps.length > 0 ? body.steps : undefined,
      constraints: Array.isArray(body.constraints) && body.constraints.length > 0 ? body.constraints : undefined,
      starterPrompt: body.starterPrompt ? String(body.starterPrompt).trim() : undefined,
      starterCode: body.starterCode || '',
      deadline: body.deadline || undefined,
      phase,
      rubricId: body.rubricId || 'reasoning-default',
      rubricVersion,
      rubricCriteria,
      socraticConfig: body.socraticConfig || { challengeFirst: true, intensity: 'adaptive' },
      materialMeta: body.materialMeta || null,
      summary: body.summary || goal,
      maxRounds: Number(body.maxRounds) || 3,
      questions: Array.isArray(body.questions) ? body.questions : [],
      createdBy: req.user.id,
    });

    await potRepo.createCycleLog({
      assignmentId: assignment.id,
      title: phase === 'open' ? 'Published to cohort' : 'Cycle created',
      description: phase === 'open'
        ? `เผยแพร่โจทย์ ${assignment.code} · ${assignment.title}`
        : `สร้างร่างโจทย์ ${assignment.code} · ${assignment.title}`,
      tone: phase === 'open' ? 'blue' : 'orange',
      createdBy: req.user.id,
    });

    if (phase === 'open') {
      const studentIds = await potRepo.getEnrolledStudentIds(assignment.courseId);
      await potRepo.createNotificationsForUsers(studentIds, {
        title: `${assignment.code} — ${assignment.title} เปิดรับงานแล้ว`,
        description: assignment.goal,
        tone: 'brand',
        assignmentId: assignment.id,
      });
    }

    res.status(201).json({ success: true, assignment });
  }));

  router.patch('/:id', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const existing = await potRepo.getAssignmentById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' },
      });
    }

    const body = req.body || {};
    const patch = { ...body };

    if (body.rubricId && !body.rubricCriteria) {
      const rubric = await potRepo.getRubricById(body.rubricId);
      if (rubric) {
        patch.rubricCriteria = rubric.criteria;
        patch.rubricVersion = rubric.version;
      }
    }

    const updated = await potRepo.updateAssignment(req.params.id, patch);

    if (existing.phase !== 'open' && updated.phase === 'open') {
      const studentIds = await potRepo.getEnrolledStudentIds(updated.courseId);
      await potRepo.createNotificationsForUsers(studentIds, {
        title: `${updated.code} — ${updated.title} เปิดรับงานแล้ว`,
        description: updated.goal,
        tone: 'brand',
        assignmentId: updated.id,
      });
      await potRepo.createCycleLog({
        assignmentId: updated.id,
        title: 'Published to cohort',
        description: `เผยแพร่โจทย์ ${updated.code} ให้นักศึกษาในรายวิชา ${updated.courseId}`,
        tone: 'blue',
        createdBy: req.user.id,
      });
    } else if (existing.phase !== 'closed' && updated.phase === 'closed') {
      await potRepo.createCycleLog({
        assignmentId: updated.id,
        title: 'Submissions closed',
        description: `ปิดรับการส่งงาน ${updated.code}`,
        tone: 'orange',
        createdBy: req.user.id,
      });
    }

    res.json({ success: true, assignment: updated });
  }));

  router.delete('/:id', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const deleted = await potRepo.deleteAssignment(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' },
      });
    }
    res.json({ success: true });
  }));

  // Question Bank CRUD
  router.put('/:id/questions/reorder', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const assignment = await potRepo.getAssignmentById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds)) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'orderedIds must be an array' } });
    }
    await potRepo.reorderQuestions(req.params.id, orderedIds);
    const updated = await potRepo.getAssignmentById(req.params.id);
    res.json({ success: true, questions: updated.questions });
  }));

  router.post('/:id/questions', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const assignment = await potRepo.getAssignmentById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบโจทย์การบ้านที่ระบุ' } });
    }
    const { text, type = 'socratic', level = 'core' } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุข้อความคำถาม' } });
    }
    const question = await potRepo.addQuestion(req.params.id, {
      text: String(text).trim(),
      type,
      level,
      createdBy: req.user.id,
    });
    res.status(201).json({ success: true, question });
  }));

  router.patch('/:id/questions/:qid', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const updated = await potRepo.updateQuestion(req.params.id, req.params.qid, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบคำถามที่ระบุ' } });
    }
    res.json({ success: true, question: updated });
  }));

  router.delete('/:id/questions/:qid', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const deleted = await potRepo.deleteQuestion(req.params.id, req.params.qid);
    if (!deleted) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบคำถามที่ระบุ' } });
    }
    res.json({ success: true });
  }));

  return router;
}
