import { apiRequest, APIError } from './apiClient.js';
import { getToken } from '../features/auth/token.js';

function authedRequest(path, options = {}) {
  return apiRequest(path, {
    ...options,
    token: getToken(),
  });
}

function withQuery(path, paramsObj = {}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(paramsObj)) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

function getAssignments(opts = {}) {
  return authedRequest(
    withQuery('/assignments', {
      includeDrafts: opts?.includeDrafts ? 'true' : undefined,
      courseId: opts?.courseId,
    })
  );
}

function getAssignment(id) {
  return authedRequest(`/assignments/${encodeURIComponent(id)}`);
}

function createAssignment(body) {
  return authedRequest('/assignments', { method: 'POST', body });
}

function updateAssignment(id, body) {
  return authedRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

function deleteAssignment(id) {
  return authedRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

function reorderAssignments(orderedIds) {
  return authedRequest('/assignments/reorder', { method: 'PUT', body: { orderedIds } });
}

function addQuestion(assignmentId, body) {
  return authedRequest(`/assignments/${encodeURIComponent(assignmentId)}/questions`, {
    method: 'POST',
    body,
  });
}

function updateQuestion(assignmentId, qid, body) {
  return authedRequest(
    `/assignments/${encodeURIComponent(assignmentId)}/questions/${encodeURIComponent(qid)}`,
    { method: 'PATCH', body }
  );
}

function deleteQuestion(assignmentId, qid) {
  return authedRequest(
    `/assignments/${encodeURIComponent(assignmentId)}/questions/${encodeURIComponent(qid)}`,
    { method: 'DELETE' }
  );
}

function reorderQuestions(assignmentId, orderedIds) {
  return authedRequest(`/assignments/${encodeURIComponent(assignmentId)}/questions/reorder`, {
    method: 'PUT',
    body: { orderedIds },
  });
}

function getCanvasSession(assignmentId) {
  return authedRequest(`/canvas/${encodeURIComponent(assignmentId)}`);
}

function sendCanvasTurn(assignmentId, body) {
  return authedRequest(`/canvas/${encodeURIComponent(assignmentId)}/turn`, {
    method: 'POST',
    body,
  });
}

function requestCanvasHint(assignmentId) {
  return authedRequest(`/canvas/${encodeURIComponent(assignmentId)}/hint`, {
    method: 'POST',
  });
}

function saveCanvasNotes(assignmentId, notes) {
  return authedRequest(`/canvas/${encodeURIComponent(assignmentId)}/notes`, {
    method: 'PUT',
    body: { notes },
  });
}

function resolveRemedial(id) {
  return authedRequest(`/canvas/remedials/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
  });
}

function submitAssignment(body) {
  return authedRequest('/submissions', { method: 'POST', body });
}

function logPasteTelemetry(body) {
  return authedRequest('/telemetry/paste', { method: 'POST', body });
}

function getStudentProgress(opts = {}) {
  return authedRequest(withQuery('/student/progress', { courseId: opts?.courseId }));
}

function getStudentHistory(opts = {}) {
  return authedRequest(withQuery('/student/history', { courseId: opts?.courseId }));
}

function getCourses() {
  return authedRequest('/courses');
}

function enrollCourse(id) {
  return authedRequest(`/courses/${encodeURIComponent(id)}/enroll`, { method: 'POST' });
}

function dropCourse(id) {
  return authedRequest(`/courses/${encodeURIComponent(id)}/enroll`, { method: 'DELETE' });
}

function getResources(opts = {}) {
  return authedRequest(withQuery('/resources', { courseId: opts?.courseId }));
}

function setResourceProgress(id, completed) {
  return authedRequest(`/resources/${encodeURIComponent(id)}/progress`, {
    method: 'POST',
    body: { completed },
  });
}

function getNotifications() {
  return authedRequest('/notifications');
}

function markNotificationsRead(id) {
  const path = id ? `/notifications/${encodeURIComponent(id)}/read` : '/notifications/read-all';
  return authedRequest(path, { method: 'POST' });
}

function getRubrics(opts = {}) {
  return authedRequest(withQuery('/rubrics', { courseId: opts?.courseId }));
}

function createRubric(body) {
  return authedRequest('/rubrics', { method: 'POST', body });
}

function updateRubric(id, body) {
  return authedRequest(`/rubrics/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

function deleteRubric(id) {
  return authedRequest(`/rubrics/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

function getInstructorDashboard(opts = {}) {
  return authedRequest(
    withQuery('/cohort/dashboard', {
      courseId: opts?.courseId,
      assignmentId: opts?.assignmentId,
    })
  );
}

function getSubmissionDetail(userId, assignmentId) {
  return authedRequest(
    `/submissions/${encodeURIComponent(userId)}/${encodeURIComponent(assignmentId)}/detail`
  );
}

function overrideGrade(userId, assignmentId, body) {
  return authedRequest(
    `/submissions/${encodeURIComponent(userId)}/${encodeURIComponent(assignmentId)}/override-grade`,
    { method: 'POST', body }
  );
}

function batchApproveSubmissions(body) {
  return authedRequest('/submissions/batch-approve', { method: 'POST', body });
}

function sendInterventions(body) {
  return authedRequest('/interventions', { method: 'POST', body });
}

function getInstructorAnalytics(opts = {}) {
  return authedRequest(
    withQuery('/analytics', {
      courseId: opts?.courseId,
      scope: opts?.scope || 'all',
      segment: opts?.segment || 'all',
    })
  );
}

function getInstructorHistory(opts = {}) {
  return authedRequest(withQuery('/instructor/history', { courseId: opts?.courseId }));
}

function getInstructorIntegrity(opts = {}) {
  return authedRequest(withQuery('/instructor/integrity', { courseId: opts?.courseId }));
}

function getAiStatus() {
  return authedRequest('/ai/status');
}

function testAiConnection(body) {
  return authedRequest('/ai/test', { method: 'POST', body });
}

function saveAiConfig(body) {
  return authedRequest('/ai/config', { method: 'POST', body });
}

function generateAiQuestions(body) {
  return authedRequest('/ai/generate-questions', { method: 'POST', body });
}

async function exportGradebookCsv(opts = {}) {
  const apiBase = import.meta.env.VITE_API_URL || '/api';
  const token = getToken();
  const urlPath = withQuery(`${apiBase}/dashboard/export-gradebook`, {
    courseId: opts?.courseId,
  });
  const res = await fetch(urlPath, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    throw new APIError(payload?.error?.message || 'ส่งออกไฟล์เกรดไม่สำเร็จ', {
      status: res.status,
      code: payload?.error?.code || 'HTTP_ERROR',
    });
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts?.courseId ? `PoT_Gradebook_${opts.courseId}.csv` : 'PoT_Gradebook_CS211.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export {
  getAssignments,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  reorderAssignments,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
  getCanvasSession,
  sendCanvasTurn,
  requestCanvasHint,
  saveCanvasNotes,
  resolveRemedial,
  submitAssignment,
  logPasteTelemetry,
  getStudentProgress,
  getStudentHistory,
  getCourses,
  enrollCourse,
  dropCourse,
  getResources,
  setResourceProgress,
  getNotifications,
  markNotificationsRead,
  getRubrics,
  createRubric,
  updateRubric,
  deleteRubric,
  getInstructorDashboard,
  getSubmissionDetail,
  overrideGrade,
  batchApproveSubmissions,
  sendInterventions,
  getInstructorAnalytics,
  getInstructorHistory,
  getInstructorIntegrity,
  getAiStatus,
  testAiConnection,
  saveAiConfig,
  generateAiQuestions,
  exportGradebookCsv,
};
