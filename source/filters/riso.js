// F02 Ink Press: splits a photo into two or three see-through inks, prints each one slightly out of line, with grain or dots. Pure maths on pixels.
import { hex, c01, ss, noise, reach } from "./halftone.js";
export const RISO = {
  Zine:         { inks: "two", a: "#ff5a94", b: "#1c58bd", c: "#ffd23f", paper: "#f7f2e6", split: "tone", texture: "grain", size: 3, shift: 7, turn: 30, contrast: 0.45, light: 0.02, amount: 0.95, worn: 0.3 },
  "Three inks": { inks: "three", a: "#ffcf33", b: "#ff5480", c: "#1f62c4", paper: "#faf6ec", split: "colour", texture: "grain", size: 2.5, shift: 4, turn: 20, contrast: 0.35, light: 0.02, amount: 1, worn: 0.2 },
  Tangerine:    { inks: "two", a: "#ff8a3d", b: "#12645f", c: "#ffd86b", paper: "#fbf4e2", split: "tone", texture: "grain", size: 4, shift: 6, turn: 200, contrast: 0.55, light: 0.04, amount: 1, worn: 0.35 },
  "Comic dots": { inks: "three", a: "#ffd400", b: "#ff4a6e", c: "#0f7fc9", paper: "#fffaf0", split: "colour", texture: "dots", size: 10, shift: 4, turn: 320, contrast: 0.5, light: 0.04, amount: 1, worn: 0.1 },
  Misprint:     { inks: "two", a: "#ff4b3e", b: "#1fa37a", c: "#ffd23f", paper: "#f6f1e6", split: "tone", texture: "grain", size: 3, shift: 24, turn: 15, contrast: 0.6, light: 0.05, amount: 0.95, worn: 0.3 },
  Faded:        { inks: "two", a: "#f2a08c", b: "#5a6fae", c: "#f0d58a", paper: "#f3ead6", split: "tone", texture: "grain", size: 3.5, shift: 6, turn: 120, contrast: 0.2, light: 0.08, amount: 0.75, worn: 0.85 },
  "Soft poster": { inks: "three", a: "#ffc24b", b: "#ef6f8f", c: "#4a3fa0", paper: "#fdf7ec", split: "tone", texture: "smooth", size: 3, shift: 9, turn: 45, contrast: 0.5, light: 0.02, amount: 1, worn: 0.15 },
};
const lum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114, N = 33;
// For a colour, how much of each ink gets closest to it when the inks are printed over each other on white.
function solve(t, I, n) {
  const c = [0.5, 0.5, 0.5], T = [t[0], t[1], t[2], lum(t[0], t[1], t[2])], w = [1, 1, 1, 3];
  for (let it = 0; it < 14; it++) for (let i = 0; i < n; i++) {
    const q = [1, 1, 1, 0], A = [0, 0, 0, 0]; for (let h = 0; h < 3; h++) { for (let j = 0; j < n; j++) if (j !== i) q[h] *= 1 - c[j] * (1 - I[j][h]); A[h] = q[h] * (I[i][h] - 1); }
    q[3] = lum(q[0], q[1], q[2]); A[3] = lum(A[0], A[1], A[2]); let u = 0, v = 1e-9; for (let h = 0; h < 4; h++) { u += w[h] * A[h] * (T[h] - q[h]); v += w[h] * A[h] * A[h]; } c[i] = c01(u / v);
  }
  return c;
}
export function riso(src, o, out) {
  const { data, width: W, height: H } = src, D = out.data, n = o.inks === "three" ? 3 : 2, I = [o.a, o.b, o.c].slice(0, n).map((x) => hex(x).map((v) => v / 255)), k = 1 + o.contrast * 1.6, adj = (v) => c01((v - 0.5) * k + 0.5 + o.light), byTone = o.split === "tone";
  const order = I.map((x, i) => [lum(x[0], x[1], x[2]), i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]).map((x) => x[1]); // lightest ink first: it takes the highlights, the darkest takes the shadows
  let L = null; if (!byTone) { L = new Float32Array(N * N * N * n); for (let r = 0; r < N; r++) for (let g = 0; g < N; g++) for (let b = 0; b < N; b++) { const c = solve([r / (N - 1), g / (N - 1), b / (N - 1)], I, n); for (let i = 0; i < n; i++) L[((r * N + g) * N + b) * n + i] = c[i]; } }
  const F = new Float32Array(W * H * 3).fill(1), E = new Float32Array(W * H).fill(1), S = new Float64Array((W + 1) * (H + 1)), px = (src.unit || W / 1080) * (o.zoom || 1), w1 = W + 1, m = o.shift * px;
  for (let i = 0; i < n; i++) {
    const rank = order.indexOf(i);
    for (let y = 0; y < H; y++) { let sum = 0; for (let x = 0; x < W; x++) {
      const q = (y * W + x) * 4, al = data[q + 3] / 255; let c = 0;
      if (al > 0) { let r = data[q] / 255, g = data[q + 1] / 255, b = data[q + 2] / 255; const l = lum(r, g, b);
        if (byTone) { const d = 1 - adj(l); c = n === 2 ? (rank === 0 ? d * 1.45 : (d - 0.34) / 0.56) : rank === 0 ? d * 1.9 : rank === 1 ? (d - 0.2) / 0.5 : (d - 0.5) / 0.42; }
        else { r = adj(l + (r - l) * 1.3) * (N - 1); g = adj(l + (g - l) * 1.3) * (N - 1); b = adj(l + (b - l) * 1.3) * (N - 1); const r0 = Math.min(N - 2, Math.floor(r)), g0 = Math.min(N - 2, Math.floor(g)), b0 = Math.min(N - 2, Math.floor(b)), fr = r - r0, fg = g - g0, fb = b - b0;
          for (let e = 0; e < 8; e++) { const er = e >> 2, eg = (e >> 1) & 1, eb = e & 1; c += (er ? fr : 1 - fr) * (eg ? fg : 1 - fg) * (eb ? fb : 1 - fb) * L[(((r0 + er) * N + g0 + eg) * N + b0 + eb) * n + i]; } }
        c = c01(c01(c) * o.amount) * al; }
      sum += c; S[(y + 1) * w1 + x + 1] = S[y * w1 + x + 1] + sum; } }
    const mean = (x, y, r) => { const x0 = Math.max(0, Math.min(W - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H, Math.floor(y + r) + 1)); return (S[y1 * w1 + x1] - S[y0 * w1 + x1] - S[y1 * w1 + x0] + S[y0 * w1 + x0]) / ((x1 - x0) * (y1 - y0)); };
    // Ink 1 stays put. The others slide and tilt a touch, the way paper does on its second trip through the machine.
    const dir = ((o.turn + (i === 2 ? 130 : 0)) * Math.PI) / 180, far = i === 0 ? 0 : i === 1 ? m : m * 0.75, dx = Math.cos(dir) * far, dy = Math.sin(dir) * far, th = i === 0 ? 0 : (i === 1 ? 1 : -1) * o.shift * 0.00022, cr = Math.cos(th), sr = Math.sin(th);
    const cell = Math.max(1, o.size * px), sharp = 2.5 + Math.min(6, cell) * 0.9, an = ([75, 15, 45][i] * Math.PI) / 180, cs = Math.cos(an), sn = Math.sin(an), dc = Math.max(2, cell), seed = i * 137, big = W / 5, fine = Math.max(1, px) * 1.4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x + 0.5 - W / 2 - dx, Y = y + 0.5 - H / 2 - dy, U = X * cr + Y * sr, V = -X * sr + Y * cr, sx = U + W / 2, sy = V + H / 2; let ink;
      if (o.texture === "dots") { const u = (U * cs + V * sn) / dc, v = (-U * sn + V * cs) / dc, cu = Math.floor(u) + 0.5, cv = Math.floor(v) + 0.5; let c = mean((cu * cs - cv * sn) * dc + W / 2, (cu * sn + cv * cs) * dc + H / 2, dc / 2); c += (mean(sx, sy, dc * 0.16) - c) * 0.5; ink = c < 0.02 ? 0 : c01((reach.round(Math.min(1, c)) - Math.sqrt((u - cu) * (u - cu) + (v - cv) * (v - cv))) * dc + 0.5); }
      else { const c = mean(sx, sy, o.texture === "grain" ? cell * 0.35 : cell * 0.8); if (o.texture === "grain") { const t = ss(0.12, 0.88, noise(sx / cell + seed, sy / cell + seed)); ink = c < 0.012 ? 0 : c01((c * (1 + 1 / sharp) - 0.5 / sharp - t) * sharp + 0.5); } else ink = c; }
      if (o.worn > 0 && ink > 0) ink *= (1 - o.worn * 0.45 * noise(sx / big + seed + 9, sy / big + seed + 9)) * (1 - o.worn * 0.75 * ss(0.66, 0.93, noise(sx / fine + seed + 41, sy / fine + seed + 41)));
      if (ink > 0) { const p = y * W + x; F[p * 3] *= 1 - ink * (1 - I[i][0]); F[p * 3 + 1] *= 1 - ink * (1 - I[i][1]); F[p * 3 + 2] *= 1 - ink * (1 - I[i][2]); E[p] *= 1 - ink; }
    }
  }
  const P = o.paper === "none" ? null : hex(o.paper);
  for (let p = 0; p < W * H; p++) {
    const pa = !P ? 0 : o.cut ? data[p * 4 + 3] / 255 : 1, ia = 1 - E[p], al = pa + (1 - pa) * ia;
    for (let h = 0; h < 3; h++) { const f = F[p * 3 + h], own = ia > 0 ? c01((f - E[p]) / ia) * 255 : 0; D[p * 4 + h] = al > 0 ? ((P ? P[h] * f : 0) * pa + own * ia * (1 - pa)) / al : 0; }
    D[p * 4 + 3] = al * 255;
  }
  return out;
}
