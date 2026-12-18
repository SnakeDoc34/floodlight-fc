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

export function WeeklyPlanModal() {
  const [plan, setPlan] = useState(null);
  const [open, setOpen] = useState(false);
  const [queue, setQueue] = useState([]);
  const [seen, setSeen] = useState(new Set());
  const [feedback, setFeedback] = useState(null);
  const [startedAt, setStartedAt] = useState(Date.now());

  useEffect(() => {
    const code = localStorage.getItem('study-sync-soccer');
    if (!code) return;
    let cancelled = false;
    const cacheKey = 'study-plan-soccer';
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached?.release?.questions?.length) setPlan(cached);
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
        if (cancelled || !data?.release?.questions?.length) return;
        try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch {}
        setPlan(data);
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  if (!plan?.release?.questions?.length) return null;

  function startPlan() {
    setQueue(shuffle(plan.release.questions).map(prepQuestion));
    setSeen(new Set());
    setFeedback(null);
    setStartedAt(Date.now());
    setOpen(true);
  }

  const current = queue[0];

  function choose(opt) {
    if (!current || feedback) return;
    const ms = Math.max(100, Date.now() - startedAt);
    const isFirst = !seen.has(current.question_id);
    const ok = opt.id === current.answer_key;
    globalThis.recordFamilyAnswer?.(
      current.concept_ids?.[0] || 'Weekly Plan',
      current.stem,
      ok,
      false,
      !isFirst,
      ms,
    );
    setFeedback({ ok, text: current.explanation });
  }

  function advance() {
    if (!current) return;
    const nextSeen = new Set(seen);
    nextSeen.add(current.question_id);
    const rest = queue.slice(1);
    if (!feedback?.ok) {
      const offset = 3 + Math.floor(Math.random() * 3);
      const idx = Math.min(offset, rest.length);
      rest.splice(idx, 0, prepQuestion(current));
    }
    setSeen(nextSeen);
    setQueue(rest);
    setFeedback(null);
    setStartedAt(Date.now());
  }

  return (
    <>
      <button
        type="button"
        onClick={startPlan}
        className="w-full hud-panel rounded-2xl p-3.5 text-left hover:border-emerald-400/60 transition min-h-[44px]"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-broadcast font-bold text-base text-emerald-300">✦ Weekly Study Plan</h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {plan.release.questions.length} assigned questions · {plan.release.term}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
            Start
          </span>
        </div>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Weekly Study Plan"
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg hud-panel rounded-2xl p-5 border border-emerald-400/40 bg-slate-900 text-white">
            <div className="flex items-center justify-between mb-3">
              <strong className="font-broadcast text-emerald-300 tracking-wide">WEEKLY STUDY PLAN</strong>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-sm font-semibold"
              >
                Close
              </button>
            </div>
            {!current ? (
              <p className="text-slate-200">Weekly Study Plan complete! Great work.</p>
            ) : (
              <>
                <p className="text-xs text-slate-400 mb-2">{queue.length} remaining</p>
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
                      {feedback.ok ? '✓ Correct!' : 'Reviewing later.'} {feedback.text}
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
