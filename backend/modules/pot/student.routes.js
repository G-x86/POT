import express from 'express';
import { asyncHandler } from '../../middleware/error.js';
import { formatShortEngDate } from './pot.repository.js';

function formatRelativeTime(iso) {
  if (!iso) return 'ยังไม่เริ่ม';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < 0) return 'เพิ่งอัปเดต';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 5) return 'เมื่อสักครู่';
  if (mins < 60) return `${mins} นาทีที่แล้ว`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} วันที่แล้ว`;
  const weeks = Math.floor(days / 7);
  return `${weeks} สัปดาห์ที่แล้ว`;
}

function buildStudentAssignmentEntry(assignment, session, submission) {
  const maxRounds = assignment.maxRounds || 3;
  const userMsgs = session ? session.messages.filter((m) => m.from === 'you' || m.from === 'user') : [];
  const roundsCount = session ? Math.min(maxRounds, session.roundsCompleted || userMsgs.length) : 0;
  const stepsCount = session ? session.messages.length : 0;
  const frictionCount = session ? session.frictionCount : 0;

  let status = 'todo';
  if (submission) {
    if (submission.status === 'graded' || submission.status === 'approved') status = 'graded';
    else if (submission.status === 'returned_for_revision') status = 'active';
    else status = 'review';
  } else if (session && userMsgs.length > 0) {
    status = 'active';
  }

  const progress = status === 'graded' || status === 'review'
    ? 100
    : session
      ? Math.min(95, Math.max(15, Math.round((roundsCount / maxRounds) * 90)))
      : 0;

  const score = status === 'graded' && submission ? submission.score : null;
  const criteriaSource = Array.isArray(assignment.rubricCriteria) && assignment.rubricCriteria.length > 0
    ? assignment.rubricCriteria
    : [
        { title: 'Correctness', weight: 40 },
        { title: 'Efficiency', weight: 30 },
        { title: 'Reasoning', weight: 20 },
        { title: 'Explanation', weight: 10 },
      ];

  const criteria = criteriaSource.map((c) => {
    const label = c.title || c.label || c.key;
    const weight = Number(c.weight) || 0;
    const rubricVal = submission?.rubricScores?.[label];
    return {
      label,
      weight,
      score: status === 'graded'
        ? (rubricVal !== undefined ? rubricVal : Math.round(((score || 0) / 100) * weight))
        : null,
    };
  });

  const updated = status === 'active'
    ? 'กำลังทำอยู่'
    : status === 'review'
      ? `ส่งเมื่อ ${formatRelativeTime(submission?.submittedAt)}`
      : status === 'graded'
        ? formatRelativeTime(submission?.updatedAt || submission?.submittedAt)
        : 'ยังไม่เริ่ม';

  const summary = submission?.feedback
    || (status === 'active' ? `ทำไปแล้ว ${roundsCount} / ${maxRounds} รอบ — กำลังวิเคราะห์ต่อใน Canvas` : assignment.summary || assignment.goal);

  const timeline = session
    ? session.messages.slice(0, 6).map((m, idx) => ({
        t: m.time || '—',
        title: m.from === 'you'
          ? (m.revision ? 'Revision' : 'Student Hypothesis')
          : (m.nodeLabel || (idx === 0 ? 'Initial Prompt' : 'Socratic Probe')),
        desc: m.text.length > 90 ? `${m.text.slice(0, 87)}...` : m.text,
        tone: m.from === 'you' ? 'resolution' : (m.nodeKind === 'friction' ? 'friction' : 'start'),
        friction: m.nodeKind === 'friction',
      }))
    : [];

  return {
    id: assignment.id,
    code: assignment.code,
    title: assignment.title,
    topic: assignment.topic || 'General',
    status,
    progress,
    rounds: `${roundsCount} / ${maxRounds}`,
    steps: stepsCount,
    friction: frictionCount,
    updated,
    due: assignment.due,
    dateLabel: formatShortEngDate(assignment.deadline),
    ts: assignment.dueTs || 0,
    score,
    depth: submission?.depth ?? session?.depth ?? 0,
    duration: stepsCount > 0 ? `${Math.max(4, stepsCount * 3)}m ${(frictionCount * 11) % 60}s` : '—',
    ai: session ? session.messages.filter((m) => m.from === 'tutor').length : 0,
    summary,
    criteria,
    timeline,
    potHash: submission?.potHash || null,
  };
}

export function createStudentRouter({ potRepo, requireAuth }) {
  const router = express.Router();

  router.get('/student/progress', requireAuth, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const [assignments, sessions, submissions] = await Promise.all([
      potRepo.listAssignments({ includeDrafts: false, courseId }),
      potRepo.listCanvasSessionsByUser(req.user.id),
      potRepo.listSubmissionsByUser(req.user.id, { courseId }),
    ]);

    const sessByAid = new Map(sessions.map((s) => [s.assignmentId, s]));
    const subByAid = new Map(submissions.map((s) => [s.assignmentId, s]));

    const items = assignments.map((a) => buildStudentAssignmentEntry(a, sessByAid.get(a.id), subByAid.get(a.id)));
    const graded = items.filter((a) => a.status === 'graded');
    const avgScore = graded.length
      ? Math.round(graded.reduce((s, a) => s + (a.score || 0), 0) / graded.length)
      : 0;

    const overview = [
      { id: 'done', label: 'Completed', value: `${graded.length} / ${items.length}`, tone: 'ok' },
      { id: 'steps', label: 'Reasoning Steps', value: items.reduce((s, a) => s + a.steps, 0), tone: 'brand' },
      { id: 'friction', label: 'Friction Resolved', value: items.reduce((s, a) => s + a.friction, 0), tone: 'warn' },
      { id: 'avg', label: 'Average Score', value: avgScore, tone: 'ok' },
    ];

    res.json({ overview, assignments: items });
  }));

  router.get('/student/history', requireAuth, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const [assignments, sessions, submissions] = await Promise.all([
      potRepo.listAssignments({ includeDrafts: false, courseId }),
      potRepo.listCanvasSessionsByUser(req.user.id),
      potRepo.listSubmissionsByUser(req.user.id, { courseId }),
    ]);

    const sessByAid = new Map(sessions.map((s) => [s.assignmentId, s]));
    const subByAid = new Map(submissions.map((s) => [s.assignmentId, s]));

    const items = assignments.map((a) => buildStudentAssignmentEntry(a, sessByAid.get(a.id), subByAid.get(a.id)));
    const withDepth = items.filter((a) => a.depth > 0);
    const avg = withDepth.length
      ? Math.round(withDepth.reduce((s, a) => s + a.depth, 0) / withDepth.length)
      : 0;
    const totalSteps = items.reduce((s, a) => s + a.steps, 0);
    const totalFriction = items.reduce((s, a) => s + a.friction, 0);

    res.json({
      stats: {
        total: items.length,
        avg,
        steps: totalSteps,
        friction: totalFriction,
        deepWorkHours: Number(Math.max(0.5, totalSteps * 0.25).toFixed(1)),
      },
      items,
    });
  }));

  // ---------------------------------------------------------------------------
  // Courses & Enrollments
  // ---------------------------------------------------------------------------
  router.get('/courses', requireAuth, asyncHandler(async (req, res) => {
    const courses = await potRepo.listCoursesForUser(req.user.id);
    res.json({ courses });
  }));

  router.post('/courses/:id/enroll', requireAuth, asyncHandler(async (req, res) => {
    const result = await potRepo.enrollCourse(req.user.id, req.params.id);
    if (result.notFound) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบรายวิชาที่ระบุ' } });
    }
    res.json({ success: true, status: result.status, courseId: result.courseId });
  }));

  router.delete('/courses/:id/enroll', requireAuth, asyncHandler(async (req, res) => {
    const result = await potRepo.dropCourse(req.user.id, req.params.id);
    res.json({ success: true, dropped: result.dropped, courseId: result.courseId });
  }));

  // ---------------------------------------------------------------------------
  // Resources & Progress
  // ---------------------------------------------------------------------------
  router.get('/resources', requireAuth, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const data = await potRepo.listResourcesWithProgress(req.user.id, { courseId });
    res.json(data);
  }));

  router.post('/resources/:id/progress', requireAuth, asyncHandler(async (req, res) => {
    const completed = req.body?.completed !== false;
    const result = await potRepo.setResourceProgress(req.user.id, req.params.id, completed);
    res.json({ success: true, ...result });
  }));

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------
  router.get('/notifications', requireAuth, asyncHandler(async (req, res) => {
    const notifications = await potRepo.listNotifications(req.user.id);
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unreadCount });
  }));

  router.post('/notifications/read-all', requireAuth, asyncHandler(async (req, res) => {
    await potRepo.markAllNotificationsRead(req.user.id);
    res.json({ success: true });
  }));

  router.post('/notifications/:id/read', requireAuth, asyncHandler(async (req, res) => {
    const ok = await potRepo.markNotificationRead(req.user.id, req.params.id);
    if (!ok) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบการแจ้งเตือน' } });
    }
    res.json({ success: true });
  }));

  return router;
}
