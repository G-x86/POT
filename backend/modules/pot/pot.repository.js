import crypto from 'node:crypto';

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const ENG_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatThaiShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.getUTCDate()} ${THAI_MONTHS[d.getUTCMonth()]}`;
}

export function formatShortEngDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${String(d.getUTCDate()).padStart(2, '0')} ${ENG_MONTHS[d.getUTCMonth()]}`;
}

export function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

function toIso(val) {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

function mapQuestionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    assignmentId: row.assignment_id,
    text: row.text,
    type: row.type,
    level: row.level,
    sortOrder: row.sort_order,
    askedCount: row.asked_count,
    breakthroughCount: row.breakthrough_count,
    createdBy: row.created_by,
    createdAt: toIso(row.created_at),
  };
}

function mapAssignmentRow(row, questions = [], rubricName = null) {
  if (!row) return null;
  const criteria = Array.isArray(row.rubric_criteria) ? row.rubric_criteria : [];
  const deadlineIso = toIso(row.deadline);
  const dueTs = deadlineIso ? new Date(deadlineIso).getTime() : 0;
  return {
    id: row.id,
    code: row.code,
    courseId: row.course_id,
    title: row.title,
    topic: row.topic,
    goal: row.goal,
    statement: row.statement || '',
    steps: Array.isArray(row.steps) ? row.steps : [],
    constraints: Array.isArray(row.constraints) ? row.constraints : [],
    starterPrompt: row.starter_prompt || '',
    starterCode: row.starter_code || '',
    deadline: deadlineIso,
    due: formatThaiShortDate(deadlineIso),
    dueLabel: formatShortEngDate(deadlineIso),
    dueTs,
    phase: row.phase,
    sortOrder: row.sort_order,
    rubricId: row.rubric_id,
    rubricVersion: row.rubric_version,
    rubricName: rubricName || row.rubric_version || 'Default Reasoning Signals',
    rubricCriteria: criteria,
    rubric: criteria.map((c) => ({ label: c.title || c.label || c.key, weight: Number(c.weight) || 0 })),
    socraticConfig: row.socratic_config || { challengeFirst: true, intensity: 'adaptive' },
    materialMeta: row.material_meta || null,
    summary: row.summary || '',
    maxRounds: row.max_rounds || 3,
    rounds: `0 / ${row.max_rounds || 3}`,
    questions,
    questionCount: questions.length,
    createdBy: row.created_by,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapRubricRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    courseId: row.course_id,
    name: row.name,
    note: row.note || '',
    version: row.version || 'v1.0',
    isPreset: Boolean(row.is_preset),
    criteria: Array.isArray(row.criteria) ? row.criteria : [],
    createdBy: row.created_by,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapSessionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    assignmentId: row.assignment_id,
    messages: Array.isArray(row.messages) ? row.messages : [],
    notes: Array.isArray(row.notes) ? row.notes : [],
    depth: row.depth,
    effort: row.effort,
    frictionCount: row.friction_count,
    hintsUsed: row.hints_used,
    roundsCompleted: row.rounds_completed,
    startedAt: toIso(row.started_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapSubmissionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    assignmentId: row.assignment_id,
    studentName: row.student_name || undefined,
    studentId: row.student_code || undefined,
    studentEmail: row.student_email || undefined,
    assignmentTitle: row.assignment_title || undefined,
    assignmentCode: row.assignment_code || undefined,
    courseId: row.course_id || undefined,
    depth: row.depth,
    effort: row.effort,
    score: row.score,
    rubricScores: row.rubric_scores || {},
    feedback: row.feedback || '',
    turnCount: row.turn_count,
    dialogue: Array.isArray(row.dialogue) ? row.dialogue : [],
    graphNodes: Array.isArray(row.graph_nodes) ? row.graph_nodes : [],
    codeSnippet: row.code_snippet || '',
    potHash: row.pot_hash,
    signature: row.signature,
    status: row.status,
    triageBand: row.triage_band,
    flagReason: row.flag_reason || null,
    weakTopic: row.weak_topic || null,
    flagConfirmed: Boolean(row.flag_confirmed),
    flagDeduction: row.flag_deduction || 0,
    flagDeductReason: row.flag_deduct_reason || null,
    instructorComments: Array.isArray(row.instructor_comments) ? row.instructor_comments : [],
    submittedAt: toIso(row.submitted_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function createPotRepository(pool) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('createPotRepository requires a pool with query()');
  }

  // ---------------------------------------------------------------------------
  // Courses & Enrollments
  // ---------------------------------------------------------------------------
  async function listCoursesForUser(userId) {
    const { rows } = await pool.query(
      `SELECT
         c.*,
         COALESCE(ec.enrolled_count, 0)::int AS seats_taken,
         ue.status AS user_status
       FROM courses c
       LEFT JOIN (
         SELECT course_id, COUNT(*)::int AS enrolled_count
         FROM enrollments
         WHERE status = 'enrolled'
         GROUP BY course_id
       ) ec ON ec.course_id = c.id
       LEFT JOIN enrollments ue ON ue.course_id = c.id AND ue.user_id = $1
       ORDER BY c.code ASC`,
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      title: r.title,
      dept: r.dept,
      level: r.level,
      instructorId: r.instructor_id,
      instructor: r.instructor_name,
      instructorName: r.instructor_name,
      avatar: r.instructor_initials,
      instructorInitials: r.instructor_initials,
      credits: r.credits,
      schedule: r.schedule,
      location: r.location,
      seatsTotal: r.seats_total,
      seatsTaken: r.seats_taken,
      prerequisites: Array.isArray(r.prerequisites) ? r.prerequisites : [],
      description: r.description,
      rating: Number(r.rating),
      reviews: r.reviews_count,
      tags: Array.isArray(r.tags) ? r.tags : [],
      enrolled: r.user_status === 'enrolled',
      waitlisted: r.user_status === 'waitlisted',
      enrollmentStatus: r.user_status || null,
    }));
  }

  async function enrollCourse(userId, courseId) {
    const { rows: courseRows } = await pool.query(
      `SELECT c.*, COALESCE(ec.cnt, 0)::int AS seats_taken
       FROM courses c
       LEFT JOIN (
         SELECT course_id, COUNT(*)::int AS cnt FROM enrollments WHERE status = 'enrolled' GROUP BY course_id
       ) ec ON ec.course_id = c.id
       WHERE c.id = $1 OR lower(c.code) = lower($1)
       LIMIT 1`,
      [courseId]
    );
    const course = courseRows[0];
    if (!course) return { notFound: true };

    const status = course.seats_taken >= course.seats_total ? 'waitlisted' : 'enrolled';
    const { rows } = await pool.query(
      `INSERT INTO enrollments (id, user_id, course_id, status)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, course_id) DO UPDATE SET status = EXCLUDED.status
       RETURNING *`,
      [makeId('enr'), userId, course.id, status]
    );
    return { enrollment: rows[0], status, courseId: course.id };
  }

  async function dropCourse(userId, courseId) {
    const { rows: courseRows } = await pool.query(
      'SELECT id FROM courses WHERE id = $1 OR lower(code) = lower($1) LIMIT 1',
      [courseId]
    );
    const targetId = courseRows[0]?.id || courseId;
    const { rowCount } = await pool.query(
      'DELETE FROM enrollments WHERE user_id = $1 AND course_id = $2',
      [userId, targetId]
    );
    return { dropped: rowCount > 0, courseId: targetId };
  }

  async function getEnrolledStudentIds(courseCodeOrId = 'cs211') {
    const { rows } = await pool.query(
      `SELECT DISTINCT e.user_id
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN users u ON u.id = e.user_id
       WHERE e.status = 'enrolled'
         AND u.role = 'student'
         AND (lower(c.id) = lower($1) OR lower(c.code) = lower($1))`,
      [courseCodeOrId]
    );
    return rows.map((r) => r.user_id);
  }

  // ---------------------------------------------------------------------------
  // Rubrics
  // ---------------------------------------------------------------------------
  async function listRubrics({ courseId = null } = {}) {
    if (courseId) {
      const { rows } = await pool.query(
        'SELECT * FROM rubrics WHERE UPPER(course_id) = UPPER($1) OR is_preset = true ORDER BY is_preset DESC, created_at ASC',
        [courseId]
      );
      return rows.map(mapRubricRow);
    }
    const { rows } = await pool.query(
      'SELECT * FROM rubrics ORDER BY is_preset DESC, created_at ASC'
    );
    return rows.map(mapRubricRow);
  }

  async function getRubricById(id) {
    const { rows } = await pool.query('SELECT * FROM rubrics WHERE id = $1', [id]);
    return mapRubricRow(rows[0]);
  }

  async function createRubric(data) {
    const id = data.id || makeId('rub');
    const { rows } = await pool.query(
      `INSERT INTO rubrics (id, course_id, name, note, version, is_preset, criteria, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        id,
        data.courseId || 'CS211',
        data.name,
        data.note || '',
        data.version || 'v1.0',
        Boolean(data.isPreset),
        JSON.stringify(data.criteria || []),
        data.createdBy || null,
      ]
    );
    return mapRubricRow(rows[0]);
  }

  async function updateRubric(id, patch) {
    const existing = await getRubricById(id);
    if (!existing) return null;
    const { rows } = await pool.query(
      `UPDATE rubrics
       SET name = $2, note = $3, version = $4, criteria = $5, course_id = $6, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        patch.name ?? existing.name,
        patch.note ?? existing.note,
        patch.version ?? existing.version,
        JSON.stringify(patch.criteria ?? existing.criteria),
        patch.courseId ?? existing.courseId,
      ]
    );
    return mapRubricRow(rows[0]);
  }

  async function deleteRubric(id) {
    const { rowCount } = await pool.query('DELETE FROM rubrics WHERE id = $1', [id]);
    return rowCount > 0;
  }

  // ---------------------------------------------------------------------------
  // Assignments & Questions
  // ---------------------------------------------------------------------------
  async function listAssignments({ includeDrafts = false, courseId = null } = {}) {
    const conditions = [];
    const params = [];
    if (!includeDrafts) {
      conditions.push(`a.phase IN ('open', 'closed', 'returned')`);
    }
    if (courseId) {
      params.push(courseId);
      conditions.push(`UPPER(a.course_id) = UPPER($${params.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows: aRows } = await pool.query(
      `SELECT a.*, r.name AS rubric_name
       FROM assignments a
       LEFT JOIN rubrics r ON r.id = a.rubric_id
       ${where}
       ORDER BY a.sort_order ASC, a.created_at ASC`,
      params
    );
    if (aRows.length === 0) return [];

    const ids = aRows.map((a) => a.id);
    const { rows: qRows } = await pool.query(
      `SELECT * FROM assignment_questions
       WHERE assignment_id = ANY($1::text[])
       ORDER BY sort_order ASC, created_at ASC`,
      [ids]
    );
    const qMap = new Map();
    for (const q of qRows) {
      if (!qMap.has(q.assignment_id)) qMap.set(q.assignment_id, []);
      qMap.get(q.assignment_id).push(mapQuestionRow(q));
    }

    return aRows.map((r) => mapAssignmentRow(r, qMap.get(r.id) || [], r.rubric_name));
  }

  async function getAssignmentById(id) {
    const { rows } = await pool.query(
      `SELECT a.*, r.name AS rubric_name
       FROM assignments a
       LEFT JOIN rubrics r ON r.id = a.rubric_id
       WHERE a.id = $1`,
      [id]
    );
    if (!rows[0]) return null;
    const { rows: qRows } = await pool.query(
      'SELECT * FROM assignment_questions WHERE assignment_id = $1 ORDER BY sort_order ASC, created_at ASC',
      [id]
    );
    return mapAssignmentRow(rows[0], qRows.map(mapQuestionRow), rows[0].rubric_name);
  }

  async function createAssignment(data) {
    const id = data.id || makeId('a');
    const { rows: countRows } = await pool.query('SELECT count(*)::int AS cnt FROM assignments');
    const nextCode = data.code || `A${countRows[0].cnt}`;
    const { rows } = await pool.query(
      `INSERT INTO assignments (
         id, code, course_id, title, topic, goal, statement, steps, constraints,
         starter_prompt, starter_code, deadline, phase, sort_order, rubric_id,
         rubric_version, rubric_criteria, socratic_config, material_meta, summary, max_rounds, created_by
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22
       ) RETURNING *`,
      [
        id,
        nextCode,
        data.courseId || 'CS211',
        data.title,
        data.topic || 'General',
        data.goal,
        data.statement ?? data.goal,
        JSON.stringify(Array.isArray(data.steps) ? data.steps : ['ระบุสมมติฐานเริ่มต้น', 'วิเคราะห์จุดเสี่ยงหรือ Edge Case', 'สรุปข้อแลกเปลี่ยน (Trade-off)']),
        JSON.stringify(Array.isArray(data.constraints) ? data.constraints : ['อธิบายเหตุผลประกอบทุกขั้นตอน']),
        data.starterPrompt || 'ลองอธิบายแนวคิดหรือสมมติฐานเริ่มต้นของคุณสำหรับโจทย์ข้อนี้',
        data.starterCode || '',
        data.deadline || new Date(Date.now() + 14 * 86400000).toISOString(),
        data.phase || 'open',
        data.sortOrder ?? 0,
        data.rubricId || 'reasoning-default',
        data.rubricVersion || 'v1.0',
        JSON.stringify(Array.isArray(data.rubricCriteria) ? data.rubricCriteria : []),
        JSON.stringify(data.socraticConfig || { challengeFirst: true, intensity: 'adaptive' }),
        data.materialMeta ? JSON.stringify(data.materialMeta) : null,
        data.summary || data.goal || '',
        Number(data.maxRounds) || 3,
        data.createdBy || null,
      ]
    );
    const created = rows[0];

    const createdQuestions = [];
    if (Array.isArray(data.questions)) {
      for (let i = 0; i < data.questions.length; i++) {
        const q = data.questions[i];
        if (q?.text?.trim()) {
          const added = await addQuestion(created.id, {
            text: q.text.trim(),
            type: q.type || 'socratic',
            level: q.level || 'core',
            sortOrder: i,
            createdBy: data.createdBy || null,
          });
          createdQuestions.push(added);
        }
      }
    }

    return getAssignmentById(created.id);
  }

  async function updateAssignment(id, patch) {
    const existing = await getAssignmentById(id);
    if (!existing) return null;

    await pool.query(
      `UPDATE assignments SET
         code = $2,
         course_id = $3,
         title = $4,
         topic = $5,
         goal = $6,
         statement = $7,
         steps = $8,
         constraints = $9,
         starter_prompt = $10,
         starter_code = $11,
         deadline = $12,
         phase = $13,
         sort_order = $14,
         rubric_id = $15,
         rubric_version = $16,
         rubric_criteria = $17,
         socratic_config = $18,
         material_meta = $19,
         summary = $20,
         max_rounds = $21,
         updated_at = now()
       WHERE id = $1`,
      [
        id,
        patch.code ?? existing.code,
        patch.courseId ?? existing.courseId,
        patch.title ?? existing.title,
        patch.topic ?? existing.topic,
        patch.goal ?? existing.goal,
        patch.statement ?? existing.statement,
        JSON.stringify(patch.steps ?? existing.steps),
        JSON.stringify(patch.constraints ?? existing.constraints),
        patch.starterPrompt ?? existing.starterPrompt,
        patch.starterCode ?? existing.starterCode,
        patch.deadline !== undefined ? patch.deadline : existing.deadline,
        patch.phase ?? existing.phase,
        patch.sortOrder ?? existing.sortOrder,
        patch.rubricId ?? existing.rubricId,
        patch.rubricVersion ?? existing.rubricVersion,
        JSON.stringify(patch.rubricCriteria ?? existing.rubricCriteria),
        JSON.stringify(patch.socraticConfig ?? existing.socraticConfig),
        patch.materialMeta !== undefined ? (patch.materialMeta ? JSON.stringify(patch.materialMeta) : null) : (existing.materialMeta ? JSON.stringify(existing.materialMeta) : null),
        patch.summary ?? existing.summary,
        patch.maxRounds ?? existing.maxRounds,
      ]
    );
    return getAssignmentById(id);
  }

  async function deleteAssignment(id) {
    const { rowCount } = await pool.query('DELETE FROM assignments WHERE id = $1', [id]);
    return rowCount > 0;
  }

  async function reorderAssignments(orderedIds) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < orderedIds.length; i++) {
        await client.query('UPDATE assignments SET sort_order = $2, updated_at = now() WHERE id = $1', [orderedIds[i], i]);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function addQuestion(assignmentId, data) {
    const { rows: maxRows } = await pool.query(
      'SELECT COALESCE(MAX(sort_order), -1)::int AS max_order FROM assignment_questions WHERE assignment_id = $1',
      [assignmentId]
    );
    const sortOrder = data.sortOrder ?? maxRows[0].max_order + 1;
    const { rows } = await pool.query(
      `INSERT INTO assignment_questions (id, assignment_id, text, type, level, sort_order, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        data.id || makeId('q'),
        assignmentId,
        data.text,
        data.type || 'socratic',
        data.level || 'core',
        sortOrder,
        data.createdBy || null,
      ]
    );
    return mapQuestionRow(rows[0]);
  }

  async function updateQuestion(assignmentId, qid, patch) {
    const { rows: existingRows } = await pool.query(
      'SELECT * FROM assignment_questions WHERE id = $1 AND assignment_id = $2',
      [qid, assignmentId]
    );
    const existing = existingRows[0];
    if (!existing) return null;
    const { rows } = await pool.query(
      `UPDATE assignment_questions
       SET text = $3, type = $4, level = $5, sort_order = $6
       WHERE id = $1 AND assignment_id = $2
       RETURNING *`,
      [
        qid,
        assignmentId,
        patch.text ?? existing.text,
        patch.type ?? existing.type,
        patch.level ?? existing.level,
        patch.sortOrder ?? existing.sort_order,
      ]
    );
    return mapQuestionRow(rows[0]);
  }

  async function deleteQuestion(assignmentId, qid) {
    const { rowCount } = await pool.query(
      'DELETE FROM assignment_questions WHERE id = $1 AND assignment_id = $2',
      [qid, assignmentId]
    );
    return rowCount > 0;
  }

  async function reorderQuestions(assignmentId, orderedIds) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < orderedIds.length; i++) {
        await client.query(
          'UPDATE assignment_questions SET sort_order = $3 WHERE id = $1 AND assignment_id = $2',
          [orderedIds[i], assignmentId, i]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function incrementQuestionStats(qid, { breakthrough = false } = {}) {
    if (!qid) return;
    await pool.query(
      `UPDATE assignment_questions
       SET asked_count = asked_count + 1,
           breakthrough_count = breakthrough_count + $2
       WHERE id = $1`,
      [qid, breakthrough ? 1 : 0]
    );
  }

  // ---------------------------------------------------------------------------
  // Canvas Sessions
  // ---------------------------------------------------------------------------
  async function getCanvasSession(userId, assignmentId) {
    const { rows } = await pool.query(
      'SELECT * FROM canvas_sessions WHERE user_id = $1 AND assignment_id = $2',
      [userId, assignmentId]
    );
    return mapSessionRow(rows[0]);
  }

  async function getOrCreateCanvasSession(userId, assignment) {
    const existing = await getCanvasSession(userId, assignment.id);
    if (existing) return existing;

    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const starterText = assignment.starterPrompt || `ลองอธิบายสมมติฐานเริ่มต้นของคุณสำหรับ "${assignment.title}"`;
    const initialMessages = [
      {
        id: `${assignment.id}_m1`,
        from: 'tutor',
        time: hhmm,
        text: starterText,
        nodeKind: 'start',
        nodeLabel: 'Initial Prompt',
      },
    ];

    const { rows } = await pool.query(
      `INSERT INTO canvas_sessions (id, user_id, assignment_id, messages, notes, depth, effort, friction_count, hints_used, rounds_completed)
       VALUES ($1,$2,$3,$4,'[]'::jsonb,20,30,0,0,0)
       ON CONFLICT (user_id, assignment_id) DO UPDATE SET updated_at = canvas_sessions.updated_at
       RETURNING *`,
      [makeId('cs'), userId, assignment.id, JSON.stringify(initialMessages)]
    );
    return mapSessionRow(rows[0]);
  }

  async function updateCanvasSession(userId, assignmentId, patch) {
    const existing = await getCanvasSession(userId, assignmentId);
    if (!existing) return null;
    const { rows } = await pool.query(
      `UPDATE canvas_sessions SET
         messages = $3,
         notes = $4,
         depth = $5,
         effort = $6,
         friction_count = $7,
         hints_used = $8,
         rounds_completed = $9,
         updated_at = now()
       WHERE user_id = $1 AND assignment_id = $2
       RETURNING *`,
      [
        userId,
        assignmentId,
        JSON.stringify(patch.messages ?? existing.messages),
        JSON.stringify(patch.notes ?? existing.notes),
        patch.depth ?? existing.depth,
        patch.effort ?? existing.effort,
        patch.frictionCount ?? existing.frictionCount,
        patch.hintsUsed ?? existing.hintsUsed,
        patch.roundsCompleted ?? existing.roundsCompleted,
      ]
    );
    return mapSessionRow(rows[0]);
  }

  async function listCanvasSessionsByUser(userId) {
    const { rows } = await pool.query(
      'SELECT * FROM canvas_sessions WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId]
    );
    return rows.map(mapSessionRow);
  }

  async function listCanvasSessionsByAssignment(assignmentId) {
    const { rows } = await pool.query(
      'SELECT * FROM canvas_sessions WHERE assignment_id = $1',
      [assignmentId]
    );
    return rows.map(mapSessionRow);
  }

  // ---------------------------------------------------------------------------
  // Submissions
  // ---------------------------------------------------------------------------
  async function getSubmission(userId, assignmentId) {
    const { rows } = await pool.query(
      `SELECT s.*, u.name AS student_name, u.student_id AS student_code, u.email AS student_email,
              a.title AS assignment_title, a.code AS assignment_code, a.course_id
       FROM submissions s
       JOIN users u ON u.id = s.user_id
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.user_id = $1 AND s.assignment_id = $2`,
      [userId, assignmentId]
    );
    return mapSubmissionRow(rows[0]);
  }

  async function getSubmissionByHash(potHash) {
    const { rows } = await pool.query(
      `SELECT s.*, u.name AS student_name, u.student_id AS student_code, u.email AS student_email,
              a.title AS assignment_title, a.code AS assignment_code, a.course_id
       FROM submissions s
       JOIN users u ON u.id = s.user_id
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.pot_hash = $1`,
      [potHash]
    );
    return mapSubmissionRow(rows[0]);
  }

  async function saveSubmission(record) {
    const { rows } = await pool.query(
      `INSERT INTO submissions (
         id, user_id, assignment_id, depth, effort, score, rubric_scores, feedback,
         turn_count, dialogue, graph_nodes, code_snippet, pot_hash, signature,
         status, triage_band, flag_reason, weak_topic, submitted_at, updated_at
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$19
       )
       ON CONFLICT (user_id, assignment_id) DO UPDATE SET
         depth = EXCLUDED.depth,
         effort = EXCLUDED.effort,
         score = EXCLUDED.score,
         rubric_scores = EXCLUDED.rubric_scores,
         feedback = EXCLUDED.feedback,
         turn_count = EXCLUDED.turn_count,
         dialogue = EXCLUDED.dialogue,
         graph_nodes = EXCLUDED.graph_nodes,
         code_snippet = EXCLUDED.code_snippet,
         pot_hash = EXCLUDED.pot_hash,
         signature = EXCLUDED.signature,
         status = EXCLUDED.status,
         triage_band = EXCLUDED.triage_band,
         flag_reason = EXCLUDED.flag_reason,
         weak_topic = EXCLUDED.weak_topic,
         submitted_at = EXCLUDED.submitted_at,
         updated_at = now()
       RETURNING *`,
      [
        record.id || makeId('sub'),
        record.userId,
        record.assignmentId,
        record.depth,
        record.effort,
        record.score,
        JSON.stringify(record.rubricScores || {}),
        record.feedback || '',
        record.turnCount || 0,
        JSON.stringify(record.dialogue || []),
        JSON.stringify(record.graphNodes || []),
        record.codeSnippet || '',
        record.potHash,
        record.signature,
        record.status || 'submitted',
        record.triageBand || 'growth',
        record.flagReason || null,
        record.weakTopic || null,
        record.submittedAt || new Date().toISOString(),
      ]
    );
    return getSubmission(rows[0].user_id, rows[0].assignment_id);
  }

  async function updateSubmission(userId, assignmentId, patch) {
    const existing = await getSubmission(userId, assignmentId);
    if (!existing) return null;
    await pool.query(
      `UPDATE submissions SET
         score = $3,
         feedback = $4,
         status = $5,
         triage_band = $6,
         flag_confirmed = $7,
         flag_deduction = $8,
         flag_deduct_reason = $9,
         instructor_comments = $10,
         updated_at = now()
       WHERE user_id = $1 AND assignment_id = $2`,
      [
        userId,
        assignmentId,
        patch.score ?? existing.score,
        patch.feedback ?? existing.feedback,
        patch.status ?? existing.status,
        patch.triageBand ?? existing.triageBand,
        patch.flagConfirmed ?? existing.flagConfirmed,
        patch.flagDeduction ?? existing.flagDeduction,
        patch.flagDeductReason !== undefined ? patch.flagDeductReason : existing.flagDeductReason,
        JSON.stringify(patch.instructorComments ?? existing.instructorComments),
      ]
    );
    return getSubmission(userId, assignmentId);
  }

  async function listSubmissionsByUser(userId, { courseId = null } = {}) {
    const params = [userId];
    let courseWhere = '';
    if (courseId) {
      params.push(courseId);
      courseWhere = `AND UPPER(a.course_id) = UPPER($${params.length})`;
    }
    const { rows } = await pool.query(
      `SELECT s.*, a.title AS assignment_title, a.code AS assignment_code, a.course_id
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.user_id = $1 ${courseWhere}
       ORDER BY s.submitted_at DESC`,
      params
    );
    return rows.map(mapSubmissionRow);
  }

  async function listSubmissions({ assignmentId = null, courseId = null } = {}) {
    const conditions = [];
    const params = [];
    if (assignmentId) {
      params.push(assignmentId);
      conditions.push(`s.assignment_id = $${params.length}`);
    }
    if (courseId) {
      params.push(courseId);
      conditions.push(`UPPER(a.course_id) = UPPER($${params.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT s.*, u.name AS student_name, u.student_id AS student_code, u.email AS student_email,
              a.title AS assignment_title, a.code AS assignment_code, a.course_id
       FROM submissions s
       JOIN users u ON u.id = s.user_id
       JOIN assignments a ON a.id = s.assignment_id
       ${where}
       ORDER BY s.submitted_at DESC`,
      params
    );
    return rows.map(mapSubmissionRow);
  }

  async function batchApproveSubmissions({ assignmentId, band }) {
    const { rowCount } = await pool.query(
      `UPDATE submissions
       SET status = 'approved', updated_at = now()
       WHERE assignment_id = $1 AND triage_band = $2 AND status IN ('submitted', 'returned_for_revision')`,
      [assignmentId, band]
    );
    return rowCount;
  }

  // ---------------------------------------------------------------------------
  // Telemetry
  // ---------------------------------------------------------------------------
  async function logTelemetry({ id, userId, assignmentId = null, eventType, payload = {} }) {
    const { rows } = await pool.query(
      `INSERT INTO telemetry_logs (id, user_id, assignment_id, event_type, payload)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [id || makeId('tel'), userId, assignmentId, eventType, JSON.stringify(payload)]
    );
    return rows[0];
  }

  async function getPasteSummary(userId, assignmentId) {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS count, MAX(created_at) AS latest_at
       FROM telemetry_logs
       WHERE user_id = $1 AND assignment_id = $2 AND event_type = 'paste'`,
      [userId, assignmentId]
    );
    const { rows: logs } = await pool.query(
      `SELECT * FROM telemetry_logs
       WHERE user_id = $1 AND assignment_id = $2 AND event_type = 'paste'
       ORDER BY created_at DESC LIMIT 10`,
      [userId, assignmentId]
    );
    return {
      pasteCount: rows[0]?.count || 0,
      latestPasteAt: toIso(rows[0]?.latest_at),
      pasteLogs: logs.map((l) => ({
        id: l.id,
        payload: l.payload,
        createdAt: toIso(l.created_at),
      })),
    };
  }

  async function listTelemetryByAssignment(assignmentId = null, courseId = null) {
    if (assignmentId) {
      const { rows } = await pool.query(
        'SELECT * FROM telemetry_logs WHERE assignment_id = $1 ORDER BY created_at DESC',
        [assignmentId]
      );
      return rows;
    }
    if (courseId) {
      const { rows } = await pool.query(
        `SELECT t.*
         FROM telemetry_logs t
         JOIN assignments a ON a.id = t.assignment_id
         WHERE UPPER(a.course_id) = UPPER($1)
         ORDER BY t.created_at DESC LIMIT 200`,
        [courseId]
      );
      return rows;
    }
    const { rows } = await pool.query('SELECT * FROM telemetry_logs ORDER BY created_at DESC LIMIT 200');
    return rows;
  }

  async function listIntegrityData(courseId = null) {
    const telParams = [];
    let telWhere = `WHERE t.event_type = 'paste'`;
    if (courseId) {
      telParams.push(courseId);
      telWhere += ` AND UPPER(a.course_id) = UPPER($1)`;
    }
    const { rows: pasteRows } = await pool.query(
      `SELECT t.*, u.name AS student_name, u.student_id AS student_code,
              a.code AS assignment_code, a.title AS assignment_title, a.course_id
       FROM telemetry_logs t
       JOIN users u ON u.id = t.user_id
       LEFT JOIN assignments a ON a.id = t.assignment_id
       ${telWhere}
       ORDER BY t.created_at DESC
       LIMIT 100`,
      telParams
    );

    const subParams = [];
    let subWhere = `WHERE (s.triage_band = 'flagged' OR s.flag_confirmed = true)`;
    if (courseId) {
      subParams.push(courseId);
      subWhere += ` AND UPPER(a.course_id) = UPPER($1)`;
    }
    const { rows: flaggedRows } = await pool.query(
      `SELECT s.*, u.name AS student_name, u.student_id AS student_code,
              a.code AS assignment_code, a.title AS assignment_title, a.course_id
       FROM submissions s
       JOIN users u ON u.id = s.user_id
       JOIN assignments a ON a.id = s.assignment_id
       ${subWhere}
       ORDER BY s.submitted_at DESC`,
      subParams
    );

    let avgIntegrity = 100;
    if (courseId) {
      const { rows: intRows } = await pool.query(
        `SELECT ROUND(AVG(u.integrity_score))::int AS avg_integrity
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         JOIN users u ON u.id = e.user_id
         WHERE e.status = 'enrolled' AND u.role = 'student'
           AND (UPPER(c.id) = UPPER($1) OR UPPER(c.code) = UPPER($1))`,
        [courseId]
      );
      avgIntegrity = intRows[0]?.avg_integrity ?? 100;
    } else {
      const { rows: intRows } = await pool.query(
        `SELECT ROUND(AVG(integrity_score))::int AS avg_integrity FROM users WHERE role = 'student'`
      );
      avgIntegrity = intRows[0]?.avg_integrity ?? 100;
    }

    const pasteEvents = pasteRows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      studentName: r.student_name,
      studentId: r.student_code || r.user_id,
      assignmentId: r.assignment_id,
      assignmentCode: r.assignment_code || r.assignment_id || '—',
      assignmentTitle: r.assignment_title || '',
      charCount: Number(r.payload?.charCount || 0),
      lines: Number(r.payload?.lines || 0),
      isCodeSnippet: Boolean(r.payload?.isCodeSnippet),
      snippet: String(r.payload?.snippet || ''),
      createdAt: toIso(r.created_at),
    }));

    const flaggedSubmissions = flaggedRows.map((r) => ({
      userId: r.user_id,
      studentId: r.student_code || r.user_id,
      name: r.student_name,
      assignmentId: r.assignment_id,
      assignmentCode: r.assignment_code,
      assignmentTitle: r.assignment_title,
      depth: r.depth,
      effort: r.effort,
      score: r.score,
      flagReason: r.flag_reason || 'Needs review',
      weakTopic: r.weak_topic || null,
      flagConfirmed: Boolean(r.flag_confirmed),
      flagDeduction: r.flag_deduction || 0,
      flagDeductReason: r.flag_deduct_reason || null,
      status: r.status,
      submittedAt: toIso(r.submitted_at),
    }));

    return {
      stats: {
        totalPastes: pasteEvents.length,
        flaggedCount: flaggedSubmissions.length,
        confirmedFlags: flaggedSubmissions.filter((f) => f.flagConfirmed).length,
        avgIntegrity,
      },
      pasteEvents,
      flaggedSubmissions,
    };
  }

  // ---------------------------------------------------------------------------
  // Remedial Quests
  // ---------------------------------------------------------------------------
  async function createRemedialQuest(data) {
    const { rows } = await pool.query(
      `INSERT INTO remedial_quests (id, student_id, assignment_id, instructor_id, kind, prompt, weak_topic, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'pending')
       RETURNING *`,
      [
        data.id || makeId('rem'),
        data.studentId,
        data.assignmentId || null,
        data.instructorId || null,
        data.kind || 'remedial',
        data.prompt,
        data.weakTopic || null,
      ]
    );
    const r = rows[0];
    return {
      id: r.id,
      studentId: r.student_id,
      assignmentId: r.assignment_id,
      instructorId: r.instructor_id,
      kind: r.kind,
      prompt: r.prompt,
      weakTopic: r.weak_topic,
      status: r.status,
      createdAt: toIso(r.created_at),
    };
  }

  async function listRemedialsForStudent(studentId, assignmentId = null) {
    const params = [studentId];
    let sql = 'SELECT * FROM remedial_quests WHERE student_id = $1';
    if (assignmentId) {
      params.push(assignmentId);
      sql += ' AND (assignment_id = $2 OR assignment_id IS NULL)';
    }
    sql += ' ORDER BY created_at DESC';
    const { rows } = await pool.query(sql, params);
    return rows.map((r) => ({
      id: r.id,
      studentId: r.student_id,
      assignmentId: r.assignment_id,
      instructorId: r.instructor_id,
      kind: r.kind,
      prompt: r.prompt,
      weakTopic: r.weak_topic,
      status: r.status,
      createdAt: toIso(r.created_at),
    }));
  }

  async function listRemedialsByAssignment(assignmentId = null) {
    const params = [];
    let sql = 'SELECT * FROM remedial_quests';
    if (assignmentId) {
      params.push(assignmentId);
      sql += ' WHERE assignment_id = $1';
    }
    sql += ' ORDER BY created_at DESC';
    const { rows } = await pool.query(sql, params);
    return rows.map((r) => ({
      id: r.id,
      studentId: r.student_id,
      assignmentId: r.assignment_id,
      instructorId: r.instructor_id,
      kind: r.kind,
      prompt: r.prompt,
      weakTopic: r.weak_topic,
      status: r.status,
      createdAt: toIso(r.created_at),
    }));
  }

  async function resolveRemedial(id, studentId) {
    const { rows } = await pool.query(
      `UPDATE remedial_quests
       SET status = 'resolved'
       WHERE id = $1 AND student_id = $2
       RETURNING *`,
      [id, studentId]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      studentId: r.student_id,
      assignmentId: r.assignment_id,
      kind: r.kind,
      prompt: r.prompt,
      weakTopic: r.weak_topic,
      status: r.status,
      createdAt: toIso(r.created_at),
    };
  }

  // ---------------------------------------------------------------------------
  // Resources & Progress
  // ---------------------------------------------------------------------------
  async function listResourcesWithProgress(userId, { courseId = null } = {}) {
    const { rows: rRows } = courseId
      ? await pool.query(
          'SELECT * FROM resources WHERE UPPER(course_id) = UPPER($1) ORDER BY week ASC, sort_order ASC',
          [courseId]
        )
      : await pool.query(
          'SELECT * FROM resources ORDER BY week ASC, sort_order ASC'
        );
    const { rows: pRows } = await pool.query(
      'SELECT resource_id FROM resource_progress WHERE user_id = $1',
      [userId]
    );
    const completedSet = new Set(pRows.map((p) => p.resource_id));

    const weeksMap = new Map();
    for (const r of rRows) {
      const wKey = `w${r.week}`;
      if (!weeksMap.has(wKey)) {
        weeksMap.set(wKey, {
          id: wKey,
          week: r.week,
          title: r.week_title,
          date: r.week_date,
          status: r.week_status,
          items: [],
        });
      }
      weeksMap.get(wKey).items.push({
        id: r.id,
        courseId: r.course_id,
        type: r.type,
        title: r.title,
        duration: r.duration,
        size: r.size,
        contentPreview: r.content_preview,
        completed: completedSet.has(r.id),
      });
    }
    return {
      weeks: Array.from(weeksMap.values()),
      completedIds: Array.from(completedSet),
    };
  }

  async function setResourceProgress(userId, resourceId, completed) {
    if (completed) {
      await pool.query(
        `INSERT INTO resource_progress (user_id, resource_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [userId, resourceId]
      );
    } else {
      await pool.query(
        'DELETE FROM resource_progress WHERE user_id = $1 AND resource_id = $2',
        [userId, resourceId]
      );
    }
    return { resourceId, completed: Boolean(completed) };
  }

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------
  async function createNotification({ userId, title, description = '', tone = 'brand', assignmentId = null }) {
    const { rows } = await pool.query(
      `INSERT INTO notifications (id, user_id, title, description, tone, assignment_id)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [makeId('notif'), userId, title, description, tone, assignmentId]
    );
    return rows[0];
  }

  async function createNotificationsForUsers(userIds, data) {
    const created = [];
    for (const uid of userIds) {
      created.push(await createNotification({ ...data, userId: uid }));
    }
    return created;
  }

  async function listNotifications(userId) {
    const { rows } = await pool.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30',
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      tone: r.tone,
      assignmentId: r.assignment_id,
      read: Boolean(r.read),
      createdAt: toIso(r.created_at),
    }));
  }

  async function markNotificationRead(userId, id) {
    const { rowCount } = await pool.query(
      'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return rowCount > 0;
  }

  async function markAllNotificationsRead(userId) {
    await pool.query('UPDATE notifications SET read = true WHERE user_id = $1', [userId]);
  }

  // ---------------------------------------------------------------------------
  // Cycle Logs
  // ---------------------------------------------------------------------------
  async function createCycleLog({ assignmentId, title, description = '', tone = 'blue', isFriction = false, createdBy = null }) {
    const { rows } = await pool.query(
      `INSERT INTO cycle_logs (id, assignment_id, title, description, tone, is_friction, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [makeId('cl'), assignmentId, title, description, tone, Boolean(isFriction), createdBy]
    );
    const r = rows[0];
    return {
      id: r.id,
      assignmentId: r.assignment_id,
      t: formatShortEngDate(r.created_at),
      title: r.title,
      desc: r.description,
      tone: r.tone,
      friction: Boolean(r.is_friction),
      createdAt: toIso(r.created_at),
    };
  }

  async function listCycleLogs(assignmentId = null) {
    const params = [];
    let sql = 'SELECT * FROM cycle_logs';
    if (assignmentId) {
      params.push(assignmentId);
      sql += ' WHERE assignment_id = $1';
    }
    sql += ' ORDER BY created_at ASC';
    const { rows } = await pool.query(sql, params);
    return rows.map((r) => ({
      id: r.id,
      assignmentId: r.assignment_id,
      t: formatShortEngDate(r.created_at),
      title: r.title,
      desc: r.description,
      tone: r.tone,
      friction: Boolean(r.is_friction),
      createdAt: toIso(r.created_at),
    }));
  }

  // ---------------------------------------------------------------------------
  // App Settings (Gemini Key / Model config)
  // ---------------------------------------------------------------------------
  async function getSetting(key) {
    const { rows } = await pool.query('SELECT value FROM app_settings WHERE key = $1', [key]);
    return rows[0]?.value ?? null;
  }

  async function setSetting(key, value) {
    if (value === null || value === undefined || value === '') {
      await pool.query('DELETE FROM app_settings WHERE key = $1', [key]);
      return null;
    }
    await pool.query(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [key, String(value)]
    );
    return String(value);
  }

  return {
    listCoursesForUser,
    enrollCourse,
    dropCourse,
    getEnrolledStudentIds,
    listRubrics,
    getRubricById,
    createRubric,
    updateRubric,
    deleteRubric,
    listAssignments,
    getAssignmentById,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    reorderAssignments,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    reorderQuestions,
    incrementQuestionStats,
    getCanvasSession,
    getOrCreateCanvasSession,
    updateCanvasSession,
    listCanvasSessionsByUser,
    listCanvasSessionsByAssignment,
    getSubmission,
    getSubmissionByHash,
    saveSubmission,
    updateSubmission,
    listSubmissionsByUser,
    listSubmissions,
    batchApproveSubmissions,
    logTelemetry,
    getPasteSummary,
    listTelemetryByAssignment,
    listIntegrityData,
    createRemedialQuest,
    listRemedialsForStudent,
    listRemedialsByAssignment,
    resolveRemedial,
    listResourcesWithProgress,
    setResourceProgress,
    createNotification,
    createNotificationsForUsers,
    listNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    createCycleLog,
    listCycleLogs,
    getSetting,
    setSetting,
  };
}
