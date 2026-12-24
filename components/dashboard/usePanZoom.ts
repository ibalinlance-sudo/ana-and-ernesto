"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ROOM } from "@/lib/floorPlan";

// Moving around the floor plan: mouse wheel / trackpad pinch to zoom, drag the empty floor to pan,
// two-finger pinch on phones. It works on the SVG's viewBox, so positions stay in room units.

type View = { x: number; y: number; w: number };
type Gesture = { kind: "pan"; sx: number; sy: number; v: View; moved: boolean } | { kind: "pinch"; d0: number; w0: number; px: number; py: number };

const RATIO = ROOM.h / ROOM.w;
const MIN_W = ROOM.w / 4; // 400 %
const PAN_PX = 6;

const fitView = (v: View): View => {
  const w = Math.min(ROOM.w, Math.max(MIN_W, v.w)), h = w * RATIO;
  return { w, x: Math.min(ROOM.w - w, Math.max(0, v.x)), y: Math.min(ROOM.h - h, Math.max(0, v.y)) };
};

export function usePanZoom(svg: RefObject<SVGSVGElement | null>) {
  const [view, setView] = useState<View>({ x: 0, y: 0, w: ROOM.w });
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const g = useRef<Gesture | null>(null);
  const rect = () => svg.current!.getBoundingClientRect();

  /** Zoom by `f` keeping the point under (cx, cy) (screen pixels) still. */
  const zoomAt = useCallback((f: number, cx: number, cy: number) => {
    if (!svg.current) return;
    const r = svg.current.getBoundingClientRect();
    setView((v) => {
      const fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height;
      const px = v.x + fx * v.w, py = v.y + fy * v.w * RATIO;
      const w = Math.min(ROOM.w, Math.max(MIN_W, v.w / f));
      return fitView({ w, x: px - fx * w, y: py - fy * w * RATIO });
    });
  }, [svg]);
  const zoomBy = (f: number) => { if (!svg.current) return; const r = rect(); zoomAt(f, r.left + r.width / 2, r.top + r.height / 2); };
  const fit = () => setView({ x: 0, y: 0, w: ROOM.w });
  /** Shift the view by a share of its width / height (arrow buttons, keys). */
  const panBy = (fx: number, fy: number) => setView((v) => fitView({ ...v, x: v.x + fx * v.w, y: v.y + fy * v.w * RATIO }));

  // wheel: zoom (sideways swipe pans); passive: false so the page doesn't scroll instead
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const r = el.getBoundingClientRect();
        setView((v) => fitView({ ...v, x: v.x + (e.deltaX / r.width) * v.w }));
        return;
      }
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [svg, zoomAt]);

  /** A finger / mouse on the empty floor. Returns "pinch" when it is the second finger. */
  const down = (e: React.PointerEvent): "pan" | "pinch" => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      const r = rect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      g.current = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, w0: view.w,
        px: view.x + ((mx - r.left) / r.width) * view.w, py: view.y + ((my - r.top) / r.height) * view.w * RATIO };
      return "pinch";
    }
    g.current = { kind: "pan", sx: e.clientX, sy: e.clientY, v: view, moved: false };
    return "pan";
  };
  /** True while the floor is being panned or pinched (the caller then cancels its long press). */
  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId) || !g.current) return false;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = rect(), cur = g.current;
    if (cur.kind === "pinch") {
      const [a, b] = [...ptrs.current.values()];
      if (!b) return true;
      const w = Math.min(ROOM.w, Math.max(MIN_W, cur.w0 * cur.d0 / (Math.hypot(a.x - b.x, a.y - b.y) || 1)));
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      setView(fitView({ w, x: cur.px - ((mx - r.left) / r.width) * w, y: cur.py - ((my - r.top) / r.height) * w * RATIO }));
      return true;
    }
    const dx = e.clientX - cur.sx, dy = e.clientY - cur.sy;
    if (!cur.moved && Math.hypot(dx, dy) < PAN_PX) return false;
    cur.moved = true;
    setView(fitView({ ...cur.v, x: cur.v.x - (dx / r.width) * cur.v.w, y: cur.v.y - (dy / r.height) * cur.v.w * RATIO }));
    return true;
  };
  /** Finger / mouse lifted. True if it panned or pinched (so it was not a tap). */
  const up = (e: React.PointerEvent) => {
    const had = ptrs.current.delete(e.pointerId);
    const cur = g.current;
    const gestured = !!cur && (cur.kind === "pinch" || cur.moved);
    if (!ptrs.current.size) g.current = null;
    else if (cur?.kind === "pinch") g.current = { kind: "pan", sx: [...ptrs.current.values()][0].x, sy: [...ptrs.current.values()][0].y, v: view, moved: true };
    return had && gestured;
  };

  return {
    viewBox: `${view.x} ${view.y} ${view.w} ${view.w * RATIO}`,
    pct: Math.round((ROOM.w / view.w) * 100),
    canIn: view.w > MIN_W + 0.5, canOut: view.w < ROOM.w - 0.5,
    zoomBy, fit, panBy, down, move, up,
  };
}
