"use client";
import { useEffect, useState } from "react";
import type { CustomRole, Wedding } from "@/lib/wedding";
import { isBuiltInRole, renameRole, roleMembers, roleProblem } from "@/lib/entourage";
import { Icon } from "./icons";

export type Up = (fn: (d: Wedding) => void) => void;

/** Your own categories with their place in the list (blank ones and names that are built in now are left out). */
export const ownCategories = (w: Wedding) => (w.customRoles ?? []).map((role, index) => ({ role, index }))
  .filter(({ role }) => (role.label.trim() || role.ask.trim()) && !isBuiltInRole(role.ask || role.label));

/** A text box that applies its text when you leave it or press Enter, so a half-typed name never splits a category from its people. */
function CommitText({ label, value, onCommit }: { label: string; value: string; onCommit: (v: string) => string }) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  useEffect(() => { setDraft(value); setError(""); }, [value]);
  const commit = () => {
    const v = draft.trim();
    setError(v === value.trim() ? "" : onCommit(v));
  };
  return (
    <label className="db-field">
      <span className="db-label">{label}</span>
      <input value={draft} aria-invalid={!!error} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } else if (e.key === "Escape") { setDraft(value); setError(""); } }} />
      {error && <small className="db-hint db-cat-err" role="alert">{error}</small>}
    </label>
  );
}

/** Name, "Will you be …?" text, order and removal of one category. */
export function CategoryHead({ w, index, up }: { w: Wedding; index: number; up: Up }) {
  const own = ownCategories(w);
  const at = own.findIndex((c) => c.index === index);
  const role = w.customRoles[index];
  const name = role.label.trim() || role.ask.trim();

  const edit = (p: Partial<CustomRole>) => {
    const next = renameRole(w, index, p);
    const problem = roleProblem(w.customRoles, index, next.customRoles[index]);
    if (!problem) up((d) => { Object.assign(d, renameRole(d, index, p)); });
    return problem;
  };
  const move = (to: number) => up((d) => { [d.customRoles[index], d.customRoles[to]] = [d.customRoles[to], d.customRoles[index]]; });
  const remove = () => {
    const n = roleMembers(w, index).length;
    const people = n ? ` Its ${n} ${n === 1 ? "person stays" : "people stay"} in Personal Invites but will no longer show in the Entourage.` : "";
    if (window.confirm(`Remove the category “${name}”?${people}`)) up((d) => { d.customRoles.splice(index, 1); });
  };

  return (
    <div className="db-cat-head">
      <CommitText label="Category name" value={role.label} onCommit={(label) => edit({ label })} />
      <CommitText label="Will you be …?" value={role.ask} onCommit={(ask) => edit({ ask })} />
      <span className="db-rowtools">
        <button type="button" onClick={() => move(own[at - 1].index)} disabled={at <= 0} aria-label={`Move ${name} up`} title="Move up"><Icon name="up" size={16} /></button>
        <button type="button" onClick={() => move(own[at + 1].index)} disabled={at === own.length - 1} aria-label={`Move ${name} down`} title="Move down"><Icon name="down" size={16} /></button>
        <button type="button" className="db-danger" onClick={remove} aria-label={`Remove ${name}`} title="Remove category"><Icon name="trash" size={16} /></button>
      </span>
    </div>
  );
}

export function AddCategory({ w, up }: { w: Wedding; up: Up }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const add = () => {
    const role = { label: name.trim(), ask: name.trim() && `our ${name.trim()}` };
    const problem = roleProblem(w.customRoles ?? [], -1, role);
    setError(problem);
    if (problem) return;
    up((d) => { d.customRoles = [...(d.customRoles ?? []), role]; });
    setName("");
  };
  return (
    <div className="db-field">
      <div className="db-cat-add">
        <input value={name} placeholder="New category, e.g. Seven Blessings of Hope" aria-label="New category name" onChange={(e) => { setName(e.target.value); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="db-add db-add-inline" onClick={add}>+ Add category</button>
      </div>
      {error && <small className="db-hint db-cat-err" role="alert">{error}</small>}
    </div>
  );
}
