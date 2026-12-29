"use client";
import { useCallback, useId, useRef, useState } from "react";
import { defaultWedding, type Wedding } from "@/lib/wedding";
import { FILL_LIMITS, LINER_DEFAULT, OPENING_COLORS, openingPalette, type EnvFill } from "@/lib/opening";
import { FillPattern, PATTERNS, drawnPattern, patternSrc, type PatternColors } from "../EnvelopePatterns";
import { Card, PhotoPicker, useUploader } from "./fields";
import { Icon } from "./icons";
import { LibraryPicker } from "./Library";
import { uploadFile } from "./upload";

type Opening = Wedding["opening"];
type Side = "liner" | "paper";
type Props = { o: Opening; set: (p: Partial<Opening>) => void; connected: boolean; show: (open: boolean) => void };
const HEX = /^#[0-9a-f]{6}$/i;

/** height / width of a picture, so it keeps its shape when repeated */
const ratioOf = (src: string) => new Promise<number>((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img.naturalWidth ? +(img.naturalHeight / img.naturalWidth).toFixed(4) : 1);
  img.onerror = () => resolve(1);
  img.src = src;
});

/** Opening → Envelope: the patterns inside and outside, colours and wax seal. */
export default function EnvelopeEditor({ o, set, connected, show }: Props) {
  const [side, setSide] = useState<Side>("liner");
  const pick = (s: Side) => { setSide(s); show(s === "liner"); };
  const pal = openingPalette(o.colors);
  const setColor = (k: string, v: string) => {
    const colors = { ...o.colors };
    if (v && v.toLowerCase() !== OPENING_COLORS.find((x) => x.key === k)!.def) colors[k] = v.toLowerCase(); else delete colors[k];
    set({ colors });
  };
  // only the colours that show with the chosen patterns and seal
  const uses: string[] = drawnPattern(o.liner.src)?.uses ?? [];
  const colors = OPENING_COLORS.filter(({ key }) =>
    key === "envelope" || (key === "print" ? !!drawnPattern(o.paper.src) : key === "seal" ? !o.seal : uses.includes(key)));

  return (
    <>
      <Card title="Pattern">
        <div className="op-seg" role="group" aria-label="Which side of the envelope">
          <button type="button" className={side === "liner" ? "on" : ""} aria-pressed={side === "liner"} onClick={() => pick("liner")}>Inside</button>
          <button type="button" className={side === "paper" ? "on" : ""} aria-pressed={side === "paper"} onClick={() => pick("paper")}>Outside</button>
        </div>
        <p className="db-hint">{side === "liner" ? "Seen when the envelope opens." : "Printed on the front and flap of the closed envelope."}</p>
        <PatternPicker key={side} side={side} o={o} set={set} connected={connected} show={show} />
      </Card>

      <Card title="Colors" aside={
        <button type="button" className="db-btn db-btn-ghost" disabled={!Object.keys(o.colors ?? {}).length}
          onClick={() => window.confirm("Go back to the original envelope colors?") && set({ colors: {} })}>Reset</button>
      }>
        <div className="db-colors">
          {colors.map((k) => {
            const v = o.colors?.[k.key] ?? "";
            const shown = HEX.test(v) ? v : k.def || pal.print;
            return (
              <div key={k.key} className={`db-color-row ${v ? "is-set" : ""}`}>
                <input type="color" value={shown} onChange={(e) => setColor(k.key, e.target.value)} aria-label={k.label} />
                <div>
                  <strong>{k.label}</strong>
                  <small className="db-hint">{k.hint}</small>
                </div>
                <input key={shown} className="db-color-hex" defaultValue={shown} spellCheck={false} maxLength={7} aria-label={`${k.label} hex code`}
                  onChange={(e) => HEX.test(e.target.value.trim()) && setColor(k.key, e.target.value.trim())} />
                <button type="button" className="db-btn db-btn-ghost db-color-reset" disabled={!v} onClick={() => setColor(k.key, "")} title="Back to the original color">Reset</button>
              </div>
            );
          })}
        </div>
        <p className="db-hint op-note">Folds and shadows follow the colors you pick. Pictures keep their own colors.</p>
      </Card>

      <Card title="Wax seal">
        <PhotoPicker label="Seal picture" value={o.seal} enabled={connected} keepPng="alpha" maxEdge={800} library={false}
          onChange={(v) => { set({ seal: v }); show(false); }}
          hint="Best with a transparent background. Remove it for a drawn seal with your monogram, in any color." />
        {o.seal !== defaultWedding.opening.seal && (
          <button type="button" className="db-add" onClick={() => { set({ seal: defaultWedding.opening.seal }); show(false); }}>Use the original seal</button>
        )}
      </Card>
    </>
  );
}

function PatternPicker({ side, o, set, connected, show }: Props & { side: Side }) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, err, run } = useUploader(connected);
  const [lib, setLib] = useState(false);
  const closeLib = useCallback(() => setLib(false), []);
  const fill = o[side];
  const pal = openingPalette(o.colors);
  const c: PatternColors = side === "liner"
    ? { bg: pal.stripe2, main: pal.stripe1, petal: pal.petal, ink: pal.ink }
    : { bg: null, main: pal.print, petal: pal.print, ink: pal.printInk };
  const change = (p: Partial<EnvFill>, more: Partial<Opening> = {}) => { set({ ...more, [side]: { ...fill, ...p } }); show(side === "liner"); };
  const pictures = o.pictures ?? [];
  const usePicture = async (src: string) => {
    const ratio = await ratioOf(src);
    change({ src, ratio, mode: "cover", size: 100 }, { pictures: [...pictures.filter((x) => x.src !== src), { src, ratio }] });
  };
  const removePicture = (src: string) => {
    if (!window.confirm("Remove this picture from your patterns?")) return;
    const def = defaultWedding.opening;
    set({
      pictures: pictures.filter((x) => x.src !== src),
      ...(o.liner.src === src ? { liner: def.liner } : {}), ...(o.paper.src === src ? { paper: def.paper } : {}),
    });
  };
  const isPicture = !!fill.src && !drawnPattern(fill.src);

  return (
    <>
      <div className="op-tiles">
        <button type="button" className="op-tile op-upload" disabled={busy} onClick={() => input.current?.click()}>
          <span className="op-tile-art"><Icon name="plus" size={22} /></span><span>{busy ? "Uploading…" : "Upload image"}</span>
        </button>
        {pictures.map((x) => (
          <div key={x.src} className="op-own">
            <Tile name="Your image" on={fill.src === x.src} onClick={() => change({ src: x.src, ratio: x.ratio, mode: "cover", size: 100 })}><img src={x.src} alt="" loading="lazy" /></Tile>
            <button type="button" className="op-own-x" onClick={() => removePicture(x.src)} aria-label="Remove this picture"><Icon name="close" size={12} /></button>
          </div>
        ))}
        <Tile name="Plain" on={!fill.src} onClick={() => change({ src: "" })}><span className="op-plain" style={{ background: pal.env }} /></Tile>
        <Tile name="Lilies & roses" on={fill.src === LINER_DEFAULT} onClick={() => change({ src: LINER_DEFAULT, ratio: 1, mode: "tile", size: 210 })}><img src={LINER_DEFAULT} alt="" loading="lazy" /></Tile>
        {PATTERNS.map((x) => (
          <Tile key={x.id} name={x.name} on={fill.src === patternSrc(x.id)} onClick={() => change({ src: patternSrc(x.id), size: drawnPattern(fill.src) ? fill.size : 100 })}>
            <Swatch src={patternSrc(x.id)} c={c} paper={side === "liner" ? pal.stripe2 : pal.env} />
          </Tile>
        ))}
      </div>
      <button type="button" className="db-linkbtn op-lib" onClick={() => setLib(true)}>Or use a photo from the library</button>
      <LibraryPicker open={lib} onClose={closeLib} prefer="landscape" current={fill.src} onPick={([src]) => usePicture(src)} />
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) run(async () => usePicture(await uploadFile(f, { keepPng: "alpha", maxEdge: 1400 })));
      }} />
      {err && <small className="db-err">{err}</small>}

      {fill.src && (
        <div className="op-adjust">
          {isPicture && (
            <div className="op-seg" role="group" aria-label="How the picture is used">
              <button type="button" className={fill.mode === "cover" ? "on" : ""} aria-pressed={fill.mode === "cover"} onClick={() => change({ mode: "cover", size: 100 })}>Fill the envelope</button>
              <button type="button" className={fill.mode === "tile" ? "on" : ""} aria-pressed={fill.mode === "tile"} onClick={() => change({ mode: "tile", size: 100 })}>Repeat</button>
            </div>
          )}
          <Slider label={isPicture && fill.mode === "cover" ? "Zoom" : "Size"} value={fill.size} min={isPicture && fill.mode === "cover" ? 100 : FILL_LIMITS.size[0]} max={FILL_LIMITS.size[1]} onChange={(size) => change({ size })} />
          {side === "paper" && <Slider label="Strength" value={fill.strength} min={FILL_LIMITS.strength[0]} max={FILL_LIMITS.strength[1]} onChange={(strength) => change({ strength })} />}
        </div>
      )}
    </>
  );
}

export function Tile({ name, on, onClick, children }: { name: string; on: boolean; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button type="button" className={`op-tile ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick} title={name}>
      <span className="op-tile-art">{children}{on && <i><Icon name="check" size={13} /></i>}</span>
      <span>{name}</span>
    </button>
  );
}

function Swatch({ src, c, paper }: { src: string; c: PatternColors; paper: string }) {
  const id = `sw${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg viewBox="220 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs><FillPattern id={id} fill={{ src, mode: "tile", size: 100, ratio: 1, strength: 100 }} c={c} /></defs>
      <rect x="220" width="160" height="120" fill={paper} /><rect x="220" width="160" height="120" fill={`url(#${id})`} />
    </svg>
  );
}

export function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="op-slider">
      <span className="db-label">{label}</span>
      <input type="range" min={min} max={max} step={5} value={Math.max(min, value)} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{Math.max(min, value)}%</output>
    </label>
  );
}
