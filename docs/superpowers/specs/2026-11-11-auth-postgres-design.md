# Design: ระบบ Login / Register ด้วย PostgreSQL

วันที่: 2026-11-11
สถานะ: อนุมัติและ implement แล้ว (2026-11-11)
ขอบเขต: auth เท่านั้น — หน้าอื่นยังใช้ mock data / JSON DB ตามเดิม

## 1. บริบทและเหตุผล

ตอนนี้ frontend เป็นเดโมที่ใช้ mock data ทั้งหมด และทุก route เปิดได้โดยไม่ต้องล็อกอิน ส่วน backend มี `/api/auth/login`, `/api/auth/register`, `/api/auth/me` อยู่แล้ว แต่เก็บผู้ใช้ใน `backend/data/pot_db.json` ซึ่งไม่ใช่ฐานข้อมูลจริง

เป้าหมายรอบนี้คือทำให้การสมัครและเข้าสู่ระบบเป็นของจริง: ผู้ใช้ถูกเก็บใน PostgreSQL ที่รันผ่าน Docker, รหัสผ่านถูก hash, มี token/session ที่ตรวจสอบได้ และ frontend มีหน้า login/register กับ route guard จริง โดยไม่แตะข้อมูล mock ของหน้าอื่น

## 2. เป้าหมาย / ไม่ใช่เป้าหมาย / สิ่งที่ถือว่าล้มเหลว

### เป้าหมาย
- เพิ่ม PostgreSQL เป็น service ใน `docker-compose.yml` พร้อม volume สำหรับ persistence
- ย้ายผู้ใช้จาก JSON ไปตาราง `users` ใน PostgreSQL
- คง API auth เดิม แต่เปลี่ยนมาใช้ repository ใหม่ + validation ที่ชัดเจน
- หน้า `/login` และ `/register` ที่ใช้ข้อมูลจริง, จัดการ error/loading, และพาไปหน้าที่ถูกตาม role
- `AuthProvider` + API client + protected routes; refresh แล้วยังล็อกอินอยู่
- แสดงชื่อ/บทบาทจริงและปุ่ม logout ใน `TopBar` และ `CohortTopBar`
- มี script import ผู้ใช้เดิมจาก JSON ไป PostgreSQL (รักษารหัสผ่านเดิม)
- จัดโค้ดใหม่เป็น feature-based folders ที่ต่อยอดได้ โดยไม่รื้อหน้าอื่น
- อัปเดต README ให้รันได้จริงทั้ง Docker และ local dev
- คงเทสต์เดิมผ่าน และเพิ่ม unit test ของ auth logic

### ไม่ใช่เป้าหมาย
- ย้าย assignments, submissions, analytics, rubric, question bank หรือ dashboard ไป PostgreSQL
- ลืมรหัสผ่าน, ยืนยันอีเมล, OAuth, MFA, refresh token, rate limiting, admin จัดการผู้ใช้
- สมัครเป็นอาจารย์ด้วยตัวเอง ( instructor ใช้บัญชีที่ seed/ผู้ดูแลสร้าง )
- ระบบลงทะเบียนวิชาจริง — `CourseRegistration` ยังเป็นหน้าเดิมและไม่เกี่ยวกับ auth
- เปลี่ยนหน้า dashboard/analytics ให้ใช้ข้อมูลจริง

### สิ่งที่ถือว่าล้มเหลว
- ผู้ใช้ยังถูกเก็บใน JSON แต่ UI ทำเหมือนเป็นระบบจริง
- เก็บรหัสผ่าน plaintext หรือส่ง `passwordHash` ออก API
- route guard อยู่แค่ฝั่ง client โดย backend ยังเชื่อ token ใดก็ได้
- หน้า login ดูเป็น template SaaS ทั่วไป ไม่เข้ากับภาษาและบุคลิกของ PoT
- หน้าอื่นที่ใช้ mock data เดิมพังเพราะการเพิ่ม auth

## 3. ข้อจำกัด

- Backend เป็น Express 4 + ESM, ไม่มี TypeScript และไม่มี ORM
- Frontend เป็น React 18 + Vite 6, JSX ล้วน, ไม่มี test runner หรือ lint
- `backend/db/database.js` เป็น singleton JSON DB ที่ผูกกับ submissions/assignments อยู่แล้ว — รอบนี้ไม่แก้
- Docker compose ปัจจุบันมี `backend` และ `pot-frontend`; backend mount `./backend/data`
- UI เป็นภาษาไทย ฟอนต์ Anuphan + Caveat และใช้โทนกระดาษครีม/ส้มเดิม
- ต้องรักษาเทสต์เดิม 6 ตัวและ build ของ frontend ให้ผ่าน

## 4. แนวทางที่พิจารณา

### A. PostgreSQL + `pg` (เลือกแล้ว)
เพิ่ม `postgres:16-alpine` ใน compose, เขียน schema SQL, ใช้ `pg.Pool` กับ repository เล็ก ๆ และสลับเฉพาะ auth มาใช้ Postgres

- ข้อดี: dependency เพิ่มชิ้นเดียว, โค้ดตรงไปตรงมา, diff เล็ก, เหมาะกับ backend JS ที่ไม่มี ORM
- ข้อแลก: ต้องเขียน SQL/seed เอง; ระหว่างนี้ผู้ใช้อยู่ใน Postgres แต่ข้อมูลอื่นยังอยู่ใน JSON

### B. PostgreSQL + Prisma
ใช้ Prisma schema/migrate/client แทน SQL ตรง ๆ

- ข้อดี: migration และการย้ายโมเดลอื่นในอนาคตง่ายกว่า
- ข้อแลก: เพิ่ม codegen, ขั้นตอน generate ใน Docker/build, dependency และ complexity เกิน scope ที่มีแค่ `users`

**เลือก A** เพราะรอบนี้มีตารางเดียวและทีมยังไม่ได้ใช้ ORM; Prisma�ะคุ้มก็ต่อเมื่อย้ายข้อมูลส่วนอื่นทั้งหมด ซึ่งอยู่นอก scope

## 5. การตัดสินใจหลัก

| เรื่อง | decision |
|---|---|
| Database | PostgreSQL 16 ใน Docker, ใช้ `pg` |
| ตาราง | `users` ตารางเดียว; ยังไม่มี sessions table |
| User id | `text` เพื่อรักษา id เดิม (`u_student_1`, `u_...)` และ JWT เดิมให้ใช้ต่อได้ |
| Email | normalize เป็น lowercase ทุกครั้ง; unique + `CHECK (email = lower(email))` |
| Password | bcryptjs 10 rounds; ยาว 8–72 ไบต์ (ตรวจด้วย `Buffer.byteLength`) |
| Session | JWT 7 วัน, Bearer token เก็บใน `localStorage` key `pot.auth.token` |
| Logout | client ล้าง token + เรียก `/api/auth/logout` (endpoint ยังเป็น no-op) |
| Register role | สมัครสาธารณะเป็น `student` เท่านั้น; ถ้าส่ง role มาให้ ignore และสร้างเป็น student |
| Student ID | บังคับกรอกตอนสมัคร; ไม่ unique ในรอบนี้ |
| Instructor | ใช้บัญชี seed; หน้าอาจารย์ guard ด้วย role |
| Redirect หลัง login | instructor → `/dashboard`, student → `/` |
| Protected routes | ทุก route ยกเว้น `/login`, `/register` ต้องล็อกอิน; route อาจารย์ต้องเป็น instructor |
| Token storage | localStorage (trade-off: XSS; ยังไม่มี user-generated HTML) — httpOnly cookie เป็นงานอนาคต |
| Demo accounts | seed 2 บัญชีเดิม; ไม่แสดงรหัสผ่านบนหน้าเว็บ |

## 6. Backend design

### 6.1 ไฟล์ใหม่ / ไฟล์ที่แก้

```
backend/
  modules/
    auth/
      auth.routes.js         # Express router: /login /register /me /logout
      auth.service.js        # validation, hash/compare, initials, signToken, sanitize
      auth.repository.js     # Postgres user queries (createUserRepository(pool))
      auth.validation.js     # pure validators (test ได้โดยไม่ต้องมี DB)
  db/
    postgres.js              # pool, initDb(), closePool()
    sql/001_users.sql        # schema
    seed.js                  # seed demo users
    database.js              # legacy JSON DB — ไม่แก้ในรอบนี้
  middleware/
    auth.js                  # requireAuth, requireInstructor
    error.js                 # async error handler / central error shape
  config/
    env.js                   # อ่าน/ตรวจ env
  scripts/
    import-json-users.js     # one-time import จาก data/pot_db.json
  tests/
    authService.test.js      # unit test ไม่ต้องใช้ DB
  server.js                  # mount /api/auth; routes เดิมยังอยู่
  package.json               # เพิ่ม pg + scripts
  .env.example
```

### 6.2 Schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  name text NOT NULL,
  initials text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'instructor')),
  student_id text,
  major text,
  department text,
  title text,
  avatar text,
  integrity_score integer NOT NULL DEFAULT 100,
  enrolled_courses jsonb NOT NULL DEFAULT '[]'::jsonb,
  teaching_courses jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

- `id` ของผู้ใช้ใหม่: `u_${crypto.randomUUID()}`; seed/import ใช้ id เดิม
- `jsonb` arrays ถูก map กลับเป็น `enrolledCourses` / `teachingCourses`
- `created_at` ถูก map เป็น ISO string เพื่อให้ response เหมือนเดิม

### 6.3 Startup / env

- `server.js` เริ่มด้วย `import 'dotenv/config';` เป็น import แรก แล้วเอา `dotenv.config()` ออก — ทำให้ `DATABASE_URL`/`JWT_SECRET` ถูกอ่านทันก่อนสร้าง pool และแก้ปัญหา `POT_HMAC_SECRET` ที่ถูกอ่านก่อน dotenv ด้วย
- หมายเหตุ: ปัจจุบันยังไม่มี `backend/.env` ที่ตั้ง `POT_HMAC_SECRET` ดังนั้น signature เดิมยัง verify ได้ด้วย default; ถ้าอนาคตตั้ง secret ใหม่ ใบรับรองเก่าที่เซ็นด้วย secret เดิมจะใช้ไม่ได้
- `postgres.js` สร้าง pool แบบ lazy จาก `DATABASE_URL`; ถ้าไม่มีให้ throw พร้อมข้อความชัดเจน
- ก่อน `server.listen()` ทำ `await initDb()`: รัน schema และ seed demo users เมื่อตารางว่างและ `SEED_DEMO_USERS=true`
- ถ้าเชื่อม DB ไม่ได้: log error แล้ว `process.exit(1)` (compose มี healthcheck ของ db อยู่แล้ว)
- ปิด pool ตอน `SIGTERM`/`SIGINT`

env ที่ใช้:

```bash
DATABASE_URL=postgresql://pot:pot_dev_password@localhost:5432/pot
JWT_SECRET=replace-with-a-long-random-string
PORT=5000
```

- `JWT_SECRET` มี fallback สำหรับ `npm run dev` เท่านั้น (log warning); compose/production ต้องตั้งค่าจริง
- ไม่ log body ของ request หรือ password

### 6.4 API

คง path เดิม:

- `POST /api/auth/register`
  - body: `{ name, email, password, studentId }`
  - force role `student`; สร้าง initials จากชื่อ; `integrityScore = 100`; course arrays ว่าง
  - success 201: `{ success, token, user }`
  - duplicate email → 409 `EMAIL_EXISTS`
  - validation → 422 `VALIDATION_ERROR` พร้อม `fields` (optional)
- `POST /api/auth/login`
  - body: `{ email, password }`
  - success 200: `{ success, token, user }`
  - ผิด → 401 `AUTH_FAILED` ข้อความกลาง ๆ ไม่บอกว่าอีเมลมีหรือไม่มี
  - ใช้ dummy bcrypt compare เมื่อไม่พบ user เพื่อลด timing leak
- `GET /api/auth/me` — `requireAuth`; คืน `{ user }`
- `POST /api/auth/logout` — คงเดิม, no-op 200

Validation:
- name: trim, 2–80 ตัวอักษร
- email: trim/lowercase, รูปแบบอีเมล, ≤254 ตัวอักษร
- password: 8–72 ไบต์แบบ UTF-8 (ตัวอักษรไทย 1 ตัว = 3 ไบต์) — ใช้ `Buffer.byteLength(password, 'utf8')`, ไม่ใช่ `.length`
- studentId: trim, 3–20 ตัวอักษร, บังคับ
- error messages เป็นภาษาไทย

JWT payload คงรูปแบบเดิม `{ userId, role }`, อายุ 7 วัน

### 6.5 Middleware

- `requireAuth` เปลี่ยนเป็น async: verify token → `userRepository.findById(decoded.userId)` → attach `req.user`
- token ผิด/หมดอายุ → 401 `EXPIRED_TOKEN`; ไม่พบ user → 401 `INVALID_TOKEN`
- เพิ่ม `asyncHandler` หรับ auth routes/middleware และ central error handler เพื่อไม่ให้ async error ทำ process ค้าง
- `requireInstructor` คงเดิม (ตรวจ `req.user.role`)

### 6.6 Repository

- `createUserRepository(pool)` เพื่อให้ inject pool ใน test ได้
- queries ใช้ parameterized SQL เท่านั้น
- `findByEmail` รับ email ที่ normalize แล้ว
- `create` จับ Postgres error code `23505` → แปลงเป็น `EMAIL_EXISTS`
- `importUser` ใช้ `ON CONFLICT (email) DO NOTHING` เพื่อ import ซ้ำได้อย่างปลอดภัย

### 6.7 Import ผู้ใช้เดิม

- `npm run db:import-json-users` อ่าน `backend/data/pot_db.json`
- normalize email, คง `id`, `password_hash`, role และ field อื่น
- ปัจจุบันมี 3 บัญชี: `u_student_1`, `u_instructor_1`, `u_1793998699908` (Piya) — ทั้งสามจะย้ายมาได้
- รหัสผ่านเดิมเป็น bcrypt อยู่แล้ว จึงไม่ต้อง hash ใหม่
- JWT เดิมยังใช้ได้ถ้า `JWT_SECRET` ไม่เปลี่ยน เพราะ id ถูกคงไว้

### 6.8 Backend auth boundary

- ใน scope: `/api/auth/*` และ route ที่มี `requireAuth` อยู่แล้ว (submissions, telemetry, cohort, annotate, override-grade, gradebook export)
- คง public ตามเดิม: `GET /api/assignments`, `/api/socratic/*`, `/api/verify/*` — endpoint verify ต้อง public สำหรับให้คนนอกตรวจใบรับรอง
- `/ws` ยังไม่ตรวจ token ในรอบนี้; frontend ไม่มี client ที่เชื่อม `/ws` จึงไม่กระทบ flow login — บันทึกเป็น follow-up
- ไม่ทำ blanket `requireAuth` กับทุก route เพราะจะทำให้ public certificate verifier พังและเกิน scope ของงาน auth

## 7. Frontend design

### 7.1 ไฟล์ใหม่ / ไฟล์ที่แก้

```
frontend/src/
  features/auth/
    AuthProvider.jsx            # user, status, login, register, logout
    ProtectedRoute.jsx          # auth guard + role guard + <Outlet/>
    LoginPage.jsx
    RegisterPage.jsx
    AuthShell.jsx               # brand, reasoning-path illustration, sheet
    Auth.css                    # shared auth layout/form styles
    authApi.js                  # login/register/me/logout calls
    token.js                    # get/set/clear localStorage
  lib/
    apiClient.js                # fetch wrapper + APIError + token header
  components/
    UserMenu.jsx                # avatar/name/role + logout (used by both top bars)
```

ไฟล์ที่แก้:
- `frontend/src/main.jsx` — ครอบ `<AuthProvider>`
- `frontend/src/App.jsx` — restructure routes ด้วย guard
- `frontend/src/components/TopBar.jsx` — ใช้ `useAuth()` แทน `student` จาก `data.js`
- `frontend/src/components/CohortTopBar.jsx` — ใช้ `useAuth()` แทนชื่ออาจารย์ hardcode
- `frontend/vite.config.js` — เพิ่ม proxy `/api` → `http://localhost:5000`

### 7.2 Auth state

- `status`: `'loading' | 'authenticated' | 'anonymous' | 'error'`
- ตอน boot: ถ้ามี token → `GET /api/auth/me`
  - 200 → `authenticated`
  - 401/403 → clear token + `anonymous` (token หมดอายุ/ไม่ถูกต้อง)
  - network error หรือ 5xx → คง token ไว้ + `error` พร้อมปุ่ม retry (ไม่ logout เพราะ backend ล่มชั่วคราว)
- ระหว่าง loading แสดงหน้า boot สั้น ๆ (brand mark) เพื่อไม่ให้ flash หน้า login
- หน้า error แสดง “เชื่อมต่อเซิร์ฟเวอร์ไม่ได้” + ปุ่มลองใหม่ + ปุ่มออกจากระบบ
- `login()` / `register()` เก็บ token + user แล้วคืน user ให้หน้าจอ redirect ตาม role
- `logout()` clear token ทันที, เรียก API แบบ fire-and-forget, แล้วกลับ `/login`
- เก็บ user ไว้ใน memory เท่านั้น; refresh แล้วค่อยดึง `/me` ใหม่
- API client แนบ `Authorization: Bearer <token>` ให้ทุก request และแปลง `{ error }` เป็น `APIError` ที่มี `code`, `message`, `fields`

### 7.3 Routes

```
/login, /register          public (ถ้าล็อกอินแล้ว redirect ตาม role)
/                          protected
/registration, /courses    protected
/resources                 protected
/dashboard                 protected + instructor
/assignments               protected + instructor
/assignments/new           protected + instructor
/rubric                    protected + instructor
/history                   protected + instructor
/analytics                 protected + instructor
*                          redirect ตามสถานะ (ล็อกอิน → `/`, ไม่ล็อกอิน → `/login`)
```

- นักศึกษาที่เข้า route อาจารย์ → redirect `/`
- อาจารย์เข้า route นักศึกษาได้ (เพื่อ preview) — ไม่บล็อก
- หลัง login: instructor → `/dashboard`, student → `/`
- ไม่ทำ `?next=` ในรอบนี้เพื่อลดความซับซ้อน

### 7.4 Identity ใน top bars

- `TopBar` ใช้ชื่อ, initials, avatar และ role จาก `useAuth()`; ถ้าไม่มี avatar ให้แสดงวงกลม initials
- `CohortTopBar` ใช้ข้อมูลเดียวกันแทน `Dr. Nattapong K.`
- เพิ่ม `UserMenu` dropdown ที่มี "ออกจากระบบ"; ใช้ร่วมกันทั้งสอง bar แต่รองรับ class/variant ตามสไตล์เดิม
- ไม่แตะรายชื่อนักศึกษา/กราฟ/ตัวเลข mock ในหน้า dashboard

### 7.5 Folder convention

- โค้ดใหม่ของแต่ละ feature อยู่ใน `modules/<feature>/` (backend) หรือ `features/<feature>/` (frontend) โดยมี route/page, service, repository, validation, styles อยู่ในโฟลเดอร์เดียวกัน
- ของกลางที่ใช้ร่วมกัน: backend `db/`, `middleware/`, `config/`; frontend `lib/`, `components/`
- หน้าที่ยังเป็น mock อยู่ใน `pages/` และ routes เดิมใน `server.js` — ไม่ย้ายในรอบนี้เพื่อลดความเสี่ยง; ค่อย migrate ทีละ feature
- กติกานี้จะเขียนใน README เพื่อให้คนใหม่และ agent รู้ว่าของใหม่ควรวางตรงไหน

## 8. ดีไซน์หน้า auth (frontend-design pass)

### 8.1 แนวคิด

**"จุดแรกของความคิด"** — หน้า auth คือปกของสมุดบันทึกเล่มเดียวกับตัวแอป ไม่ใช่หน้า login แบบ SaaS

- พื้นกระดาษครีมเดิม มีเส้นทางความคิดสีส้มเส้นเดียวลากจากจุดคำถาม → จุด friction → จุด insight ไปจนจบที่ขอบกระดาษฟอร์ม
- ฟอร์มอยู่ในแผ่นกระดาษสีขาวที่วางบนโต๊ะเดียวกับ workspace; มีเส้นขอบซ้ายแบบสมุดบันทึกและตราประทับ PoT เล็ก ๆ เอียงนิด ๆ ที่มุมล่าง
- ใช้ภาษา visual ของ cognitive graph ที่มีอยู่แล้ว ไม่ประดิษฐ์ motif ใหม่ที่ไม่เกี่ยวกับผลิตภัณฑ์

### 8.2 Design tokens

| token | ค่า | ใช้กับ |
|---|---|---|
| `--auth-paper` | `#F2EFE9` | พื้นหลังทั้งหน้า (沿用 `--bg`) |
| `--auth-sheet` | `#FFFDFA` | การ์ดฟอร์ม |
| `--auth-ink` | `#1B1E25` | headline / ข้อความหลัก |
| `--auth-muted` | `#5C6473` | คำอธิบาย, label รอง |
| `--auth-line` | `#E8E3DA` | เส้นขอบ, divider |
| `--auth-orange` | `#F0531C` | เส้นทาง, node, focus ring |
| `--auth-orange-deep` | `#C93C0D` | ปุ่มหลัก, link (contrast ดีกว่า) |
| `--auth-orange-soft` | `#FDE8DC` | tint ของ path/node |
| `--auth-danger` | `#B3261E` | ข้อความ error |
| `--auth-danger-soft` | `#FDECEA` | พื้นหลัง error |
| `--auth-success` | `#0E7A52` | สถานะสำเร็จ |

- ส้มสด `#F0531C` ใช้กับ decoration/node/focus เท่านั้น; ข้อความเล็กและปุ่มใช้ `#C93C0D` เพื่อผ่าน WCAG AA
- ไม่ใช้ gradient blob, glassmorphism หรือพื้นหลังส้มทั้งหน้า

### 8.3 Typography

- Anuphan ทุกส่วน (มีอยู่แล้วใน `index.html`): weight 300–700
- Caveat 700 เฉพาะโน้ตเขียนมือ 1 จุด และตราประทับ
- H1: 40px/1.15 (desktop), 30px/1.2 (mobile), weight 600
- Body: 15px/1.65; label 13px/500; input 16px (กัน iOS zoom); button 15px/600
- ไม่ใช้ ALL CAPS, ไม่เน้นคำเดียวใน headline ด้วยสี/italic, ไม่มี eyebrow label

### 8.4 Layout

Desktop (≥980px):

```
┌────────────────────────────────────────────────────────────────────┐
│  PoT                                                               │
│                                                                    │
│   ทุกคำตอบที่ดี                    ┌───────────────────────────┐    │
│   เริ่มจากคำถามที่ยังไม่จบ         │  เข้าสู่ระบบ               │    │
│                                    │                           │    │
│   ○──────○──────● ─ ─ ─ ─ ─ ─ ─ ─▶│  อีเมล                    │    │
│   คำถาม  friction  insight         │  [you@pot.edu          ]  │    │
│                                    │  รหัสผ่าน                 │    │
│   “กลับมาต่อความคิดเดิม”           │  [••••••••            👁]  │    │
│   (Caveat)                         │                           │    │
│                                    │  [ เข้าสู่ระบบ ]           │    │
│                                    │  ยังไม่มีบัญชี? สมัครสมาชิก │    │
│                                    │                     ◯ PoT  │    │
│                                    └───────────────────────────┘    │
└────────────────────────────────────────────────────────────────────┘
```

- grid 2 คอลัมน์: ซ้าย 5 ส่วน, ขวา 6 ส่วน, max-width 1180px, gap 72px
- ฟอร์มกว้างสุด 460px, padding 40px, radius 20px (ใช้ `--r-xl`), shadow `--sh-2`
- เส้นทางสีส้มเส้นสุดท้ายไหลจากคอลัมน์ซ้ายไปชนขอบซ้ายของ sheet
- ข้อความชิดซ้ายทั้งหมด; ไม่จัดกลางทั้งหน้า

Mobile (<900px):

```
┌──────────────────────┐
│ PoT                  │
│ ○──○──●              │
│ ทุกคำตอบที่ดี         │
│ เริ่มจากคำถามที่ยังไม่จบ│
│ ┌──────────────────┐ │
│ │ เข้าสู่ระบบ       │ │
│ │ ...form...        │ │
│ └──────────────────┘ │
└──────────────────────┘
```

- คอลัมน์เดียว; path ย่อเป็นแบนเนอร์สั้น ๆ; sheet ไม่มี shadow หนักและกินความกว้างเกือบเต็ม
- ระยะขอบ 20px; ปุ่มสูงอย่างน้อย 48px

### 8.5 Motion

- ตอน mount: node ทั้ง 3 ทยอย pop (stagger 120ms) → เส้น path draw 700ms → sheet fade/rise 12px 300ms
- เป็น orchestrated moment เดียว ไม่มี loop หรือ effect กระจายทั่วหน้า
- hover/focus transition 150ms
- `prefers-reduced-motion: reduce` ปิด transform/animation ทั้งหมด; เหลือแค่สถานะ loading spinner

### 8.6 Copy

Login:
- Caveat note: “กลับมาต่อความคิดเดิม”
- H1: “ทุกคำตอบที่ดี เริ่มจากคำถามที่ยังไม่จบ”
- Sub: “เข้าสู่ระบบเพื่อกลับไปยังจุดที่คุณกำลังคิดค้างไว้”
- Form title: “เข้าสู่ระบบ”
- Labels: “อีเมล”, “รหัสผ่าน”
- Button: “เข้าสู่ระบบ”
- Switch: “ยังไม่มีบัญชี? สมัครสมาชิก”

Register:
- Caveat note: “จุดเริ่มต้นของคุณ”
- H1: “เริ่มจากคำถามแรก และตามมันไปจนสุด”
- Sub: “สร้างบัญชีนักศึกษาเพื่อเริ่มเรียนรู้ผ่านการตั้งคำถาม”
- Form title: “สร้างบัญชี”
- Fields: ชื่อที่แสดง, อีเมล, รหัสนักศึกษา, รหัสผ่าน, ยืนยันรหัสผ่าน
- Button: “สร้างบัญชี”
- Switch: “มีบัญชีอยู่แล้ว? เข้าสู่ระบบ”
- Note ใต้ฟอร์ม: “สมัครได้เฉพาะบัญชีนักศึกษา สำหรับอาจารย์ใช้บัญชีที่ผู้ดูแลระบบออกให้”

Errors / states:
- “อีเมลหรือรหัสผ่านไม่ถูกต้อง”
- “อีเมลนี้มีบัญชีอยู่แล้ว”
- “กรอกอีเมลให้ถูกต้อง”
- “รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร”
- “รหัสผ่านทั้งสองช่องไม่ตรงกัน”
- “กรุณากรอกชื่อ” / “กรุณากรอกรหัสนักศึกษา”
- “เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง”
- Loading: “กำลังเข้าสู่ระบบ…” / “กำลังสร้างบัญชี…”

ไม่มี “ลืมรหัสผ่าน?” เพราะยังไม่มีระบบรีเซ็ต; ไม่มี checkbox “จำฉันไว้” เพราะ token อายุ 7 วันอยู่แล้ว

### 8.7 Accessibility

- label ผูกกับ input ทุกช่อง; ไม่ใช้ placeholder แทน label
- `autocomplete`: email, current-password, new-password, name
- error summary ด้านบนฟอร์มด้วย `role="alert"` + `aria-live="polite"`; `aria-invalid` และ `aria-describedby` ราย field
- focus ไปที่ field แรกที่ผิดเมื่อ submit ไม่ผ่าน
- ปุ่มแสดง/ซ่อนรหัสผ่านมี `aria-label` ภาษาไทย và keyboard ใช้งานได้
- focus ring 2px สีส้ม + offset; ไม่มี `outline: none`
- input สูง ≥44px, ตัวอักษร 16px; ปุ่ม ≥48px
- ตรวจที่ 375 / 768 / 1024 / 1440px, 200% zoom, keyboard only, reduced motion

### 8.8 Self-critique เทียบ brief

- ร่างแรกเป็น split-screen การ์ดขาว + gradient ส้ม ซึ่งเป็น template login ทั่วไป → เปลี่ยนเป็น motif เส้นทางความคิด/สมุดบันทึก และตราประทับ ซึ่งมาจากผลิตภัณฑ์ PoT โดยตรง
- ลดของประดับ: เหลือ “เส้นทาง” เป็นจุดเด่นเดียว; ตราประทับเล็กและเงียบ; ไม่มี badge/eyebrow/ตัวเลข 01-02-03
- ส้มไม่ถูกใช้เป็นพื้นหลัง lớn; ใช้เป็นสัญญาณ (path, focus, primary action) บนกระดาษครีมเดิม
- ฟอนต์ไม่เพิ่มใหม่; ใช้ Anuphan + Caveat ที่มีอยู่แล้ว

## 9. Docker / environment

เพิ่มใน `docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: pot-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-pot}
      POSTGRES_USER: ${POSTGRES_USER:-pot}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - pot_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-pot} -d ${POSTGRES_DB:-pot}"]
      interval: 5s
      timeout: 3s
      retries: 10

  backend:
    depends_on:
      db:
        condition: service_healthy
    environment:
      - DATABASE_URL=postgresql://${POSTGRES_USER:-pot}:${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}@db:5432/${POSTGRES_DB:-pot}
      - JWT_SECRET=${JWT_SECRET:?set JWT_SECRET in .env}
      - SEED_DEMO_USERS=${SEED_DEMO_USERS:-true}

volumes:
  pot_pgdata:
```

- `frontend` ไม่ต้องแก้; nginx proxy `/api/` ไป backend เดิมอยู่แล้ว
- `vite.config.js` เพิ่ม proxy เฉพาะ dev:
  ```js
  server: {
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } }
  }
  ```
- root `.env.example`: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `SEED_DEMO_USERS`, `PORT` — ต้อง `cp .env.example .env` ก่อน `docker compose up`
- `backend/.env.example`: `DATABASE_URL` สำหรับรัน backend บนเครื่อง (`localhost:5432`), `JWT_SECRET`
- คำสั่ง:
  ```bash
  cp .env.example .env             # ครั้งแรกเท่านั้น; แก้ secrets ก่อน deploy
  docker compose up db -d          # รันเฉพาะ DB สำหรับ backend local
  cd backend && npm run dev        # auto schema + seed
  docker compose up --build        # ทั้ง stack
  ```

ข้อควรระวัง:
- `docker compose down -v` ลบผู้ใช้ทั้งหมด
- port 5432 อาจชนกับ Postgres ในเครื่อง; ใช้ `POSTGRES_PORT` override
- compose นี้ถือเป็น **demo environment**: `SEED_DEMO_USERS=true` และมีบัญชีทดลอง; production ต้องตั้ง `SEED_DEMO_USERS=false`, `JWT_SECRET` และ `POSTGRES_PASSWORD` จริง
- compose ตั้ง `NODE_ENV=production` แต่ไม่ได้แปลว่า production-ready; เป็นเพียงโหมดรันของ demo

## 10. Seed / migration / rollback

- `initDb()`: รัน `001_users.sql` (idempotent) แล้ว seed demo users เมื่อ `users` ว่างและ `SEED_DEMO_USERS=true`
- demo users:
  - `student@pot.edu` / `student123` — student, `u_student_1`
  - `instructor@pot.edu` / `instructor123` — instructor, `u_instructor_1`
- compose ตั้ง `SEED_DEMO_USERS=true` โดยปริยาย; production ตั้ง `false` เพื่อไม่สร้างบัญชีที่รู้รหัสผ่าน
- `npm run db:import-json-users`: import ผู้ใช้เดิมทั้งหมด (รวม Piya) โดยคง id/hash; รันครั้งเดียวหลัง DB พร้อม
- หลัง import สำเร็จ ค่อยพิจารณาลบ `users` ออกจาก JSON และ method user ใน `database.js` ในงานแยก
- rollback: revert โค้ด/compose กลับไปใช้ JSON ได้ เพราะยังไม่ลบข้อมูลเดิม; ถ้าต้องล้าง Postgres ใช้ `docker compose down -v`

## 11. Testing / verification

Backend:
- `npm test` ต้องผ่านทั้ง 6 เทสต์เดิม
- เพิ่ม `authService.test.js` แบบไม่ต้องใช้ DB: email normalization, password byte length (รวมThai password >72 bytes), initials, validation, token sign/verify, sanitize (ไม่หลุด passwordHash)
- repository test เป็น optional integration test ที่ skip เมื่อไม่มี `TEST_DATABASE_URL`; ใช้ database แยกและ truncate ก่อนทดสอบ
- manual API smoke: register email ใหม่ → login → `/me` → wrong password → duplicate email
- ตรวจว่า response ไม่มี `passwordHash` และ error ไม่บอกว่าอีเมลมีอยู่จริงใน login

Frontend:
- `npm run build` ผ่าน
- ตรวจด้วยมือ: register → auto-login → refresh → logout; login student/instructor → redirect ถูก; เข้า route อาจารย์ด้วย student → กลับ `/`; token ปลอม/หมดอายุ → `/login`
- จำลอง `/me` ล่ม (network/5xx) → ขึ้นหน้า retry และไม่ล้าง token; กลับมาแล้ว retry สำเร็จ
- ตรวจ UI 375/768/1024/1440px, keyboard, reduced motion, error/loading states

Docker:
- `cp .env.example .env` แล้ว `docker compose config` ผ่าน
- `docker compose up --build` แล้ว `/health` ตอบ ok
- `docker compose exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "select id,email,role from users;"` เห็นผู้ใช้ครบ

## 12. Acceptance criteria

1. `cp .env.example .env` แล้ว `docker compose up --build` เปิด `http://localhost:8088/login` ได้
2. สมัครนักศึกษาใหม่ → มีแถวใน Postgres → auto-login → อยู่ที่ `/` → refresh แล้วยังอยู่
3. login ด้วยบัญชี student → `/`; instructor → `/dashboard`
4. รหัสผ่านผิด → ข้อความไทยกลาง ๆ; สมัครอีเมลซ้ำ → 409 + ข้อความที่อ่านรู้เรื่อง
5. logout → กลับ `/login`; กด back ไม่กลับเข้าไปใน protected page
6. เข้า `/dashboard` ด้วย student → redirect `/`; anonymous เข้า route ใดก็ได้ → `/login`
7. `TopBar`/`CohortTopBar` แสดงชื่อและ role ของผู้ใช้จริง; logout ใช้งานได้
8. หน้า login/register ใช้ธีมกระดาษครีม/ส้ม, responsive, keyboard ใช้ได้, reduced motion ทำงาน
9. `npm test` (backend) และ `npm run build` (frontend) ผ่าน
10. หน้าอื่นที่ใช้ mock data ยังทำงานเหมือนเดิม
11. โครงสร้างไฟล์เป็น feature-based ตามข้อ 7.5 และไม่มีไฟล์ใหม่กระจัดกระจายนอก convention
12. `README.md` ที่ root เป็น UTF-8 และมี quick start/env/บัญชี demo/คำสั่ง test ครบ

## 13. README

อัปเดต `README.md` ที่ root (ปัจจุบันเป็น stub UTF-16) เป็น UTF-8 ภาษาไทย ครอบคลุม:

- ภาพรวมโปรเจกต์ + สถานะ "auth จริง / หน้าอื่นเป็น mock"
- stack และโครงสร้างโฟลเดอร์ (backend `modules/`, frontend `features/`)
- quick start: `cp .env.example .env` แล้ว `docker compose up --build`
- local dev: `docker compose up db -d`, `cd backend && npm run dev`, `cd frontend && npm run dev`
- ตาราง env: `DATABASE_URL`, `JWT_SECRET`, `POSTGRES_*`, `SEED_DEMO_USERS`, `PORT`
- บัญชี demo
- auth endpoints + ตัวอย่าง request/response
- คำสั่ง test/build และ troubleshooting (port 5432, `down -v`, import JSON users)

## 14. สิ่งที่เปิดให้ผู้สร้างตัดสินใจ

- รายละเอียดการแยก helper/ไฟล์ และชื่อฟังก์ชันภายใน
- รูปแบบ icon (eye, logout, mail, lock) — ใช้ inline SVG ให้เข้ากับชุดเดิม
- เส้นโค้ง/ตำแหน่ง node ของ path illustration และ easing ที่แน่นอน
- การแบ่งเทสต์ระหว่าง unit กับ optional integration
- การจัดวาง `UserMenu` ให้เข้ากับ top bar ทั้งสองแบบ

## 15. ความเสี่ยงที่รู้ตัว

- **สองแหล่งข้อมูลชั่วคราว**: users อยู่ Postgres แต่ข้อมูลอื่นอยู่ JSON — ต้องคอมเมนต์ในโค้ดและ AGENTS.md ให้ชัด เพื่อไม่ให้ agent ใหม่เข้าใจผิด
- **localStorage token**: เสี่ยง XSS; ยอมรับได้ในรอบนี้เพราะไม่มี user-generated HTML และเป็น demo; อนาคตเปลี่ยนเป็น httpOnly cookie ได้
- **ไม่มี rate limiting / password reset**: เหมาะกับ demo; ต้องเพิ่มก่อนใช้จริง
- **ผู้ใช้เดิมใน JSON**: ต้องรัน import script; ถ้าลืม ผู้ใช้เดิมจะ login ไม่ได้
- **JWT_SECRET เปลี่ยน**: token เดิมทั้งหมดใช้ไม่ได้; ต้องแจ้งใน release note
- **`/ws` และ public endpoints บางตัวยังไม่ถูกป้องกัน**: `/ws` รับ `INSTRUCTOR_INTERVENTION` จากใครก็ได้ และ `/api/socratic/*` เปิดสาธารณะ — อยู่นอก scope รอบนี้ แต่ต้องปิดก่อนใช้งานจริง
- **dotenv reorder**: ถ้าเคยตั้ง `POT_HMAC_SECRET` ใน `.env` ใบรับรองที่เซ็นด้วย secret เดิมจะ verify ไม่ผ่านหลังแก้; ปัจจุบันยังไม่มี `.env` ดังกล่าว
- **compose เป็น demo environment**: มี demo seed + secrets จาก `.env`; ห้ามใช้ค่า default ขึ้น production
- **password เป็นไบต์ ไม่ใช่ตัวอักษร**: รหัสผ่านภาษาไทยยาว 24 ตัวอาจถึง 72 ไบต์; UI ต้องบอกข้อจำกัดให้ชัด
