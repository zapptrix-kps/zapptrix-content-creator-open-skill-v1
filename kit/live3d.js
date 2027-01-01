// 3D objects drawn live inside a film, seen through the film's own camera, so they swing with the scene.
//   import { live3d } from "live3d"; import * as Lamp from "../../assets/objects/lamp/lamp.js";
//   const Objects = live3d({ lamp: Lamp });
//   scenes: [{ at: 0, camera: [...], draw: ..., live: ({ t, camera }) => h(Objects, { camera, items: [{ name: "lamp", x: 180, y: 260, z: 60, t }] }) }]
// x, y and z are film units, and mark the middle of the object. scale 1 = 52 units for each unit of the model. rx, ry and rz are in radians. It covers the top 78% of the frame; { full: true } covers all of it and is slower.
import { studio, THREE } from "studio";
const PX = 52, D = 680, R = Math.PI / 180, { React } = window.Kit, h = React.createElement;
const QUALITY = { live: { pr: 1.5, msaa: 4, n: 1, ne: 6 }, draft: { pr: 2, msaa: 4, n: 2, ne: 8 }, final: { pr: 3, msaa: 0, n: 8, ne: 14 } };
export function live3d(objects, { size = [1080, 1920], full = false, room = "day", ...more } = {}) {
  const W = size[0] / 3, H = size[1] / 3, oy = H * .39, tall = 2 * (full ? Math.max(oy, H - oy) : oy), Q = QUALITY[window.FILM_RENDER ?? (location.protocol === "file:" ? "live" : "final")]; let S, stage, hold;
  const start = () => { S = studio({ W, H: tall, pr: Q.pr, msaa: Q.msaa, room, floorY: -30, extent: 6.5, lens: .03, exposure: .8, bloom: .09, ...more, clear: true }); S.cam.fov = (2 * Math.atan(tall / 2 / D)) / R; S.cam.position.set(0, 0, D / PX); S.look.set(0, 0, 0); S.cam.near = .5; S.cam.updateProjectionMatrix(); stage = new THREE.Group(); stage.matrixAutoUpdate = false; S.world.add(stage); hold = {};
    for (const [n, M] of Object.entries(objects)) { const g = new THREE.Group(), o = M.build(); g.add(o); stage.add(g); hold[n] = { g, o, M }; o.traverse((m) => { if (m.userData.glow) S.glow.push(m); if (m.isMesh && m.material.transmission > 0) m.castShadow = false; }); } };
  const m4 = () => new THREE.Matrix4(); const draw = ([x, y, s, rx, ry, rz, ty = 0], items) => { if (!S) start(); stage.matrix.copy(m4().makeTranslation(0, -ty / PX, 0)).multiply(m4().makeScale(s, s, s)).multiply(m4().makeRotationX(-rx * R)).multiply(m4().makeRotationY(ry * R)).multiply(m4().makeRotationZ(-rz * R)).multiply(m4().makeTranslation(-x / PX, y / PX, 0)); stage.matrixWorldNeedsUpdate = true;
    for (const n in hold) hold[n].g.visible = false; for (const i of items) { const v = hold[i.name]; if (!v) throw new Error(`There is no 3D object "${i.name}".`); v.g.visible = true; v.M.pose?.(v.o, i.t ?? 0); v.g.position.set(i.x / PX, -i.y / PX, (i.z ?? 40) / PX); v.g.rotation.set(i.rx ?? 0, i.ry ?? 0, i.rz ?? 0); v.g.scale.setScalar(i.scale ?? 1); } S.world.updateMatrixWorld(true); S.render(Q.n, Q.ne); return S.R.domElement; };
  return function Objects({ camera, items }) { const ref = React.useRef(); React.useLayoutEffect(() => { const c = ref.current, x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); if (items.length) x.drawImage(draw(camera, items), 0, 0, c.width, c.height); }); return h("canvas", { ref, width: W * Q.pr, height: tall * Q.pr, style: { position: "absolute", left: 0, top: oy - tall / 2, width: W, height: tall, pointerEvents: "none" } }); };
}
