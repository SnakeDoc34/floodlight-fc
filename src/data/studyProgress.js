const RECENT_LIMIT = 6;

export function skillKey(question) {
  return `${question.subject}|${question.skill ?? question.topic}`;
}

function readingAllowance(question) {
  const words = [question.prompt, ...question.choices].join(' ').trim().split(/\s+/).length;
  return 1000 * (10 + words / 3 + 4 * (question.difficulty - 1));
}

function studyEvidence(question, stat, review) {
  const recent = stat?.recent ?? [];
  const times = recent.filter((a) => Number.isFinite(a.ms)).map((a) => a.ms);
  const slowCorrect = recent.filter(
    (a) => a.outcome === 'correct' && a.ms > readingAllowance(question)
  ).length;
  // Keep a clean, quick answer from inheriting stale timing concerns.
  const latestCorrect = recent.at(-1);
  const answeredFluently = latestCorrect?.outcome === 'correct'
    && Number.isFinite(latestCorrect.ms) && latestCorrect.ms <= readingAllowance(question);
  return {
    misses: recent.filter((a) => a.outcome === 'miss').length,
    helped: recent.filter((a) => a.outcome === 'assisted').length,
    slowCorrect: answeredFluently ? 0 : slowCorrect,
    times,
    pending: Number(Boolean(review && review.reason !== 'pace')),
    newToGame: Number(!stat?.attempts && !recent.length),
  };
}

export function summarizeSkills(questions, questionStats, missedQueue, flaggedIds) {
  const queue = new Map(missedQueue.map((entry) => [entry.id, entry]));
  const flagged = new Set(flaggedIds);
  const skills = new Map();
  for (const question of questions) {
    if (question.optional || flagged.has(question.id)) continue;
    const key = skillKey(question);
    if (!skills.has(key)) {
      skills.set(key, {
        key, subject: question.subject, label: question.skill ?? question.topic,
        misses: 0, helped: 0, slowCorrect: 0, pending: 0, newToGame: 0, times: [],
      });
    }
    const skill = skills.get(key);
    const evidence = studyEvidence(question, questionStats[question.id], queue.get(question.id));
    for (const metric of ['misses', 'helped', 'slowCorrect', 'pending', 'newToGame']) {
      skill[metric] += evidence[metric];
    }
    skill.times.push(...evidence.times);
  }
  return [...skills.values()].map(({ times, ...skill }) => {
    times.sort((a, b) => a - b);
    const middle = Math.floor(times.length / 2);
    const median = times.length ? (times[middle] + times[Math.floor((times.length - 1) / 2)]) / 2 : null;
    return {
      ...skill,
      timed: times.length,
      medianSeconds: median === null ? null : Math.round(median / 1000),
      priority: 7 * skill.pending + (skill.slowCorrect >= 2 ? 2 : 0),
    };
  }).sort((a, b) => b.priority - a.priority || b.misses - a.misses || b.timed - a.timed);
}

export function recordStudyAttempt(state, question, { isCorrect, assisted, elapsedMs }) {
  const studyTurn = state.studyTurn + 1;
  const outcome = !isCorrect ? 'miss' : assisted ? 'assisted' : 'correct';
  const validTime = !assisted && Number.isFinite(elapsedMs) && elapsedMs >= 0 && elapsedMs <= 120_000;
  const ms = validTime ? Math.round(elapsedMs) : null;
  const previous = state.questionStats[question.id];
  const existing = state.missedQueue.find((entry) => entry.id === question.id);
  const earlyReview = existing?.dueAt > state.studyTurn;
  const stat = {
    ...previous,
    attempts: (previous?.attempts ?? 0) + Number(!assisted || !isCorrect),
    correct: (previous?.correct ?? 0) + Number(outcome === 'correct'),
    correctStreak: outcome === 'correct' ? (previous?.correctStreak ?? 0) + Number(!earlyReview) : 0,
    recent: [...(previous?.recent ?? []), { outcome, ms }].slice(-RECENT_LIMIT),
  };
  let nextReview = null;

  if (outcome === 'miss') {
    nextReview = {
      id: question.id,
      concept_id: question.concept_ids?.[0] ?? question.skill ?? null,
      dueAt: studyTurn + 2,
      clearedCount: 0,
      reason: 'miss',
    };
  } else if (assisted) {
    nextReview = {
      id: question.id, dueAt: studyTurn + 2, clearedCount: existing?.clearedCount ?? 0,
      reason: existing?.reason === 'miss' ? 'miss' : 'help',
    };
  } else if (earlyReview) {
    nextReview = existing;
  } else if (existing && existing.reason !== 'pace') {
    const clearedCount = existing.clearedCount + 1;
    if (clearedCount < 2) nextReview = { ...existing, dueAt: studyTurn + 4, clearedCount };
  } else if (studyEvidence(question, stat).slowCorrect >= 2) {
    nextReview = { id: question.id, dueAt: studyTurn + 3, clearedCount: 0, reason: 'pace' };
  }

  const missedQueue = state.missedQueue.filter((entry) => entry.id !== question.id);
  if (nextReview) missedQueue.push(nextReview);
  return {
    studyTurn, ms, missedQueue,
    questionStats: { ...state.questionStats, [question.id]: stat },
  };
}

export function restoreStudyProgress(data, questions) {
  const valid = new Set(questions.map((q) => q.id));
  const studyTurn = Number.isSafeInteger(data.studyTurn) && data.studyTurn >= 0 ? data.studyTurn : 0;
  const flaggedIds = [...new Set(Array.isArray(data.flaggedIds) ? data.flaggedIds.filter((id) => valid.has(id)) : [])];
  const questionStats = Object.fromEntries(Object.entries(data.questionStats ?? {})
    .filter(([id, stat]) => valid.has(id) && stat && Number.isFinite(stat.attempts))
    .map(([id, stat]) => [id, {
      attempts: stat.attempts,
      correct: Number.isFinite(stat.correct) ? stat.correct : 0,
      correctStreak: Number.isFinite(stat.correctStreak) ? stat.correctStreak : 0,
      recent: Array.isArray(stat.recent) ? stat.recent.filter((a) => a && ['correct', 'miss', 'assisted'].includes(a.outcome)).slice(-RECENT_LIMIT) : [],
    }]));
  const missedQueue = (Array.isArray(data.missedQueue) ? data.missedQueue : [])
    .filter((entry) => valid.has(entry?.id))
    .map((entry) => ({
      id: entry.id,
      concept_id: entry.concept_id ?? null,
      dueAt: Number.isSafeInteger(entry.dueAt) ? Math.min(entry.dueAt, studyTurn + 4) : studyTurn,
      clearedCount: entry.dueAt != null && entry.clearedCount === 1 ? 1 : 0,
      reason: ['miss', 'pace', 'help'].includes(entry.reason) ? entry.reason : 'miss',
    }));
  const missedLog = (Array.isArray(data.missedLog) ? data.missedLog : [])
    .filter((entry) => valid.has(entry?.id)).slice(0, 60);
  return { studyTurn, flaggedIds, questionStats, missedQueue, missedLog };
}
