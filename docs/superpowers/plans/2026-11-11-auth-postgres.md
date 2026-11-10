# Auth + PostgreSQL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the JSON-file auth with real PostgreSQL-backed login/register, add guarded auth screens, and reorganize new code into scalable feature folders without disturbing the mock screens.

**Architecture:** PostgreSQL 16 runs as a Docker Compose service. The Express backend keeps existing routes but mounts a new `modules/auth` router backed by a `pg` repository. The React app gains a `features/auth` module (provider, guards, pages) and talks to `/api` through a small fetch client; all non-auth screens stay on mock data.

**Tech Stack:** Node 20 + Express 4 + `pg` + `bcryptjs` + `jsonwebtoken` + `ws`; React 18 + Vite 6 + React Router 6; PostgreSQL 16; Docker Compose.

**Spec:** `docs/superpowers/specs/2026-11-11-auth-postgres-design.md`

**Status:** implemented and verified on 2026-11-11 (14 backend tests passing, frontend build passing, full Docker stack smoke-tested).

## Global Constraints

- Node 20+; backend is ESM (`"type": "module"`); no TypeScript, no ORM.
- New backend features live in `backend/modules/<feature>/`; new frontend features in `frontend/src/features/<feature>/`.
- Existing mock pages and their data modules must keep working.
- Passwords: bcryptjs 10 rounds; minimum 8 characters; maximum 72 UTF-8 **bytes**.
- Public registration always creates `student`; instructor accounts are seeded/imported only.
- JWT payload `{ userId, role }`, expires in 7 days; Bearer token in `localStorage` key `pot.auth.token`.
- Compose requires `.env` (`JWT_SECRET`, `POSTGRES_PASSWORD`); `SEED_DEMO_USERS` defaults to `true` for the demo.
- UI copy is Thai; keep the existing cream/orange paper palette, Anuphan + Caveat.
- Do not change `/ws`, `/api/socratic/*`, public assignment GET, or `/api/verify/*` in this scope.

## Review Focus

- Imported accounts (`u_student_1`, `u_instructor_1`, Piya's `u_1793998699908`) must still log in with their old passwords after import; ids and bcrypt hashes are preserved.
- Thai passwords must be validated by bytes, not string length; 24 Thai characters is the practical ceiling.
- A `/api/auth/me` network/5xx failure must keep the stored token and show retry; only 401/403 clears it.
- Anonymous deep links and role mismatches must redirect correctly without rendering a protected page first.
- The existing mock screens must still render after `App.jsx` is restructured; `TopBar` and `CohortTopBar` must not crash when `user` is briefly null.

---

### Task 1: PostgreSQL foundation and Compose service

**Files:**
- Create: `backend/db/sql/001_users.sql`
- Create: `backend/db/postgres.js`
- Create: `backend/config/env.js`
- Create: `backend/.env.example`
- Create: `.env.example`
- Modify: `backend/package.json`, `backend/package-lock.json`
- Modify: `docker-compose.yml`

**Interfaces:**
- Produces: `getPool() -> Pool`, `query(sql, params) -> Promise<Result>`, `initDb() -> Promise<void>`, `closePool() -> Promise<void>`, `config.{port,databaseUrl,jwtSecret,seedDemoUsers,nodeEnv}`.
- Schema: `users` table exactly as spec §6.2.

- [ ] Add `pg` with `cd backend && npm install pg`.
- [ ] Write `001_users.sql` with the spec schema; make it idempotent (`CREATE TABLE IF NOT EXISTS`).
- [ ] Write `env.js`: read `PORT`, `DATABASE_URL`, `JWT_SECRET`, `SEED_DEMO_USERS`, `NODE_ENV`; allow a dev JWT fallback only when `NODE_ENV !== 'production'`.
- [ ] Write `postgres.js`: lazy pool, `initDb()` reads/applies the SQL file, `closePool()`.
- [ ] Add `db` service to Compose with `postgres:16-alpine`, healthcheck, `pot_pgdata` volume, `${POSTGRES_PASSWORD:?}`; backend `depends_on` healthy, `DATABASE_URL`, `JWT_SECRET`, `SEED_DEMO_USERS`, and `${API_PORT:-5000}:5000`.
- [ ] Add root `.env.example` with `POSTGRES_DB=pot`, `POSTGRES_USER=pot`, `POSTGRES_PASSWORD=pot_dev_password`, `JWT_SECRET=...`, `SEED_DEMO_USERS=true`, `PORT=8088`, `API_PORT=5000`.
- [ ] Verify: `cp .env.example .env`, `docker compose config`, `docker compose up db -d`, then `docker compose exec db psql -U pot -d pot -c "\d users"`.
- [ ] Commit.

### Task 2: Auth validation and service (TDD, no DB)

**Files:**
- Create: `backend/modules/auth/auth.validation.js`
- Create: `backend/modules/auth/auth.service.js`
- Test: `backend/tests/authService.test.js`

**Interfaces:**
- Produces: `normalizeEmail(string)`, `deriveInitials(string)`, `validateRegistration({name,email,password,studentId}) -> {ok,value|fields}`, `validateLogin({email,password}) -> {ok,value|fields}`.
- Produces: `createAuthService({users,jwtSecret,bcryptRounds=10})` with `register(input) -> {token,user}`, `login(input) -> {token,user}`, `sanitizeUser(user)`, `verifyToken(token)`.
- `users` fake interface: `findByEmail(email)`, `findById(id)`, `create(user)`.

- [ ] Write failing tests: normalize email; initials from Thai/English name; reject password <8 chars or >72 bytes; accept 24 Thai chars (72 bytes); register hashes password, forces student, returns no `passwordHash`; duplicate email -> 409 `EMAIL_EXISTS`; login wrong password -> 401 `AUTH_FAILED`; valid token verifies.
- [ ] Run `cd backend && node --test tests/authService.test.js`; expect failures.
- [ ] Implement validation helpers and service with `AuthError` carrying `status`, `code`, `message`, `fields`; use a module-level dummy bcrypt hash for timing-safe login.
- [ ] Run the test file until green.
- [ ] Run `npm test` to confirm the existing 6 tests still pass.
- [ ] Commit.

### Task 3: Auth repository, middleware, router, and server wiring

**Files:**
- Create: `backend/modules/auth/auth.repository.js`
- Create: `backend/modules/auth/auth.routes.js`
- Create: `backend/middleware/auth.js`
- Create: `backend/middleware/error.js`
- Modify: `backend/server.js`

**Interfaces:**
- `createUserRepository(pool)` -> `{ findByEmail, findById, create, importUser, count }`, mapped camelCase users.
- `createRequireAuth({users,authService}) -> async (req,res,next)`; plain `requireInstructor`.
- `createAuthRouter({authService,requireAuth}) -> express.Router`.
- Error handler: `{ error: { code, message, fields? } }`; 422/401/409/500.

- [ ] Implement repository with parameterized SQL; map rows to camelCase, ISO dates, parsed arrays; convert `23505` to `EMAIL_EXISTS`.
- [ ] Implement `asyncHandler` and central `errorHandler`.
- [ ] Implement `requireAuth` (Bearer or `?token=`), `verifyToken`, user lookup, attach `req.user`; 401 codes as spec.
- [ ] Implement router: `POST /login`, `POST /register` (201), `GET /me`, `POST /logout`; mount at `/api/auth`.
- [ ] `server.js`: add `import 'dotenv/config'` first; remove old auth routes and local `requireAuth`; keep all other routes; add `app.use(errorHandler)` last; `await initDb()` before listen; graceful shutdown.
- [ ] Verify: start with `PORT=5050 DATABASE_URL=... JWT_SECRET=... node server.js`; register a unique email, login, `/me`, bad password, duplicate email.
- [ ] Commit.

### Task 4: Seed, import, and data compatibility

**Files:**
- Create: `backend/db/seed.js`
- Create: `backend/scripts/import-json-users.js`
- Modify: `backend/server.js`, `backend/package.json`

**Interfaces:**
- `seedDemoUsers(users, {bcryptRounds})` idempotent; seeds `u_student_1` / `u_instructor_1` only when `users.count() === 0`.
- `npm run db:import-json-users` preserves ids, hashes, roles, profile fields.

- [ ] Implement seed with the two demo accounts.
- [ ] Call seed after `initDb()` when `config.seedDemoUsers`.
- [ ] Implement import script reading `backend/data/pot_db.json`; normalize email; `importUser` with `ON CONFLICT (email) DO NOTHING`; close pool.
- [ ] Verify: start DB, run import, query users; confirm 3 existing accounts, then login as Piya and demo accounts.
- [ ] Commit.

### Task 5: Frontend auth infrastructure and route guards

**Files:**
- Create: `frontend/src/lib/apiClient.js`
- Create: `frontend/src/features/auth/token.js`
- Create: `frontend/src/features/auth/authApi.js`
- Create: `frontend/src/features/auth/AuthProvider.jsx`
- Create: `frontend/src/features/auth/ProtectedRoute.jsx`
- Modify: `frontend/src/main.jsx`
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/vite.config.js`

**Interfaces:**
- `apiRequest(path, {method,body,token})` throws `APIError {status,code,fields,message}`.
- `useAuth() -> {user,token,status,error,login,register,logout,retry}`; status includes `loading|authenticated|anonymous|error`.
- `ProtectedRoute` supports `role`; `GuestRoute` redirects authenticated users to their home.

- [ ] Implement API client with JSON parsing, Bearer header, Thai fallback errors.
- [ ] Implement token storage and auth API calls.
- [ ] Implement provider boot flow: only 401/403 clears token; network/5xx sets `error`; expose retry/logout.
- [ ] Add Vite `/api` proxy to `http://localhost:5000`.
- [ ] Restructure `App.jsx` with Guest/Protected nested routes; keep every existing path and element; `*` redirects by auth status.
- [ ] Run `npm run build`; expect success.
- [ ] Commit.

### Task 6: Login/Register screens and orange auth design

**Files:**
- Create: `frontend/src/features/auth/AuthShell.jsx`
- Create: `frontend/src/features/auth/LoginPage.jsx`
- Create: `frontend/src/features/auth/RegisterPage.jsx`
- Create: `frontend/src/features/auth/Auth.css`

**Interfaces:**
- `AuthShell({mode,note,headline,sub,children})`; mark, reasoning path, sheet, seal.
- Login fields: email/password/show-password/error/loading.
- Register fields: name/email/studentId/password/confirm; client validation; no role selector.

- [ ] Build the shell and path SVG; implement the token palette from spec §8.2–8.6; one mount animation; reduced-motion fallback.
- [ ] Implement login form with API errors and redirect by role.
- [ ] Implement register form with byte-aware password validation, confirm check, auto-login, redirect `/`.
- [ ] Check keyboard focus, labels, aria-invalid/describedby, 16px inputs, 44px+ targets.
- [ ] Run `npm run build`.
- [ ] Commit.

### Task 7: Real identity in top bars

**Files:**
- Create: `frontend/src/components/UserMenu.jsx`
- Modify: `frontend/src/components/TopBar.jsx`
- Modify: `frontend/src/components/CohortTopBar.jsx`
- Modify: `frontend/src/features/auth/Auth.css` (menu styles)

- [ ] Build `UserMenu` with initials fallback, role label, email, logout; click-outside + Escape.
- [ ] Student `TopBar`: replace `student` from `data.js` with `useAuth()` data; keep course selector and notification behavior.
- [ ] Instructor `CohortTopBar`: replace hardcoded `Dr. Nattapong K.` with the logged-in user.
- [ ] Verify logout redirects to `/login` and both bars render with a real user.
- [ ] Run `npm run build`.
- [ ] Commit.

### Task 8: Docs, Docker finalization, and full verification

**Files:**
- Replace: `README.md` (UTF-8 Thai)
- Modify: `AGENTS.md` (auth/DB/folder updates)
- Modify: `docker-compose.yml` if verification exposes issues

- [ ] Rewrite README: overview, real-auth-vs-mock, stack, folder map, quick start (`cp .env.example .env`, `docker compose up --build`), local dev, env table, demo accounts, auth API, commands, troubleshooting.
- [ ] Update AGENTS.md: auth is wired, Postgres in Compose, feature folders, `.env` requirement, import script, removed `POT_HMAC_SECRET` ordering gotcha.
- [ ] Run `cd backend && npm test` (all green).
- [ ] Run `cd frontend && npm run build` (success).
- [ ] Start Postgres and backend on a free port; smoke register/login/me/logout, duplicate email, bad password, student role guard.
- [ ] `docker compose up --build -d` with `API_PORT=5001` (host 5000 is occupied); verify `http://localhost:8088/login` and `/health`; run DB user query.
- [ ] Commit.
