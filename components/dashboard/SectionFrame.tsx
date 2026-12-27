"use client";
import { useEffect, useRef, useState } from "react";
import { slugify, type Wedding } from "@/lib/wedding";

/** The top of the real section, live, as one screen of a drawn phone or computer (it does not scroll). `fallback` shows while the section has nothing in it yet;
 *  `view` is the envelope's step (Opening). */
export default function SectionFrame({ c, section, label, wide, view, fallback }: { c: Wedding; section: string; label: string; wide: boolean; view?: string; fallback?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const [empty, setEmpty] = useState("");
  // the personal letter needs someone to be addressed to
  const [to] = useState(() => (c.invites[0] ? `?to=${encodeURIComponent(slugify(c.invites[0].name))}` : ""));

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "preview:ready") setReady(true);
      if (e.data?.type === "preview:shown") setEmpty(e.data.shown ? "" : e.data.section);
    };
    window.addEventListener("message", onMessage);
    return () => { ro.disconnect(); window.removeEventListener("message", onMessage); };
  }, []);

  // send what is being edited (after a short pause, so dragging a colour stays smooth)
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => frame.current?.contentWindow?.postMessage({ type: "preview:show", section, view, content: c }, window.location.origin), 80);
    return () => clearTimeout(t);
  }, [ready, c, section, view]);

  const [w, h] = wide ? [1280, 800] : [390, 844];
  const none = empty === section;
  return (
    <>
      <div className={`bg-device ${wide ? "is-wide" : "is-phone"}`}>
        <div ref={box} className="bg-frame">
        {width > 0 && (
          <iframe ref={frame} src={`/dashboard/preview${to}`} title={`Preview of ${label}`} tabIndex={-1} style={{ width: w, height: h, transform: `scale(${width / w})`, visibility: none ? "hidden" : undefined }} />
        )}
        {none && fallback}
        </div>
      </div>
      {none && <small className="db-hint bg-frame-note">Nothing to show in this section yet, so this is only an example.</small>}
    </>
  );
}
