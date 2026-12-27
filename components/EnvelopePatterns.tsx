// Patterns for the envelope's inside and outside. Drawn ones are small repeating SVG tiles in the dashboard's colours;
// anything else is a picture (uploaded, or the couple's floral paper).
import type { EnvFill } from "@/lib/opening";

// bg null = see-through, so the envelope's own paper shows (outside)
export type PatternColors = { bg: string | null; main: string; petal: string; ink: string };
type Uses = "stripe1" | "stripe2" | "petal" | "ink"; // the inside colours a pattern shows (dashboard color list)
type Drawn = { id: string; name: string; w: number; h: number; uses: Uses[]; draw: (c: PatternColors) => React.ReactNode };

const Rose = ({ c, at }: { c: PatternColors; at: string }) => (
  <g transform={at} stroke={c.ink} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 9 C 20 8, 27 13, 29 21 C 20 22, 13 18, 12 9 Z M-12 9 C -20 8, -27 13, -29 21 C -20 22, -13 18, -12 9 Z" fill={c.petal} fillOpacity=".45" />
    {[0, 72, 144, 216, 288].map((r) => <path key={r} transform={`rotate(${r})`} d="M0 -2 C -11 -7, -9 -19, 0 -17 C 9 -19, 11 -7, 0 -2 Z" fill={c.petal} />)}
    <circle r="3.4" fill={c.bg ?? c.ink} />
  </g>
);
const Leaf = ({ at, c }: { at: string; c: PatternColors }) => (
  <path transform={at} d="M0 0 C 5 -5, 6 -13, 0 -19 C -6 -13, -5 -5, 0 0 Z" fill={c.petal} />
);
const Heart = ({ at, fill }: { at: string; fill: string }) => (
  <path transform={at} d="M0 8 C -12 0, -10 -9, -4.5 -9 C -2 -9, 0 -7, 0 -5 C 0 -7, 2 -9, 4.5 -9 C 10 -9, 12 0, 0 8 Z" fill={fill} />
);

export const PATTERNS: Drawn[] = [
  { id: "stripes", name: "Stripes", w: 40, h: 40, uses: ["stripe1", "stripe2"], draw: (c) => <rect x="10" width="20" height="40" fill={c.main} /> },
  { id: "pinstripe", name: "Pinstripe", w: 24, h: 24, uses: ["stripe1", "stripe2"], draw: (c) => <path d="M9 0V24M15 0V24" stroke={c.main} strokeWidth="1.8" /> },
  { id: "gingham", name: "Gingham", w: 40, h: 40, uses: ["stripe1", "stripe2"],
    draw: (c) => <g fill={c.main} fillOpacity=".5"><rect x="10" width="20" height="40" /><rect y="10" width="40" height="20" /></g> },
  { id: "dots", name: "Dots", w: 36, h: 36, uses: ["stripe1", "stripe2"],
    draw: (c) => <g fill={c.main}><circle cx="18" cy="18" r="5" /><circle r="5" /><circle cx="36" r="5" /><circle cy="36" r="5" /><circle cx="36" cy="36" r="5" /></g> },
  { id: "trellis", name: "Trellis", w: 48, h: 60, uses: ["stripe1", "stripe2", "petal"],
    draw: (c) => <><path d="M0 0 L48 60 M48 0 L0 60" stroke={c.main} strokeWidth="2.4" /><circle cx="24" cy="30" r="4" fill={c.petal} /><g fill={c.petal}><circle r="4" /><circle cx="48" r="4" /><circle cy="60" r="4" /><circle cx="48" cy="60" r="4" /></g></> },
  { id: "scallops", name: "Scallops", w: 48, h: 48, uses: ["stripe1", "stripe2"],
    draw: (c) => <g fill="none" stroke={c.main} strokeWidth="2.2">
      {[24, 16, 8].map((r) => <path key={r} d={`M${24 - r} 24 a${r} ${r} 0 0 1 ${r * 2} 0 M${-r} 48 a${r} ${r} 0 0 1 ${r * 2} 0 M${48 - r} 48 a${r} ${r} 0 0 1 ${r * 2} 0`} />)}
    </g> },
  { id: "leaves", name: "Leaves", w: 70, h: 80, uses: ["stripe2", "petal", "ink"],
    draw: (c) => <>{["translate(18 40)", "translate(53 80)", "translate(53 0)"].map((t) => (
      <g key={t} transform={t}>
        <path d="M0 34 V-28" stroke={c.ink} strokeWidth="1.2" />
        {[24, 8, -8].map((y) => <g key={y}><Leaf c={c} at={`translate(0 ${y}) rotate(52) scale(.8)`} /><Leaf c={c} at={`translate(0 ${y}) rotate(-52) scale(.8)`} /></g>)}
        <Leaf c={c} at="translate(0 -18) scale(.8)" />
      </g>
    ))}</> },
  { id: "flowers", name: "Flowers", w: 100, h: 100, uses: ["stripe2", "petal", "ink"],
    draw: (c) => <><Rose c={c} at="translate(29 25)" /><Rose c={c} at="translate(71 73) rotate(18)" />
      <g fill={c.ink} fillOpacity=".55"><circle cx="78" cy="20" r="2.2" /><circle cx="84" cy="27" r="1.6" /><circle cx="22" cy="74" r="2.2" /><circle cx="16" cy="67" r="1.6" /></g></> },
  { id: "hearts", name: "Hearts", w: 52, h: 52, uses: ["stripe2", "petal"],
    draw: (c) => <><Heart at="translate(13 14)" fill={c.petal} /><Heart at="translate(39 40)" fill={c.petal} /></> },
];

const PREFIX = "pattern:";
export const patternSrc = (id: string) => PREFIX + id;
export const drawnPattern = (src: string) => (src.startsWith(PREFIX) ? PATTERNS.find((x) => x.id === src.slice(PREFIX.length)) : undefined);

/** The SVG <pattern> for a fill, in the envelope's 600 × 414 drawing. Nothing for plain paper. */
export function FillPattern({ id, fill, c }: { id: string; fill: EnvFill; c: PatternColors }) {
  const k = fill.size / 100;
  const art = drawnPattern(fill.src);
  if (art) return ( // centred on the envelope
    <pattern id={id} width={art.w} height={art.h} patternUnits="userSpaceOnUse" patternTransform={`translate(300 0) scale(${k}) translate(${-art.w / 2} 0)`}>
      {c.bg && <rect width={art.w} height={art.h} fill={c.bg} />}
      {art.draw(c)}
    </pattern>
  );
  if (!fill.src || fill.src.startsWith(PREFIX)) return null;
  if (fill.mode === "tile") {
    const w = 180 * k, h = w * fill.ratio;
    return (
      <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={`translate(${300 - w / 2} 0)`}>
        <image href={fill.src} width={w} height={h} preserveAspectRatio="none" />
      </pattern>
    );
  }
  const z = Math.max(1, k); // filling: never smaller than the envelope
  return (
    <pattern id={id} width="600" height="414" patternUnits="userSpaceOnUse">
      <image href={fill.src} x={300 - 300 * z} y={207 - 207 * z} width={600 * z} height={414 * z} preserveAspectRatio="xMidYMid slice" />
    </pattern>
  );
}
