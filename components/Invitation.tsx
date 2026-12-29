"use client";
import { useWedding } from "./WeddingProvider";
import Monogram from "./Monogram";
import Ornament from "./Ornament";

// the opening scene's wall of prints (.c1 … .c12 in globals.css): these are the landscape ones, the rest are polaroids
const PRINTS = new Set([2, 4, 6, 9, 11]);

/** "You're Invited!": the printed invitation's wording on a framed card, over the same faded photos as the envelope scene.
    Phones read it top to bottom; computers set Ana's birthday and the golden anniversary side by side. */
export default function Invitation() {
  const wedding = useWedding();
  const c = wedding.celebration;
  return (
    <section id="invitation" className="invite center">
      <div className="invite-wall" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <figure key={i} className={`cl ${PRINTS.has(i + 1) ? "print" : "pola"} c${i + 1}`}>
            <img src={wedding.photos.collage[i] ?? `/images/c${i + 1}.webp`} alt="" loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
      <div className="invite-card reveal">
        <span className="invite-mono" aria-hidden><Monogram full /></span>
        <h2 className="invite-hello">{c.invited}</h2>
        <p className="invite-lead">{c.intro}</p>
        <div className="invite-pair">
          <p className="invite-name is-first">{c.first}</p>
          <p className="invite-caps is-first-note">{c.firstNote}</p>
          <Ornament />
          <p className="invite-lead is-together">{c.together}</p>
          <p className="invite-name is-second">{c.second}</p>
          <p className="invite-caps is-second-note">{c.secondNote}</p>
        </div>
        <Ornament />
        <p className="invite-text">{wedding.invitation}</p>
        <p className="invite-sub"><span>{c.subtitle}</span><span>{c.anniversary}</span></p>
      </div>
    </section>
  );
}
