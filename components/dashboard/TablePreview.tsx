"use client";
import { useEffect, useState } from "react";
import { CHAIR_R, chairSpots, seatMap, shortName, tableSize, type PlanTable } from "@/lib/floorPlan";
import type { Guest } from "./FloorPlanPanel";

// chair backrest: an arc on the outer side of each seat
const BR = CHAIR_R + 4, BA = (58 * Math.PI) / 180;
const BACK = `M ${BR * Math.cos(-BA)} ${BR * Math.sin(-BA)} A ${BR} ${BR} 0 0 1 ${BR * Math.cos(BA)} ${BR * Math.sin(BA)}`;

/**
 * Live drawing of one table inside its settings window: shape, chairs and rotation change as you edit, with each
 * person's name by their chair. Tap someone's chair, then another chair, to move them there (or swap the two).
 * Tap an empty chair to choose it: the next guests added sit there.
 */
export default function TablePreview({ table, seatedHere, colorOf, onChairs, target, onTarget, hover }: {
  table: PlanTable; seatedHere: Guest[]; colorOf: (key: string) => string; onChairs: (chairs: string[]) => void;
  target: number | null; onTarget: (i: number | null) => void; hover: string | null;
}) {
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => { setPick(null); }, [table.id, table.seats, table.shape]);

  const s = tableSize(table), spots = chairSpots(table), map = seatMap(table, seatedHere);
  const taken = map.filter(Boolean).length, free = table.seats - taken;
  const [tw, th] = table.rot ? [s.h, s.w] : [s.w, s.h];
  // long table drawn lengthwise: names sit above / below their chair on two staggered lines so they don't collide
  const rows = table.shape === "long" && !table.rot, top = Math.ceil(table.seats / 2);
  const far = (i: number) => rows && (i < top ? i : i - top) % 2 === 1;
  // room for the table, chairs and names; a minimum size keeps every table at about the same scale
  const w = Math.max(270, 2 * Math.max(tw / 2 + 10, ...spots.map((c) => Math.abs(c.x) + CHAIR_R + (Math.abs(c.ux) > 0.4 ? 62 : rows ? 32 : 26))));
  const h = Math.max(220, 2 * Math.max(th / 2 + 10, ...spots.map((c) => Math.abs(c.y) + CHAIR_R + (Math.abs(c.ux) > 0.4 ? 12 : rows ? 36 : 26))));
  const picked = pick !== null ? map[pick] : null;

  const tap = (i: number) => {
    if (pick === null) {
      if (map[i]) { setPick(i); onTarget(null); } else onTarget(target === i ? null : i);
      return;
    }
    if (pick === i) { setPick(null); return; }
    const ids = map.map((p) => p?.id ?? "");
    [ids[pick], ids[i]] = [ids[i], ids[pick]];
    onChairs(ids);
    setPick(null);
  };

  return (
    <figure className={`tp ${pick !== null ? "is-picking" : ""}`}>
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} role="group" aria-label={`${table.name}: ${table.seats} chairs, ${taken} taken. Choose a chair to move someone.`}>
        {table.shape === "round"
          ? <circle className="tp-top" r={s.r} />
          : <rect className="tp-top" x={-tw / 2} y={-th / 2} width={tw} height={th} rx="8" />}
        <text className="tp-name" y="5">{table.name.length > 12 ? `${table.name.slice(0, 11)}…` : table.name}</text>

        {spots.map((c, i) => {
          const o = map[i], on = pick === i || target === i;
          const label = o ? (o.extra ? `${shortName(o.g.name)} +${o.extra}` : shortName(o.g.name)) : "";
          const d = CHAIR_R + 7, lx = c.x + c.ux * d, ly = c.y + c.uy * d;
          const ry = c.uy < 0 ? c.y - CHAIR_R - 9 - (far(i) ? 13 : 0) : c.y + CHAIR_R + 17 + (far(i) ? 13 : 0); // long-table name line
          const side = Math.abs(c.ux) > 0.4;
          return (
            <g key={i} className={`tp-seat ${o ? "is-taken" : ""} ${o?.extra ? "is-extra" : ""} ${on ? "is-on" : ""} ${pick !== null && !on ? "is-target" : ""} ${o && hover === o.g.key ? "is-hi" : ""}`}
              style={o ? ({ "--c": colorOf(o.g.key) } as React.CSSProperties) : undefined}
              role="button" tabIndex={0} aria-pressed={on}
              aria-label={o ? `Chair ${i + 1}: ${o.extra ? `${o.g.name}’s guest ${o.extra}` : o.g.name}` : `Chair ${i + 1}: empty${target === i ? ", chosen" : ""}`}
              onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); } }}>
              <g className="tp-chair" style={{ transform: `translate(${c.x}px, ${c.y}px)` }}>
                <circle className="tp-hit" r={CHAIR_R + 6} />
<path className="tp-back" transform={`rotate(${(Math.atan2(c.uy, c.ux) * 180) / Math.PI})`} d={BACK} />
                <circle className="tp-dot" r={CHAIR_R} />
                <text className={o ? "" : "tp-num"} y="3.8">{i + 1}</text>
              </g>
              {o && (side
                ? <text className="tp-label" x={lx} y={ly + 4} textAnchor={c.ux > 0 ? "start" : "end"}>{label}</text>
                : rows
                  ? <>
                      {far(i) && <line className="tp-lead" x1={c.x} y1={c.y + c.uy * (CHAIR_R + 5)} x2={c.x} y2={c.uy < 0 ? ry + 3 : ry - 10} />}
                      <text className="tp-label tp-label-sm" x={c.x} y={ry} textAnchor="middle">{label.length > 11 ? `${label.slice(0, 10)}…` : label}</text>
                    </>
                  : <text className="tp-label" x={lx} y={c.uy > 0 ? ly + 11 : ly - 3} textAnchor="middle">{label}</text>)}
            </g>
          );
        })}
      </svg>
      <figcaption>
        {picked
          ? <span className="tp-hint">Moving <b>{picked.extra ? `${shortName(picked.g.name)} +${picked.extra}` : picked.g.name}</b> — tap another chair <button type="button" onClick={() => setPick(null)}>Cancel</button></span>
          : target !== null
          ? <span className="tp-hint">Chair <b>{target + 1}</b> chosen — tick a guest to seat them here <button type="button" onClick={() => onTarget(null)}>Cancel</button></span>
          : <>
              <span><b>{table.seats}</b> chairs</span>
              <span><b>{taken}</b> taken</span>
              <span className={free ? "" : "is-full"}><b>{free}</b> free</span>
              <small className="tp-tip">{free > 0 ? "Tap an empty chair to choose who sits there." : ""}{free > 0 && taken > 0 ? " " : ""}{taken > 0 ? "Tap a person, then another chair, to move them." : ""}</small>
            </>}
      </figcaption>
    </figure>
  );
}
