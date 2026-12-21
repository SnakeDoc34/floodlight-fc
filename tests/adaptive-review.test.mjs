import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const bank = await vite.ssrLoadModule('/src/data/questionBank.js');
const progress = await vite.ssrLoadModule('/src/data/studyProgress.js');
const savedItems = new Map();
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: {
      getItem: (key) => savedItems.get(key) ?? null,
      setItem: (key, value) => savedItems.set(key, value),
      removeItem: (key) => savedItems.delete(key),
    },
    matchMedia: () => ({ matches: false }),
  },
});
const { useGameStore } = await vite.ssrLoadModule('/src/store/useGameStore.js');
const {
  ALL_QUESTIONS,
  SUBJECTS,
  ZONE_CONFIG,
  getQuestionById,
  pickNextQuestion,
} = bank;
const { recordStudyAttempt, restoreStudyProgress } = progress;
const example = getQuestionById('sci-q-001');
const empty = { studyTurn: 0, questionStats: {}, missedQueue: [] };

test('Science Cup bank has 36-40 questions across four units and eleven concepts', () => {
  assert.deepEqual(SUBJECTS, ['Cells', 'Weather', 'Simple Machines', 'Water Cycle']);
  assert.ok(ALL_QUESTIONS.length >= 36 && ALL_QUESTIONS.length <= 40);
  assert.equal(new Set(ALL_QUESTIONS.map((q) => q.id)).size, ALL_QUESTIONS.length);
  assert.equal(ZONE_CONFIG.backline.subjects[0], 'Cells');
  assert.equal(ZONE_CONFIG.midfield.subjects[0], 'Weather');
  assert.equal(ZONE_CONFIG.final_third.subjects[0], 'Simple Machines');
  assert.ok(ZONE_CONFIG.cup_final.subjects.includes('Water Cycle'));
  for (const q of ALL_QUESTIONS) {
    assert.ok(q.prompt && q.hint && q.explanation && q.choices[q.answerIndex], q.id);
    assert.equal(q.choices.length, 4);
    assert.ok(q.concept_ids.length >= 1);
  }
});

test('a miss stays queued until two spaced independent successes', () => {
  const missed = recordStudyAttempt(empty, example, { isCorrect: false, elapsedMs: 4000 });
  assert.equal(missed.missedQueue[0].id, example.id);
  const tooEarly = recordStudyAttempt(missed, example, { isCorrect: true, elapsedMs: 4000 });
  assert.equal(tooEarly.missedQueue[0].clearedCount, 0);
  const helped = recordStudyAttempt({ ...missed, studyTurn: 3 }, example, { isCorrect: true, assisted: true, elapsedMs: 500 });
  assert.equal(helped.missedQueue[0].clearedCount, 0);
  const firstClear = recordStudyAttempt({ ...helped, studyTurn: 6 }, example, { isCorrect: true, elapsedMs: 5000 });
  assert.equal(firstClear.missedQueue[0].clearedCount, 1);
  const cleared = recordStudyAttempt({ ...firstClear, studyTurn: 11 }, example, { isCorrect: true, elapsedMs: 7000 });
  assert.equal(cleared.missedQueue.length, 0);
});

test('an overdue miss is preferred, while subject drills stay in the chosen unit', () => {
  const opts = { zoneId: 'backline', studyTurn: 41, missedQueue: [{ id: example.id, dueAt: 39, reason: 'miss' }] };
  assert.equal(pickNextQuestion(opts).id, example.id);
  assert.equal(pickNextQuestion({ ...opts, focusSubject: 'Weather' }).subject, 'Weather');
});

test('older saves drop unknown ids and keep valid Science Cup misses', () => {
  const restored = restoreStudyProgress({
    questionStats: { 'his-11': { attempts: 2 }, [example.id]: { attempts: 1 } },
    missedQueue: [{ id: 'his-11', dueAt: 12 }, { id: example.id, clearedCount: 1, dueAt: 12 }],
    missedLog: [{ id: 'his-11' }],
  }, ALL_QUESTIONS);
  assert.deepEqual(Object.keys(restored.questionStats), [example.id]);
  assert.deepEqual(restored.missedLog, []);
});

test('match misses roll into the parent report log and seed helper works', () => {
  const state = () => useGameStore.getState();
  state().resetProgress();
  state().startMatch('local_derby', 'Cells');
  const q = state().match.currentQuestion;
  const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex);
  state().answerCurrentQuestion(wrong);
  assert.equal(state().match.phase, 'recovery');
  assert.equal(state().missedLog[0].id, q.id);
  assert.ok(state().attemptLog[0].attempt_id);
  assert.equal(state().attemptLog[0].first_attempt, true);
  const liveMissId = state().missedLog[0].id;
  state().seedSampleMissedConcepts();
  assert.ok(state().missedLog.some((item) => item.id === liveMissId));
  assert.ok(state().missedLog.length >= 4);
});
