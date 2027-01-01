// T12 Liquid Wipe. A wavy edge crosses the frame like a lens of water: it bends both scenes, splits their colours a little and catches the light.
// One small picture holds the bend. It is made once and only moved, so any frame can be drawn on its own.
import React, { useId } from "react";
import { helpers } from "./motion.js";
const { bez, clamp } = helpers, TAU = Math.PI * 2, maps = new Map();
const wave = (x) => 0.55 * Math.sin(TAU * x) + 0.3 * Math.sin(TAU * 2 * x + 1.1) + 0.15 * Math.sin(TAU * 3 * x + 2.6);
const REACH = 78, SWELL = 30; // half the width of the lens, and the height of the waves, on a canvas 360 units wide
// How far the picture is pulled at distance d from the edge (-1 to 1): a thick lens, then two fading ripples.
const pull = (d) => { const x = d / REACH, a = Math.abs(x); if (a >= 1) return 0; const fade = (1 - x * x) * (1 - x * x); return fade * (1.55 * Math.sin(Math.PI * 1.15 * x) * Math.exp(-3.2 * x * x) + 0.34 * Math.sin(Math.PI * 5 * x) * a); };
// The strongest pull, so the picture can use its full range and stay smooth.
const PEAK = Math.max(...Array.from({ length: 400 }, (_, i) => Math.abs(pull((i / 200 - 1) * REACH))));
// Eases the bend off towards the border, so the lens never reaches past the picture.
const border = (w, h, m) => { const g = (id, x, y) => `<linearGradient id="${id}" x1="${x < 0 ? 1 : 0}" y1="${y < 0 ? 1 : 0}" x2="${x > 0 ? 1 : 0}" y2="${y > 0 ? 1 : 0}"><stop stop-color="#808080"/><stop offset="1" stop-color="#808080" stop-opacity="0"/></linearGradient>`, k = (x, y, W, H, id) => `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="url(#${id})"/>`; return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g("l", 1, 0)}${g("r", -1, 0)}${g("t", 0, 1)}${g("b", 0, -1)}${k(0, 0, m, h, "l")}${k(w - m, 0, m, h, "r")}${k(0, 0, w, m, "t")}${k(0, h - m, w, m, "b")}</svg>`); };
function mapOf(dir, waves) {
  const key = dir + waves; if (maps.has(key)) return maps.get(key);
  const nu = 220, nv = 360, half = REACH + SWELL * waves, side = dir === "left" || dir === "right", W = side ? nu : nv * 2, H = side ? nv * 2 : nu, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), im = g.createImageData(W, H), back = dir === "left" || dir === "up";
  for (let j = 0; j < nv * 2; j++) for (let i = 0; i < nu; i++) { const x = (j + 0.5) / nv, u = ((i + 0.5) / nu - 0.5) * 2 * half, d = u - wave(x) * SWELL * waves, f = pull(d) / PEAK, slope = (wave(x + 0.004) - wave(x - 0.004)) / 0.008, across = f * (back ? -1 : 1), along = -f * slope * 0.12 * waves;
    const ii = back ? nu - 1 - i : i, p = (side ? j * W + ii : ii * W + j) * 4, R = side ? across : along, G = side ? along : across; im.data[p] = clamp(R * 0.5 + 0.5) * 255; im.data[p + 1] = clamp(G * 0.5 + 0.5) * 255; im.data[p + 2] = 128; im.data[p + 3] = 255; }
  g.putImageData(im, 0, 0); const url = c.toDataURL(); maps.set(key, url); return url;
}
// Call this before rendering a video, so the lens picture is ready on the first frame.
export const liquidReady = (dir = "left", waves = 1) => { const i = new Image(); i.src = mapOf(dir, waves); return i.decode(); };

export function LiquidWipe({ p, o, w, h, a, b }) {
  const id = "lq" + useId().replace(/\W/g, "");
  if (p <= 0 || p >= 1) return <div className="fill">{p <= 0 ? a : b}</div>;
  const { dir, bend, waves, split, shine } = o, q = Math.min(w, h) / 360, side = dir === "left" || dir === "right", back = dir === "left" || dir === "up", L = side ? w : h, V = side ? h : w, half = (REACH + SWELL * waves) * q, period = V * 1.05, drift = 0.1 + p * 0.55, go = bez(0.55, 0.05, 0.3, 1, p), at = -half + (L + half * 2) * go;
  // Points along the edge, moved k units behind (-) or ahead (+) of it.
  const line = (k) => Array.from({ length: 41 }, (_, i) => { const v = -8 + ((V + 16) * i) / 40, u = at + wave(v / period + drift) * SWELL * waves * q + k * q, U = back ? L - u : u; return side ? [U, v] : [v, U]; });
  const path = (pts) => pts.map((c, i) => (i ? "L" : "M") + c[0].toFixed(2) + " " + c[1].toFixed(2)).join(""), start = back ? L + 400 : -400, tail = side ? `L${start} ${V + 8}L${start} -8Z` : `L${V + 8} ${start}L-8 ${start}Z`;
  const x0 = (back ? L - at : at) - half, y0 = -drift * period, box = side ? { x: x0, y: y0, width: half * 2, height: period * 2 } : { x: y0, y: x0, width: period * 2, height: half * 2 }, size = 118 * PEAK * bend * q, rim = Math.max(1, Math.ceil(size * 0.5 * (1 + 0.13 * split) + 2)), spread = 0.13 * split, only = (r, g, bl) => `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${bl} 0 0 0 0 0 1 0`;
  return <div className="fill"><svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width={w} height={h} colorInterpolationFilters="sRGB">
      <feFlood floodColor="rgb(128,128,128)" result="flat" /><feImage href={mapOf(dir, waves)} {...box} preserveAspectRatio="none" result="lens" /><feImage href={border(w, h, rim)} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="rim" /><feMerge result="map"><feMergeNode in="flat" /><feMergeNode in="lens" /><feMergeNode in="rim" /></feMerge>
      {split > 0 ? <>{[["r", 1 + spread, only(1, 0, 0)], ["g", 1, only(0, 1, 0)], ["b", 1 - spread, only(0, 0, 1)]].map(([n, k, m]) => <React.Fragment key={n}><feDisplacementMap in="SourceGraphic" in2="map" scale={size * k} xChannelSelector="R" yChannelSelector="G" result={"d" + n} /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in={"d" + n} /></feMerge><feColorMatrix values={m} result={n} /></React.Fragment>)}<feBlend in="r" in2="g" mode="screen" result="rg" /><feBlend in="rg" in2="b" mode="screen" /></> : <><feDisplacementMap in="SourceGraphic" in2="map" scale={size} xChannelSelector="R" yChannelSelector="G" result="d" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="d" /></feMerge></>}</filter></svg>
    <div className="fill" style={{ filter: bend > 0 ? `url(#${id})` : undefined }}><div className="fill" style={{ isolation:"isolate" }}>{a}</div><div className="fill" style={{ isolation:"isolate", clipPath: `path("${path(line(0))}${tail}")` }}>{b}</div></div>
    {shine > 0 && <svg className="fill" viewBox={`0 0 ${w} ${h}`} width={w} height={h} fill="none" strokeLinecap="round" style={{ position: "absolute", inset: 0, opacity: Math.min(1, shine) }}>
      {[[0, 26, "#fff", 0.1, 7], [-3, 5, "#fff", 0.42, 1.6], [2, 1.6, "#fff", 0.75, 0.4], [34, 3, "#fff", 0.3, 1.2], [-40, 9, "#fff", 0.16, 3], [14, 12, "#0a1020", 0.14, 5], [-58, 5, "#0a1020", 0.1, 3]].map(([k, sw, c, al, bl], i) => <path key={i} d={path(line(k))} stroke={c} strokeOpacity={Math.min(1, al * (c === "#fff" ? Math.max(1, shine) : 1))} strokeWidth={sw * q} style={{ filter: `blur(${bl * q}px)` }} />)}</svg>}
  </div>;
}
