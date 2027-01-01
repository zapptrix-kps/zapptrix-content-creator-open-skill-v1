// F05 Dither: chunky pixels in very few colours.
import { hex, c01, rnd, lum, unit, curve } from "./util.js";
export const DITHER = {
  "One bit":      { count: "2", match: "tone", method: "spread", a: "#17171c", b: "#f4f1e8", c: "#35bcad", d: "#fcbf32", e: "#c3aef0", f: "#2a54d6", size: 4, contrast: 0.45, light: 0.06 },
  "Old computer": { count: "4", match: "colour", method: "pattern", a: "#0c0c14", b: "#e23d8f", c: "#2fc6c8", d: "#f6f6ee", e: "#fcbf32", f: "#2a54d6", size: 6, contrast: 0.45, light: 0.04 },
  Handheld:       { count: "4", match: "tone", method: "pattern", a: "#16331f", b: "#3f6b33", c: "#8fa93a", d: "#cfd97a", e: "#fcbf32", f: "#2a54d6", size: 8, contrast: 0.35, light: 0.02 },
  Arcade:         { count: "6", match: "colour", method: "pattern", a: "#14122b", b: "#e8402f", c: "#ffc93c", d: "#2c8f5a", e: "#2f5fd0", f: "#fff3dc", size: 7, contrast: 0.4, light: 0.02 },
  Candy:          { count: "4", match: "tone", method: "spread", a: "#3a1d6e", b: "#f0508a", c: "#ffab6b", d: "#fff1c9", e: "#2f5fd0", f: "#35bcad", size: 5, contrast: 0.35, light: 0.02 },
  "Big blocks":   { count: "6", match: "colour", method: "pattern", a: "#17171c", b: "#f75c2c", c: "#fcbf32", d: "#35bcad", e: "#2a54d6", f: "#fbf6ea", size: 16, contrast: 0.4, light: 0.04 },
  Static:         { count: "2", match: "tone", method: "random", a: "#1d2f8f", b: "#f7efe0", c: "#35bcad", d: "#fcbf32", e: "#c3aef0", f: "#2a54d6", size: 3, contrast: 0.4, light: 0.04 },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function dither(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, s = Math.max(1, Math.round(o.size * unit(src, o))), w = Math.ceil(W / s), h = Math.ceil(H / s), n = +o.count, C = "abcdef".slice(0, n).split("").map((k) => hex(o[k])).sort((p, q) => lum(...p) - lum(...q)), adj = curve(o), tone = o.match === "tone", V = new Float32Array(w * h * 3), A = new Float32Array(w * h), N = new Float32Array(w * h), f = o.frame || 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, p = ((y / s) | 0) * w + ((x / s) | 0), a = data[i + 3] / 255; N[p]++; A[p] += a; for (let q = 0; q < 3; q++) V[p * 3 + q] += (data[i + q] / 255) * a + 1 - a; }
  for (let p = 0; p < w * h; p++) { const r = V[p * 3] / N[p], g = V[p * 3 + 1] / N[p], b = V[p * 3 + 2] / N[p], l = lum(r, g, b); A[p] /= N[p]; if (tone) V[p * 3] = adj(l) * (n - 1); else { V[p * 3] = adj(l + (r - l) * 1.35); V[p * 3 + 1] = adj(l + (g - l) * 1.35); V[p * 3 + 2] = adj(l + (b - l) * 1.35); } }
  const pick = new Uint8Array(w * h), near = (r, g, b) => { let m = 0, best = 1e9; for (let k = 0; k < n; k++) { const x = r - C[k][0] / 255, y = g - C[k][1] / 255, z = b - C[k][2] / 255, d = x * x * 0.3 + y * y * 0.59 + z * z * 0.2 + lum(x, y, z) ** 2 * 0.8; if (d < best) { best = d; m = k; } } return m; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x, t = o.method === "pattern" ? (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 : o.method === "random" ? rnd(x + f * 91, y + f * 37) : 0.5; let e;
    if (tone) { const v = V[p * 3], k = Math.max(0, Math.min(n - 1, Math.floor(v + t))); pick[p] = k; e = [v - k, 0, 0]; } else { const q = (t - 0.5) * 0.55, r = V[p * 3], g = V[p * 3 + 1], b = V[p * 3 + 2], k = near(r + q, g + q, b + q); pick[p] = k; e = [r - C[k][0] / 255, g - C[k][1] / 255, b - C[k][2] / 255]; }
    if (o.method === "spread") for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y < h) for (let q = 0; q < (tone ? 1 : 3); q++) V[(Y * w + X) * 3 + q] += e[q] / 8; } }
  // Transparent drops the lightest colour. Cut-out drops every block that is mostly empty.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, p = ((y / s) | 0) * w + ((x / s) | 0), c = C[pick[p]]; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = (o.paper === "none" && (pick[p] === n - 1 || A[p] < 0.5)) || (o.cut && A[p] < 0.5) ? 0 : 255; } return out;
}
