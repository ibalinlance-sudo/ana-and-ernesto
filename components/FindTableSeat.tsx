"use client";
import { CHAIR_R, chairSpots, tableSize, type TableShape } from "@/lib/floorPlan";

export type SeatLayout = { shape: TableShape; seats: number; mine: number[]; who: string[] };

/**
 * The guest's own table, drawn lengthwise: their chair glows with its number, tablemates' chairs show initials,
 * and the table's name sits in the middle.
 */
export default function FindTableSeat({ layout, table }: { layout: SeatLayout; table: string }) {
  const t = { shape: layout.shape, seats: layout.seats };
  const s = tableSize(t), spots = chairSpots(t), R = CHAIR_R + 2;
  const pad = R + 14;
  const w = Math.max(...spots.map((c) => Math.abs(c.x)), s.w / 2) * 2 + pad * 2;
  const h = Math.max(...spots.map((c) => Math.abs(c.y)), s.h / 2) * 2 + pad * 2;
  const mine = new Set(layout.mine.map((n) => n - 1));
  const BR = R + 4, BA = (58 * Math.PI) / 180;
  const back = `M ${BR * Math.cos(-BA)} ${BR * Math.sin(-BA)} A ${BR} ${BR} 0 0 1 ${BR * Math.cos(BA)} ${BR * Math.sin(BA)}`;

  return (
    <figure className="fts">
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} role="img"
        aria-label={`${table}: ${layout.seats} chairs. Your ${layout.mine.length > 1 ? "chairs are" : "chair is"} number ${layout.mine.join(" and ")}.`}>
        {t.shape === "round"
          ? <circle className="fts-top" r={s.r} />
          : <rect className="fts-top" x={-s.w / 2} y={-s.h / 2} width={s.w} height={s.h} rx="10" />}
        <text className="fts-name" y="4">{table.length > 12 ? `${table.slice(0, 11)}…` : table}</text>
        {spots.map((c, i) => {
          const me = mine.has(i), who = layout.who[i];
          return (
            <g key={i} className={`fts-chair ${me ? "is-me" : who ? "is-taken" : ""}`} transform={`translate(${c.x} ${c.y})`}>
              {me && <circle className="fts-glow" r={R + 7} />}
              <path className="fts-back" d={back} transform={`rotate(${(Math.atan2(c.uy, c.ux) * 180) / Math.PI})`} />
              <circle className="fts-seat" r={R} />
              <text y="3.5">{me ? i + 1 : who}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>
        <span className="fts-key"><i className="is-me" /> Your {layout.mine.length > 1 ? "chairs" : "chair"}: <b>{layout.mine.join(", ")}</b></span>
      </figcaption>
    </figure>
  );
}
