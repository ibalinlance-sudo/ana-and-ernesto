"use client";
import { useRef, useState } from "react";
import { defaultWedding, type Wedding } from "@/lib/wedding";
import { BOUQUETS, CORNERS, CORNER_ART, FLORA_SIZE, SIDES, SPOTS, cornerTurn, facing, floraScale, type Corner, type CornerArt, type DecorSpot } from "@/lib/opening";
import { Slider, Tile } from "./EnvelopeEditor";
import { Card, PhotoPicker, useUploader } from "./fields";
import { Icon } from "./icons";
import { uploadFile } from "./upload";

type Opening = Wedding["opening"];
type Props = { o: Opening; set: (p: Partial<Opening>) => void; connected: boolean };

/** Opening → Decor: the corner decorations, the bouquet on the envelope and the golden specks. */
export default function DecorEditor({ o, set, connected }: Props) {
  return (
    <>
      <CornerCard o={o} set={set} connected={connected} />

      <Card title="Bouquet">
        <div className="op-tiles">
          <Tile name="None" on={!o.bouquet} onClick={() => set({ bouquet: "" })} />
          {BOUQUETS.map(([src, name]) => (
            <Tile key={src} name={name} on={o.bouquet === src} onClick={() => set({ bouquet: src })}><img className="op-contain" src={src} alt="" loading="lazy" /></Tile>
          ))}
        </div>
        <PhotoPicker label="Or your own" value={BOUQUETS.some(([src]) => src === o.bouquet) ? "" : o.bouquet} enabled={connected} keepPng="alpha" maxEdge={1200} library={false}
          onChange={(v) => set({ bouquet: v })} hint="Best with a transparent background." />
        {o.bouquet && (
          <div className="op-seg op-gap" role="group" aria-label="Bouquet corner">
            {(["left", "right"] as const).map((s) => (
              <button key={s} type="button" className={o.bouquetSide === s ? "on" : ""} aria-pressed={o.bouquetSide === s} onClick={() => set({ bouquetSide: s })}>Bottom {s}</button>
            ))}
          </div>
        )}
      </Card>

      <Card title="Background">
        <label className="db-check">
          <input type="checkbox" checked={o.dust !== false} onChange={(e) => set({ dust: e.target.checked })} />
          <span>Floating golden specks</span>
        </label>
      </Card>
    </>
  );
}

function CornerCard({ o, set, connected }: Props) {
  const def = defaultWedding.opening;
  const input = useRef<HTMLInputElement>(null);
  const { busy, err, run } = useUploader(connected);
  const [at, setAt] = useState<DecorSpot>("top-left");
  const art = o.corners[at];
  const pictures = o.cornerPictures ?? [];
  const put = (a: CornerArt, more: Partial<Opening> = {}) => set({ ...more, ...(at.startsWith("side") ? { sides: true } : {}), corners: { ...o.corners, [at]: a } });
  const everywhere = () => set({ corners: Object.fromEntries(SPOTS.map((k) => [k, { ...art, mirror: false }])) as Opening["corners"] });
  const remove = (src: string) => {
    if (!window.confirm("Remove this picture? Places using it go back to the original.")) return;
    set({
      cornerPictures: pictures.filter((x) => x.src !== src),
      corners: Object.fromEntries(SPOTS.map((k) => [k, o.corners[k].src === src ? def.corners[k] : o.corners[k]])) as Opening["corners"],
    });
  };
  const thumb = (src: string, from: Corner) =>
    <img className="op-contain" src={src} alt="" loading="lazy" style={{ transform: cornerTurn({ src, from, mirror: art.src === src && art.mirror }, facing(at)) }} />;
  const original = o.sides !== false && floraScale(o.cornerSize) === 1 && SPOTS.every((k) => o.corners[k].src === def.corners[k].src && !o.corners[k].mirror);

  return (
    <Card title="Corners and side leaves" aside={
      <button type="button" className="db-btn db-btn-ghost" disabled={original}
        onClick={() => window.confirm("Go back to the original decorations?") && set({ corners: def.corners, cornerSize: def.cornerSize, sides: def.sides })}>Reset</button>
    }>
      <div className="op-seg op-corners" role="group" aria-label="Which corner">
        {CORNERS.map(([k, label]) => (
          <button key={k} type="button" className={at === k ? "on" : ""} aria-pressed={at === k} onClick={() => setAt(k)}>{label}</button>
        ))}
      </div>
      <div className="op-seg op-sides" role="group" aria-label="Which side">
        {SIDES.map(([k, label]) => (
          <button key={k} type="button" className={at === k ? "on" : ""} aria-pressed={at === k} onClick={() => setAt(k)}>{label}</button>
        ))}
      </div>
      <div className="op-tiles">
        <button type="button" className="op-tile op-upload" disabled={busy} onClick={() => input.current?.click()}>
          <span className="op-tile-art"><Icon name="plus" size={22} /></span><span>{busy ? "Uploading…" : "Upload image"}</span>
        </button>
        {pictures.map((x) => (
          <div key={x.src} className="op-own">
            <Tile name="Your image" on={art.src === x.src} onClick={() => put({ ...x, mirror: false })}>{thumb(x.src, x.from)}</Tile>
            <button type="button" className="op-own-x" onClick={() => remove(x.src)} aria-label="Remove this picture"><Icon name="close" size={12} /></button>
          </div>
        ))}
        <Tile name="None" on={!art.src} onClick={() => put({ ...art, src: "" })} />
        {CORNER_ART.map(([src, name, from]) => (
          <Tile key={src} name={name} on={art.src === src} onClick={() => put({ src, from, mirror: false })}>{thumb(src, from)}</Tile>
        ))}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) run(async () => {
          const from = facing(at);
          const src = await uploadFile(f, { keepPng: "alpha", maxEdge: 1200 });
          put({ src, from, mirror: false }, { cornerPictures: [...pictures.filter((x) => x.src !== src), { src, from }] });
        });
      }} />
      {err && <small className="db-err">{err}</small>}
      <p className="db-hint">Upload a PNG with a transparent background. Pictures turn to face the place you put them in, and lean inward at the sides.</p>
      {art.src && (
        <div className="op-row">
          <button type="button" className="db-btn" onClick={() => put({ ...art, mirror: !art.mirror })}>Mirror</button>
          <button type="button" className="db-btn" onClick={everywhere}>Use everywhere</button>
        </div>
      )}
      <div className="op-adjust">
        <Slider label="Size" value={floraScale(o.cornerSize) * 100} min={FLORA_SIZE[0]} max={FLORA_SIZE[1]} onChange={(cornerSize) => set({ cornerSize })} />
        <label className="db-check">
          <input type="checkbox" checked={o.sides !== false} onChange={(e) => set({ sides: e.target.checked })} />
          <span>Show the left and right sides</span>
        </label>
      </div>
    </Card>
  );
}
