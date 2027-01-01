// Seek-safe motion: every function is pure. p = progress 0..1, returns CSS styles.
// Curves are fitted to measured moves in real motion design: fast early, long soft landing, no bounce.
const clamp = (v) => Math.min(1, Math.max(0, v));
const bez = (x1, y1, x2, y2, p) => { if (p <= 0) return 0; if (p >= 1) return 1; const f = (a, b, s) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < p) lo = m; else hi = m; } return f(y1, y2, (lo + hi) / 2); };
const settle = (p) => bez(0.03, 0.62, 0.24, 0.99, p);
const glide = (p) => bez(0.76, 0, 0.17, 1, p);
const punch = (p) => bez(0.56, -0.2, 0.04, 0.96, p);
const leave = (p) => bez(0.7, 0, 1, 0.5, p);
const back = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
export const helpers = { clamp, bez, settle, glide, punch, leave, back };
const axis = { left:[-1,0], right:[1,0], up:[0,-1], down:[0,1] };
const amount = { type:"number", key:"amount", label:"Amount", value:1, min:0.3, max:2, step:0.1 };
const dir = (value, label = "Direction") => ({ type:"choice", key:"dir", label, value, choices:["left","right","up","down"] });
const move = (d, v, unit = "px") => `translate(${axis[d][0]*v}${unit},${axis[d][1]*v}${unit})`;

// o holds the tweaks: amount (1 = as designed) and dir.
export const effects = [
  ["E01","Rise",0.6,"A calm entrance for text and cards.",[dir("up","Moves"),amount],(p,o)=>({opacity:p>0?clamp(0.2+p*1.8):0, transform:move(o.dir,-36*o.amount*(1-settle(p)))})],
  ["E02","Pop In",0.5,"A playful entrance for badges and buttons. The only one that bounces.",[amount],(p,o)=>({opacity:clamp(p*4), transform:`scale(${1-0.4*o.amount*(1-back(p))})`})],
  ["E03","Focus",0.7,"Pulls a title into focus.",[amount],(p,o)=>({opacity:settle(p), filter:`blur(${16*o.amount*(1-settle(p))}px)`, transform:`scale(${1+0.06*o.amount*(1-settle(p))})`})],
  ["E04","Slide In",0.6,"Lists, lower thirds and anything that enters from a side.",[dir("right","Moves"),amount],(p,o)=>({opacity:clamp(p*3), transform:move(o.dir,-110*o.amount*(1-settle(p)))})],
  ["E05","Wipe Reveal",0.8,"Uncovers an element from one edge.",[dir("right","Moves")],(p,o)=>{const q=120*(1-glide(p))-20, s={right:[-20,q,-20,-20],left:[-20,-20,-20,q],down:[-20,-20,q,-20],up:[q,-20,-20,-20]}[o.dir]; return {clipPath:`inset(${s.map(v=>v+"%").join(" ")})`};}],
  ["E06","Stamp",0.4,"Slams a key word or verdict onto the frame.",[amount],(p,o)=>({opacity:clamp(p*5), transform:`scale(${1+0.9*o.amount*(1-settle(p))}) rotate(${-7*o.amount*(1-settle(p))}deg)`})],
  ["E07","Shake",0.6,"Says no. For warnings and mistakes.",[amount],(p,o)=>({transform:`translateX(${Math.sin(p*Math.PI*10)*12*o.amount*(1-p)*(1-p)}px)`})],
  ["E08","Pulse",1.0,"One soft swell on a call to action.",[amount],(p,o)=>({transform:`scale(${1+0.06*o.amount*Math.pow(Math.sin(p*Math.PI),2)})`})],
  ["E09","Float",4,"Keeps a still element alive while you talk.",[amount],(p,o)=>({transform:`translateY(${Math.sin(p*Math.PI*2)*7*o.amount}px) rotate(${Math.sin(p*Math.PI*2+1)*0.8*o.amount}deg)`})],
  ["E10","Flip In",0.7,"Turns a card to face the camera.",[amount],(p,o)=>({opacity:clamp(p*4), transform:`perspective(900px) rotateY(${80*o.amount*(1-settle(p))}deg)`})],
  ["E11","Swing Drop",1.4,"Hangs and swings. For signs and price tags.",[amount],(p,o)=>({opacity:clamp(p*8), transformOrigin:"50% -40%", transform:`rotate(${Math.sin(p*Math.PI*4)*12*o.amount*(1-p)*(1-p)}deg) translateY(${-30*(1-settle(p*2))}px)`})],
  ["E12","Camera Punch",0.6,"Pushes in on a detail, with a tiny wind-up first.",[amount],(p,o)=>({transform:`scale(${1+0.28*o.amount*punch(p)})`})],
  // Held poses, never in-betweens. sec = seconds since the start, for the idle wiggle after landing.
  ["E13","Stop Motion",0.75,"Moves in held poses, like paper cut-outs shot frame by frame. Keeps wiggling after it lands.",[{ type:"choice", key:"style", label:"Entrance", value:"pop", choices:["pop","crawl"] },dir("right","Crawls"),{ type:"choice", key:"idle", label:"Idle wiggle", value:"on", choices:["on","off"] },{ type:"choice", key:"outline", label:"Paper edge", value:"on", choices:["on","off"] },amount],(p,o,sec=0)=>{ if (p<=0) return {opacity:0};
    const k=o.amount, edge=o.outline==="on"?{"--shadow":"0 0 0 0 transparent","--soft":"none",filter:[[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2]].map(([x,y])=>`drop-shadow(${x}px ${y}px 0 #ffffff)`).join(" ")+" drop-shadow(0 5px 6px rgba(20,20,26,.3))"}:{}, pose=(x,y,r,s)=>({...edge, transform:`translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`});
    // One small wiggle, four times a second. The crawl and the idle share it, so nothing jumps when it lands.
    const d=Math.floor(Math.max(0,sec)/0.25)%2?1:-1, wig=(x,y)=>pose(x,y-1.5*d*k,1.4*d*k,d>0?1+0.015*k:1-0.01*k); if (p>=1) return o.idle==="on"?wig(0,0):pose(0,0,0,1);
    if (o.style==="pop") { const f=[[24,-8,0.55],[-10,5,0.78],[-4,-4,1.08],[2,2,0.96],[0,-1,1.02],[0,0,1]][Math.min(5,Math.floor(p*6))]; return pose(0,f[0]*k,f[1]*k,1+(f[2]-1)*k); }
    const i=Math.min(10,Math.floor(p*11)), q=1-Math.pow(1-i/10,2.2), a=axis[o.dir]; return wig(Math.round(-a[0]*240*(1-q)),Math.round(-a[1]*240*(1-q))); }],
].map(([id,name,dur,use,opts,fn]) => ({id,name,dur,use,opts,fn}));

// Transitions: return styles for scene A (outgoing), scene B (incoming) and an optional overlay.
export const transitions = [
  ["T01","Cross Fade",0.5,"A quiet change of subject.",[],(p)=>({a:{transform:`scale(${1+0.04*p})`}, b:{opacity:p, transform:`scale(${1.04-0.04*settle(p)})`}})],
  ["T02","Slide Cover",0.7,"The new scene slides over the old one.",[dir("up")],(p,o)=>({a:{transform:move(o.dir,22*glide(p),"%")}, b:{transform:move(o.dir,-100*(1-glide(p)),"%")}})],
  ["T03","Momentum Push",0.7,"Cuts at top speed and carries on in the same direction.",[dir("left")],(p,o)=>{const q=p<0.36; return {a:{opacity:q?1:0, transform:move(o.dir,46*leave(p/0.36),"%")}, b:{opacity:q?0:1, transform:move(o.dir,-58*(1-settle((p-0.36)/0.64)),"%")}};}],
  ["T04","Zoom Through",0.7,"Dives into a detail and lands in the next scene.",[],(p)=>{const q=p<0.4; return {a:{opacity:q?1:0, transform:`scale(${1+1.4*leave(p/0.4)})`}, b:{opacity:q?0:1, transform:`scale(${0.62+0.38*settle((p-0.4)/0.6)})`}};}],
  ["T05","Circle Reveal",0.8,"Opens from the centre of the frame.",[],(p)=>({a:{transform:`scale(${1+0.06*glide(p)})`}, b:{clipPath:`circle(${75*glide(p)}% at 50% 50%)`}})],
  ["T06","Wipe",0.7,"A clean edge crosses the frame.",[dir("left")],(p,o)=>{const q=100*(1-glide(p)), s={left:[0,0,0,q],right:[0,q,0,0],up:[q,0,0,0],down:[0,0,q,0]}[o.dir]; return {a:{transform:move(o.dir,10*glide(p),"%")}, b:{clipPath:`inset(${s.map(v=>v+"%").join(" ")})`}};}],
  ["T07","Blur Swap",0.6,"Dreamy, or time passing.",[],(p)=>({a:{filter:`blur(${26*p}px)`, transform:`scale(${1+0.1*p})`}, b:{filter:`blur(${26*(1-settle(p))}px)`, opacity:clamp(p*2-0.4), transform:`scale(${1.1-0.1*settle(p)})`}})],
  ["T08","Whip Spin",0.7,"A high-energy jump.",[],(p)=>{const q=p<0.4; return {a:{opacity:q?1:0, transform:`rotate(${-38*leave(p/0.4)}deg) scale(${1+0.7*leave(p/0.4)})`}, b:{opacity:q?0:1, transform:`rotate(${30*(1-settle((p-0.4)/0.6))}deg) scale(${1.6-0.6*settle((p-0.4)/0.6)})`}};}],
  ["T09","Flash Cut",0.35,"Hits a beat. Use it once.",[],(p)=>({a:{opacity:p<0.5?1:0}, b:{opacity:p<0.5?0:1, transform:`scale(${1.08-0.08*settle((p-0.5)*2)})`}, o:{background:"var(--tk-surface)", opacity:Math.pow(1-Math.abs(p-0.5)*2,2)}})],
  ["T10","Colour Curtain",1.0,"A chapter break in your main colour.",[dir("up")],(p,o)=>({a:{opacity:p<0.5?1:0}, b:{opacity:p<0.5?0:1}, o:{background:"var(--tk-primary)", transform:move(o.dir,p<0.5?-101*(1-glide(p*2)):101*glide((p-0.5)*2),"%")}})],
  ["T11","Split Doors",0.8,"Opens from the middle. For reveals and comparisons.",[],(p)=>({a:{transform:`scale(${1+0.06*glide(p)})`}, b:{clipPath:`inset(0 ${50*(1-glide(p))}% 0 ${50*(1-glide(p))}%)`, transform:`scale(${1.12-0.12*glide(p)})`}})],
  // Drawn by LiquidWipe in liquid.jsx, because it bends the picture itself.
  ["T12","Liquid Wipe",1.1,"A wave of water crosses the frame and bends both scenes. For product and showcase cuts.",[dir("left"),{type:"number",key:"bend",label:"Bend",value:1,min:0,max:2,step:0.1},{type:"number",key:"waves",label:"Waves",value:1,min:0,max:2,step:0.1},{type:"number",key:"split",label:"Colour split",value:1,min:0,max:2,step:0.1},{type:"number",key:"shine",label:"Shine",value:1,min:0,max:2,step:0.1}],(p)=>({a:{opacity:p<1?1:0},b:{opacity:p>0?1:0}})],
].map(([id,name,dur,use,opts,fn]) => ({id,name,dur,use,opts,fn}));
