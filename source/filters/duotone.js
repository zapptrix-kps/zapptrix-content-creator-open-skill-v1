// F03 Duotone: maps dark, middle and light tones to two or three colours.
import { hex, c01, noise, lum, unit, curve, levels } from "./util.js";
export const DUO = {
  "Navy and peach": { colours: "three", a: "#1b2559", b: "#c4607f", c: "#ffdcc2", even: 0.8, contrast: 0.15, light: 0, balance: 0.5, keep: 0, grain: 0.15 },
  Sunset:  { colours: "three", a: "#3a1660", b: "#f2543d", c: "#ffe08a", even: 0.8, contrast: 0.2, light: 0, balance: 0.5, keep: 0, grain: 0.15 },
  Lagoon:  { colours: "three", a: "#0b2f4a", b: "#1fa79a", c: "#f3f7cf", even: 0.8, contrast: 0.15, light: 0, balance: 0.5, keep: 0, grain: 0.1 },
  Punch:   { colours: "three", a: "#15151a", b: "#f0342c", c: "#fff3e0", even: 1, contrast: 0.9, light: 0.02, balance: 0.5, keep: 0, grain: 0.25 },
  Lilac:   { colours: "two", a: "#3b2a78", b: "#9a7be0", c: "#f1e9ff", even: 0.7, contrast: 0.05, light: 0.04, balance: 0.5, keep: 0, grain: 0.08 },
  "Soft tint": { colours: "three", a: "#3a3f5c", b: "#d99a86", c: "#fff4e6", even: 0.6, contrast: 0, light: 0.04, balance: 0.45, keep: 0.45, grain: 0.05 },
  Forest:  { colours: "two", a: "#12352b", b: "#7fae5a", c: "#f2ecc8", even: 0.8, contrast: 0.2, light: 0, balance: 0.5, keep: 0, grain: 0.2 },
};
export function duotone(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, A = hex(o.a), B = hex(o.b), C = hex(o.c), adj = curve(o), three = o.colours === "three", [lo, hi] = o.levels || levels(data), a0 = lo * o.even, a1 = 1 + (hi - 1) * o.even, px = unit(src, o), m = Math.max(0.05, Math.min(0.95, o.balance)), pw = Math.log(0.5) / Math.log(m), f = o.frame || 0, g = Math.max(1, px * 1.6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; let t = Math.pow(adj(c01((lum(data[i], data[i + 1], data[i + 2]) / 255 - a0) / (a1 - a0))), pw); if (o.grain > 0) t = c01(t + (noise(x / g + f * 61, y / g + f * 17) - 0.5) * o.grain * 0.4);
    for (let h = 0; h < 3; h++) { const c = three ? (t < 0.5 ? A[h] + (B[h] - A[h]) * t * 2 : B[h] + (C[h] - B[h]) * (t * 2 - 1)) : A[h] + (C[h] - A[h]) * t; D[i + h] = c + (data[i + h] - c) * o.keep; } D[i + 3] = data[i + 3];
  } return out;
}
