// F08 Old screen: scan lines, colour bleed, glow and bad reception. Set frame to make it move.
import { hex, c01, ss, rnd, noise, lum, unit, curve, glowMap } from "./util.js";
export const SCREEN = {
  "Living room TV":  { colour: "full", tint: "#9dffb0", lines: 0.45, size: 6, grille: 0.3, bleed: 4, glow: 0.45, bend: 0.5, noise: 0.12, tear: 0, contrast: 0.15, light: 0.02 },
  "Home video":      { colour: "full", tint: "#9dffb0", lines: 0.12, size: 5, grille: 0, bleed: 14, glow: 0.25, bend: 0, noise: 0.3, tear: 0.18, contrast: 0, light: 0.03 },
  "Arcade monitor":  { colour: "full", tint: "#9dffb0", lines: 0.65, size: 9, grille: 0.7, bleed: 2, glow: 0.7, bend: 0.35, noise: 0, tear: 0, contrast: 0.35, light: 0.03 },
  "Security camera": { colour: "one", tint: "#dfe8e2", lines: 0.35, size: 5, grille: 0, bleed: 2, glow: 0.15, bend: 0.25, noise: 0.45, tear: 0.05, contrast: 0.35, light: -0.02 },
  "Green monitor":   { colour: "one", tint: "#59f58a", lines: 0.6, size: 6, grille: 0, bleed: 3, glow: 0.8, bend: 0.5, noise: 0.1, tear: 0, contrast: 0.4, light: -0.02 },
  "Broken signal":   { colour: "full", tint: "#9dffb0", lines: 0.3, size: 5, grille: 0.15, bleed: 16, glow: 0.3, bend: 0, noise: 0.35, tear: 0.85, contrast: 0.25, light: 0 },
};
export function screen(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, px = unit(src, o), adj = curve(o), T = hex(o.tint).map((v) => v / 255), one = o.colour === "one", f = o.frame || 0, glow = o.glow > 0 ? glowMap(src, 12 * px, (l) => l * l) : null, gc = [0, 0, 0], per = Math.max(2, o.size * px), gp = Math.max(3, 4.5 * px), bl = o.bleed * px, ns = Math.max(1, 2 * px), w1 = W + 1;
  const R = new Float32Array(w1 * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = (y * w1 + x) * 4; const a = data[i + 3] / 255; for (let h = 0; h < 3; h++) R[j + 4 + h] = R[j + h] + (data[i + h] / 255) * a; R[j + 7] = R[j + 3] + a; }
  const run = (x, y, a, b, h) => { const x0 = Math.max(0, Math.min(W - 1, Math.round(x - a))), x1 = Math.max(x0 + 1, Math.min(W, Math.round(x + b) + 1)); const p = (y * w1 + x1) * 4, q = (y * w1 + x0) * 4, al = R[p + 3] - R[q + 3]; return h === 3 ? al / (x1 - x0) : al > 0.004 ? (R[p + h] - R[q + h]) / al : 0; };
  let holes = false; for (let i = 3; i < data.length; i += 4) if (data[i] < 250) { holes = true; break; }
  const bandY = (((f * 0.013 + 0.72) % 1.2) - 0.1) * H, k = o.bend * 0.11, tick = Math.floor(f / 3), c = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x + 0.5) / W * 2 - 1, ny = (y + 0.5) / H * 2 - 1, bx = nx * (1 + k * ny * ny) * (1 + k * 0.25), by = ny * (1 + k * nx * nx) * (1 + k * 0.25), i = (y * W + x) * 4; const qx = Math.max(0, Math.abs(bx) - 1 + 0.1 * o.bend), qy = Math.max(0, Math.abs(by) - 1 + 0.1 * o.bend), inside = o.bend > 0 ? c01((0.1 * o.bend - Math.sqrt(qx * qx + qy * qy)) * W * 0.5 + 0.5) : 1; if (inside <= 0) { D[i] = D[i + 1] = D[i + 2] = 4; D[i + 3] = holes ? 0 : 255; continue; }
    let sx = (bx + 1) / 2 * W - 0.5; const sy = Math.max(0, Math.min(H - 1, Math.round((by + 1) / 2 * H - 0.5))); let bad = 0;
    if (o.tear > 0) { const row = Math.floor(sy / (px * 3)), slab = Math.floor(sy / (H / 34) + rnd(tick, 3) * 2); if (rnd(slab, tick + 11) > 1 - o.tear * 0.42) sx += (rnd(slab, tick + 29) - 0.5) * o.tear * 260 * px; sx += (noise(row / 6, f * 0.7 + 4) - 0.5) * o.tear * 16 * px; bad = c01(1 - Math.abs(sy - bandY) / (H * 0.035)) * Math.min(1, o.tear * 3); sx += bad * (rnd(row, f + 7) - 0.3) * 70 * px; }
    if (bl > 0.4) { const soft = o.bleed > 8 ? 1.4 * px : 0.6 * px, r = run(sx, sy, soft, soft, 0), g = run(sx, sy, soft, soft, 1), b = run(sx, sy, soft, soft, 2), l = lum(r, g, b), r2 = run(sx - bl * 0.6, sy, bl, bl * 0.5, 0), g2 = run(sx - bl * 0.2, sy, bl, bl * 0.5, 1), b2 = run(sx + bl * 0.5, sy, bl * 0.6, bl, 2), l2 = lum(r2, g2, b2); c[0] = l + (r2 - l2) * 1.1; c[1] = l + (g2 - l2) * 1.1; c[2] = l + (b2 - l2) * 1.1; if (o.tear > 0.5) { c[0] += (run(sx - bl * 0.7, sy, soft, soft, 0) - r) * 0.8; c[2] += (run(sx + bl * 0.7, sy, soft, soft, 2) - b) * 0.8; } } else for (let h = 0; h < 3; h++) c[h] = run(sx, sy, 0, 0, h);
    if (one) { const l = lum(c[0], c[1], c[2]); c[0] = c[1] = c[2] = l; } if (glow) { glow(sx, sy, gc); const l = lum(gc[0], gc[1], gc[2]); for (let h = 0; h < 3; h++) c[h] += (one ? l : gc[h]) * o.glow * 0.5; }
    const n = o.noise > 0 ? (rnd(Math.floor(x / ns / (o.bleed > 8 ? 2 : 1)) + f * 131, Math.floor(y / ns) + f * 57) - 0.5) * o.noise * 0.4 : 0, line = 1 - o.lines * 0.62 * (0.5 + 0.5 * Math.cos((sy / per) * 2 * Math.PI)), sp = bad > 0.2 && rnd(Math.floor(x / (9 * px)) + f * 7, Math.floor(y / ns)) > 0.8 ? bad * 0.7 : 0, v = 1 - (nx * nx * 0.5 + ny * ny * 0.5) * (0.12 + o.bend * 0.3), m = (x / gp) % 1, gain = 1 + o.lines * 0.2 + o.grille * 0.28;
    for (let h = 0; h < 3; h++) { let q = adj(c[h] + n) + sp; if (o.grille > 0) q *= 1 - o.grille * 0.62 * ss(0.12, 0.34, Math.min(Math.abs(m - (h + 0.5) / 3), 1 - Math.abs(m - (h + 0.5) / 3))); D[i + h] = c01(q * line * gain * v * inside) * (one ? T[h] : 1) * 255; } D[i + 3] = holes ? run(sx, sy, 0.7 * px, 0.7 * px, 3) * inside * 255 : 255;
  } return out;
}
