"use client";
import { useMemo } from "react";
import type { Wedding } from "@/lib/wedding";
import { BOUQUETS, floraOf, floraScale, openingPalette } from "@/lib/opening";
import { EnvelopeFront, EnvelopeLiner, FlapInner, FlapOuter, SealBody } from "../EnvelopeArt";
import CoupleName from "../CoupleName";
import { WeddingProvider } from "../WeddingProvider";
import { Icon } from "./icons";

/** closed · open: flap up, showing the inside pattern · card: the card and photos drawn out */
export type PreviewView = "closed" | "open" | "card";
const VIEWS: [PreviewView, string][] = [["closed", "Closed"], ["open", "Open"], ["card", "Card"]];

/** A small live copy of the opening screen, drawn with the same envelope artwork as the site (unsaved changes included). */
export default function EnvelopePreview({ c, o, view, onView }: { c: Wedding; o: Wedding["opening"]; view: PreviewView; onView: (v: PreviewView) => void }) {
  const pal = useMemo(() => openingPalette(o.colors), [o.colors]);
  const slots = c.photos.slots;
  const card = slots.card.d ?? slots.card.m;
  const pics = ([["l", slots.envLeft], ["r", slots.envRight], ["c", slots.envCenter]] as const)
    .map(([side, s]) => [side, s?.m ?? s?.d] as const).filter(([, src]) => !!src);
  const tall = BOUQUETS.find(([src]) => src === o.bouquet)?.[2];

  return (
    <WeddingProvider value={c}>
      <aside className="op-side" aria-label="Preview">
        <div className={`op-stage ${view !== "closed" ? "is-open" : ""} ${view === "card" ? "is-card" : ""}`}>
          <div className="op-collage" aria-hidden>{c.photos.collage.slice(0, 12).map((src, i) => <img key={i} src={src} alt="" loading="lazy" />)}</div>
          <div className="op-floras" aria-hidden style={{ ["--fk" as string]: floraScale(o.cornerSize) }}>
            {floraOf(o.corners, o.sides !== false).map((f) => <span key={f.spot} className={`op-flora op-${f.spot}`}><img src={f.src} alt="" style={{ transform: f.turn }} /></span>)}
          </div>
          <div className="op-words op-head">
            {o.eyebrow && <span className="op-eyebrow">{o.eyebrow}</span>}
            <span className="op-names"><CoupleName /></span>
            <span className="op-date">{c.dateLabel}</span>
          </div>

          <button type="button" className="op-env" onClick={() => onView(view === "closed" ? "open" : view === "open" ? "card" : "closed")} aria-label="Show the next step of the opening">
            <span className="op-back"><EnvelopeLiner p={pal} fill={o.liner} /></span>
            <span className="op-pull">
              <span className="op-card">
                {card && <img src={card} alt="" />}
                <span className="op-card-text">
                  <small>{o.invited}</small><small>{o.to}</small><b>{c.groom} &amp; {c.bride}</b><small>{c.dateLabel}</small>
                </span>
              </span>
            </span>
            <span className="op-pics">{pics.map(([side, src]) => <img key={side} className={`op-pic-${side}`} src={src} alt="" />)}</span>
            <span className="op-pocket"><EnvelopeFront p={pal} fill={o.paper} /></span>
            <span className="op-flap">
              <span className="flap-out"><FlapOuter p={pal} fill={o.paper} /></span>
              <span className="flap-in"><FlapInner p={pal} fill={o.liner} /></span>
            </span>
            {o.bouquet && <span className={`op-deco ${o.bouquetSide === "right" ? "is-right" : ""} ${tall ? "is-tall" : ""}`}><img src={o.bouquet} alt="" /></span>}
            <span className="op-seal"><SealBody id="preview" p={pal} src={o.seal} /></span>
          </button>

          <div className="op-words op-foot">
            {view === "card" ? (
              <>
                {o.countdown !== false && <span className="op-date">48 days {o.countText}</span>}
                <span className="op-cta">{o.button || "View Invitation"}</span>
              </>
            ) : view === "closed" && o.hint && <span className="op-date">{o.hint}</span>}
          </div>
        </div>
        <div className="op-side-bar">
          <div className="op-seg" role="group" aria-label="Preview">
            {VIEWS.map(([id, label]) => (
              <button key={id} type="button" className={view === id ? "on" : ""} aria-pressed={view === id} onClick={() => onView(id)}>{label}</button>
            ))}
          </div>
          <a className="db-btn db-btn-ghost" href="/" target="_blank" rel="noopener noreferrer" title="Shows the last saved version"><Icon name="external" size={15} />Saved site</a>
        </div>
      </aside>
    </WeddingProvider>
  );
}
