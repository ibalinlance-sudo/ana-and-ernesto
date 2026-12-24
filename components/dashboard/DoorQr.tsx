"use client";
import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { Icon } from "./icons";

const STEPS = [
  ["Download the sign", "Press Download sign. You get a print-ready picture with the QR code."],
  ["Print it", "A4 or A5, in colour or black and white. Keep the QR code at least 10 cm wide."],
  ["Place it at the entrance", "Put it on a stand or easel at the reception door, at eye level and in good light."],
  ["Guests scan it", "They point their phone camera at the code, type their name and see their table."],
] as const;

/** The QR code for the reception entrance (it opens /table), with how to print and place it. */
export default function DoorQr({ origin, couple }: { origin: string; couple: string }) {
  const url = `${origin}/table`;
  const qr = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { q, d, size: n };
  }, [url]);

  // a print-ready sign (1200×1600 PNG): title, QR code, couple's names
  const sign = async () => {
    const font = (v: string) => getComputedStyle(document.body).getPropertyValue(v).trim() || "serif";
    const display = font("--font-display"), body = font("--font-body");
    await document.fonts.ready;
    const W = 1200, H = 1600, cv = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const g = cv.getContext("2d")!;
    g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#b39670"; g.lineWidth = 3; g.strokeRect(40, 40, W - 80, H - 80); g.lineWidth = 1.5; g.strokeRect(58, 58, W - 116, H - 116);
    g.textAlign = "center"; g.fillStyle = "#b39670"; g.font = `500 30px ${body}`;
    g.fillText("W E L C O M E", W / 2, 210);
    g.fillStyle = "#511d29"; g.font = `italic 400 110px ${display}`; g.fillText("Find your table", W / 2, 350);
    g.fillStyle = "#4a4242"; g.font = `400 40px ${body}`; g.fillText("Scan with your phone camera and type your name", W / 2, 440);
    const { q, size } = qr;
    const m = Math.floor(720 / (size + 4)), side = m * (size + 4), x = Math.round((W - side) / 2), y = 520; // whole-pixel modules: no seams
    g.fillStyle = "#fff"; g.fillRect(x, y, side, side);
    g.fillStyle = "#511d29";
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 2) * m, y + (r + 2) * m, m, m);
    g.fillStyle = "#8a7a6c"; g.font = `400 34px ${body}`; g.fillText(url.replace(/^https?:\/\//, ""), W / 2, y + side + 80);
    g.fillStyle = "#511d29"; g.font = `italic 400 70px ${display}`; g.fillText(couple, W / 2, H - 170);
    return cv.toDataURL("image/png");
  };
  const download = async () => {
    Object.assign(document.createElement("a"), { href: await sign(), download: "find-your-table-qr.png" }).click();
  };
  const print = async () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const src = await sign();
    w.document.write(`<!DOCTYPE html><title>Find your table</title><style>@page{margin:10mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100vh}</style><img src="${src}" alt="Find your table sign">`);
    w.document.close();
    const img = w.document.querySelector("img")!;
    const go = () => { w.focus(); w.print(); };
    if (img.complete) go(); else img.onload = go;
  };

  return (
    <div className="db-card db-door">
      <div className="db-door-code">
        <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} role="img" aria-label="QR code for the Find your table page" shapeRendering="crispEdges">
          <rect x="-2" y="-2" width={qr.size + 4} height={qr.size + 4} fill="#fff" /><path d={qr.d} fill="#511d29" />
        </svg>
        <code>{url.replace(/^https?:\/\//, "")}</code>
      </div>
      <div className="db-door-body">
        <h3>Entrance QR code</h3>
        <p className="db-hint">Guests scan this at the door to find their name and table, so no printed seating chart is needed.</p>
        <ol className="db-door-steps">
          {STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><b>{t}</b><small>{d}</small></div></li>)}
        </ol>
        <div className="db-seat-actions">
          <button className="db-btn db-btn-primary" onClick={download}><Icon name="download" />Download sign</button>
          <button className="db-btn" onClick={print}>Print</button>
          <a className="db-btn" href="/table" target="_blank" rel="noopener noreferrer"><Icon name="external" />Try it</a>
        </div>
        <p className="db-hint db-door-note">Seat everyone and press <b>Save</b> before the day. The page always shows the latest tables, so you never need to reprint the sign when seats change.</p>
      </div>
    </div>
  );
}
