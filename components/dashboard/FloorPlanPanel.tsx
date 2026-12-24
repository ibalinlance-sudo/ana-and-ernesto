"use client";
import { useEffect, useRef, useState } from "react";
import { ITEM_KINDS, MAX_SEATS, MIN_SEATS, clampSeats, seatMap, sitterId, type PlanItem, type PlanTable } from "@/lib/floorPlan";
import { Icon } from "./icons";
import SeatPicker from "./SeatPicker";
import TablePreview from "./TablePreview";

export type Guest = { key: string; name: string; guests: number; table: string };

/** Pop-up frame: centred dialog on computers, sheet from the bottom on phones. Esc or the backdrop closes it. */
function Modal({ label, wide, onClose, children }: { label: string; wide?: boolean; onClose: () => void; children: React.ReactNode }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="fp-modal-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) close.current(); }}>
      <div className={`fp-modal ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}

/** Settings of the tapped table (name, shape, chairs, guests) or element (label), in a modal. */
export default function FloorPlanPanel({ table, item, guests, seatedHere, onRename, onTable, onItem, onRemoveTable, onRemoveItem, onSeat, onSeatMany, onGrowAndSeat, colorOf, onClose }: {
  table?: PlanTable; item?: PlanItem; guests: Guest[]; seatedHere: Guest[];
  onRename: (t: PlanTable, to: string) => boolean; onTable: (id: string, p: Partial<PlanTable>) => void; onItem: (id: string, p: Partial<PlanItem>) => void;
  onRemoveTable: (t: PlanTable) => void; onRemoveItem: (i: PlanItem) => void; onSeat: (g: Guest, table: string) => void; onSeatMany: (list: Guest[], table: string, chairs?: string[]) => void;
  onGrowAndSeat: (t: PlanTable, seats: number, list: Guest[], chairs?: string[]) => void; colorOf: (key: string) => string; onClose: () => void;
}) {
  const [name, setName] = useState(table?.name ?? "");
  const [err, setErr] = useState("");
  const [seats, setSeats] = useState(String(table?.seats ?? ""));
  useEffect(() => { setName(table?.name ?? ""); setErr(""); }, [table?.id, table?.name]);
  useEffect(() => { setSeats(String(table?.seats ?? "")); }, [table?.id, table?.seats]);
  // the empty chair chosen in the drawing: the next guests added sit there; a hovered guest lights up their chairs
  const [target, setTarget] = useState<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => { setTarget(null); }, [table?.id, table?.seats, table?.shape]);
  // "Done" shows only once something in this window changed (compared with how it was when it opened)
  const sig = table ? JSON.stringify([table.name, table.shape, table.seats, table.rot ?? 0, seatedHere.map((g) => g.key).sort(), table.chairs ?? []])
    : item ? JSON.stringify([item.label ?? "", item.rot ?? 0]) : "";
  const openId = table?.id ?? item?.id ?? "";
  const [start, setStart] = useState({ id: openId, sig });
  if (start.id !== openId) setStart({ id: openId, sig });
  const changed = start.id === openId && (sig !== start.sig || (!!table && (name.trim() !== table.name || seats !== String(table.seats))));

  if (item) {
    const k = ITEM_KINDS[item.kind];
    return (
      <Modal label={item.label || k.label} onClose={onClose}>
        <header className="fp-m-head">
          <div><small>Element</small><strong>{item.label || k.label}</strong></div>
          <span className="fp-m-actions">
            <button type="button" className="fp-m-x fp-m-trash" onClick={() => onRemoveItem(item)} aria-label="Remove" title="Remove"><Icon name="trash" size={17} /></button>
            <button type="button" className="fp-m-x" onClick={onClose} aria-label="Close" title="Close"><Icon name="close" size={18} /></button>
          </span>
        </header>
        <div className="fp-m-body">
          <label className="db-field"><span className="db-label">Label</span>
            <input value={item.label ?? ""} placeholder={k.label} maxLength={30} onChange={(e) => onItem(item.id, { label: e.target.value || undefined })} /></label>
          {item.kind !== "plant" && <button type="button" className="db-btn fp-rot" onClick={() => onItem(item.id, { rot: item.rot ? 0 : 90 })}>↻ Rotate</button>}
        </div>
        {changed && (
          <footer className="fp-m-foot">
            <button type="button" className="db-btn db-btn-primary" onClick={onClose}><Icon name="check" size={16} />Done</button>
          </footer>
        )}
      </Modal>
    );
  }
  if (!table) return null;

  const commit = () => {
    if (onRename(table, name)) { setErr(""); setName(name.trim() || table.name); return true; }
    setErr(name.trim() ? "Another table already has this name." : "Give the table a name.");
    return false;
  };
  // the name is saved when leaving the field; Done makes sure of it and stays open if it can't be used
  const done = () => { if (name.trim() === table.name || commit()) onClose(); };

  /** chairs with `list` placed from the chosen chair onward (into empty chairs), or undefined when none is chosen */
  const placeAt = (list: Guest[], seatsNow = table.seats) => {
    if (target === null) return undefined;
    const ids = seatMap(table, seatedHere).map((p) => p?.id ?? "");
    while (ids.length < seatsNow) ids.push("");
    let i = target;
    for (const id of list.flatMap((g) => Array.from({ length: Math.max(1, g.guests) }, (_, x) => sitterId(g.key, x)))) {
      let n = 0;
      while (ids[i] && n < ids.length) { i = (i + 1) % ids.length; n++; }
      if (ids[i]) break;
      ids[i] = id;
    }
    setTarget(null);
    return ids;
  };

  return (
    <Modal label={`${table.name} settings`} wide onClose={done}>
      <header className="fp-m-head">
        <div className="fp-m-title">
          <small>{table.shape === "round" ? "Round table" : "Long table"} · {table.seats} chairs</small>
          <input className={`fp-m-name ${err ? "is-err" : ""}`} value={name} maxLength={40} aria-label="Table name" placeholder="Table name"
            onChange={(e) => { setName(e.target.value); setErr(""); }} onBlur={commit}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { e.stopPropagation(); setName(table.name); } }} />
          {err ? <small className="fp-err">{err}</small> : <small className="fp-m-tip"><Icon name="edit" size={12} /> Tap the name to change it</small>}
        </div>
        <span className="fp-m-actions">
          <button type="button" className="fp-m-x fp-m-trash" onClick={() => onRemoveTable(table)} aria-label="Remove table" title="Remove table"><Icon name="trash" size={17} /></button>
          <button type="button" className="fp-m-x" onClick={done} aria-label="Close" title="Close"><Icon name="close" size={18} /></button>
        </span>
      </header>

      <div className="fp-m-body fp-m-grid">
        <div className="fp-set">
          <TablePreview table={table} seatedHere={seatedHere} colorOf={colorOf} onChairs={(chairs) => onTable(table.id, { chairs })}
            target={target} onTarget={setTarget} hover={hover} />
          <div>
            <span className="db-label">Shape</span>
            <div className="db-seg fp-m-seg">
              {(["round", "long"] as const).map((s) => <button key={s} type="button" className={table.shape === s ? "on" : ""} onClick={() => onTable(table.id, { shape: s })}>{s === "round" ? "Round" : "Long"}</button>)}
            </div>
          </div>
          <div>
            <span className="db-label">Chairs</span>
            <div className="fp-step">
              <button type="button" onClick={() => onTable(table.id, { seats: clampSeats(table.seats - 1) })} disabled={table.seats <= MIN_SEATS} aria-label="One chair less">−</button>
              <input type="number" inputMode="numeric" min={MIN_SEATS} max={MAX_SEATS} value={seats} aria-label="Chairs"
                onChange={(e) => setSeats(e.target.value)}
                onBlur={() => { const n = clampSeats(Number(seats)); setSeats(String(n)); if (n !== table.seats) onTable(table.id, { seats: n }); }}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
              <button type="button" onClick={() => onTable(table.id, { seats: clampSeats(table.seats + 1) })} disabled={table.seats >= MAX_SEATS} aria-label="One chair more">+</button>
            </div>
          </div>
          {table.shape === "long" && <button type="button" className="db-btn fp-rot" onClick={() => onTable(table.id, { rot: table.rot ? 0 : 90 })}>↻ Rotate</button>}
        </div>

        <div className="fp-seats">
          <SeatPicker table={table} guests={guests} seatedHere={seatedHere} colorOf={colorOf} target={target} onClearTarget={() => setTarget(null)}
            onSeat={(list) => onSeatMany(list, table.name, placeAt(list))} onUnseat={(g) => onSeat(g, "")}
            onGrowAndSeat={(n, list) => onGrowAndSeat(table, n, list, placeAt(list, n))}
            onChairs={(chairs) => onTable(table.id, { chairs })} onHover={setHover} />
        </div>
      </div>

      {changed && (
        <footer className="fp-m-foot">
          <span className="fp-m-saved"><Icon name="check" size={14} /> Changes are on the plan — press Save on the dashboard to keep them</span>
          <button type="button" className="db-btn db-btn-primary" onClick={done}><Icon name="check" size={16} />Done</button>
        </footer>
      )}
    </Modal>
  );
}
