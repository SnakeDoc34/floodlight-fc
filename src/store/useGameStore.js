import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ALL_QUESTIONS,
  FINALS_QUESTIONS,
  LATIN_OPTIONAL_FOCUS,
  SUBJECTS,
  ZONE_CONFIG,
  pickNextQuestion,
  questionPool,
} from '../data/questionBank';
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
import { recordStudyAttempt, restoreStudyProgress } from '../data/studyProgress';

const INITIAL_MATCH = {
  active: false,
  tournamentId: 'local_derby',
  focusSubject: null,
  focusSkill: null,
  half: 1,
  turn: 0,
  questionsPerHalf: 6,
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

function pickMatchQuestion(state, { zoneId, focusSubject, focusSkill, askedThisMatch }) {
  return pickNextQuestion({
    zoneId, focusSubject, focusSkill, askedThisMatch,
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

function getSystemReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    // Stars 1-5 based on accuracy + coverage
    let stars = 0;
    if (attempts > 0) {
      if (accuracy >= 90 && coverage >= 0.65) stars = 5;
      else if (accuracy >= 80 && coverage >= 0.4) stars = 4;
      else if (accuracy >= 70 && coverage >= 0.2) stars = 3;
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

export function computeClubOvr({ unlockedSquad, bootLevel, questionStats }) {
  const squadBoost = unlockedSquad.reduce((sum, id) => {
    const card = SQUAD_CARDS.find((c) => c.id === id);
    return sum + (card ? card.ovrBoost : 0);
  }, 0);
  const bootBoost = BOOT_TIERS[bootLevel]?.ovrBoost || 0;
  const mastery = computeSubjectMastery(questionStats);
  const totalStars = Object.values(mastery).reduce((s, m) => s + m.stars, 0); // max 35
  const starBoost = Math.floor(totalStars / 4); // up to +8
  const raw = 70 + Math.min(15, Math.round(squadBoost * 0.65)) + bootBoost + starBoost;
  return Math.min(99, Math.max(70, raw));
}

export const useGameStore = create(
  persist(
    (set, get) => ({
      // Navigation & Camera
      screen: 'menu', // 'menu' | 'match' | 'training' | 'packs' | 'clubhouse' | 'report'
      cameraState: 'orbit', // 'orbit' | 'sideline' | 'whip_pan' | 'bullet_time' | 'tunnel'
      ballPos: [0, 0.32, 0],
      ballTarget: [0, 0.32, 0],
      ballMode: 'idle', // 'idle' | 'pass' | 'power_shot' | 'goal' | 'save'
      goalEventId: 0,
      crossbarEventId: 0,
      activeMinigame: null, // { id, source: 'training' | 'halftime' | 'power_shot' }

      // Persistent Progression
      coins: 180,
      bootLevel: 0,
      unlockedSquad: ['sq_ryder_10'],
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
      missedLog: [], // [{ id, subject, topic, prompt, wrongAnswer, correctAnswer, explanation, timestamp }]
      matchHistory: [],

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

      // Start Match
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
          cameraState: 'sideline',
          ballPos: [0, 0.32, ZONE_CONFIG[initialZone].pitchZ],
          ballTarget: [0, 0.32, ZONE_CONFIG[initialZone].pitchZ],
          ballMode: 'idle',
          activeMinigame: null,
          match: {
            ...INITIAL_MATCH,
            active: true,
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
        if (state.screen !== 'match' || m.phase !== 'question' || !m.currentQuestion) return;
        const flaggedIds = [...state.flaggedIds, m.currentQuestion.id];
        const scope = m.currentQuestion.optional ? LATIN_OPTIONAL_FOCUS : null;
        if (!questionPool({ focusSubject: m.currentQuestion.subject, focusSkill: scope, flaggedIds }).length) return;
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
        if (state.screen !== 'match' || !q || (m.phase !== 'question' && m.phase !== 'recovery')
          || !Number.isInteger(choiceIndex) || !q.choices[choiceIndex] || m.eliminatedChoices.includes(choiceIndex)) return;

        const isCorrect = choiceIndex === q.answerIndex;
        const isRecovery = m.phase === 'recovery';
        const assisted = m.usedHelp || superSub || isRecovery;
        const finishedClock = { elapsedMs: m.elapsedMs, clockStartedAt: null, usedHelp: assisted };
        const studyUpdate = {};
        globalThis.recordFamilyAnswer?.(q.subject, (q.topic ? q.topic+' · ': '')+q.prompt,isCorrect, assisted,isRecovery, m.clockStartedAt===null?null:m.elapsedMs+performance.now()-m.clockStartedAt);
        if (!isRecovery) {
          const elapsedMs = m.clockStartedAt === null
            ? null : m.elapsedMs + performance.now() - m.clockStartedAt;
          const { ms, ...progress } = recordStudyAttempt(state, q, { isCorrect, assisted, elapsedMs });
          Object.assign(studyUpdate, progress);
          finishedClock.elapsedMs = ms ?? 0;

          if (!isCorrect) {
            studyUpdate.missedLog = [{
              id: q.id,
              subject: q.subject,
              topic: q.topic,
              prompt: q.prompt,
              wrongAnswer: q.choices[choiceIndex],
              correctAnswer: q.choices[q.answerIndex],
              explanation: q.explanation,
              elapsedMs: ms,
              timestamp: Date.now(),
            }, ...state.missedLog.filter((entry) => entry.id !== q.id)].slice(0, 60);
          }
        }

        const matchAccuracy = {
          correctCount: m.correctCount + Number(isCorrect && !assisted),
          attemptCount: m.attemptCount + Number(!isRecovery && (!assisted || !isCorrect)),
        };

        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];
        const coinMult = tournament.coinMultiplier * (m.doubleCoinsActive ? 2 : 1);

        if (isCorrect) {
          const newStreak = isRecovery ? 0 : assisted ? m.streak : m.streak + 1;
          const newMomentum = Math.min(100, m.momentum + (isRecovery ? 14 : 25));
          const earned = Math.round((isRecovery ? 12 : 18 + newStreak * 4) * coinMult);

          // Advance pitch zone on clean correct answer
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
          // Wrong answer!
          soundManager.playWrongTackle();
          if (!isRecovery) {
            // Smart Recovery: trigger counter-attack + reveal hint + eliminate wrong choice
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
            // Missed recovery tackle -> opponent scores a counter goal or wins possession, still teaches explanation!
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

      // Execute Bullet-Time Auto Power Shot OR Launch Free Kick Minigame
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

      // Advance to next question, halftime arcade break, or full time
      advanceMatchStep: () => {
        const state = get();
        const m = state.match;
        if (state.screen !== 'match' || m.phase !== 'feedback') return;
        const tournament = TOURNAMENTS.find((t) => t.id === m.tournamentId) || TOURNAMENTS[0];
        const nextTurn = m.turn + 1;

        // Check Half 1 -> Halftime Arcade Break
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

        // Check Half 2 -> Full Time
        if (m.half === 2 && nextTurn >= m.questionsPerHalf * 2) {
          soundManager.playWhistle(true);
          soundManager.playCrowdSwell(1.4);
          const winBonus = m.homeScore > m.awayScore ? Math.round(75 * tournament.coinMultiplier) : Math.round(30 * tournament.coinMultiplier);
          const historyEntry = {
            id: `match_${Date.now()}`,
            tournamentName: tournament.name,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            accuracy: m.attemptCount > 0 ? Math.round((m.correctCount / m.attemptCount) * 100) : null,
            coinsEarned: m.coinsEarned + winBonus,
            timestamp: Date.now(),
          };
          set({
            coins: state.coins + winBonus,
            cameraState: 'orbit',
            ballMode: 'idle',
            matchHistory: [historyEntry, ...state.matchHistory].slice(0, 20),
            match: {
              ...m,
              turn: nextTurn,
              phase: 'fulltime',
              coinsEarned: m.coinsEarned + winBonus,
            },
          });
          return;
        }

        // Otherwise load next question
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

      // Tactical Perks
      useVarReview: () => {
        const state = get();
        const m = state.match;
        if (state.perks.varReview <= 0 || m.usedHelp || !m.currentQuestion || m.phase !== 'question') return;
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
        if (state.perks.superSub <= 0 || !m.currentQuestion || (m.phase !== 'question' && m.phase !== 'recovery')) return;
        soundManager.playWhistle(false);
        set({
          perks: { ...state.perks, superSub: state.perks.superSub - 1 },
        });
        get().answerCurrentQuestion(m.currentQuestion.answerIndex, { superSub: true });
      },

      useDoubleCoins: () => {
        const state = get();
        const m = state.match;
        if (state.perks.doubleCoins <= 0 || m.doubleCoinsActive) return;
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

      // Standalone Training Ground minigames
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

      // Pack Opening with Tunnel Walkout
      openPack: (packId) => {
        const state = get();
        const pack = PACK_TIERS.find((p) => p.id === packId);
        if (!pack || state.coins < pack.cost) return null;

        soundManager.playPackBassDrop();

        // Determine reward category cleanly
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
          // Tactical Perks + Bonus Coins Bundle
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
            quote: 'Ready for the toughest Cup Final questions!',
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

      // Save Code Export / Import
      exportSaveJSON: () => {
        const s = get();
        const payload = {
          version: 2,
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
        };
        return JSON.stringify(payload, null, 2);
      },

      importSaveJSON: (raw) => {
        try {
          const data = JSON.parse(raw);
          if (!data || typeof data.coins !== 'number') {
            return { ok: false, error: 'Invalid Floodlight FC save format.' };
          }
          set({
            coins: data.coins ?? 180,
            bootLevel: data.bootLevel ?? 0,
            unlockedSquad: Array.isArray(data.unlockedSquad) ? data.unlockedSquad : ['sq_ryder_10'],
            unlockedThemes: Array.isArray(data.unlockedThemes) ? data.unlockedThemes : ['champions_night'],
            unlockedJerseys: Array.isArray(data.unlockedJerseys) ? data.unlockedJerseys : ['cyan_strike'],
            unlockedTrails: Array.isArray(data.unlockedTrails) ? data.unlockedTrails : ['classic_white'],
            unlockedExplosions: Array.isArray(data.unlockedExplosions) ? data.unlockedExplosions : ['confetti'],
            equippedTheme: data.equippedTheme || 'champions_night',
            equippedJersey: data.equippedJersey || 'cyan_strike',
            equippedTrail: data.equippedTrail || 'classic_white',
            equippedExplosion: data.equippedExplosion || 'confetti',
            perks: data.perks || { varReview: 2, superSub: 1, doubleCoins: 1 },
            ...restoreStudyProgress(data, ALL_QUESTIONS),
            match: { ...INITIAL_MATCH },
            screen: 'menu',
            cameraState: 'orbit',
            activeMinigame: null,
            matchHistory: Array.isArray(data.matchHistory) ? data.matchHistory : [],
          });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err.message || 'Could not parse JSON.' };
        }
      },

      resetProgress: () => {
        set({
          coins: 180,
          bootLevel: 0,
          unlockedSquad: ['sq_ryder_10'],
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
          match: { ...INITIAL_MATCH },
          screen: 'menu',
          cameraState: 'orbit',
        });
      },
    }),
    {
      name: 'floodlight-fc-save-v1',
      merge: (saved, current) => saved
        ? { ...current, ...saved, ...restoreStudyProgress(saved, ALL_QUESTIONS) }
        : current,
      partialize: (state) => ({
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
        muted: state.muted,
        volume: state.volume,
        reducedMotion: state.reducedMotion,
      }),
    }
  )
);

;(()=>{
 if(typeof window==='undefined'||!window.crypto?.randomUUID)return
 try{
 const game='soccer',base='study-sync-'+game,url='https://atlas-after-hours.drmcnew.chatgpt.site/submit'
 const link=location.hash.match(/^#study=([\w-]{24})$/)
 let code=localStorage.getItem(base)
 if(link){code=link[1];history.replaceState(null,'',location.pathname+location.search);localStorage.setItem(base,code)}
 if(!code)return
 let sending=false
 const pending=()=>Object.keys(localStorage).filter(k=>k.startsWith(base+':'))
 const tag=document.createElement('button')
 tag.type='button';tag.style.cssText='position:fixed;z-index:99999;bottom:4px;left:5px;font:600 12px system-ui;color:white;background:#12484a;border:1px solid #adf9df;border-radius:12px;padding:5px 9px;min-height:0;margin:0;width:auto;height:auto;box-shadow:none'
 tag.onclick=()=>{if(confirm('Family reports are on for this game in this browser. Stop reporting and discard unsent results?')){localStorage.removeItem(base);pending().forEach(k=>localStorage.removeItem(k));location.reload()}}
 function mount(){document.body.append(tag);flush()}
 async function flush(){
 if(sending||localStorage.getItem(base)!==code)return
 sending=true
 try{
 const keys=pending().slice(0,12)
 tag.textContent='Syncing…'
 let r=await fetch(url,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({game,code,rows:keys.map(k=>JSON.parse(localStorage.getItem(k))).filter(Boolean)}),keepalive:true,signal:AbortSignal.timeout(12000)})
 if(!r.ok||await r.text()!=='saved')throw Error()
 for(let k of keys)localStorage.removeItem(k)
 tag.textContent='✓ Family sync'
 if(pending().length)setTimeout(flush,200)
 }catch{tag.textContent='Sync pending'}finally{sending=false}
 }
 window.recordFamilyAnswer=(subject,item,right,help=false,retry=false,ms=null)=>{
 try{
 if(localStorage.getItem(base)!==code)return
 let id=crypto.randomUUID()
 localStorage.setItem(base+':'+id,JSON.stringify({id,at:Date.now(),subject:String(subject).slice(0,48),item:String(item).slice(0,160),result:retry?(right?'Recovered':'Retry miss'):help?'Help':right?'Correct':'Miss',ms:ms>0&&ms<120000?Math.round(ms):null}))
 flush()
 }catch{}
 }
 if(document.body)mount();else addEventListener('DOMContentLoaded',mount,{once:true})
 addEventListener('online',flush);setInterval(()=>{if(pending().length)flush()},30000)
 }catch{}
})();
