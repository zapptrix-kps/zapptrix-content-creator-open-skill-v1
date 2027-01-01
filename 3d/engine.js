// Studio renderer for the 3D objects. three.js only.
// Procedural noise drives colour, roughness and normals. Ambient light is gathered with real occlusion. Shadows, lens and floor reflections are averaged over many passes.
import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const U = { eTex:{ value:null }, eOn:{ value:0 }, res:{ value:new THREE.Vector2(1,1) }, eGain:{ value:1 }, rimC:{ value:new THREE.Color("#ffe2c4") }, rimK:{ value:.5 }, fxA:{ value:new THREE.Vector4(1,1,1,1) }, fxB:{ value:new THREE.Vector4(1,1,1,1) } }; // fxA: noise colour, bump, roughness, scattering. fxB.x: PBR
const NOISE = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
// hair scratches: thin ridges in warped noise, broken up so they start and stop
float scr(vec3 p){ vec3 q=vec3(p.x*1.1+p.y*.5,p.y*7.-p.x*4.1+p.z*2.7,p.z*1.1)+vn(p*1.1)*1.6; float a=1.-smoothstep(0.,.012,abs(vn(q)-.5)); vec3 r=vec3(p.y*5.6+p.x*5.2-p.z*4.,p.z*.9-p.x*.6,p.y*.8)+vn(p*.9+4.)*1.4; float b=1.-smoothstep(0.,.010,abs(vn(r)-.5)); return max(a*smoothstep(.62,.74,vn(p*3.1+3.)),b*smoothstep(.66,.78,vn(p*2.7+9.))); }
`;
// d: peel (slow waviness), grain (fine bump), smudge (roughness variation), mottle (colour variation), scratch, speck, dust, sss, sssC, rim, weave, fibre
export function surface(m, d) { const D = { peel:.2, grain:.2, smudge:.4, mottle:.05, scratch:.2, speck:0, dust:.15, sss:0, sssC:"#ffb08a", rim:1, weave:0, fibre:0, size:1, ...d }; m.userData.surf = D;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms,U,{ dA:{ value:new THREE.Vector4(D.peel,D.grain,D.smudge,D.mottle) }, dB:{ value:new THREE.Vector4(D.scratch,D.speck,D.dust,D.sss) }, dC:{ value:new THREE.Vector4(D.rim,D.weave,D.fibre,D.size) }, sssC:{ value:new THREE.Color(D.sssC) } });
    sh.vertexShader = "varying vec3 vO; varying vec3 vON; varying vec3 vWN;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvO=position; vON=normal; vWN=normalize(mat3(modelMatrix)*normal);");
    let f = "varying vec3 vO; varying vec3 vON; varying vec3 vWN; uniform vec4 dA,dB,dC,fxA,fxB; uniform vec3 sssC,rimC; uniform float rimK,eOn,eGain; uniform sampler2D eTex; uniform vec2 res; uniform mat3 normalMatrix;\n"+NOISE+`
float height(vec3 p){ float h=dA.x*.010*vn(p*9.)+dA.x*.003*vn(p*26.); h+=dA.y*.0011*vn(p*120.)+dA.y*.0006*vn(p*230.); h-=dB.x*.0016*scr(p); if(dC.y>0.){ vec2 w=p.xy*92.; h+=dC.y*.0035*(sin(w.x)*sin(w.y)>0.?abs(sin(w.x)):abs(sin(w.y))); } if(dC.z>0.) h+=dC.z*.004*(fbm(p*vec3(60.,60.,60.))+.5*vn(p*vec3(240.,40.,60.))); return h; }
vec3 bumpN(vec3 n,vec3 p,float k){ float e=.0022; float h=height(p); vec3 g=vec3(height(p+vec3(e,0,0))-h,height(p+vec3(0,e,0))-h,height(p+vec3(0,0,e))-h)/e; vec3 no=normalize(vON); g-=no*dot(g,no); return normalize(n-k*normalize(normalMatrix*vec3(1.))*0.-k*(normalMatrix*g)); }
`+sh.fragmentShader;
    f = f.replace("#include <color_fragment>",`#include <color_fragment>
  vec3 P=vO*dC.w; float mot=fbm(P*2.3)-.47, fine=vn(P*70.)-.5; diffuseColor.rgb*=1.+fxA.x*dA.w*(mot*3.2+fine*.55); float sp=smoothstep(.79,.86,vn(P*46.))*step(.35,vn(P*7.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+vec3(.06,.035,.0),fxA.x*dB.y*sp);
  float up=smoothstep(.35,.95,vWN.y), dust=dB.z*up*smoothstep(.5,.8,fbm(P*5.))*.3+dB.z*.5*smoothstep(.86,.9,vn(P*95.))*(.3+.7*up); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.57,.5),fxA.x*clamp(dust,0.,.5)); float scv=scr(P); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+.03,fxA.x*dB.x*scv*.5);`);
    f = f.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
  float sm=fbm(P*1.9+7.), pr=smoothstep(.45,.7,fbm(P*4.4+2.)); roughnessFactor=clamp(roughnessFactor*(1.+dA.z*((sm-.47)*1.9+pr*.16))+dB.x*scv*.25+dust*.5,.04,1.); roughnessFactor=clamp(mix(roughness,roughnessFactor,fxA.z),.04,1.); if(fxB.x<.5) roughnessFactor=1.;`);
    f = f.replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n  normal=bumpN(normal,P,fxA.y);");
    f = f.replace("#include <clearcoat_normal_fragment_maps>","#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n  clearcoatNormal=bumpN(clearcoatNormal,P,.55*fxA.y);\n#endif");
    f = f.replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\n  if(fxB.x<.5) metalnessFactor=0.;");
    f = f.replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
  if(fxB.x<.5){ material.specularColor=vec3(0.); material.specularColorBlended=vec3(0.); material.specularF90=0.;
#ifdef USE_CLEARCOAT
    material.clearcoat=0.;
#endif
  }`);
    f = f.replace("#include <lights_fragment_maps>",`#include <lights_fragment_maps>
  float ao=1.; if(eOn>.5){ vec4 E=texture2D(eTex,gl_FragCoord.xy/res); ao=clamp(E.a*4.,0.,1.); vec3 al=diffuseColor.rgb; vec3 mb=max(vec3(ao),((ao*(2.0404*al-.3324)+(-4.7951*al+.6417))*ao+(2.7552*al+.6903))*ao);
#if defined( RE_IndirectDiffuse )
    irradiance=E.rgb*12.566*eGain*mb/max(ao,.02);
#endif
#if defined( RE_IndirectSpecular )
    float nv=saturate(dot(normal,geometryViewDir)); float so=saturate(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao); radiance*=so;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance*=saturate(pow(nv+ao,.6)-1.+ao);
  #endif
#endif
  }`);
    f = f.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
  if(dB.w*fxA.w>0.){
#if NUM_DIR_LIGHTS > 0
    for(int i=0;i<NUM_DIR_LIGHTS;i++){ vec3 L=directionalLights[i].direction; float nl=dot(normal,L); float wrap=saturate((nl+.6)/1.6)-saturate(nl); float back=pow(saturate(dot(geometryViewDir,-normalize(L+normal*.35))),2.5); reflectedLight.directDiffuse+=dB.w*sssC*diffuseColor.rgb*directionalLights[i].color*(wrap*.42+back*.8)*(.35+.65*ao)*.318; }
#endif
#if NUM_POINT_LIGHTS > 0
    for(int i=0;i<NUM_POINT_LIGHTS;i++){ float pd=length(pointLights[i].position-geometryPosition); reflectedLight.directDiffuse+=dB.w*sssC*diffuseColor.rgb*pointLights[i].color*exp(-pd*1.9)*.55; }
#endif
    reflectedLight.indirectDiffuse+=dB.w*sssC*diffuseColor.rgb*(1.-ao)*.16; }`);
    f = f.replace("#include <opaque_fragment>",`float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.2); outgoingLight+=rimC*rimK*dC.x*fr*(.25+.75*saturate(vWN.y*.6+.5))*ao*(.35+.65*diffuseColor.rgb);\n#include <opaque_fragment>`);
    sh.fragmentShader = f; };
  m.customProgramCacheKey = () => "surf14"; return m; }

// The light in the room, as one function. It builds the reflection map and also feeds the ambient light.
const box = (d, az, el, w, h, soft) => { const a = Math.atan2(d.x,d.z), e = Math.asin(Math.max(-1,Math.min(1,d.y))); let da = Math.abs(((a-az+Math.PI*3)%(Math.PI*2))-Math.PI), de = Math.abs(e-el); const s = (v,l) => { const t = Math.max(0,Math.min(1,(l+soft-v)/(soft*2))); return t*t*(3-2*t); }; return s(da,w)*s(de,h); };
export const ROOMS = {
  day:{ top:[.34,.33,.33], mid:[.26,.235,.21], low:[.2,.15,.11], key:[8.6,7.5,6.1], strip:[2.6,2.9,3.4], back:[4.6,3.5,2.7], keyC:"#ffe9cf", rim:"#ffe0c0", floor:"#cfc4b6", wall:"#d8d0c6" },
  night:{ top:[.1,.12,.2], mid:[.07,.075,.12], low:[.09,.06,.05], key:[8.5,7,5.4], strip:[2.4,3.8,7.5], back:[8,3.6,1.8], keyC:"#ffd9b0", rim:"#86a8ff", floor:"#2c2a30", wall:"#23232b" } };
export const env = (d, r) => { const u = d.y, k = u > 0 ? Math.pow(u,.6) : 0, l = u < 0 ? Math.pow(-u,.5) : 0, c = r.mid.map((m,i) => u > 0 ? m+(r.top[i]-m)*k : m+(r.low[i]-m)*l); const a = box(d,-.75,.72,.42,.3,.16), b = box(d,1.45,.25,.13,.62,.1), e = box(d,2.75,.35,.5,.16,.14); return c.map((v,i) => v+r.key[i]*a+r.strip[i]*b+r.back[i]*e); };
function roomMap(R, r) { const w = 1024, h = 512, D = new Float32Array(w*h*4), d = new THREE.Vector3(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const th = (y+.5)/h*Math.PI-Math.PI/2, ph = ((x+.5)/w-.5)*Math.PI*2; d.set(Math.cos(th)*Math.cos(ph),Math.sin(th),Math.cos(th)*Math.sin(ph)); const c = env(d,r), i = (y*w+x)*4; D[i] = c[0]; D[i+1] = c[1]; D[i+2] = c[2]; D[i+3] = 1; } const t = new THREE.DataTexture(D,w,h,THREE.RGBAFormat,THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const p = new THREE.PMREMGenerator(R), o = p.fromEquirectangular(t).texture; p.dispose(); return o; }

const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f*(i%b); i = Math.floor(i/b); } return r; };
export function studio({ W, H, pr = 2, room = "day", floorY = -5, extent = 7, focus = [0,0,0], lens = .06, exposure = 1, bloom = .5, shine = 1, fog = 0, clear = false, msaa = 4, fx = {} }) {
  const X = { noise:1, normal:1, rough:1, sss:1, pbr:1, ao:1, soft:1, rim:1, bloom:1, reflect:1, aces:1, dof:1, fog:1, ...fx }; U.fxA.value.set(X.noise,X.normal,X.rough,X.sss); U.fxB.value.x = X.pbr; if (!X.dof) lens = 0; const r = ROOMS[room], R = new THREE.WebGLRenderer({ antialias:false, preserveDrawingBuffer:true, alpha:clear, premultipliedAlpha:!clear }); R.setPixelRatio(pr); R.setSize(W,H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group(), w = Math.round(W*pr), h = Math.round(H*pr); scene.add(world); scene.environment = roomMap(R,r); scene.environmentIntensity = 1; U.res.value.set(w,h); U.rimC.value.set(r.rim); U.rimK.value = X.rim*(room === "night" ? .9 : .13);
  const light = (c,k,s) => { const l = new THREE.DirectionalLight(c,k); l.castShadow = true; l.shadow.mapSize.set(s,s); Object.assign(l.shadow.camera,{ left:-extent,right:extent,top:extent,bottom:-extent,near:.5,far:44 }); l.shadow.bias = -.0005; l.shadow.normalBias = .028; l.shadow.radius = X.soft ? 5 : 1; scene.add(l,l.target); return l; };
  const key = light(r.keyC,room === "night" ? 2.3 : 2.7,2048), amb = light("#ffffff",1,1024); amb.shadow.bias = -.0012; amb.shadow.normalBias = .035; key.position.set(-8.5,12,11);
  const F = { type:THREE.HalfFloatType, samples:msaa }, one = new THREE.WebGLRenderTarget(w,h,{ ...F, depthTexture:new THREE.DepthTexture(w,h,THREE.FloatType) }), sum = new THREE.WebGLRenderTarget(w,h,{ type:THREE.FloatType }), E1 = new THREE.WebGLRenderTarget(w,h,{ ...F, samples:0 }), E = new THREE.WebGLRenderTarget(w,h,{ type:THREE.FloatType }), mir = new THREE.WebGLRenderTarget(w>>1,h>>1,{ type:THREE.HalfFloatType });
  // cyclorama: floor that curves up into the wall
  const pts = [], rad = 5, depth = -9; for (let i = 0; i <= 8; i++) pts.push([18-i*(18-depth-rad)/8,0]); for (let i = 1; i <= 24; i++) { const a = i/24*Math.PI/2; pts.push([depth+rad-Math.sin(a)*rad,rad-Math.cos(a)*rad]); } pts.push([depth,30]); const cg = new THREE.BufferGeometry(), v = [], ix = []; pts.forEach(([z,y],i) => { v.push(-40,floorY+y,z,40,floorY+y,z); if (i) { const a = i*2; ix.push(a-2,a-1,a,a-1,a+1,a); } }); cg.setAttribute("position",new THREE.Float32BufferAttribute(v,3)); cg.setIndex(ix); cg.computeVertexNormals();
  const fm = surface(new THREE.MeshPhysicalMaterial({ color:r.floor, roughness:.62, side:THREE.DoubleSide }),{ peel:.0, grain:.0, smudge:.0, mottle:.025, scratch:0, dust:0, rim:0 }), base = fm.onBeforeCompile, mU = { mTex:{ value:mir.texture }, mOff:{ value:new THREE.Vector2() }, mK:{ value:X.reflect ? shine : 0 }, fY:{ value:floorY } }; fm.onBeforeCompile = (sh) => { base(sh); Object.assign(sh.uniforms,mU); sh.vertexShader = "varying vec3 vW;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;"); sh.fragmentShader = "varying vec3 vW; uniform sampler2D mTex; uniform vec2 mOff; uniform float mK,fY;\n"+sh.fragmentShader.replace("#include <opaque_fragment>","{ vec4 mr=texture2D(mTex,gl_FragCoord.xy/res+mOff); float k=mK*mr.a*smoothstep(1.2,0.,vW.y-fY)*(.05+.95*pow(1.-saturate(dot(normal,geometryViewDir)),4.))*1.5; outgoingLight=mix(outgoingLight,mr.rgb,clamp(k,0.,.62)); }\n#include <opaque_fragment>"); }; fm.customProgramCacheKey = () => "floor3";
  const floor = new THREE.Mesh(cg,fm); floor.receiveShadow = true; if (!clear) scene.add(floor);
  // ambient gather material: light times visibility, visibility alone in alpha
  const am = new THREE.MeshLambertMaterial({ color:"#ffffff", side:THREE.DoubleSide }), aU = { lum:{ value:1 } }; am.onBeforeCompile = (sh) => { Object.assign(sh.uniforms,aU); sh.fragmentShader = "uniform float lum;\n"+sh.fragmentShader.replace("#include <opaque_fragment>","vec3 q=reflectedLight.directDiffuse*3.14159; gl_FragColor=vec4(q,dot(q,vec3(.2126,.7152,.0722))/lum);").replace("#include <tonemapping_fragment>","").replace("#include <colorspace_fragment>",""); };
  const flat = new THREE.OrthographicCamera(-1,1,1,-1,0,1), qs = new THREE.Scene(), vs = "varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quad.frustumCulled = false; qs.add(quad);
  const add = new THREE.ShaderMaterial({ uniforms:{ a:{ value:null }, k:{ value:1 } }, vertexShader:vs, fragmentShader:"uniform sampler2D a;uniform float k;varying vec2 u;void main(){gl_FragColor=min(texture2D(a,u),vec4(40.))*k;}", blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.OneFactor, blendDstAlpha:THREE.OneFactor, depthTest:false, depthWrite:false });
  const out = new THREE.ShaderMaterial({ uniforms:{ a:{ value:sum.texture }, ex:{ value:exposure }, asp:{ value:H/W }, sd:{ value:0 }, film:{ value:X.aces }, cov:{ value:null }, clr:{ value:clear ? 1 : 0 } }, vertexShader:vs, fragmentShader:`uniform sampler2D a,cov;uniform float ex,asp,sd,film,clr;varying vec2 u; float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 aces(vec3 c){ c*=ex/.6; c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
    void main(){ vec2 q=(u-.5)*vec2(1.,1.); vec2 ca=q*dot(q,q)*.0022; vec3 c=vec3(texture2D(a,u+ca).r,texture2D(a,u).g,texture2D(a,u-ca).b); float al=1.; if(clr>.5){ float k=clamp(texture2D(cov,u).a,0.,1.); al=k+(1.-k)*clamp(max(c.r,max(c.g,c.b))*1.1-.012,0.,1.)*smoothstep(0.,.09,min(min(u.x,1.-u.x),min(u.y,1.-u.y))); c=texture2D(a,u).rgb/max(al,.004); } c*=1.-(1.-clr)*.42*pow(dot(q*vec2(1.15,1.),q*vec2(1.15,1.))*1.5,1.2); c=film>.5?aces(c):clamp(c*ex*.95,0.,1.); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.1); c=pow(c,vec3(1./2.2)); c+=(hh(gl_FragCoord.xy+sd)-.5)*.022; gl_FragColor=vec4(c,al); }`, depthTest:false, depthWrite:false });
  // See-through pictures: how much of each pixel the object covers, kept apart from the glow.
  const cov = clear ? new THREE.WebGLRenderTarget(w,h,{ type:THREE.HalfFloatType }) : null, copy = new THREE.ShaderMaterial({ uniforms:{ a:{ value:sum.texture } }, vertexShader:vs, fragmentShader:"uniform sampler2D a;varying vec2 u;void main(){gl_FragColor=texture2D(a,u);}", depthTest:false, depthWrite:false });
  const pass = (m, t, clear) => { quad.material = m; R.setRenderTarget(t); if (clear) { R.setClearColor(0,0); R.clear(); } const a = R.autoClear; R.autoClear = false; R.render(qs,flat); R.autoClear = a; };
  // Fog: walk along each view ray and ask the key light's shadow map which parts of the air are lit.
  const fogM = new THREE.ShaderMaterial({ uniforms:{ a:{ value:one.texture }, d:{ value:one.depthTexture }, sm:{ value:null }, iv:{ value:new THREE.Matrix4() }, sv:{ value:new THREE.Matrix4() }, cp:{ value:new THREE.Vector3() }, L:{ value:new THREE.Vector3() }, lc:{ value:new THREE.Color() }, fc:{ value:new THREE.Color(...r.mid) }, den:{ value:fog }, j:{ value:0 }, k:{ value:1 }, fy:{ value:floorY } }, vertexShader:vs, fragmentShader:`uniform sampler2D a,d; uniform highp sampler2DShadow sm; uniform mat4 iv,sv; uniform vec3 cp,L,lc,fc; uniform float den,j,k,fy; varying vec2 u; ${NOISE}
    void main(){ vec3 c=texture2D(a,u).rgb; float z=texture2D(d,u).r; vec4 q=iv*vec4(vec3(u,z)*2.-1.,1.); vec3 e=q.xyz/q.w, v=e-cp; float len=min(length(v),40.); v=normalize(v); float s0=max(0.,length(cp)-9.), st=max(0.,len-s0)/20., T=1.; vec3 acc=vec3(0.); float g=dot(v,normalize(L)), ph=.35+.9*pow(max(0.,.5+.5*g),3.); float jj=fract(j+h13(vec3(gl_FragCoord.xy,1.)));
      for(float i=0.;i<20.;i++){ vec3 p=cp+v*(s0+(i+jj)*st); float dn=den*(.35+1.3*vn(p*.55))*(.55+.75*exp(-max(0.,p.y-fy)*.22)); vec4 hq=sv*vec4(p,1.); vec3 hh=hq.xyz/hq.w; float lit=(all(greaterThan(hh,vec3(0.)))&&all(lessThan(hh,vec3(1.))))?texture(sm,vec3(hh.xy,hh.z-.002)):1.; float ab=1.-exp(-dn*st); acc+=T*ab*(lc*lit*ph+fc*.55); T*=1.-ab; }
      gl_FragColor=vec4(min(c*T+acc,vec3(40.))*k,1.); }`, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, depthTest:false, depthWrite:false });
  const bl = new UnrealBloomPass(new THREE.Vector2(w,h),bloom,.75,1.35), dir = new THREE.Vector3(), glow = [];
  const cam = new THREE.PerspectiveCamera(30,W/H,.1,90), look = new THREE.Vector3(...focus);
  function render(N = 16, NE = 48) { const K = key.position.clone(), C = cam.position.clone(); cam.lookAt(look); cam.updateMatrixWorld(); const mats = [];
    // 1. ambient light with occlusion
    U.eOn.value = 0; key.visible = false; amb.visible = true; glow.forEach((g) => g.visible = false); const hide = []; world.traverse((o) => { if (o.isMesh && o.material.transmission > 0) { hide.push(o); o.visible = false; } }); scene.overrideMaterial = am; R.setClearColor(0,0); const S = new THREE.Color();
    for (let i = 0; i < NE; i++) { const y = 1-2*(i+.5)/NE, a = i*2.399963, q = Math.sqrt(1-y*y); dir.set(Math.cos(a)*q,y,Math.sin(a)*q); const c = env(dir,r).map((x) => Math.min(x,6)), m = Math.max(...c); S.setRGB(c[0]/m,c[1]/m,c[2]/m); amb.color.copy(S); amb.intensity = m; aU.lum.value = .2126*c[0]+.7152*c[1]+.0722*c[2]; amb.position.copy(dir).multiplyScalar(20); floor.visible = dir.y > -.02 || true; floor.castShadow = false; R.setRenderTarget(E1); R.clear(); R.render(scene,cam); add.uniforms.a.value = E1.texture; add.uniforms.k.value = 1/NE; pass(add,E,i === 0); }
    scene.overrideMaterial = null; hide.forEach((o) => o.visible = true); U.eTex.value = E.texture; key.visible = true; amb.visible = false; glow.forEach((g) => g.visible = true);
    // 2. final passes: soft key light, lens blur, smooth edges, glossy floor
    for (let i = 0; i < N; i++) { const a = hal(i+1,2), b = hal(i+1,3), c = hal(i+1,5), t = a*6.2832, q = Math.sqrt(b); if (N > 1) { key.position.set(K.x+Math.cos(t)*q*3.7*X.soft,K.y+(c-.5)*5*X.soft,K.z+Math.sin(t)*q*3.7*X.soft); cam.setViewOffset(W,H,a-.5,b-.5,W,H); cam.position.set(C.x+Math.cos(t*1.7)*Math.sqrt(c)*lens,C.y+Math.sin(t*1.7)*Math.sqrt(c)*lens,C.z); cam.lookAt(look); }
      if (i%4 === 0 && !clear) { U.eOn.value = 0; scene.environmentIntensity = .55; floor.visible = false; world.scale.y = -1; world.position.y = 2*floorY; R.setRenderTarget(mir); R.setClearColor(0,0); R.clear(); R.render(scene,cam); world.scale.y = 1; world.position.y = 0; floor.visible = true; scene.environmentIntensity = 1; }
      const g = hal(i+1,7)-.5, k = hal(i+1,11)-.5; mU.mOff.value.set(g*.03,k*.05); U.eOn.value = X.ao; R.setRenderTarget(one); R.setClearColor(0,clear ? 0 : 1); R.clear(); R.render(scene,cam); if (fog > 0 && X.fog && key.shadow.map) { const f = fogM.uniforms; f.sm.value = key.shadow.map.depthTexture; f.iv.value.copy(cam.projectionMatrixInverse).premultiply(cam.matrixWorld); f.sv.value.copy(key.shadow.matrix); f.cp.value.copy(cam.position); f.L.value.copy(key.position); f.lc.value.copy(key.color).multiplyScalar(key.intensity*.16); f.j.value = a; f.k.value = 1/N; pass(fogM,sum,i === 0); } else { add.uniforms.a.value = one.texture; add.uniforms.k.value = 1/N; pass(add,sum,i === 0); } }
    key.position.copy(K); cam.position.copy(C); cam.clearViewOffset(); cam.lookAt(look);
    if (clear) { pass(copy,cov,true); out.uniforms.cov.value = cov.texture; } if (bloom > 0 && X.bloom) bl.render(R,null,sum,0,false); R.setRenderTarget(null); quad.material = out; if (clear) { R.setClearColor(0,0); R.clear(); } out.uniforms.sd.value = (out.uniforms.sd.value+1.7)%97; R.render(qs,flat); }
  return { R, scene, world, cam, key, look, render, glow, floor }; }
export { THREE };
