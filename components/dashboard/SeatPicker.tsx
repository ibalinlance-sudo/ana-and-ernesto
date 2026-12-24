"use client";
import { useEffect, useState } from "react";
import { MAX_SEATS, seatMap, shortName, sitterId, type PlanTable } from "@/lib/floorPlan";
import { Icon } from "./icons";
import type { Guest } from "./FloorPlanPanel";

const pax = (g: Guest) => (g.guests > 1 ? ` +${g.guests - 1}` : "");


/**
 * Seat guests at one table: tick names on the left (“Choose guests”), press Add, and they move to the right
 * (“At this table”, each in its own colour). A table never takes more people than it has chairs.
 */
export default function SeatPicker({ table, guests, seatedHere, colorOf, target, onClearTarget, onSeat, onUnseat, onGrowAndSeat, onChairs, onHover }: {
  table: PlanTable; guests: Guest[]; seatedHere: Guest[]; colorOf: (key: string) => string;
  target: number | null; onClearTarget: () => void;
  onSeat: (list: Guest[]) => void; onUnseat: (g: Guest) => void; onGrowAndSeat: (seats: number, list: Guest[]) => void;
  onChairs: (chairs: string[]) => void; onHover: (key: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());
  // phones show one column at a time
  const [tab, setTab] = useState<"choose" | "seated">("choose");
  useEffect(() => { setPicked(new Set()); setQ(""); setTab("choose"); }, [table.id]);
  useEffect(() => { if (!justAdded.size) return; const t = setTimeout(() => setJustAdded(new Set()), 1600); return () => clearTimeout(t); }, [justAdded]);

  const used = seatedHere.reduce((n, g) => n + g.guests, 0);
  const free = Math.max(0, table.seats - used);
  const here = new Set(seatedHere.map((g) => g.key));
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // not seated first, then those at another table (they move here)
  const options = guests
    .filter((g) => !here.has(g.key) && words.every((w) => g.name.toLowerCase().includes(w)))
    .sort((a, b) => Number(!!a.table) - Number(!!b.table) || a.name.localeCompare(b.name));
  const chosen = guests.filter((g) => picked.has(g.key) && !here.has(g.key));
  const need = chosen.reduce((n, g) => n + g.guests, 0);
  const short = need - free;
  const left = Math.max(0, free - need); // chairs still open after the names already ticked
  const canGrow = short > 0 && table.seats + short <= MAX_SEATS;
  // who is in which chair, and a chair change for one person (swaps with whoever sat there)
  const map = seatMap(table, seatedHere);
  const chairOf = new Map(map.map((p, i) => [p?.id ?? `_${i}`, i]));
  const moveTo = (id: string, to: number) => {
    const ids = map.map((p) => p?.id ?? "");
    const from = ids.indexOf(id);
    if (from < 0 || from === to) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    onChairs(ids);
  };
  /** the chair number of one person, in a circle; tapping it opens a plain chair list (a native select) */
  const chairBtn = (g: Guest, x: number) => {
    const id = sitterId(g.key, x), at = chairOf.get(id);
    const who = x ? `${g.name}’s guest ${x}` : g.name;
    const cls = `sp-chair ${x ? "is-extra" : "is-main"}`;
    if (at === undefined) return <em key={id} className={`${cls} is-none`} title={`${who} has no chair — add chairs`}>!</em>;
    return (
      <label key={id} className={cls} title={`${who} sits in chair ${at + 1} — tap to change`}>
        {x ? <small>+{x}</small> : null}{at + 1}
        <select value={at} onChange={(e) => moveTo(id, Number(e.target.value))} aria-label={`Chair for ${who}`}
          onFocus={() => onHover(g.key)} onBlur={() => onHover(null)}>
          {map.map((p, i) => (
            <option key={i} value={i}>
              Chair {i + 1}{p?.id === id ? " · here" : p ? ` · swap with ${p.extra ? `${shortName(p.g.name)} +${p.extra}` : shortName(p.g.name)}` : " · empty"}
            </option>
          ))}
        </select>
      </label>
    );
  };
  // when a chair is chosen in the drawing, a tap on a name seats that guest straight away
  useEffect(() => { if (target !== null) { setPicked(new Set()); setTab("choose"); } }, [target]);

  // a name can only be ticked if its whole party fits in the chairs still open
  const toggle = (g: Guest) => {
    if (target !== null) { if (g.guests <= free) { onSeat([g]); done([g]); } return; }
    togglePick(g);
  };
  const togglePick = (g: Guest) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(g.key)) n.delete(g.key); else if (g.guests <= left) n.add(g.key);
    return n;
  });
  const done = (list: Guest[]) => { setJustAdded(new Set(list.map((g) => g.key))); setPicked(new Set()); setQ(""); };
  const add = () => { if (!chosen.length || short > 0) return; onSeat(chosen); done(chosen); };
  const grow = () => { if (!canGrow) return; onGrowAndSeat(table.seats + short, chosen); done(chosen); };

  return (
    <div className="sp">
      <div className="sp-cap">
        <span className="db-label">Seats</span>
        <div className={`sp-bar ${used > table.seats ? "is-over" : ""}`} aria-hidden>
          <i style={{ width: `${Math.min(100, (used / table.seats) * 100)}%` }} />
          {need > 0 && <b style={{ left: `${Math.min(100, (used / table.seats) * 100)}%`, width: `${Math.min(100 - (used / table.seats) * 100, (need / table.seats) * 100)}%` }} />}
        </div>
        <span className="sp-cap-txt">{used}/{table.seats} taken · <b>{free} free</b></span>
      </div>

      <div className="sp-tabs" role="tablist" aria-label="Guests">
        <button type="button" role="tab" aria-selected={tab === "choose"} className={tab === "choose" ? "on" : ""} onClick={() => setTab("choose")}>
          Choose<small>{options.length}</small>
        </button>
        <button type="button" role="tab" aria-selected={tab === "seated"} className={`${tab === "seated" ? "on" : ""} ${justAdded.size ? "is-pop" : ""}`} onClick={() => setTab("seated")}>
          At this table<small>{seatedHere.length}</small>
        </button>
      </div>
      <div className="sp-cols" data-tab={tab}>
        {/* left: choose */}
        <section className="sp-col sp-left">
          <header><strong>Choose guests</strong><small>{options.length}</small></header>
          {target !== null && <p className="sp-target">Tap a name to seat them in <b>chair {target + 1}</b> <button type="button" onClick={onClearTarget}>Cancel</button></p>}
          <input type="search" className="sp-search" value={q} placeholder="Search name" onChange={(e) => setQ(e.target.value)} aria-label="Search attending guests" />
          {free > 0 && left === 0 && <p className="sp-limit">All {free} free {free === 1 ? "chair is" : "chairs are"} chosen. Add chairs above to seat more.</p>}
          {free === 0 && <p className="sp-limit">This table is full. Add chairs above, or remove someone, to seat more.</p>}
          <ul className="sp-list" role="listbox" aria-multiselectable="true" aria-label="Guests to seat">
            {options.map((g) => {
              const on = picked.has(g.key), blocked = !on && g.guests > (target !== null ? free : left);
              return (
                <li key={g.key}>
                  <button type="button" role="option" aria-selected={on} aria-disabled={blocked} disabled={blocked} className={`sp-opt ${on ? "is-on" : ""}`} onClick={() => toggle(g)}
                    title={blocked ? `Needs ${g.guests} ${g.guests === 1 ? "chair" : "chairs"} — ${left} open` : undefined}>
                    <span className="sp-tick" aria-hidden>{on && <Icon name="check" size={12} />}</span>
                    <span className="sp-nm">{g.name}<small>{pax(g)}</small>{g.table && <em>at {g.table}</em>}
                      {blocked && left > 0 && <em className="sp-need">needs {g.guests} chairs · {left} open</em>}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!guests.length && <p className="db-hint">Guests appear once they RSVP “yes”.</p>}
          {!!guests.length && !options.length && <p className="db-hint">{words.length ? "No match." : "No one left to add."}</p>}
        </section>

        {/* right: seated */}
        <section className="sp-col sp-right">
          <header><strong>At this table</strong><small>{seatedHere.length}</small></header>
          <ul className="sp-list">
            {seatedHere.map((g) => (
              <li key={g.key} className={`sp-seat ${justAdded.has(g.key) ? "is-new" : ""}`} style={{ "--c": colorOf(g.key) } as React.CSSProperties}
                onMouseEnter={() => onHover(g.key)} onMouseLeave={() => onHover(null)}>
                {chairBtn(g, 0)}
                <span className="sp-nm" title={g.name}>{g.name}<small>{pax(g)}</small></span>
                {g.guests > 1 && <span className="sp-chairs">{Array.from({ length: g.guests - 1 }, (_, x) => chairBtn(g, x + 1))}</span>}
                <button type="button" onClick={() => onUnseat(g)} aria-label={`Remove ${g.name} from ${table.name}`} title="Remove from table"><Icon name="close" size={13} /></button>
              </li>
            ))}
          </ul>
          {!seatedHere.length && <p className="db-hint sp-empty">Choose names on the left, then press <b>Add</b>.</p>}
        </section>
      </div>

      <div className={`sp-go ${chosen.length ? "is-ready" : ""}`}>
        {!chosen.length && (
          <button type="button" className="db-btn db-btn-primary" disabled>
            {target !== null ? `Tap a name to seat in chair ${target + 1}` : free ? "Tick names, then add them" : "Table is full"}
          </button>
        )}
        {!!chosen.length && short <= 0 && (
          <button type="button" className="db-btn db-btn-primary" onClick={add}>
            Add {chosen.length} {chosen.length === 1 ? "guest" : "guests"} ({need} {need === 1 ? "seat" : "seats"})<Icon name="right" size={16} />
          </button>
        )}
        {!!chosen.length && short > 0 && (
          <div className="sp-full">
            <span><Icon name="alert" size={15} /> {need} seats needed, only {free} free.</span>
            {canGrow
              ? <button type="button" className="db-btn db-btn-primary" onClick={grow}>Add {short} {short === 1 ? "chair" : "chairs"} &amp; seat them</button>
              : <span className="db-hint">This table can’t hold more than {MAX_SEATS}. Choose fewer names or use another table.</span>}
          </div>
        )}
        {!!chosen.length && <button type="button" className="db-btn db-btn-ghost" onClick={() => setPicked(new Set())}>Clear</button>}
      </div>
    </div>
  );
}
