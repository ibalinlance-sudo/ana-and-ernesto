"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { slugify } from "@/lib/wedding";
import {
  CHAIR_R, ITEM_KINDS, guestColor, seatMap, ROOM, chairSpots, initials, shortName, clampSeats, freeSpot, newId, nextTableName, tableSize,
  type FloorPlanData, type ItemKind, type PlanItem, type PlanTable, type TableShape,
} from "@/lib/floorPlan";
import { Icon } from "./icons";
import FloorPlanPanel, { type Guest } from "./FloorPlanPanel";
import FloorPlanAdd, { Glyph, TABLE_PRESETS } from "./FloorPlanAdd";
import { usePanZoom } from "./usePanZoom";

type Sel = { type: "table" | "item"; id: string } | null;
type Drag = { type: "table" | "item"; id: string; ox: number; oy: number; x: number; y: number; sx: number; sy: number; moved: boolean };
type Snapshot = { plan: FloorPlanData; tables: Record<string, string> };
const MOVE_PX = 6; // a press only becomes a drag after the finger / mouse moves this far

const norm = (s: string) => s.trim().toLowerCase();
const snap = (v: number) => Math.round(v / 10) * 10;
const clamp = (v: number, max: number) => Math.min(max - 20, Math.max(20, v));

const HOLD_MS = 450;
type Spot = { x: number; y: number };

/**
 * Drag-and-drop reception plan: tables with chairs, other elements (dance floor, buffet…), and who sits where.
 * Seating a guest here writes the same `tables` value as the RSVP "Table" column, so both stay in step.
 */
export default function FloorPlan({ rows, tables, onSetTable, plan, onPlan }: {
  rows: { name: string; attending: string; guests: number }[];
  tables: Record<string, string>; onSetTable: (key: string, table: string) => void;
  plan: FloorPlanData; onPlan: (p: FloorPlanData) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState<Sel>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const pz = usePanZoom(svg);
  const [showNames, setShowNames] = useState(false);
  // the Add menu, and where its choice goes (a long press / double-click on the floor), or a free spot
  const [addAt, setAddAt] = useState<{ spot?: Spot } | null>(null);
  const [past, setPast] = useState<Snapshot[]>([]);
  const hold = useRef<{ timer: number; sx: number; sy: number; spot: Spot; fired: boolean } | null>(null);

  // attending guests, one per name (first = newest reply), with the chairs their party takes
  const guests = useMemo<Guest[]>(() => {
    const seen = new Set<string>(), out: Guest[] = [];
    for (const r of rows) {
      const key = slugify(r.name);
      if (!key || seen.has(key) || r.attending !== "yes") continue;
      seen.add(key);
      out.push({ key, name: r.name.trim(), guests: Math.max(1, r.guests || 1), table: (tables[key] ?? "").trim() });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }, [rows, tables]);

  const at = (name: string) => guests.filter((g) => g.table && norm(g.table) === norm(name));
  /** Who is in each chair, in order: the guest, then their companions (+1, +2…). */
  const chairsOf = (t: PlanTable) => {
    const here = at(t.name);
    return seatMap(t, here).map((p) => (p ? { ...p, color: guestColor(here.indexOf(p.g)) } : null));
  };
  /** Each party's colour: its place among the guests at its table. */
  const colorOf = (key: string) => {
    const g = guests.find((x) => x.key === key);
    return guestColor(g?.table ? at(g.table).indexOf(g) : 0);
  };
  const used = (name: string) => at(name).reduce((n, g) => n + g.guests, 0);
  const unseated = guests.filter((g) => !g.table);
  const planNames = new Set(plan.tables.map((t) => norm(t.name)));
  const missing = [...new Set(guests.map((g) => g.table).filter((t) => t && !planNames.has(norm(t))))];
  const chairs = plan.tables.reduce((n, t) => n + t.seats, 0);
  const people = guests.reduce((n, g) => n + g.guests, 0);
  const seatedPeople = guests.filter((g) => g.table && planNames.has(norm(g.table))).reduce((n, g) => n + g.guests, 0);

  const selTable = sel?.type === "table" ? plan.tables.find((t) => t.id === sel.id) : undefined;
  const selItem = sel?.type === "item" ? plan.items.find((i) => i.id === sel.id) : undefined;

  // ── changes (each one can be undone: the plan and who sits where) ──
  const remember = () => setPast((h) => [...h.slice(-29), { plan, tables }]);
  const change = (p: FloorPlanData) => { remember(); onPlan(p); };
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    for (const k of new Set([...Object.keys(tables), ...Object.keys(last.tables)])) if ((tables[k] ?? "") !== (last.tables[k] ?? "")) onSetTable(k, last.tables[k] ?? "");
    onPlan(last.plan);
    setPast((h) => h.slice(0, -1));
    setSel((cur) => (cur && [...last.plan.tables, ...last.plan.items].some((o) => o.id === cur.id) ? cur : null));
  };
  const setTable = (id: string, patch: Partial<PlanTable>) => change({ ...plan, tables: plan.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const setItem = (id: string, patch: Partial<PlanItem>) => change({ ...plan, items: plan.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const addTable = (shape: TableShape, seats: number, name?: string, list = plan.tables, spot?: Spot) => {
    const t: PlanTable = { id: newId(), name: name ?? nextTableName(list.map((x) => x.name)), shape, seats, ...(spot ?? freeSpot(list)) };
    return [...list, t];
  };
  const addPreset = (shape: TableShape, seats: number, spot?: Spot) => {
    const next = addTable(shape, seats, undefined, plan.tables, spot);
    change({ ...plan, tables: next });
    setSel({ type: "table", id: next[next.length - 1].id });
    setAddAt(null);
  };
  const placeMissing = () => {
    let list = plan.tables;
    for (const name of missing) list = addTable("round", clampSeats(Math.max(8, used(name))), name, list);
    change({ ...plan, tables: list });
  };
  const addItem = (kind: ItemKind, spot?: Spot) => {
    const it: PlanItem = { id: newId(), kind, ...(spot ?? { x: ROOM.w / 2, y: kind === "entrance" ? ROOM.h - 20 : ROOM.h / 2 }) };
    change({ ...plan, items: [...plan.items, it] });
    setSel({ type: "item", id: it.id });
    setAddAt(null);
  };
  const closeAdd = useCallback(() => setAddAt(null), []);

  /** Renames a table and moves its guests along (false when the name is empty or taken). */
  const rename = (t: PlanTable, to: string) => {
    const name = to.trim();
    if (!name || norm(name) === norm(t.name)) return norm(name) === norm(t.name);
    if (plan.tables.some((x) => x.id !== t.id && norm(x.name) === norm(name))) return false;
    for (const g of at(t.name)) onSetTable(g.key, name);
    setTable(t.id, { name });
    return true;
  };
  const removeTable = (t: PlanTable) => {
    const list = at(t.name);
    if (list.length && !window.confirm(`Remove ${t.name}? ${list.length} ${list.length === 1 ? "guest" : "guests"} will have no table.`)) return;
    for (const g of list) onSetTable(g.key, "");
    change({ ...plan, tables: plan.tables.filter((x) => x.id !== t.id) });
    setSel(null);
  };
  const removeItem = (i: PlanItem) => { change({ ...plan, items: plan.items.filter((x) => x.id !== i.id) }); setSel(null); };
  const seat = (g: Guest, table: string) => { remember(); onSetTable(g.key, table); };
  /** seat guests at a table, optionally in chosen chairs (one step to undo) */
  const seatMany = (list: Guest[], table: string, chairs?: string[]) => {
    if (!list.length) return;
    remember();
    if (chairs) onPlan({ ...plan, tables: plan.tables.map((x) => (x.name === table ? { ...x, chairs } : x)) });
    for (const g of list) onSetTable(g.key, table);
  };
  /** more chairs, then seat the chosen guests (one step to undo) */
  const growAndSeat = (t: PlanTable, seats: number, list: Guest[], chairs?: string[]) => {
    remember();
    onPlan({ ...plan, tables: plan.tables.map((x) => (x.id === t.id ? { ...x, seats: clampSeats(seats), ...(chairs ? { chairs } : {}) } : x)) });
    for (const g of list) onSetTable(g.key, t.name);
  };

  // ── dragging (mouse, pen and touch) ──
  const point = (e: { clientX: number; clientY: number }) => {
    const m = svg.current!.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const startDrag = (e: React.PointerEvent, type: "table" | "item", obj: { id: string; x: number; y: number }) => {
    e.stopPropagation();
    svg.current?.setPointerCapture(e.pointerId);
    cancelHold();
    const p = point(e);
    setDrag({ type, id: obj.id, ox: p.x - obj.x, oy: p.y - obj.y, x: obj.x, y: obj.y, sx: e.clientX, sy: e.clientY, moved: false });
  };
  // the empty floor: tap = deselect, press and hold (or double-click) = Add menu at that spot
  const cancelHold = () => { if (hold.current) window.clearTimeout(hold.current.timer); hold.current = null; };
  const floorDown = (e: React.PointerEvent) => {
    cancelHold();
    if (e.button > 0) return;
    svg.current?.setPointerCapture(e.pointerId);
    if (pz.down(e) === "pinch") return; // second finger: zoom, no long press
    const p = point(e), spot = { x: clamp(snap(p.x), ROOM.w), y: clamp(snap(p.y), ROOM.h) };
    const h = { sx: e.clientX, sy: e.clientY, spot, fired: false, timer: 0 };
    h.timer = window.setTimeout(() => { h.fired = true; navigator.vibrate?.(12); setSel(null); setAddAt({ spot }); }, HOLD_MS);
    hold.current = h;
  };
  const floorUp = () => {
    if (hold.current && !hold.current.fired) setSel(null);
    cancelHold();
  };
  const onMove = (e: React.PointerEvent) => {
    if (pz.move(e)) { cancelHold(); return; } // panning / pinching the floor
    if (hold.current && Math.hypot(e.clientX - hold.current.sx, e.clientY - hold.current.sy) > 8) cancelHold();
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < MOVE_PX) return;
    const p = point(e);
    const x = clamp(snap(p.x - drag.ox), ROOM.w), y = clamp(snap(p.y - drag.oy), ROOM.h);
    if (!drag.moved) navigator.vibrate?.(8);
    if (!drag.moved || x !== drag.x || y !== drag.y) setDrag({ ...drag, x, y, moved: true });
  };
  const endDrag = (e: React.PointerEvent) => {
    if (pz.up(e)) cancelHold(); else floorUp(); // a pan is not a tap
    if (drag?.moved) (drag.type === "table" ? setTable : setItem)(drag.id, { x: drag.x, y: drag.y });
    else if (drag) setSel({ type: drag.type, id: drag.id }); // a tap (no drag) opens its settings
    setDrag(null);
  };
  const pos = (type: "table" | "item", o: { id: string; x: number; y: number }) => (drag && drag.type === type && drag.id === o.id ? drag : o);

  return (
    <div className="db-card fp">
      <div className="fp-head">
        <h3 className="db-seat-head">Floor plan</h3>
        <div className="fp-stats">
          <span><b>{plan.tables.length}</b> tables</span>
          <span><b>{chairs}</b> chairs</span>
          <span className={people && seatedPeople >= people ? "is-ok" : ""}><b>{seatedPeople}/{people}</b> seated</span>
        </div>
      </div>
      <p className="db-hint fp-intro">Add tables, drag them into place and tap one to name it, set its chairs and seat guests. Scroll to zoom and drag the empty floor to move around. Press and hold (or double-click) an empty spot to add something there. Press <b>Save</b> to keep it.</p>

      {/* one compact toolbar above the plan (icons only on phones) */}
      <div className="fp-bar">
        <div className="fp-bar-group">
          <button type="button" className="fp-ib fp-ib-primary" onClick={() => setAddAt({})} title="Add a table or element" aria-label="Add a table or element">
            <Icon name="plus" size={18} /><span className="fp-lbl">Add</span>
          </button>
          <span className="fp-quick">
            {TABLE_PRESETS.map((p) => (
              <button key={p.label} type="button" className="fp-ib" onClick={() => addPreset(p.shape, p.seats)} title={`Add a ${p.label.toLowerCase()}`}><Glyph shape={p.shape} /><span className="fp-lbl">{p.label}</span></button>
            ))}
          </span>
          <i className="fp-sep" aria-hidden />
          <button type="button" className={`fp-ib ${showNames ? "is-on" : ""}`} onClick={() => setShowNames((v) => !v)} aria-pressed={showNames}
            title={showNames ? "Hide guest names" : "Show guest names"} aria-label={showNames ? "Hide guest names" : "Show guest names"}>
            <Icon name="tag" size={17} /><span className="fp-lbl">Names</span>
          </button>
          <button type="button" className="fp-ib" onClick={undo} disabled={!past.length} title="Undo the last change" aria-label="Undo the last change">
            <Icon name="undo" size={17} /><span className="fp-lbl">Undo</span>
          </button>
        </div>
        <div className="fp-bar-group">
          {pz.canOut && (
            <span className="fp-seg fp-pan" role="group" aria-label="Move around the room">
              <button type="button" onClick={() => pz.panBy(-0.25, 0)} aria-label="Move left" title="Move left"><Icon name="left" size={15} /></button>
              <button type="button" onClick={() => pz.panBy(0, -0.25)} aria-label="Move up" title="Move up"><Icon name="up" size={15} /></button>
              <button type="button" onClick={() => pz.panBy(0, 0.25)} aria-label="Move down" title="Move down"><Icon name="down" size={15} /></button>
              <button type="button" onClick={() => pz.panBy(0.25, 0)} aria-label="Move right" title="Move right"><Icon name="right" size={15} /></button>
            </span>
          )}
          <span className="fp-seg" role="group" aria-label="Zoom">
            <button type="button" onClick={() => pz.zoomBy(1 / 1.4)} disabled={!pz.canOut} aria-label="Zoom out" title="Zoom out"><Icon name="minus" size={15} /></button>
            <button type="button" className="fp-pct" onClick={pz.fit} disabled={!pz.canOut} title="Show the whole room" aria-label={`Zoom ${pz.pct}%, show the whole room`}>{pz.canOut ? <Icon name="fit" size={14} /> : null}{pz.pct}%</button>
            <button type="button" onClick={() => pz.zoomBy(1.4)} disabled={!pz.canIn} aria-label="Zoom in" title="Zoom in"><Icon name="plus" size={15} /></button>
          </span>
        </div>
      </div>
      {!!missing.length && (
        <div className="fp-missing">
          <span>{missing.length} {missing.length === 1 ? "table is" : "tables are"} used in the RSVP list but not on the plan: <b>{missing.join(", ")}</b></span>
          <button type="button" className="db-btn" onClick={placeMissing}><Icon name="plus" size={15} />Place on plan</button>
        </div>
      )}

      <div className="fp-body">
        <div className="fp-canvas">
        <p className="fp-mhint">Tap a table to name it and seat guests · pinch to zoom</p>
        <div className="fp-scroll">
          <svg ref={svg} className={`fp-room ${drag?.moved ? "is-dragging" : ""}`} viewBox={pz.viewBox} tabIndex={0}
            onKeyDown={(e) => {
              const k: Record<string, [number, number]> = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] };
              if (k[e.key]) { e.preventDefault(); pz.panBy(...k[e.key]); }
              else if (e.key === "+" || e.key === "=") pz.zoomBy(1.3); else if (e.key === "-") pz.zoomBy(1 / 1.3); else if (e.key === "0") pz.fit();
            }}
            onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={(e) => { cancelHold(); endDrag(e); }} onPointerDown={floorDown}
            onDoubleClick={(e) => { if ((e.target as Element).closest(".fp-table, .fp-item")) return; cancelHold(); const p = point(e); setSel(null); setAddAt({ spot: { x: clamp(snap(p.x), ROOM.w), y: clamp(snap(p.y), ROOM.h) } }); }}
            onContextMenu={(e) => e.preventDefault()}
            role="application" aria-label="Reception floor plan">
            <defs>
              <pattern id="fp-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#e9dfcf" strokeWidth="1" /></pattern>
            </defs>
            <rect className="fp-floor" x="0" y="0" width={ROOM.w} height={ROOM.h} />
            <rect x="0" y="0" width={ROOM.w} height={ROOM.h} fill="url(#fp-grid)" />

            {plan.items.map((it) => {
              const k = ITEM_KINDS[it.kind], p = pos("item", it), on = (sel?.type === "item" && sel.id === it.id) || drag?.id === it.id;
              const [w, h] = it.rot ? [k.h, k.w] : [k.w, k.h];
              return (
                <g key={it.id} className={`fp-item fp-item-${it.kind} ${on ? "is-on" : ""}`} transform={`translate(${p.x} ${p.y})`}
                  onPointerDown={(e) => startDrag(e, "item", it)} aria-label={it.label || k.label}>
                  {it.kind === "plant" ? <circle className="fp-hit" r={w / 2 + 18} /> : <rect className="fp-hit" x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} />}
                  {it.kind === "plant" ? <circle r={w / 2} /> : <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={it.kind === "dance" ? 4 : 8} />}
                  {it.kind !== "plant" && <text y="5">{it.label || k.label}</text>}
                </g>
              );
            })}

            {plan.tables.map((t) => {
              const p = pos("table", t), s = tableSize(t), n = used(t.name), on = (sel?.type === "table" && sel.id === t.id) || drag?.id === t.id;
              const who = chairsOf(t);
              return (
                <g key={t.id} className={`fp-table ${on ? "is-on" : ""} ${n > t.seats ? "is-over" : ""}`} transform={`translate(${p.x} ${p.y})`}
                  onPointerDown={(e) => startDrag(e, "table", t)} aria-label={`${t.name}, ${n} of ${t.seats} seats`}>
                  <g transform={t.rot ? "rotate(90)" : undefined}>
                    {t.shape === "round" ? <circle className="fp-hit" r={s.r + 40} /> : <rect className="fp-hit" x={-s.w / 2 - 30} y={-s.h / 2 - 40} width={s.w + 60} height={s.h + 80} />}
                    {t.shape === "round" ? <circle className="fp-top" r={s.r} /> : <rect className="fp-top" x={-s.w / 2} y={-s.h / 2} width={s.w} height={s.h} rx="6" />}
                  </g>
                  {chairSpots(t).map((c, i) => {
                    const w = who[i];
                    return (
                      <g key={i} className={`fp-chair ${w ? "is-taken" : ""} ${w?.extra ? "is-extra" : ""}`} transform={`translate(${c.x} ${c.y})`}
                        style={w ? ({ "--c": w.color } as React.CSSProperties) : undefined}>
                        <circle r={CHAIR_R} />
                        {w && <text y="3.5">{w.extra ? `+${w.extra}` : initials(w.g.name)}</text>}
                      </g>
                    );
                  })}
                  <text className="fp-name" y="-2">{t.name.length > 14 ? `${t.name.slice(0, 13)}…` : t.name}</text>
                  <text className="fp-count" y="16">{n}/{t.seats}</text>
                </g>
              );
            })}

            {/* full names beside the chairs: the selected table, or every table with "Names" on */}
            {plan.tables.filter((t) => showNames || (sel?.type === "table" && sel.id === t.id) || drag?.id === t.id).map((t) => {
              const p = pos("table", t), who = chairsOf(t), spots = chairSpots(t);
              return (
                <g key={`n-${t.id}`} className="fp-labels" transform={`translate(${p.x} ${p.y})`} aria-hidden>
                  {who.map((w, i) => {
                    const c = spots[i];
                    if (!c || !w || w.extra) return null;
                    const label = `${shortName(w.g.name)}${w.g.guests > 1 ? ` +${w.g.guests - 1}` : ""}`, fill = { fill: w.color };
                    const d = CHAIR_R + 5, x = c.x + c.ux * d, y = c.y + c.uy * d;
                    // beside the chair when it faces sideways, slanted above / below on the long sides
                    if (Math.abs(c.ux) > 0.4) return <text key={i} style={fill} x={x} y={y + 4} textAnchor={c.ux > 0 ? "start" : "end"}>{label}</text>;
                    if (t.shape === "round") return <text key={i} style={fill} x={x} y={c.uy > 0 ? y + 11 : y - 3} textAnchor="middle">{label}</text>;
                    return <text key={i} style={fill} transform={`translate(${x} ${y}) rotate(${c.uy > 0 ? 40 : -40})`} x="2" y="4" textAnchor="start">{label}</text>;
                  })}
                </g>
              );
            })}
            {!plan.tables.length && !plan.items.length && <text className="fp-empty" x={ROOM.w / 2} y={ROOM.h / 2}>Add a table to start your floor plan</text>}
          </svg>
        </div>
        </div>

        <FloorPlanPanel table={selTable} item={selItem} guests={guests} seatedHere={selTable ? at(selTable.name) : []}
          onSeatMany={seatMany} onGrowAndSeat={growAndSeat} colorOf={colorOf}
          onRename={rename} onTable={setTable} onItem={setItem} onRemoveTable={removeTable} onRemoveItem={removeItem}
          onSeat={seat} onClose={() => setSel(null)} />
      </div>

      {!!guests.length && (
        <div className="fp-unseated">
          <b>Not seated yet ({unseated.length})</b>
          {unseated.length
            ? <span className="db-hint">Tap a table on the plan to seat them.</span>
            : <span className="db-hint">Everyone attending has a table.</span>}
          <div className="fp-chips">
            {unseated.map((g) => (
              <span key={g.key} className="fp-chip">{g.name}{g.guests > 1 && <small>+{g.guests - 1}</small>}</span>
            ))}
          </div>
        </div>
      )}
      {addAt && <FloorPlanAdd here={!!addAt.spot} onClose={closeAdd}
        onTable={(shape, seats) => addPreset(shape, seats, addAt.spot)} onItem={(k) => addItem(k, addAt.spot)} />}
    </div>
  );
}
