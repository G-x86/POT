/* Remediation playbooks, keyed by the reasoning gap PoT detected.

   This is the lookup that stands in for the generator: a flagged student's
   `weak` topic decides which short quest gets pushed to their canvas and which
   questions the instructor gets handed for an oral defense. Swap the two
   build* functions for API calls when the backend can generate these. */

const PLAYBOOK = {
  Concurrency: {
    quest: 'Two threads increment the same counter 1,000 times each. Show the interleaving that makes the final value less than 2,000.',
    focus: 'Race condition on shared state',
    minutes: 10,
    questions: [
      'Walk me through the exact moment two threads read the same value.',
      'Your fix uses a lock — what is inside the critical section, and why that boundary?',
      'If I removed the lock, which line breaks first?',
    ],
  },
  'Memory Leak': {
    quest: 'This loop allocates a buffer each pass and never frees it. Identify the leak and state what owns the buffer after the loop.',
    focus: 'Ownership and lifetime of allocations',
    minutes: 8,
    questions: [
      'Who owns this allocation once the function returns?',
      'What happens to the previous buffer on the second iteration?',
      'How would you prove the leak rather than assume it?',
    ],
  },
  Deadlock: {
    quest: 'Thread A holds Lock 1 and waits for Lock 2; Thread B does the opposite. Give one ordering rule that makes this impossible.',
    focus: 'Circular wait and lock ordering',
    minutes: 10,
    questions: [
      'Describe the circular wait in your own words.',
      'Does your ordering rule still hold if a third lock is added?',
      'Why is a timeout a weaker fix than an ordering rule?',
    ],
  },
  Synchronization: {
    quest: 'Pick between a mutex and a semaphore for a bounded queue with 3 slots, and justify the choice in two sentences.',
    focus: 'Choosing the right coordination primitive',
    minutes: 8,
    questions: [
      'Why a semaphore rather than a mutex here?',
      'What does the count in your semaphore actually represent?',
      'Where would this break with 0 slots?',
    ],
  },
}

const FALLBACK = {
  quest: 'Restate the problem in your own words, then name the one assumption you are least sure about.',
  focus: 'Rebuilding the problem model',
  minutes: 6,
  questions: [
    'Which part of the problem are you least sure about?',
    'What did you try before submitting?',
    'What would change your current answer?',
  ],
}

export const playbookFor = (weak) => PLAYBOOK[weak] || FALLBACK

/* One short remedial task per student, aimed at the gap PoT logged. */
export const buildRemedialQuest = (student) => {
  const p = playbookFor(student.weak)
  return {
    id: student.id,
    name: student.name,
    weak: student.weak || 'Unspecified gap',
    focus: p.focus,
    quest: p.quest,
    minutes: p.minutes,
  }
}

/* Questions the instructor fires live during the 3-minute defense slot. */
export const buildDefenseBrief = (student) => {
  const p = playbookFor(student.weak)
  return {
    id: student.id,
    name: student.name,
    weak: student.weak || 'Unspecified gap',
    flag: student.flag,
    questions: p.questions,
  }
}
