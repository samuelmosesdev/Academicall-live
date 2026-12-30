import { featureRequestError } from '../lib/featureRequestError';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Timer, Sparkles, Check } from 'lucide-react';
import { api } from '../lib/api';
import { liveSession } from '../lib/utmeBank';
export default function UtmeCbt(){
 const [params,setParams]=useSearchParams();const step=Math.min(3,Math.max(1,Number(params.get('step'))||1));
 const [test,setTest]=useState('focused'),[subject,setSubject]=useState('use-of-english'),[others,setOthers]=useState([]),[style,setStyle]=useState('exam');
 const [catalog,setCatalog]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null);const navigate=useNavigate();
 const load=()=>{setError(null);api('/utme/catalog').then(setCatalog).catch(e=>setError(e));};
 useEffect(load,[]);
 const changeStep=n=>{setError(null);setParams({step:String(n)});};
 async function start(){setBusy(true);setError(null);try{const session=await api('/utme/sessions',{method:'POST',body:{test,...(test==='full'?{others}:{subject}),style}});liveSession.set(session);navigate('/utme/exam');}catch(e){setError(e);}finally{setBusy(false);}}
 const failure=featureRequestError(error);
 const chosen=test==='full'?others.length===3:!!subject;
 return <div className="upgrade-wizard"><span className="upgrade-overline">A little practice. A little closer.</span><div className="upgrade-heading"><div><h1>Find your focus.</h1><p>Your next chapter starts with one session.</p></div><GraduationCap size={32} className="text-violet"/></div>
 <div className="upgrade-stepper" aria-label={`Step ${step} of 3`}>{[1,2,3].map(i=><span key={i} className={i<=step?'is-active':''}/>)}</div>
 <div className="upgrade-panel upgrade-page" key={step}><span className="upgrade-overline">STEP 0{step} / 03</span>
 {error&&<div role="alert" className="upgrade-message">{failure.message} {failure.requiresPlan&&<Link to="/redeem" className="underline">Activate a plan</Link>} · <button onClick={load}>Retry</button></div>}
 {step===1&&<><h2>What are you preparing for?</h2><p className="upgrade-muted mb-6">Choose a focused session or settle into a full UTME experience.</p><div className="upgrade-wizard-options">{[['focused','Subject practice','Build confidence in one subject.',BookOpen],['full','Full UTME','English and your three chosen subjects.',GraduationCap]].map(([id,title,body,Icon])=><button className="upgrade-choice" key={id} aria-pressed={test===id} onClick={()=>setTest(id)}><Icon size={25}/><h3>{title}</h3><p>{body}</p></button>)}</div></>}
 {step===2&&<><h2>Choose your subject{test==='full'?'s':''}.</h2><p className="upgrade-muted mb-6">{test==='full'?'English is included. Choose your other three subjects.':'One focus. A little more confidence.'}</p>{!catalog?<div className="upgrade-wizard-options">{Array.from({length:8},(_,i)=><div className="upgrade-skeleton h-16" key={i}/>)}</div>:<div className="upgrade-wizard-options">{catalog.subjects.map(s=>{const locked=test==='full'&&s.slug==='use-of-english';const selected=locked||(test==='full'?others.includes(s.slug):s.slug===subject);return <button key={s.slug} className="upgrade-choice !p-4 flex items-center justify-between" disabled={locked||test==='full'&&!selected&&others.length>=3} aria-pressed={selected} onClick={()=>test==='full'?setOthers(o=>o.includes(s.slug)?o.filter(x=>x!==s.slug):[...o,s.slug]):setSubject(s.slug)}><span className="text-sm">{s.name}</span>{selected&&<Check size={16}/>}</button>;})}</div>}</>}
 {step===3&&<><h2>Make it your kind of session.</h2><p className="upgrade-muted mb-6">The test is prepared for you. Choose how you’d like to work.</p><div className="upgrade-wizard-options">{[['exam','Timed CBT','A focused exam experience.',Timer],['practice','Open practice','Take your time and learn as you go.',Sparkles]].map(([id,title,body,Icon])=><button className="upgrade-choice" key={id} aria-pressed={style===id} onClick={()=>setStyle(id)}><Icon size={25}/><h3>{title}</h3><p>{body}</p></button>)}</div><div className="upgrade-message">{test==='full'?'Full UTME':catalog?.subjects.find(s=>s.slug===subject)?.name||'Subject practice'} · {style==='exam'?'Timed session':'Learn at your pace'}<br/><span className="upgrade-muted">Your session is prepared securely when you start.</span></div></>}
 <div className="upgrade-wizard-footer"><button disabled={step===1||busy} onClick={()=>changeStep(step-1)} className="flex items-center gap-2 text-sm disabled:opacity-30"><ArrowLeft size={15}/> Back</button>{step<3?<button className="aurora-button" disabled={!catalog||step===2&&!chosen} onClick={()=>changeStep(step+1)}>Continue <ArrowRight size={16}/></button>:<button className="aurora-button" disabled={busy||!catalog||!chosen} onClick={start}>{busy?'Preparing your session…':'Let’s begin'} <ArrowRight size={16}/></button>}</div>
 </div><p className="upgrade-muted text-center mt-5">Small steps. Real progress.</p>{liveSession.get()&&<Link to="/utme/exam" className="block text-center mt-4 text-sm underline">Continue your unfinished session</Link>}</div>;
}
