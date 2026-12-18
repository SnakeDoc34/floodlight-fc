import React, { useEffect, useState } from 'react';

const API_BASE = 'https://mcnew-learning-backend-874241263219.us-east1.run.app';

function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function prepQuestion(q) {
  if (!q || !Array.isArray(q.options) || q.order_dependent) return q;
  return { ...q, options: shuffle(q.options) };
}

function formatUnlockCountdown(nextUnlockAt) {
  if (!nextUnlockAt) return 'Locked (2-week cycle)';
  const diffMs = new Date(nextUnlockAt).getTime() - Date.now();
  if (diffMs <= 0) return 'Ready now';
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return `Unlocks in ${days} day${days === 1 ? '' : 's'}`;
}

export function WeeklyPlanModal() {
  const [plan, setPlan] = useState(null);
  const [mode, setMode] = useState('fresh');
  const [open, setOpen] = useState(false);
  const [queue, setQueue] = useState([]);
  const [deckSize, setDeckSize] = useState(0);
  const [seen, setSeen] = useState(new Set());
  const [firstTryCorrect, setFirstTryCorrect] = useState(new Set());
  const [feedback, setFeedback] = useState(null);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [examResult, setExamResult] = useState(null);
  const [submittingExam, setSubmittingExam] = useState(false);

  useEffect(() => {
    const code = localStorage.getItem('study-sync-soccer');
    if (!code) return;
    let cancelled = false;
    const cacheKey = 'study-plan-soccer';
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached?.release?.questions?.length || cached?.cumulativeExam?.questions?.length) {
        setPlan(cached);
      }
    } catch {}

    fetch(`${API_BASE}/api/plan?game=soccer`, {
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'X-Study-Token': code },
      signal: AbortSignal.timeout(8000),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (cancelled || (!data?.release?.questions?.length && !data?.cumulativeExam?.questions?.length)) return;
        try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch {}
        setPlan(data);
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  if (!plan?.release?.questions?.length && !plan?.cumulativeExam) return null;

  const freshQuestions = plan?.release?.questions || [];
  const cumQuestions = plan?.cumulativeExam?.questions || [];
  const cumUnlocked = Boolean(plan?.cumulativeExam?.unlocked && cumQuestions.length);

  function startSession(nextMode) {
    const isCum = nextMode === 'cumulative';
    const source = isCum ? cumQuestions : freshQuestions;
    if (!source.length) return;
    const deck = shuffle(source).map(prepQuestion);
    setMode(nextMode);
    setQueue(deck);
    setDeckSize(deck.length);
    setSeen(new Set());
    setFirstTryCorrect(new Set());
    setFeedback(null);
    setExamResult(null);
    setSubmittingExam(false);
    setStartedAt(Date.now());
    setOpen(true);
  }

  const current = queue[0];
  const isCum = mode === 'cumulative';

  function choose(opt) {
    if (!current || feedback) return;
    const ms = Math.max(100, Date.now() - startedAt);
    const isFirst = !seen.has(current.question_id);
    const ok = opt.id === current.answer_key;
    if (isFirst && ok) {
      setFirstTryCorrect((prev) => {
        const next = new Set(prev);
        next.add(current.question_id);
        return next;
      });
    }
    globalThis.recordFamilyAnswer?.(
      current.concept_ids?.[0] || (isCum ? 'Cumulative Exam' : 'Fresh Material'),
      current.stem,
      ok,
      false,
      !isFirst,
      ms,
    );
    setFeedback({ ok, text: current.explanation });
  }

  async function finishCumulative(correctCount) {
    const code = localStorage.getItem('study-sync-soccer');
    if (!code || !plan?.cumulativeExam?.cycleId) return;
    setSubmittingExam(true);
    try {
      const r = await fetch(`${API_BASE}/api/plan/cumulative-complete`, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: {
          'Content-Type': 'application/json',
          'X-Study-Token': code,
        },
        body: JSON.stringify({
          game: 'soccer',
          cycleId: plan.cumulativeExam.cycleId,
          questionIds: cumQuestions.map((q) => q.question_id),
          correctCount,
          totalCount: cumQuestions.length,
        }),
      });
      const res = await r.json().catch(() => ({ ok: false }));
      setExamResult(res);
      if (res?.ok) {
        setPlan((prev) => (prev ? {
          ...prev,
          cumulativeExam: {
            ...prev.cumulativeExam,
            xpAwarded: Math.max(prev.cumulativeExam?.xpAwarded || 0, res.totalCycleXp || 0),
          },
        } : prev));
      }
    } catch {
      setExamResult({ ok: false, error: 'Saved locally; sync failed.' });
    } finally {
      setSubmittingExam(false);
    }
  }

  function advance() {
    if (!current) return;
    const nextSeen = new Set(seen);
    nextSeen.add(current.question_id);
    const rest = queue.slice(1);
    if (!isCum && !feedback?.ok) {
      const offset = 3 + Math.floor(Math.random() * 3);
      const idx = Math.min(offset, rest.length);
      rest.splice(idx, 0, prepQuestion(current));
    }
    setSeen(nextSeen);
    setQueue(rest);
    setFeedback(null);
    setStartedAt(Date.now());
    if (isCum && rest.length === 0) {
      finishCumulative(firstTryCorrect.size);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
        <button
          type="button"
          disabled={!freshQuestions.length}
          onClick={() => startSession('fresh')}
          className="w-full hud-panel rounded-2xl p-3.5 text-left hover:border-emerald-400/60 transition min-h-[48px] disabled:opacity-55"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-broadcast font-bold text-base text-emerald-300">✦ Fresh Material</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {freshQuestions.length
                  ? `${freshQuestions.length} assigned · ${plan.release.term}`
                  : 'No active release yet'}
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
              Start
            </span>
          </div>
        </button>

        <button
          type="button"
          disabled={!cumUnlocked}
          onClick={() => startSession('cumulative')}
          className="w-full hud-panel rounded-2xl p-3.5 text-left hover:border-amber-400/60 transition min-h-[48px] disabled:opacity-60"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-broadcast font-bold text-base text-amber-300">★ Cumulative Review Exam</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {cumUnlocked
                  ? `${cumQuestions.length} questions · 400/300/200 XP${plan.cumulativeExam.xpAwarded ? ` (Earned ${plan.cumulativeExam.xpAwarded})` : ''}`
                  : `${formatUnlockCountdown(plan?.cumulativeExam?.nextUnlockAt)} · Up to 400 XP`}
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
              {cumUnlocked ? 'Exam' : 'Locked'}
            </span>
          </div>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isCum ? 'Cumulative Review Exam' : 'Fresh Material'}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg hud-panel rounded-2xl p-5 border border-emerald-400/40 bg-slate-900 text-white">
            <div className="flex items-center justify-between mb-3">
              <strong className={`font-broadcast tracking-wide ${isCum ? 'text-amber-300' : 'text-emerald-300'}`}>
                {isCum ? '★ CUMULATIVE REVIEW EXAM' : '✦ FRESH MATERIAL'}
              </strong>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-sm font-semibold"
              >
                Close
              </button>
            </div>
            {!current ? (
              isCum ? (
                <div className="space-y-2">
                  <p className="text-slate-200">
                    Exam complete! Score: {firstTryCorrect.size}/{deckSize} (
                    {deckSize ? Math.round((firstTryCorrect.size / deckSize) * 100) : 0}%).
                  </p>
                  <p className="text-amber-300 font-bold text-sm">
                    {submittingExam
                      ? 'Recording XP reward…'
                      : examResult?.ok
                        ? examResult.deltaXp > 0
                          ? `+${examResult.deltaXp} XP awarded! (Cycle total: ${examResult.totalCycleXp} XP)`
                          : `Cycle XP: ${examResult.totalCycleXp || 0} XP (400 XP @ 100% · 300 XP @ 90% · 200 XP @ 85%)`
                        : examResult?.error || '400 XP @ 100% · 300 XP @ 90% · 200 XP @ 85%'}
                  </p>
                </div>
              ) : (
                <p className="text-slate-200">Fresh Material complete! Great work.</p>
              )
            ) : (
              <>
                <p className="text-xs text-slate-400 mb-2">
                  {queue.length} remaining{isCum ? ' · 400 XP @ 100% · 300 XP @ 90% · 200 XP @ 85%' : ''}
                </p>
                <h3 className="text-lg font-bold mb-4">{current.stem}</h3>
                <div className="grid gap-2.5">
                  {current.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => choose(opt)}
                      className="min-h-[44px] w-full text-left px-4 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-sm font-medium disabled:opacity-70"
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
                {feedback && (
                  <div className="mt-4 p-3 rounded-xl bg-slate-800/80 border border-slate-600">
                    <p className={`text-sm font-semibold ${feedback.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {feedback.ok ? '✓ Correct!' : isCum ? '✗ Incorrect.' : 'Reviewing later.'} {feedback.text}
                    </p>
                    <button
                      type="button"
                      onClick={advance}
                      className="mt-3 w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
