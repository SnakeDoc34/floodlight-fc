import { useState } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Dumbbell,
  Lock,
  PackageOpen,
  Play,
  Settings,
  Shirt,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { computeClubOvr, useGameStore } from '../store/useGameStore';
import { TOURNAMENTS } from '../data/catalog';
import { getQuestionById, SUBJECTS } from '../data/questionBank';

export function MainMenu({ onOpenSettings }) {
  const coins = useGameStore((s) => s.coins);
  const bootLevel = useGameStore((s) => s.bootLevel);
  const unlockedSquad = useGameStore((s) => s.unlockedSquad);
  const questionStats = useGameStore((s) => s.questionStats);
  const missedQueue = useGameStore((s) => s.missedQueue);
  const flaggedIds = useGameStore((s) => s.flaggedIds);
  const reviewCount = missedQueue.filter((entry) => !getQuestionById(entry.id)?.optional && !flaggedIds.includes(entry.id)).length;
  const startMatch = useGameStore((s) => s.startMatch);
  const setScreen = useGameStore((s) => s.setScreen);

  const [selectedTournament, setSelectedTournament] = useState('local_derby');
  const [focusSubject, setFocusSubject] = useState('');

  const clubOvr = computeClubOvr({ unlockedSquad, bootLevel, questionStats });

  const currentTournament =
    TOURNAMENTS.find((t) => t.id === selectedTournament) || TOURNAMENTS[0];
  const isLocked = clubOvr < currentTournament.requiredOvr;

  return (
    <div className="relative z-10 flex flex-col justify-between h-full overflow-y-auto custom-scroll p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_25px_rgba(34,211,238,0.5)]">
            <Zap className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <h1 className="font-broadcast text-2xl sm:text-3xl font-bold tracking-wider text-white leading-none">
              FLOODLIGHT <span className="text-cyan-400">FC</span>
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Ryder&apos;s Non-Math Champions Study Pitch
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-widest text-slate-400">Club OVR</span>
            <span className="font-broadcast text-xl font-bold text-cyan-300">{clubOvr}</span>
          </div>
          <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="hud-panel p-2.5 rounded-xl text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 transition"
            aria-label="Open Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>
      <Mastery />

      {/* Center Kickoff & Tournament Selector */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 my-auto py-3">
        {/* Left: Tournament Fixture Selector */}
        <section className="lg:col-span-7 hud-panel-cyan rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-cyan-300 font-bold">
                Matchday Kickoff (5–7 Min Fixture)
              </p>
              <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-white">
                Select Tournament Cup
              </h2>
            </div>
            {reviewCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                {reviewCount} Review Queued
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TOURNAMENTS.map((t) => {
              const locked = clubOvr < t.requiredOvr;
              const selected = selectedTournament === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTournament(t.id)}
                  className={`text-left rounded-xl p-3 border transition ${
                    selected
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_-6px_rgba(34,211,238,0.5)]'
                      : 'bg-slate-900/75 border-slate-700/80 hover:border-slate-500'
                  } ${locked ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-broadcast font-bold text-sm text-white flex items-center gap-1.5">
                      <Trophy className="w-4 h-4" style={{ color: t.badgeColor }} />
                      {t.name}
                    </span>
                    {locked ? (
                      <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> OVR {t.requiredOvr}
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono font-bold text-amber-300">
                        {t.coinMultiplier}x Coins
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">{t.description}</p>
                </button>
              );
            })}
          </div>

          {/* Optional Targeted Subject Practice */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-700/70">
            <label htmlFor="focus-subject" className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-cyan-300" />
              <span>Zone Mode:</span>
            </label>
            <select
              id="focus-subject"
              value={focusSubject}
              onChange={(e) => setFocusSubject(e.target.value)}
              className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
            >
              <option value="">Adaptive Finals (All 7 Non-Math Subjects)</option>
              {SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  Focus Exam Drill: {subj} Only
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => startMatch(selectedTournament, focusSubject || null)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-broadcast font-bold text-lg tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
          >
            {isLocked ? (
              <>
                <Lock className="w-5 h-5" />
                <span>Reach Club OVR {currentTournament.requiredOvr} to Unlock</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>KICK OFF {currentTournament.name.toUpperCase()}</span>
              </>
            )}
          </button>
        </section>

        {/* Right: Club Navigation Cards */}
        <section className="lg:col-span-5 grid grid-cols-2 gap-3 content-stretch">
          <button
            type="button"
            onClick={() => setScreen('training')}
            className="hud-panel rounded-2xl p-4 text-left hover:border-cyan-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 group-hover:scale-105 transition">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-broadcast font-bold text-base text-white">Training Ground</h3>
              <p className="text-xs text-slate-300 mt-1">
                4 Arcade Minigames: Free Kick, Keeper, Crossbar &amp; Blitz.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('packs')}
            className="hud-panel rounded-2xl p-4 text-left hover:border-amber-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 group-hover:scale-105 transition">
              <PackageOpen className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-broadcast font-bold text-base text-white">Pack Walkouts</h3>
              <p className="text-xs text-slate-300 mt-1">
                Tunnel walkout reveals! Unlock Squad Cards, Boots &amp; Themes.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('clubhouse')}
            className="hud-panel rounded-2xl p-4 text-left hover:border-purple-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 group-hover:scale-105 transition">
              <Shirt className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-broadcast font-bold text-base text-white">Locker Room</h3>
              <p className="text-xs text-slate-300 mt-1">
                Equip Stadium Themes, Jerseys, Ball Trails &amp; Squad ({unlockedSquad.length}/11).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('report')}
            className="hud-panel rounded-2xl p-4 text-left hover:border-cyan-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 group-hover:scale-105 transition">
              <Award className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-broadcast font-bold text-base text-white">Manager&apos;s Report</h3>
              <p className="text-xs text-slate-300 mt-1">
                Study priorities, answer times &amp; oral review.
              </p>
            </div>
          </button>
        </section>
      </main>

      {/* Footer Pitch Zone Legend */}
      <footer className="hud-panel rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span><strong className="text-sky-300">Backline:</strong> Grammar &amp; Latin</span>
          <span><strong className="text-emerald-300">Midfield:</strong> Science &amp; Geography</span>
          <span><strong className="text-amber-300">Final Third:</strong> History, Literature &amp; Bible</span>
        </div>
        <span className="text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Mouse • Touch • Keys 1–4 • Xbox Gamepad
        </span>
      </footer>
    </div>
  );
}

const exam=[["You chew bread and mix it with saliva. What do you swallow?","A bolus","Chyme","Bile","A nutrient"],["Which change turns a bolus into chyme?","Churning with stomach juices","Chewing with saliva","Absorption into blood","Storage in the gallbladder"],["Where do most digested nutrients enter the body from the digestive tract?","Small intestine","Large intestine","Stomach","Esophagus"],["Food has just left the stomach. What enters the small intestine?","Chyme","A dry bolus","Saliva alone","Bile alone"],["Which organ makes bile to help digest fats?","Liver","Gallbladder","Stomach","Large intestine"],["Which organ stores bile until a meal needs it?","Gallbladder","Liver","Pancreas","Esophagus"],["Which route puts digestion and absorption in order?","Mouth, stomach, small intestine","Mouth, small intestine, stomach","Stomach, mouth, large intestine","Mouth, large intestine, stomach"],["Blood leaves the right ventricle. Where does it go next?","Lungs","Left ventricle","Brain","Right atrium"],["A vessel carries blood away from the heart toward the lungs. What is it?","An artery","A vein","A valve","A tendon"],["What keeps blood from flowing backward inside the heart?","Valves","Veins","Ribs","Arteries"],["What carries blood back to the heart from the body?","Veins","Arteries","Tendons","Valves"],["When you bend your elbow, what contracts to pull on the forearm through a tendon?","Biceps muscle","Ligament","Forearm bone","Elbow joint"],["A rock leaves a dark mark. Which statement is an inference?","It might contain graphite.","The mark looks gray.","The line is short.","The mark shines."],["Which observation challenged the old Earth-centered model by showing Venus can look nearly full?","The phases of Venus","Craters on the Moon","Spots on the Sun","The brightness of Mars"],["Which line means “He leads me beside still waters”?","Super aquam refectionis educavit me.","In loco pascuae, ibi me collocavit.","Animam meam convertit.","Dominus regit me."],["Finish “Dominus regit me, et …”","nihil mihi deerit","propter nomen suum","animam meam convertit","ibi me collocavit"],["What does “Animam meam convertit” mean?","He restores my soul.","He leads me beside still waters.","I shall not want.","He makes me lie down."],["Which phrase means “in paths of righteousness”?","super semitas iustitiae","super aquam refectionis","in loco pascuae","propter nomen suum"],["Complete “Super ___ refectionis educavit me.”","aquam","animam","semitas","nomen"],["Translate “In loco pascuae, ibi me collocavit.”","He makes me lie down in green pastures.","He restores my soul.","He leads me beside still waters.","I shall not want."],["What does “propter nomen suum” mean?","For his name’s sake","Beside still waters","My soul","In green pastures"],["Which words mean “I shall not want”?","Nihil mihi deerit","Dominus regit me","Animam meam convertit","Ibi me collocavit"],["Which words finish the line about still waters after “Super aquam refectionis”?","educavit me","me collocavit","regit me","mihi deerit"],["Which line follows the still waters at the start of Psalm 23:3?","Animam meam convertit.","Dominus regit me.","In loco pascuae, ibi me collocavit.","Et nihil mihi deerit."]];
const examKey='ffc-exam-20261216';
const readExam=()=>JSON.parse(localStorage.getItem(examKey)||'null');
function Mastery(){
 const [s,set]=useState(readExam),[choice,pick]=useState(null);
 const i=s?.answers.length||0, done=i===exam.length;
 const button='rounded-xl p-3 text-left font-bold border border-cyan-400/40 ';
 function save(d){localStorage.setItem(examKey,JSON.stringify(d));set(d);pick(null)}
 function lock(){
  const d=readExam();
  if(d.answers.length!==i){set(d);pick(null);return}
  if(choice===null||done)return;
  d.answers.push(choice);
  if(d.answers.length===24){
   const score=d.answers.filter(a=>a===0).length;
   d.xp=score===24?500:score>=18?100:0;
  }
  save(d);
  window.recordFamilyAnswer?.(i<14?'Science':'Latin','Mastery · '+exam[i][0],choice===0)
 }
 return <>
 <button className={button+'my-3 bg-cyan-950 text-cyan-200 shrink-0'} onClick={()=>{set(readExam());pick(null);document.getElementById('exam24').showModal()}}>
 ⚽ Science + Latin • {done?'Review results · '+s.xp+' Mastery XP':s?'Resume mastery · '+i+'/24':'Mastery Cup · Win 500 XP'}
 </button>
 <dialog id="exam24" style={{margin:'auto',width:'min(94vw,620px)',maxHeight:'90dvh',overflowY:'auto',padding:20,background:'#07182c',color:'white',borderRadius:20,border:'1px solid #22d3ee'}}>
 <div className="flex justify-between items-center text-cyan-300 font-bold">MASTERY CUP <button className="p-2" onClick={()=>document.getElementById('exam24').close()}>{s&&!done?'Save & exit':'Close'}</button></div>
 {!s?<div className="grid gap-4 py-4"><h2 className="text-2xl font-bold">Ryder’s final challenge</h2>
 <p>14 science + 10 Latin questions. One attempt on this browser. Choose carefully. Locked answers are final. You can pause and resume.</p>
 <p>24 right • 500 XP<br/>18–23 right • 100 XP<br/>Below 18 • 0 XP</p>
 <button className={button+'bg-cyan-800'} onClick={()=>save(readExam()||{answers:[],xp:0,order:exam.map(()=>shuffleExam())})}>Start my attempt</button></div>
 :done?<div className="grid gap-3 py-3"><h2 className="text-2xl font-bold">{s.answers.filter(a=>a===0).length}/24 · +{s.xp} Mastery XP</h2>
 Science {s.answers.slice(0,14).filter(a=>a===0).length}/14 • Latin {s.answers.slice(14).filter(a=>a===0).length}/10
 <p>{s.xp===500?'Perfect match!':'Final score saved. Review your misses below.'}</p>
 {exam.map(([q,a,...wrong],j)=>s.answers[j]!==0&&<div key={j} className="border-t border-slate-600 pt-3">{q}<div className="text-orange-300">You chose {wrong[s.answers[j]-1]}</div><strong className="text-green-300">{a}</strong></div>)}</div>
 :<div key={i} className="grid gap-3 py-2">
 <p>{i<14?'Science':'Latin'} · {i+1} / 24</p><progress value={i} max="24" style={{width:'100%'}}/>
 <h2 className="font-bold text-xl">{exam[i][0]}</h2>
 {s.order[i].map(a=><button key={a} aria-pressed={choice===a} className={button+(choice===a?'bg-cyan-700':'bg-slate-800')} onClick={()=>pick(a)}>{choice===a?'✓ ':''}{exam[i][a+1]}</button>)}
 <button disabled={choice===null} className={button+'bg-emerald-700 disabled:opacity-40'} onClick={lock}>{i===23?'Lock & score':'Lock answer'}</button></div>}
 </dialog></>
}

function shuffleExam(){const a=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
