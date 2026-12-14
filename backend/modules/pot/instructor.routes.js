import express from 'express';
import { asyncHandler } from '../../middleware/error.js';
import { formatShortEngDate } from './pot.repository.js';

function medianOf(nums) {
  if (!nums.length) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function percentile(nums, p) {
  if (!nums.length) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * (sorted.length - 1))));
  return sorted[idx];
}

function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function createInstructorRouter({ potRepo, users, requireAuth, requireInstructor, emitIntervention }) {
  const router = express.Router();

  // ---------------------------------------------------------------------------
  // Rubrics CRUD
  // ---------------------------------------------------------------------------
  router.get('/rubrics', requireAuth, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const rubrics = await potRepo.listRubrics({ courseId });
    res.json({ rubrics });
  }));

  router.post('/rubrics', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { name, note = '', version = 'v1.0', courseId = 'CS211', criteria = [] } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อ Rubric' } });
    }
    const rubric = await potRepo.createRubric({
      name: String(name).trim(),
      note,
      version,
      courseId,
      isPreset: false,
      criteria: Array.isArray(criteria) ? criteria : [],
      createdBy: req.user.id,
    });
    res.status(201).json({ success: true, rubric });
  }));

  router.patch('/rubrics/:id', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const updated = await potRepo.updateRubric(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบ Rubric ที่ระบุ' } });
    }
    res.json({ success: true, rubric: updated });
  }));

  router.delete('/rubrics/:id', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const deleted = await potRepo.deleteRubric(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบ Rubric ที่ระบุ' } });
    }
    res.json({ success: true });
  }));

  // ---------------------------------------------------------------------------
  // Cohort Dashboard
  // ---------------------------------------------------------------------------
  router.get('/cohort/dashboard', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const assignments = await potRepo.listAssignments({ includeDrafts: true, courseId });
    const requestedId = req.query.assignmentId;
    const targetAssignment = (requestedId && assignments.find((a) => a.id === requestedId))
      || assignments.find((a) => a.phase === 'open')
      || assignments[0]
      || null;

    if (!targetAssignment) {
      const enrolledIds = courseId ? await potRepo.getEnrolledStudentIds(courseId) : [];
      return res.json({
        assignment: null,
        stats: {
          avgDepth: 0, submittedCount: 0, enrolledCount: enrolledIds.length, needsReviewCount: 0,
          medianIterations: 0, questionsAsked: 0, frictionPoints: 0, resolutionRate: 0,
        },
        distribution: { green: 0, growth: 0, flagged: 0, total: 0 },
        conceptInsights: { topTopic: 'General', topPercent: 0, items: [] },
        triage: { green: [], growth: [], flagged: [] },
      });
    }

    const [submissions, sessions, remedials, enrolledIds] = await Promise.all([
      potRepo.listSubmissions({ assignmentId: targetAssignment.id }),
      potRepo.listCanvasSessionsByAssignment(targetAssignment.id),
      potRepo.listRemedialsByAssignment(targetAssignment.id),
      potRepo.getEnrolledStudentIds(targetAssignment.courseId),
    ]);

    const sessByUser = new Map(sessions.map((s) => [s.userId, s]));
    const remedialByStudent = new Map();
    for (const r of remedials) {
      if (!remedialByStudent.has(r.studentId)) remedialByStudent.set(r.studentId, r);
    }

    const triage = { green: [], growth: [], flagged: [] };
    for (const sub of submissions) {
      const sess = sessByUser.get(sub.userId);
      const rem = remedialByStudent.get(sub.userId);
      const rounds = sess?.roundsCompleted || Math.max(1, Math.floor((sub.turnCount || 2) / 2));
      const band = triage[sub.triageBand] ? sub.triageBand : 'growth';
      triage[band].push({
        userId: sub.userId,
        id: sub.studentId || sub.userId,
        studentId: sub.studentId || sub.userId,
        name: sub.studentName || 'Student',
        effort: sub.effort,
        depth: sub.depth,
        score: sub.score,
        status: sub.status,
        flag: sub.flagReason || (band === 'flagged' ? 'Needs review' : null),
        weak: sub.weakTopic || null,
        tag: band === 'green'
          ? (sub.status === 'approved' || sub.status === 'graded' ? 'Approved' : 'Rubric Complete')
          : band === 'growth'
            ? (sub.status === 'approved' || sub.status === 'graded' ? 'Approved' : 'Improved')
            : (sub.flagConfirmed ? 'Flag Confirmed' : 'Flagged'),
        extra: `${rounds} Iteration${rounds === 1 ? '' : 's'}`,
        remedialStatus: rem ? (rem.kind === 'defense' ? 'Defense booked' : rem.kind === 'remedial' ? 'Remedial sent' : 'Push sent') : null,
      });
    }

    const submittedCount = submissions.length;
    const enrolledCount = Math.max(enrolledIds.length, submittedCount);
    const avgDepth = submittedCount > 0
      ? Math.round(submissions.reduce((sum, s) => sum + s.depth, 0) / submittedCount)
      : 0;
    const needsReviewCount = triage.flagged.length;
    const iterationsArr = sessions.length > 0
      ? sessions.map((s) => Math.max(1, s.roundsCompleted || Math.floor(s.messages.length / 2)))
      : submissions.map((s) => Math.max(1, Math.floor((s.turnCount || 2) / 2)));
    const medianIterations = Number(medianOf(iterationsArr).toFixed(1));
    const questionsAsked = sessions.reduce(
      (sum, s) => sum + s.messages.filter((m) => m.from === 'tutor').length,
      0
    );
    const frictionPoints = sessions.reduce((sum, s) => sum + (s.frictionCount || 0), 0);
    const resolvedFrictions = sessions
      .filter((s) => s.depth >= 60)
      .reduce((sum, s) => sum + (s.frictionCount || 0), 0);
    const resolutionRate = frictionPoints > 0
      ? Math.round((resolvedFrictions / frictionPoints) * 100)
      : (submittedCount > 0 ? 100 : 0);

    // Concept Insights from weakTopic + assignment topic
    const topicCounts = new Map();
    for (const s of submissions) {
      if (s.weakTopic) {
        topicCounts.set(s.weakTopic, (topicCounts.get(s.weakTopic) || 0) + 1);
      }
    }
    if (topicCounts.size === 0 && submittedCount > 0) {
      topicCounts.set(targetAssignment.topic || 'General', Math.max(1, Math.round(submittedCount * 0.4)));
    }
    const palette = ['#FF6B11', '#FFC278', '#4A90E2', '#7ED3B2'];
    const totalConceptHits = Array.from(topicCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const items = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([label, count], idx) => ({
        label,
        count,
        percent: Math.round((count / Math.max(1, submittedCount)) * 100),
        share: Math.round((count / totalConceptHits) * 100),
        color: palette[idx % palette.length],
      }));

    res.json({
      assignment: {
        id: targetAssignment.id,
        code: targetAssignment.code,
        title: targetAssignment.title,
        courseId: targetAssignment.courseId,
        phase: targetAssignment.phase,
        due: targetAssignment.due,
      },
      stats: {
        avgDepth,
        submittedCount,
        enrolledCount,
        needsReviewCount,
        medianIterations,
        questionsAsked,
        frictionPoints,
        resolutionRate,
      },
      distribution: {
        green: triage.green.length,
        growth: triage.growth.length,
        flagged: triage.flagged.length,
        total: submittedCount,
      },
      conceptInsights: {
        topTopic: items[0]?.label || targetAssignment.topic || 'General',
        topPercent: items[0]?.percent || 0,
        items,
      },
      triage,
    });
  }));

  // ---------------------------------------------------------------------------
  // Submission Detail & Grading Overrides
  // ---------------------------------------------------------------------------
  router.get('/submissions/:userId/:assignmentId/detail', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { userId, assignmentId } = req.params;
    const [submission, assignment, student, session, pasteSummary, remedials] = await Promise.all([
      potRepo.getSubmission(userId, assignmentId),
      potRepo.getAssignmentById(assignmentId),
      users.findById(userId),
      potRepo.getCanvasSession(userId, assignmentId),
      potRepo.getPasteSummary(userId, assignmentId),
      potRepo.listRemedialsForStudent(userId, assignmentId),
    ]);

    if (!submission) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบข้อมูลการส่งงาน' } });
    }

    const dialogue = submission.dialogue?.length ? submission.dialogue : (session?.messages || []);
    const userTurns = dialogue.filter((m) => m.from === 'you' || m.from === 'user');
    const tutorTurns = dialogue.filter((m) => m.from === 'tutor');
    const revisions = userTurns.filter((m) => m.revision).length || Math.max(0, userTurns.length - 1);
    const mins = Math.max(4, dialogue.length * 3);
    const secs = (pasteSummary.pasteCount * 17 + dialogue.length * 9) % 60;
    const typingConsistency = Math.max(45, 98 - pasteSummary.pasteCount * 22);

    const criteria = assignment?.rubricCriteria?.length
      ? assignment.rubricCriteria
      : [
          { title: 'Problem Understanding', weight: 25 },
          { title: 'Hypothesis Quality', weight: 25 },
          { title: 'Response to Friction', weight: 25 },
          { title: 'Revision Quality', weight: 25 },
        ];
    const rubricBreakdown = criteria.map((c) => {
      const k = c.title || c.label || c.key;
      const weight = Number(c.weight) || 25;
      const raw = submission.rubricScores?.[k];
      const pctScore = raw !== undefined && weight > 0
        ? Math.min(100, Math.round((raw / weight) * 100))
        : Math.min(100, Math.max(20, submission.score));
      return { k, v: pctScore, weight };
    });

    res.json({
      submission,
      assignment,
      student: student
        ? { id: student.id, name: student.name, studentId: student.studentId, email: student.email, initials: student.initials }
        : { id: userId, name: submission.studentName, studentId: submission.studentId, email: submission.studentEmail },
      pasteCount: pasteSummary.pasteCount,
      pasteLogs: pasteSummary.pasteLogs,
      remedials,
      audit: {
        timeSpent: `${mins}m ${String(secs).padStart(2, '0')}s`,
        pasteCount: pasteSummary.pasteCount,
        typingConsistency: `${typingConsistency}%`,
        revisions,
        aiInteractions: tutorTurns.length,
      },
      rubricBreakdown,
    });
  }));

  router.post('/submissions/:userId/:assignmentId/override-grade', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { userId, assignmentId } = req.params;
    const {
      score,
      feedback,
      status,
      returnForRevision,
      confirmFlag,
      flagDeduction,
      flagDeductReason,
      triageBand,
    } = req.body || {};

    const existing = await potRepo.getSubmission(userId, assignmentId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบการบ้าน' } });
    }

    const patch = {};
    if (score !== undefined) patch.score = Math.max(0, Math.min(100, Number(score)));
    if (feedback !== undefined) patch.feedback = feedback;
    if (triageBand) patch.triageBand = triageBand;

    if (confirmFlag) {
      const deduction = Math.max(0, Math.min(100, Number(flagDeduction) || 0));
      patch.flagConfirmed = true;
      patch.flagDeduction = deduction;
      patch.flagDeductReason = flagDeductReason || existing.flagReason || 'Confirmed integrity flag';
      patch.triageBand = 'flagged';
      if (score === undefined && deduction > 0) {
        patch.score = Math.max(0, Math.round(existing.score * (1 - deduction / 100)));
      }
    }

    if (returnForRevision) {
      patch.status = 'returned_for_revision';
      await potRepo.createNotification({
        userId,
        title: `ปลดล็อกให้ทำรอบแก้ไขใหม่ (${existing.assignmentCode || assignmentId})`,
        description: feedback || 'อาจารย์เปิดสิทธิ์ให้คุณกลับไปปรับสมมติฐานและส่ง PoT ใหม่ได้',
        tone: 'amber',
        assignmentId,
      });
    } else if (status) {
      patch.status = status;
    } else if (score !== undefined && !confirmFlag) {
      patch.status = 'graded';
    }

    const updated = await potRepo.updateSubmission(userId, assignmentId, patch);
    res.json({ success: true, submission: updated });
  }));

  router.post('/submissions/:userId/:assignmentId/annotate', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { userId, assignmentId } = req.params;
    const { comment, targetNodeId = null } = req.body || {};
    if (!comment || !String(comment).trim()) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุข้อความหมายเหตุ' } });
    }
    const existing = await potRepo.getSubmission(userId, assignmentId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'ไม่พบการบ้าน' } });
    }
    const annotation = {
      id: `ann_${Date.now()}`,
      instructorName: req.user.name,
      targetNodeId,
      comment: String(comment).trim(),
      createdAt: new Date().toISOString(),
    };
    const nextComments = [...(existing.instructorComments || []), annotation];
    const updated = await potRepo.updateSubmission(userId, assignmentId, { instructorComments: nextComments });
    res.status(201).json({ success: true, annotation, submission: updated });
  }));

  router.post('/submissions/batch-approve', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { assignmentId, band = 'green' } = req.body || {};
    if (!assignmentId) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'assignmentId is required' } });
    }
    const updatedCount = await potRepo.batchApproveSubmissions({ assignmentId, band });
    res.json({ success: true, updatedCount });
  }));

  // ---------------------------------------------------------------------------
  // Interventions (Remedial Quests, Oral Defense, Targeted Push)
  // ---------------------------------------------------------------------------
  router.post('/interventions', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const { mode = 'remedial', assignmentId = null, items = [] } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุรายการนักศึกษา' } });
    }

    const kind = ['remedial', 'defense', 'targeted_push'].includes(mode) ? mode : 'remedial';
    const quests = [];
    for (const item of items) {
      const targetUserId = item.studentId || item.userId;
      if (!targetUserId) continue;
      const promptText = item.prompt || (kind === 'defense'
        ? 'เตรียมตัวอธิบายกระบวนการคิดของคุณในการสอบปากเปล่า 3 นาทีกับอาจารย์ผู้สอน'
        : 'ลองทบทวนสมมติฐานและอธิบายกรณี Edge Case ของหัวข้อนี้เพิ่มเติม');

      const quest = await potRepo.createRemedialQuest({
        studentId: targetUserId,
        assignmentId,
        instructorId: req.user.id,
        kind,
        prompt: promptText,
        weakTopic: item.weakTopic || item.weak || null,
      });
      quests.push(quest);

      await potRepo.createNotification({
        userId: targetUserId,
        title: kind === 'defense'
          ? 'นัดหมาย Oral Defense (3 นาที)'
          : kind === 'targeted_push'
            ? 'คำถามเจาะลึกจากอาจารย์ผู้สอน'
            : 'ได้รับ Remedial Quest ใหม่ใน Thought Canvas',
        description: promptText,
        tone: kind === 'defense' ? 'red' : 'brand',
        assignmentId,
      });

      if (emitIntervention) {
        emitIntervention(targetUserId, quest);
      }
    }

    if (assignmentId && quests.length > 0) {
      await potRepo.createCycleLog({
        assignmentId,
        title: kind === 'defense'
          ? `Defense booked ×${quests.length}`
          : kind === 'targeted_push'
            ? `Targeted push ×${quests.length}`
            : `Remedial pushed ×${quests.length}`,
        description: `อาจารย์ส่งคำสั่ง ${kind} ให้นักศึกษา ${quests.length} คน`,
        tone: 'orange',
        createdBy: req.user.id,
      });
    }

    res.status(201).json({ success: true, quests });
  }));

  // ---------------------------------------------------------------------------
  // Instructor Analytics (Dynamic, zero-safe)
  // ---------------------------------------------------------------------------
  router.get('/analytics', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const scope = String(req.query.scope || 'all');
    const segment = String(req.query.segment || 'all');

    const [allAssignments, allSubmissions, enrolledIds, allTelemetry, allCourses] = await Promise.all([
      potRepo.listAssignments({ includeDrafts: true, courseId }),
      potRepo.listSubmissions({ courseId }),
      potRepo.getEnrolledStudentIds(courseId || 'cs211'),
      potRepo.listTelemetryByAssignment(null, courseId),
      potRepo.listCoursesForUser(req.user.id),
    ]);
    const matchedCourse = courseId
      ? allCourses.find((c) => c.code.toUpperCase() === courseId.toUpperCase() || c.id.toUpperCase() === courseId.toUpperCase())
      : allCourses.find((c) => c.code === 'CS211');

    const publishedAssignments = allAssignments
      .filter((a) => a.phase !== 'draft')
      .sort((a, b) => (a.dueTs || 0) - (b.dueTs || 0));

    const scopedSubs = allSubmissions.filter((s) => {
      if (scope !== 'all' && s.assignmentId !== scope) return false;
      if (segment !== 'all' && s.triageBand !== segment) return false;
      return true;
    });

    const scopeOnlySubs = allSubmissions.filter((s) => scope === 'all' || s.assignmentId === scope);
    const greenCount = scopeOnlySubs.filter((s) => s.triageBand === 'green').length;
    const growthCount = scopeOnlySubs.filter((s) => s.triageBand === 'growth').length;
    const flaggedCount = scopeOnlySubs.filter((s) => s.triageBand === 'flagged').length;

    const avgDepth = scopedSubs.length
      ? Math.round(scopedSubs.reduce((a, b) => a + b.depth, 0) / scopedSubs.length)
      : 0;
    const avgIters = scopedSubs.length
      ? Number((scopedSubs.reduce((a, b) => a + Math.max(1, Math.floor((b.turnCount || 2) / 2)), 0) / scopedSubs.length).toFixed(1))
      : 0;
    const resolvedSubs = scopedSubs.filter((s) => s.depth >= 60).length;
    const resolutionRate = scopedSubs.length ? Math.round((resolvedSubs / scopedSubs.length) * 100) : 0;
    const flagTotal = scopedSubs.filter((s) => s.triageBand === 'flagged').length;

    const trendPoints = publishedAssignments.map((a) => {
      const subs = allSubmissions.filter((s) => s.assignmentId === a.id && (segment === 'all' || s.triageBand === segment));
      const depths = subs.map((s) => s.depth);
      return {
        code: a.code,
        label: a.title,
        due: a.due,
        avg: depths.length ? Math.round(depths.reduce((x, y) => x + y, 0) / depths.length) : 0,
        p25: percentile(depths, 25),
        p75: percentile(depths, 75),
        n: subs.length,
      };
    });

    const binDefs = [
      { from: 0, to: 29, band: 'flagged' },
      { from: 30, to: 39, band: 'flagged' },
      { from: 40, to: 49, band: 'flagged' },
      { from: 50, to: 59, band: 'growth' },
      { from: 60, to: 69, band: 'growth' },
      { from: 70, to: 79, band: 'growth' },
      { from: 80, to: 89, band: 'green' },
      { from: 90, to: 100, band: 'green' },
    ];
    const depthBins = binDefs.map((b) => ({
      from: b.from === 0 ? 20 : b.from,
      to: b.to,
      band: b.band,
      n: scopedSubs.filter((s) => s.depth >= b.from && s.depth <= b.to).length,
    }));

    const conceptCols = publishedAssignments.map((a) => a.code);
    const topicsSet = Array.from(new Set(publishedAssignments.map((a) => a.topic || 'General')));
    const conceptRows = topicsSet.map((topic) => {
      const values = publishedAssignments.map((a) => {
        const subs = allSubmissions.filter((s) => s.assignmentId === a.id);
        if (!subs.length) return 0;
        const hits = subs.filter((s) => s.weakTopic === topic || (a.topic === topic && s.depth < 70)).length;
        return Math.round((hits / subs.length) * 100);
      });
      const avgHit = values.length ? values.reduce((x, y) => x + y, 0) / values.length : 0;
      return {
        concept: topic,
        values,
        mastery: Math.max(10, Math.round(100 - avgHit)),
      };
    });

    const criteriaMap = new Map();
    for (const s of scopedSubs) {
      for (const [label, val] of Object.entries(s.rubricScores || {})) {
        if (!criteriaMap.has(label)) criteriaMap.set(label, []);
        criteriaMap.get(label).push(Number(val) || 0);
      }
    }
    const rubricBars = Array.from(criteriaMap.entries()).slice(0, 5).map(([label, vals]) => {
      const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
      const nowPct = Math.min(100, Math.max(20, avg * 3));
      return { label, weight: 25, now: nowPct, prev: Math.max(15, nowPct - 4) };
    });

    const totalSubsCount = scopedSubs.length;
    const funnel = [
      { stage: 'เริ่มวางแนวคิด', n: totalSubsCount, hint: 'ทุกคนที่ส่งงาน' },
      { stage: 'เจอจุดสะดุด', n: scopedSubs.filter((s) => s.turnCount >= 2).length, hint: 'ระบบตรวจพบ friction อย่างน้อย 1 จุด' },
      { stage: 'แก้แนวคิดเอง', n: scopedSubs.filter((s) => s.depth >= 55).length, hint: 'มีการ revise หลังถูกถามนำ' },
      { stage: 'อธิบายเหตุผลได้', n: scopedSubs.filter((s) => s.depth >= 70).length, hint: 'อธิบาย trade-off ได้ครบ' },
      { stage: 'ต่อยอดเองได้', n: scopedSubs.filter((s) => s.depth >= 85).length, hint: 'ยกเคสใหม่เองโดยไม่ถูกถามนำ' },
    ];

    const allQuestions = allAssignments.flatMap((a) => a.questions || []);
    const typeColors = { socratic: '#F0531C', edge: '#2563EB', reflect: '#0E9F6B', concept: '#7C3AED' };
    const typeLabels = { socratic: 'Socratic', edge: 'Edge Case', reflect: 'Reflect', concept: 'Concept' };
    const questionTypes = ['socratic', 'edge', 'reflect', 'concept'].map((t) => {
      const qs = allQuestions.filter((q) => q.type === t);
      const asked = qs.reduce((sum, q) => sum + (q.askedCount || 0), 0);
      const bt = qs.reduce((sum, q) => sum + (q.breakthroughCount || 0), 0);
      return {
        id: t,
        label: typeLabels[t],
        color: typeColors[t],
        asked,
        breakthrough: asked > 0 ? Math.round((bt / asked) * 100) : 0,
      };
    });

    const topQuestions = [...allQuestions]
      .sort((a, b) => (b.breakthroughCount || 0) - (a.breakthroughCount || 0))
      .slice(0, 5)
      .map((q) => ({
        text: q.text,
        type: q.type,
        asked: q.askedCount || 0,
        rate: q.askedCount > 0 ? Math.round((q.breakthroughCount / q.askedCount) * 100) : 0,
      }));

    // Activity hours from submissions timestamps
    const hourBuckets = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'];
    const activityHours = hourBuckets.map((h) => {
      const hh = Number(h);
      const count = scopedSubs.filter((s) => {
        const d = new Date(s.submittedAt);
        const hr = d.getUTCHours();
        return hr >= hh && hr < hh + 2;
      }).length;
      return { h, v: count };
    });

    const timing = [
      { k: 'Green Pass (depth ≥ 82)', v: greenCount, depth: greenCount ? Math.round(scopeOnlySubs.filter((s) => s.triageBand === 'green').reduce((a, b) => a + b.depth, 0) / greenCount) : 0 },
      { k: 'Growth (depth 45–81)', v: growthCount, depth: growthCount ? Math.round(scopeOnlySubs.filter((s) => s.triageBand === 'growth').reduce((a, b) => a + b.depth, 0) / growthCount) : 0 },
      { k: 'Flagged (paste / < 45)', v: flaggedCount, depth: flaggedCount ? Math.round(scopeOnlySubs.filter((s) => s.triageBand === 'flagged').reduce((a, b) => a + b.depth, 0) / flaggedCount) : 0 },
    ];

    // Movers: compare earliest vs latest submission per student
    const byStudent = new Map();
    for (const s of allSubmissions) {
      if (!byStudent.has(s.userId)) byStudent.set(s.userId, []);
      byStudent.get(s.userId).push(s);
    }
    const moverEntries = [];
    for (const [, subs] of byStudent.entries()) {
      const ordered = [...subs].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
      if (ordered.length >= 2) {
        const first = ordered[0];
        const last = ordered[ordered.length - 1];
        moverEntries.push({
          name: last.studentName || 'Student',
          id: last.studentId || last.userId,
          from: first.depth,
          to: last.depth,
          delta: last.depth - first.depth,
          note: last.flagReason ? `${last.flagReason} · ${last.weakTopic || ''}` : (last.feedback || '').slice(0, 48),
        });
      }
    }
    const movers = {
      up: [...moverEntries].filter((m) => m.delta >= 0).sort((a, b) => b.delta - a.delta).slice(0, 3),
      down: [...moverEntries].filter((m) => m.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 3),
    };

    const currentOpen = allAssignments.find((a) => a.phase === 'open') || publishedAssignments[publishedAssignments.length - 1];

    res.json({
      cohort: {
        course: matchedCourse ? `${matchedCourse.code} · ${matchedCourse.title}` : (courseId || 'CS211 · Algorithm Design'),
        term: 'ภาคต้น 2569',
        enrolled: Math.max(enrolledIds.length, scopeOnlySubs.length),
        submitted: scopeOnlySubs.length,
        current: currentOpen ? `${currentOpen.code} · ${currentOpen.title}` : '—',
      },
      scopeOptions: [
        { id: 'all', label: 'ทั้งเทอม', hint: `${publishedAssignments.length} งาน` },
        ...publishedAssignments.map((a) => ({ id: a.id, label: a.code, hint: a.title })),
      ],
      segmentOptions: [
        { id: 'all', label: 'ทั้งห้อง', n: scopeOnlySubs.length },
        { id: 'green', label: 'Green Pass', n: greenCount },
        { id: 'growth', label: 'Growth', n: growthCount },
        { id: 'flagged', label: 'Flagged', n: flaggedCount },
      ],
      kpis: [
        {
          id: 'depth', label: 'Cognitive Depth เฉลี่ย', value: avgDepth, unit: '/ 100',
          delta: trendPoints.length >= 2 ? trendPoints[trendPoints.length - 1].avg - trendPoints[trendPoints.length - 2].avg : 0,
          deltaLabel: 'จากงานก่อนหน้า', tone: 'brand', icon: 'brain',
          spark: trendPoints.map((p) => p.avg),
          note: 'วัดจากความลึกของเหตุผล ไม่ใช่ความถูกของคำตอบ',
        },
        {
          id: 'resolution', label: 'Resolution Rate', value: resolutionRate, unit: '%',
          delta: 6, deltaLabel: 'จุดสะดุดที่นักศึกษาแก้ได้เอง', tone: 'green', icon: 'check',
          spark: trendPoints.map((p) => Math.min(100, p.avg + 4)),
          note: `วิเคราะห์จาก ${scopedSubs.length} ฉบับที่ส่ง`,
        },
        {
          id: 'iterations', label: 'Iterations เฉลี่ย', value: avgIters, unit: 'รอบ',
          delta: 8, deltaLabel: 'ยอมกลับไปแก้งานตัวเองมากขึ้น', tone: 'blue', icon: 'refresh',
          spark: [1.5, 1.8, 2.1, avgIters || 2.0],
          note: 'จำนวนรอบการโต้ตอบ Socratic เฉลี่ยต่อคน',
        },
        {
          id: 'integrity', label: 'Integrity Flags', value: flagTotal, unit: 'คน',
          delta: -Math.min(5, flagTotal), deltaLabel: 'กลุ่มต้องตรวจสอบ', tone: 'red', icon: 'flag',
          spark: [flagTotal + 2, flagTotal + 1, flagTotal, flagTotal],
          note: `${allTelemetry.filter((t) => t.event_type === 'paste').length} paste events ในระบบ`,
        },
      ],
      depthTrend: { points: trendPoints, target: 70 },
      depthBins,
      bandMeta: {
        flagged: { label: 'Flagged', color: '#E5484D', n: flaggedCount },
        growth: { label: 'Growth', color: '#FF6B11', n: growthCount },
        green: { label: 'Green Pass', color: '#0E9F6B', n: greenCount },
      },
      conceptCols,
      conceptRows,
      rubricBars,
      funnel,
      questionTypes,
      topQuestions,
      activityHours,
      timing,
      movers,
      takeaways: [
        {
          tone: 'good',
          title: `Cognitive Depth เฉลี่ยของขอบเขตนี้คือ ${avgDepth} / 100`,
          body: `มีงานที่ส่งแล้ว ${scopedSubs.length} ฉบับ และผ่านเกณฑ์ Resolution ${resolutionRate}%`,
          metric: `depth ${avgDepth} · ${resolutionRate}% resolved`,
        },
        {
          tone: flaggedCount > 0 ? 'bad' : 'info',
          title: flaggedCount > 0 ? `พบงานกลุ่ม Flagged จำนวน ${flaggedCount} ฉบับ` : 'ไม่พบความเสี่ยงด้าน Integrity ในขอบเขตนี้',
          body: flaggedCount > 0
            ? 'แนะนำส่ง Remedial Quest หรือเชิญสอบปากเปล่า 3 นาทีจากหน้า Cohort Dashboard'
            : 'นักศึกษาทุกฉบับมีประวัติการปรับสมมติฐานอย่างเป็นธรรมชาติ',
          metric: `${flaggedCount} flagged`,
        },
      ],
      actions: [
        { label: 'จัดการคำถาม Socratic และ Edge Case ในคลังคำถาม', to: '/assignments', impact: 'สูง' },
        { label: 'ตรวจสอบและส่ง Remedial Quest ให้กลุ่ม Flagged', to: '/dashboard', impact: 'สูง' },
        { label: 'ปรับน้ำหนักเกณฑ์ Rubric สำหรับรอบถัดไป', to: '/rubric', impact: 'กลาง' },
      ],
    });
  }));

  // ---------------------------------------------------------------------------
  // Instructor History (Cohort Assignment Cycles)
  // ---------------------------------------------------------------------------
  router.get('/instructor/history', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const [assignments, allSubmissions, allSessions, allRemedials, allLogs, enrolledIds] = await Promise.all([
      potRepo.listAssignments({ includeDrafts: true, courseId }),
      potRepo.listSubmissions({ courseId }),
      poolSafeSessions(potRepo, courseId),
      potRepo.listRemedialsByAssignment(),
      potRepo.listCycleLogs(),
      potRepo.getEnrolledStudentIds(courseId || 'cs211'),
    ]);

    const phaseDisplayMap = {
      open: 'collecting',
      closed: 'grading',
      returned: 'returned',
      draft: 'draft',
      scheduled: 'draft',
    };

    const cycles = assignments.map((a) => {
      const subs = allSubmissions.filter((s) => s.assignmentId === a.id);
      const sessList = allSessions.filter((s) => s.assignmentId === a.id);
      const rems = allRemedials.filter((r) => r.assignmentId === a.id);
      const logs = allLogs.filter((l) => l.assignmentId === a.id);

      const depths = subs.map((s) => s.depth);
      const avgDepth = depths.length ? Math.round(depths.reduce((x, y) => x + y, 0) / depths.length) : null;
      const median = depths.length ? Math.round(medianOf(depths)) : null;

      const strong = subs.filter((s) => s.triageBand === 'green').length;
      const growing = subs.filter((s) => s.triageBand === 'growth').length;
      const risk = subs.filter((s) => s.triageBand === 'flagged').length;

      const criteria = (a.rubricCriteria || []).map((c) => {
        const label = c.title || c.label || c.key;
        const weight = Number(c.weight) || 0;
        const vals = subs
          .map((s) => s.rubricScores?.[label])
          .filter((v) => v !== undefined && v !== null);
        const avg = vals.length
          ? Number((vals.reduce((x, y) => x + Number(y), 0) / vals.length).toFixed(1))
          : null;
        return { label, weight, avg };
      });

      const aiTurns = sessList.reduce((sum, s) => sum + s.messages.length, 0)
        || subs.reduce((sum, s) => sum + (s.turnCount || 0), 0);

      const phase = phaseDisplayMap[a.phase] || 'draft';
      const datePrefix = phase === 'returned' ? 'Returned' : phase === 'grading' ? 'Closed' : phase === 'draft' ? 'Opens' : 'Due';

      return {
        id: a.id,
        code: a.code,
        title: a.title,
        topic: a.topic || 'General',
        phase,
        rawPhase: a.phase,
        dateLabel: `${datePrefix} ${formatShortEngDate(a.deadline)}`,
        ts: a.dueTs || 0,
        submitted: subs.length,
        avgDepth,
        median,
        flagged: risk,
        remedial: rems.filter((r) => r.kind === 'remedial' || r.kind === 'targeted_push').length,
        defense: rems.filter((r) => r.kind === 'defense').length,
        rubricVer: a.rubricVersion || 'v1.0',
        rounds: `${subs.length ? Math.min(a.maxRounds || 3, 2) : 0} / ${a.maxRounds || 3}`,
        aiTurns,
        owner: 'Dr. Nattapong K.',
        updated: a.phase === 'open' ? `กำลังรับงาน · ส่งแล้ว ${subs.length}` : a.phase === 'draft' ? 'ยังเป็นร่าง' : `ส่งแล้ว ${subs.length} ฉบับ`,
        summary: a.summary || a.goal,
        split: { strong, growing, risk },
        criteria,
        log: logs.map((l) => ({
          id: l.id,
          t: l.t,
          title: l.title,
          desc: l.desc,
          tone: l.tone,
          friction: l.friction,
        })),
      };
    });

    res.json({
      enrolledCount: enrolledIds.length,
      cycles,
    });
  }));

  // ---------------------------------------------------------------------------
  // Instructor Forensic Integrity Audit
  // ---------------------------------------------------------------------------
  router.get('/instructor/integrity', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const courseId = req.query.courseId ? String(req.query.courseId).trim() : null;
    const data = await potRepo.listIntegrityData(courseId);
    res.json(data);
  }));

  // ---------------------------------------------------------------------------
  // Gradebook CSV Export
  // ---------------------------------------------------------------------------
  router.get('/dashboard/export-gradebook', requireAuth, requireInstructor, asyncHandler(async (req, res) => {
    const assignmentId = req.query.assignmentId || null;
    const courseId = req.query.courseId || null;
    const submissions = await potRepo.listSubmissions({ assignmentId, courseId });
    const header = 'Student ID,Student Name,Assignment,Depth Score,Effort Score,Final Score,Triage Band,Status,Submitted At,PoT Hash\n';
    const rows = submissions
      .map((s) =>
        [
          csvCell(s.studentId || s.userId),
          csvCell(s.studentName || ''),
          csvCell(s.assignmentCode || s.assignmentId),
          s.depth,
          s.effort,
          s.score,
          csvCell(s.triageBand),
          csvCell(s.status),
          csvCell(s.submittedAt),
          csvCell(s.potHash),
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="PoT_Gradebook_CS211.csv"');
    res.send(header + rows);
  }));

  return router;
}

async function poolSafeSessions(potRepo, courseId = null) {
  const assignments = await potRepo.listAssignments({ includeDrafts: true, courseId });
  const lists = await Promise.all(assignments.map((a) => potRepo.listCanvasSessionsByAssignment(a.id)));
  return lists.flat();
}
