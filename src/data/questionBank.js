import scienceQuestions from './science.json';
import historyQuestions from './history.json';
import geographyQuestions from './geography.json';
import literatureQuestions from './literature.json';
import grammarLatinQuestions from './grammar_latin.json';
import bibleQuestions from './bible.json';

export const ALL_QUESTIONS = [
  ...scienceQuestions,
  ...historyQuestions,
  ...geographyQuestions,
  ...literatureQuestions,
  ...grammarLatinQuestions,
  ...bibleQuestions,
];

export const SUBJECTS = [
  'Science',
  'History',
  'Geography',
  'Literature',
  'Grammar',
  'Latin',
  'Bible',
];

export const ZONE_CONFIG = {
  backline: {
    id: 'backline',
    label: 'Backline',
    tacticalRole: 'Clearances & Interceptions',
    subjects: ['Grammar', 'Latin'],
    pitchZ: 14,
    accent: '#38bdf8',
  },
  midfield: {
    id: 'midfield',
    label: 'Midfield',
    tacticalRole: 'Possession & Through-Balls',
    subjects: ['Science', 'Geography'],
    pitchZ: 0,
    accent: '#34d399',
  },
  final_third: {
    id: 'final_third',
    label: 'Final Third',
    tacticalRole: 'Creating Chances',
    subjects: ['History', 'Literature', 'Bible'],
    pitchZ: -14,
    accent: '#fbbf24',
  },
  cup_final: {
    id: 'cup_final',
    label: 'Cup Final Boss',
    tacticalRole: 'Mixed Cumulative Exam (2x Coins)',
    subjects: ['Science', 'History', 'Geography', 'Literature', 'Grammar', 'Latin', 'Bible'],
    pitchZ: -16,
    accent: '#f43f5e',
  },
};

export function getQuestionById(id) {
  return ALL_QUESTIONS.find((q) => q.id === id) || null;
}

/**
 * Shuffles choice order while tracking the updated answerIndex
 * so Ryder reads the text carefully rather than memorizing slot A.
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
 * Smart Spaced-Repetition Selector:
 * 1. Prioritizes due questions from missedQueue that belong to the current zone's subjects (or all subjects in Cup Final/Focus).
 * 2. Avoids immediate repeats in the same match.
 * 3. Prefers unmastered or lower-seen questions so Ryder sees the full curriculum.
 */
export function pickNextQuestion({
  zoneId,
  focusSubject = null,
  missedQueue = [],
  questionStats = {},
  askedThisMatch = [],
  matchTurn = 0,
}) {
  const allowedSubjects = focusSubject
    ? [focusSubject]
    : ZONE_CONFIG[zoneId]?.subjects || SUBJECTS;

  const pool = ALL_QUESTIONS.filter((q) => allowedSubjects.includes(q.subject));
  const fallbackPool = ALL_QUESTIONS;

  // Check spaced repetition queue every 2nd turn or whenever due
  const dueMissedIds = missedQueue
    .filter((entry) => entry.dueTurn <= matchTurn)
    .map((entry) => entry.id);

  const dueCandidates = pool.filter(
    (q) => dueMissedIds.includes(q.id) && !askedThisMatch.slice(-2).includes(q.id)
  );

  if (dueCandidates.length > 0) {
    const picked = dueCandidates[Math.floor(Math.random() * dueCandidates.length)];
    return { ...prepareShuffledQuestion(picked), isSpacedReview: true };
  }

  // Otherwise pick from unseen in this match, weighting less-mastered items higher
  let freshPool = pool.filter((q) => !askedThisMatch.includes(q.id));
  if (freshPool.length === 0) {
    freshPool = pool.length > 0 ? pool : fallbackPool;
  }

  // Score candidates: prefer unattempted or lower correct streaks
  const scored = freshPool.map((q) => {
    const stat = questionStats[q.id];
    const seen = stat ? stat.attempts : 0;
    const streak = stat ? stat.correctStreak : 0;
    const weight = Math.max(1, 6 - streak * 2 - Math.min(seen, 3)) + Math.random() * 2.5;
    return { q, weight };
  });

  scored.sort((a, b) => b.weight - a.weight);
  const topSlice = scored.slice(0, Math.min(4, scored.length));
  const chosen = topSlice[Math.floor(Math.random() * topSlice.length)].q;
  return { ...prepareShuffledQuestion(chosen), isSpacedReview: false };
}
