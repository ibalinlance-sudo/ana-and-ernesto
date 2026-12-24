"use client";
import { useEffect } from "react";
import { ITEM_KINDS, type ItemKind, type TableShape } from "@/lib/floorPlan";
import { Icon } from "./icons";

// just the two shapes: chairs are set after adding (tap the table → Chairs − / +)
export const TABLE_PRESETS: { label: string; shape: TableShape; seats: number }[] = [
  { label: "Round table", shape: "round", seats: 8 },
  { label: "Long table", shape: "long", seats: 8 },
];

/** Tiny drawing of a table or element for the add menus. */
export function Glyph({ shape, kind }: { shape?: TableShape; kind?: ItemKind }) {
  return (
    <svg className="fp-glyph" viewBox="-20 -20 40 40" aria-hidden>
      {shape === "round" && <>{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} className="c" cx={Math.cos(i * 1.047) * 15} cy={Math.sin(i * 1.047) * 15} r="3" />)}<circle r="10" /></>}
      {shape === "long" && <>{[-10, 0, 10].map((x) => <g key={x}><circle className="c" cx={x} cy="-11" r="3" /><circle className="c" cx={x} cy="11" r="3" /></g>)}<rect x="-16" y="-6" width="32" height="12" rx="2" /></>}
      {kind === "plant" && <circle r="9" className="g" />}
      {kind && kind !== "plant" && <rect x={kind === "entrance" ? -16 : -14} y={kind === "entrance" ? -4 : kind === "dance" ? -12 : -8} width={kind === "entrance" ? 32 : 28} height={kind === "entrance" ? 8 : kind === "dance" ? 24 : 16} rx="3" className={kind === "dance" ? "d" : ""} />}
    </svg>
  );
}

/** "Add" menu: a bottom sheet on phones, a small dialog on computers. Opened by the + button or a long press / double-click on the floor. */
export default function FloorPlanAdd({ here, onTable, onItem, onClose }: {
  here: boolean; onTable: (shape: TableShape, seats: number) => void; onItem: (k: ItemKind) => void; onClose: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="db-sheet-wrap fp-add-wrap" onClick={onClose}>
      <div className="db-sheet fp-add-sheet" role="dialog" aria-modal="true" aria-label="Add to the floor plan" onClick={(e) => e.stopPropagation()}>
        <div className="db-sheet-head">
          <strong>{here ? "Add here" : "Add to the plan"}</strong>
          <button className="db-btn db-btn-ghost" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <span className="fp-add-label">Tables</span>
        <div className="fp-add-grid fp-add-tables">
          {TABLE_PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => onTable(p.shape, p.seats)}><Glyph shape={p.shape} />{p.label}</button>
          ))}
        </div>
        <p className="db-hint fp-add-tip">Starts with 8 chairs — tap the table afterwards to change it.</p>
        <span className="fp-add-label">Other</span>
        <div className="fp-add-chips">
          {(Object.keys(ITEM_KINDS) as ItemKind[]).map((k) => (
            <button key={k} type="button" onClick={() => onItem(k)}>{ITEM_KINDS[k].label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
