// Small helpers shared by the filters. Everything is plain maths on pixels, so the browser and the skill give the same picture.
export { hex, c01, ss, rnd, noise } from "./halftone.js";
import { hex, c01, rnd } from "./halftone.js";
export const lum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
export const unit = (src, o) => (src.unit || src.width / 1080) * (o.zoom || 1);
export const curve = (o) => { const k = 1 + (o.contrast || 0) * 1.6; return (v) => c01((v - 0.5) * k + 0.5 + (o.light || 0)); };
// Average of a grey map around a point, at any radius, in constant time.
export function averager(W, H, get) { const S = new Float64Array((W + 1) * (H + 1)), w = W + 1; for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += get(y * W + x); S[(y + 1) * w + x + 1] = S[y * w + x + 1] + s; } } return (x, y, r) => { const x0 = Math.max(0, Math.min(W - 1, Math.floor(x - r))), y0 = Math.max(0, Math.min(H - 1, Math.floor(y - r))), x1 = Math.max(x0 + 1, Math.min(W, Math.floor(x + r) + 1)), y1 = Math.max(y0 + 1, Math.min(H, Math.floor(y + r) + 1)); return (S[y1 * w + x1] - S[y0 * w + x1] - S[y1 * w + x0] + S[y0 * w + x0]) / ((x1 - x0) * (y1 - y0)); }; }
// Brightness of the photo, with empty areas counted as white.
export const grey = (d) => (p) => { const i = p * 4, a = d[i + 3] / 255; return (lum(d[i], d[i + 1], d[i + 2]) / 255) * a + 1 - a; };
// Writes one pixel of ink over paper, over a cut-out, or over nothing. I and P are 0 to 255.
export function print(D, i, ink, I, P, cut, a) { const pa = !P ? 0 : cut ? a / 255 : 1, al = pa + (1 - pa) * ink; if (al <= 0) { D[i] = I[0]; D[i + 1] = I[1]; D[i + 2] = I[2]; D[i + 3] = 0; return; } for (let h = 0; h < 3; h++) D[i + h] = (I[h] * ink + (P ? P[h] : 0) * pa * (1 - ink)) / al; D[i + 3] = al * 255; }
export const paperOf = (o) => (o.paper === "none" ? null : hex(o.paper));
// A very blurred, very small copy of the picture, for glow. Returns a sampler that fills c[0..2] with 0 to 1.
export function glowMap(src, step, keep) { const { data, width: W, height: H } = src, s = Math.max(1, Math.round(step)), w = Math.ceil(W / s), h = Math.ceil(H / s); let A = new Float32Array(w * h * 3), n = new Float32Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, p = ((y / s) | 0) * w + ((x / s) | 0), a = data[i + 3] / 255, l = lum(data[i], data[i + 1], data[i + 2]) / 255, k = keep(l) * a; A[p * 3] += (data[i] / 255) * k; A[p * 3 + 1] += (data[i + 1] / 255) * k; A[p * 3 + 2] += (data[i + 2] / 255) * k; n[p]++; }
  for (let p = 0; p < w * h; p++) for (let q = 0; q < 3; q++) A[p * 3 + q] /= n[p];
  for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const B = new Float32Array(A.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) { let t = 0; for (let e = -2; e <= 2; e++) t += A[(Math.max(0, Math.min(h - 1, y + dy * e)) * w + Math.max(0, Math.min(w - 1, x + dx * e))) * 3 + q] * [6, 4, 1][Math.abs(e)]; B[(y * w + x) * 3 + q] = t / 16; } A = B; }
  return (x, y, c) => { const u = Math.max(0, Math.min(w - 1.001, x / s - 0.5)), v = Math.max(0, Math.min(h - 1.001, y / s - 0.5)), i = Math.floor(u), j = Math.floor(v), i1 = Math.min(w - 1, i + 1), j1 = Math.min(h - 1, j + 1), f = u - i, g = v - j; for (let q = 0; q < 3; q++) c[q] = (A[(j * w + i) * 3 + q] * (1 - f) + A[(j * w + i1) * 3 + q] * f) * (1 - g) + (A[(j1 * w + i) * 3 + q] * (1 - f) + A[(j1 * w + i1) * 3 + q] * f) * g; };
}
// Darkest and brightest tones that matter (2% and 98%), so different photos can be evened out.
export function levels(d) { const H = new Uint32Array(256); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) { H[Math.round(lum(d[i], d[i + 1], d[i + 2]))]++; n++; } let a = 0, b = 255, s = 0; while (a < 255 && (s += H[a]) < n * 0.02) a++; s = 0; while (b > 0 && (s += H[b]) < n * 0.02) b--; return b - a < 24 ? [0, 1] : [a / 255, b / 255]; }
// Noise with straight facets, for scissor cuts.
export const facet = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v; };
// Distance in pixels from every pixel to the nearest one where on(p) is true.
export function distance(W, H, on) { const INF = 1e12, D = new Float64Array(W * H), n = Math.max(W, H), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let p = 0; p < W * H; p++) D[p] = on(p) ? 0 : INF;
  const line = (len, get, set) => { for (let i = 0; i < len; i++) f[i] = get(i); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (k > 0 && s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } if (s <= z[k]) { v[k] = q; continue; } k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) * (q - v[k]) + f[v[k]]); } };
  for (let x = 0; x < W; x++) line(H, (i) => D[i * W + x], (i, d) => { D[i * W + x] = d; }); for (let y = 0; y < H; y++) line(W, (i) => D[y * W + i], (i, d) => { D[y * W + i] = d; }); const R = new Float32Array(W * H); for (let p = 0; p < R.length; p++) R[p] = Math.sqrt(D[p]); return R; }
