import test from 'node:test';
import assert from 'node:assert';
import { socraticService } from '../services/socraticService.js';

test('Socratic Core: Evaluates a2 concurrency and prompts friction', async () => {
  const result = await socraticService.evaluate({
    assignmentId: 'a2',
    userText: 'ผมใช้ boolean flag เช็คสถานะคิวก่อนหยิบงานครับ',
    history: [],
  });

  assert.ok(result.text, 'Reply must exist');
  assert.ok(result.node, 'Cognitive Node must exist');
  assert.strictEqual(result.node.kind, 'friction', 'Naive flag check should trigger cognitive friction');
  assert.ok(result.text.includes('TOCTOU') || result.text.includes('Atomic'), 'Must highlight atomic/TOCTOU hazard');
});

test('Socratic Core: Evaluates a4 Distributed Consensus Quorum', async () => {
  const result = await socraticService.evaluate({
    assignmentId: 'a4',
    userText: 'ฝั่ง 3 โหนดได้ Quorum เพราะมากกว่า N/2 จึงเลือก Leader ได้และไม่เกิด Split-Brain',
    history: [],
  });

  assert.strictEqual(result.node.kind, 'resolution', 'Correct quorum explanation should trigger resolution');
  assert.ok(result.newDepth > 70, 'Depth score should increase on sound reasoning');
});

test('Progressive Hint Engine: Tiered hints deduct proper depth points', () => {
  const hint1 = socraticService.getHint('a2', 1);
  assert.strictEqual(hint1.level, 1);
  assert.strictEqual(hint1.depthPenalty, 3);

  const hint2 = socraticService.getHint('a2', 2);
  assert.strictEqual(hint2.level, 2);
  assert.strictEqual(hint2.depthPenalty, 6);

  const hint3 = socraticService.getHint('a2', 3);
  assert.strictEqual(hint3.level, 3);
  assert.strictEqual(hint3.depthPenalty, 10);
});
