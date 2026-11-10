import { WebSocket } from 'ws';

const BASE_URL = 'http://localhost:8088';
const WS_URL = 'ws://localhost:5000/ws';

async function runVerification() {
  console.log('🧪 Starting Full-Stack End-to-End & Playability Verification...\n');
  const results = [];

  // 1. Web Frontend & Nginx
  try {
    const res = await fetch(`${BASE_URL}/`);
    const html = await res.text();
    const isOk = res.ok && /<!doctype html>/i.test(html) && html.includes('/assets/');
    results.push({ name: 'Frontend SPA Entry (Nginx :8088)', passed: isOk, detail: `Status ${res.status}` });
  } catch (err) {
    results.push({ name: 'Frontend SPA Entry', passed: false, detail: err.message });
  }

  // 2. CSS Asset check
  try {
    const htmlRes = await fetch(`${BASE_URL}/`);
    const html = await htmlRes.text();
    const cssMatch = html.match(/href="(\/assets\/[^"]+\.css)"/);
    if (cssMatch) {
      const cssRes = await fetch(`${BASE_URL}${cssMatch[1]}`);
      results.push({ name: 'CSS Stylesheet Asset (:8088)', passed: cssRes.ok, detail: `Status ${cssRes.status}` });
    }
  } catch (err) {
    results.push({ name: 'CSS Stylesheet Asset', passed: false, detail: err.message });
  }

  // 3. API Health via Reverse Proxy
  try {
    const res = await fetch(`${BASE_URL}/api/health`);
    const data = await res.json();
    const isOk = res.ok && data.status === 'ok';
    results.push({ name: 'Backend Health Check via Reverse Proxy', passed: isOk, detail: `Uptime: ${data.uptime?.toFixed(1)}s` });
  } catch (err) {
    results.push({ name: 'Backend Health Check', passed: false, detail: err.message });
  }

  // 4. Student Authentication & Session
  let token = '';
  try {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@pot.edu', password: 'student123' }),
    });
    const data = await res.json();
    token = data.token;
    results.push({ name: 'Student 1-Click Login & JWT Issue', passed: Boolean(token), detail: `Role: ${data.user?.role}` });
  } catch (err) {
    results.push({ name: 'Student 1-Click Login', passed: false, detail: err.message });
  }

  // 5. Protected Route Guard /api/auth/me
  try {
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    results.push({ name: 'Protected Session Retrieval (/api/auth/me)', passed: res.ok, detail: `User: ${data.user?.name}` });
  } catch (err) {
    results.push({ name: 'Protected Session Retrieval', passed: false, detail: err.message });
  }

  // 6. Socratic Cognitive Engine Dialogue
  try {
    const res = await fetch(`${BASE_URL}/api/socratic/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        assignmentId: 'a2',
        userText: 'ฉันคิดว่าต้องใช้ Mutex ล็อก Critical Section',
        history: [],
      }),
    });
    const data = await res.json();
    const hasNode = Boolean(data.node && data.node.label);
    results.push({
      name: 'Socratic Cognitive Engine Dialogue',
      passed: hasNode,
      detail: `Node: "${data.node?.label}", Depth: ${data.newDepth}%`,
    });
  } catch (err) {
    results.push({ name: 'Socratic Cognitive Engine Dialogue', passed: false, detail: err.message });
  }

  // 7. Progressive Hint Engine
  try {
    const res = await fetch(`${BASE_URL}/api/socratic/hint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ assignmentId: 'a2', level: 1 }),
    });
    const data = await res.json();
    results.push({
      name: 'Progressive Hint Engine (Level 1 Tier)',
      passed: Boolean(data.hint),
      detail: `Penalty: -${data.depthPenalty} Depth pts`,
    });
  } catch (err) {
    results.push({ name: 'Progressive Hint Engine', passed: false, detail: err.message });
  }

  // 8. Public Cryptographic PoT Verification
  try {
    const subRes = await fetch(`${BASE_URL}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        assignmentId: 'a2',
        depth: 85,
        effort: 90,
        dialogue: [{ from: 'user', text: 'Test submission' }],
        graphNodes: [],
        codeSnippet: '// Concurrency safe',
      }),
    });
    const subData = await subRes.json();
    const hash = subData.submission?.potHash;

    const verifyRes = await fetch(`${BASE_URL}/api/verify/${hash}`);
    const verifyData = await verifyRes.json();
    results.push({
      name: 'Public PoT Verification (/verify/:potHash)',
      passed: verifyData.verified === true && verifyData.tampered === false,
      detail: `Signature: ${verifyData.certificate?.signature?.slice(0, 16)}...`,
    });
  } catch (err) {
    results.push({ name: 'Public PoT Verification', passed: false, detail: err.message });
  }

  // 9. WebSocket Live Classroom Radar
  await new Promise((resolve) => {
    try {
      const ws = new WebSocket(WS_URL);
      const timer = setTimeout(() => {
        results.push({ name: 'WebSocket Live Classroom Radar (/ws)', passed: false, detail: 'Connection timeout' });
        ws.terminate();
        resolve();
      }, 4000);

      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'REGISTER_CLIENT', role: 'student', name: 'Test Student', userId: 'u_test_99' }));
      });

      ws.on('message', (raw) => {
        const msg = JSON.parse(raw);
        if (msg.type === 'RADAR_UPDATE') {
          clearTimeout(timer);
          results.push({
            name: 'WebSocket Live Classroom Radar (/ws)',
            passed: true,
            detail: `Online: ${msg.onlineCount} students`,
          });
          ws.close();
          resolve();
        }
      });

      ws.on('error', (err) => {
        clearTimeout(timer);
        results.push({ name: 'WebSocket Live Classroom Radar (/ws)', passed: false, detail: err.message });
        resolve();
      });
    } catch (err) {
      results.push({ name: 'WebSocket Live Classroom Radar (/ws)', passed: false, detail: err.message });
      resolve();
    }
  });

  // Report Summary
  console.log('----------------------------------------------------');
  let allPass = true;
  for (const r of results) {
    const icon = r.passed ? '✅ PASS' : '❌ FAIL';
    if (!r.passed) allPass = false;
    console.log(`${icon} | ${r.name} -> ${r.detail}`);
  }
  console.log('----------------------------------------------------\n');

  if (allPass) {
    console.log('Final Verdict: ALL TESTS PASSED - PLATFORM FULLY PLAYABLE & PRODUCTION READY');
  } else {
    console.log('Final Verdict: SOME TESTS FAILED');
  }
}

runVerification();
