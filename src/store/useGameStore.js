import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ALL_KNOWN_QUESTIONS,
  FINALS_QUESTIONS,
  SUBJECTS,
  ZONE_CONFIG,
  buildFreshMasteryQuizDeck,
  pickNextQuestion,
  questionPool,
} from '../data/questionBank';
import { recordStudyAttempt, restoreStudyProgress } from '../data/studyProgress';
import {
  createInitialMasteryMap,
  isConceptMastered,
  recordConceptMastery,
} from '../data/mastery';
import { SCHEMA_VERSION } from '../data/scienceCup/schema';
import { SCIENCE_QUESTIONS } from '../data/scienceCup/questions';
import { SPECIMEN_BY_CONCEPT } from '../data/scienceCup/specimenCards';
import {
  BALL_TRAILS,
  BOOT_TIERS,
  GOAL_EXPLOSIONS,
  JERSEY_COLORS,
  PACK_TIERS,
  SQUAD_CARDS,
  STADIUM_THEMES,
  TOURNAMENTS,
} from '../data/catalog';
import { soundManager } from '../engine/SoundManager';

export const FINAL_CHANCE_QUIZ_KEY = 'ffc-science-cup-mixed-exam-v01';

const INITIAL_FINAL_CHANCE_QUIZ = {
  status: 'not_started', // 'not_started' | 'in_progress' | 'completed'
  deck: [],
  answers: [], // [{ questionId, subject, topic, prompt, chosenIndex, chosenText, correctText, explanation, isCorrect }]
  correctCount: 0,
  scorePct: 0,
  xpAwarded: 0,
  coinsEarned: 0,
  masteryTier: null, // 'perfect_100' | 'mastery_80' | 'below_80'
  breakdown: {},
  completedAt: null,
};

const INITIAL_MATCH = {
  active: false,
  isMasteryExam: false,
  examDeck: [],
  examBreakdown: {},
  examMissedItems: [],
  xpAwarded: 0,
  masteryTier: null,
  tournamentId: 'local_derby',
  focusSubject: null,
  focusSkill: null,
  half: 1,
  turn: 0,
  questionsPerHalf: 5,
  homeScore: 0,
  awayScore: 0,
  momentum: 25,
  streak: 0,
  zoneId: 'backline',
  phase: 'question', // 'question' | 'feedback' | 'recovery' | 'power_shot_prompt' | 'halftime_minigame' | 'fulltime'
  currentQuestion: null,
  selectedChoice: null,
  usedHelp: false,
  clockStartedAt: null,
  elapsedMs: 0,
  lastWasCorrect: null,
  eliminatedChoices: [],
  askedThisMatch: [],
  doubleCoinsActive: false,
  coinsEarned: 0,
  halftimeMinigameId: 'free_kick',
  powerShotMinigame: false,
  correctCount: 0,
  attemptCount: 0,
};

function readLegacyExamXp() {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = window.localStorage.getItem('ffc-exam-20261216');
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Number.isFinite(parsed?.xp) ? parsed.xp : 0;
  } catch {
    return 0;
  }
}

function readPersistedFinalChanceQuiz() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(FINAL_CHANCE_QUIZ_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && ['not_started', 'in_progress', 'completed'].includes(parsed.status)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writePersistedFinalChanceQuiz(quizState) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(FINAL_CHANCE_QUIZ_KEY, JSON.stringify(quizState));
  } catch {
    // ignore storage quota errors
  }
}

function pickMatchQuestion(state, { zoneId, focusSubject, focusSkill, askedThisMatch }) {
  return pickNextQuestion({
    zoneId,
    focusSubject,
    focusSkill,
    askedThisMatch,
    missedQueue: state.missedQueue,
    questionStats: state.questionStats,
    flaggedIds: state.flaggedIds,
    studyTurn: state.studyTurn,
  });
}

function showQuestion(question, askedThisMatch) {
  return {
    phase: 'question',
    currentQuestion: question,
    askedThisMatch: [...askedThisMatch, question.id],
    selectedChoice: null,
    lastWasCorrect: null,
    usedHelp: false,
    eliminatedChoices: [],
    clockStartedAt: null,
    elapsedMs: 0,
  };
}

function utcNow() {
  return new Date().toISOString();
}

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function recordAttemptAndMastery(state, question, {
  isCorrect,
  assisted,
  isRecovery,
  elapsedMs,
  mode,
}) {
  const now = utcNow();
  const sessionId = state.sessionId || makeId('session');
  const firstAttempt = !isRecovery;
  const attempt = {
    schema_version: SCHEMA_VERSION,
    attempt_id: makeId('attempt'),
    question_id: question.question_id || question.id,
    question_version: question.version || '1.0.0',
    concept_ids: question.concept_ids || [],
    session_id: sessionId,
    mode,
    first_attempt: firstAttempt,
    correctness: Boolean(isCorrect),
    retry_index: isRecovery ? 1 : 0,
    active_ms: Number.isFinite(elapsedMs) ? Math.round(elapsedMs) : null,
    time: now,
  };
  const masteryByConcept = recordConceptMastery(state.masteryByConcept, question.concept_ids || [], {
    questionId: question.id,
    firstAttempt,
    correct: isCorrect,
    hinted: assisted,
    now,
  });
  const newlyUnlocked = [];
  const unlockedSpecimens = [...(state.unlockedSpecimens || [])];
  for (const conceptId of question.concept_ids || []) {
    if (isConceptMastered(masteryByConcept[conceptId]) && !unlockedSpecimens.includes(conceptId)) {
      unlockedSpecimens.push(conceptId);
      newlyUnlocked.push(SPECIMEN_BY_CONCEPT[conceptId]);
    }
  }
  return {
    sessionId,
    attemptLog: [attempt, ...(state.attemptLog || [])].slice(0, 400),
    masteryByConcept,
    unlockedSpecimens,
    pendingSpecimen: newlyUnlocked[0] || state.pendingSpecimen || null,
  };
}

function getSystemReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function computeXpRank(xp = 0) {
  if (xp >= 1500) return { level: 5, title: 'Science Cup Legend', nextAt: null };
  if (xp >= 800) return { level: 4, title: 'Champions Captain', nextAt: 1500 };
  if (xp >= 400) return { level: 3, title: 'First Team Ace', nextAt: 800 };
  if (xp >= 100) return { level: 2, title: 'Varsity Striker', nextAt: 400 };
  return { level: 1, title: 'Academy Scholar', nextAt: 100 };
}

export function computeSubjectMastery(questionStats) {
  const bySubject = {};
  SUBJECTS.forEach((subj) => {
    const subjQuestions = FINALS_QUESTIONS.filter((q) => q.subject === subj);
    let attempts = 0;
    let correct = 0;
    let mastered = 0;
    subjQuestions.forEach((q) => {
      const s = questionStats[q.id];
      if (s) {
        attempts += s.attempts;
        correct += s.correct;
        if (s.correctStreak >= 2) mastered += 1;
      }
    });
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
    const coverage = subjQuestions.length > 0 ? mastered / subjQuestions.length : 0;
    let stars = 0;
    if (attempts > 0) {
      if (accuracy >= 90 && coverage >= 0.55) stars = 5;
      else if (accuracy >= 80 && coverage >= 0.35) stars = 4;
      else if (accuracy >= 70 && coverage >= 0.15) stars = 3;
      else if (accuracy >= 55) stars = 2;
      else stars = 1;
    }
    bySubject[subj] = {
      subject: subj,
      totalQuestions: subjQuestions.length,
      masteredCount: mastered,
      attempts,
      correct,
      accuracy,
      stars,
    };
  });
  return bySubject;
}

export function computeClubOvr({ unlockedSquad, bootLevel, questionStats, xp = 0 }) {
  const squadBoost = unlockedSquad.reduce((sum, id) => {
    const card = SQUAD_CARDS.find((c) => c.id === id);
    return sum + (card ? card.ovrBoost : 0);
  }, 0);
  const bootBoost = BOOT_TIERS[bootLevel]?.ovrBoost || 0;
  const mastery = computeSubjectMastery(questionStats);
  const totalStars = Object.values(mastery).reduce((s, m) => s + m.stars, 0);
  const starBoost = Math.floor(totalStars / 3);
  const xpBoost = Math.min(4, Math.floor(xp / 250));
  const raw = 70 + Math.min(13, Math.round(squadBoost * 0.6)) + bootBoost + starBoost + xpBoost;
  return Math.min(99, Math.max(70, raw));
}

export const useGameStore = create(
  persist(
    (set, get) => ({
      // Navigation & Camera
      screen: 'menu',
      cameraState: 'orbit',
      ballPos: [0, 0.32, 0],
      ballTarget: [0, 0.32, 0],
      ballMode: 'idle',
      goalEventId: 0,
      crossbarEventId: 0,
      activeMinigame: null,

      // Persistent Progression
      xp: readLegacyExamXp(),
      bestMasteryPct: 0,
      masteryExamHistory: [],
      finalChanceQuiz: readPersistedFinalChanceQuiz() || { ...INITIAL_FINAL_CHANCE_QUIZ },
      coins: 180,
      bootLevel: 0,
      unlockedSquad: ['sq_captain_10'],
      unlockedThemes: ['champions_night'],
      unlockedJerseys: ['cyan_strike'],
      unlockedTrails: ['classic_white'],
      unlockedExplosions: ['confetti'],
      equippedTheme: 'champions_night',
      equippedJersey: 'cyan_strike',
      equippedTrail: 'classic_white',
      equippedExplosion: 'confetti',
      perks: {
        varReview: 2,
        superSub: 1,
        doubleCoins: 1,
      },

      // Academic Telemetry & Spaced Repetition
      questionStats: {},
      studyTurn: 0,
      flaggedIds: [],
      missedQueue: [],
      missedLog: [],
      matchHistory: [],
      schema_version: SCHEMA_VERSION,
      sessionId: null,
      attemptLog: [],
      masteryByConcept: createInitialMasteryMap(),
      unlockedSpecimens: [],
      pendingSpecimen: null,

      // Active Match
      match: { ...INITIAL_MATCH },

      // Pack Walkout State
      lastPackReward: null,

      // Settings
      muted: false,
      volume: 0.7,
      reducedMotion: getSystemReducedMotion(),
      gamepadName: null,

      setGamepadName: (name) => set({ gamepadName: name }),

      setScreen: (screen) => {
        soundManager.playUiClick();
        const camMap = {
          menu: 'orbit',
          match: 'sideline',
          training: 'orbit',
          packs: 'tunnel',
          clubhouse: 'orbit',
          report: 'orbit',
        };
        set({
          screen,
          cameraState: camMap[screen] || 'orbit',
          activeMinigame: null,
        });
      },

      setAudioSettings: ({ muted, volume }) => {
        if (typeof muted === 'boolean') {
          soundManager.setMuted(muted);
          set({ muted });
        }
        if (typeof volume === 'number') {
          soundManager.setVolume(volume);
          set({ volume });
        }
      },

      setReducedMotion: (val) => set({ reducedMotion: val }),

      // Start, resume, or review the Mixed Science Exam
      startMasteryExam: () => {
        const state = get();
        const savedQuiz = readPersistedFinalChanceQuiz() || state.finalChanceQuiz;

        // If already completed, open locked Review Verdict (one attempt only!)
        if (savedQuiz?.status === 'completed') {
          const missedItems = (savedQuiz.answers || [])
            .filter((a) => !a.isCorrect)
            .map((a) => ({
              id: a.questionId,
              subject: a.subject,
              topic: a.topic,
              prompt: a.prompt,
              wrongAnswer: a.chosenText,
              correctAnswer: a.correctText,
              explanation: a.explanation,
            }));
          soundManager.playUiClick();
          set({
            screen: 'match',
            cameraState: 'orbit',
            ballMode: 'idle',
            activeMinigame: null,
            finalChanceQuiz: savedQuiz,
            match: {
              ...INITIAL_MATCH,
              active: true,
              isMasteryExam: true,
              examDeck: savedQuiz.deck || [],
              examBreakdown: savedQuiz.breakdown || {},
              examMissedItems: missedItems,
              xpAwarded: savedQuiz.xpAwarded || 0,
              masteryTier: savedQuiz.masteryTier || 'below_80',
              coinsEarned: savedQuiz.coinsEarned || 0,
              turn: (savedQuiz.deck || []).length,
              questionsPerHalf: (savedQuiz.deck || []).length || 20,
              correctCount: savedQuiz.correctCount || 0,
              attemptCount: (savedQuiz.deck || []).length || 20,
              phase: 'fulltime',
            },
          });
          return;
        }

        // If in progress, resume cleanly at exact saved turn & answers
        if (savedQuiz?.status === 'in_progress' && Array.isArray(savedQuiz.deck) && savedQuiz.deck.length > 0) {
          const answeredCount = savedQuiz.answers?.length || 0;
          if (answeredCount < savedQuiz.deck.length) {
            const currentQ = savedQuiz.deck[answeredCount];
            const missedItems = (savedQuiz.answers || [])
              .filter((a) => !a.isCorrect)
              .map((a) => ({
                id: a.questionId,
                subject: a.subject,
                topic: a.topic,
                prompt: a.prompt,
                wrongAnswer: a.chosenText,
                correctAnswer: a.correctText,
                explanation: a.explanation,
              }));
            const awayCount = (savedQuiz.answers || []).filter((a) => !a.isCorrect).length;
            const correctCount = (savedQuiz.answers || []).filter((a) => a.isCorrect).length;
            soundManager.playWhistle(false);
            set({
              screen: 'match',
              cameraState: 'sideline',
              ballPos: [0, 0.32, 0],
              ballTarget: [0, 0.32, 0],
              ballMode: 'idle',
              activeMinigame: null,
              finalChanceQuiz: savedQuiz,
              match: {
                ...INITIAL_MATCH,
                active: true,
                isMasteryExam: true,
                examDeck: savedQuiz.deck,
                examBreakdown: savedQuiz.breakdown || {},
                examMissedItems: missedItems,
                tournamentId: 'world_championship',
                turn: answeredCount,
                questionsPerHalf: savedQuiz.deck.length,
                zoneId: 'mastery_exam',
                correctCount,
                attemptCount: answeredCount,
                awayScore: awayCount,
                homeScore: Math.floor(correctCount / 3),
                coinsEarned: savedQuiz.coinsEarned || 0,
                ...showQuestion(
                  currentQ,
                  savedQuiz.deck.slice(0, answeredCount).map((q) => q.id)
                ),
              },
            });
            return;
          }
        }

        // Start fresh One-Chance attempt
        const deck = buildFreshMasteryQuizDeck();
        if (!deck.length) return;
        const firstQ = deck[0];
        const initialBreakdown = {};
        SUBJECTS.forEach((s) => {
          initialBreakdown[s] = { correct: 0, total: 0 };
        });

        const freshQuizState = {
          ...INITIAL_FINAL_CHANCE_QUIZ,
          status: 'in_progress',
          deck,
          breakdown: initialBreakdown,
        };
        writePersistedFinalChanceQuiz(freshQuizState);

        soundManager.playWhistle(true);
        soundManager.playCrowdSwell(1.1);

        set({
          screen: 'match',
          cameraState: 'sideline',
          ballPos: [0, 0.32, 0],
          ballTarget: [0, 0.32, 0],
          ballMode: 'idle',
          activeMinigame: null,
          finalChanceQuiz: freshQuizState,
          match: {
            ...INITIAL_MATCH,
            active: true,
            isMasteryExam: true,
            examDeck: deck,
            examBreakdown: initialBreakdown,
            examMissedItems: [],
            tournamentId: 'world_championship',
            focusSubject: null,
            focusSkill: null,
            half: 1,
            turn: 0,
            questionsPerHalf: deck.length,
            zoneId: 'mastery_exam',
            ...showQuestion(firstQ, []),
          },
        });
      },

      // Start Regular Study Fixture or Focused Drill
      startMatch: (tournamentId = 'local_derby', focusSubject = null, focusSkill = null) => {
        const tournament = TOURNAMENTS.find((t) => t.id === tournamentId) || TOURNAMENTS[0];
        const state = get();
        const initialZone = tournament.isCupFinal ? 'cup_final' : 'backline';
        const firstQ = pickMatchQuestion(state, { zoneId: initialZone, focusSubject, focusSkill, askedThisMatch: [] });
        if (!firstQ) return;

        soundManager.playWhistle(false);
        soundManager.playCrowdSwell(0.9);

        set({
          screen: 'match',
          sessionId: makeId('session'),
          cameraState: 'sideline',
          ballPos: [0, 0.32, ZONE_CONFIG[initialZone].pitchZ],
          ballTarget: [0, 0.32, ZONE_CONFIG[initialZone].pitchZ],
          ballMode: 'idle',
          activeMinigame: null,
          match: {
            ...INITIAL_MATCH,
            active: true,
            isMasteryExam: false,
            tournamentId: tournament.id,
            focusSubject,
            focusSkill,
            questionsPerHalf: tournament.questionsPerHalf,
            zoneId: initialZone,
            ...showQuestion(firstQ, []),
          },
        });
      },

      setQuestionClockRunning: (running) => {
        const { match, screen } = get();
        const shouldRun = running && screen === 'match' && match.phase === 'question' && !match.usedHelp;
        if ((match.clockStartedAt !== null) === shouldRun) return;
        const now = performance.now();
        set({
          match: {
            ...match,
            clockStartedAt: shouldRun ? now : null,
            elapsedMs: shouldRun ? match.elapsedMs : match.elapsedMs + now - match.clockStartedAt,
          },
        });
      },

      flagCurrentQuestion: () => {
        const state = get();
        const m = state.match;
        if (state.screen !== 'match' || m.isMasteryExam || m.phase !== 'question' || !m.currentQuestion) return;
        const flaggedIds = [...state.flaggedIds, m.currentQuestion.id];
        if (!questionPool({ focusSubject: m.currentQuestion.subject, flaggedIds }).length) return;
        const nextQ = pickMatchQuestion({ ...state, flaggedIds }, m);
        if (!nextQ) return;
        set({
          flaggedIds,
          match: { ...m, ...showQuestion(nextQ, m.askedThisMatch) },
        });
      },

      restoreFlaggedQuestion: (id) => {
        set((state) => ({
          flaggedIds: state.flaggedIds.filter((flaggedId) => flaggedId !== id),
        }));
      },

      answerCurrentQuestion: (choiceIndex, { superSub = false } = {}) => {
        const state = get();
        const m = state.match;
        const q = m.currentQuestion;
        if (
          state.screen !== 'match' ||
          !q ||
          (m.phase !== 'question' && m.phase !== 'recovery') ||
          !Number.isInteger(choiceIndex) ||
          !q.choices[choiceIndex] ||
          m.eliminatedChoices.includes(choiceIndex)
        ) {
          return;
        }

        const isCorrect = choiceIndex === q.answerIndex;
        const isRecovery = m.phase === 'recovery';
        const assisted = !m.isMasteryExam && (m.usedHelp || superSub || isRecovery);
        const finishedClock = { elapsedMs: m.elapsedMs, clockStartedAt: null, usedHelp: assisted };
        const studyUpdate = {};

        const liveElapsed =
          m.clockStartedAt === null ? null : m.elapsedMs + performance.now() - m.clockStartedAt;
        Object.assign(
          studyUpdate,
          recordAttemptAndMastery(state, q, {
            isCorrect,
            assisted,
            isRecovery,
            elapsedMs: liveElapsed,
            mode: m.isMasteryExam ? 'mixed_exam' : isRecovery ? 'recovery' : 'match',
          })
        );

        if (!isRecovery) {
          const { ms, ...progress } = recordStudyAttempt(state, q, {
            isCorrect,
            assisted,
            elapsedMs: liveElapsed,
          });
          Object.assign(studyUpdate, progress);
          finishedClock.elapsedMs = ms ?? 0;

          if (!isCorrect) {
            studyUpdate.missedLog = [
              {
                id: q.id,
                subject: q.subject,
                topic: q.topic,
                prompt: q.prompt,
                concept_id: q.concept_ids?.[0] || q.skill,
                concept_ids: q.concept_ids || [],
                wrongAnswer: q.choices[choiceIndex],
                correctAnswer: q.choices[q.answerIndex],
                explanation: q.explanation,
                elapsedMs: ms,
                timestamp: Date.now(),
                time: utcNow(),
              },
              ...state.missedLog.filter((entry) => entry.id !== q.id),
            ].slice(0, 60);
          }
        }

        const matchAccuracy = {
          correctCount: m.correctCount + Number(isCorrect && !assisted),
          attemptCount: m.attemptCount + Number(!isRecovery && (!assisted || !isCorrect)),
        };

        // ONE-CHANCE HUMANITIES MASTERY QUIZ BRANCH
        if (m.isMasteryExam) {
          // Guard against duplicate locks on same question index
          if ((state.finalChanceQuiz.answers?.length || 0) !== m.turn) return;

          const prevSubj = m.examBreakdown[q.subject] || { correct: 0, total: 0 };
          const nextBreakdown = {
            ...m.examBreakdown,
            [q.subject]: {
              correct: prevSubj.correct + (isCorrect ? 1 : 0),
              total: prevSubj.total + 1,
            },
          };
          const answerRecord = {
            questionId: q.id,
            subject: q.subject,
            topic: q.topic,
            prompt: q.prompt,
            chosenIndex: choiceIndex,
            chosenText: q.choices[choiceIndex],
            correctText: q.choices[q.answerIndex],
            explanation: q.explanation,
            isCorrect,
          };
          const nextQuizAnswers = [...(state.finalChanceQuiz.answers || []), answerRecord];
          const nextExamMissed = isCorrect
            ? m.examMissedItems
            : [
                ...m.examMissedItems,
                {
                  id: q.id,
                  subject: q.subject,
                  topic: q.topic,
                  prompt: q.prompt,
                  wrongAnswer: q.choices[choiceIndex],
                  correctAnswer: q.choices[q.answerIndex],
                  explanation: q.explanation,
                },
              ];

          const newStreak = isCorrect ? m.streak + 1 : 0;
          const newMomentum = isCorrect
            ? Math.min(100, m.momentum + 15)
            : Math.max(10, m.momentum - 15);
          const coinsDelta = isCorrect ? 15 : 0;

          const nextQuizState = {
            ...state.finalChanceQuiz,
            status: 'in_progress',
            answers: nextQuizAnswers,
            correctCount: matchAccuracy.correctCount,
            coinsEarned: (state.finalChanceQuiz.coinsEarned || 0) + coinsDelta,
            breakdown: nextBreakdown,
          };
          writePersistedFinalChanceQuiz(nextQuizState);

          if (isCorrect) {
            soundManager.playKick(1.1);
            soundManager.playStreakChime(newStreak);
            const scoredGoal = newStreak >= 3 && newStreak % 3 === 0;
            if (scoredGoal) setTimeout(() => soundManager.playGoalFanfare(), 350);

            set({
              coins: state.coins + coinsDelta,
              finalChanceQuiz: nextQuizState,
              ...studyUpdate,
              cameraState: scoredGoal ? 'bullet_time' : 'whip_pan',
              ballPos: scoredGoal ? [0, 0.32, -12] : state.ballTarget,
              ballTarget: scoredGoal
                ? [2.1, 1.85, -24.8]
                : [(Math.random() - 0.5) * 10, 0.32, -10 + (m.turn % 3) * -3],
              ballMode: scoredGoal ? 'power_shot' : 'pass',
              goalEventId: scoredGoal ? state.goalEventId + 1 : state.goalEventId,
              match: {
                ...m,
                phase: 'feedback',
                selectedChoice: choiceIndex,
                lastWasCorrect: true,
                streak: newStreak,
                momentum: newMomentum,
                homeScore: m.homeScore + (scoredGoal ? 1 : 0),
                coinsEarned: m.coinsEarned + coinsDelta,
                ...finishedClock,
                ...matchAccuracy,
                examBreakdown: nextBreakdown,
                examMissedItems: nextExamMissed,
              },
            });
          } else {
            soundManager.playWrongTackle();
            set({
              finalChanceQuiz: nextQuizState,
              ...studyUpdate,
              cameraState: 'sideline',
              ballTarget: [(Math.random() - 0.5) * 8, 0.32, 12],
              ballMode: 'pass',
              match: {
                ...m,
                phase: 'feedback',
                selectedChoice: choiceIndex,
                lastWasCorrect: false,
                streak: 0,
                momentum: newMomentum,
                awayScore: m.awayScore + 1,
                ...finishedClock,
                ...matchAccuracy,
                examBreakdown: nextBreakdown,
                examMissedItems: nextExamMissed,
              },
            });
          }
          return;
        }

        // REGULAR FIXTURE BRANCH
        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];
        const coinMult = tournament.coinMultiplier * (m.doubleCoinsActive ? 2 : 1);

        if (isCorrect) {
          const newStreak = isRecovery ? 0 : assisted ? m.streak : m.streak + 1;
          const newMomentum = Math.min(100, m.momentum + (isRecovery ? 14 : 25));
          const earned = Math.round((isRecovery ? 12 : 18 + newStreak * 4) * coinMult);

          let nextZone = m.zoneId;
          if (!tournament.isCupFinal && !isRecovery) {
            if (m.zoneId === 'backline') nextZone = 'midfield';
            else if (m.zoneId === 'midfield') nextZone = 'final_third';
          }

          const targetZ = ZONE_CONFIG[nextZone]?.pitchZ ?? 0;
          const targetX = (Math.random() - 0.5) * 8;

          soundManager.playKick(1.1);
          soundManager.playStreakChime(newStreak);

          const triggerPowerShot = !assisted && newStreak >= 3 && newStreak % 3 === 0;

          if (triggerPowerShot) {
            soundManager.playCrowdSwell(1.2);
            set({
              coins: state.coins + earned,
              ...studyUpdate,
              cameraState: 'whip_pan',
              ballTarget: [0, 0.32, -16],
              ballMode: 'pass',
              match: {
                ...m,
                phase: 'power_shot_prompt',
                selectedChoice: choiceIndex,
                lastWasCorrect: true,
                streak: newStreak,
                momentum: newMomentum,
                zoneId: tournament.isCupFinal ? 'cup_final' : 'final_third',
                coinsEarned: m.coinsEarned + earned,
                ...finishedClock,
                ...matchAccuracy,
              },
            });
          } else {
            set({
              coins: state.coins + earned,
              ...studyUpdate,
              cameraState: 'whip_pan',
              ballTarget: [targetX, 0.32, targetZ],
              ballMode: 'pass',
              match: {
                ...m,
                phase: 'feedback',
                selectedChoice: choiceIndex,
                lastWasCorrect: true,
                streak: newStreak,
                momentum: newMomentum,
                zoneId: nextZone,
                coinsEarned: m.coinsEarned + earned,
                ...finishedClock,
                ...matchAccuracy,
              },
            });
          }
        } else {
          soundManager.playWrongTackle();
          if (!isRecovery) {
            const nextEliminated = [...m.eliminatedChoices, choiceIndex];
            const counterZ = Math.min(16, (ZONE_CONFIG[m.zoneId]?.pitchZ ?? 0) + 6);
            set({
              ...studyUpdate,
              cameraState: 'sideline',
              ballTarget: [(Math.random() - 0.5) * 6, 0.32, counterZ],
              ballMode: 'pass',
              match: {
                ...m,
                phase: 'recovery',
                selectedChoice: choiceIndex,
                lastWasCorrect: false,
                streak: 0,
                momentum: Math.max(0, m.momentum - 18),
                eliminatedChoices: nextEliminated,
                ...finishedClock,
                ...matchAccuracy,
              },
            });
          } else {
            const opponentScored = m.momentum <= 20;
            if (opponentScored) soundManager.playWhistle(false);
            set({
              ...studyUpdate,
              cameraState: 'sideline',
              match: {
                ...m,
                phase: 'feedback',
                selectedChoice: choiceIndex,
                lastWasCorrect: false,
                streak: 0,
                awayScore: m.awayScore + (opponentScored ? 1 : 0),
                zoneId: tournament.isCupFinal ? 'cup_final' : 'backline',
                ...finishedClock,
                ...matchAccuracy,
              },
            });
          }
        }
      },

      triggerBulletTimeGoal: (scored = true, bonusCoins = 45) => {
        const state = get();
        const m = state.match;
        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];
        const coinMult = tournament.coinMultiplier * (m.doubleCoinsActive ? 2 : 1);
        const finalBonus = Math.round(bonusCoins * coinMult);

        if (scored) {
          soundManager.playKick(1.3);
          setTimeout(() => soundManager.playGoalFanfare(), 450);
          set({
            coins: state.coins + finalBonus,
            cameraState: 'bullet_time',
            ballPos: [0, 0.32, -13],
            ballTarget: [2.2, 1.9, -24.8],
            ballMode: 'power_shot',
            goalEventId: state.goalEventId + 1,
            activeMinigame: null,
            match: {
              ...m,
              phase: 'feedback',
              homeScore: m.homeScore + 1,
              momentum: 60,
              zoneId: tournament.isCupFinal ? 'cup_final' : 'midfield',
              coinsEarned: m.coinsEarned + finalBonus,
            },
          });
        } else {
          soundManager.playCrossbarClang();
          set({
            cameraState: 'sideline',
            crossbarEventId: state.crossbarEventId + 1,
            activeMinigame: null,
            match: {
              ...m,
              phase: 'feedback',
              momentum: 40,
            },
          });
        }
      },

      launchPowerShotFreeKick: () => {
        soundManager.playWhistle(false);
        set({
          activeMinigame: { id: 'free_kick', source: 'power_shot' },
        });
      },

      advanceMatchStep: () => {
        const state = get();
        const m = state.match;
        const nextTurn = m.turn + 1;

        if (m.isMasteryExam) {
          if (m.phase === 'fulltime') return;
          const totalQ = m.examDeck.length || 20;
          if (nextTurn >= totalQ) {
            // If already finalized, avoid double-crediting XP
            if (state.finalChanceQuiz.status === 'completed') {
              set({
                cameraState: 'orbit',
                ballMode: 'idle',
                match: { ...m, turn: nextTurn, phase: 'fulltime' },
              });
              return;
            }

            const scorePct = Math.round((m.correctCount / totalQ) * 100);
            let xpAwarded = 0;
            let masteryTier = 'below_85';
            let bonusCoins = 35;

            if (scorePct === 100) {
              xpAwarded = 500;
              masteryTier = 'perfect_100';
              bonusCoins = 200;
              soundManager.playGoalFanfare();
            } else if (m.correctCount * 100 >= 85 * totalQ) {
              xpAwarded = 100;
              masteryTier = 'mastery_85';
              bonusCoins = 100;
              soundManager.playGoalFanfare();
            } else {
              soundManager.playWhistle(true);
            }

            const completedQuizState = {
              ...state.finalChanceQuiz,
              status: 'completed',
              correctCount: m.correctCount,
              scorePct,
              xpAwarded,
              coinsEarned: m.coinsEarned + bonusCoins,
              masteryTier,
              breakdown: m.examBreakdown,
              completedAt: Date.now(),
            };
            writePersistedFinalChanceQuiz(completedQuizState);

            const examRecord = {
              id: `exam_${Date.now()}`,
              correctCount: m.correctCount,
              totalQuestions: totalQ,
              scorePct,
              xpAwarded,
              coinsEarned: m.coinsEarned + bonusCoins,
              breakdown: m.examBreakdown,
              timestamp: Date.now(),
            };

            set({
              xp: state.xp + xpAwarded,
              coins: state.coins + bonusCoins,
              bestMasteryPct: Math.max(state.bestMasteryPct || 0, scorePct),
              masteryExamHistory: [examRecord, ...(state.masteryExamHistory || [])].slice(0, 20),
              finalChanceQuiz: completedQuizState,
              cameraState: 'orbit',
              ballMode: 'idle',
              match: {
                ...m,
                turn: nextTurn,
                phase: 'fulltime',
                xpAwarded,
                masteryTier,
                coinsEarned: m.coinsEarned + bonusCoins,
              },
            });
            return;
          }

          const nextQ = m.examDeck[nextTurn];
          set({
            cameraState: 'sideline',
            ballPos: state.ballTarget,
            ballMode: 'idle',
            match: {
              ...m,
              turn: nextTurn,
              ...showQuestion(nextQ, m.askedThisMatch),
            },
          });
          return;
        }

        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];

        if (m.half === 1 && nextTurn >= m.questionsPerHalf) {
          const games = ['free_kick', 'penalty_keeper', 'crossbar_rhythm', 'counter_blitz'];
          const chosen = games[Math.floor(Math.random() * games.length)];
          soundManager.playWhistle(true);
          set({
            cameraState: 'orbit',
            ballPos: [0, 0.32, 0],
            ballTarget: [0, 0.32, 0],
            ballMode: 'idle',
            activeMinigame: { id: chosen, source: 'halftime' },
            match: {
              ...m,
              turn: nextTurn,
              phase: 'halftime_minigame',
              halftimeMinigameId: chosen,
            },
          });
          return;
        }

        if (m.half === 2 && nextTurn >= m.questionsPerHalf * 2) {
          soundManager.playWhistle(true);
          soundManager.playCrowdSwell(1.4);
          const won = m.homeScore > m.awayScore;
          const winBonus = won
            ? Math.round(75 * tournament.coinMultiplier)
            : Math.round(30 * tournament.coinMultiplier);
          const matchXp = won ? 25 : 15;
          const historyEntry = {
            id: `match_${Date.now()}`,
            tournamentName: m.focusSubject ? `${m.focusSubject} Drill` : tournament.name,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            accuracy: m.attemptCount > 0 ? Math.round((m.correctCount / m.attemptCount) * 100) : null,
            coinsEarned: m.coinsEarned + winBonus,
            timestamp: Date.now(),
          };
          set({
            xp: state.xp + matchXp,
            coins: state.coins + winBonus,
            cameraState: 'orbit',
            ballMode: 'idle',
            matchHistory: [historyEntry, ...state.matchHistory].slice(0, 20),
            match: {
              ...m,
              turn: nextTurn,
              phase: 'fulltime',
              xpAwarded: matchXp,
              coinsEarned: m.coinsEarned + winBonus,
            },
          });
          return;
        }

        const nextQ = pickMatchQuestion(state, m);
        set({
          cameraState: 'sideline',
          ballPos: state.ballTarget,
          ballMode: 'idle',
          match: {
            ...m,
            turn: nextTurn,
            ...showQuestion(nextQ, m.askedThisMatch),
          },
        });
      },

      finishHalftimeMinigame: ({ coinsWon = 0, bonusGoal = false }) => {
        const state = get();
        const m = state.match;
        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];
        const nextZone = tournament.isCupFinal ? 'cup_final' : 'midfield';
        const nextQ = pickMatchQuestion(state, { ...m, zoneId: nextZone });

        soundManager.playWhistle(false);
        set({
          coins: state.coins + coinsWon,
          activeMinigame: null,
          cameraState: 'sideline',
          ballPos: [0, 0.32, ZONE_CONFIG[nextZone].pitchZ],
          ballTarget: [0, 0.32, ZONE_CONFIG[nextZone].pitchZ],
          ballMode: 'idle',
          match: {
            ...m,
            half: 2,
            zoneId: nextZone,
            homeScore: m.homeScore + (bonusGoal ? 1 : 0),
            coinsEarned: m.coinsEarned + coinsWon,
            ...showQuestion(nextQ, m.askedThisMatch),
          },
        });
      },

      useVarReview: () => {
        const state = get();
        const m = state.match;
        if (m.isMasteryExam || state.perks.varReview <= 0 || m.usedHelp || !m.currentQuestion || m.phase !== 'question') return;
        const wrongIndices = [0, 1, 2, 3].filter(
          (i) => i !== m.currentQuestion.answerIndex && !m.eliminatedChoices.includes(i)
        );
        const toRemove = wrongIndices.slice(0, 2);
        soundManager.playStreakChime(2);
        set({
          perks: { ...state.perks, varReview: state.perks.varReview - 1 },
          match: {
            ...m,
            eliminatedChoices: [...m.eliminatedChoices, ...toRemove],
            usedHelp: true,
            clockStartedAt: null,
          },
        });
      },

      useSuperSub: () => {
        const state = get();
        const m = state.match;
        if (m.isMasteryExam || state.perks.superSub <= 0 || !m.currentQuestion || (m.phase !== 'question' && m.phase !== 'recovery')) return;
        soundManager.playWhistle(false);
        set({
          perks: { ...state.perks, superSub: state.perks.superSub - 1 },
        });
        get().answerCurrentQuestion(m.currentQuestion.answerIndex, { superSub: true });
      },

      useDoubleCoins: () => {
        const state = get();
        const m = state.match;
        if (m.isMasteryExam || state.perks.doubleCoins <= 0 || m.doubleCoinsActive) return;
        soundManager.playStreakChime(4);
        set({
          perks: { ...state.perks, doubleCoins: state.perks.doubleCoins - 1 },
          match: {
            ...m,
            doubleCoinsActive: true,
          },
        });
      },

      buyPerk: (perkKey, cost) => {
        const state = get();
        if (state.coins < cost) return false;
        soundManager.playUiClick();
        set({
          coins: state.coins - cost,
          perks: {
            ...state.perks,
            [perkKey]: (state.perks[perkKey] || 0) + 1,
          },
        });
        return true;
      },

      openTrainingMinigame: (minigameId) => {
        soundManager.playWhistle(false);
        set({
          screen: 'training',
          activeMinigame: { id: minigameId, source: 'training' },
        });
      },

      awardTrainingCoins: (amount) => {
        if (amount <= 0) return;
        set((s) => ({ coins: s.coins + amount }));
      },

      openPack: (packId) => {
        const state = get();
        const pack = PACK_TIERS.find((p) => p.id === packId);
        if (!pack || state.coins < pack.cost) return null;

        soundManager.playPackBassDrop();

        const roll = Math.random();
        let reward = null;

        const lockedSquad = SQUAD_CARDS.filter((c) => !state.unlockedSquad.includes(c.id));
        const lockedThemes = STADIUM_THEMES.filter((t) => !state.unlockedThemes.includes(t.id));
        const lockedJerseys = JERSEY_COLORS.filter((j) => !state.unlockedJerseys.includes(j.id));
        const lockedTrails = BALL_TRAILS.filter((t) => !state.unlockedTrails.includes(t.id));
        const lockedExplosions = GOAL_EXPLOSIONS.filter((e) => !state.unlockedExplosions.includes(e.id));

        const nextUpdates = {
          coins: state.coins - pack.cost,
          cameraState: 'tunnel',
        };

        if (roll < pack.weights.squad && lockedSquad.length > 0) {
          const picked = lockedSquad[Math.floor(Math.random() * lockedSquad.length)];
          nextUpdates.unlockedSquad = [...state.unlockedSquad, picked.id];
          reward = {
            type: 'Squad Card',
            title: picked.name,
            subtitle: `${picked.role} • +${picked.ovrBoost} OVR`,
            rarity: picked.rarity,
            accent: picked.accent,
            quote: picked.quote,
          };
        } else if (
          roll < pack.weights.squad + pack.weights.visual &&
          (lockedThemes.length + lockedJerseys.length + lockedTrails.length + lockedExplosions.length > 0)
        ) {
          const visualPool = [
            ...lockedThemes.map((x) => ({ cat: 'theme', item: x })),
            ...lockedJerseys.map((x) => ({ cat: 'jersey', item: x })),
            ...lockedTrails.map((x) => ({ cat: 'trail', item: x })),
            ...lockedExplosions.map((x) => ({ cat: 'explosion', item: x })),
          ];
          const chosen = visualPool[Math.floor(Math.random() * visualPool.length)];
          if (chosen.cat === 'theme') {
            nextUpdates.unlockedThemes = [...state.unlockedThemes, chosen.item.id];
            nextUpdates.equippedTheme = chosen.item.id;
          } else if (chosen.cat === 'jersey') {
            nextUpdates.unlockedJerseys = [...state.unlockedJerseys, chosen.item.id];
            nextUpdates.equippedJersey = chosen.item.id;
          } else if (chosen.cat === 'trail') {
            nextUpdates.unlockedTrails = [...state.unlockedTrails, chosen.item.id];
            nextUpdates.equippedTrail = chosen.item.id;
          } else {
            nextUpdates.unlockedExplosions = [...state.unlockedExplosions, chosen.item.id];
            nextUpdates.equippedExplosion = chosen.item.id;
          }
          reward = {
            type: `Unlocked ${chosen.cat.toUpperCase()}`,
            title: chosen.item.name,
            subtitle: 'Auto-equipped in Locker Room',
            rarity: pack.id === 'champions' ? 'Champions' : 'Gold',
            accent: pack.glow,
            quote: chosen.item.description || 'Custom stadium style unlocked!',
          };
        } else if (roll < pack.weights.squad + pack.weights.visual + pack.weights.boot && state.bootLevel < BOOT_TIERS.length - 1) {
          const nextLvl = state.bootLevel + 1;
          const boot = BOOT_TIERS[nextLvl];
          nextUpdates.bootLevel = nextLvl;
          reward = {
            type: 'Boot Upgrade',
            title: boot.name,
            subtitle: `Tier ${nextLvl} • +${boot.ovrBoost} Club OVR`,
            rarity: 'Gold',
            accent: boot.color,
            quote: 'Precision touch and extra curl on Power Shots.',
          };
        } else {
          const bonusCoins = Math.round(pack.cost * 0.45);
          nextUpdates.coins += bonusCoins;
          nextUpdates.perks = {
            varReview: state.perks.varReview + 1,
            superSub: state.perks.superSub + 1,
            doubleCoins: state.perks.doubleCoins + (pack.id !== 'bronze' ? 1 : 0),
          };
          reward = {
            type: 'Tactical Bundle',
            title: 'VAR + Super Sub Pack',
            subtitle: `+${bonusCoins} Bonus Coins & Perks`,
            rarity: 'Silver',
            accent: '#38bdf8',
            quote: 'Ready for the next Science Cup question!',
          };
        }

        nextUpdates.lastPackReward = { ...reward, packColor: pack.color, timestamp: Date.now() };
        set(nextUpdates);
        return nextUpdates.lastPackReward;
      },

      equipVisual: (category, id) => {
        soundManager.playUiClick();
        if (category === 'theme') set({ equippedTheme: id });
        if (category === 'jersey') set({ equippedJersey: id });
        if (category === 'trail') set({ equippedTrail: id });
        if (category === 'explosion') set({ equippedExplosion: id });
      },

      clearMissedEntry: (questionId) => {
        set((s) => ({
          missedLog: s.missedLog.filter((item) => item.id !== questionId),
        }));
      },

      exportSaveJSON: () => {
        const s = get();
        const payload = {
          version: 4,
          xp: s.xp,
          bestMasteryPct: s.bestMasteryPct,
          masteryExamHistory: s.masteryExamHistory,
          finalChanceQuiz: s.finalChanceQuiz,
          coins: s.coins,
          bootLevel: s.bootLevel,
          unlockedSquad: s.unlockedSquad,
          unlockedThemes: s.unlockedThemes,
          unlockedJerseys: s.unlockedJerseys,
          unlockedTrails: s.unlockedTrails,
          unlockedExplosions: s.unlockedExplosions,
          equippedTheme: s.equippedTheme,
          equippedJersey: s.equippedJersey,
          equippedTrail: s.equippedTrail,
          equippedExplosion: s.equippedExplosion,
          perks: s.perks,
          questionStats: s.questionStats,
          studyTurn: s.studyTurn,
          flaggedIds: s.flaggedIds,
          missedQueue: s.missedQueue,
          missedLog: s.missedLog,
          matchHistory: s.matchHistory,
          schema_version: SCHEMA_VERSION,
          sessionId: s.sessionId,
          attemptLog: s.attemptLog,
          masteryByConcept: s.masteryByConcept,
          unlockedSpecimens: s.unlockedSpecimens,
        };
        return JSON.stringify(payload, null, 2);
      },

      importSaveJSON: (raw) => {
        try {
          const data = JSON.parse(raw);
          if (!data || typeof data.coins !== 'number') {
            return { ok: false, error: 'Invalid Floodlight FC save format.' };
          }
          const importedQuiz = data.finalChanceQuiz || readPersistedFinalChanceQuiz() || { ...INITIAL_FINAL_CHANCE_QUIZ };
          if (importedQuiz?.status && importedQuiz.status !== 'not_started') {
            writePersistedFinalChanceQuiz(importedQuiz);
          }
          set({
            xp: Number.isFinite(data.xp) ? data.xp : readLegacyExamXp(),
            bestMasteryPct: Number.isFinite(data.bestMasteryPct) ? data.bestMasteryPct : 0,
            masteryExamHistory: Array.isArray(data.masteryExamHistory) ? data.masteryExamHistory : [],
            finalChanceQuiz: importedQuiz,
            coins: data.coins ?? 180,
            bootLevel: data.bootLevel ?? 0,
            unlockedSquad: Array.isArray(data.unlockedSquad) ? data.unlockedSquad : ['sq_captain_10'],
            unlockedThemes: Array.isArray(data.unlockedThemes) ? data.unlockedThemes : ['champions_night'],
            unlockedJerseys: Array.isArray(data.unlockedJerseys) ? data.unlockedJerseys : ['cyan_strike'],
            unlockedTrails: Array.isArray(data.unlockedTrails) ? data.unlockedTrails : ['classic_white'],
            unlockedExplosions: Array.isArray(data.unlockedExplosions) ? data.unlockedExplosions : ['confetti'],
            equippedTheme: data.equippedTheme || 'champions_night',
            equippedJersey: data.equippedJersey || 'cyan_strike',
            equippedTrail: data.equippedTrail || 'classic_white',
            equippedExplosion: data.equippedExplosion || 'confetti',
            perks: data.perks || { varReview: 2, superSub: 1, doubleCoins: 1 },
            ...restoreStudyProgress(data, ALL_KNOWN_QUESTIONS),
            match: { ...INITIAL_MATCH },
            screen: 'menu',
            cameraState: 'orbit',
            activeMinigame: null,
            matchHistory: Array.isArray(data.matchHistory) ? data.matchHistory : [],
            attemptLog: Array.isArray(data.attemptLog) ? data.attemptLog : [],
            masteryByConcept: data.masteryByConcept || createInitialMasteryMap(),
            unlockedSpecimens: Array.isArray(data.unlockedSpecimens) ? data.unlockedSpecimens : [],
            pendingSpecimen: null,
            sessionId: data.sessionId || null,
          });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err.message || 'Could not parse JSON.' };
        }
      },

      resetProgress: () => {
        const persistedQuiz = readPersistedFinalChanceQuiz();
        set({
          xp: 0,
          bestMasteryPct: 0,
          masteryExamHistory: [],
          finalChanceQuiz: persistedQuiz || { ...INITIAL_FINAL_CHANCE_QUIZ },
          coins: 180,
          bootLevel: 0,
          unlockedSquad: ['sq_captain_10'],
          unlockedThemes: ['champions_night'],
          unlockedJerseys: ['cyan_strike'],
          unlockedTrails: ['classic_white'],
          unlockedExplosions: ['confetti'],
          equippedTheme: 'champions_night',
          equippedJersey: 'cyan_strike',
          equippedTrail: 'classic_white',
          equippedExplosion: 'confetti',
          perks: { varReview: 2, superSub: 1, doubleCoins: 1 },
          questionStats: {},
          studyTurn: 0,
          flaggedIds: [],
          missedQueue: [],
          missedLog: [],
          matchHistory: [],
          attemptLog: [],
          masteryByConcept: createInitialMasteryMap(),
          unlockedSpecimens: [],
          pendingSpecimen: null,
          sessionId: null,
          match: { ...INITIAL_MATCH },
          screen: 'menu',
          cameraState: 'orbit',
        });
      },

      clearPendingSpecimen: () => set({ pendingSpecimen: null }),

      seedSampleMissedConcepts: () => {
        const sampleIds = [
          'sci-q-002',
          'sci-q-010',
          'sci-q-021',
          'sci-q-036',
        ];
        const nowTurn = get().studyTurn;
        const missedQueue = sampleIds.map((id, idx) => {
          const question = SCIENCE_QUESTIONS.find((q) => q.question_id === id);
          return {
            id,
            concept_id: question.concept_ids[0],
            dueAt: nowTurn,
            clearedCount: 0,
            reason: 'miss',
            sample: true,
            seedIndex: idx,
          };
        });
        const missedLog = sampleIds.map((id) => {
          const question = SCIENCE_QUESTIONS.find((q) => q.question_id === id);
          const correct = question.options.find((o) => o.id === question.answer_key);
          const wrong = question.options.find((o) => o.id !== question.answer_key);
          return {
            id,
            subject: question.unit,
            topic: question.topic,
            prompt: question.stem,
            concept_id: question.concept_ids[0],
            concept_ids: question.concept_ids,
            wrongAnswer: wrong.text,
            correctAnswer: correct.text,
            explanation: question.explanation,
            elapsedMs: 8000,
            timestamp: Date.now(),
            time: utcNow(),
            sample: true,
          };
        });
        const masteryByConcept = { ...get().masteryByConcept };
        for (const entry of missedLog) {
          masteryByConcept[entry.concept_id] = {
            ...(masteryByConcept[entry.concept_id] || {}),
            state: 'learning',
            evidence_count: 1,
          };
        }
        const existingIds = new Set(get().missedLog.map((item) => item.id));
        const mergedLog = [
          ...missedLog.filter((item) => !existingIds.has(item.id)),
          ...get().missedLog,
        ].slice(0, 60);
        const existingQueue = new Set(get().missedQueue.map((item) => item.id));
        const mergedQueue = [
          ...missedQueue.filter((item) => !existingQueue.has(item.id)),
          ...get().missedQueue,
        ];
        set({ missedQueue: mergedQueue, missedLog: mergedLog, masteryByConcept });
      },
    }),
    {
      name: 'floodlight-fc-science-cup-v01',
      merge: (saved, current) => {
        if (!saved) return current;
        const legacyXp = readLegacyExamXp();
        const persistedQuiz = readPersistedFinalChanceQuiz();
        return {
          ...current,
          ...saved,
          xp: Number.isFinite(saved.xp) ? Math.max(saved.xp, legacyXp) : legacyXp,
          finalChanceQuiz: persistedQuiz || saved.finalChanceQuiz || current.finalChanceQuiz,
          ...restoreStudyProgress(saved, ALL_KNOWN_QUESTIONS),
        };
      },
      partialize: (state) => ({
        xp: state.xp,
        bestMasteryPct: state.bestMasteryPct,
        masteryExamHistory: state.masteryExamHistory,
        finalChanceQuiz: state.finalChanceQuiz,
        coins: state.coins,
        bootLevel: state.bootLevel,
        unlockedSquad: state.unlockedSquad,
        unlockedThemes: state.unlockedThemes,
        unlockedJerseys: state.unlockedJerseys,
        unlockedTrails: state.unlockedTrails,
        unlockedExplosions: state.unlockedExplosions,
        equippedTheme: state.equippedTheme,
        equippedJersey: state.equippedJersey,
        equippedTrail: state.equippedTrail,
        equippedExplosion: state.equippedExplosion,
        perks: state.perks,
        questionStats: state.questionStats,
        studyTurn: state.studyTurn,
        flaggedIds: state.flaggedIds,
        missedQueue: state.missedQueue,
        missedLog: state.missedLog,
        matchHistory: state.matchHistory,
        schema_version: state.schema_version,
        sessionId: state.sessionId,
        attemptLog: state.attemptLog,
        masteryByConcept: state.masteryByConcept,
        unlockedSpecimens: state.unlockedSpecimens,
        muted: state.muted,
        volume: state.volume,
        reducedMotion: state.reducedMotion,
      }),
    }
  )
);

