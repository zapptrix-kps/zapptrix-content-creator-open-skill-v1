// F01 Halftone: turns a photo into dots of one ink on one paper. Pure maths on pixels, no libraries.
export const LOOKS = {
  Newspaper: { shape: "round", size: 11, angle: 27, layout: "straight", stretch: 1, detail: 0.8, contrast: 0.45, light: -0.08, clean: 0.02, rough: 0.55, ink: "#312a22", paper: "#f3d9ac" },
  Poster:    { shape: "round", size: 10, angle: 0, layout: "staggered", stretch: 1.25, detail: 0.55, contrast: 0.6, light: 0, clean: 0.04, rough: 0.3, ink: "#178a6e", paper: "#fbf6e3" },
  "Big dots": { shape: "round", size: 17, angle: 0, layout: "straight", stretch: 1, detail: 0, contrast: 0.45, light: 0.05, clean: 0.03, rough: 0, ink: "#f72d5e", paper: "#fdf7ea" },
  Stencil:   { shape: "round", size: 21, angle: 0, layout: "straight", stretch: 1, detail: 0.35, contrast: 0.95, light: 0.1, clean: 0.1, rough: 0.05, ink: "#1c1f1e", paper: "#ffffff" },
  Dashes:    { shape: "round", size: 7.5, angle: 0, layout: "staggered", stretch: 1.7, detail: 0.6, contrast: 0.5, light: 0.05, clean: 0.08, rough: 0.2, ink: "#b8372f", paper: "#efecd8" },
  Photocopy: { shape: "round", size: 7, angle: 45, layout: "straight", stretch: 1, detail: 0.9, contrast: 1.1, light: 0.08, clean: 0.06, rough: 0.7, ink: "#262424", paper: "#fef6e8" },
  Lines:     { shape: "line", size: 11, angle: 20, layout: "straight", stretch: 1, detail: 0.6, contrast: 0.5, light: 0, clean: 0.03, rough: 0.15, ink: "#2a2140", paper: "#c0a8f5" },
};
export const SHAPES = ["round", "diamond", "square", "line"];
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ss = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Repeatable noise on whole numbers, the same in JavaScript and Python.
export const rnd = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const p = rnd(i, j), q = rnd(i + 1, j), r = rnd(i, j + 1), s = rnd(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };
// How far the ink reaches for a given darkness (0 to 1).
export const reach = { round: (c) => c < 0.72 ? Math.sqrt(c / Math.PI) : 0.4787 + (0.75 - 0.4787) * Math.pow((c - 0.72) / 0.28, 1.35), diamond: (c) => c < 0.5 ? Math.sqrt(c / 2) : 1 - Math.sqrt((1 - c) / 2), square: (c) => Math.sqrt(c) / 2, line: (c) => c / 2 };
export const dist = { round: (u, v) => Math.sqrt(u * u + v * v), diamond: (u, v) => Math.abs(u) + Math.abs(v), square: (u, v) => Math.max(Math.abs(u), Math.abs(v)), line: (u, v) => Math.abs(v) };
// src: { data, width, height } RGBA. o: settings. paper "none" leaves only the dots. cut: true keeps the paper, but only where a cut-out photo has something.
export function halftone(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, S = new Float64Array((W + 1) * (H + 1)), k = 1 + o.contrast * 1.6;
  for (let y = 0; y < H; y++) { let sum = 0; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = data[i + 3] / 255, l = ((data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255) * a + (1 - a); sum += c01((l - 0.5) * k + 0.5 + o.light); S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + sum; } }
  const mean = (x, y, r) => { const x0 = Math.max(0, Math.min(W - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H, Math.floor(y + r) + 1)), w = W + 1; return (S[y1 * w + x1] - S[y0 * w + x1] - S[y1 * w + x0] + S[y0 * w + x0]) / ((x1 - x0) * (y1 - y0)); };
  const cell = Math.max(2, o.size * (src.unit || W / 1080) * (o.zoom || 1)), an = (o.angle * Math.PI) / 180, cs = Math.cos(an), sn = Math.sin(an), st = o.stretch, stag = o.layout === "staggered", I = hex(o.ink), clear = o.paper === "none", P = clear ? [255, 255, 255] : hex(o.paper), rf = reach[o.shape], df = dist[o.shape], ns = cell / 4.5, fine = Math.max(1, (src.unit || W / 1080) * (o.zoom || 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x + 0.5 - W / 2) / cell, Y = (y + 0.5 - H / 2) / cell; let u = X * cs + Y * sn, v = (-X * sn + Y * cs) / st; const row = Math.floor(v), off = stag && (row & 1) ? 0.5 : 0; const col = Math.floor(u + off); u = u + off - col - 0.5; v = v - row - 0.5;
    // brightness at the dot's centre (clean dots) blended with brightness right here (keeps detail)
    const cu = col + 0.5 - off, cv = (row + 0.5) * st, cx = (cu * cs - cv * sn) * cell + W / 2, cy = (cu * sn + cv * cs) * cell + H / 2; let g = mean(cx, cy, cell / 2); if (o.detail > 0) g += (mean(x, y, cell * 0.16) - g) * o.detail;
    let c = 1 - g; c = c < o.clean ? 0 : c > 0.995 ? 1 : c; let d = rf(c) - df(u, v); if (o.rough > 0) d += (noise(x / ns, y / ns) - 0.5) * o.rough * 0.3; let ink = c === 0 ? 0 : c01(d * cell * (o.shape === "round" ? 1 : 0.9) + 0.5);
    if (o.rough > 0) ink *= 1 - o.rough * 0.55 * ss(0.62, 0.95, noise(x / fine / 1.3 + 71, y / fine / 1.3 + 13));
    const i = (y * W + x) * 4; if (clear) { D[i] = I[0]; D[i + 1] = I[1]; D[i + 2] = I[2]; D[i + 3] = Math.round(ink * 255); } else { D[i] = P[0] + (I[0] - P[0]) * ink; D[i + 1] = P[1] + (I[1] - P[1]) * ink; D[i + 2] = P[2] + (I[2] - P[2]) * ink; D[i + 3] = o.cut ? data[i + 3] : 255; }
  }
  return out;
}
