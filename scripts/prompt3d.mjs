#!/usr/bin/env node

// src/prompt3d-cli.js
import { parseArgs } from "node:util";

// src/three.js
var KEYWORDS = [
  ["model", "procedural modelling", "Shape", "Builds the small parts too: seams, screws, vents, buttons. Without it you get a plain block.", "*"],
  ["bevel", "bevel + subdivision", "Shape", "Rounds the edges and smooths the curves. Real things never have razor-sharp edges, so this catches the light.", "*"],
  ["pbr", "PBR materials", "Surface", "Makes metal act like metal and rubber like rubber, by following how light really behaves.", "*"],
  ["noise", "procedural noise", "Surface", "Adds tiny colour differences and specks, so nothing looks like flat paint.", "*"],
  ["normal", "normal mapping", "Surface", "Fakes fine bumps such as fabric weave, paper fibre or orange-peel plastic.", "*"],
  ["rough", "roughness map", "Surface", "Makes some spots shinier than others, like smudges and worn patches.", "*"],
  ["sss", "subsurface scattering", "Surface", "Lets light sink in and glow through. For wax, skin, fruit, jelly, leaves and thin paper.", "*"],
  ["glass", "glass transmission", "Surface", "See-through material that bends what is behind it. For glass, water, ice and clear plastic.", "*"],
  ["soft", "soft directional shadows", "Light", "Shadows with a blurry edge, as if from a big studio lamp. Without it, shadows look cut out.", "*"],
  ["ao", "ambient occlusion", "Light", "Darkens gaps and corners where light can't reach. This is what makes parts feel attached.", "*"],
  ["rim", "fresnel rim light", "Light", "A thin line of light around the edge. It lifts a dark object off a dark background.", "*"],
  ["bloom", "emissive bloom", "Light", "Makes screens, lamps and neon glow into the air around them.", "*"],
  ["reflect", "planar reflection", "Light", "A shiny floor or table that mirrors the object.", "*"],
  ["dof", "depth of field", "Camera and air", "Keeps one thing sharp and blurs the rest, like a camera close-up.", "*"],
  ["fog", "volumetric fog", "Camera and air", "Air you can see, with beams of light in it. For mood, night and big spaces.", "fog mist misty haze smoke smoky forest jungle night street alley cave stage concert lighthouse beam rays spooky horror temple dream dawn"],
  ["particles", "particle system", "Camera and air", "Lots of tiny floating bits: dust, snow, sparks, confetti.", "dust snow snowy rain spark sparks fire confetti party magic magical ash pollen bubbles stars galaxy explosion firefly fireflies glitter christmas winter celebration"],
  ["aces", "ACES filmic tone mapping", "Camera and air", "Handles bright spots the way film does, so highlights stay soft and colours stay rich.", "*"]
];
var words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
function pick(text2) {
  const w = words(text2), one = (x) => [x, x.replace(/s$/, ""), x.replace(/es$/, ""), x + "s"];
  return Object.fromEntries(KEYWORDS.flatMap(([id, , , , m]) => {
    if (m === "*") return [[id, "*"]];
    const set = new Set(m.split(" ")), hit = w.find((x) => one(x).some((y) => set.has(y)));
    return hit ? [[id, hit]] : [];
  }));
}
var slug = (text2) => words(text2).filter((w) => !"a an the of with and on in at for to my some made that is from".split(" ").includes(w)).slice(0, 4).join("-") || "my-object";
function prompt3({ text: text2, on, file = "js", room = "auto", move = "slow turn", tok, skill }) {
  const name = slug(text2), base = `assets/objects/${name}/`, night = room === "night" || room === "auto" && /night|dark|neon|moon|midnight|candle|lantern|fog|mist/i.test(text2), save = { js: [`${name}.js`, "the Three.js code, exporting one function that builds the object and one that poses it at time t"], glb: [`${name}.glb`, "with the surface detail baked into its textures"], png: [`${name}.png`, "1080 px wide, see-through background"], webm: [`${name}.webm`, "a 4 second loop, 1080 px wide, see-through background"] }[file];
  return [`Make a 3D object with ${skill}. Read its 3D guide first. Object: `, { hot: `"${text2.trim() || "describe your object"}"` }, ". Build it from code in Three.js, as an original design, with no downloaded models. Use: ", { hot: KEYWORDS.filter(([id]) => on(id)).map((k) => k[1]).join(", ") }, ". Light it like a ", night ? { hot: "dark studio at night" } : "bright photo studio", ". Movement: ", move === "slow turn" ? move : { hot: move }, `. Colours: ${["primary", "accent", "teal", "lavender", "blue"].map((k) => tok[k]).join(", ")}. Save it as `, { hot: base + save[0] }, ` (${save[1]})`, file === "png" ? "." : `, with a preview picture ${base}${name}-preview.png.`, " Show me the picture before you use it anywhere."];
}

// src/prompt3d-cli.js
var { values: o, positionals: [text = ""] } = parseArgs({ allowPositionals: true, options: { light: { type: "string", default: "auto" }, move: { type: "string", default: "slow turn" }, save: { type: "string", default: "js" }, add: { type: "string", default: "" }, drop: { type: "string", default: "" }, colours: { type: "string", default: "#f75c2c,#fcbf32,#35bcad,#c3aef0,#2a54d6" } } });
var stop = (m) => {
  console.error(m);
  process.exit(1);
};
if (text === "list") {
  for (const [id, n, g, hint, when] of KEYWORDS) console.log(`${id.padEnd(10)}${n} (${g}). ${hint}${when === "*" ? "" : " Added by itself for words such as " + when.split(" ").slice(0, 6).join(", ") + "."}`);
  process.exit(0);
}
if (!text.trim()) stop("Say what the object is.");
var ids = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
var add = ids(o.add);
var drop = ids(o.drop);
var bad = [...add, ...drop].find((x) => !KEYWORDS.some((k) => k[0] === x));
if (bad) stop(`There is no keyword "${bad}". See: prompt3d.mjs list`);
if (!["auto", "day", "night"].includes(o.light)) stop("The light is auto, day or night.");
if (!["still", "slow turn", "float"].includes(o.move)) stop('The movement is still, "slow turn" or float.');
if (!["js", "glb", "png", "webm"].includes(o.save)) stop("Save as js, glb, png or webm.");
var c = ids(o.colours);
if (c.length !== 5 || c.some((x) => !/^#[0-9a-f]{6}$/i.test(x))) stop("Give five colours, such as #f75c2c, with commas between them.");
var auto = pick(text);
console.log(prompt3({ text: text.replace(/["\n]/g, " "), on: (id) => add.includes(id) || !!auto[id] && !drop.includes(id), file: o.save, room: o.light, move: o.move, tok: Object.fromEntries(["primary", "accent", "teal", "lavender", "blue"].map((k, i) => [k, c[i]])), skill: "zapptrix-content-creator-open-skill-v1" }).map((p) => p.hot ?? p).join(""));
