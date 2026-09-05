/* Question bank for instructor-authored assignment questions.

   Questions are seeded per assignment id (the same ids data.js uses) and then
   live in localStorage, so a question an instructor adds on /assignments is
   still there after a refresh. Nothing here talks to a server yet. */

export const QUESTION_TYPES = [
  { key:'socratic', label:'Socratic Probe', color:'#F0531C', bg:'#FFF6EE', bd:'#FFD9BE',
    hint:'ชวนให้นักเรียนอธิบายเหตุผลเบื้องหลังคำตอบ' },
  { key:'concept',  label:'Concept Check',  color:'#2563EB', bg:'#EEF3FF', bd:'#CFDDFF',
    hint:'เช็กว่าเข้าใจนิยาม/หลักการตรงกันไหม' },
  { key:'edge',     label:'Edge Case',      color:'#B45309', bg:'#FFFBEB', bd:'#FDE68A',
    hint:'ดันไปที่เคสสุดขอบที่มักทำให้แนวคิดพัง' },
  { key:'reflect',  label:'Reflection',     color:'#0E9F6B', bg:'#EAF7F0', bd:'#C6E9D9',
    hint:'ให้ย้อนดูว่าความคิดเปลี่ยนไปตรงไหนและเพราะอะไร' },
]

export const DIFFICULTIES = [
  { key:'warmup',  label:'Warm-up' },
  { key:'core',    label:'Core' },
  { key:'stretch', label:'Stretch' },
]

export const getType = (key) => QUESTION_TYPES.find(t => t.key === key) || QUESTION_TYPES[0]
export const getDifficulty = (key) => DIFFICULTIES.find(d => d.key === key) || DIFFICULTIES[1]

const q = (type, level, text) => ({ type, level, text })

/* Seed bank — keyed by assignment id from data.js `assignments`. */
export const SEED_QUESTIONS = {
  a0: [
    q('concept',  'warmup',  'ถ้า loop ซ้อนกันสองชั้นแต่ชั้นในวิ่งแค่ log n รอบ Big-O จะเป็นเท่าไร และคุณรู้ได้อย่างไร?'),
    q('socratic', 'core',    'อะไรทำให้คุณมั่นใจว่าค่าที่คุณตัดทิ้งตอนวิเคราะห์ไม่มีผลกับ growth rate?'),
    q('edge',     'stretch', 'มี input แบบไหนบ้างที่ทำให้ algorithm นี้ช้ากว่าที่คุณประเมินไว้?'),
  ],
  a1: [
    q('socratic', 'core',    'ทำไมถึงเลือก BFS แทน DFS ในโจทย์นี้ — ถ้ากราฟลึกกว่านี้ 10 เท่า คำตอบจะเปลี่ยนไหม?'),
    q('concept',  'core',    'queue ที่ BFS ใช้ กินหน่วยความจำสูงสุดเท่าไรเมื่อเทียบกับจำนวน node?'),
  ],
  a2: [
    q('socratic', 'warmup',  'คุณกำลังสมมติอะไรอยู่เกี่ยวกับลำดับการทำงานของ thread แต่ละตัว?'),
    q('edge',     'core',    'ถ้ามีสอง worker หยิบงานใบเดียวกันพร้อมกัน ระบบของคุณจะรู้ตัวตอนไหน?'),
    q('concept',  'core',    'fine-grained lock ที่ใส่เข้าไป แลกมาด้วยต้นทุนอะไรบ้างเมื่อโหลดสูง?'),
    q('reflect',  'stretch', 'เทียบกับรอบแรกที่คุณส่ง อะไรคือหลักฐานที่ทำให้คุณเปลี่ยนวิธีคิด?'),
  ],
  a3: [
    q('concept',  'core',    'LRU กับ LFU ต่างกันตรงไหนในเชิงสมมติฐานเรื่องพฤติกรรมการเข้าถึงข้อมูล?'),
    q('edge',     'stretch', 'workload แบบไหนที่ทำให้ policy ที่คุณเลือกแย่กว่าการไม่มี cache เลย?'),
  ],
  a4: [],
  a5: [
    q('socratic', 'core', 'ถ้า partition เกิดขึ้นตอนที่ยังไม่ commit คุณจะรู้ได้อย่างไรว่าฝั่งไหนคือความจริง?'),
  ],
}

const KEY = 'pot.questions.v1'
const ORDER_KEY = 'pot.assignment-order.v1'
const SORT_KEY = 'pot.assignment-sort.v1'

const withIds = (list, aid) => list.map((item, i) => ({
  id: `${aid}-q${i + 1}`,
  createdAt: null,
  ...item,
}))

const seedBank = () =>
  Object.fromEntries(Object.entries(SEED_QUESTIONS).map(([aid, list]) => [aid, withIds(list, aid)]))

const readJSON = (key) => {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}
const writeJSON = (key, value) => {
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode — stay in memory */ }
}

/* Seeded ids fill in for assignments the stored bank has never seen, so adding
   an assignment to data.js does not leave it question-less for old sessions. */
export const loadBank = () => {
  const seeded = seedBank()
  const stored = readJSON(KEY)
  return stored ? { ...seeded, ...stored } : seeded
}
export const saveBank = (bank) => writeJSON(KEY, bank)

export const loadOrder = (ids) => {
  const stored = readJSON(ORDER_KEY)
  if(!Array.isArray(stored)) return ids
  const known = stored.filter(id => ids.includes(id))
  return [...known, ...ids.filter(id => !known.includes(id))]
}
export const saveOrder = (order) => writeJSON(ORDER_KEY, order)

/* The sort choice rides along with the order: a hand-arranged list that snaps
   back to "by due date" on the next visit would look like the reorder was lost. */
export const loadSort = (fallback) => {
  const stored = readJSON(SORT_KEY)
  return typeof stored === 'string' ? stored : fallback
}
export const saveSort = (sort) => writeJSON(SORT_KEY, sort)

let seq = 0
export const makeQuestion = ({ text, type, level }) => ({
  id: `q_${Date.now().toString(36)}_${(seq++).toString(36)}`,
  text: text.trim(),
  type,
  level,
  createdAt: Date.now(),
})
