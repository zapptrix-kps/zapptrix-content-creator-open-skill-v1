// F07 ASCII: rebuilds the photo from letters. The letters are a small picture of JetBrains Mono (open font licence), so no font is needed.
import { hex, c01, rnd, lum, unit, curve, print, paperOf } from "./util.js";
import { GLYPHS } from "./glyphs.js";
export const ASCII = {
  Terminal:      { letters: "code", colour: "ink", words: "MAKE IT MOVE ", size: 13, contrast: 0.35, light: -0.02, glow: 0.7, ink: "#6df58c", paper: "#0a1410" },
  "Colour code": { letters: "code", colour: "photo", words: "MAKE IT MOVE ", size: 11, contrast: 0.35, light: 0.02, glow: 0.35, ink: "#ffffff", paper: "#14151c" },
  Numbers:       { letters: "numbers", colour: "ink", words: "MAKE IT MOVE ", size: 12, contrast: 0.45, light: 0.02, glow: 0, ink: "#1f3fb5", paper: "#f3f1e8" },
  Typewriter:    { letters: "code", colour: "ink", words: "MAKE IT MOVE ", size: 11, contrast: 0.5, light: 0.04, glow: 0, ink: "#24211f", paper: "#f6efdf" },
  "Your words":  { letters: "words", colour: "ink", words: "MAKE IT MOVE ", size: 15, contrast: 0.45, light: 0.02, glow: 0, ink: "#c8321f", paper: "#fdf3e4" },
  "Word colour": { letters: "words", colour: "photo", words: "MAKE IT MOVE ", size: 14, contrast: 0.4, light: 0.04, glow: 0.25, ink: "#ffffff", paper: "#101018" },
};
const SETS = { code: " .`-':_,;^=+/|)\\<>*ilcvtJ7LYz1jnuxTsroaeykhV3P5FbdqpwEAKZX4S69G08&RDQNWBMH#%@", numbers: " 1742359680" }, GW = 20, GH = 32;
let atlas; const glyphs = () => { if (atlas) return atlas; const s = atob(GLYPHS), A = new Float32Array(95 * GW * GH); for (let i = 0; i < s.length; i++) { const v = s.charCodeAt(i); A[i * 2] = (v >> 4) / 15; A[i * 2 + 1] = (v & 15) / 15; } return (atlas = A); };
export function ascii(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, cw = Math.max(3, Math.round(o.size * unit(src, o))), ch = Math.max(5, Math.round((cw * GH) / GW)), w = Math.ceil(W / cw), h = Math.ceil(H / ch), A = glyphs(), I = hex(o.ink), P = paperOf(o), photo = o.colour === "photo", bright = photo ? !P || lum(...P) < 128 : lum(...I) > (P ? lum(...P) : 150), adj = curve(o), T = {};
  // Shrink each letter once to the size it is printed at.
  const tile = (k) => { if (T[k]) return T[k]; const t = new Float32Array(cw * ch); let s = 0; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { let v = 0; for (let e = 0; e < 16; e++) { const gx = Math.min(GW - 1, Math.floor(((x + ((e & 3) + 0.5) / 4) * GW) / cw)), gy = Math.min(GH - 1, Math.floor(((y + ((e >> 2) + 0.5) / 4) * GH) / ch)); v += A[(k * GH + gy) * GW + gx]; } t[y * cw + x] = v / 16; s += v / 16; } t.full = s / (cw * ch); return (T[k] = t); };
  const text = (o.words || "").replace(/[^ -~]/g, "").toUpperCase() || "WORDS ", ramp = o.letters === "words" ? null : [...SETS[o.letters]].map((c) => c.charCodeAt(0) - 32).sort((p, q) => tile(p).full - tile(q).full), max = ramp && tile(ramp[ramp.length - 1]).full;
  const M = new Float32Array(w * h * 4), N = new Float32Array(w * h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, p = ((y / ch) | 0) * w + ((x / cw) | 0), a = data[i + 3] / 255; N[p]++; M[p * 4 + 3] += a; for (let q = 0; q < 3; q++) M[p * 4 + q] += (data[i + q] / 255) * a; }
  const lit = new Float32Array(w * h), col = new Float32Array(w * h * 3), gl = new Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x, a = M[p * 4 + 3] / N[p], c = [0, 1, 2].map((q) => (M[p * 4 + 3] ? M[p * 4 + q] / M[p * 4 + 3] : 0)), l = adj(lum(...c)), v = (bright ? l : 1 - l) * a; lit[p] = v; const m = Math.max(0.05, ...c), k = photo ? (bright ? (0.5 + 0.5 * l) / m : 0.75) : 0; for (let q = 0; q < 3; q++) col[p * 3 + q] = photo ? c01(lum(...c) * k + (c[q] - lum(...c)) * k * 1.2) * 255 : I[q];
    if (ramp) { let k = 0; const want = Math.pow(v, 0.9) * max * 1.02; while (k < ramp.length - 1 && tile(ramp[k]).full < want) k++; if (v > 0.12 && rnd(x + (o.frame || 0), y) > 0.6) k = Math.max(1, Math.min(ramp.length - 1, k + (rnd(y, x + 5) > 0.5 ? 1 : -1))); gl[p] = [tile(ramp[v < 0.03 ? 0 : k]), v < 0.03 ? 0 : 1]; } else gl[p] = [tile(text.charCodeAt((y * w + x) % text.length) - 32), v < 0.04 ? 0 : 0.1 + 0.9 * Math.pow(v, 0.8)]; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = (x / cw) | 0, cy = (y / ch) | 0, p = cy * w + cx, [t, k] = gl[p]; let ink = Math.min(1, t[(y - cy * ch) * cw + x - cx * cw] * 1.1) * k; const C = [col[p * 3], col[p * 3 + 1], col[p * 3 + 2]];
    if (o.glow > 0) { const u = Math.max(0, Math.min(w - 1.001, x / cw - 0.5)), v = Math.max(0, Math.min(h - 1.001, y / ch - 0.5)), i = Math.floor(u), j = Math.floor(v), i1 = Math.min(w - 1, i + 1), j1 = Math.min(h - 1, j + 1), f = u - i, g = v - j, b = (lit[j * w + i] * (1 - f) + lit[j * w + i1] * f) * (1 - g) + (lit[j1 * w + i] * (1 - f) + lit[j1 * w + i1] * f) * g; ink = 1 - (1 - ink) * (1 - b * b * 0.3 * o.glow); }
    const i = (y * W + x) * 4; print(D, i, ink, C, P, o.cut, data[i + 3]); } return out;
}
