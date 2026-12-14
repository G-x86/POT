# PoT · Interface direction A — implemented

ไฟล์ดีไซน์ต้นทาง: `pot-redesign-directions.figcraft` (เปิดด้วย FigCraft 0.17+)
ภาพเรนเดอร์ดีไซน์: `renders/`
ภาพเรนเดอร์หลัง implement: `implemented/`

## สรุปสิ่งที่เลือก

เลือก **A · Warm Studio / Faculty Console** และ implement ในโค้ดแล้ว:

- **Student — Thinking Studio**
  - rail 5 เมนู: Canvas, Progress, History, Courses, Resources (ตัด Settings ที่ยังไม่มีหน้าจริงออก)
  - mobile: bottom bar 5 เมนู + AI Tutor, ปุ่มส่งงานย้ายไป header
  - workspace ยังแบ่ง dialogue / cognitive graph; mobile ใช้ tab สลับ
- **Instructor — Faculty Console**
  - sidebar 240px แบบ expanded: brand, workspace card, กลุ่ม Teaching/Library, counts, AI Assistant
  - `Question Bank` / `Integrity` แสดงเป็น Soon แบบ disabled แทน toast
  - top bar มี page title + breadcrumb, course/status pills; assignment pill ซ่อนที่จอแคบ
  - mobile: hamburger drawer + top bar + course/status sub-bar
- **Dashboard**
  - 4 KPI cards แบบ compact: depth, submission, needs review, median iterations
  - distribution + cohort insight อยู่ในแถวเดียวกัน
  - triage cards wrap scores ลงบรรทัดใหม่เมื่อจอแคบ
- **Cognitive Graph**
  - คงรูปแบบการ์ดแบบใน reference: numbered badges, tint ตามชนิดโหนด, curved arrows, timestamps, warning/check
  - ตัด zoom/pan/minimap ออก เหลือ stage ที่ scroll ได้ — อ่านง่ายและไม่กินพื้นที่
  - mobile: graph เต็ม panel, ซ่อน side metrics, ย่อ plane ให้พอดีจอ

## ไฟล์ที่แก้หลัก

- `frontend/src/App.jsx` — nested routes + shared layouts
- `frontend/src/components/StudentLayout.jsx`, `InstructorLayout.jsx` — shell ที่ mount ค้างไว้
- `frontend/src/components/CohortSidebar.jsx` + `CohortTopBar.jsx`
- `frontend/src/components/SideRail.jsx` + `SideRail.css`
- `frontend/src/components/TopBar.jsx` + `TopBar.css`
- `frontend/src/components/CognitiveGraph.jsx` + `CognitiveGraph.css`
- `frontend/src/index.css`
- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/SocraticWorkspace.jsx`, `Resources.jsx`, `CourseRegistration.jsx`

## แก้เพิ่ม: nav ไม่ remount ทั้งหน้า

เดิมแต่ละ route (โดยเฉพาะ `/registration`, `/resources`) mount `pot-shell`/`TopBar`/`SideRail` ใหม่ทั้งชุด ทำให้ดูเหมือนรีหน้า และ `Resources.jsx` ยังใช้ `window.location.href` จริงสำหรับบางเมนู ตอนนี้:

- นักเรียนใช้ `StudentLayout` ตัวเดียว ครอบ `/`, `/registration`, `/courses`, `/resources`
- อาจารย์ใช้ `InstructorLayout` ตัวเดียว ครอบทุกหน้า instructor
- `Resources.jsx` ไม่มี `window.location` แล้ว
- ตรวจด้วย Playwright: ไม่มี `load` event ใหม่ และ rail/sidebar element ยังเป็นตัวเดิมหลังสลับหน้า

## ภาพ comparison

- `renders/a-student-desktop.png` — ดีไซน์ต้นทาง
- `renders/a-instructor-desktop.png` — ดีไซน์ต้นทาง
- `implemented/student-desktop.png` — หลัง implement
- `implemented/instructor-desktop.png` — หลัง implement
- `implemented/student-mobile.png`, `implemented/student-mobile-graph.png`
- `implemented/instructor-mobile.png`, `implemented/instructor-mobile-drawer.png`
- `implemented/assignments-desktop.png`, `implemented/assignments-mobile.png`

## หมายเหตุ

- หน้าที่ยังใช้ mock data ครบ 9 หน้าเดิม; auth ยังเป็น PostgreSQL จริง
- ไม่ได้เปลี่ยน business logic / API / auth
- โฟกัสงานนี้: shell + nav + dashboard + cognitive graph + responsive
