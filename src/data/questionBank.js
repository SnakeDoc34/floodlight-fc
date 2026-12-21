import { CONCEPTS, CONCEPT_BY_ID } from './scienceCup/concepts.js';
import { SCIENCE_QUESTIONS } from './scienceCup/questions.js';
import { skillKey, summarizeSkills } from './studyProgress';

function toPlayable(question) {
  const choices = question.options.map((option) => option.text);
  const answerIndex = question.options.findIndex((option) => option.id === question.answer_key);
  return {
    ...question,
    id: question.question_id,
    subject: question.unit,
    skill: question.concept_ids[0],
    prompt: question.stem,
    choices,
    answerIndex,
  };
}

export const ALL_QUESTIONS = SCIENCE_QUESTIONS.map(toPlayable);
export const MASTERY_QUIZ_QUESTIONS = ALL_QUESTIONS;
export const ALL_KNOWN_QUESTIONS = ALL_QUESTIONS;
export const FINALS_QUESTIONS = ALL_QUESTIONS;
export const SCIENCE_CONCEPTS = CONCEPTS;

export const SUBJECTS = ['Cells', 'Weather', 'Simple Machines', 'Water Cycle'];

export const ZONE_CONFIG = {
  backline: {
    id: 'backline',
    label: 'Backline',
    tacticalRole: 'Cells: plant vs. animal parts and jobs',
    subjects: ['Cells'],
    conceptIds: ['sci.8_10.cells.organelles', 'sci.8_10.cells.plant_vs_animal'],
    pitchZ: 14,
    accent: '#38bdf8',
  },
  midfield: {
    id: 'midfield',
    label: 'Midfield',
    tacticalRole: 'Weather: fronts, pressure, clouds, wind, precipitation',
    subjects: ['Weather'],
    conceptIds: [
      'sci.8_10.weather.fronts',
      'sci.8_10.weather.pressure_clouds',
      'sci.8_10.weather.wind_precipitation',
    ],
    pitchZ: 0,
    accent: '#34d399',
  },
  final_third: {
    id: 'final_third',
    label: 'Final Third',
    tacticalRole: 'Simple Machines: lever, pulley, ramp, wheel, wedge, screw',
    subjects: ['Simple Machines'],
    conceptIds: [
      'sci.8_10.simple_machines.lever',
      'sci.8_10.simple_machines.pulley',
      'sci.8_10.simple_machines.inclined_plane',
      'sci.8_10.simple_machines.wheel_axle',
      'sci.8_10.simple_machines.wedge_screw',
    ],
    pitchZ: -14,
    accent: '#fbbf24',
  },
  cup_final: {
    id: 'cup_final',
    label: 'Science Cup Final',
    tacticalRole: 'Water Cycle + Mixed Science Exam (2x Coins)',
    subjects: ['Water Cycle', 'Cells', 'Weather', 'Simple Machines'],
    conceptIds: CONCEPTS.map((c) => c.concept_id),
    pitchZ: -16,
    accent: '#f43f5e',
  },
  mastery_exam: {
    id: 'mastery_exam',
    label: 'Mixed Science Exam',
    tacticalRole: 'Water Cycle and mixed Science Cup review',
    subjects: SUBJECTS,
    conceptIds: CONCEPTS.map((c) => c.concept_id),
    pitchZ: 0,
    accent: '#a855f7',
  },
};

export function getQuestionById(id) {
  return ALL_KNOWN_QUESTIONS.find((q) => q.id === id) || null;
}

export function getConcept(conceptId) {
  return CONCEPT_BY_ID[conceptId] || null;
}

export function questionPool({ focusSubject = null, focusSkill = null, flaggedIds = [] } = {}) {
  const flagged = new Set(flaggedIds);
  return ALL_QUESTIONS.filter((q) => !flagged.has(q.id)
    && (!focusSubject || q.subject === focusSubject)
    && (focusSkill ? skillKey(q) === focusSkill || q.concept_ids.includes(focusSkill) : !q.optional));
}

export function prepareShuffledQuestion(question) {
  const indexed = question.options.map((option) => ({
    id: option.id,
    text: option.text,
    isCorrect: option.id === question.answer_key,
  }));
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...question,
    options: indexed.map(({ id, text }) => ({ id, text })),
    choices: indexed.map((c) => c.text),
    answerIndex: indexed.findIndex((c) => c.isCorrect),
    answer_key: indexed.find((c) => c.isCorrect)?.id ?? question.answer_key,
  };
}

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
  const dueConcepts = new Set(
    missedQueue.filter((entry) => entry.dueAt <= studyTurn).map((entry) => entry.concept_id).filter(Boolean)
  );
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

  const zone = ZONE_CONFIG[zoneId];
  const zoneSubjects = zone?.subjects ?? SUBJECTS;
  const zoneConcepts = new Set(zone?.conceptIds ?? []);
  const ranked = candidates.map((question) => {
    const stat = questionStats[question.id];
    const key = skillKey(question);
    const coveragePlay = askedThisMatch.length % 3 === 2;
    const conceptHit = question.concept_ids.some((id) => zoneConcepts.has(id) || dueConcepts.has(id));
    const score = (stat?.attempts ? 0 : 2)
      + (zoneSubjects.includes(question.subject) ? 1 : 0)
      + (conceptHit ? 1.5 : 0)
      + (key === focusSkill || question.concept_ids.includes(focusSkill) ? 5 : 0)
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

export function buildFreshMasteryQuizDeck() {
  const deck = ALL_QUESTIONS.map((q) => ({
    ...prepareShuffledQuestion(q),
    isSpacedReview: false,
  }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 12);
}
