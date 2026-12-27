"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { slugify, type Wedding } from "@/lib/wedding";
import { invitationPdf } from "./drawInvitation";
import { Icon } from "./icons";

const LOCAL = /^https?:\/\/(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0|\[)/i;

/** The main page's address for the QR code: the one typed in Couple & Date, else the site's own. `test`: only this computer can open it. */
function mainPage(typed: string | undefined, siteUrl: string) {
  const t = typed?.trim();
  if (t) try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (u.hostname.includes(".") && !LOCAL.test(u.href)) return { url: u.href, test: false };
  } catch { /* not an address: use the site's own */ }
  const live = [siteUrl, window.location.origin].find((u) => !LOCAL.test(u));
  return { url: new URL("/", live ?? window.location.origin).href, test: !live };
}

type Note = { href?: string; name?: string; test?: boolean; error?: string };

/** Downloads the envelope's card as a printable PDF, with a QR code to the main page. One click, no questions. */
export default function InvitationButton({ w, siteUrl, className }: { w: Wedding; siteUrl: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const href = note?.href;
  useEffect(() => () => { if (href) setTimeout(() => URL.revokeObjectURL(href), 60_000); }, [href]);

  const download = async () => {
    setBusy(true); setNote(null);
    try {
      const { url, test } = mainPage(w.meta.siteUrl, siteUrl);
      const file = { href: URL.createObjectURL(await invitationPdf(w, url)), name: `${slugify(`${w.groom} ${w.bride}`)}-invitation${test ? "-TEST" : ""}.pdf`, test };
      const a = Object.assign(document.createElement("a"), { href: file.href, download: file.name });
      document.body.append(a); a.click(); a.remove();
      setNote(file);
    } catch (e) {
      console.error(e);
      setNote({ error: "Could not make the invitation. Please try again." });
    } finally { setBusy(false); }
  };

  return (
    <>
      <button type="button" className={className} onClick={download} disabled={busy}><Icon name="download" />{busy ? "Preparing…" : "Invitation PDF"}</button>
      {/* stopPropagation: clicks here must not close the phone menu the button sits in */}
      {note && createPortal(
        <div className={`db-pdf-note ${note.error ? "is-err" : ""}`} role="status" onClick={(e) => e.stopPropagation()}>
          <div>
            <b>{note.error ?? "Invitation downloaded"}</b>
            {note.test && <p>This is a test copy: its QR code only works on this computer. Before printing, add your live website address in <b>Couple &amp; Date → Sharing</b>, then download again.</p>}
            {note.href && <p>Not in your downloads? <a href={note.href} target="_blank" rel="noopener">Open the PDF</a></p>}
          </div>
          <button type="button" onClick={() => setNote(null)} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>, document.querySelector(".db") ?? document.body)}
    </>
  );
}
