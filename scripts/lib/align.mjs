// Puts a script onto a recording. Input: the sound (mono, 16 kHz), the words a speech model heard with its rough times, and the script.
// Output: the script's own words with corrected times. Nothing here depends on one speech model or one language.
const HOP = 160, WIN = 400, N = 512;
function fft(re, im) { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) { const a = (-2 * Math.PI) / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
// What the sound does, every 10 ms: loud or quiet, and how much it changes.
export function listen(pcm) {
  const T = Math.max(1, Math.floor(pcm.length / HOP)), B = 24, L = [], db = new Float32Array(T), edge = Array.from({ length: B + 1 }, (_, i) => Math.round((700 * (Math.exp((Math.log(1 + 100 / 700) + (i / B) * Math.log((1 + 7600 / 700) / (1 + 100 / 700)))) - 1) * N) / 16000));
  for (let t = 0; t < T; t++) { const re = new Float64Array(N), im = new Float64Array(N); let e = 0; for (let i = 0; i < WIN; i++) { const x = pcm[t * HOP + i - WIN / 2] ?? 0; e += x * x; re[i] = x * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN)); } db[t] = 10 * Math.log10(e / WIN + 1e-10); fft(re, im);
    L.push(Float32Array.from({ length: B }, (_, b) => { let s = 0; const hi = Math.max(edge[b] + 1, edge[b + 1]); for (let k = edge[b]; k < hi; k++) s += re[k] ** 2 + im[k] ** 2; return Math.log10(s / (hi - edge[b]) + 1e-5); })); }
  const sorted = [...db].sort((a, b) => a - b), at = (q) => sorted[Math.floor(q * (T - 1))], floor = Math.max(at(0.05), -75), top = at(0.95), gate = Math.max(floor + 0.25 * (top - floor), top - 38), loud = Uint8Array.from(db, (x) => (x > gate ? 1 : 0));
  const change = new Float32Array(T); for (let t = 0; t < T; t++) { let s = 0; for (let b = 0; b < B; b++) { let p = 0, q = 0; for (let k = 1; k <= 3; k++) { p += L[Math.max(0, t - k)][b]; q += L[Math.min(T - 1, t + k - 1)][b]; } s += Math.abs(q - p) / 3; } change[t] = s / B; }
  const mid = [...change].sort((a, b) => a - b)[Math.floor(T * 0.9)] || 1; for (let t = 0; t < T; t++) change[t] = Math.min(1.5, change[t] / mid);
  // Stretches of sound, with holes under 0.12 s closed and clicks under 0.05 s dropped.
  const parts = []; for (let t = 0; t < T; t++) if (loud[t]) { const p = parts.at(-1); if (p && t - p[1] < 12) p[1] = t + 1; else parts.push([t, t + 1]); }
  return { T, loud, change, top, db, parts: parts.filter(([a, b]) => b - a >= 5) };
}

const UNITS = { mb: "megabyte", gb: "gigabyte", kb: "kilobyte", tb: "terabyte", km: "kilometre", kg: "kilogram", cm: "centimetre", mm: "millimetre", "%": "percent", "&": "and", "+": "plus", "@": "at" };
const plain = (s) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}%&+@]/gu, "");
const spoken = (s) => { const t = plain(s), m = t.match(/^(\d+)([a-z]{2}|%)$/); return m && UNITS[m[2]] ? m[1] + UNITS[m[2]] : UNITS[t] ?? t; };
function unlike(a, b) { if (a === b) return 0; const n = a.length, m = b.length; if (!n || !m) return 1; let p = Array.from({ length: m + 1 }, (_, i) => i); for (let i = 1; i <= n; i++) { const q = [i]; for (let j = 1; j <= m; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[m] / Math.max(n, m); }

// The words of a script, without the parts that are not spoken: [laughs], headings, tables, line numbers, comments, links and formatting.
export function scriptWords(text) { const out = []; let line = 0;
  for (let l of text.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, " ").replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, "$1").replace(/\[[^\]]*\]/g, " ").split("\n")) { if (/^\s*(#{1,6}\s|\||```|"""|---+\s*$|Number every line S01)/.test(l)) continue; l = l.replace(/^\s*(?:[-*>]\s+)?(?:S\d{1,3}\b[.:]?\s*)?/, "").replace(/[*`]|(^|\s)_|_(?=\s|$)/g, "$1"); const w = l.split(/\s+/).filter(Boolean); if (!w.length) continue; line++;
    for (const x of w) if (plain(x)) out.push({ text: x, line }); else if (out.length && out.at(-1).line === line && !/^[-–—]+$/.test(x)) out.at(-1).text += x; }
  return out; }

// Pairs the script with what was heard. One word may match up to three ("35MB" and "35 megabyte"). Returns for every script word the first heard word, or null.
export function pair(script, heard) { const n = script.length, m = heard.length, S = script.map((w) => spoken(w.text)), H = heard.map((w) => spoken(w.text)), M = [], G = 0.62, cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)); cost[0][0] = 0;
  for (let i = 0; i <= n; i++) { M.push([]); for (let j = 0; j <= m; j++) { const at = (c, a, b, kind) => { if (c < cost[i][j] - 1e-9) { cost[i][j] = c; M[i][j] = [a, b, kind]; } };
      if (i) at(cost[i - 1][j] + G, 1, 0, "missing"); if (j) at(cost[i][j - 1] + G, 0, 1, "extra");
      for (const [a, b] of [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]]) if (i >= a && j >= b) { const u = unlike(S.slice(i - a, i).join(""), H.slice(j - b, j).join("")); if (u <= (a + b > 2 ? 0.34 : 0.6)) at(cost[i - a][j - b] + u + (a + b > 2 ? 0.05 : 0), a, b, u ? "like" : "same"); } } }
  const hit = Array(n).fill(null), extra = []; for (let i = n, j = m; i || j; ) { const [a, b, k] = M[i][j]; if (k === "extra") extra.unshift(heard[j - 1]); else if (k !== "missing") for (let x = 0; x < a; x++) hit[i - a + x] = { from: j - b, to: j - 1, part: x, of: a, same: k === "same" }; i -= a; j -= b; }
  return { hit, extra }; }

// How long a word usually takes to say, in frames. Only the proportions matter.
const size = (s) => { const t = spoken(s), d = (t.match(/\d/g) ?? []).length, caps = /^[A-Z]{2,5}[^\p{L}]*$/u.test(s) ? s.replace(/[^A-Z]/g, "").length : 0; return caps ? caps * 22 : Math.max(9, 2 + 5.6 * [...t.replace(/\d|\p{M}/gu, "")].length + 26 * d); };

// Speech models mark words late, by up to half a second. Each start is moved to where the sound really changes, looking at all words together.
export function correct(ear, words) { const { T, loud, change } = ear, n = words.length; if (!n) return [];
  const run = new Int32Array(T + 1); for (let t = 0; t < T; t++) run[t + 1] = run[t] + loud[t]; const sound = (a, b) => run[b] - run[a];
  const s = words.map((w) => Math.round(w.start * 100)), want = words.map((w) => size(w.text)); { let have = 0, need = 0; for (let i = 0; i + 1 < n; i++) { have += sound(Math.max(0, Math.min(T, s[i])), Math.max(0, Math.min(T, s[i + 1]))); need += want[i]; } const r = need ? Math.min(1.8, Math.max(0.5, have / need)) : 1; for (let i = 0; i < n; i++) want[i] *= r; }
  const cand = s.map((x, i) => { const a = Math.max(0, x - (words[i].loose ? 40 : 60)), b = Math.min(T - 1, x + (words[i].loose ? 40 : 14)), o = []; for (let t = a; t <= b; t++) o.push(t); return o.length ? o : [Math.max(0, Math.min(T - 1, x))]; });
  const own = (i, t) => { const late = s[i] - t, quiet = sound(t, Math.min(T, t + 5)) < 3 ? 2.5 : 0, fresh = sound(Math.max(0, t - 6), t) <= 1 && sound(t, Math.min(T, t + 6)) >= 4 ? -1.1 : 0; return (words[i].loose ? 0.25 : 0.5) * ((late - (words[i].loose ? 0 : 10)) / 12) ** 2 - change[t] + quiet + fresh / 2; };
  const between = (i, a, b) => { const v = Math.max(1, sound(a, b)), q = Math.log(v / want[i]); return 2.4 * q * q + (v < 5 ? 3 : 0); };
  let best = cand[0].map((t) => own(0, t)), back = []; for (let i = 1; i < n; i++) { const now = [], from = []; for (const t of cand[i]) { let c = Infinity, k = 0; cand[i - 1].forEach((p, x) => { if (p >= t - 3) return; const y = best[x] + between(i - 1, p, t); if (y < c) { c = y; k = x; } }); now.push(c === Infinity ? 1e6 + best[0] : c + own(i, t)); from.push(k); } best = now; back.push(from); }
  let k = best.indexOf(Math.min(...best)); const at = Array(n); for (let i = n - 1; i >= 0; i--) { at[i] = cand[i][k]; if (i) k = back[i - 1][k]; } for (let i = 1; i < n; i++) if (at[i] <= at[i - 1]) at[i] = Math.min(T - 1, at[i - 1] + 4);
  // The first word after a silence starts with the sound itself, not inside it.
  for (let i = 0; i < n; i++) { const p = ear.parts.find(([x, y]) => x < at[i] && y > at[i]); if (p && at[i] - p[0] <= 35 && (!i || (at[i - 1] + 6 < p[0] && p[0] - at[i - 1] > 8))) at[i] = p[0]; }
  // A word ends where the next one starts, or earlier, where its sound stops.
  return at.map((a, i) => { const lim = i + 1 < n ? at[i + 1] : Math.min(T, a + Math.round(want[i] * 2.5) + 30); let e = a, hole = 0; for (let t = a; t < lim; t++) { if (loud[t]) { if (hole > 18 && t - a > 8 && e > a) break; e = t + 1; hole = 0; } else hole++; } return { start: a / 100, end: Math.max(a + 6, Math.min(lim, e)) / 100 }; }); }

export function align(pcm, heard, script) { const ear = listen(pcm), sec = (f) => f / 100; let words, missed = [], extra = [];
  if (!script) words = heard.map((w) => ({ text: w.text, start: w.start, join: w.join }));
  else { const p = pair(script, heard); extra = p.extra; words = script.map((w, i) => { const h = p.hit[i]; if (!h) return { ...w, lost: true }; const a = heard[h.from].start, b = heard[h.to].end; return { ...w, start: a + ((b - a) * h.part) / h.of, loose: h.part > 0, heard: h.same ? undefined : heard.slice(h.from, h.to + 1).map((x) => x.text).join(" ") }; });
    // A script word that was not heard goes onto the sound that has no word yet, between its neighbours.
    for (let i = 0; i < words.length; i++) if (words[i].lost) { let j = i; while (j < words.length && words[j].lost) j++; const before = words[i - 1], after = words[j], n = j - i; let a = before ? Math.max(before.start + 0.1, heard.findLast((h) => h.start <= before.start + 0.001)?.end ?? 0) : 0, b = after ? after.start - 0.12 : sec(ear.T);
        // The sound of the word before is already taken.
        const free = ear.parts.map(([x, y]) => [Math.max(sec(x), a), Math.min(sec(y), b)]).filter(([x, y]) => y - x > 0.07 && !(before && sec(0) + x === a && y - x < 0.3)); const len = free.reduce((q, [x, y]) => q + y - x, 0), big = words.slice(i, j).map((w) => size(w.text)), all = big.reduce((q, x) => q + x, 0);
        let use = free; if (len > (all / 100) * 2) { use = []; let got = 0; for (const f of after && !before ? [...free].reverse() : free) { use.push(f); got += f[1] - f[0]; if (got >= (all / 100) * 0.8) break; } use.sort((x, y) => x[0] - y[0]); } const total = use.reduce((q, [x, y]) => q + y - x, 0); let done = 0;
        for (let k = i; k < j; k++) { let t; if (total > 0.06) { let want = (done / all) * total; t = use.at(-1)[1]; for (const [x, y] of use) { if (want <= y - x - 1e-6) { t = x + want; break; } want -= y - x; } } else t = a + ((Math.max(b, a + 0.05 * n) - a) * (k - i)) / n; words[k].start = t; words[k].loose = true; words[k].sure = total > 0.06; missed.push(words[k]); done += big[k - i]; } i = j - 1; } }
  const fixed = correct(ear, words); words = words.map((w, i) => ({ ...w, ...fixed[i] }));
  // Sound that no word explains: a laugh, a breath, or something the model did not write down.
  const spare = ear.parts.map(([a, b]) => { let x = sec(a), y = sec(b); const over = words.filter((w) => w.end > x && w.start < y); if (!over.length) return [x, y]; if (over[0].start - x > 0.35) return [x, over[0].start]; return null; }).filter((p) => p && p[1] - p[0] >= 0.12 && Math.max(...ear.db.slice(Math.round(p[0] * 100), Math.round(p[1] * 100))) > ear.top - 20).reduce((o, p) => { if (o.length && p[0] - o.at(-1)[1] < 0.6 && !words.some((w) => w.start >= o.at(-1)[1] && w.start <= p[0])) o.at(-1)[1] = p[1]; else o.push([...p]); return o; }, []);
  return { words, missed, extra, spare }; }
