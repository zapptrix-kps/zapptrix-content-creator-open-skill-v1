#!/usr/bin/env node
// Draws a 3D object to a picture with the studio kit that is packed in this skill (3d/studio.bundle.js), on this computer. Nothing is downloaded.
//   node render_object.mjs camera.js camera.png --clear          see-through background
//   node render_object.mjs camera.js draft.png --draft           quick look
//   node render_object.mjs camera.js spin.png --clear --frames 8 --length 8     spin-0.png ... spin-7.png over 8 s
// The object file imports from "studio" and exports build(colours), pose(object, t) and, if it needs one, view.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { parseArgs } from "node:util"; import { localOnly } from "./lib/local_only.mjs"; import { open } from "./lib/chrome.mjs";
const { values: o, positionals: [object, out] } = parseArgs({ allowPositionals: true, options: { clear: { type: "boolean", default: false }, draft: { type: "boolean", default: false }, software: { type: "boolean" }, width: { type: "string", default: "1080" }, t: { type: "string" }, frames: { type: "string", default: "1" }, length: { type: "string", default: "8" }, colours: { type: "string", default: "{}" }, view: { type: "string", default: "{}" }, font: { type: "string", multiple: true, default: [] } } });
if (!object || !out) { console.error("node render_object.mjs <object.js> <picture.png> [--clear] [--draft] [--frames 8 --length 8] [--font \"Caveat 700=font.woff2\"]"); process.exit(1); } localOnly("3D drawing");
const kit = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../3d/studio.bundle.js")), url = (b) => "data:text/javascript;base64," + Buffer.from(b).toString("base64");
const fonts = o.font.map((f) => { const i = f.indexOf("="), [, fam, wt] = f.slice(0, i).match(/^(.*?)\s+(\d+)$/) ?? [, f.slice(0, i), "400"]; return `@font-face{font-family:'${fam}';font-weight:${wt};src:url(data:font/woff2;base64,${fs.readFileSync(f.slice(i + 1)).toString("base64")})}`; }).join("");
const code = `import { studio } from "studio"; import * as M from "object";
const o = ${JSON.stringify({ width: +o.width, clear: o.clear, draft: o.draft, colours: JSON.parse(o.colours), view: JSON.parse(o.view) })}, v = { w:540, h:540, fov:24, camera:[0,1,12], look:[0,0,0], floorY:-2, extent:5, lens:.05, exposure:.8, bloom:.3, shine:1, room:"day", t:0, ...(M.view ?? {}), ...o.view };
await Promise.all([...document.fonts].map((f) => f.load()));
const S = studio({ W:v.w, H:v.h, pr:o.draft ? 1 : o.width/v.w, room:v.room, floorY:v.floorY, extent:v.extent, lens:v.lens, exposure:v.exposure, bloom:v.bloom, shine:v.shine, clear:o.clear }), obj = M.build(o.colours); S.world.add(obj); document.body.append(S.R.domElement);
obj.traverse((m) => { if (m.userData.glow) S.glow.push(m); if (m.isMesh && m.material.transmission > 0) m.castShadow = false; });
S.cam.fov = v.fov; S.cam.position.set(...v.camera); S.look.set(...v.look); S.cam.updateProjectionMatrix();
window.draw = (t) => { M.pose?.(obj, t ?? v.t); S.render(...(o.draft ? [6,16] : [32,64])); return S.R.domElement.toDataURL("image/png"); }; window.ready = true;`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "creator-object-")), page = path.join(dir, "page.html"); fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${fonts}body{margin:0}</style><script type="importmap">${JSON.stringify({ imports: { studio: url(kit), object: url(fs.readFileSync(object)) } })}</script><script type="module">${code}</script>`);
const b = await open({ software: o.software }); let code2 = 0;
try { await b.go(pathToFileURL(page).href); const s0 = Date.now(); while (!(await b.run("window.ready===true"))) { if (b.errors.length) throw new Error(b.errors[0]); if (Date.now() - s0 > 120000) throw new Error("it took longer than two minutes to build."); await new Promise((r) => setTimeout(r, 100)); }
  console.log(`Drawing with: ${await b.gpu()}`); const n = +o.frames, e = path.parse(out); for (let i = 0; i < n; i++) { const s = Date.now(), t = n > 1 ? (i / n) * +o.length : o.t ?? "null", f = n > 1 ? path.join(e.dir, `${e.name}-${i}${e.ext}`) : out; fs.writeFileSync(f, Buffer.from((await b.run(`draw(${t})`)).split(",")[1], "base64")); console.log(f, `${((Date.now() - s) / 1000).toFixed(1)} s`); }
} catch (e) { console.error("The object could not be drawn: " + e.message); code2 = 1; } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); } process.exit(code2);
