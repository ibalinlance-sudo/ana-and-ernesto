"use client";
import { useState } from "react";
import type { Wedding } from "@/lib/wedding";
import SectionFrame from "./SectionFrame";
import { Icon } from "./icons";

/** closed · open: flap up, showing the inside pattern · card: the card and photos drawn out */
export type PreviewView = "closed" | "open" | "card";
const VIEWS: [PreviewView, string][] = [["closed", "Closed"], ["open", "Open"], ["card", "Card"]];

/** The real opening screen on a drawn phone or computer (unsaved changes included). */
export default function EnvelopePreview({ c, view, onView }: { c: Wedding; view: PreviewView; onView: (v: PreviewView) => void }) {
  const [wide, setWide] = useState(false);
  return (
    <aside className="op-side bg-side" aria-label="Preview">
      <SectionFrame c={c} section="opening" view={view} label="Opening" wide={wide} />
      <div className="bg-side-text">
        <div className="op-seg" role="group" aria-label="Preview size">
          <button type="button" className={wide ? "" : "on"} aria-pressed={!wide} onClick={() => setWide(false)}>Phone</button>
          <button type="button" className={wide ? "on" : ""} aria-pressed={wide} onClick={() => setWide(true)}>Computer</button>
        </div>
        <div className="op-seg" role="group" aria-label="Preview">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" className={view === id ? "on" : ""} aria-pressed={view === id} onClick={() => onView(id)}>{label}</button>
          ))}
        </div>
        <a className="db-btn db-btn-ghost bg-saved" href="/" target="_blank" rel="noopener noreferrer" title="Shows the last saved version"><Icon name="external" size={15} />Saved site</a>
      </div>
    </aside>
  );
}
