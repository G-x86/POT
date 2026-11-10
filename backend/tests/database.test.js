import test from 'node:test';
import assert from 'node:assert';
import { db } from '../db/database.js';

test('Database Isolation: Multiple students submitting same assignment do NOT overwrite each other', () => {
  const assignmentId = 'a2';
  const student1Id = 'u_test_student_1';
  const student2Id = 'u_test_student_2';

  db.saveSubmission(student1Id, assignmentId, {
    score: 85,
    codeSnippet: '// student 1 code',
    potHash: '0x1111111111111111111111111111111111111111',
  });

  db.saveSubmission(student2Id, assignmentId, {
    score: 95,
    codeSnippet: '// student 2 code',
    potHash: '0x2222222222222222222222222222222222222222',
  });

  const sub1 = db.getSubmission(student1Id, assignmentId);
  const sub2 = db.getSubmission(student2Id, assignmentId);

  assert.strictEqual(sub1.score, 85, 'Student 1 submission must retain score 85');
  assert.strictEqual(sub1.codeSnippet, '// student 1 code');

  assert.strictEqual(sub2.score, 95, 'Student 2 submission must retain score 95');
  assert.strictEqual(sub2.codeSnippet, '// student 2 code');
});
