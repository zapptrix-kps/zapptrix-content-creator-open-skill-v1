// One small scene per keyword, drawn with it and without it.
import { studio, THREE } from "./engine.js"; import * as O from "./objects.js";
const q = new URLSearchParams(location.search), k = q.get("k"), off = q.has("off"), W = +(q.get("w") ?? 480), H = +(q.get("h") ?? 360), c = { primary:"#d8441a", accent:"#e09a17", teal:"#0f8a7a", lavender:"#8f6fe0", blue:"#1b3fa8" };
await Promise.all(["700 40px 'JetBrains Mono'","700 40px Caveat","900 40px Roboto"].map((f) => document.fonts.load(f)));
const D = { // [room, floorY, camera, look, fov, options, build]
  pbr:["day",-1.7,[0,.6,9.5],[.35,.1,0],20,{},(w) => add(w,O.computer(c),[0,0,0],[.12,-.5,0])],
  noise:["day",-1.05,[0,1.1,7],[0,-.12,0],17,{},(w) => { add(w,O.book(c,{ cover:"#0f7f72", dots:false }),[-.55,-.72,0],[-1.32,.05,.35],.72); add(w,O.mug(c),[.55,-.33,-.1],[0,-.5,0],1); }],
  normal:["day",-3,[0,.2,5.2],[0,0,0],17,{},(w) => add(w,O.book(c,{ cover:c.teal, dots:false }),[.35,-.15,0],[-.45,.5,.3],1.05)],
  rough:["day",-1.7,[1.6,2.4,7],[.25,.75,0],16,{ fx:{ rough:3.2 } },(w) => add(w,O.computer(c),[0,0,0],[.1,-.62,0])],
  sss:["night",-1,[0,.8,8],[0,.12,0],19,{ exposure:.95, bloom:.35 },(w,S) => { add(w,O.candle(c),[0,0,0],[0,.5,0]); S.key.intensity = .9; }],
  glass:["day",-1.2,[0,.5,8.5],[0,-.05,0],18,{},(w) => { add(w,O.keyboard(c),[0,-.55,-1.3],[.95,-.2,.08],.62); const s = add(w,O.glass(c,{ color:c.lavender }),[-.65,-.05,.5],[.15,.45,.15],.95), f = add(w,O.glass(c,{ shape:"flower", color:c.primary }),[.85,.0,.3],[.1,-.45,.2],.85); if (off) [[s,c.lavender],[f,c.primary]].forEach(([o,col]) => o.traverse((x) => { if (x.isMesh) x.material = O.mat.plastic(col); })); }],
  soft:["day",-1,[0,2.2,8],[0,-.25,0],20,{},(w) => { add(w,O.mug(c),[-.55,-.28,0],[0,-.5,0],1); add(w,O.cursor(c),[1.0,-.15,.1],[0,-.5,.05],.62); }],
  ao:["day",-1,[0,2.4,5.6],[.1,-.05,0],17,{},(w) => add(w,O.keyboard(c),[0,-.2,0],[.55,-.35,.05],.86)],
  rim:["night",-3,[0,.2,8],[0,.05,0],19,{ exposure:1.1, fx:{ rim:3 } },(w) => add(w,O.mic(c,{ body:"#101116" }),[0,.2,0],[.15,-.4,-.55],.9)],
  bloom:["night",-1.7,[0,.5,9.5],[0,.05,0],20,{ exposure:1.1, bloom:.75 },(w) => add(w,O.computer(c),[0,0,0],[.1,-.45,0])],
  reflect:["night",-1,[0,.75,8.5],[0,-.3,0],20,{ exposure:1.35, shine:9 },(w) => { add(w,O.mug(c),[-.75,-.28,0],[0,-.5,0],1); add(w,O.glass(c,{ color:c.teal, shape:"flower" }),[.9,-.3,.2],[0,-.4,.2],.9); }],
  model:["day",-1.7,[0,.6,9.5],[.35,.1,0],20,{},(w) => off ? add(w,wrap(O.mesh(O.box(3.3,2.8,2.6,.42,10),O.mat.plastic(c.primary))),[0,0,0],[.12,-.5,0]) : add(w,O.computer(c),[0,0,0],[.12,-.5,0])],
  bevel:["day",-1,[0,1.6,8],[0,-.15,0],19,{},(w) => { [[-1.1,c.teal,.35],[1.05,c.primary,-.5]].forEach(([x,col,r]) => { const s = 1.35, m = O.mesh(off ? new THREE.BoxGeometry(s,s,s) : O.box(s,s,s,.2,12),O.mat.plastic(col)); add(w,wrap(m),[x,-1+s/2,0],[0,r,0]); }); }],
  dof:["day",-1,[0,1.0,6.4],[0,-.3,0],24,{ lens:.3 },(w) => { add(w,O.mug(c),[0,-.42,0],[0,-.6,0],.8); add(w,O.computer(c),[-2.1,.25,-5],[0,.4,0],.8); add(w,O.book(c),[2.2,.1,-4],[0,-.5,.1],.9); add(w,O.cursor(c),[1.15,-.5,2.4],[0,-.5,.1],.42); }],
  fog:["night",-1.7,[0,.9,11],[0,.5,0],24,{ exposure:1.0, fog:.03 },(w,S) => { add(w,O.computer(c),[0,0,0],[.06,-.45,0],.95); S.key.position.set(-9,11,-9); S.key.intensity = 9; }],
  particles:["night",-1.7,[0,.6,9.5],[0,.1,0],21,{ exposure:1.15, lens:.1, bloom:.15 },(w) => { add(w,O.computer(c),[0,0,0],[.1,-.45,0]); if (!off) { const p = O.particles(420,{ spread:[8,6,8], size:.034, glow:.35 }); w.add(p); p.userData.at(1.3); } }],
  aces:["day",-1.7,[0,.6,9.5],[.35,.1,0],20,{ exposure:1.45 },(w) => { add(w,O.computer(c),[0,0,0],[.12,-.5,0]); }],
};
function wrap(m) { const g = new THREE.Group(); g.add(m); return g; }
function add(w,o,p,r,s = 1) { o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s); w.add(o); return o; }
const [room,floorY,cp,lk,fov,opt,build] = D[k], MAP = { model:0, bevel:0, glass:0, particles:0 };
const S = studio({ W, H, pr:+(q.get("dpr") ?? 1.5), room, floorY, extent:5, lens:.03, exposure:.8, bloom:room === "night" ? .4 : .25, ...opt, fx:off && !(k in MAP) ? { ...opt.fx, [k]:0 } : opt.fx }); document.body.prepend(S.R.domElement); S.cam.fov = fov; S.cam.position.set(...cp); S.look.set(...lk); S.cam.updateProjectionMatrix(); build(S.world,S); S.world.traverse((o) => { if (o.userData.glow) S.glow.push(o); if (o.isMesh && o.material.transmission > 0) o.castShadow = false; }); S.render(+(q.get("n") ?? 20),+(q.get("ne") ?? 48)); window.ready = true;
