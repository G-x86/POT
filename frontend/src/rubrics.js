/* Rubric presets an instructor can attach to an assignment.
   `icon` keys match the ones Rubric.jsx (the builder) already uses, so a
   criterion carries the same glyph on both screens. Weights are percentages
   and are expected to add up to 100. */

export const RUBRIC_PRESETS = [
  {
    id: 'reasoning-default',
    name: 'Default Reasoning Signals',
    note: 'PoT baseline · fits any assignment',
    criteria: [
      { key:'understanding', title:'Problem Understanding', sub:'Can identify constraints and assumptions',                 icon:'target',    tone:'#3B72F0', weight:25 },
      { key:'hypothesis',    title:'Hypothesis Quality',    sub:'Forms a clear, testable approach',                         icon:'lightbulb', tone:'#8B5CF6', weight:25 },
      { key:'friction',      title:'Response to Friction',  sub:'Recognizes and investigates contradictions or edge cases',  icon:'alert',     tone:'#FF6B11', weight:25 },
      { key:'revision',      title:'Revision Quality',      sub:'Meaningfully updates the approach based on evidence',       icon:'refresh',   tone:'#0E9F6B', weight:25 },
    ],
  },
  {
    id: 'cs211-hw03',
    name: 'CS211 · HW03 — Concurrency',
    note: 'From Rubric Builder · 5 criteria',
    criteria: [
      { key:'correctness',  title:'Concurrency Correctness',   sub:'Understands race conditions and prevents them with synchronization', icon:'target', tone:'#0E9F6B', weight:30 },
      { key:'sync',         title:'Synchronization Reasoning', sub:'Reasons about ordering and communication between threads',           icon:'layers', tone:'#FF6B11', weight:25 },
      { key:'deadlock',     title:'Deadlock Avoidance',        sub:'Spots circular-wait risk and designs against it',                    icon:'shield', tone:'#2563EB', weight:20 },
      { key:'complexity',   title:'Complexity & Performance',  sub:'Weighs correctness against the cost of locking',                     icon:'chart',  tone:'#9333EA', weight:15 },
      { key:'evidence',     title:'Evidence & Revision',       sub:'Shows reasoning evidence and revises when friction appears',         icon:'edit',   tone:'#E11D48', weight:10 },
    ],
  },
  {
    id: 'inquiry-general',
    name: 'General Inquiry',
    note: 'Discussion-led courses · 3 criteria',
    criteria: [
      { key:'question',  title:'Question Framing',   sub:'Turns a vague prompt into an answerable question',        icon:'lightbulb', tone:'#3B72F0', weight:40 },
      { key:'evidence',  title:'Use of Evidence',    sub:'Grounds claims in course material rather than assertion',  icon:'shield',   tone:'#0E9F6B', weight:35 },
      { key:'revision',  title:'Revision Under Challenge', sub:'Changes position when the evidence warrants it',     icon:'refresh',  tone:'#FF6B11', weight:25 },
    ],
  },
]

export const getPreset = (id) => RUBRIC_PRESETS.find(p => p.id === id) || RUBRIC_PRESETS[0]

/* Presets are shared module state — hand each screen its own copy so a slider
   drag on one assignment cannot rewrite the preset for the next. */
export const cloneCriteria = (preset) => preset.criteria.map(c => ({ ...c }))
