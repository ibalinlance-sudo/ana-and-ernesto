// Builds every image the site uses from the client's originals. Run: pnpm images
//  • photos: public/images/portrait (mobile) + public/images/landscape (desktop) → small WebP files in public/images
//  • brand: gold monogram and couple-name lettering, wax seal, corner flowers, ivory paper background, link preview
//  • icons: favicon.ico, app/icon.png, app/apple-icon.png, public/icon-192.png / icon-512.png (from the monogram)
// Edit MAP and THUMBS to change which photo goes where.
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const find = (dir, n) => {
  for (const ext of EXTS) {
    const file = `${dir}/couples (${n}).${ext}`;
    if (fs.existsSync(file)) return file;
  }
  console.error(`Missing photo: ${dir}/couples (${n}).{${EXTS.join(',')}}`);
  process.exit(1);
};
const M = (n) => find('public/images/portrait', n);
const D = (n) => find('public/images/landscape', n);
const log = (f) => console.log(f, Math.round(fs.statSync(f).size / 1024) + 'K');

// name -> { m: mobile (portrait) source, d: desktop (landscape) source }
// Couple together: L1 L2 L3 L5 L7 L11 L14 L15 · P11 P15 P16 P25 P26. Ana: L4 L6 L8 L13 L16 · P1 P3–P5 P7 P9 P12–P14 P17 P19–P21 P27.
// Ernesto: L9 L10 L12 · P2 P6 P8 P10 P18 P22–P24.
const MAP = {
  hero:      { m: M(16), d: D(1) },
  savedate:  { m: M(11), d: D(3) },
  ceremony:  { d: D(7) },
  reception: { d: D(2) },
  dresscode: { m: M(25), d: D(5) },
  entourage: { m: M(26), d: D(15) },
  rsvp:      { m: M(15), d: D(2) },
  thanks:    { m: M(26), d: D(11) },
  card:      { d: D(1) },
  g1: { m: M(26) }, g2: { d: D(3) }, g3: { m: M(13) }, g4: { d: D(5) },
  g5: { m: M(10) }, g6: { d: D(15) }, g7: { m: M(21) }, g8: { d: D(1) },
  g9: { m: M(22) }, g10: { d: D(12) }, g11: { m: M(20) }, g12: { d: D(14) },
};

const out = 'public/images';
fs.mkdirSync(out, { recursive: true });

for (const [name, src] of Object.entries(MAP)) {
  for (const [kind, file] of Object.entries(src)) {
    const width = kind === 'm' ? 1080 : 2000;
    const dest = path.join(out, `${name}-${kind}.webp`);
    await sharp(file).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toFile(dest);
    log(dest);
  }
}

// Small prints for the opening-screen collage (c1..c12); 1, 3, 5, 7, 8, 10 and 12 are upright polaroids
const THUMBS = [M(17), D(3), M(10), D(1), M(15), D(5), M(21), M(8), D(15), M(5), D(7), M(26)];
for (const [i, file] of THUMBS.entries()) {
  const dest = path.join(out, `c${i + 1}.webp`);
  await sharp(file).rotate().resize({ width: 520, withoutEnlargement: true }).webp({ quality: 70 }).toFile(dest);
  log(dest);
}

// ───────── brand artwork ─────────
const dec = 'public/decoration', mono = 'public/monogram';
const webp = async (src, dest, width, quality = 80, trim = false) => {
  if (typeof src === 'string' && !fs.existsSync(src)) return console.warn(`Skipped ${dest}: source missing (${src})`);
  let img = sharp(src);
  if (trim) img = sharp(await img.trim().toBuffer());
  await img.resize({ width, withoutEnlargement: true }).webp({ quality, alphaQuality: 90 }).toFile(dest);
  log(dest);
};

// The flower cut-outs carry a faint leftover haze where their background was removed: drop it, or it shows as a pale box.
const clean = async (src) => {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < 48 ? 0 : Math.round(((data[i] - 48) / 207) * 255);
  return sharp(data, { raw: info }).png().toBuffer();
};
for (const c of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
  if (fs.existsSync(`${dec}/${c}.png`)) await webp(await clean(`${dec}/${c}.png`), `${dec}/${c}.webp`, 760, 82, true);
}

// ivory paper with soft champagne light, behind the light sections
fs.mkdirSync('public/images/details', { recursive: true });
const glow = (x, y, r, color, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity="${o}"/>`;
const paper = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800"><defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="110"/></filter></defs>
<rect width="1200" height="1800" fill="#fbf4e9"/><g filter="url(#b)">${glow(120, 160, 300, '#ecd3ae', 0.5)}${glow(1090, 420, 280, '#f3dfb4', 0.5)}${glow(600, 860, 420, '#fffdf8', 0.9)}${glow(80, 1240, 260, '#efdcc0', 0.5)}${glow(1080, 1620, 340, '#ead0a8', 0.5)}</g></svg>`;
await sharp(Buffer.from(paper)).webp({ quality: 82 }).toFile('public/images/details/background.webp');
log('public/images/details/background.webp');

// the pattern inside the envelope
const wallpaper = 'public/images/details/Elegant Cream and Gold Floral Wallpaper.png';
if (fs.existsSync(wallpaper)) await webp(wallpaper, 'public/images/details/envelope-liner.webp', 800, 82);

// The couple's lettering and monogram are supplied in black: painted antique gold (and ivory, for dark photos) through their own alpha.
const paint = async (src, dest, width, stops, format) => {
  if (!fs.existsSync(src)) return console.warn(`Skipped ${dest}: source missing (${src})`);
  const art = await sharp(await sharp(src).trim().toBuffer()).resize({ width, withoutEnlargement: true }).ensureAlpha().png().toBuffer();
  const { width: w, height: h } = await sharp(art).metadata();
  const fill = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><linearGradient id="g" x1="0" y1="0" x2="1" y2=".35">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
  const img = sharp(Buffer.from(fill)).composite([{ input: art, blend: 'dest-in' }]);
  await (format === 'png' ? img.png({ compressionLevel: 9 }) : img.webp({ quality: 90, alphaQuality: 95 })).toFile(dest);
  log(dest);
};
const GOLD = ['#8a5f1c', '#b07d2b', '#8f6420', '#b88632', '#8a5f1c'], IVORY = ['#fffaf0', '#f6e3bb', '#fffaf0'];
await paint(`${mono}/couples name.png`, `${mono}/couple-name.webp`, 1400, GOLD);
await paint(`${mono}/couples name.png`, `${mono}/couple-name-light.webp`, 1400, IVORY);
await paint(`${mono}/monogram.png`, `${mono}/monogram-web.png`, 640, GOLD, 'png');
await webp(`${mono}/seal.png`, `${mono}/seal.webp`, 560, 88, true);
const monoTrim = await sharp(`${mono}/monogram-web.png`).toBuffer();

// link preview at the size Messenger, Viber and WhatsApp ask for (the PNG is over WhatsApp's limit)
if (fs.existsSync('public/og/LinkPreview.png')) {
  await sharp('public/og/LinkPreview.png').resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og/ana-ernesto-preview.jpg');
  log('public/og/ana-ernesto-preview.jpg');
}

// ───────── icons: brown monogram on parchment ─────────
const BLUSH = '#f4ebdb';
const icon = async (size, pad) => {
  const inner = Math.round(size * (1 - pad * 2));
  const m = await sharp(monoTrim).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BLUSH } }).composite([{ input: m, gravity: 'center' }]).png().toBuffer();
};
const save = (buf, f) => { fs.writeFileSync(f, buf); log(f); };
save(await icon(192, 0.2), 'public/icon-192.png'); // maskable: keep the art inside the safe zone
save(await icon(512, 0.2), 'public/icon-512.png');
save(await icon(512, 0.1), 'app/icon.png');
save(await icon(180, 0.14), 'app/apple-icon.png');
{ // favicon.ico holding 16/32/48 PNGs
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(sizes.map((s) => icon(s, 0.04)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  save(Buffer.concat([head, ...pngs]), 'app/favicon.ico');
}
