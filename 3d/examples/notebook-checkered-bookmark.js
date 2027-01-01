// Notebook with a checkered bookmark. An original design, built from code with Three.js: no downloaded models or textures.
// build(colours) returns the object, about 2 units wide and 4.6 tall with the bookmark, centred on 0.
// pose(object, t) sets it at time t in seconds. One slow turn lasts 8 s and loops. Any frame can be drawn in any order.
import { THREE, mat, mesh, box } from "studio";
// How it is framed: picture size, lens angle, camera and where it looks, floor height, light.
export const view = { w: 540, h: 675, fov: 22.4, camera: [0, .7, 12], look: [.1, -.2, 0], floorY: -2.75, exposure: .8, bloom: .2 };

const W = 2.0, H = 2.7, D = .46, BOARD = .05, HINGE = .27;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const deep = (c, k) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
// A flat shape with its own radius for the left and the right corners.
const plate = (x0, y0, x1, y1, l, r, S = THREE.Shape) => { const s = new S(); s.moveTo(x0 + l, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); s.lineTo(x0 + l, y1); s.absarc(x0 + l, y1 - l, l, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + l); s.absarc(x0 + l, y0 + l, l, Math.PI, Math.PI * 1.5); return s; };
const solid = (shape, depth, bevel, seg = 6) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 28 });

const ROWS = 17, COLS = 4, RW = .5, SQ = RW / COLS, RL = ROWS * SQ;
// Where the bookmark runs: out of the pages, over the lower edge, then down in a loose wave. s goes from 0 to 1.
function ribbonPath(t) {
  const sway = Math.sin(t * Math.PI / 4 - .9) * .1, flutter = Math.sin(t * Math.PI / 2) * .035;
  return new THREE.CatmullRomCurve3([V3(-.3, -H / 2 + .42, 0), V3(-.3, -H / 2 + .1, .01), V3(-.3, -H / 2 - .14, .08), V3(-.29 + sway * .2, -H / 2 - .5, .3 + flutter), V3(-.26 + sway * .5, -H / 2 - .92, .22 - flutter), V3(-.2 + sway * .8, -H / 2 - 1.32, .02), V3(-.13 + sway, -H / 2 - 1.66, .16 + flutter)]);
}
function shapeRibbon(geo, t) {
  const path = ribbonPath(t), p = geo.attributes.position, b = geo.userData.base; for (let i = 0; i < p.count; i++) {
    const x = b[i * 3], v = b[i * 3 + 1], z = b[i * 3 + 2], s = Math.min(1, v * (1 - .1 * (1 - Math.min(1, Math.abs(x) / (RW / 2))) * Math.max(0, v - .8) * 5)), c = path.getPointAt(s), d = path.getTangentAt(s), twist = .35 * Math.sin(s * 5 + t * Math.PI / 4) * s;
    const side = V3(Math.cos(twist), 0, Math.sin(twist)); side.addScaledVector(d, -side.dot(d)).normalize(); const n = side.clone().cross(d).normalize(), cup = .035 * s * (1 - (x / (RW / 2)) ** 2);
    p.setXYZ(i, c.x + side.x * x - n.x * (z + cup), c.y + side.y * x - n.y * (z + cup), c.z + side.z * x - n.z * (z + cup)); }
  p.needsUpdate = true; geo.computeVertexNormals();
}

export function build(colours = {}) {
  const c = { primary: "#ff6d3f", accent: "#ffc94a", teal: "#3ccbb9", lavender: "#b8a1f0", blue: "#6f90ff", ...colours };
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const COVER = deep(c.primary, .74), cover = mat.satin(COVER, { roughness: .6, surf: { peel: .5, grain: 2.2, smudge: .4, mottle: .06, sss: .08 } }), inner = mat.matte(deep(c.primary, .45)), thread = mat.cloth("#ffe2c4", { surf: { weave: 0 } });
  const zf = D / 2 - BOARD, x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2;
  // 1. Boards: a narrow strip by the spine, a groove that lets the cover fold, then the main board.
  for (const s of [1, -1]) { const z = s > 0 ? zf : -D / 2, b = .028;
    g.add(mesh(solid(plate(x0 + HINGE + b, y0 + b, x1 - b, y1 - b, .03, .2), BOARD, b), cover, [0, 0, z]));
    g.add(mesh(solid(plate(x0 + b + .02, y0 + b, x0 + HINGE - .075 - b, y1 - b, .03, .03), BOARD, b), cover, [0, 0, z]));
    g.add(mesh(box(.2, H - .02, BOARD * .7, .015, 4), inner, [x0 + HINGE - .03, 0, z + BOARD / 2 - s * .012])); }
  // 2. Spine, with two raised bands.
  g.add(mesh(new THREE.CylinderGeometry(D / 2 + .028, D / 2 + .028, H, 72, 1, false, Math.PI, Math.PI), cover, [x0 + .05, 0, -.0], null, [.5, 1, 1]));
  for (const y of [.86, -.86]) g.add(mesh(new THREE.TorusGeometry(D / 2 + .03, .02, 14, 60, Math.PI), cover, [x0 + .05, y, 0], [Math.PI / 2, 0, Math.PI / 2], [1, .5, 1.6]));
  // 3. Pages: a rounded block whose sides show the sheets, and a slightly hollow front edge.
  const sheets = tex(64, 1024, (x, w, h) => { x.fillStyle = "#fbf5e8"; x.fillRect(0, 0, w, h); for (let i = 0; i < 44; i++) { const k = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1; x.fillStyle = `rgba(92,74,50,${.25 + k * .4})`; x.fillRect(0, i * 23.4, w, 4 + k * 4); } });
  const pg = solid(plate(x0 + .08, y0 + .07, x1 - .045, y1 - .07, .02, .17), D - BOARD * 2 - .03, 0, 1), pp = pg.attributes.position, pu = pg.attributes.uv, dz = D - BOARD * 2 - .03; for (let i = 0; i < pp.count; i++) pu.setXY(i, .5, pp.getZ(i) / dz);
  g.add(mesh(pg, mat.paper({ map: sheets }), [0, 0, -dz / 2]));
  // 4. Striped endbands at the top and bottom of the spine.
  const bands = tex(256, 32, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? c.accent : "#fff3df"; x.fillRect(i * 16, 0, 16, h); } }); for (const y of [y0 + .055, y1 - .055]) g.add(mesh(new THREE.CylinderGeometry(.038, .038, dz, 24, 1).rotateX(Math.PI / 2), mat.cloth("#ffffff", { map: bands, surf: { weave: .3 } }), [x0 + .13, y, 0]));
  // 5. Stitching, 0.09 in from the edge. It stops where the metal corners begin.
  { const L = [], e = .115, a = x0 + HINGE + .1, r = x1 - e, go = (ax, ay, bx, by) => { const n = Math.round(Math.hypot(bx - ax, by - ay) / .098); for (let i = 0; i < n; i++) { const k = (i + .5) / n; L.push([ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(by - ay, bx - ax)]); } }; go(a, y0 + e, r - .4, y0 + e); go(a, y1 - e, r - .4, y1 - e); go(r, y0 + e + .4, r, y1 - e - .4); go(a, y0 + e, a, y1 - e);
    for (const s of [1, -1]) { const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.0095, .05, 6, 12), thread, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); L.forEach(([x, y, r0], i) => { q.setFromAxisAngle(V3(0, 0, 1), r0 - Math.PI / 2); m.setMatrixAt(i, M.compose(V3(x, y, s * (D / 2 + .031)), q, V3(1, 1, 1))); }); m.castShadow = m.receiveShadow = true; g.add(m); } }
  // 6. Brushed metal corners with a rivet.
  const steel = mat.brushed("#f3eadb", { roughness: .28 }), rivet = mat.metal("#b9ab94"); for (const s of [1, -1]) for (const v of [1, -1]) { const k = .37, r = .215, q = new THREE.Shape(), X = x1 + .012, Y = H / 2 + .012; q.moveTo(X - k, Y); q.lineTo(X - r, Y); q.absarc(X - r, Y - r, r, Math.PI / 2, 0, true); q.lineTo(X, Y - k); q.quadraticCurveTo(X - .1, Y - .1 - k * .42, X - k, Y);
    const m = mesh(solid(q, D + .062, .012, 4), steel, [0, 0, -(D + .062) / 2], null, [1, v, 1]); if (s > 0) { const front = mesh(solid(q, .012, .012, 4), steel, [0, 0, D / 2 + .022], null, [1, v, 1]), back = mesh(solid(q, .012, .012, 4), steel, [0, 0, -D / 2 - .034], null, [1, v, 1]); for (const f of [front, back]) { if (v < 0) f.material = steel.clone(), f.material.onBeforeCompile = steel.onBeforeCompile, f.material.side = THREE.DoubleSide; g.add(f); } }
    g.add(mesh(new THREE.SphereGeometry(.03, 28, 18), rivet, [x1 - .115, v * (H / 2 - .115), s * (D / 2 + .042)], null, [1, 1, .5])); }
  // 7. Elastic band that holds it shut.
  { const outer = plate(-H / 2 - .05, -D / 2 - .062, H / 2 + .05, D / 2 + .062, .07, .07); outer.holes.push(plate(-H / 2 - .022, -D / 2 - .034, H / 2 + .022, D / 2 + .034, .05, .05, THREE.Path)); const e = solid(outer, .1, .008, 3); e.rotateZ(Math.PI / 2).rotateY(Math.PI / 2); g.add(mesh(e, mat.cloth(deep(c.blue, .62), { surf: { weave: .7, size: 1.5 } }), [x1 - .56, 0, 0])); }
  // 8. Paper label in a raised frame.
  const fx = -.1, fy = .5; const fr = plate(-.43, -.3, .43, .3, .08, .08); fr.holes.push(plate(-.39, -.26, .39, .26, .05, .05, THREE.Path)); g.add(mesh(solid(fr, .012, .012, 4), cover, [fx, fy, D / 2 + .02]));
  const label = tex(970, 630, (x, w, h) => { x.fillStyle = "#fdf4e0"; x.fillRect(0, 0, w, h); x.fillStyle = "#2a2320"; x.textAlign = "center"; x.font = "700 270px Caveat,cursive"; x.fillText("Ideas", w / 2, 330); x.strokeStyle = c.accent; x.lineWidth = 20; x.lineCap = "round"; x.beginPath(); x.moveTo(270, 400); x.bezierCurveTo(420, 372, 560, 424, 710, 388); x.stroke(); x.fillStyle = "rgba(42,35,32,.26)"; x.fillRect(150, 500, w - 300, 7); });
  g.add(mesh(new THREE.PlaneGeometry(.8, .53), mat.paper({ map: label, color: "#ffffff" }), [fx, fy, D / 2 + .031]));
  // 9. Translucent page tabs. The pages behind them show through.
  [[c.teal, .62, .1], [c.lavender, .2, .0], [c.accent, -.22, -.1]].forEach(([k, y, z]) => { const m = mesh(solid(plate(-.17, -.15, .17, .15, .02, .07), .012, .006, 3), mat.glass(k, { thickness: .25, attenuationDistance: .5, roughness: .1, clearcoat: .6, dispersion: 0 }), [x1 + .03, y, z]); m.castShadow = false; g.add(m); });
  // 10. The bookmark: checkered cloth with a sewn edge and a swallowtail end.
  const check = tex(COLS * 128, ROWS * 128, (x, w, h) => { for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { x.fillStyle = (i + j) % 2 ? "#fff6e6" : deep(c.blue, .72); x.fillRect(i * 128, j * 128, 128, 128); } x.strokeStyle = "rgba(255,246,230,.85)"; x.lineWidth = 7; x.setLineDash([24, 15]); for (const q of [20, w - 20]) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, h); x.stroke(); } });
  const rg = new THREE.BoxGeometry(RW, 1, .016, 24, 150, 1), rp = rg.attributes.position, ru = rg.attributes.uv; for (let i = 0; i < rp.count; i++) { const v = .5 - rp.getY(i); rp.setY(i, v); ru.setXY(i, rp.getX(i) / RW + .5, 1 - v); } rg.userData.base = Float32Array.from(rp.array); shapeRibbon(rg, 0);
  const ribbon = mesh(rg, mat.cloth("#ffffff", { map: check, side: THREE.DoubleSide, sheen: .35, surf: { weave: .55, sss: .25, dust: 0 } })); g.add(ribbon);
  g.position.y = .55; root.userData = { ribbon: rg, inner: g }; return root;
}

export function pose(object, t = 0) {
  const a = t * Math.PI / 4; object.rotation.set(.04 + .02 * Math.sin(a + .6), -.5 + .25 * Math.sin(a), -.07 + .015 * Math.cos(a)); shapeRibbon(object.userData.ribbon, t); return object;
}
