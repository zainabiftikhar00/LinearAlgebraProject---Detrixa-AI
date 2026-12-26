"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import { Activity, ArrowRight, BookOpen, BrainCircuit, Calculator, Check, ChevronRight, CircleHelp, GraduationCap, Grid2X2, Lightbulb, Menu, MessageCircle, RotateCcw, Send, Sparkles, Target, Trophy, X } from "lucide-react";
import { determinant, randomMatrix, type Matrix } from "@/lib/determinants";
import { analyzeMatrix, formatComplex, parseCell, type CalculatorMatrix } from "@/lib/complex-determinants";
import { accuracy, EMPTY_PROGRESS, type Progress } from "@/lib/progress";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";


type Section = "Overview"|"Learn"|"Calculator"|"AI Tutor"|"Practice"|"Progress";
const nav: {name:Section; icon:typeof Grid2X2}[] = [
  {name:"Overview",icon:Grid2X2},{name:"Learn",icon:BookOpen},{name:"Calculator",icon:Calculator},{name:"AI Tutor",icon:BrainCircuit},{name:"Practice",icon:Target},{name:"Progress",icon:Activity}
];

const lessons = [
  {id:"intro",title:"What is a determinant?",time:"4 min",level:"Beginner",body:"A determinant is a single number calculated from a square matrix. It tells us useful information about the matrix, including whether it has an inverse. We write the determinant using vertical bars, such as |A|."},
  {id:"two",title:"The 2×2 determinant",time:"6 min",level:"Beginner",body:"For A = [[a,b],[c,d]], the determinant is ad − bc. Multiply the main diagonal, then subtract the product of the other diagonal."},
  {id:"three",title:"The 3×3 determinant",time:"9 min",level:"Intermediate",body:"Expand along the first row: a(ei − fh) − b(di − fg) + c(dh − eg). Notice the alternating signs +, −, +. Each bracket is a 2×2 determinant."},
  {id:"properties",title:"Important properties",time:"7 min",level:"Intermediate",body:"Swapping two rows changes the sign. Equal or proportional rows give determinant zero. Multiplying one row by k multiplies the determinant by k. A triangular matrix has determinant equal to the product of its diagonal entries."}
];

const examples: {title:string; matrix:Matrix; note:string}[] = [
  {title:"A simple 2×2",matrix:[[3,2],[1,4]],note:"3×4 − 2×1 = 10"},
  {title:"A 3×3 example",matrix:[[1,2,3],[0,4,5],[1,0,6]],note:"Expand across the first row to get 22"}
];

export default function Home() {
  const [section,setSection] = useState<Section>("Overview");
  const [size,setSize] = useState<2|3>(2);
  const [matrix,setMatrix] = useState<CalculatorMatrix>([[3,2],[1,4]]);
  const [result,setResult] = useState<number|string|null>(null);
  const [error,setError] = useState("");
  const [progress,setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [chat,setChat] = useState<{role:"user"|"assistant";text:string}[]>([{role:"assistant",text:"Hi! I’m your determinant tutor. Ask me a question, or select a matrix in the calculator and I’ll explain it step by step."}]);
  const sending = useRef(false);
  const [hydrated,setHydrated] = useState(false);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [lesson,setLesson] = useState("intro");
  const [practice,setPractice] = useState<{m:Matrix; answer:number; choices:number[]}|null>(null);
  const [selected,setSelected] = useState<number|null>(null);
  const [feedback,setFeedback] = useState("");
  const [difficulty,setDifficulty] = useState<"Easy"|"Medium"|"Challenge">("Easy");
  const [mobileOpen,setMobileOpen] = useState(false);

  useEffect(()=>{ try { const raw=localStorage.getItem("determinant-progress"); if(raw) { const p=JSON.parse(raw); const count=(v:unknown)=>typeof v==="number" && Number.isSafeInteger(v) && v>=0?v:0; const attempted=count(p.attempted); setProgress({attempted,correct:Math.min(attempted,count(p.correct)),quizzes:count(p.quizzes),bestScore:Math.min(100,count(p.bestScore)),lessons:lessons.filter(l=>Array.isArray(p.lessons)&&p.lessons.includes(l.id)).map(l=>l.id)}); } } catch {} finally {setHydrated(true);} },[]);
  useEffect(()=>{ if(hydrated) try {localStorage.setItem("determinant-progress",JSON.stringify(progress));} catch {} },[progress,hydrated]);
  const analysis = useMemo(()=>{try{return analyzeMatrix(matrix)}catch{return null}},[matrix]);
  const det = analysis?.value ?? null;
  const currentLesson = lessons.find(x=>x.id===lesson)!;
  const solved = result !== null;

  function changeSize(n:2|3) {
    setSize(n);
    setMatrix(Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>matrix[r]?.[c]??0)));
    setResult(null);
    setError("");
  }

  function setCell(r:number,c:number,v:string) {
    const next=matrix.map(row=>[...row]);
    next[r][c]=v;
    setMatrix(next);
    setResult(null);
    setError("");
  }

  function calculate() {
    try {
      const value=analyzeMatrix(matrix).value;
      setResult(value);
      setError("");
    } catch(e) {
      setError(e instanceof Error?e.message:"Invalid matrix");
    }
  }

  function markLesson(id:string) {
    setProgress(p=>({...p,lessons:p.lessons.includes(id)?p.lessons:[...p.lessons,id]}));
  }

  function newPractice() {
    const n:2|3=difficulty==="Easy"?2:3;
    const m=randomMatrix(n,difficulty==="Challenge"?-9:-5,difficulty==="Challenge"?9:5);
    const answer=determinant(m);
    const opts=new Set<number>([answer]);
    while(opts.size<4) opts.add(answer+Math.floor(Math.random()*17)-8);
    setPractice({m,answer,choices:[...opts].sort(()=>Math.random()-.5)});
    setSelected(null);
    setFeedback("");
  }

  function answerPractice(v:number) {
    if(!practice||selected!==null)return;
    setSelected(v);
    const ok=v===practice.answer;
    setFeedback(ok?"Correct. Your calculation matches the determinant.":"Not quite. Review the expansion, then try another question.");
    setProgress(p=>{
      const attempted=p.attempted+1;
      const correct=p.correct+(ok?1:0);
      return {...p,attempted,correct,bestScore:Math.max(p.bestScore,Math.round(correct/attempted*100))};
    });
  }

  async function sendChat(textOverride?:string, mode="general") {
    const text=(textOverride??message).trim();
    if(!text||sending.current)return;
    sending.current=true;
    setChat(c=>[...c,{role:"user",text}]);
    setMessage("");
    setBusy(true);
    try {
      const res=await fetch("/api/tutor",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message:analysis && !analysis.realMatrix ? (text.slice(0,1200)+"\nCurrent complex matrix: "+JSON.stringify(matrix.map(row=>row.map(v=>formatComplex(parseCell(v)))))+". Verified determinant: "+analysis.value).slice(0,2000):text,matrix:analysis?.realMatrix??undefined,mode,history:chat.slice(-12).map(c=>({...c,text:c.text.slice(0,12000)}))})
      });
      const data=await res.json();
      setChat(c=>[...c,{role:"assistant",text:data.reply?(data.notice?`[Local tutor — ${data.notice}]\n\n${data.reply}`:data.reply):data.error||"I couldn't answer that. Please try again."}]);
    } catch {
      setChat(c=>[...c,{role:"assistant",text:"Connection error. Check your network and try again."}]);
    } finally {
      sending.current=false;
      setBusy(false);
    }
  }

  function resetProgress(){setProgress(EMPTY_PROGRESS);}
  const progressPct=Math.round(progress.lessons.length/lessons.length*100);

  return <div className="min-h-screen">
    <aside className="sidebar fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col border-r border-slate-200 bg-white px-5 py-6">
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><GraduationCap size={22}/></div>
        <div>
          <div className="font-bold tracking-tight">Determinant<span className="text-indigo-600">AI</span></div>
          <div className="text-[11px] text-slate-400">YOUR MATH COMPANION</div>
        </div>
      </div>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</div>
      <nav className="space-y-1">
        {nav.map(item=><button key={item.name} onClick={()=>setSection(item.name)} className={`navitem ${section===item.name?"active":""}`}>
          <item.icon size={17}/>{item.name}
          {item.name==="AI Tutor"&&<span className="ml-auto rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] text-indigo-600">AI</span>}
        </button>)}
      </nav>
      <div className="mt-auto rounded-2xl bg-[#f5f5ff] p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-indigo-600"/> Learning tip</div>
        <p className="text-xs leading-5 text-slate-500">For 3×3 determinants, keep the +, −, + signs visible as you expand.</p>
        <button onClick={()=>setSection("Learn")} className="mt-3 flex items-center gap-1 text-xs font-semibold text-indigo-600">Explore lessons <ArrowRight size={13}/></button>
      </div>
      <div className="mt-5 px-2 text-[11px] text-slate-400">DETERMINANT AI TUTOR · v1.0</div>
    </aside>

    <main className="maincontent ml-[248px] min-h-screen p-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[.14em] text-indigo-600">Learning workspace</div>
          <h1 className="text-2xl font-bold tracking-tight">{section==="Overview"?"Good learning starts here.":section}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {section==="Overview"?"Build confidence with determinants, one step at a time.":section==="Calculator"?"Calculate 2×2 and 3×3 determinants with verified steps.":section==="Learn"?"Short lessons, clear formulas and worked examples.":section==="Practice"?"Practice with instant feedback and score tracking.":section==="Progress"?"A snapshot of your learning activity.":"Ask questions and get guided explanations."}
          </p>
        </div>
        <div className="hidden items-center gap-3 sm:flex">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400"/> Progress saved locally</div>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">S</div>
        </div>
        <button className="mobile-nav hidden rounded-lg border bg-white p-2" onClick={()=>setMobileOpen(!mobileOpen)}><Menu size={20}/></button>
      </header>

      {mobileOpen&&<div className="panel mb-5 grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
        {nav.map(x=><button key={x.name} onClick={()=>{setSection(x.name);setMobileOpen(false)}} className="navitem">{x.name}</button>)}
      </div>}

      {section==="Overview"&&<div className="space-y-6">
        <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#173e35] to-[#3d8066] p-7 text-white shadow-soft md:p-9">
          <div className="relative z-10 max-w-[570px]">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs"><Sparkles size={13}/> Your personal math workspace</div>
            <h2 className="text-3xl font-bold leading-tight md:text-[38px]">Make determinants<br/>make sense.</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-indigo-100">Understand the logic, practice the method, and check every calculation with your AI-powered learning companion.</p>
            <button onClick={()=>setSection("Learn")} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-indigo-700">Start learning <ArrowRight size={16}/></button>
          </div>
          <div className="absolute -right-8 -top-12 hidden h-72 w-72 rounded-full border-[38px] border-white/10 md:block"/>
          <div className="absolute bottom-[-90px] right-24 hidden h-64 w-64 rounded-full border-[1px] border-white/15 md:block"/>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Practice questions",value:progress.attempted,icon:Target,sub:"Questions answered"},{label:"Practice accuracy",value:accuracy(progress)+"%",icon:Activity,sub:"Correct answers so far"},{label:"Lessons completed",value:`${progress.lessons.length}/${lessons.length}`,icon:BookOpen,sub:"Keep your learning moving"},{label:"Course status",value:progress.lessons.length===lessons.length?"Complete":"In progress",icon:Trophy,sub:"Work through each lesson"}].map(x=><div className="panel p-5" key={x.label}>
            <div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{x.label}</span><x.icon size={18} className="text-indigo-500"/></div>
            <div className="mt-3 text-2xl font-bold">{x.value}</div>
            <div className="mt-1 text-[11px] text-slate-400">{x.sub}</div>
          </div>)}
        </div>
        <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <div className="panel p-6">
            <div className="mb-5 flex items-center justify-between">
              <div><h3 className="font-bold">Your learning path</h3><p className="mt-1 text-xs text-slate-400">A clear route from basics to confidence</p></div>
              <span className="text-sm font-bold text-indigo-600">{progressPct}%</span>
            </div>
            <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500 transition-all" style={{width:progressPct+"%"}}/></div>
            <div className="space-y-3">
              {lessons.map((l,i)=><button key={l.id} onClick={()=>{setLesson(l.id);setSection("Learn")}} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50/40">
                <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${progress.lessons.includes(l.id)?"bg-emerald-100 text-emerald-600":"bg-indigo-50 text-indigo-600"}`}>{progress.lessons.includes(l.id)?<Check size={17}/>:<span className="text-sm font-bold">{i+1}</span>}</div>
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{l.title}</div><div className="mt-1 text-xs text-slate-400">{l.time} · {l.level}</div></div>
                <ChevronRight size={17} className="text-slate-300"/>
              </button>)}
            </div>
          </div>
          <div className="space-y-5">
            <div className="panel p-6">
              <div className="mb-4 flex items-center gap-2"><div className="rounded-lg bg-violet-100 p-2 text-violet-600"><Calculator size={18}/></div><h3 className="font-bold">Quick calculator</h3></div>
              <p className="mb-4 text-sm leading-6 text-slate-500">Jump into a matrix and see its determinant with a complete breakdown.</p>
              <button onClick={()=>setSection("Calculator")} className="secondary w-full">Open smart calculator <ArrowRight className="ml-2 inline" size={15}/></button>
            </div>
            <div className="panel p-6">
              <div className="mb-3 flex items-center gap-2"><div className="rounded-lg bg-amber-100 p-2 text-amber-600"><BrainCircuit size={18}/></div><h3 className="font-bold">Ask your AI tutor</h3></div>
              <p className="mb-4 text-sm leading-6 text-slate-500">Get a hint, unpack a confusing step, or ask why a determinant matters.</p>
              <button onClick={()=>setSection("AI Tutor")} className="secondary w-full">Start a conversation <ArrowRight className="ml-2 inline" size={15}/></button>
            </div>
          </div>
        </div>
      </div>}

      {section==="Learn"&&<div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="panel h-fit p-3">
          <div className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Course contents</div>
          {lessons.map((l,i)=><button key={l.id} onClick={()=>setLesson(l.id)} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm ${lesson===l.id?"bg-indigo-50 text-indigo-700":"text-slate-600 hover:bg-slate-50"}`}>
            <span className="text-xs text-slate-400">0{i+1}</span><span className="flex-1">{l.title}</span>
            {progress.lessons.includes(l.id)&&<Check size={14} className="text-emerald-500"/>}
          </button>)}
        </div>
        <div className="panel p-6 md:p-8">
          <div className="mb-5 flex items-center gap-2 text-xs font-semibold text-indigo-600"><BookOpen size={15}/>{currentLesson.level} · {currentLesson.time}</div>
          <h2 className="text-2xl font-bold">{currentLesson.title}</h2>
          <p className="mt-4 max-w-3xl leading-7 text-slate-600">{currentLesson.body}</p>
          {lesson==="two"&&<div className="my-6 rounded-2xl bg-indigo-50 p-5"><div className="text-xs font-bold uppercase tracking-wider text-indigo-500">Formula</div><div className="my-3 text-center text-2xl font-semibold text-indigo-950">|A| = ad − bc</div><div className="text-center text-sm text-indigo-800">A = [ a&nbsp; b ; c&nbsp; d ]</div></div>}
          {lesson==="three"&&<div className="my-6 rounded-2xl bg-indigo-50 p-5"><div className="text-xs font-bold uppercase tracking-wider text-indigo-500">First-row expansion</div><div className="my-3 text-center text-xl font-semibold text-indigo-950">a(ei − fh) − b(di − fg) + c(dh − eg)</div><div className="text-center text-sm text-indigo-800">Remember the sign pattern: +, −, +</div></div>}
          {lesson==="properties"&&<ul className="my-5 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
            <li>Swapping two rows reverses the sign of the determinant.</li>
            <li>If two rows are equal or proportional, the determinant is zero.</li>
            <li>A triangular matrix has determinant equal to the product of its main diagonal entries.</li>
            <li>The determinant of the identity matrix is 1.</li>
          </ul>}
          <div className="my-7 border-t border-slate-100 pt-6">
            <h3 className="mb-4 font-bold">Worked examples</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {examples.map(ex=><div key={ex.title} className="rounded-xl border border-slate-100 p-4">
                <div className="mb-3 text-sm font-semibold">{ex.title}</div>
                <div className="flex items-center gap-4"><MatrixView matrix={ex.matrix}/><div>
                  <div className="text-sm font-bold text-indigo-600">{ex.note}</div>
                  <button onClick={()=>{setMatrix(ex.matrix);setSize(ex.matrix.length as 2|3);setResult(null);setError("");setSection("Calculator")}} className="mt-2 text-xs font-semibold text-slate-500 underline">Try in calculator</button>
                </div></div>
              </div>)}
            </div>
          </div>
          <button onClick={()=>{markLesson(lesson);const idx=lessons.findIndex(l=>l.id===lesson);if(idx<lessons.length-1)setLesson(lessons[idx+1].id)}} className="primary">Mark lesson complete <Check className="ml-2 inline" size={15}/></button>
        </div>
      </div>}

      {section==="Calculator"&&<div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold">Matrix workspace</h3><p className="mt-1 text-xs text-slate-400">Enter real or complex values (e.g. 2+3i)</p></div>
            <div className="flex rounded-lg bg-slate-100 p-1">{([2,3] as const).map(n=><button key={n} onClick={()=>changeSize(n)} className={`rounded-md px-3 py-2 text-xs font-semibold ${size===n?"bg-white text-indigo-600 shadow-sm":"text-slate-500"}`}>{n} × {n}</button>)}</div>
          </div>
          <div className="mx-auto max-w-[360px] py-6">
            <div className="relative px-5">
              <div className="absolute bottom-0 left-0 top-0 w-2 rounded-l-xl border-b-2 border-l-2 border-t-2 border-indigo-400"/>
              <div className="absolute bottom-0 right-0 top-0 w-2 rounded-r-xl border-b-2 border-r-2 border-t-2 border-indigo-400"/>
              <div className="grid gap-3 p-2" style={{gridTemplateColumns:`repeat(${size},minmax(0,1fr))`}}>
                {matrix.map((row,r)=>row.map((v,c)=><input key={`${r}-${c}`} aria-label={`row ${r+1} column ${c+1}`} className="matrix-cell" type="text" spellCheck={false} autoComplete="off" value={v} onChange={e=>setCell(r,c,e.target.value)}/>))}
              </div>
            </div>
          </div>
          {error&&<div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          <div className="flex flex-wrap gap-2">
            <button onClick={calculate} className="primary flex-1">Calculate determinant <ArrowRight className="ml-2 inline" size={15}/></button>
            <button onClick={()=>{setMatrix(randomMatrix(size));setResult(null);setError("")}} className="secondary"><RotateCcw size={16}/></button>
            <button onClick={()=>{setMatrix(Array.from({length:size},()=>Array(size).fill(0)));setResult(null);setError("")}} className="secondary">Clear</button>
          </div>
          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Current determinant preview</div>
            <div className="mt-1 text-2xl font-bold">{det===null?"—":det}</div>
            <div className="text-xs text-slate-400">Updates as you edit the matrix</div>
          </div>
        </div>

        <div className="panel p-6">
          <div className="mb-5 flex items-center gap-2">
            <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600"><Lightbulb size={18}/></div>
            <div><h3 className="font-bold">Step-by-step solution</h3><p className="text-xs text-slate-400">A deterministic calculation breakdown</p></div>
          </div>
          {solved&&result!==null?<>
            <div className="mb-5 rounded-xl bg-emerald-50 p-4"><div className="text-xs font-bold uppercase tracking-wider text-emerald-600">Final answer</div><div className="mt-1 text-3xl font-bold text-emerald-800">{result}</div></div>
            <div className="space-y-4">
              {(analysis?.steps??[]).map((s,i)=><div key={s.title} className="flex gap-3">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">{i+1}</div>
                <div><div className="text-sm font-semibold">{s.title}</div><div className="my-1 overflow-x-auto rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-indigo-700">{s.expression}</div><p className="text-xs leading-5 text-slate-500">{s.explanation}</p></div>
              </div>)}
            </div>
            <button
              onClick={()=>{
                setSection("AI Tutor");
                sendChat("Explain this solution and check the common mistakes.","explain");
              }}
              className="secondary mt-5 w-full"
            >
              Ask AI to explain these steps
            </button>
          </>:<div className="grid min-h-[340px] place-items-center text-center">
            <div><div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-500"><Calculator size={25}/></div><div className="font-semibold">Your solution will appear here</div><p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">Enter your matrix and select Calculate to reveal each step and the final determinant.</p></div>
          </div>}
        </div>
      </div>}

      {section==="AI Tutor"&&<div className="grid gap-5 xl:grid-cols-[1fr_280px]">
        <div className="panel flex min-h-[620px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-100 text-indigo-600"><BrainCircuit size={21}/></div>
            <div className="flex-1"><div className="font-bold">Determinant AI Tutor</div><div className="mt-0.5 flex items-center gap-1 text-xs text-emerald-600"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Ready to help</div></div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-600">AGENT MODE</span>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto bg-[#fafbfe] p-5">
            {chat.map((c,i)=><div key={i} className={`flex ${c.role==="user"?"justify-end":"justify-start"}`}>
              <div className={`max-w-[85%] min-w-0 overflow-x-auto whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${c.role==="user"?"rounded-br-md bg-indigo-600 text-white":"rounded-bl-md border border-slate-100 bg-white text-slate-700"}`}>
                {c.role === "user" || c.text.startsWith("[Local tutor — ") ? c.text : (
                  <div className="whitespace-normal space-y-3 break-words [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:pl-5 [&_ul]:pl-5 [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_.katex-display]:overflow-x-auto">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {c.text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math: string) => "\n\n$$\n" + math.trim() + "\n$$\n\n")}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>)}
            {busy&&<div className="text-xs text-slate-400">Tutor is thinking…</div>}
          </div>
          <div className="border-t border-slate-100 p-4">
            <div className="mb-3 flex flex-wrap gap-2">
              <button onClick={()=>sendChat("Give me a hint for solving the current matrix.","hint")} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:border-indigo-300">Give me a hint</button>
              <button onClick={()=>sendChat("Explain the formula for this matrix.","explain")} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:border-indigo-300">Explain formula</button>
              <button onClick={()=>sendChat("Generate one practice question for me.","practice")} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:border-indigo-300">Practice question</button>
            </div>
            <form onSubmit={e=>{e.preventDefault();sendChat()}} className="flex gap-2">
              <input maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)} className="field" placeholder="Ask anything about determinants…"/>
              <button disabled={busy||!message.trim()} className="primary px-4 disabled:opacity-50"><Send size={17}/></button>
            </form>
            <div className="mt-2 text-[10px] text-slate-400">Current matrix context: {size}×{size} · {det===null?"not available":`determinant ${det}`}</div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="panel p-5">
            <div className="mb-3 font-bold">Active matrix</div>
            <MatrixView matrix={matrix}/>
            <div className="mt-3 text-xs text-slate-500">Verified determinant: <b className="text-indigo-600">{det??"—"}</b></div>
            <button onClick={()=>setSection("Calculator")} className="secondary mt-4 w-full">Edit matrix</button>
          </div>
          <div className="panel p-5">
            <div className="mb-3 font-bold">Tutor capabilities</div>
            {["Explains concepts simply","Gives progressive hints","Checks calculations using math tools","Adapts to your selected matrix"].map(x=><div key={x} className="mb-3 flex gap-2 text-xs text-slate-500"><Check size={14} className="shrink-0 text-emerald-500"/>{x}</div>)}
          </div>
        </div>
      </div>}

      {section==="Practice"&&<div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="panel p-6 md:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold">Determinant challenge</h3><p className="mt-1 text-xs text-slate-400">Choose the correct determinant value</p></div>
            <select className="field max-w-[150px] text-sm" value={difficulty} onChange={e=>{setDifficulty(e.target.value as typeof difficulty);setPractice(null);setSelected(null);setFeedback("")}}>
              <option>Easy</option><option>Medium</option><option>Challenge</option>
            </select>
          </div>
          {!practice?<div className="grid min-h-[350px] place-items-center text-center">
            <div><div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Target size={28}/></div><h3 className="font-bold">Ready for a quick challenge?</h3><p className="mt-2 text-sm text-slate-400">Generate a random {difficulty==="Easy"?"2×2":"3×3"} determinant question.</p><button onClick={newPractice} className="primary mt-5">Generate question <ArrowRight className="ml-2 inline" size={15}/></button></div>
          </div>:<>
            <div className="my-8 flex justify-center"><MatrixView matrix={practice.m}/></div>
            <div className="mx-auto max-w-md">
              <div className="mb-3 text-center text-sm font-semibold">What is the determinant?</div>
              <div className="grid grid-cols-2 gap-3">
                {practice.choices.map(v=><button key={v} disabled={selected!==null} onClick={()=>answerPractice(v)} className={`rounded-xl border p-4 text-lg font-bold transition ${selected===v?(v===practice.answer?"border-emerald-400 bg-emerald-50 text-emerald-700":"border-red-300 bg-red-50 text-red-600"):selected!==null&&v===practice.answer?"border-emerald-400 bg-emerald-50 text-emerald-700":"border-slate-200 hover:border-indigo-300 hover:bg-indigo-50"}`}>{v}</button>)}
              </div>
              {feedback&&<div className={`mt-4 rounded-xl p-4 text-sm ${selected===practice.answer?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-700"}`}>{feedback}<div className="mt-1 text-xs">Correct answer: {practice.answer}</div></div>}
              <div className="mt-5 flex justify-center gap-2">
                <button onClick={()=>sendChat(`Give me a hint for this practice matrix ${JSON.stringify(practice.m)}.`,"hint")} className="secondary">Get a hint</button>
                <button onClick={newPractice} className="primary">{selected===null?"New question":"Next question"}</button>
              </div>
            </div>
          </>}
        </div>
        <div className="space-y-4">
          <div className="panel p-5">
            <div className="mb-3 flex items-center gap-2 font-bold"><Trophy size={17} className="text-amber-500"/> Practice stats</div>
            <div className="text-3xl font-bold">{accuracy(progress)}%</div>
            <div className="text-xs text-slate-400">Overall recorded accuracy</div>
            <div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-400" style={{width:accuracy(progress)+"%"}}/></div>
            <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Correct: {progress.correct}</span><span>Attempted: {progress.attempted}</span></div>
          </div>
          <div className="panel p-5"><div className="mb-2 font-bold">How to improve</div><p className="text-sm leading-6 text-slate-500">Write the formula first, substitute carefully, then check the signs before calculating. Use a hint if you get stuck.</p></div>
        </div>
      </div>}

      {section==="Progress"&&<div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Practice questions",value:progress.attempted},{label:"Correct answers",value:progress.correct},{label:"Practice accuracy",value:accuracy(progress)+"%"},{label:"Lessons completed",value:`${progress.lessons.length} / ${lessons.length}`}].map(x=><div key={x.label} className="panel p-5"><div className="text-xs text-slate-400">{x.label}</div><div className="mt-2 text-3xl font-bold">{x.value}</div></div>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="panel p-6">
            <h3 className="mb-4 font-bold">Lesson completion</h3>
            <div className="mb-3 flex justify-between text-sm"><span className="text-slate-500">Completed lessons</span><b>{progress.lessons.length} / {lessons.length}</b></div>
            <div className="h-3 rounded-full bg-slate-100"><div className="h-3 rounded-full bg-indigo-500" style={{width:progressPct+"%"}}/></div>
            <div className="mt-5 space-y-3">
              {lessons.map(l=><div key={l.id} className="flex items-center justify-between text-sm"><span className="text-slate-600">{l.title}</span>{progress.lessons.includes(l.id)?<span className="flex items-center gap-1 text-xs text-emerald-600"><Check size={14}/> Done</span>:<span className="text-xs text-slate-400">Not started</span>}</div>)}
            </div>
          </div>
          <div className="panel p-6">
            <h3 className="mb-2 font-bold">Progress data</h3>
            <p className="mb-5 text-sm leading-6 text-slate-500">Your learning progress is stored in this browser using local storage. It is not uploaded to a server.</p>
            <div className="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">Attempted questions and completed lessons persist on this device. Clearing browser storage will reset this data.</div>
            <button onClick={resetProgress} className="mt-5 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Reset progress</button>
          </div>
        </div>
      </div>}

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-5 text-[11px] text-slate-400"><span>© 2026 Determinant AI Tutor</span><span>Math calculations are deterministic · AI is used for explanations</span></footer>
    </main>
  </div>;
}

function MatrixView({matrix}:{matrix:CalculatorMatrix}) {
  return <div className="inline-flex items-stretch gap-2">
    <div className="w-2 rounded-l border-b-2 border-l-2 border-t-2 border-indigo-400"/>
    <div className="grid items-center gap-x-4 gap-y-2 py-1" style={{gridTemplateColumns:`repeat(${matrix.length}, minmax(20px,auto))`}}>
      {matrix.flatMap((row,r)=>row.map((v,c)=><span key={`${r}-${c}`} className="text-center font-mono text-sm font-semibold text-slate-700">{v}</span>))}
    </div>
    <div className="w-2 rounded-r border-b-2 border-r-2 border-t-2 border-indigo-400"/>
  </div>;
}
