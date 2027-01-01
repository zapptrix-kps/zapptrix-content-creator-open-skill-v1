// F06 Engraving: draws the photo with lines that swell in the shadows.
import { hex, c01, ss, noise, lum, unit, curve, averager, grey, print, paperOf } from "./util.js";
export const ENGRAVE = {
  Banknote:      { style: "lines", size: 9, angle: 18, relief: 0.75, wobble: 0, weight: 1, contrast: 0.35, light: 0.02, clean: 0.03, ink: "#1f5a44", paper: "#f1efdc" },
  Woodcut:       { style: "lines", size: 14, angle: 0, relief: 0.25, wobble: 0.7, weight: 1.15, contrast: 0.95, light: 0.04, clean: 0.1, ink: "#1c1917", paper: "#f3e6cc" },
  "Cross-hatch": { style: "hatch", size: 9, angle: 38, relief: 0, wobble: 0.35, weight: 1, contrast: 0.45, light: 0.06, clean: 0.06, ink: "#25222b", paper: "#fbf8f0" },
  "Contour map": { style: "contour", size: 8, angle: 0, relief: 0, wobble: 0, weight: 0.9, contrast: 0.2, light: 0, clean: 0, ink: "#8a4a24", paper: "#f5eed9" },
  Waves:         { style: "waves", size: 13, angle: 0, relief: 0.5, wobble: 0, weight: 1.05, contrast: 0.45, light: 0.03, clean: 0.03, ink: "#223f94", paper: "#f7f1e4" },
  Chalkboard:    { style: "hatch", size: 11, angle: 55, relief: 0, wobble: 0.6, weight: 0.95, contrast: 0.4, light: -0.04, clean: 0.08, ink: "#f3f1e7", paper: "#22362f" },
  "Fine etching": { style: "lines", size: 6, angle: 52, relief: 0.4, wobble: 0.15, weight: 1, contrast: 0.4, light: 0.02, clean: 0.03, ink: "#2c2440", paper: "#f6f0ea" },
};
export function engrave(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, px = unit(src, o), sp = Math.max(2.5, o.size * px), I = hex(o.ink), P = paperOf(o), adj = curve(o), G = grey(data), li = lum(...I) / 255, neg = li > (P ? lum(...P) / 255 : 0.6), mean = averager(W, H, (p) => { const a = data[p * 4 + 3]; const v = adj(G(p)); return neg ? (a < 128 ? 1 : 1 - v) : v; });
  const dark = new Float32Array(W * H), V = new Float32Array(W * H), f = (o.frame || 0) * 13; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = 1 - mean(x, y, sp * 0.22); dark[y * W + x] = c < o.clean ? 0 : c; }
  const ink = new Float32Array(W * H), layer = (deg, width, contour) => { const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - W / 2, Y = y - H / 2, u = X * cs + Y * sn; let v; if (contour) v = mean(x, y, 9 * px) * (260 / o.size) * 0.5 + mean(x, y, 22 * px) * (260 / o.size) * 0.5 + 0.25; else { v = (-X * sn + Y * cs) / sp; if (o.relief) v += (mean(x, y, sp * 0.9) * 0.6 + mean(x, y, sp * 2.4) * 0.4) * o.relief * 3; if (o.style === "waves") v += 0.55 * Math.sin((u / sp) * 0.42); } if (o.wobble) v += (noise(x / (26 * px) + deg + f, y / (26 * px)) - 0.5) * o.wobble * 0.9; V[y * W + x] = v; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, c = width(dark[p]); if (c <= 0) continue; const gx = x + 1 < W ? V[p + 1] - V[p] : V[p] - V[p - 1], gy = y + 1 < H ? V[p + W] - V[p] : V[p] - V[p - W], g = Math.max(contour ? 0.006 / px : 0.12 / sp, Math.sqrt(gx * gx + gy * gy)), fr = V[p] - Math.floor(V[p]); let t; if (contour) t = (1.0 + dark[p] * 2.6) * px * o.weight - Math.abs(fr - 0.5) / g; else t = ((c * o.weight * (o.wobble ? 0.85 + 0.3 * noise(x / (7 * px) + 3, y / (7 * px) + deg) : 1)) / 2 - Math.abs(fr - 0.5)) / g; const k = c >= 0.985 && !contour ? 1 : c01(t + 0.5); ink[p] = 1 - (1 - ink[p]) * (1 - k); } };
  if (o.style === "hatch") { layer(o.angle, (c) => c01(c * 1.4) * 0.52); layer(o.angle + 88, (c) => c01((c - 0.36) / 0.6) * 0.6); layer(o.angle + 45, (c) => ss(0.66, 1, c)); } else if (o.style === "contour") layer(0, () => 1, true); else layer(o.angle, (c) => c * 0.96);
  for (let p = 0; p < W * H; p++) print(D, p * 4, o.style === "contour" ? ink[p] * (data[p * 4 + 3] / 255) : ink[p], I, P, o.cut, data[p * 4 + 3]); return out;
}
