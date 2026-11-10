# AGENTS.md

PoT ("Proof-of-Thought") เดโมแฮกกาธอน: UI ติวเตอร์แบบโสเครติสภาษาไทย + Express API
**Auth ใช้ PostgreSQL จริงแล้ว** — หน้าจออื่นยังเป็น mock data

## โครงสร้างรีโป

- `frontend/` — React 18 + Vite 6 SPA, JSX ล้วน (ไม่มี TypeScript), React Router
- `backend/` — Express 4 + `ws` + `pg`, พอร์ต `:5000`; auth เก็บใน PostgreSQL
- `docker-compose.yml` — PostgreSQL 16 + backend + nginx frontend (`:8088`)
- `docs/superpowers/` — design spec และ implementation plan ของงาน auth

## คำสั่ง

รันจาก `backend/`:

```bash
npm run dev                      # node --watch server.js, พอร์ต 5000
npm start                        # เหมือนกันแต่ไม่ watch
npm test                         # node --test tests/*.test.js
node --test tests/authService.test.js                                  # ไฟล์เดียว
node --test --test-name-pattern "duplicate email" tests/authService.test.js
npm run db:import-json-users     # ย้ายผู้ใช้เดิมจาก data/pot_db.json เข้า PostgreSQL
```

รันจาก `frontend/`:

```bash
npm run dev      # Vite dev server, พอร์ต 5173
npm run build    # build สำหรับ production ไปที่ dist/
npm run preview
```

- Node 20+ (Docker ใช้ `node:20-alpine`)
- ไม่มี lint, format, typecheck หรือเทสต์ของ frontend และไม่มี CI — อย่าคิดคำสั่งเหล่านี้ขึ้นมาเอง
- Docker compose ต้องมี `.env`: `cp .env.example .env` ก่อน `docker compose up --build`
- ถ้า port 5000 ถูกใช้ ให้ตั้ง `API_PORT=5001`; ถ้า 5432 ถูกใช้ ให้ตั้ง `POSTGRES_PORT`
- รันเฉพาะ DB สำหรับ backend local: `docker compose up db -d` แล้วรัน `backend` ด้วย `backend/.env`

## Auth จริง — หน้าอื่นยังเป็น mock

- `/api/auth/login`, `/register`, `/me`, `/logout` ใช้ PostgreSQL ผ่าน `backend/modules/auth/`
- frontend มี `AuthProvider`, protected routes และหน้า `/login`, `/register` จริง
- หน้า dashboard, assignments, analytics, rubric, question bank, workspace ยังอ่าน mock data จาก `data.js`, `analytics.js`, `rubrics.js`, `questions.js`, `remediation.js` หรือ localStorage
- `VITE_USE_MOCK` ใน `frontend/.env` ไม่มีโค้ดอ่านค่า
- อย่าเปลี่ยนหน้าที่ยังเป็น mock ให้ยิง API เว้นแต่โจทย์สั่ง; งานรอบนี้จงใจไม่ย้ายข้อมูลเหล่านั้น

## สถาปัตยกรรมที่ต้องรู้

- `backend/server.js` ยังมี route เดิม inline ทั้งหมด; เฉพาะ auth ที่แยกเป็น `modules/auth/` (routes, service, repository, validation) และ mount ที่ `/api/auth`
- `backend/db/postgres.js` เป็น pool + `initDb()`; schema อยู่ที่ `db/sql/001_users.sql`; seed demo users อยู่ที่ `db/seed.js`
- `backend/db/database.js` ยังเป็น JSON DB เดิมสำหรับ assignments/submissions/telemetry — **ห้ามใช้ method user ในไฟล์นี้กับ auth**
- `backend/middleware/auth.js` มี `requireAuth` (JWT + lookup จาก Postgres) และ `requireInstructor`; `middleware/error.js` มี `asyncHandler` + error handler กลาง
- `backend/services/socraticService.js` เรียก Gemini 2.0 Flash เมื่อมี `GEMINI_API_KEY` (หรือ header `x-gemini-key`) มิฉะนั้นใช้คำตอบ/hint hardcode สำหรับ `a0`–`a4`; guardrail ห้ามเฉลยโค้ดตรง ๆ
- `backend/services/cryptoService.js` ลงลายเซ็น HMAC-SHA256 (`POT_HMAC_SECRET`)
- `server.js` import `'dotenv/config'` เป็นตัวแรกแล้ว จึงอ่าน `POT_HMAC_SECRET` จาก `.env` ได้ (เดิมถูกอ่านก่อน dotenv)
- Assignment id ซ้ำใน 3 ที่: `frontend/src/data.js` (`assignmentBriefs`), seed ใน `backend/db/database.js`, และ `DOMAIN_KNOWLEDGE` ใน `socraticService.js`; เพิ่ม/เปลี่ยนต้องแก้ทั้งสามที่
- Route อยู่ใน `frontend/src/App.jsx`: `/login`, `/register` เป็น public; ที่เหลือต้องล็อกอิน; route อาจารย์ (`/dashboard`, `/assignments`, `/analytics`, `/rubric`, `/history`) ต้องเป็น instructor
- Auth UI อยู่ใน `frontend/src/features/auth/`; API wrapper อยู่ `src/lib/apiClient.js`; identity/logout ใช้ `components/UserMenu.jsx` ใน TopBar และ CohortTopBar
- Auth ใช้ JWT Bearer ใน localStorage key `pot.auth.token`; student ไป `/`, instructor ไป `/dashboard`
- Styling เป็น CSS ล้วน: token/base กลาง `frontend/src/index.css`, auth ใช้ `features/auth/Auth.css`; icon เป็น inline SVG ใน `components/Icons.jsx` / `PotIcons.jsx`; ฟอนต์ Anuphan + Caveat
- คลังคำถามของอาจารย์เก็บใน localStorage (`pot.questions.v1`, `pot.assignment-order.v1`, `pot.assignment-sort.v1`)

## ธรรมเนียมของข้อมูลเดโม

- ตัวเลข mock มี comment อ้างอิงถึงกัน; `analytics.js` ระบุ KPI ต้องตรงกับ Dashboard (150/142, depth 74, triage 24/91/27) และเรียง assignment ตามวันครบกำหนด (A3 ก่อน A2) ไม่ใช่รหัส
- ข้อความ UI เป็นไทยปนอังกฤษ; `index.html` ตั้ง `lang="th"` — รักษาภาษาและโทน
- บัญชี seed: `student@pot.edu` / `student123`, `instructor@pot.edu` / `instructor123`
- สมัครสาธารณะเป็น student เท่านั้น; instructor มาจาก seed/import

## จุดที่พลาดง่าย

- `backend/tests/database.test.js` import JSON DB singleton และเขียน `u_test_student_*` ลง `backend/data/pot_db.json` จริง; `npm test` จะแก้ข้อมูล dev — สำรองก่อน
- Docker compose บังคับ `.env` (`JWT_SECRET`, `POSTGRES_PASSWORD`); `SEED_DEMO_USERS=true` สำหรับ demo, production ตั้ง `false`
- `docker compose down -v` ลบผู้ใช้และข้อมูล Postgres ทั้งหมด
- รหัสผ่านจำกัด 72 **ไบต์** UTF-8 ไม่ใช่ 72 ตัวอักษร; ภาษาไทยประมาณ 24 ตัว
- `/ws` และ `/api/socratic/*`, `GET /api/assignments`, `/api/verify/*` ยังไม่ถูกป้องกันด้วย token — อยู่นอก scope auth รอบนี้
- ถ้าเปลี่ยน `JWT_SECRET` token เดิมทั้งหมดใช้ไม่ได้; ถ้าตั้ง `POT_HMAC_SECRET` ใหม่ ใบรับรองเก่าที่เซ็นด้วย secret เดิมจะ verify ไม่ผ่าน
- `frontend/src/data.js` ยัง export `student` แต่ TopBar ไม่ใช้แล้ว; อย่าอ้างว่าเป็นตัวตนจริง
- Root `README.md` เป็นเอกสารจริงแล้ว (UTF-8) — ไม่ใช่ stub เดิม
