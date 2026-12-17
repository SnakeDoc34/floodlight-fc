import historyQuestions from './history.json';
import geographyQuestions from './geography.json';
import literatureQuestions from './literature.json';
import poetryWritingQuestions from './poetry_writing.json';
import bibleQuestions from './bible.json';
import masteryQuizQuestions from './mastery_quiz.json';
import { skillKey, summarizeSkills } from './studyProgress';

export const ALL_QUESTIONS = [
  ...historyQuestions,
  ...geographyQuestions,
  ...literatureQuestions,
  ...poetryWritingQuestions,
  ...bibleQuestions,
];

export const MASTERY_QUIZ_QUESTIONS = masteryQuizQuestions;
export const ALL_KNOWN_QUESTIONS = [...ALL_QUESTIONS, ...MASTERY_QUIZ_QUESTIONS];

export const FINALS_QUESTIONS = ALL_QUESTIONS.filter((q) => !q.optional);

export const SUBJECTS = [
  'History',
  'Geography',
  'Literature',
  'Poetry & Writing',
  'Bible',
];

export const ZONE_CONFIG = {
  backline: {
    id: 'backline',
    label: 'Backline',
    tacticalRole: 'Geography: Continents, Oceans & Coordinates',
    subjects: ['Geography'],
    pitchZ: 14,
    accent: '#38bdf8',
  },
  midfield: {
    id: 'midfield',
    label: 'Midfield',
    tacticalRole: 'History: Renaissance, Reformation & Exploration',
    subjects: ['History'],
    pitchZ: 0,
    accent: '#34d399',
  },
  final_third: {
    id: 'final_third',
    label: 'Final Third',
    tacticalRole: 'Literature, Poetry, Writing & Bible',
    subjects: ['Literature', 'Poetry & Writing', 'Bible'],
    pitchZ: -14,
    accent: '#fbbf24',
  },
  cup_final: {
    id: 'cup_final',
    label: 'Humanities Cup Final',
    tacticalRole: 'Mixed Humanities Exam (2x Coins)',
    subjects: ['History', 'Geography', 'Literature', 'Poetry & Writing', 'Bible'],
    pitchZ: -16,
    accent: '#f43f5e',
  },
  mastery_exam: {
    id: 'mastery_exam',
    label: 'Final Chance Quiz',
    tacticalRole: '20 New Questions • One Attempt (100 XP / 500 XP)',
    subjects: ['History', 'Geography', 'Literature', 'Poetry & Writing', 'Bible'],
    pitchZ: 0,
    accent: '#a855f7',
  },
};

export function getQuestionById(id) {
  return ALL_KNOWN_QUESTIONS.find((q) => q.id === id) || null;
}

export function questionPool({ focusSubject = null, focusSkill = null, flaggedIds = [] } = {}) {
  const flagged = new Set(flaggedIds);
  return ALL_QUESTIONS.filter((q) => !flagged.has(q.id)
    && (!focusSubject || q.subject === focusSubject)
    && (focusSkill ? skillKey(q) === focusSkill : !q.optional));
}

/**
 * Shuffles choice order while tracking the updated answerIndex
 * so Ryder reads carefully rather than memorizing a slot letter.
 */
export function prepareShuffledQuestion(question) {
  const indexed = question.choices.map((text, idx) => ({
    text,
    isCorrect: idx === question.answerIndex,
  }));
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...question,
    choices: indexed.map((c) => c.text),
    answerIndex: indexed.findIndex((c) => c.isCorrect),
  };
}

/**
 * Adaptive Spaced-Repetition Selector for Humanities practice fixtures & subject drills.
 */
export function pickNextQuestion({
  zoneId,
  focusSubject = null,
  focusSkill = null,
  missedQueue = [],
  questionStats = {},
  flaggedIds = [],
  askedThisMatch = [],
  studyTurn = 0,
}) {
  const pool = questionPool({ focusSubject, focusSkill, flaggedIds });
  if (!pool.length) return null;

  const recentIds = askedThisMatch.slice(-4);
  const byId = new Map(pool.map((q) => [q.id, q]));
  const due = missedQueue
    .filter((entry) => entry.dueAt <= studyTurn)
    .map((entry) => byId.get(entry.id))
    .filter((q) => q && !recentIds.includes(q.id));

  if (due.length > 0 && askedThisMatch.length % 3 !== 2) {
    const picked = due[Math.floor(Math.random() * due.length)];
    return { ...prepareShuffledQuestion(picked), isSpacedReview: true };
  }

  const pending = new Set(missedQueue.map((e) => e.id));
  const fresh = pool.filter((q) => !askedThisMatch.includes(q.id) && !pending.has(q.id));
  const unqueued = pool.filter((q) => !recentIds.includes(q.id) && !pending.has(q.id));
  const spaced = pool.filter((q) => !recentIds.includes(q.id));
  const candidates = fresh.length ? fresh : unqueued.length ? unqueued : spaced.length ? spaced : pool;

  const priorities = new Map(
    summarizeSkills(pool, questionStats, missedQueue, flaggedIds).map((skill) => [skill.key, skill.priority])
  );
  const subjectCount = {};
  for (const id of askedThisMatch) {
    const subject = getQuestionById(id)?.subject;
    if (subject) subjectCount[subject] = (subjectCount[subject] ?? 0) + 1;
  }

  const zoneSubjects = ZONE_CONFIG[zoneId]?.subjects ?? SUBJECTS;
  const ranked = candidates.map((question) => {
    const stat = questionStats[question.id];
    const key = skillKey(question);
    const coveragePlay = askedThisMatch.length % 3 === 2;
    const score = (stat?.attempts ? 0 : 2)
      + (zoneSubjects.includes(question.subject) ? 1 : 0)
      + (key === focusSkill ? 5 : 0)
      + Math.min(coveragePlay ? 1 : 4, priorities.get(key) ?? 0)
      - (subjectCount[question.subject] ?? 0) * (coveragePlay ? 3 : 1.25)
      - Math.min(stat?.correctStreak ?? 0, 3)
      + Math.random();
    return { question, score };
  });

  ranked.sort((a, b) => b.score - a.score);
  const chosen = ranked[0].question;
  return { ...prepareShuffledQuestion(chosen), isSpacedReview: due.some((q) => q.id === chosen.id) };
}

/**
 * Builds the fresh 20-question One-Chance Humanities Mastery Quiz deck
 * using the 20 brand-new questions (4 per Humanities pillar) with shuffled choices and order.
 */
export function buildFreshMasteryQuizDeck() {
  const deck = MASTERY_QUIZ_QUESTIONS.map((q) => ({
    ...prepareShuffledQuestion(q),
    isSpacedReview: false,
  }));

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
