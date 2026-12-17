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
  },
});
const { useGameStore, FINAL_CHANCE_QUIZ_KEY } = await vite.ssrLoadModule('/src/store/useGameStore.js');
const {
  ALL_QUESTIONS,
  FINALS_QUESTIONS,
  MASTERY_QUIZ_QUESTIONS,
  SUBJECTS,
  getQuestionById,
  pickNextQuestion,
  buildFreshMasteryQuizDeck,
} = bank;
const { recordStudyAttempt, restoreStudyProgress, skillKey, summarizeSkills } = progress;
const example = getQuestionById('his-11');
const empty = { studyTurn: 0, questionStats: {}, missedQueue: [] };

test('Humanities bank and fresh 20Q Mastery Quiz have zero duplicate prompts and cover all 5 pillars', () => {
  assert.deepEqual(SUBJECTS, ['History', 'Geography', 'Literature', 'Poetry & Writing', 'Bible']);
  assert.equal(new Set(ALL_QUESTIONS.map((q) => q.id)).size, ALL_QUESTIONS.length);
  assert.equal(MASTERY_QUIZ_QUESTIONS.length, 20);
  for (const subj of SUBJECTS) {
    assert.equal(MASTERY_QUIZ_QUESTIONS.filter((q) => q.subject === subj).length, 4);
  }
  const allPrompts = new Set(ALL_QUESTIONS.map((q) => q.prompt));
  for (const mq of MASTERY_QUIZ_QUESTIONS) {
    assert.ok(!allPrompts.has(mq.prompt), `Duplicate prompt found: ${mq.id}`);
    assert.ok(mq.prompt && mq.hint && mq.explanation && mq.choices[mq.answerIndex], mq.id);
    assert.equal(new Set(mq.choices).size, 4, mq.id);
  }
  assert.equal(FINALS_QUESTIONS.length, 78);
});

test('a miss stays queued until two spaced independent successes', () => {
  const missed = recordStudyAttempt(empty, example, { isCorrect: false, elapsedMs: 4000 });
  assert.deepEqual(missed.missedQueue, [{ id: example.id, clearedCount: 0, dueAt: 3, reason: 'miss' }]);
  const tooEarly = recordStudyAttempt(missed, example, { isCorrect: true, elapsedMs: 4000 });
  assert.equal(tooEarly.missedQueue[0].clearedCount, 0);
  const helped = recordStudyAttempt({ ...missed, studyTurn: 3 }, example, { isCorrect: true, assisted: true, elapsedMs: 500 });
  assert.equal(helped.missedQueue[0].clearedCount, 0);
  assert.equal(helped.ms, null);
  const firstClear = recordStudyAttempt({ ...helped, studyTurn: 6 }, example, { isCorrect: true, elapsedMs: 5000 });
  assert.equal(firstClear.missedQueue[0].clearedCount, 1);
  const cleared = recordStudyAttempt({ ...firstClear, studyTurn: 11 }, example, { isCorrect: true, elapsedMs: 7000 });
  assert.equal(cleared.missedQueue.length, 0);
});

test('an overdue miss crosses zones and matches, while subject drills and flags are respected', () => {
  const opts = { zoneId: 'backline', studyTurn: 41, missedQueue: [{ id: example.id, dueAt: 39, reason: 'miss' }] };
  assert.equal(pickNextQuestion(opts).id, example.id);
  assert.equal(pickNextQuestion({ ...opts, focusSubject: 'Bible' }).subject, 'Bible');
  assert.notEqual(pickNextQuestion({ ...opts, askedThisMatch: [example.id] }).id, example.id);
  assert.notEqual(pickNextQuestion({ ...opts, flaggedIds: [example.id] }).id, example.id);
  assert.equal(pickNextQuestion(opts).isSpacedReview, true);
});

test('one slow correct answer stays quiet and repeated slow correct answers earn review', () => {
  const first = recordStudyAttempt(empty, example, { isCorrect: true, elapsedMs: 40_000 });
  assert.equal(first.missedQueue.length, 0);
  const repeated = recordStudyAttempt(first, example, { isCorrect: true, elapsedMs: 50_000 });
  assert.equal(repeated.missedQueue[0].reason, 'pace');
  const [skill] = summarizeSkills([example], repeated.questionStats, repeated.missedQueue, []);
  assert.equal(skill.key, skillKey(example));
  assert.equal(skill.medianSeconds, 45);
  assert.equal(skill.priority, 2);
  const quick = recordStudyAttempt({ ...repeated, studyTurn: 5 }, example, { isCorrect: true, elapsedMs: 6000 });
  assert.equal(quick.missedQueue.length, 0);
  assert.equal(summarizeSkills([example], quick.questionStats, [], [])[0].priority, 0);
});

test('older saves keep valid Humanities misses and remove retired/non-Humanities items', () => {
  const restored = restoreStudyProgress({
    questionStats: { 'sci-01': { attempts: 2 }, [example.id]: { attempts: 1 } },
    missedQueue: [{ id: 'lit-15', dueTurn: 12 }, { id: example.id, clearedCount: 1, dueTurn: 12 }],
    missedLog: [{ id: 'lit-15' }],
  }, ALL_QUESTIONS);
  assert.equal(restored.studyTurn, 0);
  assert.deepEqual(Object.keys(restored.questionStats), [example.id]);
  assert.deepEqual(restored.missedLog, []);
  assert.deepEqual(restored.missedQueue, [{ id: example.id, dueAt: 0, clearedCount: 0, reason: 'miss' }]);
});

test('Fresh 20Q Mastery Quiz awards 0 XP below 85%, 100 XP at 85%, 500 XP at 100%, resumes cleanly, and enforces one attempt', () => {
  const deck = buildFreshMasteryQuizDeck();
  assert.equal(deck.length, 20);

  const state = () => useGameStore.getState();

  // Attempt A: 80% (16/20, below 85%) -> 0 XP
  savedItems.clear();
  useGameStore.setState({ finalChanceQuiz: { status: 'not_started', deck: [], answers: [] }, xp: 0 });
  state().startMasteryExam();
  for (let i = 0; i < 20; i += 1) {
    const q = state().match.currentQuestion;
    const wrong = q.choices.findIndex((_, idx) => idx !== q.answerIndex);
    state().answerCurrentQuestion(i < 16 ? q.answerIndex : wrong);
    state().advanceMatchStep();
  }
  assert.equal(state().match.phase, 'fulltime');
  assert.equal(state().match.xpAwarded, 0);
  assert.equal(state().xp, 0);

  // Attempt B: 85% (17/20) with exit & resume -> +100 XP + locked in Review mode
  savedItems.clear();
  useGameStore.setState({ finalChanceQuiz: { status: 'not_started', deck: [], answers: [] }, xp: 0 });
  state().startMasteryExam();
  for (let i = 0; i < 10; i += 1) {
    const q = state().match.currentQuestion;
    state().answerCurrentQuestion(q.answerIndex);
    state().advanceMatchStep();
  }
  state().setScreen('menu');
  state().startMasteryExam();
  assert.equal(state().match.turn, 10);
  for (let i = 10; i < 20; i += 1) {
    const q = state().match.currentQuestion;
    const wrong = q.choices.findIndex((_, idx) => idx !== q.answerIndex);
    state().answerCurrentQuestion(i < 17 ? q.answerIndex : wrong);
    state().advanceMatchStep();
  }
  assert.equal(state().match.phase, 'fulltime');
  assert.equal(state().match.xpAwarded, 100);
  assert.equal(state().xp, 100);
  assert.equal(state().finalChanceQuiz.status, 'completed');

  // Re-opening after completion goes directly to Review mode and does NOT award extra XP
  state().startMasteryExam();
  assert.equal(state().match.phase, 'fulltime');
  assert.equal(state().xp, 100);

  // Attempt C (fresh browser): 100% (20/20) -> +500 XP
  savedItems.clear();
  useGameStore.setState({ finalChanceQuiz: { status: 'not_started', deck: [], answers: [] }, xp: 0 });
  state().startMasteryExam();
  for (let i = 0; i < 20; i += 1) {
    const q = state().match.currentQuestion;
    state().answerCurrentQuestion(q.answerIndex);
    state().advanceMatchStep();
  }
  assert.equal(state().match.phase, 'fulltime');
  assert.equal(state().match.xpAwarded, 500);
  assert.equal(state().xp, 500);
  assert.ok(savedItems.get(FINAL_CHANCE_QUIZ_KEY));
});

test('match actions record only the first attempt and persist help and flags', () => {
  const state = () => useGameStore.getState();
  state().resetProgress();
  state().startMatch('local_derby', 'History');
  const q = state().match.currentQuestion;
  state().setQuestionClockRunning(true);
  assert.notEqual(state().match.clockStartedAt, null);
  state().setQuestionClockRunning(false);
  assert.equal(state().match.clockStartedAt, null);
  state().setQuestionClockRunning(true);
  const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex);
  state().answerCurrentQuestion(wrong);
  assert.equal(state().match.phase, 'recovery');
  assert.equal(state().missedLog[0].id, q.id);
  assert.ok(Number.isFinite(state().missedLog[0].elapsedMs));
  state().answerCurrentQuestion(q.answerIndex);
  assert.equal(state().match.phase, 'feedback');
  assert.equal(state().studyTurn, 1);
  assert.equal(state().missedQueue[0].clearedCount, 0);
  assert.equal(state().questionStats[q.id].correct, 0);
  state().advanceMatchStep();
  const id = state().match.currentQuestion.id;
  state().flagCurrentQuestion();
  assert.ok(state().flaggedIds.includes(id));
  assert.notEqual(state().match.currentQuestion.id, id);
  assert.equal(state().studyTurn, 1);
  const subbed = state().match.currentQuestion.id;
  state().useSuperSub();
  assert.equal(state().questionStats[subbed].recent[0].outcome, 'assisted');
  assert.equal(state().questionStats[subbed].recent[0].ms, null);
  const saved = state().exportSaveJSON();
  state().resetProgress();
  assert.equal(state().importSaveJSON(saved).ok, true);
  assert.equal(state().studyTurn, 2);
  assert.ok(state().flaggedIds.includes(id));
  assert.equal(state().questionStats[id], undefined);
  state().restoreFlaggedQuestion(id);
  assert.equal(state().flaggedIds.length, 0);
});
