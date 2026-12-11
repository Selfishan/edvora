import { ArrowRight, CalendarDays, Check, Sparkles, X } from 'lucide-react';
import { RELEASE_NOTES } from '@/data/releaseNotes';
import './release-notes.css';

type Props = { onClose: () => void };
export default function ReleaseNotesPopup({ onClose }: Props) {
  return <div className="release-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="release-card" role="dialog" aria-modal="true" aria-labelledby="release-title">
      <header className="release-top"><span className="release-brand"><span><Sparkles size={16}/></span> EDVORA <i>UPDATE</i></span><button onClick={onClose} aria-label="Close release notes"><X size={18}/></button></header>
      <div className="release-content">
        <div className="release-hero"><span className="release-confetti release-confetti-a">✳</span><span className="release-confetti release-confetti-b">✦</span><span className="release-pill">WHAT’S NEW <b>v{RELEASE_NOTES.version}</b></span><h1 id="release-title">A little more<br/><em>magic for your learning.</em></h1><p>We’ve been building new ways to make your effort visible and your study space feel like yours.</p><span className="release-date"><CalendarDays size={13}/> Synced {RELEASE_NOTES.date}</span></div>
        <div className="release-list"><span className="release-list-heading">IN THIS UPDATE</span>{RELEASE_NOTES.highlights.map((highlight,index)=><article key={highlight}><span className="release-list-icon"><Check size={14}/></span><span><small>0{index+1}</small>{highlight}</span></article>)}</div>
      </div>
      <footer className="release-footer"><span>Thanks for growing with EDVORA.</span><button onClick={onClose}>Explore the update <ArrowRight size={15}/></button></footer>
    </section>
  </div>;
}
