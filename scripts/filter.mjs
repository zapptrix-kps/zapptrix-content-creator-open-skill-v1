// src/fx/cli.js
import "./lib/paths.mjs"; import { localOnly } from "./lib/local_only.mjs"; import { spawnSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// src/fx/halftone.js
var LOOKS = {
  Newspaper: { shape: "round", size: 11, angle: 27, layout: "straight", stretch: 1, detail: 0.8, contrast: 0.45, light: -0.08, clean: 0.02, rough: 0.55, ink: "#312a22", paper: "#f3d9ac" },
  Poster: { shape: "round", size: 10, angle: 0, layout: "staggered", stretch: 1.25, detail: 0.55, contrast: 0.6, light: 0, clean: 0.04, rough: 0.3, ink: "#178a6e", paper: "#fbf6e3" },
  "Big dots": { shape: "round", size: 17, angle: 0, layout: "straight", stretch: 1, detail: 0, contrast: 0.45, light: 0.05, clean: 0.03, rough: 0, ink: "#f72d5e", paper: "#fdf7ea" },
  Stencil: { shape: "round", size: 21, angle: 0, layout: "straight", stretch: 1, detail: 0.35, contrast: 0.95, light: 0.1, clean: 0.1, rough: 0.05, ink: "#1c1f1e", paper: "#ffffff" },
  Dashes: { shape: "round", size: 7.5, angle: 0, layout: "staggered", stretch: 1.7, detail: 0.6, contrast: 0.5, light: 0.05, clean: 0.08, rough: 0.2, ink: "#b8372f", paper: "#efecd8" },
  Photocopy: { shape: "round", size: 7, angle: 45, layout: "straight", stretch: 1, detail: 0.9, contrast: 1.1, light: 0.08, clean: 0.06, rough: 0.7, ink: "#262424", paper: "#fef6e8" },
  Lines: { shape: "line", size: 11, angle: 20, layout: "straight", stretch: 1, detail: 0.6, contrast: 0.5, light: 0, clean: 0.03, rough: 0.15, ink: "#2a2140", paper: "#c0a8f5" }
};
var SHAPES = ["round", "diamond", "square", "line"];
var hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
var c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
var ss = (a, b, v) => {
  const t = c01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var rnd = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
var noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = rnd(i, j), q = rnd(i + 1, j), r = rnd(i, j + 1), s = rnd(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
};
var reach = { round: (c) => c < 0.72 ? Math.sqrt(c / Math.PI) : 0.4787 + (0.75 - 0.4787) * Math.pow((c - 0.72) / 0.28, 1.35), diamond: (c) => c < 0.5 ? Math.sqrt(c / 2) : 1 - Math.sqrt((1 - c) / 2), square: (c) => Math.sqrt(c) / 2, line: (c) => c / 2 };
var dist = { round: (u, v) => Math.sqrt(u * u + v * v), diamond: (u, v) => Math.abs(u) + Math.abs(v), square: (u, v) => Math.max(Math.abs(u), Math.abs(v)), line: (u, v) => Math.abs(v) };
function halftone(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, S = new Float64Array((W2 + 1) * (H2 + 1)), k = 1 + o2.contrast * 1.6;
  for (let y = 0; y < H2; y++) {
    let sum = 0;
    for (let x = 0; x < W2; x++) {
      const i = (y * W2 + x) * 4, a = data[i + 3] / 255, l = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255 * a + (1 - a);
      sum += c01((l - 0.5) * k + 0.5 + o2.light);
      S[(y + 1) * (W2 + 1) + x + 1] = S[y * (W2 + 1) + x + 1] + sum;
    }
  }
  const mean = (x, y, r) => {
    const x0 = Math.max(0, Math.min(W2 - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H2 - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W2, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H2, Math.floor(y + r) + 1)), w = W2 + 1;
    return (S[y1 * w + x1] - S[y0 * w + x1] - S[y1 * w + x0] + S[y0 * w + x0]) / ((x1 - x0) * (y1 - y0));
  };
  const cell = Math.max(2, o2.size * (src.unit || W2 / 1080) * (o2.zoom || 1)), an = o2.angle * Math.PI / 180, cs = Math.cos(an), sn = Math.sin(an), st = o2.stretch, stag = o2.layout === "staggered", I = hex(o2.ink), clear = o2.paper === "none", P = clear ? [255, 255, 255] : hex(o2.paper), rf = reach[o2.shape], df = dist[o2.shape], ns = cell / 4.5, fine = Math.max(1, (src.unit || W2 / 1080) * (o2.zoom || 1));
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const X = (x + 0.5 - W2 / 2) / cell, Y = (y + 0.5 - H2 / 2) / cell;
    let u = X * cs + Y * sn, v = (-X * sn + Y * cs) / st;
    const row = Math.floor(v), off = stag && row & 1 ? 0.5 : 0;
    const col = Math.floor(u + off);
    u = u + off - col - 0.5;
    v = v - row - 0.5;
    const cu = col + 0.5 - off, cv = (row + 0.5) * st, cx = (cu * cs - cv * sn) * cell + W2 / 2, cy = (cu * sn + cv * cs) * cell + H2 / 2;
    let g = mean(cx, cy, cell / 2);
    if (o2.detail > 0) g += (mean(x, y, cell * 0.16) - g) * o2.detail;
    let c = 1 - g;
    c = c < o2.clean ? 0 : c > 0.995 ? 1 : c;
    let d = rf(c) - df(u, v);
    if (o2.rough > 0) d += (noise(x / ns, y / ns) - 0.5) * o2.rough * 0.3;
    let ink2 = c === 0 ? 0 : c01(d * cell * (o2.shape === "round" ? 1 : 0.9) + 0.5);
    if (o2.rough > 0) ink2 *= 1 - o2.rough * 0.55 * ss(0.62, 0.95, noise(x / fine / 1.3 + 71, y / fine / 1.3 + 13));
    const i = (y * W2 + x) * 4;
    if (clear) {
      D[i] = I[0];
      D[i + 1] = I[1];
      D[i + 2] = I[2];
      D[i + 3] = Math.round(ink2 * 255);
    } else {
      D[i] = P[0] + (I[0] - P[0]) * ink2;
      D[i + 1] = P[1] + (I[1] - P[1]) * ink2;
      D[i + 2] = P[2] + (I[2] - P[2]) * ink2;
      D[i + 3] = o2.cut ? data[i + 3] : 255;
    }
  }
  return out;
}

// src/fx/riso.js
var RISO = {
  Zine: { inks: "two", a: "#ff5a94", b: "#1c58bd", c: "#ffd23f", paper: "#f7f2e6", split: "tone", texture: "grain", size: 3, shift: 7, turn: 30, contrast: 0.45, light: 0.02, amount: 0.95, worn: 0.3 },
  "Three inks": { inks: "three", a: "#ffcf33", b: "#ff5480", c: "#1f62c4", paper: "#faf6ec", split: "colour", texture: "grain", size: 2.5, shift: 4, turn: 20, contrast: 0.35, light: 0.02, amount: 1, worn: 0.2 },
  Tangerine: { inks: "two", a: "#ff8a3d", b: "#12645f", c: "#ffd86b", paper: "#fbf4e2", split: "tone", texture: "grain", size: 4, shift: 6, turn: 200, contrast: 0.55, light: 0.04, amount: 1, worn: 0.35 },
  "Comic dots": { inks: "three", a: "#ffd400", b: "#ff4a6e", c: "#0f7fc9", paper: "#fffaf0", split: "colour", texture: "dots", size: 10, shift: 4, turn: 320, contrast: 0.5, light: 0.04, amount: 1, worn: 0.1 },
  Misprint: { inks: "two", a: "#ff4b3e", b: "#1fa37a", c: "#ffd23f", paper: "#f6f1e6", split: "tone", texture: "grain", size: 3, shift: 24, turn: 15, contrast: 0.6, light: 0.05, amount: 0.95, worn: 0.3 },
  Faded: { inks: "two", a: "#f2a08c", b: "#5a6fae", c: "#f0d58a", paper: "#f3ead6", split: "tone", texture: "grain", size: 3.5, shift: 6, turn: 120, contrast: 0.2, light: 0.08, amount: 0.75, worn: 0.85 },
  "Soft poster": { inks: "three", a: "#ffc24b", b: "#ef6f8f", c: "#4a3fa0", paper: "#fdf7ec", split: "tone", texture: "smooth", size: 3, shift: 9, turn: 45, contrast: 0.5, light: 0.02, amount: 1, worn: 0.15 }
};
var lum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
var N = 33;
function solve(t, I, n) {
  const c = [0.5, 0.5, 0.5], T = [t[0], t[1], t[2], lum(t[0], t[1], t[2])], w = [1, 1, 1, 3];
  for (let it = 0; it < 14; it++) for (let i = 0; i < n; i++) {
    const q = [1, 1, 1, 0], A = [0, 0, 0, 0];
    for (let h = 0; h < 3; h++) {
      for (let j = 0; j < n; j++) if (j !== i) q[h] *= 1 - c[j] * (1 - I[j][h]);
      A[h] = q[h] * (I[i][h] - 1);
    }
    q[3] = lum(q[0], q[1], q[2]);
    A[3] = lum(A[0], A[1], A[2]);
    let u = 0, v = 1e-9;
    for (let h = 0; h < 4; h++) {
      u += w[h] * A[h] * (T[h] - q[h]);
      v += w[h] * A[h] * A[h];
    }
    c[i] = c01(u / v);
  }
  return c;
}
function riso(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, n = o2.inks === "three" ? 3 : 2, I = [o2.a, o2.b, o2.c].slice(0, n).map((x) => hex(x).map((v) => v / 255)), k = 1 + o2.contrast * 1.6, adj = (v) => c01((v - 0.5) * k + 0.5 + o2.light), byTone = o2.split === "tone";
  const order = I.map((x, i) => [lum(x[0], x[1], x[2]), i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]).map((x) => x[1]);
  let L = null;
  if (!byTone) {
    L = new Float32Array(N * N * N * n);
    for (let r = 0; r < N; r++) for (let g = 0; g < N; g++) for (let b = 0; b < N; b++) {
      const c = solve([r / (N - 1), g / (N - 1), b / (N - 1)], I, n);
      for (let i = 0; i < n; i++) L[((r * N + g) * N + b) * n + i] = c[i];
    }
  }
  const F = new Float32Array(W2 * H2 * 3).fill(1), E = new Float32Array(W2 * H2).fill(1), S = new Float64Array((W2 + 1) * (H2 + 1)), px = (src.unit || W2 / 1080) * (o2.zoom || 1), w1 = W2 + 1, m = o2.shift * px;
  for (let i = 0; i < n; i++) {
    const rank = order.indexOf(i);
    for (let y = 0; y < H2; y++) {
      let sum = 0;
      for (let x = 0; x < W2; x++) {
        const q = (y * W2 + x) * 4, al = data[q + 3] / 255;
        let c = 0;
        if (al > 0) {
          let r = data[q] / 255, g = data[q + 1] / 255, b = data[q + 2] / 255;
          const l = lum(r, g, b);
          if (byTone) {
            const d = 1 - adj(l);
            c = n === 2 ? rank === 0 ? d * 1.45 : (d - 0.34) / 0.56 : rank === 0 ? d * 1.9 : rank === 1 ? (d - 0.2) / 0.5 : (d - 0.5) / 0.42;
          } else {
            r = adj(l + (r - l) * 1.3) * (N - 1);
            g = adj(l + (g - l) * 1.3) * (N - 1);
            b = adj(l + (b - l) * 1.3) * (N - 1);
            const r0 = Math.min(N - 2, Math.floor(r)), g0 = Math.min(N - 2, Math.floor(g)), b0 = Math.min(N - 2, Math.floor(b)), fr = r - r0, fg = g - g0, fb = b - b0;
            for (let e = 0; e < 8; e++) {
              const er = e >> 2, eg = e >> 1 & 1, eb = e & 1;
              c += (er ? fr : 1 - fr) * (eg ? fg : 1 - fg) * (eb ? fb : 1 - fb) * L[(((r0 + er) * N + g0 + eg) * N + b0 + eb) * n + i];
            }
          }
          c = c01(c01(c) * o2.amount) * al;
        }
        sum += c;
        S[(y + 1) * w1 + x + 1] = S[y * w1 + x + 1] + sum;
      }
    }
    const mean = (x, y, r) => {
      const x0 = Math.max(0, Math.min(W2 - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H2 - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W2, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H2, Math.floor(y + r) + 1));
      return (S[y1 * w1 + x1] - S[y0 * w1 + x1] - S[y1 * w1 + x0] + S[y0 * w1 + x0]) / ((x1 - x0) * (y1 - y0));
    };
    const dir = (o2.turn + (i === 2 ? 130 : 0)) * Math.PI / 180, far = i === 0 ? 0 : i === 1 ? m : m * 0.75, dx = Math.cos(dir) * far, dy = Math.sin(dir) * far, th = i === 0 ? 0 : (i === 1 ? 1 : -1) * o2.shift * 22e-5, cr = Math.cos(th), sr = Math.sin(th);
    const cell = Math.max(1, o2.size * px), sharp = 2.5 + Math.min(6, cell) * 0.9, an = [75, 15, 45][i] * Math.PI / 180, cs = Math.cos(an), sn = Math.sin(an), dc = Math.max(2, cell), seed = i * 137, big = W2 / 5, fine = Math.max(1, px) * 1.4;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const X = x + 0.5 - W2 / 2 - dx, Y = y + 0.5 - H2 / 2 - dy, U = X * cr + Y * sr, V = -X * sr + Y * cr, sx = U + W2 / 2, sy = V + H2 / 2;
      let ink2;
      if (o2.texture === "dots") {
        const u = (U * cs + V * sn) / dc, v = (-U * sn + V * cs) / dc, cu = Math.floor(u) + 0.5, cv = Math.floor(v) + 0.5;
        let c = mean((cu * cs - cv * sn) * dc + W2 / 2, (cu * sn + cv * cs) * dc + H2 / 2, dc / 2);
        c += (mean(sx, sy, dc * 0.16) - c) * 0.5;
        ink2 = c < 0.02 ? 0 : c01((reach.round(Math.min(1, c)) - Math.sqrt((u - cu) * (u - cu) + (v - cv) * (v - cv))) * dc + 0.5);
      } else {
        const c = mean(sx, sy, o2.texture === "grain" ? cell * 0.35 : cell * 0.8);
        if (o2.texture === "grain") {
          const t = ss(0.12, 0.88, noise(sx / cell + seed, sy / cell + seed));
          ink2 = c < 0.012 ? 0 : c01((c * (1 + 1 / sharp) - 0.5 / sharp - t) * sharp + 0.5);
        } else ink2 = c;
      }
      if (o2.worn > 0 && ink2 > 0) ink2 *= (1 - o2.worn * 0.45 * noise(sx / big + seed + 9, sy / big + seed + 9)) * (1 - o2.worn * 0.75 * ss(0.66, 0.93, noise(sx / fine + seed + 41, sy / fine + seed + 41)));
      if (ink2 > 0) {
        const p = y * W2 + x;
        F[p * 3] *= 1 - ink2 * (1 - I[i][0]);
        F[p * 3 + 1] *= 1 - ink2 * (1 - I[i][1]);
        F[p * 3 + 2] *= 1 - ink2 * (1 - I[i][2]);
        E[p] *= 1 - ink2;
      }
    }
  }
  const P = o2.paper === "none" ? null : hex(o2.paper);
  for (let p = 0; p < W2 * H2; p++) {
    const pa = !P ? 0 : o2.cut ? data[p * 4 + 3] / 255 : 1, ia = 1 - E[p], al = pa + (1 - pa) * ia;
    for (let h = 0; h < 3; h++) {
      const f2 = F[p * 3 + h], own = ia > 0 ? c01((f2 - E[p]) / ia) * 255 : 0;
      D[p * 4 + h] = al > 0 ? ((P ? P[h] * f2 : 0) * pa + own * ia * (1 - pa)) / al : 0;
    }
    D[p * 4 + 3] = al * 255;
  }
  return out;
}

// src/fx/util.js
var lum2 = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
var unit = (src, o2) => (src.unit || src.width / 1080) * (o2.zoom || 1);
var curve = (o2) => {
  const k = 1 + (o2.contrast || 0) * 1.6;
  return (v) => c01((v - 0.5) * k + 0.5 + (o2.light || 0));
};
function averager(W2, H2, get) {
  const S = new Float64Array((W2 + 1) * (H2 + 1)), w = W2 + 1;
  for (let y = 0; y < H2; y++) {
    let s = 0;
    for (let x = 0; x < W2; x++) {
      s += get(y * W2 + x);
      S[(y + 1) * w + x + 1] = S[y * w + x + 1] + s;
    }
  }
  return (x, y, r) => {
    const x0 = Math.max(0, Math.min(W2 - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H2 - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W2, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H2, Math.floor(y + r) + 1));
    return (S[y1 * w + x1] - S[y0 * w + x1] - S[y1 * w + x0] + S[y0 * w + x0]) / ((x1 - x0) * (y1 - y0));
  };
}
var grey = (d) => (p) => {
  const i = p * 4, a = d[i + 3] / 255;
  return lum2(d[i], d[i + 1], d[i + 2]) / 255 * a + 1 - a;
};
function print(D, i, ink2, I, P, cut, a) {
  const pa = !P ? 0 : cut ? a / 255 : 1, al = pa + (1 - pa) * ink2;
  if (al <= 0) {
    D[i] = I[0];
    D[i + 1] = I[1];
    D[i + 2] = I[2];
    D[i + 3] = 0;
    return;
  }
  for (let h = 0; h < 3; h++) D[i + h] = (I[h] * ink2 + (P ? P[h] : 0) * pa * (1 - ink2)) / al;
  D[i + 3] = al * 255;
}
var paperOf = (o2) => o2.paper === "none" ? null : hex(o2.paper);
function glowMap(src, step, keep) {
  const { data, width: W2, height: H2 } = src, s = Math.max(1, Math.round(step)), w = Math.ceil(W2 / s), h = Math.ceil(H2 / s);
  let A = new Float32Array(w * h * 3), n = new Float32Array(w * h);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4, p = (y / s | 0) * w + (x / s | 0), a = data[i + 3] / 255, l = lum2(data[i], data[i + 1], data[i + 2]) / 255, k = keep(l) * a;
    A[p * 3] += data[i] / 255 * k;
    A[p * 3 + 1] += data[i + 1] / 255 * k;
    A[p * 3 + 2] += data[i + 2] / 255 * k;
    n[p]++;
  }
  for (let p = 0; p < w * h; p++) for (let q = 0; q < 3; q++) A[p * 3 + q] /= n[p];
  for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const B = new Float32Array(A.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) {
      let t = 0;
      for (let e = -2; e <= 2; e++) t += A[(Math.max(0, Math.min(h - 1, y + dy * e)) * w + Math.max(0, Math.min(w - 1, x + dx * e))) * 3 + q] * [6, 4, 1][Math.abs(e)];
      B[(y * w + x) * 3 + q] = t / 16;
    }
    A = B;
  }
  return (x, y, c) => {
    const u = Math.max(0, Math.min(w - 1.001, x / s - 0.5)), v = Math.max(0, Math.min(h - 1.001, y / s - 0.5)), i = Math.floor(u), j = Math.floor(v), i1 = Math.min(w - 1, i + 1), j1 = Math.min(h - 1, j + 1), f2 = u - i, g = v - j;
    for (let q = 0; q < 3; q++) c[q] = (A[(j * w + i) * 3 + q] * (1 - f2) + A[(j * w + i1) * 3 + q] * f2) * (1 - g) + (A[(j1 * w + i) * 3 + q] * (1 - f2) + A[(j1 * w + i1) * 3 + q] * f2) * g;
  };
}
function levels(d) {
  const H2 = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) {
    H2[Math.round(lum2(d[i], d[i + 1], d[i + 2]))]++;
    n++;
  }
  let a = 0, b = 255, s = 0;
  while (a < 255 && (s += H2[a]) < n * 0.02) a++;
  s = 0;
  while (b > 0 && (s += H2[b]) < n * 0.02) b--;
  return b - a < 24 ? [0, 1] : [a / 255, b / 255];
}
var facet = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v;
};
function distance(W2, H2, on) {
  const INF = 1e12, D = new Float64Array(W2 * H2), n = Math.max(W2, H2), f2 = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let p = 0; p < W2 * H2; p++) D[p] = on(p) ? 0 : INF;
  const line = (len, get, set) => {
    for (let i = 0; i < len; i++) f2[i] = get(i);
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = (f2[q] + q * q - (f2[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (k > 0 && s <= z[k]) {
        k--;
        s = (f2[q] + q * q - (f2[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      if (s <= z[k]) {
        v[k] = q;
        continue;
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) * (q - v[k]) + f2[v[k]]);
    }
  };
  for (let x = 0; x < W2; x++) line(H2, (i) => D[i * W2 + x], (i, d) => {
    D[i * W2 + x] = d;
  });
  for (let y = 0; y < H2; y++) line(W2, (i) => D[y * W2 + i], (i, d) => {
    D[y * W2 + i] = d;
  });
  const R = new Float32Array(W2 * H2);
  for (let p = 0; p < R.length; p++) R[p] = Math.sqrt(D[p]);
  return R;
}

// src/fx/duotone.js
var DUO = {
  "Navy and peach": { colours: "three", a: "#1b2559", b: "#c4607f", c: "#ffdcc2", even: 0.8, contrast: 0.15, light: 0, balance: 0.5, keep: 0, grain: 0.15 },
  Sunset: { colours: "three", a: "#3a1660", b: "#f2543d", c: "#ffe08a", even: 0.8, contrast: 0.2, light: 0, balance: 0.5, keep: 0, grain: 0.15 },
  Lagoon: { colours: "three", a: "#0b2f4a", b: "#1fa79a", c: "#f3f7cf", even: 0.8, contrast: 0.15, light: 0, balance: 0.5, keep: 0, grain: 0.1 },
  Punch: { colours: "three", a: "#15151a", b: "#f0342c", c: "#fff3e0", even: 1, contrast: 0.9, light: 0.02, balance: 0.5, keep: 0, grain: 0.25 },
  Lilac: { colours: "two", a: "#3b2a78", b: "#9a7be0", c: "#f1e9ff", even: 0.7, contrast: 0.05, light: 0.04, balance: 0.5, keep: 0, grain: 0.08 },
  "Soft tint": { colours: "three", a: "#3a3f5c", b: "#d99a86", c: "#fff4e6", even: 0.6, contrast: 0, light: 0.04, balance: 0.45, keep: 0.45, grain: 0.05 },
  Forest: { colours: "two", a: "#12352b", b: "#7fae5a", c: "#f2ecc8", even: 0.8, contrast: 0.2, light: 0, balance: 0.5, keep: 0, grain: 0.2 }
};
function duotone(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, A = hex(o2.a), B = hex(o2.b), C = hex(o2.c), adj = curve(o2), three = o2.colours === "three", [lo, hi] = o2.levels || levels(data), a0 = lo * o2.even, a1 = 1 + (hi - 1) * o2.even, px = unit(src, o2), m = Math.max(0.05, Math.min(0.95, o2.balance)), pw = Math.log(0.5) / Math.log(m), f2 = o2.frame || 0, g = Math.max(1, px * 1.6);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4;
    let t = Math.pow(adj(c01((lum2(data[i], data[i + 1], data[i + 2]) / 255 - a0) / (a1 - a0))), pw);
    if (o2.grain > 0) t = c01(t + (noise(x / g + f2 * 61, y / g + f2 * 17) - 0.5) * o2.grain * 0.4);
    for (let h = 0; h < 3; h++) {
      const c = three ? t < 0.5 ? A[h] + (B[h] - A[h]) * t * 2 : B[h] + (C[h] - B[h]) * (t * 2 - 1) : A[h] + (C[h] - A[h]) * t;
      D[i + h] = c + (data[i + h] - c) * o2.keep;
    }
    D[i + 3] = data[i + 3];
  }
  return out;
}

// src/fx/papercut.js
var PAPERCUT = {
  "Clean scissors": { edge: "clean", border: 16, rough: 0.2, texture: 0.4, shadow: 0.6, tape: "none", shape: 1, paper: "#ffffff", desk: "#c3aef0" },
  "Rough scissors": { edge: "rough", border: 24, rough: 0.7, texture: 0.5, shadow: 0.6, tape: "none", shape: 3, paper: "#fffdf6", desk: "#fcbf32" },
  "Torn page": { edge: "torn", border: 22, rough: 0.7, texture: 0.8, shadow: 0.7, tape: "none", shape: 2, paper: "#f1e8d6", desk: "#35bcad" },
  Sticker: { edge: "sticker", border: 20, rough: 0, texture: 0, shadow: 0.45, tape: "none", shape: 1, paper: "#ffffff", desk: "#f75c2c" },
  Taped: { edge: "rough", border: 20, rough: 0.4, texture: 0.6, shadow: 0.7, tape: "one", shape: 5, paper: "#fffdf6", desk: "#8fb8de" },
  "Colour card": { edge: "rough", border: 40, rough: 0.8, texture: 0.6, shadow: 0.7, tape: "none", shape: 7, paper: "#fcbf32", desk: "#f6f1e6" },
  "Torn and taped": { edge: "torn", border: 30, rough: 0.9, texture: 0.9, shadow: 0.8, tape: "two", shape: 4, paper: "#ffffff", desk: "#e8a6a1" }
};
var papercutPad = (o2) => o2.border * (1.6 + o2.rough) + 14 + o2.shadow * 44 + (o2.tape === "none" ? 0 : 40);
function papercut(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, px = unit(src, o2), n = W2 * H2, b = o2.border * px, g = b * { clean: 2, rough: 1.2, torn: 0.7, sticker: 2.6 }[o2.edge] + 2, P = hex(o2.paper), seed = o2.shape * 31.7 + (o2.frame || 0) * 7.3;
  const Z = Math.ceil(g) + 3, zw = W2 + Z * 2, zh = H2 + Z * 2, d1 = distance(zw, zh, (p) => {
    const x = p % zw - Z, y = (p / zw | 0) - Z;
    return x >= 0 && y >= 0 && x < W2 && y < H2 && data[(y * W2 + x) * 4 + 3] > 127;
  }), d2 = distance(zw, zh, (p) => d1[p] > b + g), sd = new Float32Array(n), core = o2.edge === "torn" ? new Float32Array(n) : null;
  let top = new Int32Array(W2).fill(H2), left = W2, right = 0;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const p = y * W2 + x;
    let s = d2[(y + Z) * zw + x + Z] - g - 0.5;
    const X = x / px, Y = y / px;
    if (s > -b * 2 - 4 && s < b * 2 + 4) {
      if (o2.edge === "clean") s += (noise(X / 70 + seed, Y / 70) - 0.5) * o2.rough * b * 0.7;
      else if (o2.edge === "rough") s += (facet(X / 95 + seed, Y / 95 + seed) - 0.5) * o2.rough * b * 1.7;
      else if (o2.edge === "torn") {
        const near = c01(1.15 + s / (b * 0.7)), f2 = (noise(X / 80 + seed, Y / 80) - 0.5) * 1.1 + (noise(X / 24 + seed, Y / 24 + 5) - 0.5) * 0.6 * near + (noise(X / 7 + seed, Y / 7 + 9) - 0.5) * 0.28 * near + (noise(X / 2.4, Y / 2.4 + seed) - 0.5) * 0.14 * near;
        s += f2 * o2.rough * b * 1.25;
        core[p] = s - b * (0.1 + 0.75 * noise(X / 30 + seed + 40, Y / 30)) - (noise(X / 4 + 11, Y / 4 + seed) - 0.5) * 5 * px;
      }
    }
    sd[p] = s;
    if (s > 0) {
      if (y < top[x]) top[x] = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  const R = Math.max(1, 34 * px * o2.shadow), ox = Math.round(5 * px * o2.shadow), oy = Math.round(13 * px * o2.shadow), d3 = o2.shadow > 0 ? distance(W2, H2, (p) => sd[p] > R * 0.3) : null, back2 = o2.back === "colour" ? hex(o2.desk) : null;
  const strips = o2.tape === "none" ? [] : (o2.tape === "one" ? [[0.5, -4]] : [[0.16, -40], [0.84, 38]]).map(([k, deg]) => {
    const x = Math.round(left + (right - left) * k);
    let t = H2;
    for (let e = -12; e <= 12; e++) t = Math.min(t, top[Math.max(0, Math.min(W2 - 1, Math.round(x + e * px)))]);
    const a = deg * Math.PI / 180;
    return [x, t + 8 * px, Math.cos(a), Math.sin(a)];
  });
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const p = y * W2 + x, i = p * 4, X = x / px, Y = y / px, pa = c01(sd[p] + 0.5);
    let sa = 0;
    if (d3) {
      const q = Math.max(0, Math.min(H2 - 1, y - oy)) * W2 + Math.max(0, Math.min(W2 - 1, x - ox)), f2 = c01(1 - d3[q] / (R * 1.3));
      sa = f2 * f2 * 0.42 * Math.min(1, 0.4 + o2.shadow);
    }
    const fib = o2.texture > 0 ? ((noise(X / 2.2, Y / 2.2) - 0.5) * 0.09 + (noise(X / 28 + 7, Y / 9) - 0.5) * 0.06 + (noise(X / 160, Y / 160 + 3) - 0.5) * 0.07) * o2.texture : 0, ph = data[i + 3] / 255, lip = o2.edge === "sticker" ? 0 : (1 - ss(0, 3 * px, sd[p])) * -0.07, shine = o2.edge === "sticker" ? 0.13 * ss(0.03, 0, Math.abs((x + y * 0.7) / (W2 + H2 * 0.7) - 0.4) - 0.05) + 0.1 * ss(0.012, 0, Math.abs((x + y * 0.7) / (W2 + H2 * 0.7) - 0.51) - 8e-3) : 0, c = [0, 0, 0];
    for (let h = 0; h < 3; h++) {
      let v = P[h] / 255;
      if (core && core[p] < 0) v = 1 - (1 - v) * 0.25 - 0.05 * noise(X / 3, Y / 3 + 60);
      v += fib + lip;
      v = v * (1 - ph) + (data[i + h] / 255 + fib * 0.8) * ph;
      c[h] = c01(v + (1 - v) * shine);
    }
    let al = pa + (1 - pa) * sa;
    if (al > 0) for (let h = 0; h < 3; h++) c[h] = (c[h] * pa + 0.06 * (1 - pa) * sa) / al;
    for (const [tx, ty, cs, sn] of strips) {
      const u = ((x - tx) * cs + (y - ty) * sn) / px, v = (-(x - tx) * sn + (y - ty) * cs) / px, zig = Math.abs((v + 60) / 9 % 1 - 0.5) * 9, ta = c01((92 - zig - Math.abs(u)) * px + 0.5) * c01((27 - Math.abs(v)) * px + 0.5) * 0.74;
      if (ta > 0) {
        const na = al + (1 - al) * ta, sh = (noise(u / 5, v / 40 + 3) - 0.5) * 0.07 + (Math.abs(v) > 25 ? -0.05 : 0), T = [0.95, 0.89, 0.7];
        for (let h = 0; h < 3; h++) c[h] = c01(((T[h] + sh) * ta + c[h] * al * (1 - ta)) / na);
        al = na;
      }
    }
    if (back2) {
      for (let h = 0; h < 3; h++) c[h] = c[h] * al + back2[h] / 255 * (1 - al);
      al = 1;
    }
    D[i] = c[0] * 255;
    D[i + 1] = c[1] * 255;
    D[i + 2] = c[2] * 255;
    D[i + 3] = al * 255;
  }
  return out;
}

// src/fx/dither.js
var DITHER = {
  "One bit": { count: "2", match: "tone", method: "spread", a: "#17171c", b: "#f4f1e8", c: "#35bcad", d: "#fcbf32", e: "#c3aef0", f: "#2a54d6", size: 4, contrast: 0.45, light: 0.06 },
  "Old computer": { count: "4", match: "colour", method: "pattern", a: "#0c0c14", b: "#e23d8f", c: "#2fc6c8", d: "#f6f6ee", e: "#fcbf32", f: "#2a54d6", size: 6, contrast: 0.45, light: 0.04 },
  Handheld: { count: "4", match: "tone", method: "pattern", a: "#16331f", b: "#3f6b33", c: "#8fa93a", d: "#cfd97a", e: "#fcbf32", f: "#2a54d6", size: 8, contrast: 0.35, light: 0.02 },
  Arcade: { count: "6", match: "colour", method: "pattern", a: "#14122b", b: "#e8402f", c: "#ffc93c", d: "#2c8f5a", e: "#2f5fd0", f: "#fff3dc", size: 7, contrast: 0.4, light: 0.02 },
  Candy: { count: "4", match: "tone", method: "spread", a: "#3a1d6e", b: "#f0508a", c: "#ffab6b", d: "#fff1c9", e: "#2f5fd0", f: "#35bcad", size: 5, contrast: 0.35, light: 0.02 },
  "Big blocks": { count: "6", match: "colour", method: "pattern", a: "#17171c", b: "#f75c2c", c: "#fcbf32", d: "#35bcad", e: "#2a54d6", f: "#fbf6ea", size: 16, contrast: 0.4, light: 0.04 },
  Static: { count: "2", match: "tone", method: "random", a: "#1d2f8f", b: "#f7efe0", c: "#35bcad", d: "#fcbf32", e: "#c3aef0", f: "#2a54d6", size: 3, contrast: 0.4, light: 0.04 }
};
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, s = Math.max(1, Math.round(o2.size * unit(src, o2))), w = Math.ceil(W2 / s), h = Math.ceil(H2 / s), n = +o2.count, C = "abcdef".slice(0, n).split("").map((k) => hex(o2[k])).sort((p, q) => lum2(...p) - lum2(...q)), adj = curve(o2), tone = o2.match === "tone", V = new Float32Array(w * h * 3), A = new Float32Array(w * h), N2 = new Float32Array(w * h), f2 = o2.frame || 0;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4, p = (y / s | 0) * w + (x / s | 0), a = data[i + 3] / 255;
    N2[p]++;
    A[p] += a;
    for (let q = 0; q < 3; q++) V[p * 3 + q] += data[i + q] / 255 * a + 1 - a;
  }
  for (let p = 0; p < w * h; p++) {
    const r = V[p * 3] / N2[p], g = V[p * 3 + 1] / N2[p], b = V[p * 3 + 2] / N2[p], l = lum2(r, g, b);
    A[p] /= N2[p];
    if (tone) V[p * 3] = adj(l) * (n - 1);
    else {
      V[p * 3] = adj(l + (r - l) * 1.35);
      V[p * 3 + 1] = adj(l + (g - l) * 1.35);
      V[p * 3 + 2] = adj(l + (b - l) * 1.35);
    }
  }
  const pick = new Uint8Array(w * h), near = (r, g, b) => {
    let m = 0, best = 1e9;
    for (let k = 0; k < n; k++) {
      const x = r - C[k][0] / 255, y = g - C[k][1] / 255, z = b - C[k][2] / 255, d = x * x * 0.3 + y * y * 0.59 + z * z * 0.2 + lum2(x, y, z) ** 2 * 0.8;
      if (d < best) {
        best = d;
        m = k;
      }
    }
    return m;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, t = o2.method === "pattern" ? (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 : o2.method === "random" ? rnd(x + f2 * 91, y + f2 * 37) : 0.5;
    let e;
    if (tone) {
      const v = V[p * 3], k = Math.max(0, Math.min(n - 1, Math.floor(v + t)));
      pick[p] = k;
      e = [v - k, 0, 0];
    } else {
      const q = (t - 0.5) * 0.55, r = V[p * 3], g = V[p * 3 + 1], b = V[p * 3 + 2], k = near(r + q, g + q, b + q);
      pick[p] = k;
      e = [r - C[k][0] / 255, g - C[k][1] / 255, b - C[k][2] / 255];
    }
    if (o2.method === "spread") for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && X < w && Y < h) for (let q = 0; q < (tone ? 1 : 3); q++) V[(Y * w + X) * 3 + q] += e[q] / 8;
    }
  }
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4, p = (y / s | 0) * w + (x / s | 0), c = C[pick[p]];
    D[i] = c[0];
    D[i + 1] = c[1];
    D[i + 2] = c[2];
    D[i + 3] = o2.paper === "none" && (pick[p] === n - 1 || A[p] < 0.5) || o2.cut && A[p] < 0.5 ? 0 : 255;
  }
  return out;
}

// src/fx/engrave.js
var ENGRAVE = {
  Banknote: { style: "lines", size: 9, angle: 18, relief: 0.75, wobble: 0, weight: 1, contrast: 0.35, light: 0.02, clean: 0.03, ink: "#1f5a44", paper: "#f1efdc" },
  Woodcut: { style: "lines", size: 14, angle: 0, relief: 0.25, wobble: 0.7, weight: 1.15, contrast: 0.95, light: 0.04, clean: 0.1, ink: "#1c1917", paper: "#f3e6cc" },
  "Cross-hatch": { style: "hatch", size: 9, angle: 38, relief: 0, wobble: 0.35, weight: 1, contrast: 0.45, light: 0.06, clean: 0.06, ink: "#25222b", paper: "#fbf8f0" },
  "Contour map": { style: "contour", size: 8, angle: 0, relief: 0, wobble: 0, weight: 0.9, contrast: 0.2, light: 0, clean: 0, ink: "#8a4a24", paper: "#f5eed9" },
  Waves: { style: "waves", size: 13, angle: 0, relief: 0.5, wobble: 0, weight: 1.05, contrast: 0.45, light: 0.03, clean: 0.03, ink: "#223f94", paper: "#f7f1e4" },
  Chalkboard: { style: "hatch", size: 11, angle: 55, relief: 0, wobble: 0.6, weight: 0.95, contrast: 0.4, light: -0.04, clean: 0.08, ink: "#f3f1e7", paper: "#22362f" },
  "Fine etching": { style: "lines", size: 6, angle: 52, relief: 0.4, wobble: 0.15, weight: 1, contrast: 0.4, light: 0.02, clean: 0.03, ink: "#2c2440", paper: "#f6f0ea" }
};
function engrave(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, px = unit(src, o2), sp = Math.max(2.5, o2.size * px), I = hex(o2.ink), P = paperOf(o2), adj = curve(o2), G = grey(data), li = lum2(...I) / 255, neg = li > (P ? lum2(...P) / 255 : 0.6), mean = averager(W2, H2, (p) => {
    const a = data[p * 4 + 3];
    const v = adj(G(p));
    return neg ? a < 128 ? 1 : 1 - v : v;
  });
  const dark = new Float32Array(W2 * H2), V = new Float32Array(W2 * H2), f2 = (o2.frame || 0) * 13;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const c = 1 - mean(x, y, sp * 0.22);
    dark[y * W2 + x] = c < o2.clean ? 0 : c;
  }
  const ink2 = new Float32Array(W2 * H2), layer = (deg, width, contour) => {
    const a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const X = x - W2 / 2, Y = y - H2 / 2, u = X * cs + Y * sn;
      let v;
      if (contour) v = mean(x, y, 9 * px) * (260 / o2.size) * 0.5 + mean(x, y, 22 * px) * (260 / o2.size) * 0.5 + 0.25;
      else {
        v = (-X * sn + Y * cs) / sp;
        if (o2.relief) v += (mean(x, y, sp * 0.9) * 0.6 + mean(x, y, sp * 2.4) * 0.4) * o2.relief * 3;
        if (o2.style === "waves") v += 0.55 * Math.sin(u / sp * 0.42);
      }
      if (o2.wobble) v += (noise(x / (26 * px) + deg + f2, y / (26 * px)) - 0.5) * o2.wobble * 0.9;
      V[y * W2 + x] = v;
    }
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const p = y * W2 + x, c = width(dark[p]);
      if (c <= 0) continue;
      const gx = x + 1 < W2 ? V[p + 1] - V[p] : V[p] - V[p - 1], gy = y + 1 < H2 ? V[p + W2] - V[p] : V[p] - V[p - W2], g = Math.max(contour ? 6e-3 / px : 0.12 / sp, Math.sqrt(gx * gx + gy * gy)), fr = V[p] - Math.floor(V[p]);
      let t;
      if (contour) t = (1 + dark[p] * 2.6) * px * o2.weight - Math.abs(fr - 0.5) / g;
      else t = (c * o2.weight * (o2.wobble ? 0.85 + 0.3 * noise(x / (7 * px) + 3, y / (7 * px) + deg) : 1) / 2 - Math.abs(fr - 0.5)) / g;
      const k = c >= 0.985 && !contour ? 1 : c01(t + 0.5);
      ink2[p] = 1 - (1 - ink2[p]) * (1 - k);
    }
  };
  if (o2.style === "hatch") {
    layer(o2.angle, (c) => c01(c * 1.4) * 0.52);
    layer(o2.angle + 88, (c) => c01((c - 0.36) / 0.6) * 0.6);
    layer(o2.angle + 45, (c) => ss(0.66, 1, c));
  } else if (o2.style === "contour") layer(0, () => 1, true);
  else layer(o2.angle, (c) => c * 0.96);
  for (let p = 0; p < W2 * H2; p++) print(D, p * 4, o2.style === "contour" ? ink2[p] * (data[p * 4 + 3] / 255) : ink2[p], I, P, o2.cut, data[p * 4 + 3]);
  return out;
}

// src/fx/glyphs.js
var GLYPHS = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA///MAAAAAAAAAP//zAAAAAAAAAD//8wAAAAAAAAA///MAAAAAAAAAP//zAAAAAAAAAD//8wAAAAAAAAAv//IAAAAAAAAAH//xAAAAAAAAAA//8AAAAAAAAAAO/+AAAAAAAAAADf/QAAAAAAAAAAz/wAAAAAAAAAAL/7AAAAAAAAAAC/+wAAAAAAAAAAr/oAAAAAAAAAAJ/5AAAAAAAAAABrtgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAi7gQAAAAAAAACP//gAAAAAAAAAv//7AAAAAAAAAI//+AAAAAAAAAAIu4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAL//cAb//AAAAAC//3AG//wAAAAAv/9wBv/8AAAAAL//cAb//AAAAAC//3AF//wAAAAAr/9gBP/7AAAAAJ//UAP/+gAAAACP/0AC//kAAAAAb/8wAf/4AAAAAF//IAD/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG3YAACd1QAAAACf9wAA3/MAAAAAv/QAAf/wAAAAAO/xAAP/wAAAAAL/4AAG/6AAAAAE/7AACf9wAAO7vf/ru77/27AE///////////wBP//////////8AFET/9ERH/8REAAAC/9AABv+QAAAABf+gAAn/YAAAAAj/gAAM/zAAAAAL/1AAD/8QAAAADf8gAC/9AAACiI//iIiv/YiABP//////////8AT///////////ACiM/7iIjv+IiAAAC/9AAB//AAAAAA7/IAA//AAAAAAv/gAAb/oAAAAAT/sAAJ/3AAAAAH/5AAC/9AAAAABplAAAiZEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/AAAAAAAAAAAA/wAAAAAAAAAAAP8AAAAAAAAAAAP/MQAAAAAAADrv//+0AAAAAAb//////5AAAABP///////4AAAA3//p/47//yAABP//MP8C7/+AAAf/+wD/AI//oAAH//oA/wAmZkAAB//9AP8AAAAAAAT//3D/AAAAAAAA7//6/wAAAAAAAG////+3IAAAAAAJ//////kQAAAAAH7/////0gAAAAABfP////0QAAAAAAD/r///cAAAAAAA/wPf/9AAAAAAAP8AX//xAAIiIAD/AB//8gAP//MA/wAf//IADP/5AP8Ab//gAAj//5L/F///kAAB7////////iAAAE7///////UAAAADz/////wwAAAAAAN6/6gwAAAAAAAAAP8AAAAAAAAAAAD/AAAAAAAAAAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAS+/pIAAAABzbBv///+MAAAC/9S//qM/8AAAG/5Bv+gAO/yAALv0Qf/gAC/9AAM/zAI/4AAv/QAj/cACP+AAL/0BP/AAAf/kADf8x3+IAAD/+ZJ/+Cv9gAAAJ////9l/6AAAAAH7//VLv0QAAAAAANCAL/0AAAAAAAAAAf/gAAAAAAAAAA//AFXdAAAAAAB3/Nu///TAAAACf90/////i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AAAAAAAAAAAAAAAAAACIiBAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAACIiIj//5iIiAAA//////////8AAP//////////AAD//////////wAAiIiI//+YiIgAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAAiIgQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFu7uQAAAAAAAACv//cAAAAAAAAA7//xAAAAAAAAA///kAAAAAAAAAb//zAAAAAAAAAK//wAAAAAAAAADv/2AAAAAAAAAD//4QAAAAAAAAB//5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACiIiIiIhAAAAABP//////gAAAAAT//////4AAAAAE//////+AAAAAAoiIiIiIQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAN3IAAAAAAAAACP//QAAAAAAAAB///8AAAAAAAABP///wAAAAAAAAL///0AAAAAAAAAv//3AAAAAAAAABe6YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkRDAAAAAAAAAAr/+gAAAAAAAAAe//UAAAAAAAAAb//gAAAAAAAAAL//kAAAAAAAAAL//zAAAAAAAAAH//wAAAAAAAAADf/3AAAAAAAAAD//8gAAAAAAAACf/7AAAAAAAAAA7/9QAAAAAAAABf/+EAAAAAAAAAv/+QAAAAAAAAAf//QAAAAAAAAAf//QAAAAAAAAAM//gAAAAAAAAAP//yAAAAAAAAAI//sAAAAAAAAADv/2AAAAAAAAAE//4QAAAAAAAACv/6AAAAAAAAAB//9AAAAAAAAABv/+AAAAAAAAAAz/+AAAAAAAAAAv//MAAAAAAAAAj//AAAAAAAAAAN//cAAAAAAAAAT//xAAAAAAAAAJ//sAAAAAAAAAHv/1AAAAAAAAAF//4AAAAAAAAAC//5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABRmQgAAAAAAAEz////EAAAAAAj//////4AAAABv///////2AAAB7//oRI7//hAABv/+IAAC7/9gAAr/9wAAAH//oAAL//QAAABP/7AAC//0AAAAT/+wAAv/9AAAAE//sAAL//QAAABP/7AAC//0B+5wT/+wAAv/9C//8k//sAAL//Q///NP/7AAC//0Df/QT/+wAAv/9AF3EE//sAAL//QAAABP/7AAC//0AAAAT/+wAAv/9AAAAE//sAAK//YAAABv/6AACP/8AAAAz/+AAAP//7IAK///MAAAr///7v//+gAAABz//////8EAAAABn/////kQAAAAAAJ6u6cgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG7//0AAAAAAABr///9AAAAAAAPf////QAAAAAB//////0AAAAAE///T7/9AAAAABP/6EO//QAAAAAT/cADv/0AAAAAE0wAA7/9AAAAAAhAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAASIiIu//UiIhAAT/////////9AAE//////////QABP/////////0AAKIiIiIiIiIggAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACQyAAAAAAAAA67//+kgAAAAAH//////5AAAAAf///////8wAAAv//+We///wAAAj//jAAB///MAAM//cAAADf/2AADv/zAAAAr/9wAAREQQAAAK//cAAAAAAAAADf/1AAAAAAAAAE//8QAAAAAAAAHf/7AAAAAAAAAJ//8wAAAAAAAAj//5AAAAAAAAB///wQAAAAAAAH///SAAAAAAAAf//9IAAAAAAAB///0gAAAAAAAH///SAAAAAAAAf//9IAAAAAAAB///0gAAAAAAAF///kIiIiIiAACP////////+wAAj/////////sAAI/////////7AABIiIiIiIiIhgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAv///////+wAAAL////////sAAAC////////7AAAAeqqqqq7/+wAAAAAAAACP/9IAAAAAAAAJ//wQAAAAAAAAr/+xAAAAAAAAG//6AAAAAAAAAM//oAAAAAAAAADv//6BAAAAAAAA7////kAAAAAAAO/////zAAAAAABmZ7///AAAAAAAAAAH//8wAAAAAAAAAN//YAAAAAAAAACv/3AAAAAAAAAAr/+AAAVVUQAAAK//gAAO//QAAAC//3AADP/5AAAC//9QAAf//4EAPf/+EAAB7///7v//9wAAAE7//////6AAAAADz////+cAAAAAAAOKu5YQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAv//RAAAAAAAABv//QAAAAAAAAC7/+QAAAAAAAADP/9EAAAAAAAAH//8wAAAAAAAAP//4AAAAAAAAAM//wAAAAAAAAAj//zAAAAAAAAA///cAAAAAAAAB3//AAAAAAAAACf//MAB4iCAAAE//9wAA7/9AAAHv/7AAAO//QAAJ//4gAADv/0AAC//3AAAA7/9AAAv/9AAAAO//QAAL/////////0AAC/////////9AAAv/////////QAAHqqqqqqr//0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAHiIIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP////////sAAAD////////7AAAA////////+wAAAP//qqqqqqcAAAD//wAAAAAAAAAA//8AAAAAAAAAAP//AAAAAAAAAAD//wAAAAAAAAAA//8CerpyAAAAAP//Tv///mAAAAD//9/////1AAAA////zO///gAAAP//sQAZ//9QAABmZhAAAM//gAAAAAAAAACP/5AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AABIiFAAAAn/+QAAb//AAAAd//cAAD//+iACv//yAAAL///+7///oAAAAt///////RAAAAAr/////6EAAAAAADerunIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAn//hAAAAAAAAA///UAAAAAAAAAz/+wAAAAAAAAB//+IAAAAAAAAC7/9wAAAAAAAACv/8AAAAAAAAAE//8wAAAAAAAAHf/5AAAAAAAAAI//0QAAAAAAAAL//1WbuCAAAAAK//u////4AAAAL//+/////4AAAI///7iM///zAADP/+QAAF//+QAB//9wAAAI//4AA///EAAAAv//EAT//gAAAAD//yAD//4AAAAB//8gAf//MAAABP//AADP/6AAAAz/+wAAb//6IAO///YAAAz///7v///AAAAC3//////9IAAAABr/////kQAAAAAAJ6u6cgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//////////8gAP//////////IAD//////////yAA//////////8gAP//IAAABP/+AAD//yAAAAr/+AAA//8gAAAv//IAAIiIEAAAj/+gAAAAAAAAAe//QAAAAAAAAAb//QAAAAAAAAAM//cAAAAAAAAAT//hAAAAAAAAAK//kAAAAAAAAAL//zAAAAAAAAAI//wAAAAAAAAAHv/2AAAAAAAAAG//4AAAAAAAAADf/4AAAAAAAAAE//8gAAAAAAAACv/7AAAAAAAAAC//9AAAAAAAAACP/9AAAAAAAAAB7/9wAAAAAAAABv//EAAAAAAAAAaIhQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUZlIAAAAAAABM////xQAAAAAI//////+QAAAAb///////9wAAAO//+ESO//4QAAT//1AAA///UAAG//0AAAC//3AABv/8AAAAr/9wAAP//hAAAN//UAAA3/+AAAb//hAAAE//+BB///UAAAAE7//t//9gAAAAACv////TAAAAAAB+////+RAAAAAb//+p7//SAAAAr//TACv//RAAA///IAAB3/9wAAj/+QAAAG//wAAL//YAAAA///AAC//3AAAAT//wAAn//RAAAJ//0AAF//+zABn//5AAAM///+7///8gAAAu///////2AAAAAq/////9QAAAAAACeruoQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACVmQQAAAAAAAFz///+0AAAAAAr//////4AAAACv///////3AAAF///nRI7//yAAC//9IAAC7/+QAB//9QAAAG//4AA///AAAAAf//EAT//gAAAAD//yAD//8AAAAB//8gAf//UAAABv//AADP/9IAAC7//AAAb//+dEjv//gAAAz////////zAAABz////b//wAAAAAfO/YX//0AAAAAAAAAN//oAAAAAAAAAf//iAAAAAAAAAu//YAAAAAAAAAv//AAAAAAAAABf//MAAAAAAAAB7/+QAAAAAAAACf/+EAAAAAAAAE//9QAAAAAAAADP/7AAAAAAAAACZmYgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAndAAAAAAAAAAF//+AAAAAAAAADf//8gAAAAAAAA////QAAAAAAAAM///hAAAAAAAAAt/+UAAAAAAAAAADMQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZ77MAAAAAAAAAr//9AAAAAAAAAP///zAAAAAAAADv//8wAAAAAAAAj//7AAAAAAAAAAarcQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEdzAAAAAAAAAAn//1AAAAAAAAAv///QAAAAAAAAT///8AAAAAAAAB///8AAAAAAAAAG//4wAAAAAAAAABQxAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEu7ugAAAAAAAACf//gAAAAAAAAA3//yAAAAAAAAAv//oAAAAAAAAAX//0AAAAAAAAAJ//0AAAAAAAAADf/3AAAAAAAAAC//8QAAAAAAAABv/6AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQwAAAAAAAAAAXPYAAAAAAAAAbf/2AAAAAAABbf//9gAAAAABfv///pEAAAABjv///oEAAAACnv///XEAAAAAb////FAAAAAAAI//+0AAAAAAAACP/mAAAAAAAAAAj//9YQAAAAAAAF7///5xAAAAAAABjv///oIAAAAAAAF+////owAAAAAAAG3///+yAAAAAAAAXP//9gAAAAAAAABc//YAAAAAAAAAAEv2AAAAAAAAAAAAMwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACiIiIiIiIiCAABP////////9AAAT/////////QAAE/////////0AAAUREREREREQQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFEREREREREEAAE/////////0AABP////////9AAAT/////////QAACiIiIiIiIiCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQwAAAAAAAAAAAI+0AAAAAAAAAACP/8UAAAAAAAAAj///1QAAAAAAADv////WEAAAAAAAOv///+cQAAAAAAAp7///6BAAAAAAABjv///kAAAAAAAAF9//9gAAAAAAAAAH7/YAAAAAAAAW3//2AAAAAAAX7///5AAAAAAo7///5xAAAAAp////1gAAAAA6////xQAAAAAAj///xQAAAAAAAI//tAAAAAAAAACPowAAAAAAAAAAQgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD////aUAAAAAAA//////wgAAAAAP//////4gAAAAD///////wAAAAAAAABTP//QAAAAAAAAAHf/5AAAAAAAAAAj/+wAAAAAAAAAG//sAAAAAAAAACf/6AAAAAAAAAE//9wAAAAADZmr///IAAAAACP////+AAAAAAAj////6AAAAAAAI///9YAAAAAAACP/2IAAAAAAAAAj/9AAAAAAAAAAI//QAAAAAAAAAAkRBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABruiAAAAAAAAAE///AAAAAAAAAB///8AAAAAAAAAT//8AAAAAAAAAAa7kgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjQxAAAAAAAAKe///9cQAAAACP//////0wAAAJ///8vf//4wAAb//mEAAZ//0AAe/+IAAAAI//YAb/9gAAAAAN/7AK/+AAAAAACf/gDf+gAAAAAAf/8A//gAAFz+s1//AP/4AAb///9P/wD/+AAe//mMv/8A//gAT/9gAN//AP/4AH//EACP/wD/+ACP/wAAf/8A//gAj/8AAH//AP/4AI//AAB//wD/+ACP/wAAf/8A//gAf/8AAH//AP/4AG//IACf/wD/+ABP/5AC7/8A//gADf/9zq//AP/4AAPv//0v/wDf+gAAKLtxFmYAv/4AAAAAAAAAAH//YAAAAAAAAAAe/+MAAAAAAAAAB//+cQAAAAAAAAC////buxAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3//7AAAAAAAAAf///xAAAAAAAAX///9AAAAAAAAJ////gAAAAAAADf/N/8AAAAAAAC//mv/xAAAAAABf/2f/9AAAAAAAn/80//gAAAAAAN/+Af/8AAAAAAL/+wDP/xAAAAAF//gAn/9AAAAACf/0AF//gAAAAA3/8QAv/8AAAAAv/9AADv/xAAAAX/+QAAr/9AAAAJ////////gAAADf///////8AAAC/////////xAABf/9iIiI3/9QAAn/+AAAAJ//gAAN//QAAABf/8AAL//xAAAAL//xAG//0AAAAA3/9QCf/5AAAAAK//gARmYwAAAAA2ZkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI/////+txAAAACP///////mAAAAj////////2AAAI//yIiL///hAACP/6AAAF//9gAAj/+gAAAL//kAAI//oAAACP/6AACP/6AAAAn/+AAAj/+gAAAe//MAAI//oAAUz/+gAACP///////6EAAAj//////9UAAAAI////////kQAACP/8iIi///wAAAj/+gAAA+//cAAI//oAAABv/9AACP/6AAAAH//xAAj/+gAAAA//8gAI//oAAAAv//EACP/6AAAAn//gAAj/+gAAOv//gAAI/////////hAACP///////+MAAAj///////kQAAAEiIiIh3QQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFGZSAAAAAAAAKv///9YAAAAABf//////oAAAAE////////kAAADP//lUbf//MAAD//9QAAHf/5AABv/9AAAAb//AAAf/+gAAADzMsAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAAB//6AAAAJ3dgAAf/+wAAAF//0AAE//8gAACv/6AAAO//1AAZ//9QAAB////u///8AAAACv//////4gAAAAB+////+yAAAAAAAWm7pzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP/////ZQAAAAAj///////sQAAAI////////0QAACP/+u7z///oAAAj/+gAAK///MAAI//oAAAHf/4AACP/6AAAAj/+gAAj/+gAAAG//sAAI//oAAABv/7AACP/6AAAAb/+wAAj/+gAAAG//sAAI//oAAABv/7AACP/6AAAAb/+wAAj/+gAAAG//sAAI//oAAABv/7AACP/6AAAAb/+wAAj/+gAAAG//sAAI//oAAAB//7AACP/6AAAAr/+QAAj/+gAABf//UAAI//tERZ///hAACP////////UAAAj///////9gAAAI//////+zAAAABIiIiHdSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3d3d3d3d3YAAAP////////+QAAD/////////kAAA///Lu7u7u3AAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//7d3d3dUAAAD////////2AAAA////////9gAAAP//y7u7u7QAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//0IiIiIiEAAA/////////5AAAP////////+QAAD/////////kAAAiIiIiIiIiFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAT/////////0AAE/////////9AABP/////////QAAT/////////0AAE//0AAAAAAAAABP/9AAAAAAAAAAT//QAAAAAAAAAE//0AAAAAAAAABP/9AAAAAAAAAAT//QAAAAAAAAAE//67u7u7uwAABP////////8AAAT/////////AAAE/////////wAABP/+REREREQAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAFmZQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUZlIAAAAAAAAq////1gAAAAAF//////+gAAAAT///////+QAAAM//+VRt//8wAAP//1AAAd//kAAG//0AAABv/8AAB//6AAAAPMywAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oASqqqqpAACP/6AG/////gAAj/+gBv////4AAI//oAb////+AACP/6AAAAT//gAAj/+gAAAE//4AAH//oAAABP/+AAB//7AAAAX//QAAT//yAAAL//oAAA7//UABn//1AAAH///+7///wAAAAK///////iAAAAAH7////7IAAAAAABabunMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//tERETP/2AACP////////9gAAj/////////YAAI/////////2AACP/+u7u77/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAEiIUAAABoiDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADd3d3d3d3dAAAA/////////wAAAP////////8AAAC7u8//+7u7AAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAACIiT//yIiIAAAD/////////AAAA/////////wAAAP////////8AAACIiIiIiIiIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3/////8AAAAAAN//////AAAAAADf/////wAAAAAA3/////8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AADMzCAAAAP//wAA7/9QAAAF//4AAL//sAAAC//7AABv//ogAq//9gAADP///u///9AAAALf//////4gAAAAKv////+yAAAAAAAnq7pzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI//oAAAAv//YACP/6AAAAn//gAAj/+gAAAe//cAAI//oAAAf//hAACP/6AAAe//gAAAj/+gAAb//yAAAI//oAAN//oAAACP/6AAX//zAAAAj/+gAM//sAAAAI//oAP//0AAAACP//////wAAAAAj//////2AAAAAI//////+AAAAACP/+u9//4QAAAAj/+gA///YAAAAI//oAC//9AAAACP/6AAT//1AAAAj/+gAA3/+wAAAI//oAAG//8wAACP/6AAAe//oAAAj/+gAACP//IAAI//oAAAH//4AACP/6AAAAn//hAAj/+gAAAD//9wAEiIUAAAAGiIYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//yIiIiIiAAACP////////8AAAj/////////AAAI/////////wAABIiIiIiIiIgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAT//8AAAB///wAE///yAABv//8ABP//9gAAr///AAT/3/sAAO/P/wAE/9z+EAT/n/8ABP/3/1AI/3//AAT/9P+QDf1f/wAE//Pv4C/5f/8ABP/0n/Nv9Y//AAT/9V/3r/Gf/wAE//Yf+++wr/8ABP/3C///cL//AAT/9wf//zDP/wAE//gC7u0Az/8ABP/4AAAAAN//AAT/+AAAAADf/wAE//gAAAAA7/8ABP/4AAAAAO//AAT/+AAAAADv/wAE//gAAAAA7/8ABP/4AAAAAO//AAT/+AAAAADv/wAE//gAAAAA7/8ABP/4AAAAAO//AAKIhAAAAAB4iAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI///AAAAP/7AACP//8gAAD/+wAAj///cAAA//sAAI///8AAAP/7AACP///yAAD/+wAAj//P+AAA//sAAI//f/0AAP/7AACP/0//MAD/+wAAj/88/4AA//sAAI//Rv/QAP/7AACP/0L/8wD/+wAAj/9Av/gA//sAAI//QG/9AP/7AACP/0Af/0D/+wAAj/9AC/+Q//sAAI//QAb/4P/7AACP/0AB//Tv+wAAj/9AAL/53/sAAI//QABv/r/7AACP/0AAH//v+wAAj/9AAAv///sAAI//QAAG///7AACP/0AAAf//+wAAj/9AAAC///sAAEiIIAAAOIiGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFGZSAAAAAAAAO////8QAAAAABv//////gAAAAE////////YAAADP/+hEfv/+EAAD//9AAAL//1AABv/8AAAAr/+AAAf/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AAB//6AAAAj/+gAAf/+wAAAJ//kAAE//8gAAHf/3AAAe//wwAr//8gAAB////u///6AAAAC///////wQAAAACP////+hAAAAAAAWm7pyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP/////tkwAAAAj///////+hAAAI/////////BAACP/9qqq+//+QAAj/+gAAAb//8gAI//oAAAAe//YACP/6AAAACf/5AAj/+gAAAAj/+gAI//oAAAAJ//kACP/6AAAAHv/2AAj/+gAAAb//8gAI//2qqr7//5AACP////////wQAAj///////+hAAAI/////+2TAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAAA2ZkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJDIAAAAAAAACnv//6SAAAAAAb//////lAAAABf///////0AAAB7//6Z6///QAABv//QAAF//9AAAn/+gAAAL//gAAL//cAAACP/6AAC//2AAAAj/+gAAv/9gAAAI//oAAL//YAAACP/6AAC//2AAAAj/+gAAv/9gAAAI//oAAL//YAAACP/6AAC//2AAAAj/+gAAv/9gAAAI//oAAL//YAAACP/6AAC//2AAAAj/+gAAv/9gAAAI//oAAK//gAAACf/5AACP/9AAAB7/9gAAP//7IAK///IAAAr///7v//+QAAABz//////8EAAAABn/////kQAAAAAAJ6vv/2AAAAAAAAAAb//hAAAAAAAAAAz/+gAAAAAAAAAD//9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAj/////63EAAAAI///////+YAAACP////////cAAAj//aqqz///MAAI//oAAATv/6AACP/6AAAAb//gAAj/+gAAAB//8gAI//oAAAAP//IACP/6AAAAL//xAAj/+gAAAI//0AAI//oAABj//4AACP/+3d7///4QAAj////////kAAAI///////8MAAACP/+u8//4AAAAAj/+gAe//UAAAAI//oACf/8AAAACP/6AAL//0AAAAj/+gAAv/+wAAAI//oAAE//8wAACP/6AAAN//oAAAj/+gAABv//IAAI//oAAAHv/5AACP/6AAAAj//hAASIhQAAACiIgwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUZlIAAAAAAABL////1gAAAAAH//////+xAAAAX///////+QAAAN//6ER9//8wAAT//zAAAd//gAAH//sAAACP/7AAB//6AAAAJVVAAAf//QAAAAAAAAAE//9wAAAAAAAAAN//+1EAAAAAAABv////xyAAAAAACf/////6IAAAAABu/////+MAAAAAAXv////9EAAAAAAAFZ7//4AAAAAAAAAC3//QAAAAAAAAAF//8QACIiAAAAAf//IAD//zAAAAH//yAAz/+QAAAG//4AAI//+SABb//5AAAe///+7///4gAABO///////1AAAAA7/////8MAAAAAADeruoMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP//////////gAj//////////4AI//////////+ACP//////////gAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAv//AAAAAAAAAAL//wAAAAAAAAAC//8AAAAAAAAAAYiIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AACP/6AAAAj/+gAAj/+gAAAI//oAAI//oAAACP/6AAB//6AAAAj/+gAAf//AAAAJ//kAAE//8gAAHv/3AAAe//wwAr//8gAAB////u///6AAAAC///////0QAAAACf////+hAAAAAAAnq7pzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAv/+QAAAACP/6AH//wAAAAAv/9gA///EAAAAO//IADv/0AAAAP//gAAv/+AAAAG//oAAH//sAAACv/2AAA//+AAAA3/8gAADv/zAAAv/+AAAAv/9gAAX/+gAAAH//oAAI//YAAAA//9AADP/yAAAADv/yAB//4AAAAAv/9QBP/6AAAAAH//kAf/9gAAAAA//8AL//IAAAAADv/xDv/gAAAAAAv/9C//oAAAAAAH//hf/2AAAAAAA//7j/8wAAAAAADv/q/+AAAAAAAAv//v+gAAAAAAAH////YAAAAAAAA////zAAAAAAAADv//4AAAAAAAAAaIiGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAb/8gAM/8AAP/9V//QADv/gAE//Q//1AB//8QBv/yL/9wAv/vIAf/8A//gAT930AI/+AO/5AG/M9gCv/ADP+wCPuvcAv/sAv/wAr5n5AM/5AJ/9AL93+wDv9wCP/wDfZv0A//YAb/8Q/0T+Af/0AF//Mv8j/xP/8wA//0T/Ef80//EAH/9V/gDvRf/gAA//d/wA32f/0AAN/4n6AL+I/7AADP+b+QCvmf+gAAr/vfcAj7v/gAAJ/771AH/b/2AAB//P8wBf+/9QAAb/3/IAP/3/MAAE///wAC///yAAA///0AAP//8AAAH//7AADv/9AAAAeIhQAAaIhgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG//9AAAAC//9QAN//sAAACv/8AABf//MAAD//9AAADP/7AACv/7AAAAT//zAD//8wAAAAv/+wCv/6AAAAAE//8z//8wAAAAAL//qf/5AAAAAAA///7/8gAAAAAACv///4AAAAAAAAL///4QAAAAAAAAn//3AAAAAAAAAK//+gAAAAAAAAP///8wAAAAAAAL////sAAAAAAAT//f//QAAAAAAM//ev/8AAAAAAX//hP//1AAAAAN//gAr//AAAAAb//hAD//9QAAAd//cAAK//0AAAf//hAAAv//YAAe//cAAACv/+EAj//hAAAAL//3AHiIQAAAAAaIhwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3/9wAAAABP/+EG//0AAAAAv/+QAe//UAAAAv//IACP/8AAAAn/+gAAH//0AAAe//MAAAn/+gAAf/+wAAAC//8gAN//UAAAAK//kAX//QAAAABP/+EL//YAAAAADP/2L//gAAAAAAX/+3//cAAAAAAA3//P/hAAAAAAAG////kAAAAAAAAe///yAAAAAAAACP//oAAAAAAAAAH//0AAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAACIiBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE////////+wAABP////////sAAAT////////7AAAE////////+wAAAAAAAAAv//gAAAAAAAAAr//RAAAAAAAABP//UAAAAAAAAA3/+wAAAAAAAAB///IAAAAAAAAC7/+AAAAAAAAACv/+EAAAAAAAAE//9gAAAAAAAADP/8AAAAAAAAAG//8wAAAAAAAAHv/5AAAAAAAAAJ//4QAAAAAAAAP//2AAAAAAAAAM//wAAAAAAAAAb//zAAAAAAAAAe//oAAAAAAAAAf//5iIiIiIIAAI/////////0AACP////////9AAAj/////////QAAEiIiIiIiIiCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADRERERCAAAAAAC/////+AAAAAAAv/////gAAAAAAL/////4AAAAAAC//7iIhAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//7iIhAAAAAAAv/////gAAAAAAL/////4AAAAAAC/////+AAAAEREEAAAAAAAAAC//5AAAAAAAAAAX//gAAAAAAAAAB7/9QAAAAAAAAAJ//oAAAAAAAAABP//EAAAAAAAAADf/3AAAAAAAAAAj//AAAAAAAAAAC//8wAAAAAAAAAM//gAAAAAAAAABv/9AAAAAAAAAAH//0AAAAAAAAAAr/+gAAAAAAAAAF//4QAAAAAAAAAO//YAAAAAAAAACf/7AAAAAAAAAAP//yAAAAAAAAAA3/9wAAAAAAAAAH//0AAAAAAAAAAv//MAAAAAAAAAC//5AAAAAAAAAAX//gAAAAAAAAAB7/9QAAAAAAAAAJ//oAAAAAAAAABP//EAAAAAAAAADf/3AAAAAAAAAAj//AAAAAAAAAAC//8wAAAAAAAAAM//gAAAAAAAAABv/9AAAAAAAAAAH//0AAAAAAAAAAr/+gAAACRERERCAAAAAACf////+gAAAAAAn/////oAAAAAAJ/////6AAAAAABYiIv/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAABYiIv/+gAAAAAAn/////oAAAAAAJ/////6AAAAAACf////+gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//8wAAAAAAAACv//oAAAAAAAAC////IAAAAAAACP/t/4AAAAAAAB7/mP/hAAAAAABv/zP/9gAAAAAA3/wAz/0AAAAABf/2AG//QAAAAAv/4QAe/7AAAAA//4AACf/yAAAAr/8gAAP/+QAAAv/7AAAAz/4QAAj/9QAAAG//cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAqqqqqqqqqqoAAP//////////AAD//////////wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7u7MAAAAAAAAACf/9EAAAAAAAAAC//6AAAAAAAAAAHf/3AAAAAAAAAAPv/zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjQwAAAAAAAAKe///6QAAAAABe//////gAAAAE////////YAAADf/+dEjv/+AAAE//4gAAP//0AAAmZkAAAAz/9gAAAAAAAAAL//YAAAABV3iIjf/2AAABn///////9gAAHf////////YAAK//1AAAC//2AAH//yAAAAv/9gAD//4AAAAM//YABP//EAAAHv/2AAL//5AAAb//9gAAz//8iK78//YAAE//////uf/2AAAF7////Bn/9gAAABaruVADZmIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAFWUQAAAACP/6CP//+RAAAAj/+o/////BAAAI//vv////+AAACP/++USP//4QAAj//2AABf//QAAI//0AAADf/3AACP/7AAAAr/9wAAj/+wAAAK//gAAI//sAAACv/4AACP/7AAAAr/+AAAj/+wAAAK//gAAI//sAAACv/4AACP/8AAAAv/9wAAj//zAAAv//UAAI///TADz//yAACP/8/+7///sAAAj/+s/////iAAAI//ot///+QAAAA2ZkAWq6cQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABRmUgAAAAAAAEv////FAAAAAAj//////6AAAAB////////4AAAB7//oRH7//yAABv/+MAAC7/9wAAr/+QAAAJ//kAAL//YAAAAkRDAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAK//gAAACO7pAACP/9EAAAz/+AAAP//7IAKv//QAAAr///7v///AAAABz//////+IAAAABn/////sgAAAAAAJ6u6cwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAL//YAAAAAAAAAC//2AAAAAAAAAAv/9gAAAAAAAAAL//YAAAAAAAAAC//2AAAAACVkEAv/9gAAACv//+cL//YAAALv////a//2AAAM/////+z/9gAAT//+dFn+//YAAI//4gAAf//2AACv/5AAAB//9gAAv/9gAAAN//YAAL//YAAADP/2AAC//2AAAAz/9gAAv/9gAAAM//YAAL//YAAADP/2AAC//2AAAAz/9gAAv/+AAAAO//YAAJ//0AAAT//2AABf//ogBO//9gAAHv///u/9//YAAAX/////q//2AAAAbv///Bv/9gAAAAJ6umAFZmMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACRCAAAAAAAAAp7//+kgAAAAAG//////5QAAAAX///////9AAAAe//xAFM//0AAAb//hAAAe//QAAJ//gAAACv/4AAC//2AAAAj/+gAAv/+4iIiL//oAAL/////////6AAC/////////+gAAv/+EREREREIAAL//YAAAAAAAAACv/3AAAAAAAAAAj/+wAAAFZmMAAD//9QAAP//0AAAK//+4iv//sAAAAc///////SAAAAAZ/////6EAAAAAACerunIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOc3d3dAAAAAACP/////wAAAAAG//////8AAAAADv//y7u7AAAAAD//8wAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAACqqq///qqqqoABP//////////AAT//////////wAE//////////8AAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAKZmQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJDAAAAAAAAAAfv/+cI7ucAAACv////mf/4AAAH//////v/+AAADv//p3r+//gAAE//9gAAf//4AABv/9AAAA3/+AAAf/+gAAAK//gAAI//oAAACv/4AACP/6AAAAr/+AAAj/+gAAAK//gAAH//oAAACv/4AAB//8AAAA3/+AAAT//0AABf//gAAB7//oRI///4AAAI//////v/+AAAAc////+p//gAAAAZ///5Cf/4AAAAABVlIAn/+AAAAAAAAAAJ//cAAAAAAAAADP/2AAAAAAAAAo//8wAAAA3//////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACP/5AAAAAAAAAAj/+QAAAAAAAAAI//kAAAAAAAAACP/5AAAAAAAAAAj/+QAAAAAAAAAI//kAA0MAAAAACP/5B+//5wAAAAj/+Y////+wAAAI//v/////9wAACP/++ne///4AAAj//3AAB///MAAI//0AAADv/1AACP/6AAAAz/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AACP/6AAAAv/9gAAj/+gAAAL//YAAI//oAAAC//2AABIiFAAAAaIgwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApuSAAAAAAAAAB7//hAAAAAAAABP//8wAAAAAAAAL///IAAAAAAAAAXf1QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAnd3d3d0AAAAAAK//////AAAAAACv/////wAAAAAAi7u7//8AAAAAAAAAAP//AAAAAAAAAAD//wAAAAAAAAAA//8AAAAAAAAAAP//AAAAAAAAAAD//wAAAAAAAAAA//8AAAAAAAAAAP//AAAAAAAAAAD//wAAAAAAAAAA//8AAAAAAAAAAP//AAAAAAJERET//0REQgAI//////////gACP/////////4AAj/////////+AAEiIiIiIiIiIQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGu2AAAAAAAAAAf//3AAAAAAAAAL//+wAAAAAAAACf//kAAAAAAAAAGu6hAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABP//////9AAAAAT///////QAAAAE///////0AAAABP//////9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAA7/9AAAAAAAAAAO//QAAAAAAAAADv/0AAAAAAAAAC//8wAAAAAAAAC//+AAAAAoiIid//+gAAAAT//////+IAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAAAAAAAAT//gAAAAAAAAAE//4AAAAAAAAABP/+AAAALv/5AAT//gAAAK//4QAE//4AAAT//2AABP/+AAAd//sAAAT//gAAj//yAAAE//4AAv//gAAABP/+AAv//RAAAAT//7vP//QAAAAE//////+gAAAABP//////sAAAAAT//93v//QAAAAE//4ADP/9AAAABP/+AAT//3AAAAT//gAAr//iAAAE//4AAC7/+gAABP/+AAAI//9AAAT//gAAAd//wAAE//4AAABf//YAAoiHAAAAB4iGAAAAAAAAAAAAAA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AI//oAAAC//4AACP/6AAAAv/+AAAj/+gAAAL//gAAI//oAAADP/4AAB//7AAAA3/+AAAb//hAAAv//gAAC//+hACz//4AAAM///sz/z/+AAABP/////K//gAAABv///+Ov/4AAAAApzcggr/+AAAAAAAAAAK//gAAAAAAAAACv/4AAAAAAAAAAr/+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACQxAAAAAA7u0Dz//8UAAAAP/+Pv////cAAAD//r//////QAAA///+ho3//7AAAP//0QABv//xAAD//2AAAD//8wAA//8wAAAP//QAAP//IAAADu7kAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAAiIgQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE0QyAAAAAAAAff///+kgAAAAHP//////5AAAAJ////////4QAAH//8VEWf//cAAD//8QAACd3ZAABP/+AAAAAAAAAAL//2AAAAAAAAAAz//9qGMQAAAAAD7/////+kAAAAACnv/////5AAAAAABGm9///2AAAAAAAAACz//AAAAAAAAAAE//8AAGqqYAAAA///AAB//+MAABv//QAAL///27z///gAAAf////////RAAAAbv/////7IAAAAAFZu7unMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABIiEAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAAAAI//oAAAAAAAAACP/6AAAAAAAAAAj/+gAAAAAAfd3e//7d3d2gAI//////////sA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA93d3d3d3doAAAT////////7AAAE////////+wAAA7u7u7vP//sAAAAAAAAAv//jAAAAAAAACf//UAAAAAAAAG//9wAAAAAAAAT//5AAAAAAAAA+//oAAAAAAAAC3//BAAAAAAAAHP/9EAAAAAAAAL//4gAAAAAAAAn//0AAAAAAAABv//UAAAAAAAAE//+SIiIiIhAACP////////9AAAj/////////QAAI/////////0AABIiIiIiIiIggAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACREEAAAAAAAAH3//0AAAAAAAAv///9AAAAAAACP////QAAAAAAA7//6iCAAAAAAAv//UAAAAAAAAAL//xAAAAAAAAAB//8QAAAAAAAAAP//IAAAAAAAAADv/zAAAAAAAAAA3/9AAAAAAAAAAM//UAAAAAAAAADP/2AAAAAAAAAD//9AAAAABIiInv/8AAAAAAj/////sgAAAAAI////+iAAAAAACP/////kAAAAAAJERFz//hAAAAAAAAAB7/9QAAAAAAAAAM//YAAAAAAAAADP/1AAAAAAAAAA3/9AAAAAAAAAAO//MAAAAAAAAAD//yAAAAAAAAAB//8QAAAAAAAAAv//IAAAAAAAAAH//5AAAAAAAAAA3//+uzAAAAAAAG////9AAAAAAAAK////QAAAAAAAAG3//0AAAAAABERBAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAAAAAAP//IAAAAAAAAAD//yAAAAAAAAAA//8gAAAAACRDEAAAAAAAAACP//xQAAAAAAAAj///+AAAAAAAAI////9AAAAAAABIi///oAAAAAAAAACf/9AAAAAAAAAAX//QAAAAAAAAAF//wAAAAAAAAABv/7AAAAAAAAAAf/+gAAAAAAAAAI//kAAAAAAAAACf/4AAAAAAAAAAn/+QAAAAAAAAAI//0QAAAAAAAAAu//2YiIIAAAAAA9/////0AAAAAAA8////9AAAAAAH//////QAAAAAP//6VERBAAAAAI//wAAAAAAAAACf/4AAAAAAAAAAn/+QAAAAAAAAAI//oAAAAAAAAAB//7AAAAAAAAAAb/+wAAAAAAAAAF//wAAAAAAAAABf/9AAAAAAAAABz//AAAAAAABrzv//kAAAAAAAj////zAAAAAAAI////YAAAAAAACP//tAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKu/qIAABVVEAA+///+MABP/0AA3////+IAT/9AAv/7Sf/8EF//QAT/9ACf/8jf/yAE//QAHP////sABP/0AAHP///BAAAREAAABqumAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";

// src/fx/ascii.js
var ASCII = {
  Terminal: { letters: "code", colour: "ink", words: "MAKE IT MOVE ", size: 13, contrast: 0.35, light: -0.02, glow: 0.7, ink: "#6df58c", paper: "#0a1410" },
  "Colour code": { letters: "code", colour: "photo", words: "MAKE IT MOVE ", size: 11, contrast: 0.35, light: 0.02, glow: 0.35, ink: "#ffffff", paper: "#14151c" },
  Numbers: { letters: "numbers", colour: "ink", words: "MAKE IT MOVE ", size: 12, contrast: 0.45, light: 0.02, glow: 0, ink: "#1f3fb5", paper: "#f3f1e8" },
  Typewriter: { letters: "code", colour: "ink", words: "MAKE IT MOVE ", size: 11, contrast: 0.5, light: 0.04, glow: 0, ink: "#24211f", paper: "#f6efdf" },
  "Your words": { letters: "words", colour: "ink", words: "MAKE IT MOVE ", size: 15, contrast: 0.45, light: 0.02, glow: 0, ink: "#c8321f", paper: "#fdf3e4" },
  "Word colour": { letters: "words", colour: "photo", words: "MAKE IT MOVE ", size: 14, contrast: 0.4, light: 0.04, glow: 0.25, ink: "#ffffff", paper: "#101018" }
};
var SETS = { code: " .`-':_,;^=+/|)\\<>*ilcvtJ7LYz1jnuxTsroaeykhV3P5FbdqpwEAKZX4S69G08&RDQNWBMH#%@", numbers: " 1742359680" };
var GW = 20;
var GH = 32;
var atlas;
var glyphs = () => {
  if (atlas) return atlas;
  const s = atob(GLYPHS), A = new Float32Array(95 * GW * GH);
  for (let i = 0; i < s.length; i++) {
    const v = s.charCodeAt(i);
    A[i * 2] = (v >> 4) / 15;
    A[i * 2 + 1] = (v & 15) / 15;
  }
  return atlas = A;
};
function ascii(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, cw = Math.max(3, Math.round(o2.size * unit(src, o2))), ch = Math.max(5, Math.round(cw * GH / GW)), w = Math.ceil(W2 / cw), h = Math.ceil(H2 / ch), A = glyphs(), I = hex(o2.ink), P = paperOf(o2), photo = o2.colour === "photo", bright = photo ? !P || lum2(...P) < 128 : lum2(...I) > (P ? lum2(...P) : 150), adj = curve(o2), T = {};
  const tile = (k) => {
    if (T[k]) return T[k];
    const t = new Float32Array(cw * ch);
    let s = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      let v = 0;
      for (let e = 0; e < 16; e++) {
        const gx = Math.min(GW - 1, Math.floor((x + ((e & 3) + 0.5) / 4) * GW / cw)), gy = Math.min(GH - 1, Math.floor((y + ((e >> 2) + 0.5) / 4) * GH / ch));
        v += A[(k * GH + gy) * GW + gx];
      }
      t[y * cw + x] = v / 16;
      s += v / 16;
    }
    t.full = s / (cw * ch);
    return T[k] = t;
  };
  const text = (o2.words || "").replace(/[^ -~]/g, "").toUpperCase() || "WORDS ", ramp = o2.letters === "words" ? null : [...SETS[o2.letters]].map((c) => c.charCodeAt(0) - 32).sort((p, q) => tile(p).full - tile(q).full), max = ramp && tile(ramp[ramp.length - 1]).full;
  const M = new Float32Array(w * h * 4), N2 = new Float32Array(w * h);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4, p = (y / ch | 0) * w + (x / cw | 0), a = data[i + 3] / 255;
    N2[p]++;
    M[p * 4 + 3] += a;
    for (let q = 0; q < 3; q++) M[p * 4 + q] += data[i + q] / 255 * a;
  }
  const lit = new Float32Array(w * h), col = new Float32Array(w * h * 3), gl = new Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, a = M[p * 4 + 3] / N2[p], c = [0, 1, 2].map((q) => M[p * 4 + 3] ? M[p * 4 + q] / M[p * 4 + 3] : 0), l = adj(lum2(...c)), v = (bright ? l : 1 - l) * a;
    lit[p] = v;
    const m = Math.max(0.05, ...c), k = photo ? bright ? (0.5 + 0.5 * l) / m : 0.75 : 0;
    for (let q = 0; q < 3; q++) col[p * 3 + q] = photo ? c01(lum2(...c) * k + (c[q] - lum2(...c)) * k * 1.2) * 255 : I[q];
    if (ramp) {
      let k2 = 0;
      const want = Math.pow(v, 0.9) * max * 1.02;
      while (k2 < ramp.length - 1 && tile(ramp[k2]).full < want) k2++;
      if (v > 0.12 && rnd(x + (o2.frame || 0), y) > 0.6) k2 = Math.max(1, Math.min(ramp.length - 1, k2 + (rnd(y, x + 5) > 0.5 ? 1 : -1)));
      gl[p] = [tile(ramp[v < 0.03 ? 0 : k2]), v < 0.03 ? 0 : 1];
    } else gl[p] = [tile(text.charCodeAt((y * w + x) % text.length) - 32), v < 0.04 ? 0 : 0.1 + 0.9 * Math.pow(v, 0.8)];
  }
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const cx = x / cw | 0, cy = y / ch | 0, p = cy * w + cx, [t, k] = gl[p];
    let ink2 = Math.min(1, t[(y - cy * ch) * cw + x - cx * cw] * 1.1) * k;
    const C = [col[p * 3], col[p * 3 + 1], col[p * 3 + 2]];
    if (o2.glow > 0) {
      const u = Math.max(0, Math.min(w - 1.001, x / cw - 0.5)), v = Math.max(0, Math.min(h - 1.001, y / ch - 0.5)), i2 = Math.floor(u), j = Math.floor(v), i1 = Math.min(w - 1, i2 + 1), j1 = Math.min(h - 1, j + 1), f2 = u - i2, g = v - j, b = (lit[j * w + i2] * (1 - f2) + lit[j * w + i1] * f2) * (1 - g) + (lit[j1 * w + i2] * (1 - f2) + lit[j1 * w + i1] * f2) * g;
      ink2 = 1 - (1 - ink2) * (1 - b * b * 0.3 * o2.glow);
    }
    const i = (y * W2 + x) * 4;
    print(D, i, ink2, C, P, o2.cut, data[i + 3]);
  }
  return out;
}

// src/fx/screen.js
var SCREEN = {
  "Living room TV": { colour: "full", tint: "#9dffb0", lines: 0.45, size: 6, grille: 0.3, bleed: 4, glow: 0.45, bend: 0.5, noise: 0.12, tear: 0, contrast: 0.15, light: 0.02 },
  "Home video": { colour: "full", tint: "#9dffb0", lines: 0.12, size: 5, grille: 0, bleed: 14, glow: 0.25, bend: 0, noise: 0.3, tear: 0.18, contrast: 0, light: 0.03 },
  "Arcade monitor": { colour: "full", tint: "#9dffb0", lines: 0.65, size: 9, grille: 0.7, bleed: 2, glow: 0.7, bend: 0.35, noise: 0, tear: 0, contrast: 0.35, light: 0.03 },
  "Security camera": { colour: "one", tint: "#dfe8e2", lines: 0.35, size: 5, grille: 0, bleed: 2, glow: 0.15, bend: 0.25, noise: 0.45, tear: 0.05, contrast: 0.35, light: -0.02 },
  "Green monitor": { colour: "one", tint: "#59f58a", lines: 0.6, size: 6, grille: 0, bleed: 3, glow: 0.8, bend: 0.5, noise: 0.1, tear: 0, contrast: 0.4, light: -0.02 },
  "Broken signal": { colour: "full", tint: "#9dffb0", lines: 0.3, size: 5, grille: 0.15, bleed: 16, glow: 0.3, bend: 0, noise: 0.35, tear: 0.85, contrast: 0.25, light: 0 }
};
function screen(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, px = unit(src, o2), adj = curve(o2), T = hex(o2.tint).map((v) => v / 255), one = o2.colour === "one", f2 = o2.frame || 0, glow = o2.glow > 0 ? glowMap(src, 12 * px, (l) => l * l) : null, gc = [0, 0, 0], per = Math.max(2, o2.size * px), gp = Math.max(3, 4.5 * px), bl = o2.bleed * px, ns = Math.max(1, 2 * px), w1 = W2 + 1;
  const R = new Float32Array(w1 * H2 * 4);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = (y * W2 + x) * 4, j = (y * w1 + x) * 4;
    const a = data[i + 3] / 255;
    for (let h = 0; h < 3; h++) R[j + 4 + h] = R[j + h] + data[i + h] / 255 * a;
    R[j + 7] = R[j + 3] + a;
  }
  const run2 = (x, y, a, b, h) => {
    const x0 = Math.max(0, Math.min(W2 - 1, Math.round(x - a))), x1 = Math.max(x0 + 1, Math.min(W2, Math.round(x + b) + 1));
    const p = (y * w1 + x1) * 4, q = (y * w1 + x0) * 4, al = R[p + 3] - R[q + 3];
    return h === 3 ? al / (x1 - x0) : al > 4e-3 ? (R[p + h] - R[q + h]) / al : 0;
  };
  let holes = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) {
    holes = true;
    break;
  }
  const bandY = ((f2 * 0.013 + 0.72) % 1.2 - 0.1) * H2, k = o2.bend * 0.11, tick = Math.floor(f2 / 3), c = [0, 0, 0];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const nx = (x + 0.5) / W2 * 2 - 1, ny = (y + 0.5) / H2 * 2 - 1, bx = nx * (1 + k * ny * ny) * (1 + k * 0.25), by = ny * (1 + k * nx * nx) * (1 + k * 0.25), i = (y * W2 + x) * 4;
    const qx = Math.max(0, Math.abs(bx) - 1 + 0.1 * o2.bend), qy = Math.max(0, Math.abs(by) - 1 + 0.1 * o2.bend), inside = o2.bend > 0 ? c01((0.1 * o2.bend - Math.sqrt(qx * qx + qy * qy)) * W2 * 0.5 + 0.5) : 1;
    if (inside <= 0) {
      D[i] = D[i + 1] = D[i + 2] = 4;
      D[i + 3] = holes ? 0 : 255;
      continue;
    }
    let sx = (bx + 1) / 2 * W2 - 0.5;
    const sy = Math.max(0, Math.min(H2 - 1, Math.round((by + 1) / 2 * H2 - 0.5)));
    let bad = 0;
    if (o2.tear > 0) {
      const row = Math.floor(sy / (px * 3)), slab = Math.floor(sy / (H2 / 34) + rnd(tick, 3) * 2);
      if (rnd(slab, tick + 11) > 1 - o2.tear * 0.42) sx += (rnd(slab, tick + 29) - 0.5) * o2.tear * 260 * px;
      sx += (noise(row / 6, f2 * 0.7 + 4) - 0.5) * o2.tear * 16 * px;
      bad = c01(1 - Math.abs(sy - bandY) / (H2 * 0.035)) * Math.min(1, o2.tear * 3);
      sx += bad * (rnd(row, f2 + 7) - 0.3) * 70 * px;
    }
    if (bl > 0.4) {
      const soft = o2.bleed > 8 ? 1.4 * px : 0.6 * px, r = run2(sx, sy, soft, soft, 0), g = run2(sx, sy, soft, soft, 1), b = run2(sx, sy, soft, soft, 2), l = lum2(r, g, b), r2 = run2(sx - bl * 0.6, sy, bl, bl * 0.5, 0), g2 = run2(sx - bl * 0.2, sy, bl, bl * 0.5, 1), b2 = run2(sx + bl * 0.5, sy, bl * 0.6, bl, 2), l2 = lum2(r2, g2, b2);
      c[0] = l + (r2 - l2) * 1.1;
      c[1] = l + (g2 - l2) * 1.1;
      c[2] = l + (b2 - l2) * 1.1;
      if (o2.tear > 0.5) {
        c[0] += (run2(sx - bl * 0.7, sy, soft, soft, 0) - r) * 0.8;
        c[2] += (run2(sx + bl * 0.7, sy, soft, soft, 2) - b) * 0.8;
      }
    } else for (let h = 0; h < 3; h++) c[h] = run2(sx, sy, 0, 0, h);
    if (one) {
      const l = lum2(c[0], c[1], c[2]);
      c[0] = c[1] = c[2] = l;
    }
    if (glow) {
      glow(sx, sy, gc);
      const l = lum2(gc[0], gc[1], gc[2]);
      for (let h = 0; h < 3; h++) c[h] += (one ? l : gc[h]) * o2.glow * 0.5;
    }
    const n = o2.noise > 0 ? (rnd(Math.floor(x / ns / (o2.bleed > 8 ? 2 : 1)) + f2 * 131, Math.floor(y / ns) + f2 * 57) - 0.5) * o2.noise * 0.4 : 0, line = 1 - o2.lines * 0.62 * (0.5 + 0.5 * Math.cos(sy / per * 2 * Math.PI)), sp = bad > 0.2 && rnd(Math.floor(x / (9 * px)) + f2 * 7, Math.floor(y / ns)) > 0.8 ? bad * 0.7 : 0, v = 1 - (nx * nx * 0.5 + ny * ny * 0.5) * (0.12 + o2.bend * 0.3), m = x / gp % 1, gain = 1 + o2.lines * 0.2 + o2.grille * 0.28;
    for (let h = 0; h < 3; h++) {
      let q = adj(c[h] + n) + sp;
      if (o2.grille > 0) q *= 1 - o2.grille * 0.62 * ss(0.12, 0.34, Math.min(Math.abs(m - (h + 0.5) / 3), 1 - Math.abs(m - (h + 0.5) / 3)));
      D[i + h] = c01(q * line * gain * v * inside) * (one ? T[h] : 1) * 255;
    }
    D[i + 3] = holes ? run2(sx, sy, 0.7 * px, 0.7 * px, 3) * inside * 255 : 255;
  }
  return out;
}

// src/fx/film.js
var FILM = {
  "Warm print": { colour: "full", grain: 0.35, fade: 0.3, warmth: 0.4, colourful: 1.05, contrast: 0.05, light: 0.02, glow: 0.3, leak: 0, leakColour: "#ff7a2e", dust: 0.1, edge: 0.3 },
  "Cool print": { colour: "full", grain: 0.3, fade: 0.35, warmth: -0.4, colourful: 0.85, contrast: 0.05, light: 0.02, glow: 0.15, leak: 0, leakColour: "#ff7a2e", dust: 0.05, edge: 0.3 },
  "Black and white": { colour: "none", grain: 0.6, fade: 0.1, warmth: 0.06, colourful: 1, contrast: 0.45, light: 0, glow: 0.2, leak: 0, leakColour: "#ffffff", dust: 0.25, edge: 0.4 },
  "Light leak": { colour: "full", grain: 0.35, fade: 0.25, warmth: 0.25, colourful: 1.05, contrast: 0.05, light: 0, glow: 0.35, leak: 0.85, leakColour: "#ff6a26", dust: 0.15, edge: 0.2 },
  "Faded Roll": { colour: "full", grain: 0.8, fade: 0.75, warmth: 0.15, colourful: 0.6, contrast: -0.1, light: 0.02, glow: 0.2, leak: 0.35, leakColour: "#e0457a", dust: 0.6, edge: 0.45 },
  Cinema: { colour: "full", grain: 0.25, fade: 0.12, warmth: 0.05, colourful: 1.1, contrast: 0.3, light: -0.01, glow: 0.7, leak: 0, leakColour: "#ff7a2e", dust: 0, edge: 0.5 },
  "Home movie": { colour: "full", grain: 0.65, fade: 0.4, warmth: 0.65, colourful: 0.9, contrast: 0.15, light: 0.02, glow: 0.4, leak: 0.4, leakColour: "#ffae3b", dust: 0.85, edge: 0.75 }
};
function film(src, o2, out) {
  const { data, width: W2, height: H2 } = src, D = out.data, px = unit(src, o2), adj = curve(o2), f2 = o2.frame || 0, glow = o2.glow > 0 ? glowMap(src, 9 * px, (l) => ss(0.62, 1, l)) : null, gc = [0, 0, 0], L = hex(o2.leakColour).map((v) => v / 255), mono = o2.colour === "none", w = o2.warmth, g1 = Math.max(1, 1.7 * px), g2 = Math.max(1, 3.4 * px), cine = o2.glow > 0.6, tick = Math.floor(f2 / 2);
  const M = new Float32Array(W2 * H2);
  const bits = Math.round(o2.dust * 46);
  for (let k = 0; k < bits; k++) {
    const s = tick * 97 + k * 13 + 5, X = rnd(s, 1) * W2, Y = rnd(s, 2) * H2, light = rnd(s, 3) > 0.35 ? 1 : -1, hair = rnd(s, 4) > 0.84;
    const put = (x, y, r) => {
      for (let b = Math.floor(y - r - 1); b <= y + r + 1; b++) for (let a = Math.floor(x - r - 1); a <= x + r + 1; a++) if (a >= 0 && b >= 0 && a < W2 && b < H2) {
        const v = c01(r - Math.hypot(a - x, b - y) + 0.5) * light;
        if (Math.abs(v) > Math.abs(M[b * W2 + a])) M[b * W2 + a] = v;
      }
    };
    if (hair) {
      let a = rnd(s, 5) * 6.28, x = X, y = Y;
      const turn = (rnd(s, 6) - 0.5) * 0.09, len = 40 + rnd(s, 7) * 90;
      for (let e = 0; e < len; e++) {
        put(x, y, 0.8 * px);
        x += Math.cos(a) * px * 1.1;
        y += Math.sin(a) * px * 1.1;
        a += turn;
      }
    } else {
      const r = (0.7 + rnd(s, 5) * rnd(s, 6) * 3.6) * px;
      put(X, Y, r);
      if (rnd(s, 8) > 0.5) put(X + r, Y + r * 0.4, r * 0.7);
    }
  }
  const scratch = o2.dust > 0.5 && rnd(tick, 77) > 0.35 ? rnd(tick >> 1, 78) * W2 : -99, drift = Math.sin(f2 * 0.045) * 0.06, flick = f2 ? 1 + (rnd(f2, 9) - 0.5) * 0.05 * o2.dust : 1, c = [0, 0, 0];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const p = y * W2 + x, i = p * 4, u = x / W2, v = y / H2;
    c[0] = data[i] / 255;
    c[1] = data[i + 1] / 255;
    c[2] = data[i + 2] / 255;
    let l = lum2(c[0], c[1], c[2]);
    if (mono) c[0] = c[1] = c[2] = l;
    else for (let h = 0; h < 3; h++) c[h] = l + (c[h] - l) * o2.colourful;
    for (let h = 0; h < 3; h++) c[h] = adj(c[h]);
    c[0] *= 1 + w * 0.13;
    c[1] *= 1 + w * 0.03;
    c[2] *= 1 - w * 0.2;
    if (w < 0) {
      c[2] = c[2] + (1 - c[2]) * -w * 0.07;
      c[0] *= 1 + w * 0.06;
    }
    if (glow) {
      glow(x, y, gc);
      const e = lum2(gc[0], gc[1], gc[2]) * o2.glow;
      if (cine && !mono) {
        c[0] += e * 0.42;
        c[1] += e * 0.13;
        c[2] += e * 0.07;
      } else for (let h = 0; h < 3; h++) c[h] += (mono ? e : gc[h] * o2.glow) * 0.28;
    }
    if (o2.fade > 0) {
      const q = [0.17, 0.14, w < 0 ? 0.24 : 0.15];
      for (let h = 0; h < 3; h++) c[h] = q[mono ? 1 : h] * o2.fade + c[h] * (1 - q[mono ? 1 : h] * o2.fade - 0.06 * o2.fade);
    }
    if (o2.leak > 0) {
      const n = noise(v * 2.2 + 3, 8 + f2 * 0.02), a = ss(0.34 + n * 0.3 + drift, 0, u) * (0.5 + 0.7 * noise(v * 3 + 9, 4)), b = ss(0.62, 1.05 + drift, u * 0.5 + (1 - v) * 0.55) * 0.55, e = c01((a + b) * o2.leak);
      for (let h = 0; h < 3; h++) {
        const t = L[h] + (1 - L[h]) * ss(0.7, 1.2, e * 1.5) * 0.7;
        const s = 1 - (1 - c01(c[h])) * (1 - t * e * 0.92);
        c[h] = s + (t - s) * e * 0.72;
      }
    }
    l = c01(lum2(c[0], c[1], c[2]));
    const amp = o2.grain * 0.34 * (0.35 + 1.3 * Math.sqrt(l * (1 - l) + 0.02)), gn = (noise(x / g1 + f2 * 71, y / g1 + f2 * 29) - 0.5) * 0.75 + (noise(x / g2 + 40 + f2 * 31, y / g2 + f2 * 67) - 0.5) * 0.45, vig = (1 - o2.edge * 0.55 * ss(0.3, 1.05, Math.hypot((u - 0.5) * 1.25, (v - 0.5) * 1.25) * 1.25)) * flick, sc = scratch > 0 ? c01(1.2 * px - Math.abs(x - scratch - Math.sin(v * 5) * 2 * px)) * 0.35 * noise(v * 14, tick) : 0;
    for (let h = 0; h < 3; h++) {
      const tone = mono ? 0 : (noise(x / g1 + h * 19 + f2 * 13, y / g1 + 7 + f2 * 23) - 0.5) * 0.3;
      let q = c[h] * vig + (gn + tone) * amp;
      const m = M[p];
      if (m > 0) q += (0.94 - q) * m * 0.85;
      else if (m < 0) q *= 1 + m * 0.8;
      D[i + h] = c01(q + sc) * 255;
    }
    D[i + 3] = data[i + 3];
  }
  return out;
}

// src/fx/index.js
var CON = ["contrast", "Contrast", -0.3, 1.5, 0.05, ""];
var LIG = ["light", "Brightness", -0.4, 0.4, 0.02, ""];
var INK = [["ink", "Ink"], ["paper", "Paper"]];
var ink = () => INK;
var FILTERS = [
  {
    id: "F01",
    name: "Halftone",
    file: "halftone",
    run: halftone,
    looks: LOOKS,
    zoom: 1.7,
    print: true,
    use: "Printed dots, in one ink on one paper.",
    colours: ink,
    choices: [["shape", "Dot shape", SHAPES], ["layout", "Rows", ["straight", "staggered"]]],
    sliders: [["size", "Dot size", 4, 40, 0.5, " px", "Measured on a picture 1080 px wide."], ["angle", "Angle", 0, 90, 1, "\xB0"], ["stretch", "Stretch", 1, 2.5, 0.05, "x"], ["detail", "Detail", 0, 1, 0.05, "", "0 gives perfect dots. 1 keeps more of the photo."], CON, LIG, ["clean", "Clean lights", 0, 0.4, 0.01, "", "Removes the tiniest dots from bright areas."], ["rough", "Worn ink", 0, 1, 0.05, ""]]
  },
  {
    id: "F02",
    name: "Ink Press",
    file: "ink-press",
    run: riso,
    looks: RISO,
    zoom: 2,
    print: true,
    use: "Two or three see-through inks, printed slightly out of line.",
    colours: (o2) => [["a", "Ink 1"], ["b", "Ink 2"], ...o2.inks === "three" ? [["c", "Ink 3"]] : [], ["paper", "Paper"]],
    choices: [["inks", "Inks", ["two", "three"]], ["split", "Split by", ["tone", "colour"], "Tone puts one ink in the shadows and one in the lights. Colour stays close to the photo."], ["texture", "Texture", ["grain", "dots", "smooth"]]],
    sliders: [["shift", "Misprint", 0, 50, 1, " px", "How far the inks slip out of line."], ["turn", "Direction", 0, 360, 5, "\xB0", "Which way they slip."], ["size", "Texture size", 1.5, 24, 0.5, " px"], ["amount", "Ink amount", 0.3, 1, 0.05, ""], CON, LIG, ["worn", "Worn ink", 0, 1, 0.05, ""]]
  },
  {
    id: "F03",
    name: "Duotone",
    file: "duotone",
    run: duotone,
    looks: DUO,
    zoom: 1.5,
    use: "Two or three colours for the whole photo. Makes different photos look like one set.",
    colours: (o2) => [["a", "Dark"], ...o2.colours === "three" ? [["b", "Middle"]] : [], ["c", "Light"]],
    choices: [["colours", "Colours", ["two", "three"]]],
    sliders: [["even", "Even out", 0, 1, 0.05, "", "Stretches flat photos, so a set matches."], ["balance", "Balance", 0.2, 0.8, 0.05, "", "Low is brighter. High is darker."], ["keep", "Original colour", 0, 1, 0.05, ""], CON, LIG, ["grain", "Grain", 0, 1, 0.05, ""]]
  },
  {
    id: "F04",
    name: "Paper cut-out",
    file: "papercut",
    run: papercut,
    pad: papercutPad,
    looks: PAPERCUT,
    zoom: 1.4,
    moves: true,
    use: "Puts the subject on cut or torn paper. Best with a photo whose background is already removed.",
    colours: (o2) => [["paper", "Paper"], ...o2.back === "colour" ? [["desk", "Background"]] : []],
    choices: [["edge", "Edge", ["clean", "rough", "torn", "sticker"]], ["tape", "Tape", ["none", "one", "two"]]],
    sliders: [["border", "Border", 4, 90, 1, " px"], ["rough", "Roughness", 0, 1, 0.05, ""], ["shape", "Another cut", 1, 20, 1, "", "Each number gives a different edge."], ["texture", "Paper texture", 0, 1, 0.05, ""], ["shadow", "Shadow", 0, 1, 0.05, ""]]
  },
  {
    id: "F05",
    name: "Dither",
    file: "dither",
    run: dither,
    looks: DITHER,
    zoom: 1.6,
    print: true,
    use: "Chunky pixels in very few colours.",
    colours: (o2) => "abcdef".slice(0, +o2.count).split("").map((k, i) => [k, `Colour ${i + 1}`]),
    choices: [["count", "Colours", ["2", "3", "4", "6"]], ["match", "Match", ["tone", "colour"], "Tone goes from the darkest colour to the lightest. Colour picks the closest one."], ["method", "Mix", ["pattern", "spread", "random"]]],
    sliders: [["size", "Pixel size", 2, 40, 1, " px"], CON, LIG]
  },
  {
    id: "F06",
    name: "Engraving",
    file: "engraving",
    run: engrave,
    looks: ENGRAVE,
    zoom: 2,
    print: true,
    use: "Draws the photo with lines that swell in the shadows.",
    colours: ink,
    choices: [["style", "Lines", ["lines", "hatch", "waves", "contour"]]],
    sliders: [["size", "Spacing", 4, 40, 0.5, " px"], ["angle", "Angle", 0, 180, 1, "\xB0"], ["weight", "Line weight", 0.4, 1.6, 0.05, "x"], ["relief", "Relief", 0, 1.5, 0.05, "", "Bends the lines around the shape."], ["wobble", "Hand-cut", 0, 1.5, 0.05, ""], CON, LIG, ["clean", "Clean lights", 0, 0.4, 0.01, ""]]
  },
  {
    id: "F07",
    name: "ASCII",
    file: "ascii",
    run: ascii,
    looks: ASCII,
    zoom: 1.7,
    print: true,
    use: "Rebuilds the photo from letters.",
    colours: (o2) => o2.colour === "photo" ? [["paper", "Paper"]] : INK,
    choices: [["letters", "Letters", ["code", "numbers", "words"]], ["colour", "Letter colour", ["ink", "photo"]]],
    text: (o2) => o2.letters === "words" && ["words", "Your words"],
    sliders: [["size", "Letter size", 6, 40, 1, " px"], CON, LIG, ["glow", "Glow", 0, 1, 0.05, ""]]
  },
  {
    id: "F08",
    name: "Old screen",
    file: "screen",
    run: screen,
    looks: SCREEN,
    zoom: 2,
    moves: true,
    use: "Scan lines, colour bleed, glow and bad reception.",
    colours: (o2) => o2.colour === "one" ? [["tint", "Screen colour"]] : [],
    choices: [["colour", "Colour", ["full", "one"]]],
    sliders: [["lines", "Scan lines", 0, 1, 0.05, ""], ["size", "Line spacing", 3, 24, 0.5, " px"], ["grille", "Colour dots", 0, 1, 0.05, ""], ["bleed", "Colour bleed", 0, 40, 1, " px"], ["glow", "Glow", 0, 1.5, 0.05, ""], ["bend", "Curved glass", 0, 1, 0.05, ""], ["noise", "Static", 0, 1, 0.05, ""], ["tear", "Bad signal", 0, 1, 0.05, ""], CON, LIG]
  },
  {
    id: "F09",
    name: "Film",
    file: "film",
    run: film,
    looks: FILM,
    zoom: 1.8,
    moves: true,
    use: "Grain, faded colour, light leaks and dust.",
    colours: (o2) => o2.leak > 0 ? [["leakColour", "Light leak"]] : [],
    choices: [["colour", "Colour", ["full", "none"]]],
    sliders: [["grain", "Grain", 0, 1, 0.05, ""], ["fade", "Fade", 0, 1, 0.05, ""], ["warmth", "Warmth", -1, 1, 0.05, ""], ["colourful", "Colourfulness", 0, 1.5, 0.05, ""], ["glow", "Glow", 0, 1.2, 0.05, ""], ["leak", "Light leak", 0, 1, 0.05, ""], ["dust", "Dust and hairs", 0, 1, 0.05, ""], ["edge", "Dark corners", 0, 1, 0.05, ""], CON, LIG]
  }
];
var BACK = {
  paper: [{}, "The paper colour fills the whole picture."],
  "cut-out": [{ cut: true }, "The filter fills the subject. The empty area stays transparent."],
  transparent: [{ paper: "none" }, "Only the ink stays. Whatever you put behind shows through."],
  none: [{ back: "none" }, "Transparent around the paper, ready to put over anything."],
  colour: [{ back: "colour" }, "One flat colour behind the paper."]
};
var backs = (f2, has) => f2.pad ? ["none", "colour"] : !f2.print ? [] : has ? ["paper", "cut-out", "transparent"] : ["paper", "transparent"];
var home = (f2, has) => f2.pad ? "none" : has ? "cut-out" : "paper";
function ready(f2, src, o2) {
  const u = src.width / 1080, b = f2.pad ? Math.ceil(f2.pad(o2) * u * (o2.zoom || 1)) : 0;
  if (!b) return { data: src.data, width: src.width, height: src.height, unit: u };
  const W2 = src.width + b * 2, H2 = src.height + b * 2, data = new Uint8ClampedArray(W2 * H2 * 4);
  for (let y = 0; y < src.height; y++) data.set(src.data.subarray(y * src.width * 4, (y + 1) * src.width * 4), ((y + b) * W2 + b) * 4);
  return { data, width: W2, height: H2, unit: u };
}
function apply(f2, src, o2) {
  const s = ready(f2, src, o2), out = { data: new Uint8ClampedArray(s.width * s.height * 4), width: s.width, height: s.height };
  f2.run(s, o2, out);
  return out;
}

// src/fx/cli.js
var HELP = `node filter.mjs <filter> <photo or clip> <result> [--look "Zine"] [--set "misprint=12"] [--back transparent] [--start 0] [--every 1]
node filter.mjs list            every filter, look and setting
Filters: ${FILTERS.map((f2) => `${f2.id} ${f2.name}`).join(", ")}
--set takes a label or key from the gallery prompt and can be repeated. --back is paper, transparent, cut-out, none or colour.
--every 2 holds each new grain or cut for 2 frames in a clip. Clips: .mp4, or .webm / .mov to keep transparency.`;
var die = (m) => {
  console.error(m);
  process.exit(1);
};
var args = process.argv.slice(2);
var low = (s) => String(s).toLowerCase().trim();
if (!args.length || args.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}
if (args[0] === "list") {
  for (const f2 of FILTERS) {
    console.log(`
${f2.id} ${f2.name}: ${f2.use}
  looks: ${Object.keys(f2.looks).join(", ")}`);
    for (const [k, l, op] of f2.choices) console.log(`  ${low(l)} (${k}): ${op.join(" / ")}`);
    for (const [k, l, a, b] of f2.sliders) console.log(`  ${low(l)} (${k}): ${a} to ${b}`);
    const seen = new Set(Object.values(f2.looks).flatMap((o2) => [...f2.colours(o2), ...f2.colours({ ...o2, inks: "three", colours: "three", count: "6", colour: "one", back: "colour", leak: 1 })].map(([k, l]) => `${low(l)} (${k})`)));
    if (seen.size) console.log(`  colours: ${[...seen].join(", ")}`);
  }
  process.exit(0);
}
var [id, input, output] = args;
var f = FILTERS.find((x) => low(x.id) === low(id) || low(x.name) === low(id) || x.file === low(id));
if (!f) die(`No filter called "${id}".
${HELP}`);
if (!input || !output) die(HELP);
if (!existsSync(input)) die(`Can't find ${input}`);
if (resolve(input) === resolve(output)) die("Choose a different name for the result, so the original stays safe.");
var look = Object.keys(f.looks)[0];
var back = null;
var every = 1;
var sets = [];
for (let i = 3; i < args.length; i++) {
  const a = args[i], v = args[++i];
  if (v === void 0) die(`${a} needs a value.`);
  if (a === "--look") {
    look = Object.keys(f.looks).find((n) => low(n) === low(v));
    if (!look) die(`${f.name} has these looks: ${Object.keys(f.looks).join(", ")}`);
  } else if (a === "--back") back = low(v);
  else if (a === "--every") every = Math.max(1, +v || 1);
  else if (a === "--set") sets.push(v);
  else die(`Unknown option ${a}
${HELP}`);
}
var o = { ...f.looks[look] };
for (const s of sets) {
  const j = s.indexOf("=");
  if (j < 0) die(`Write it as --set "name=value", not "${s}".`);
  const n = low(s.slice(0, j)), v = s.slice(j + 1).trim(), T = f.text && f.text({ ...o, letters: "words" });
  const ch = f.choices.find(([k, l]) => low(k) === n || low(l) === n), sl = f.sliders.find(([k, l]) => low(k) === n || low(l) === n), co = [...f.colours(o), ...f.colours({ ...o, inks: "three", colours: "three", count: "6", colour: "one", back: "colour", leak: 1 })].find(([k, l]) => low(k) === n || low(l) === n), hexed = /^#[0-9a-f]{6}$/i.test(v);
  if (co && hexed) o[co[0]] = v;
  else if (ch && ch[2].includes(low(v))) o[ch[0]] = low(v);
  else if (sl && Number.isFinite(parseFloat(v))) o[sl[0]] = Math.max(sl[2], Math.min(sl[3], parseFloat(v)));
  else if (T && (n === T[0] || n === low(T[1]))) o[T[0]] = v;
  else die(ch ? `${ch[1]} can be: ${ch[2].join(", ")}` : co ? `${co[1]} needs a colour like #f75c2c` : sl ? `${sl[1]} needs a number from ${sl[2]} to ${sl[3]}` : `${f.name} has no setting called "${n}". Run: node filter.mjs list`);
}
var run = (cmd, a, opt = {}) => {
  const r = spawnSync(cmd, a, { maxBuffer: 2 ** 31 - 1, ...opt });
  if (r.error) die(`${cmd} is missing. Install ffmpeg first.`);
  if (r.status) die(String(r.stderr).split("\n").slice(-6).join("\n"));
  return r.stdout;
};
var clip = /\.(mp4|mov|webm|mkv|m4v|gif|avi)$/i.test(input);
var alphaOut = /\.(png|webp|webm|mov)$/i.test(output);
var vdec = /\.webm$/i.test(input) ? ["-c:v", "libvpx-vp9"] : [];
localOnly("Making filtered pictures and clips");
var info = JSON.parse(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_streams", "-of", "json", input])).streams[0];
var probe = run("ffmpeg", ["-v", "error", ...vdec, "-i", input, "-frames:v", "1", "-f", "image2pipe", "-c:v", "ppm", "-pix_fmt", "rgb24", "-"]).subarray(0, 40).toString("latin1").split(/\s+/);
var W = +probe[1];
var H = +probe[2];
if (!W || !H) die("This file could not be read.");
var O = null;
var done = 0;
var setup = (data) => {
  let has = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) {
    has = true;
    break;
  }
  const ok = backs(f, true), want = back || home(f, has), twin = { transparent: "none", none: "transparent" }[want], b = !ok.includes(want) && ok.includes(twin) ? twin : want;
  if (ok.length) {
    if (!ok.includes(b)) die(`${f.name} can have these backgrounds: ${ok.join(", ")}`);
    if (b !== "paper" && b !== "colour" && !alphaOut) die("A transparent background needs a .png or .webp file, or .webm or .mov for a clip.");
    Object.assign(o, BACK[b][0]);
  } else if (back) die(`${f.name} has no background setting.`);
  if (f.id === "F03") o.levels = levels(data);
  O = o;
};
if (!clip) {
  const data = new Uint8ClampedArray(run("ffmpeg", ["-v", "error", "-i", input, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"]));
  setup(data);
  const r = apply(f, { data, width: W, height: H }, O);
  run("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${r.width}x${r.height}`, "-i", "-", "-frames:v", "1", ...alphaOut ? ["-pix_fmt", /webp$/i.test(output) ? "bgra" : "rgba"] : ["-pix_fmt", "yuvj444p", "-q:v", "2"], .../webp$/i.test(output) ? ["-lossless", "1"] : [], output], { input: Buffer.from(r.data.buffer) });
  console.log(`${output}  ${r.width}x${r.height}`);
} else {
  const rate = info.avg_frame_rate !== "0/0" ? info.avg_frame_rate : info.r_frame_rate, dec = spawn("ffmpeg", ["-v", "error", ...vdec, "-i", input, "-f", "rawvideo", "-pix_fmt", "rgba", "-vf", `fps=${rate}`, "-"], { stdio: ["ignore", "pipe", "inherit"] }), size = W * H * 4;
  let enc = null, buf = [], got = 0;
  const codec = /\.webm$/i.test(output) ? ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-crf", "20", "-b:v", "0", "-auto-alt-ref", "0"] : /\.mov$/i.test(output) ? ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"] : ["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
  const frame = async (b) => {
    const data = new Uint8ClampedArray(b.buffer, b.byteOffset, size);
    if (!O) setup(data);
    const r = apply(f, { data, width: W, height: H }, { ...O, frame: Math.floor(done / every) });
    if (!enc) {
      enc = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${r.width}x${r.height}`, "-r", rate, "-i", "-", "-i", input, "-map", "0:v", "-map", "1:a?", "-vf", "crop=trunc(iw/2)*2:trunc(ih/2)*2", ...codec, .../\.webm$/i.test(output) ? ["-c:a", "libopus"] : ["-c:a", "aac", "-b:a", "192k"], "-shortest", output], { stdio: ["pipe", "inherit", "inherit"] });
    }
    if (!enc.stdin.write(Buffer.from(r.data.buffer))) await new Promise((k) => enc.stdin.once("drain", k));
    if (++done % 30 === 0) console.log(`${done} frames`);
  };
  for await (const c of dec.stdout) {
    buf.push(c);
    got += c.length;
    while (got >= size) {
      const all = Buffer.concat(buf);
      await frame(Buffer.from(all.subarray(0, size)));
      const rest = all.subarray(size);
      buf = rest.length ? [rest] : [];
      got = rest.length;
    }
  }
  if (!enc) die("This clip could not be read.");
  enc.stdin.end();
  const code = await new Promise((k) => enc.on("close", k));
  if (code) die("Saving the clip failed.");
  console.log(`${output}  ${done} frames`);
}
