// F04 Paper cut-out: puts the subject on a piece of paper that was cut, torn or peeled, with a shadow and tape if you like.
import { hex, c01, ss, noise, unit, facet, distance } from "./util.js";
export const PAPERCUT = {
  "Clean scissors": { edge: "clean", border: 16, rough: 0.2, texture: 0.4, shadow: 0.6, tape: "none", shape: 1, paper: "#ffffff", desk: "#c3aef0" },
  "Rough scissors": { edge: "rough", border: 24, rough: 0.7, texture: 0.5, shadow: 0.6, tape: "none", shape: 3, paper: "#fffdf6", desk: "#fcbf32" },
  "Torn page":      { edge: "torn", border: 22, rough: 0.7, texture: 0.8, shadow: 0.7, tape: "none", shape: 2, paper: "#f1e8d6", desk: "#35bcad" },
  Sticker:          { edge: "sticker", border: 20, rough: 0, texture: 0, shadow: 0.45, tape: "none", shape: 1, paper: "#ffffff", desk: "#f75c2c" },
  Taped:            { edge: "rough", border: 20, rough: 0.4, texture: 0.6, shadow: 0.7, tape: "one", shape: 5, paper: "#fffdf6", desk: "#8fb8de" },
  "Colour card":    { edge: "rough", border: 40, rough: 0.8, texture: 0.6, shadow: 0.7, tape: "none", shape: 7, paper: "#fcbf32", desk: "#f6f1e6" },
  "Torn and taped": { edge: "torn", border: 30, rough: 0.9, texture: 0.9, shadow: 0.8, tape: "two", shape: 4, paper: "#ffffff", desk: "#e8a6a1" },
};
// Room around the picture for the paper, the shadow and the tape.
export const papercutPad = (o) => o.border * (1.6 + o.rough) + 14 + o.shadow * 44 + (o.tape === "none" ? 0 : 40);
export function papercut(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, px = unit(src, o), n = W * H, b = o.border * px, g = b * { clean: 2, rough: 1.2, torn: 0.7, sticker: 2.6 }[o.edge] + 2, P = hex(o.paper), seed = o.shape * 31.7 + (o.frame || 0) * 7.3;
  const Z = Math.ceil(g) + 3, zw = W + Z * 2, zh = H + Z * 2, d1 = distance(zw, zh, (p) => { const x = (p % zw) - Z, y = ((p / zw) | 0) - Z; return x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] > 127; }), d2 = distance(zw, zh, (p) => d1[p] > b + g), sd = new Float32Array(n), core = o.edge === "torn" ? new Float32Array(n) : null; let top = new Int32Array(W).fill(H), left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; let s = d2[(y + Z) * zw + x + Z] - g - 0.5; const X = x / px, Y = y / px;
    if (s > -b * 2 - 4 && s < b * 2 + 4) { if (o.edge === "clean") s += (noise(X / 70 + seed, Y / 70) - 0.5) * o.rough * b * 0.7; else if (o.edge === "rough") s += (facet(X / 95 + seed, Y / 95 + seed) - 0.5) * o.rough * b * 1.7; else if (o.edge === "torn") { const near = c01(1.15 + s / (b * 0.7)), f = (noise(X / 80 + seed, Y / 80) - 0.5) * 1.1 + (noise(X / 24 + seed, Y / 24 + 5) - 0.5) * 0.6 * near + (noise(X / 7 + seed, Y / 7 + 9) - 0.5) * 0.28 * near + (noise(X / 2.4, Y / 2.4 + seed) - 0.5) * 0.14 * near; s += f * o.rough * b * 1.25; core[p] = s - b * (0.1 + 0.75 * noise(X / 30 + seed + 40, Y / 30)) - (noise(X / 4 + 11, Y / 4 + seed) - 0.5) * 5 * px; } }
    sd[p] = s; if (s > 0) { if (y < top[x]) top[x] = y; if (x < left) left = x; if (x > right) right = x; } }
  const R = Math.max(1, 34 * px * o.shadow), ox = Math.round(5 * px * o.shadow), oy = Math.round(13 * px * o.shadow), d3 = o.shadow > 0 ? distance(W, H, (p) => sd[p] > R * 0.3) : null, back = o.back === "colour" ? hex(o.desk) : null;
  const strips = o.tape === "none" ? [] : (o.tape === "one" ? [[0.5, -4]] : [[0.16, -40], [0.84, 38]]).map(([k, deg]) => { const x = Math.round(left + (right - left) * k); let t = H; for (let e = -12; e <= 12; e++) t = Math.min(t, top[Math.max(0, Math.min(W - 1, Math.round(x + e * px)))]); const a = (deg * Math.PI) / 180; return [x, t + 8 * px, Math.cos(a), Math.sin(a)]; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, i = p * 4, X = x / px, Y = y / px, pa = c01(sd[p] + 0.5); let sa = 0;
    if (d3) { const q = Math.max(0, Math.min(H - 1, y - oy)) * W + Math.max(0, Math.min(W - 1, x - ox)), f = c01(1 - d3[q] / (R * 1.3)); sa = f * f * 0.42 * Math.min(1, 0.4 + o.shadow); }
    const fib = o.texture > 0 ? ((noise(X / 2.2, Y / 2.2) - 0.5) * 0.09 + (noise(X / 28 + 7, Y / 9) - 0.5) * 0.06 + (noise(X / 160, Y / 160 + 3) - 0.5) * 0.07) * o.texture : 0, ph = data[i + 3] / 255, lip = o.edge === "sticker" ? 0 : (1 - ss(0, 3 * px, sd[p])) * -0.07, shine = o.edge === "sticker" ? 0.13 * ss(0.03, 0, Math.abs((x + y * 0.7) / (W + H * 0.7) - 0.4) - 0.05) + 0.1 * ss(0.012, 0, Math.abs((x + y * 0.7) / (W + H * 0.7) - 0.51) - 0.008) : 0, c = [0, 0, 0];
    for (let h = 0; h < 3; h++) { let v = P[h] / 255; if (core && core[p] < 0) v = 1 - (1 - v) * 0.25 - 0.05 * noise(X / 3, Y / 3 + 60); v += fib + lip; v = v * (1 - ph) + (data[i + h] / 255 + fib * 0.8) * ph; c[h] = c01(v + (1 - v) * shine); }
    let al = pa + (1 - pa) * sa; if (al > 0) for (let h = 0; h < 3; h++) c[h] = (c[h] * pa + 0.06 * (1 - pa) * sa) / al;
    for (const [tx, ty, cs, sn] of strips) { const u = ((x - tx) * cs + (y - ty) * sn) / px, v = (-(x - tx) * sn + (y - ty) * cs) / px, zig = Math.abs((((v + 60) / 9) % 1) - 0.5) * 9, ta = c01((92 - zig - Math.abs(u)) * px + 0.5) * c01((27 - Math.abs(v)) * px + 0.5) * 0.74; if (ta > 0) { const na = al + (1 - al) * ta, sh = (noise(u / 5, v / 40 + 3) - 0.5) * 0.07 + (Math.abs(v) > 25 ? -0.05 : 0), T = [0.95, 0.89, 0.7]; for (let h = 0; h < 3; h++) c[h] = c01(((T[h] + sh) * ta + c[h] * al * (1 - ta)) / na); al = na; } }
    if (back) { for (let h = 0; h < 3; h++) c[h] = c[h] * al + (back[h] / 255) * (1 - al); al = 1; }
    D[i] = c[0] * 255; D[i + 1] = c[1] * 255; D[i + 2] = c[2] * 255; D[i + 3] = al * 255;
  } return out;
}
