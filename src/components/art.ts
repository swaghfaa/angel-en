/**
 * Ilustrasi vektor: kastil, taman, dan siluet. Dibuat sebagai teks SVG supaya mudah dirangkai.
 * Hanya `photo` yang berasal dari konfigurasi, dan nilainya selalu dibersihkan sebelum dipakai.
 */
const f1 = (n: number) => n.toFixed(1);

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const safeHref = (v: string) => String(v || "").replace(/["'<>\s]/g, (c) => encodeURIComponent(c));

function flower(x: number, y: number, r: number, col: string) {
  let p = "";
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 * Math.PI) / 180;
    p += `<circle cx="${f1(x + Math.cos(a) * r * 0.9)}" cy="${f1(y + Math.sin(a) * r * 0.9)}" r="${f1(r * 0.75)}" fill="${col}"/>`;
  }
  return p + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.5)}" fill="#e3c783"/>`;
}

type Tw = [number, number, number, number]; // cx, lebar, y puncak badan, tinggi atap

function towers(base: number, spec: Tw[], flat: boolean, p: string) {
  let s = "";
  spec.forEach(([cx, w, top, rh]) => {
    const x = cx - w / 2;
    const rw = w + 10;
    const ry = top - 4;
    const roof = `M${f1(cx - rw / 2 + 2)} ${ry} Q${f1(cx - rw / 2 + 4)} ${f1(ry - rh * 0.6)} ${cx} ${ry - rh} Q${f1(cx + rw / 2 - 4)} ${f1(ry - rh * 0.6)} ${f1(cx + rw / 2 - 2)} ${ry} Z`;
    if (flat) {
      s += `<rect x="${x}" y="${top}" width="${w}" height="${base - top}" fill="#111a44"/>`;
      s += `<path d="${roof}" fill="#111a44"/>`;
      s += `<rect x="${cx - 1}" y="${top + 10}" width="2" height="5" fill="#e3c783" opacity=".85"/>`;
      if (rh > 30) s += `<rect x="${cx - 1}" y="${top + 30}" width="2" height="5" fill="#e3c783" opacity=".7"/>`;
    } else {
      s += `<rect x="${x}" y="${top}" width="${w}" height="${base - top}" fill="url(#bd${p})" stroke="#c4d1e8" stroke-width=".6"/>`;
      s += `<rect x="${x - 3}" y="${top - 4}" width="${w + 6}" height="5" fill="#eef2fa" stroke="#c4d1e8" stroke-width=".5"/>`;
      s += `<path d="${roof}" fill="url(#rf${p})"/>`;
      s += `<line x1="${f1(cx - rw / 2 + 2)}" y1="${ry}" x2="${f1(cx + rw / 2 - 2)}" y2="${ry}" stroke="url(#gd${p})" stroke-width="1.6"/>`;
      s += `<line x1="${cx}" y1="${ry - rh}" x2="${cx}" y2="${ry - rh - 9}" stroke="#c9a45c" stroke-width="1"/><circle cx="${cx}" cy="${ry - rh - 10}" r="1.8" fill="#e3c783"/>`;
      s += `<path d="M${cx} ${ry - rh - 9} l12 3.5 l-12 3.5z" fill="#2b3f87"/>`;
      for (let wy = top + 16; wy < Math.min(base - 30, top + 120); wy += 46) {
        s += `<path d="M${cx - 3} ${wy + 11} v-8 a3 3 0 0 1 6 0 v8 z" fill="#5a73b8"/>`;
      }
    }
  });
  return s;
}

function spark(x: number, y: number, r: number, d: number) {
  return `<path class="sp" style="--d:${d}s" transform="translate(${x} ${y})" d="M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z" fill="#e8c877"/>`;
}
function heart(x: number, y: number, s: number, c: string) {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 3C-6 -2 -4 -7 0 -4C4 -7 6 -2 0 3Z" fill="${c}"/>`;
}
function sparkles() {
  const pts: [number, number, number, number][] = [
    [28, 170, 6, 0],
    [294, 180, 7, 1.2],
    [262, 150, 4, 2.4],
    [58, 152, 4, 0.6],
    [16, 262, 4, 1.8],
    [306, 268, 5, 3],
    [108, 196, 3, 2],
    [214, 190, 3, 0.9],
  ];
  const r = rng(71);
  for (let i = 0; i < 14; i++) {
    const x = i % 2 ? 340 + r() * 760 : -780 + r() * 760;
    pts.push([x, 140 + r() * 150, 3 + r() * 3, r() * 4]);
  }
  return pts.map((a) => spark(a[0], a[1], a[2], a[3])).join("") + heart(54, 430, 1.5, "#eec9d1") + heart(268, 440, 1.2, "#e8c877") + heart(262, 486, 0.9, "#eec9d1");
}

/** Dunia sampul digambar dari x = -800 sampai 1120 supaya layar lebar tidak melihat tepi gambar; layar HP hanya melihat bagian tengah (0 sampai 320). */
const WX0 = -800;
const WX1 = 1120;

function wingTowers(): Tw[] {
  const out: Tw[] = [];
  for (let i = 1; i <= 17; i++) {
    const top = Math.min(384, 336 + (i % 2) * 8 + i * 3);
    out.push([14 - 46 * i, 30, top, 26], [306 + 46 * i, 30, top, 26]);
  }
  return out;
}

function farHills(seed: number, x0: number, x1: number, yStart: number, yEnd: number, amp: number, bottom: number) {
  const r = rng(seed);
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 52));
  let d = `M${x0} ${yStart}`;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    d += `L${f1(x0 + (x1 - x0) * t)} ${f1(yStart + (yEnd - yStart) * t - r() * amp)}`;
  }
  return d + `L${x1} ${yEnd}V${bottom}H${x0}Z`;
}

function wideClouds() {
  const r = rng(31);
  let s = "";
  for (let i = 0; i < 12; i++) {
    const x = WX0 + 40 + r() * (WX1 - WX0 - 80);
    if (x > -40 && x < 360) continue;
    const y = 150 + r() * 130;
    const w = 24 + r() * 16;
    s += `<g class="cl${i % 2 ? " b" : ""}" opacity="${f1(0.6 + r() * 0.2)}"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w)}" ry="9" fill="#fff"/><ellipse cx="${f1(x + w * 0.6)}" cy="${f1(y - 6)}" rx="${f1(w * 0.6)}" ry="8" fill="#fff"/><ellipse cx="${f1(x - w * 0.5)}" cy="${f1(y - 5)}" rx="${f1(w * 0.5)}" ry="7" fill="#fff"/></g>`;
  }
  return s;
}

function wideGarden() {
  const r = rng(47);
  let s = "";
  // semak bulat dan kerucut di taman kiri dan kanan
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? -30 - r() * 760 : 350 + r() * 760;
    const y = 430 + r() * 200;
    const rr = 8 + (y - 400) * 0.055;
    s += `<ellipse cx="${f1(x)}" cy="${f1(y + rr * 0.85)}" rx="${f1(rr * 0.9)}" ry="${f1(rr * 0.28)}" fill="#16234f" opacity=".12"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="#86a3c4"/><circle cx="${f1(x - rr * 0.3)}" cy="${f1(y - rr * 0.3)}" r="${f1(rr * 0.55)}" fill="#a3bcd6" opacity=".85"/>`;
  }
  return s;
}

/** Sampul: kastil, taman, jalan setapak, dan pasangan berdiri di depannya. Kanvas 320 x 680. */
export function coverSvg(p: string, photo: string, label: string): string {
  const r = rng(11);
  const base = 400;
  const merlons = (y: number) =>
    Array.from({ length: 138 }, (_, i) => `<rect x="${(i - 58) * 14 - 2}" y="${y}" width="8" height="8" fill="#eef2fa" stroke="#c4d1e8" stroke-width=".5"/>`).join("");
  const wall = `<rect x="${WX0}" y="346" width="${WX1 - WX0}" height="${base - 346}" fill="url(#bd${p})"/>` + merlons(339);
  const castle =
    towers(base, wingTowers(), false, p) +
    towers(base, [[14, 30, 334, 30], [306, 30, 334, 30], [52, 32, 308, 36], [268, 32, 308, 36]], false, p) +
    wall +
    towers(base, [[88, 28, 286, 40], [232, 28, 286, 40], [120, 30, 262, 46], [200, 30, 262, 46], [160, 60, 238, 62]], false, p);
  const topi = (x: number) =>
    `<path d="M${x} 368L${x + 14} 418H${x - 14}Z" fill="#8fb0c8"/><path d="M${x} 368L${x + 14} 418H${x + 2}Z" fill="#7a9db8" opacity=".6"/><rect x="${x - 2}" y="418" width="4" height="8" fill="#a8895a"/><rect x="${x - 9}" y="426" width="18" height="9" rx="2" fill="#e6d6b4" stroke="#c9a45c" stroke-width=".6"/>`;
  let bl = "";
  [432, 486, 548, 620].forEach((y) => {
    const e = (y - 400) * 0.342;
    const rr = 8 + (y - 400) * 0.055;
    const xl = 150 - e - rr - 5;
    const xr = 170 + e + rr + 5;
    [xl, xr].forEach((x) => {
      bl += `<ellipse cx="${f1(x)}" cy="${f1(y + rr * 0.85)}" rx="${f1(rr * 0.9)}" ry="${f1(rr * 0.28)}" fill="#16234f" opacity=".12"/><circle cx="${f1(x)}" cy="${y}" r="${f1(rr)}" fill="#86a3c4"/><circle cx="${f1(x - rr * 0.3)}" cy="${f1(y - rr * 0.3)}" r="${f1(rr * 0.55)}" fill="#a3bcd6" opacity=".85"/>`;
    });
  });
  let hd = `<rect x="${WX0}" y="662" width="${WX1 - WX0}" height="18" fill="#86a3c4"/>`;
  for (let i = -18; i < 26; i++) hd += `<ellipse cx="${i * 46 + 10}" cy="${658 + (i % 2) * 4}" rx="36" ry="20" fill="${i % 2 ? "#93afcd" : "#9db8d4"}"/>`;
  for (let i = -16; i < 24; i++) hd += `<ellipse cx="${i * 50 + 4}" cy="676" rx="40" ry="18" fill="#86a3c4"/>`;
  const pick = () => {
    const v = r();
    return v > 0.62 ? "#eec9d1" : v > 0.3 ? "#fbf7f0" : "#f4dfa8";
  };
  let fl = "";
  for (let k = 0; k < 26; k++) fl += flower(4 + r() * 312, 642 + r() * 34, 3 + r() * 2, pick());
  const rf = rng(23);
  for (let k = 0; k < 120; k++) {
    const x = rf() < 0.5 ? -800 + rf() * 800 : 320 + rf() * 800;
    fl += flower(x, 642 + rf() * 34, 3 + rf() * 2, pick());
  }
  const img = photo
    ? `<image href="${safeHref(photo)}" x="76" y="322" width="168" height="290" preserveAspectRatio="xMidYMax meet" style="filter:drop-shadow(0 2px 4px rgba(22,35,79,.2))"/>`
    : "";
  const lab = label.replace(/[<>"&]/g, "");
  return `<svg class="cv" viewBox="${WX0} 0 ${WX1 - WX0} 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${lab}">
<defs>
<linearGradient id="sk${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8aa5dc"/><stop offset=".42" stop-color="#c3d3ee"/><stop offset="1" stop-color="#eaf0fa"/></linearGradient>
<radialGradient id="gl${p}"><stop offset="0" stop-color="#fff6dc" stop-opacity=".85"/><stop offset=".5" stop-color="#fff6dc" stop-opacity=".25"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
<linearGradient id="bd${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5fc"/><stop offset="1" stop-color="#bccbe8"/></linearGradient>
<linearGradient id="rf${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4560b6"/><stop offset="1" stop-color="#1f2f72"/></linearGradient>
<linearGradient id="gd${p}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b08a42"/><stop offset=".5" stop-color="#f0dca3"/><stop offset="1" stop-color="#b08a42"/></linearGradient>
<linearGradient id="gr${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c1d8"/><stop offset="1" stop-color="#dbe6f2"/></linearGradient>
<linearGradient id="pt${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e6cf"/><stop offset="1" stop-color="#e3d2ad"/></linearGradient>
</defs>
<rect x="${WX0}" width="${WX1 - WX0}" height="680" fill="url(#sk${p})"/>
<g transform="translate(0 -24)">
<g class="ly l-glow"><circle cx="160" cy="240" r="185" fill="url(#gl${p})"/></g>
<g class="cl" opacity=".8"><ellipse cx="62" cy="186" rx="34" ry="9" fill="#fff"/><ellipse cx="86" cy="180" rx="22" ry="8" fill="#fff"/><ellipse cx="44" cy="181" rx="18" ry="7" fill="#fff"/></g>
<g class="cl b" opacity=".75"><ellipse cx="258" cy="214" rx="36" ry="9" fill="#fff"/><ellipse cx="240" cy="208" rx="20" ry="8" fill="#fff"/><ellipse cx="282" cy="209" rx="18" ry="7" fill="#fff"/></g>
<g class="ly l-clouds">${wideClouds()}</g>
<g class="ly l-far"><path d="M0 330L42 282L84 318L132 270L182 318L232 276L282 316L320 290V420H0Z" fill="#bccbe6" opacity=".65"/>
<path d="M0 352L58 310L112 342L172 300L240 344L290 318L320 336V420H0Z" fill="#a9bde0" opacity=".75"/>
<path d="${farHills(5, WX0, 0, 300, 330, 44, 420)}" fill="#bccbe6" opacity=".65"/><path d="${farHills(6, 320, WX1, 290, 300, 44, 420)}" fill="#bccbe6" opacity=".65"/>
<path d="${farHills(7, WX0, 0, 322, 352, 40, 420)}" fill="#a9bde0" opacity=".75"/><path d="${farHills(8, 320, WX1, 336, 322, 40, 420)}" fill="#a9bde0" opacity=".75"/></g>
<g class="ly l-castle">${castle}</g>
<g class="ly l-ground"><path d="M${WX0} 398L0 400Q80 391 160 398T320 394L${WX1} 396V710H${WX0}Z" fill="url(#gr${p})"/>
<path d="M150 400H170L276 710H44Z" fill="url(#pt${p})" opacity=".95"/>
<path d="M150 400L44 710M170 400L276 710" stroke="#c9a45c" stroke-width=".7" opacity=".6" fill="none"/></g>
<g class="ly l-garden">${bl}${wideGarden()}${topi(44)}${topi(276)}${topi(-150)}${topi(470)}${topi(-340)}${topi(660)}</g>
</g>
<g class="ly l-couple"><ellipse cx="160" cy="611" rx="58" ry="6" fill="#16234f" opacity=".22"/>
${img}</g>
<g class="ly l-hedge">${hd}${fl}</g>
<g class="ly l-spark">${sparkles()}</g>
</svg>`;
}

/** Siluet kastil gelap untuk bagian malam dan penutup. */
export function silSvg(p: string): string {
  void p;
  const wings: Tw[] = [];
  for (let i = 1; i <= 10; i++) {
    const top = 110 + (i % 3) * 7;
    wings.push([8 - 46 * i, 26, top, 20], [312 + 46 * i, 26, top, 20]);
  }
  const body =
    `<rect x="-480" y="100" width="1280" height="50" fill="#111a44"/>` +
    Array.from({ length: 92 }, (_, i) => `<rect x="${(i - 35) * 14 - 2}" y="93" width="8" height="8" fill="#111a44"/>`).join("") +
    towers(150, wings, true, "") +
    towers(150, [[8, 26, 114, 22], [312, 26, 114, 22], [44, 34, 90, 28], [276, 34, 90, 28], [112, 30, 62, 34], [208, 30, 62, 34], [160, 54, 34, 42]], true, "");
  return `<svg class="sil" viewBox="-480 0 1280 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;
}

/** Bintang kecil, sebagian berkedip pelan. */
export function starsHtml(n: number, seed: number, maxY: number): string {
  const r = rng(seed);
  let s = "";
  for (let i = 0; i < n; i++) {
    s += `<i class="st${i % 3 === 0 ? " tw" : ""}" style="left:${f1(r() * 96 + 2)}%;top:${f1(r() * maxY)}px;--s:${f1(1.4 + r() * 1.4)}px;--d:${f1(r() * 5)}s"></i>`;
  }
  return s;
}

export const CROWN_PATHS = "M3 20L5.5 7L11.5 13L16 3L20.5 13L26.5 7L29 20Z";
