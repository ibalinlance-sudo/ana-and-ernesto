"use client";
import type { Invite, InviteStatus, Wedding } from "@/lib/wedding";
import { BEARER_TYPES, GROUPS, HEADINGS, STATUS_LABEL, groupInvites, headingOf, roleFor, statusOf, type Group, type Member } from "@/lib/entourage";
import { Card, Grid, Text } from "./fields";
import { AddCategory, CategoryHead, ownCategories, type Up } from "./CategoryEditor";
import { Icon } from "./icons";

// same sequence as the Entourage on the website
const CARDS: { title: string; groups: Group[]; cols?: 2 | 3 }[] = [
  { title: "Parents", groups: ["parentsGroom", "parentsBride"] },
  { title: "Principal sponsors", groups: ["ninongs", "ninangs"] },
  { title: "Secondary sponsors", groups: ["candleSponsors", "veilSponsors", "cordSponsors"], cols: 3 },
  { title: "Best man & matron of honor", groups: ["bestMan", "maidOfHonor"] },
  { title: "Groomsmen & bridesmaid", groups: ["groomSquad", "brideSquad"] },
  { title: "Bearers & flower girls", groups: ["bearers", "flowerGirls"] },
];

export const autoNickname = (name: string) => name.trim().split(/\s+/)[0] ?? "";

export function StatusPill({ status }: { status: InviteStatus }) {
  return <span className={`db-pill db-pill-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function StatusSelect({ value, onChange }: { value: InviteStatus; onChange: (s: InviteStatus) => void }) {
  return (
    <select className={`db-status-select db-pill-${value}`} value={value} aria-label="Status" onChange={(e) => onChange(e.target.value as InviteStatus)}>
      {(Object.keys(STATUS_LABEL) as InviteStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
    </select>
  );
}

/** The entourage, grouped by role. Every row is a personal invite: edits here change the invite. */
export default function EntourageEditor({ w, onChange, up }: { w: Wedding; onChange: (invites: Invite[]) => void; up: Up }) {
  const groups = groupInvites(w.invites, w.customRoles);
  const patch = (i: number, p: Partial<Invite>) => onChange(w.invites.map((x, k) => (k === i ? { ...x, ...p } : x)));

  const rename = (i: number, name: string) => {
    const cur = w.invites[i];
    const nick = !cur.nickname.trim() || cur.nickname === autoNickname(cur.name) ? autoNickname(name) : cur.nickname;
    patch(i, { name, nickname: nick });
  };
  const swap = (a: number, b: number) => {
    const out = [...w.invites];
    [out[a], out[b]] = [out[b], out[a]];
    onChange(out);
  };
  const remove = (i: number) => {
    const n = w.invites[i].name.trim();
    if (n && !window.confirm(`Remove “${n}” from the entourage? Their personal invite is removed too.`)) return;
    onChange(w.invites.filter((_, k) => k !== i));
  };
  // a new, empty row placed right after the last person in the same list
  const add = (members: Member[], role: string) => {
    const at = members.length ? members[members.length - 1].index + 1 : w.invites.length;
    const out = [...w.invites];
    out.splice(at, 0, { name: "", nickname: "", role, status: "pending", respondedAt: "" });
    onChange(out);
  };

  type List = { key: string; label: string; addLabel: string; members: Member[]; role: string; bearers?: boolean; custom?: number };
  const builtIn = (g: Group): List => {
    const meta = GROUPS.find((x) => x.key === g)!;
    return { key: g, label: headingOf(w, g, meta.label), addLabel: meta.add, members: groups[g], bearers: g === "bearers",
      role: roleFor({ group: g, sub: g === "bearers" ? "Ring Bearer" : undefined }, w) };
  };
  const custom: List[] = ownCategories(w).map(({ role, index }) => {
    const label = role.label.trim() || role.ask.trim();
    return { key: `custom:${index}`, label, addLabel: `Add to ${label}`, members: groups.custom.filter((m) => m.sub === label), role: role.ask.trim() || label, custom: index };
  });

  // the website heading of each built-in category (ninongs and ninangs share one, bearers have one per kind)
  const headingKeys = (gs: Group[]) => gs.flatMap((g): string[] => g === "ninongs" ? ["sponsors"] : g === "ninangs" ? []
    : g === "bearers" ? [...new Set([...BEARER_TYPES, ...groups.bearers.map((m) => m.sub ?? "Bearer")])] : [g]);
  const setHeading = (key: string, v: string) => up((d) => {
    const labels = { ...(d.entourageLabels ?? {}) };
    if (v.trim()) labels[key] = v; else delete labels[key];
    d.entourageLabels = labels;
  });

  const renderList = (l: List) => {
    const approved = l.members.filter((m) => statusOf(m.invite) === "approved").length;
    return (
      <div key={l.key} className={`db-field ${l.custom !== undefined ? "db-cat" : ""}`}>
        {l.custom !== undefined && <CategoryHead w={w} index={l.custom} up={up} />}
        <span className="db-label">{l.label} <em>({approved}/{l.members.length} approved)</em></span>
        <div className="db-list">
          {l.members.map((m, j) => (
            <div key={m.index} className={`db-list-row db-ent-row ${l.bearers ? "has-sub" : ""}`}>
              <StatusSelect value={statusOf(m.invite)}
                onChange={(st) => patch(m.index, { status: st, respondedAt: new Date().toISOString() })} />
              {l.bearers && (
                <select className="db-ent-sub" value={m.sub ?? "Bearer"} aria-label="Bearer type"
                  onChange={(e) => patch(m.index, { role: roleFor({ group: "bearers", sub: e.target.value }, w) })}>
                  {[...new Set([...BEARER_TYPES, m.sub ?? "Bearer"])].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
              <input className="db-ent-name" value={m.invite.name} placeholder="Full name" aria-label={`${l.label} name`} onChange={(e) => rename(m.index, e.target.value)} />
              <span className="db-rowtools">
                <button type="button" onClick={() => swap(m.index, l.members[j - 1].index)} disabled={j === 0} aria-label="Move up" title="Move up"><Icon name="up" size={16} /></button>
                <button type="button" onClick={() => swap(m.index, l.members[j + 1].index)} disabled={j === l.members.length - 1} aria-label="Move down" title="Move down"><Icon name="down" size={16} /></button>
                <button type="button" className="db-danger" onClick={() => remove(m.index)} aria-label="Remove" title="Remove"><Icon name="trash" size={16} /></button>
              </span>
            </div>
          ))}
        </div>
        <button type="button" className="db-add" onClick={() => add(l.members, l.role)}>+ {l.addLabel}</button>
      </div>
    );
  };

  return (
    <>
      <Card title="Your own categories">
        <p className="db-hint">Rename a category and its people move with it. “Seven Toasts of Gratitude” is shown on two lines, with “of Gratitude” in script.</p>
        {custom.map(renderList)}
        <AddCategory w={w} up={up} />
      </Card>
      {CARDS.map((card) => (
        <Card key={card.title} title={card.title}>
          <Grid cols={card.cols ?? 2}>{card.groups.map(builtIn).map(renderList)}</Grid>
          <Grid cols={card.cols ?? 2}>
            {headingKeys(card.groups).map((k) => (
              <Text key={k} label={`Website heading · ${HEADINGS[k as Group] ?? k}`} value={w.entourageLabels?.[k] ?? ""} placeholder={HEADINGS[k as Group] ?? k} onChange={(v) => setHeading(k, v)} />
            ))}
          </Grid>
        </Card>
      ))}
      <p className="db-hint">A category with nobody Approved in it is not shown on the website. Leave a website heading empty to use the usual one.</p>
    </>
  );
}
