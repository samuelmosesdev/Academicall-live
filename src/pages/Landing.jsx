import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BookOpen, Sparkles, CalendarDays, Users, Check, Menu, X, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homePathFor, nextOnboardingPath } from '../lib/roles';
import { Magnetic } from '../components/UpgradeMotion';

const features = [
  [BookOpen, 'Your library. Finally together.', 'Course materials, past questions and your own notes. A calmer place to find what you need.', '01 / LEARN'],
  [CalendarDays, 'A little more ahead.', 'Keep your classes and department updates in view. Make room for the work that matters.', '02 / ORGANISE'],
  [GraduationCap, 'Build your next chapter.', 'Prepare for UTME with focused practice, a familiar test experience and progress you can see.', '03 / PRACTISE'],
];
export default function Landing() {
  const { profile, user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [faq, setFaq] = useState(0);
  const destination = user ? nextOnboardingPath(profile) || homePathFor(profile) : '/signup';
  return <div className="aurora-landing theme-light-only">
    <header className="aurora-nav"><Link to="/" className="aurora-brand"><span><Sparkles size={20}/></span>academicall<span className="brand-dot">.</span></Link>
      <nav className={menu ? 'is-open' : ''}><a href="#product" onClick={()=>setMenu(false)}>The experience</a><a href="#aspirants" onClick={()=>setMenu(false)}>For aspirants</a><a href="#questions" onClick={()=>setMenu(false)}>Questions</a></nav>
      <div className="aurora-nav-actions"><Link to="/login">Sign in</Link><Link className="aurora-button compact" to={destination}>Get started <ArrowUpRight size={16}/></Link></div>
      <button className="aurora-mobile-menu" aria-label="Toggle menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
    </header>
    <main>
      <section className="aurora-hero"><div className="aurora-orbit orbit-one"/><div className="aurora-orbit orbit-two"/>
        <div className="aurora-hero-copy"><span className="aurora-eyebrow"><i/> A little structure. A lot of possibility.</span>
          <h1>More clarity.<br/>More momentum.<br/><span>Your next chapter.</span></h1>
          <p>From your first practice test to your final lecture.<br className="desktop-break"/> Your academic life, beautifully connected.</p>
          <div className="aurora-hero-actions"><Magnetic><Link className="aurora-button" to={destination}>{user?'Open your dashboard':'Find your flow'} <ArrowUpRight size={19}/></Link></Magnetic><a className="aurora-text-link" href="#product">Take a look around <ArrowRight size={17}/></a></div>
          <div className="aurora-trust"><span className="aurora-avatars"><img src="/images/campus/student-phone.webp" alt=""/><span>O</span><span>A</span></span><p>Built around real student life.<br/><b>Free to start. Room to grow.</b></p></div>
        </div>
        <div className="aurora-hero-art" aria-label="Preview of your connected academic workspace"><div className="aurora-art-top"><span><i/> YOUR SPACE TO GROW</span><Sparkles size={16}/></div>
          <div className="aurora-photo"><img src="/images/campus/study-group.webp" alt="Students learning together on campus"/><span className="aurora-photo-label">Good things happen<br/><b>when we learn together.</b></span></div>
          <div className="aurora-floating-card"><span className="aurora-icon"><CalendarDays size={20}/></span><div><small>UP NEXT · YOUR TIMETABLE</small><strong>A clearer day starts here.</strong><span>Classes, updates & a little breathing room</span></div><Check size={18}/></div>
          <div className="aurora-art-bottom"><div><strong>One place.</strong><span>For everything you're becoming.</span></div><ArrowUpRight size={28}/></div>
        </div>
      </section>
      <div className="aurora-strip"><span>LESS SEARCHING. MORE LEARNING.</span><span><BookOpen size={18}/> Your materials</span><span><CalendarDays size={18}/> Your schedule</span><span><Users size={18}/> Your community</span><span><GraduationCap size={18}/> Your future</span></div>
      <section id="product" className="aurora-section"><div className="aurora-section-heading"><div><span className="aurora-eyebrow">MADE FOR YOUR EVERYDAY</span><h2>A good place<br/>to get somewhere.</h2></div><p>Keep the moving parts of student life together.<br/>Less friction between you and your next step.</p></div><div className="aurora-feature-grid">{features.map(([Icon,title,body,label])=><article className="aurora-feature" key={title}><span className="aurora-feature-label">{label}</span><span className="aurora-feature-icon"><Icon size={29}/></span><h3>{title}</h3><p>{body}</p><Link to={destination} aria-label={`Get started: ${title}`}><ArrowUpRight size={23}/></Link></article>)}</div></section>
      <section id="aspirants" className="aurora-aspirants"><div><span className="aurora-eyebrow">BIG PLANS START WITH A SMALL STEP</span><h2>Your ambition.<br/><em>A little more direction.</em></h2><p>Choose your test. Find your subject. Settle into focused practice. We’ll take care of the setup so you can focus on what’s ahead.</p><Link className="aurora-button" to={user?'/utme':'/signup?type=aspirant'}>Start your next chapter <ArrowUpRight size={18}/></Link></div><div className="aurora-steps">{['Choose your test','Find your focus','Make progress'].map((s,i)=><div key={s}><span>0{i+1}</span><strong>{s}</strong><Check size={19}/></div>)}<p>YOUR PACE. YOUR POSSIBILITY.</p></div></section>
      <section className="aurora-section aurora-faq" id="questions"><div><span className="aurora-eyebrow">A FEW GOOD QUESTIONS</span><h2>Let’s clear<br/>things up.</h2></div><div>{[['Can I get started for free?','Yes. Create an account to explore. Available free and premium features are shown in your account, and may be updated by your institution.'],['Is it made for my phone?','Absolutely. Your workspace adapts to your screen, with quick navigation and a light or dark appearance.'],['Can I prepare for UTME?','Yes. Aspirants can choose a test and subject, then start a guided practice session.'],['How do access cards work?','Your school or an authorised administrator can issue a card assigned to your account. Redeem it in your dashboard to activate the included plan.']].map(([q,a],i)=><article key={q}><button aria-expanded={faq===i} onClick={()=>setFaq(faq===i?-1:i)}>{q}<span>{faq===i?'−':'+'}</span></button>{faq===i&&<p>{a}</p>}</article>)}</div></section>
      <section className="aurora-final"><span className="aurora-eyebrow">YOUR NEXT CHAPTER IS CALLING</span><h2>Make space for<br/><em>what’s possible.</em></h2><Magnetic><Link className="aurora-button" to={destination}>Let’s get started <ArrowUpRight size={19}/></Link></Magnetic><p>One account. Your academic world.</p></section>
    </main><footer className="aurora-footer"><Link className="aurora-brand" to="/">academicall.</Link><span>Made for the way you grow.</span><Link to="/privacy">Privacy</Link><span>© {new Date().getFullYear()} Academicall</span></footer>
  </div>;
}
