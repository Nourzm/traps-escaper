// Paints the room backdrops as SVG files in src/client/scenes.
// Run: node tools/paint-scenes.mjs
// Everything is drawn from shapes here, so the art is ours and stays small.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = join(import.meta.dirname, '..', 'src', 'client', 'scenes');
mkdirSync(out, { recursive: true });

// A fixed seed, so repainting gives the same pictures.
let seed = 7;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const between = (a, b) => a + rand() * (b - a);
const n = (x) => Math.round(x * 10) / 10;

const svg = (w, h, body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
  (defs ? `<defs>${defs}</defs>` : '') +
  body +
  '</svg>\n';

const save = (name, text) => {
  writeFileSync(join(out, name), text);
  console.log(`${name}: ${text.length} bytes`);
};

/* ---------- Stone wall: carved blocks with light from above ---------- */
{
  const W = 240;
  const H = 180;
  const rows = [
    [0, 78, 160],
    [-40, 40, 120, 200],
    [0, 100, 160],
  ];
  const widths = [
    [78, 78, 78],
    [78, 78, 78, 78],
    [98, 58, 78],
  ];
  let body = '';
  rows.forEach((starts, r) => {
    const y = r * 60 + 1;
    starts.forEach((x0, i) => {
      const w = widths[r][i];
      // Draw a block twice if it wraps, so the tile repeats seamlessly.
      for (const shift of x0 < 0 ? [0, W] : x0 + w > W ? [0, -W] : [0]) {
        const x = x0 + shift + 1;
        const h = 57;
        const j = () => n(between(-1.2, 1.2));
        const shade = rand() < 0.5 ? `rgba(255,240,215,${n(between(0.015, 0.06) * 100) / 100})` : `rgba(0,0,0,${n(between(0.05, 0.2) * 100) / 100})`;
        const d = `M${x + j()} ${y + j()}H${x + w + j()}V${y + h + j()}H${x + j()}Z`;
        body += `<path d="${d}" fill="${shade}"/>`;
        body += `<path d="M${x + 1} ${y + h - 2}V${y + 1.5}H${x + w - 2}" stroke="rgba(255,236,205,.13)" stroke-width="2" fill="none"/>`;
        body += `<path d="M${x + w - 1} ${y + 2}V${y + h - 1}H${x + 2}" stroke="rgba(0,0,0,.55)" stroke-width="2.5" fill="none"/>`;
        // Chips and cracks on some blocks.
        if (rand() < 0.45) {
          const cx = x + between(12, w - 12);
          const cy = y + between(10, h - 10);
          body += `<path d="M${n(cx)} ${n(cy)}l${n(between(-9, 9))} ${n(between(4, 10))}l${n(between(-6, 6))} ${n(between(5, 11))}" stroke="rgba(0,0,0,.45)" stroke-width="1.2" fill="none"/>`;
        }
        if (rand() < 0.35) {
          body += `<circle cx="${n(x + between(8, w - 8))}" cy="${n(y + between(8, h - 8))}" r="${n(between(1.2, 2.6))}" fill="rgba(0,0,0,.35)"/>`;
        }
      }
    });
  });
  save('wall.svg', svg(W, H, body));
}

/* ---------- A fluted column, for the temple, treasury and marble hall ---------- */
{
  const defs =
    '<linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#1d1915"/><stop offset=".35" stop-color="#8d8172"/><stop offset=".55" stop-color="#b3a692"/><stop offset="1" stop-color="#2a241e"/></linearGradient>' +
    '<linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>';
  let body = '';
  body += '<path d="M2 0h66v10H2zM8 10h54l-4 10H12zM4 20h62v8H4z" fill="url(#s)"/>';
  body += '<path d="M14 28h42v744H14z" fill="url(#s)"/>';
  for (let x = 18; x < 56; x += 6) body += `<path d="M${x} 32v736" stroke="url(#f)" stroke-width="3"/>`;
  body += '<path d="M4 772h62v8H4zM8 780h54l4 10H4zM0 790h70v10H0z" fill="url(#s)"/>';
  body += '<path d="M2 10h66M4 28h62M4 772h62M0 790h70" stroke="#000" stroke-opacity=".45"/>';
  // Wear and a crack.
  body += '<path d="M40 300l-5 22 4 14-6 30M22 610l6 18-3 20" stroke="#000" stroke-opacity=".4" stroke-width="1.4" fill="none"/>';
  save('column.svg', svg(70, 800, body, defs));
}

/* ---------- Hanging vines for the forest maze ---------- */
{
  const W = 400;
  const H = 300;
  let body = '';
  for (let k = 0; k < 9; k++) {
    const x = n(between(0, W));
    const len = between(90, 280);
    const sway = between(-26, 26);
    const d = `M${x} -4C${n(x + sway)} ${n(len * 0.35)} ${n(x - sway)} ${n(len * 0.7)} ${n(x + sway / 2)} ${n(len)}`;
    body += `<path d="${d}" stroke="#2f4a22" stroke-width="${n(between(2, 3.5))}" fill="none" stroke-linecap="round"/>`;
    // Leaves along the vine.
    for (let t = 0.1; t < 1; t += between(0.08, 0.16)) {
      const lx = x + sway * Math.sin(t * Math.PI * 2) * 0.6;
      const ly = len * t;
      const side = rand() < 0.5 ? -1 : 1;
      const rot = n(side * between(25, 60));
      const g = rand() < 0.5 ? '#4f7a33' : '#3d6428';
      body += `<ellipse cx="${n(lx + side * 5)}" cy="${n(ly)}" rx="7" ry="3.4" fill="${g}" transform="rotate(${rot} ${n(lx + side * 5)} ${n(ly)})"/>`;
      body += `<path d="M${n(lx)} ${n(ly)}l${side * 9} ${n(between(-3, 3))}" stroke="#6f9a45" stroke-opacity=".5" stroke-width=".8"/>`;
    }
  }
  // Moss along the top edge.
  body +=`<path d="M0 0H${W}V8${Array.from({ length: 20 }, (_, i) => `Q${W - i * 20 - 10} ${n(between(10, 22))} ${W - i * 20 - 20} ${n(between(5, 11))}`).join('')}Z" fill="#2c4420"/>`;
  save('vines.svg', svg(W, H, body));
}

/* ---------- Lava glowing through floor cracks ---------- */
{
  const W = 400;
  const H = 220;
  const defs =
    '<filter id="g" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>' +
    '<linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a1a" stop-opacity="0"/><stop offset=".55" stop-color="#ff5a14" stop-opacity=".35"/><stop offset="1" stop-color="#ffb347" stop-opacity=".75"/></linearGradient>';
  let cracks = '';
  for (let k = 0; k < 7; k++) {
    let x = between(0, W);
    let y = H;
    let d = `M${n(x)} ${y}`;
    const steps = Math.floor(between(4, 8));
    for (let s = 0; s < steps; s++) {
      x += between(-26, 26);
      y -= between(12, 28);
      d += `L${n(x)} ${n(y)}`;
    }
    cracks += `<path d="${d}"/>`;
  }
  let body = `<rect y="${H - 90}" width="${W}" height="90" fill="url(#l)"/>`;
  body += `<g stroke="#ff5a14" stroke-width="7" fill="none" filter="url(#g)" opacity=".85">${cracks}</g>`;
  body += `<g stroke="#ffd27a" stroke-width="1.6" fill="none">${cracks}</g>`;
  for (let k = 0; k < 14; k++) {
    body += `<circle cx="${n(between(0, W))}" cy="${n(between(40, H - 20))}" r="${n(between(0.8, 2))}" fill="#ffc46b" opacity="${n(between(0.4, 0.9))}"/>`;
  }
  save('lava.svg', svg(W, H, body, defs));
}

/* ---------- Cobwebs for the crypt corners ---------- */
for (const side of ['l', 'r']) {
  const S = 130;
  let body = '';
  const spokes = [0, 14, 30, 47, 63, 78, 90].map((a) => (a * Math.PI) / 180);
  for (const a of spokes) body += `<path d="M0 0L${n(Math.cos(a) * S)} ${n(Math.sin(a) * S)}"/>`;
  for (let r = 18; r < S; r += between(14, 22)) {
    let d = '';
    spokes.forEach((a, i) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) d += `M${n(x)} ${n(y)}`;
      else {
        const m = (a + spokes[i - 1]) / 2;
        const sag = r * 0.82;
        d += `Q${n(Math.cos(m) * sag)} ${n(Math.sin(m) * sag)} ${n(x)} ${n(y)}`;
      }
    });
    body += `<path d="${d}"/>`;
  }
  const flip = side === 'r' ? ` transform="translate(${S} 0) scale(-1 1)"` : '';
  save(
    `cobweb-${side}.svg`,
    svg(S, S, `<g stroke="#c9d3e6" stroke-opacity=".22" stroke-width=".9" fill="none"${flip}>${body}</g>`)
  );
}

/* ---------- A heap of treasure for the treasury ---------- */
{
  const W = 400;
  const H = 140;
  const defs =
    '<radialGradient id="c" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#e8b93c"/><stop offset="1" stop-color="#8a5a12"/></radialGradient>';
  let body = '';
  for (const [cx, w, h] of [
    [40, 120, 50],
    [330, 150, 62],
    [200, 90, 26],
  ]) {
    body += `<ellipse cx="${cx}" cy="${H}" rx="${w / 2}" ry="${h}" fill="#5a3c0e" opacity=".55"/>`;
    for (let k = 0; k < w / 3; k++) {
      const a = between(Math.PI, 2 * Math.PI);
      const r = Math.sqrt(rand());
      const x = cx + Math.cos(a) * (w / 2) * r;
      const y = H + Math.sin(a) * h * r;
      body += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="6" ry="${n(between(2.2, 4.5))}" fill="url(#c)" stroke="#6b430c" stroke-width=".6" transform="rotate(${n(between(-25, 25))} ${n(x)} ${n(y)})"/>`;
    }
  }
  for (let k = 0; k < 6; k++) {
    const x = n(between(10, W - 10));
    const y = n(between(H - 60, H - 10));
    body += `<path d="M${x} ${n(y - 5)}l1.2 3.8 3.8 1.2-3.8 1.2-1.2 3.8-1.2-3.8-3.8-1.2 3.8-1.2z" fill="#fff6d0" opacity=".85"/>`;
  }
  save('treasure.svg', svg(W, H, body, defs));
}

/* ---------- A circle of glowing runes for the hall of trappers ---------- */
{
  const S = 420;
  const c = S / 2;
  const defs = '<filter id="g"><feGaussianBlur stdDeviation="3"/></filter>';
  let ring = `<circle cx="${c}" cy="${c}" r="190"/><circle cx="${c}" cy="${c}" r="168"/><circle cx="${c}" cy="${c}" r="70"/>`;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const b = ((k + 2) / 6) * Math.PI * 2;
    ring += `<path d="M${n(c + Math.cos(a) * 168)} ${n(c + Math.sin(a) * 168)}L${n(c + Math.cos(b) * 168)} ${n(c + Math.sin(b) * 168)}"/>`;
  }
  // Made-up glyphs between the two outer rings.
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const x = c + Math.cos(a) * 179;
    const y = c + Math.sin(a) * 179;
    const deg = n((a * 180) / Math.PI + 90);
    const g = [
      'M-4 -5v10M-4 0h7',
      'M-4 5l4-10 4 10',
      'M-4 -5h8l-8 10h8',
      'M0 -5v10M-4 -2l8 4',
      'M-4 -5l8 10M4 -5l-8 10',
      'M-4 5v-10l8 5-8 5',
    ][k % 6];
    ring += `<path d="${g}" transform="translate(${n(x)} ${n(y)}) rotate(${deg})"/>`;
  }
  const body =
    `<g stroke="#a46bff" stroke-width="5" fill="none" filter="url(#g)" opacity=".5">${ring}</g>` +
    `<g stroke="#d9c2ff" stroke-width="1.4" fill="none" opacity=".55">${ring}</g>`;
  save('runes.svg', svg(S, S, body, defs));
}
