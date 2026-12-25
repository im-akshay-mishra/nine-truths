// Shared engine for the ten posters: intro, camera tracking, on-screen fallback, sound, painted flames.
import * as THREE from 'three';
export { THREE };
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export const PX=1664, ASPECT=1.5;                       // poster paintings are 1664 x 2496
export const ux=x=>x/PX-.5, uy=y=>ASPECT/2-y/PX;        // painting pixels -> poster units (width = 1)

const $=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const base=new URL('.',import.meta.url).href;
const loader=new THREE.TextureLoader();
export const texture=src=>new Promise((ok,no)=>loader.load(base+src,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;ok(t)},undefined,no));

export function picture(map,w,h,order=1,opacity=1){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,opacity,depthTest:false,depthWrite:false}));
  m.renderOrder=order; return m;
}
// in camera mode only the painted part is covered, with a soft edge, so the real printed words stay visible
export function softPatch(top,fade=.07,side=.05){
  const c=document.createElement('canvas');c.width=128;c.height=192;const x=c.getContext('2d'),d=x.createImageData(128,192);
  for(let j=0;j<192;j++)for(let i=0;i<128;i++){const u=(i+.5)/128,y=ASPECT/2-(j+.5)/128,a=255*ease((top-y)/fade)*ease(Math.min(u,1-u)/side)*ease((y+ASPECT/2)/side),k=(j*128+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=a;d.data[k+3]=255}
  x.putImageData(d,0,0);return new THREE.CanvasTexture(c)}
// a cut-out placed where it was painted; box = [x0,y0,x1,y1] in painting pixels
export function cutout(map,box,order=1){
  const m=picture(map,(box[2]-box[0])/PX,(box[3]-box[1])/PX,order);
  m.home=new THREE.Vector3(ux((box[0]+box[2])/2),uy((box[1]+box[3])/2),0); m.position.copy(m.home); return m;
}
// soft watercolour shadow
export function shadow(w,h,order=1){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{o:{value:1},s:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float o,s;void main(){float r=length(v)+.05*sin(atan(v.y,v.x)*5.)+.03*sin(atan(v.y,v.x)*11.+1.);float a=smoothstep(1.,mix(.72,.1,s),r);gl_FragColor=vec4(.45,.40,.55,a*o*.5);}'}));
  m.scale.set(w,h,1); m.renderOrder=order; return m;
}
// painted flame: cream heart, orange rim, slow breathing. base of the flame sits at the mesh origin
const FV='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FF=`varying vec2 v;uniform float t,seed,on,glow;
float n(float x){return sin(x)+.5*sin(x*2.3+1.7)+.25*sin(x*4.1+.6);}
void main(){
  float y=(v.y-.2)/.52, x=(v.x-.5)*2.;
  float flick=1.+.07*n(t*3.1+seed)+.03*n(t*7.7+seed*2.);
  y/=max(.02,on*flick);
  x-=(.055*n(t*1.7+seed)+.03*n(t*4.3+seed*3.+y*2.))*y*y;
  float k=clamp(y,0.,1.);
  float w=.215*pow(k+.015,.42)*pow(1.-k,.78)*1.75*mix(.6,1.,on);
  float d=abs(x)/max(w,.001);
  float body=(y>0.&&y<1.)?smoothstep(1.04,.86,d):0.;
  vec3 cream=vec3(1.,.985,.90), gold=vec3(1.,.80,.38), rim=vec3(.95,.52,.20);
  vec3 c=mix(cream,gold,smoothstep(.35,.85,d)*.75);
  c=mix(c,rim,smoothstep(.72,1.,d));
  c=mix(c,rim,smoothstep(.30,.0,k)*.55);
  vec2 g=vec2(x,(v.y-.42)*2.1); float r=length(g);
  float halo=exp(-r*r*4.2)*.42*glow*on*(1.+.10*n(t*2.3+seed))*smoothstep(1.,.7,r);
  float a=body+halo*(1.-body);
  vec3 h=vec3(1.,.74,.34);
  gl_FragColor=vec4(mix(h,c,body/max(a,.001)),a*step(.004,on));
}`;
export function flame(height,order=3,glow=1){
  const q=height/.52, g=new THREE.PlaneGeometry(q,q); g.translate(0,q*.3,0);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:FV,fragmentShader:FF,
    uniforms:{t:{value:0},seed:{value:Math.random()*40},on:{value:1},glow:{value:glow}}}));
  m.renderOrder=order; Object.defineProperty(m,'on',{get:()=>m.material.uniforms.on.value,set:v=>{m.material.uniforms.on.value=v;m.visible=v>.004}});
  flames.add(m); return m;
}
const flames=new Set();

// ---- sound: a soft tanpura and small bells, made in the browser -----------------------------------
export class Sound{
  constructor(){this.sa=138.6;this.muted=false}
  start(){
    if(this.ctx)return; const C=window.AudioContext||window.webkitAudioContext; if(!C)return;
    const c=this.ctx=new C(); this.out=c.createGain(); this.out.gain.value=0; const lim=c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    this.out.gain.linearRampToValueAtTime(this.muted?0:.8,c.currentTime+2);
    const d=c.createDelay(1),f=c.createGain(),w=c.createGain(); d.delayTime.value=.33;f.gain.value=.45;w.gain.value=.3; this.wet=w; w.connect(d);d.connect(f).connect(d);d.connect(this.out);
    let next=c.currentTime+.2,i=0; const notes=[.75,1,1,.5];
    const tick=()=>{ if(c.state==='running'){ while(next<c.currentTime+1.2){this.string(this.sa*notes[i%4],next,i%4===3?.16:.11);next+=[1.15,.95,.95,1.75][i%4];i++} } else next=Math.max(next,c.currentTime+.2) };
    this.timer=setInterval(tick,300); tick();
    document.addEventListener('visibilitychange',()=>document.hidden?c.suspend():c.resume());
  }
  string(f,at,v){const c=this.ctx,g=c.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.02);g.gain.exponentialRampToValueAtTime(.0008,at+5.2);g.connect(this.out);g.connect(this.wet);
    for(let k=1;k<=9;k++){const o=c.createOscillator(),a=c.createGain();o.frequency.value=f*k*(1+.0004*k);a.gain.setValueAtTime(.0001,at);a.gain.linearRampToValueAtTime(.55/Math.pow(k,1.05),at+.05+.09*k);a.gain.exponentialRampToValueAtTime(.0005,at+5.2-.35*k);o.connect(a).connect(g);o.start(at);o.stop(at+5.4)}}
  bell(step=0,v=.12,delay=0,pan=0){ if(!this.ctx)return; let bus=this.out; if(pan&&this.ctx.createStereoPanner){bus=this.ctx.createStereoPanner();bus.pan.value=pan;bus.connect(this.out)} const s=[1,1.125,1.25,1.5,1.6667],c=this.ctx,at=c.currentTime+delay,f=this.sa*4*s[((step%5)+5)%5]*Math.pow(2,Math.floor(step/5));
    [[1,1,3.2],[2.01,.45,2.1],[3.02,.2,1.3],[4.17,.12,.8]].forEach(([m,a,l])=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v*a,at+.006);g.gain.exponentialRampToValueAtTime(.0004,at+l);o.connect(g);g.connect(bus);g.connect(this.wet);o.start(at);o.stop(at+l+.1)})}
  // wind, sea or rain, very quiet underneath
  bed(kind,v=.1){ if(!this.ctx)return{set(){}}; const c=this.ctx,n=c.sampleRate*4,b=c.createBuffer(2,n,c.sampleRate); for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=kind==='rain'?w*.35:l*3.2} for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k)}}
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),o=c.createOscillator(),od=c.createGain();s.buffer=b;s.loop=true;s.loopEnd=(n-4000)/c.sampleRate;f.type=kind==='rain'?'highpass':'lowpass';f.frequency.value=kind==='rain'?1800:kind==='sea'?620:380;g.gain.value=0;o.frequency.value=kind==='sea'?.13:.07;od.gain.value=kind==='rain'?0:v*.45;
    s.connect(f).connect(g).connect(this.out);o.connect(od).connect(g.gain);s.start();o.start();g.gain.setTargetAtTime(v,c.currentTime,1.5);const h={set:(x,t=1.2)=>{g.gain.setTargetAtTime(x,c.currentTime,t);od.gain.setTargetAtTime(kind==='rain'?0:x*.45,c.currentTime,t)},stop:()=>{h.set(0,.5);setTimeout(()=>{try{s.stop();o.stop()}catch(e){}},3000)}};(this.beds||=[]).push(h);return h }
  stopBeds(){(this.beds||[]).forEach(b=>b.stop());this.beds=[]}
  // a sung vowel: 'a', 'u' or 'm'
  sing(vowel,len=4,v=.16,step=0){ if(!this.ctx)return; const c=this.ctx,at=c.currentTime+.05,F={a:[[730,1],[1090,.5],[2440,.12]],u:[[320,1],[800,.28],[2200,.05]],m:[[250,1],[900,.05]]}[vowel],g=c.createGain(),f0=this.sa*Math.pow(2,step/12);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+len*.22);g.gain.setValueAtTime(v,at+len*.6);g.gain.linearRampToValueAtTime(0,at+len);g.connect(this.out);g.connect(this.wet);
    for(const [m,a] of [[1,1],[1.004,.8],[.5,.9],[1.5,.22]]){const o=c.createOscillator(),q=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.value=f0*m;l.frequency.value=4.6+m;lg.gain.value=f0*m*.004;l.connect(lg).connect(o.frequency);q.gain.value=a*.4;o.connect(q);for(const [hz,k] of F){const b=c.createBiquadFilter(),x=c.createGain();b.type='bandpass';b.frequency.value=hz;b.Q.value=7;x.gain.value=k*2.2;q.connect(b).connect(x).connect(g)}o.start(at);l.start(at);o.stop(at+len+.1);l.stop(at+len+.1)} }
  mute(m){this.muted=m;if(this.ctx){this.ctx.resume();this.out.gain.cancelScheduledValues(this.ctx.currentTime);this.out.gain.setTargetAtTime(m?0:.8,this.ctx.currentTime,.15)}}
}

// reads how the room lights the real poster, so the digital paint can match it
function roomLight(video,stage,plateImage){
  const c=document.createElement('canvas');c.width=64;c.height=96;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(plateImage,0,0,64,96);const ref=x.getImageData(0,0,64,96).data;
  const k=document.createElement('canvas');k.width=96;k.height=96;const z=k.getContext('2d',{willReadFrequently:true}),v=new THREE.Vector3(),goal=new THREE.Color(1,1,1),lin=a=>Math.pow(a/255,2.2);
  const pts=[];for(const y of [.35,.2,.05,-.1,-.17])for(const u of [-.42,-.38,.38,.42])pts.push([u,y]);
  return{goal,read(root,cam){ if(!video.videoWidth)return; z.drawImage(video,0,0,96,96);const d=z.getImageData(0,0,96,96).data,r=[[],[],[]],b=video.getBoundingClientRect(),st=stage.getBoundingClientRect();
    for(const [u,y] of pts){v.set(u,y,0).applyMatrix4(root.matrixWorld).project(cam);const px=st.left+(v.x*.5+.5)*st.width,py=st.top+(.5-v.y*.5)*st.height,i=Math.floor((px-b.left)/b.width*96),j=Math.floor((py-b.top)/b.height*96);if(i<1||j<1||i>94||j>94)continue;
      const a=(j*96+i)*4,q=(Math.floor((ASPECT/2-y)/ASPECT*96)*64+Math.floor((u+.5)*64))*4;for(let n=0;n<3;n++)r[n].push(lin(d[a+n])/Math.max(.05,lin(ref[q+n])))}
    if(r[0].length<5)return;const m=r.map(l=>clamp(l.sort((a,b)=>a-b)[l.length>>1],.18,1.15));goal.setRGB(...m,THREE.LinearSRGBColorSpace)}}}

// ---- from a bookmark -------------------------------------------------------------------------------
// Scan the back, and the painting from the front is already on the phone. One touch, and its world opens. No camera, nothing to line up.
const CARDS={"welcome": {"at": [0.448, 0.854], "live": "Notice what awakens in you."}, "lamps": {"at": [0.456, 0.745], "live": "Name one thing in your life that is already enough."}, "pearl": {"at": [0.519, 0.856], "live": "Ask yourself, “What is my life for?”"}, "wave": {"at": [0.408, 0.78], "live": "Sit still for one minute. Which “I am…” has been holding you back?"}, "lotus": {"at": [0.653, 0.715], "live": "Do one thing well, without asking how it will turn out."}, "boat": {"at": [0.461, 0.796], "live": "From illusion to truth. From confusion to clarity."}, "steps": {"at": [0.5, 0.935], "live": "Choose one line, and keep it for a week."}, "everyone": {"at": [0.5, 0.914], "live": "Greet someone you have never met, as if you were meeting yourself."}, "petals": {"at": [0.49, 0.741], "live": "Do one kind thing today, and tell no one."}, "om": {"at": [0.5, 0.803], "live": "Take three slow breaths, one for each peace."}};
const SOUND='<button class="sound" type="button" aria-label="Sound" aria-pressed="true" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="waves" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="cross" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>';
async function card({title,name,world}){
  const K=CARDS[name]||{at:[.5,.7],live:''},AR=1080/1960; document.body.className='ar'; document.body.textContent='';
  const stage=$('<div id="stage"></div>'),art=$(`<div class="art"><img alt="" src="${base+name}/card.jpg"><button class="touch" type="button" tabindex="-1" aria-hidden="true"></button></div>`);stage.append(art);
  const ui=$(`<main><section class="card"><h1></h1><p class="say" role="status"></p><button class="btn" type="button">Step inside</button></section>
   <div class="pill gone" role="status" aria-live="polite"></div><div class="line gone" role="status" aria-live="polite"></div><div class="again gone"><button class="btn" type="button"></button></div>${SOUND}</main>`);
  document.body.append(stage,ui);
  const q=s=>ui.querySelector(s),panel=q('.card'),pill=q('.pill'),line=q('.line'),again=q('.again'),soundBtn=q('.sound'),step=panel.querySelector('.btn'),say=panel.querySelector('.say'),touch=art.querySelector('.touch'),FIRST='Turn your sound on, step inside, and look all around you.';
  q('h1').textContent=title;say.textContent=FIRST;
  const sound=new Sound(),show=el=>t=>{if(t){el.textContent=t;el.classList.remove('gone')}else el.classList.add('gone')};
  const api={THREE,sound,hint:show(pill),line:t=>{if(t)pill.classList.add('gone');show(line)(t)},transport:async()=>false,again(label,fn){if(!label){again.classList.add('gone');return}const b=again.firstElementChild;b.textContent='Come back';again.classList.remove('gone');b.onclick=e=>{e.stopPropagation();again.classList.add('gone');fn()}}};
  soundBtn.onclick=e=>{e.stopPropagation();const on=soundBtn.getAttribute('aria-pressed')!=='true';soundBtn.setAttribute('aria-pressed',on);sound.mute(!on)};
  // where the lamp, the shell, the boat... sits on this screen
  const spot=()=>{const b=art.getBoundingClientRect(),w=Math.max(b.width,b.height*AR),h=w/AR;return[b.left+(b.width-w)/2+K.at[0]*w,b.top+b.height-h+K.at[1]*h]};
  const place=()=>{const b=art.getBoundingClientRect(),[x,y]=spot();touch.style.left=x-b.left+'px';touch.style.top=y-b.top+'px'};place();addEventListener('resize',place);
  let wmod,busy=false,look=null;const load=()=>import('./world.js').then(m=>{wmod=m;return world(api)});let ready=load();ready.catch(()=>{});
  const enter=async()=>{ if(busy)return;busy=true;step.disabled=true;step.textContent='Opening…';sound.start();
    try{const D=window.DeviceOrientationEvent;if(D?.requestPermission)await D.requestPermission()}catch(e){}
    let w;try{w=await ready}catch(e){console.warn(e);ready=load();ready.catch(()=>{});busy=false;step.disabled=false;step.textContent='Try again';say.textContent='This world could not open. Please check your connection and try again.';return}
    look||=new wmod.Look(document.body);api.world=w;api.look=look;sound.bell(4,.14);panel.classList.add('gone');panel.inert=true;soundBtn.hidden=false;art.classList.add('open');const [x,y]=spot();
    const view=wmod.openWorld({stage,ui,world:w,look,at:[clamp(x/innerWidth),clamp(y/innerHeight)],onCovered(){art.style.visibility='hidden'}});
    api.leave=()=>{sound.stopBeds();art.style.visibility='';art.classList.remove('open');view.close();api.line('');api.hint('');say.textContent=K.live;panel.classList.add('done');step.textContent='Step inside again';step.disabled=false;panel.inert=false;panel.classList.remove('gone');busy=false} };
  step.onclick=enter;touch.onclick=enter;
}

// ---- the experience --------------------------------------------------------------------------------
export async function experience({title,intro,poster,target,build,world,marks=[[0,1],[.02,.40]]}){
  if(world&&!new URLSearchParams(location.search).has('poster'))return card({title,name:poster.split('/')[0],world});   // from a bookmark. add ?poster to the address for the old wall-poster camera
  document.body.className='ar'; document.body.textContent='';
  const stage=$('<div id="stage"></div>');
  const ui=$(`<main><section class="intro"><img alt="" src="${base+poster}"><h1></h1><p class="say"></p><button class="btn" type="button">Open the camera</button><button class="link" type="button">See it without the camera</button></section>
   <div class="pill gone" role="status" aria-live="polite"></div><div class="line gone" role="status" aria-live="polite"></div>
   <div class="again gone"><button class="btn" type="button"></button></div>
   <button class="sound" type="button" aria-label="Sound" aria-pressed="true" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="waves" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="cross" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button></main>`);
  document.body.append(stage,ui);
  const q=s=>ui.querySelector(s), introEl=q('.intro'), pill=q('.pill'), line=q('.line'), again=q('.again'), soundBtn=q('.sound');
  ui.querySelector('h1').textContent=title; q('.say').textContent=intro;
  const [camBtn,seeBtn]=introEl.querySelectorAll('button');
  const sound=new Sound(), clock=new THREE.Clock();
  const say=(el)=>t=>{ if(t){el.textContent=t;el.classList.remove('gone')} else el.classList.add('gone') };
  const api={THREE,sound,hint:say(pill),line:t=>{if(t)pill.classList.add('gone');say(line)(t)},again(label,fn){ if(!label){again.classList.add('gone');return} const b=again.firstElementChild; b.textContent=label; again.classList.remove('gone'); b.onclick=e=>{e.stopPropagation();again.classList.add('gone');fn()} }};
  soundBtn.onclick=e=>{e.stopPropagation();const on=soundBtn.getAttribute('aria-pressed')!=='true';soundBtn.setAttribute('aria-pressed',on);sound.mute(!on)};
  const ready=build(api); ready.catch(()=>{});     // start loading pictures at once
  let mode=null, look=null, wmod=null, halt=()=>{}, busy=false;
  const worldReady=world?import('./world.js').then(async m=>{wmod=m;return world(api)}):null; worldReady?.catch(()=>{});
  const motion=async()=>{ if(!world)return; try{const D=window.DeviceOrientationEvent; if(D?.requestPermission)await D.requestPermission(); document.fonts?.load?.('40px Fondamento')}catch(e){} worldReady.then(()=>{look||=new wmod.Look(document.body)}).catch(()=>{}) };
  // step through the painting: the world spreads out from the flame until it is all around you
  api.transport=async(at)=>{ if(busy||!world)return false; busy=true; let w; try{w=await worldReady}catch(e){busy=false;return false} if(!look)look=new wmod.Look(document.body); api.world=w; api.look=look;
    const view=wmod.openWorld({stage,ui,world:w,look,at,onCovered:()=>halt(true)}); api.leave=()=>{ sound.stopBeds(); halt(false); view.close(); busy=false; api.line('');api.hint('');scene_().start(mode==='ar'?'ar':'screen') }; return true };
  let current=null; const scene_=()=>current;

  const begin=async()=>{ introEl.classList.add('gone'); introEl.inert=true; soundBtn.hidden=false; };
  const loop=(scene,root)=>{ const dt=Math.min(clock.getDelta(),.05); for(const f of flames)f.material.uniforms.t.value=clock.elapsedTime; scene.update(dt,clock.elapsedTime,root) };
  const taps=(scene)=>stage.addEventListener('pointerup',e=>scene.tap&&scene.tap(e));

  async function onScreen(note){
    if(mode==='screen')return; mode='screen'; stage.textContent='';
    let scene; try{scene=current=await ready}catch(e){return fail()}
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true}); r.setPixelRatio(Math.min(devicePixelRatio,2)); stage.append(r.domElement);
    const cam=new THREE.PerspectiveCamera(36,1,.01,30), wld=new THREE.Scene(), root=new THREE.Group(); root.add(scene.object); scene.object.position.y=0; wld.add(root); scene.object.visible=true;
    let far=3,near=1.6,low=0; const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;r.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();const t=Math.tan(cam.fov*Math.PI/360);far=Math.max(1.56/2/t,1.04/2/t/cam.aspect);near=Math.max(.80/2/t,.76/2/t/cam.aspect);low=Math.max(scene.centre??-.35,-.75+near*t*.97)}; size(); addEventListener('resize',size);
    const look={x:0,y:0,tx:0,ty:0}; stage.addEventListener('pointermove',e=>{look.tx=(e.clientX/innerWidth-.5);look.ty=(e.clientY/innerHeight-.5)});
    addEventListener('deviceorientation',e=>{if(e.gamma!=null){look.tx=clamp(e.gamma/50,-.5,.5);look.ty=clamp((e.beta-50)/60,-.5,.5)}});
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches; let z=0;
    halt=p=>r.setAnimationLoop(p?null:draw); api.hint(note||''); taps(scene); scene.start('screen'); begin();
    const draw=()=>{ const s=clamp(((scene.focus??1)-z)*.02,-.01,.01); z+=s; const k=ease(z), d=far+(near-far)*k; look.x+=(look.tx-look.x)*.05; look.y+=(look.ty-look.y)*.05;
      const sway=calm?0:Math.sin(clock.elapsedTime*.35)*.05, ax=(look.x*.7+sway)*k, ay=(-look.y*.35)*k, cy=low*k, cx=(scene.centreX??0)*k;
      cam.position.set(cx+Math.sin(ax)*d,cy+Math.sin(ay)*d,Math.cos(ax)*Math.cos(ay)*d); cam.lookAt(cx,cy,0); root.updateMatrixWorld(); loop(scene,{root,cam}); r.render(wld,cam) }; r.setAnimationLoop(draw);
  }
  function fail(){ api.hint('This painting could not load. Please check your connection and try again.'); begin() }

  async function onPoster(){
    if(mode)return; mode='ar'; camBtn.disabled=true; camBtn.textContent='Opening…'; sound.start(); await motion();
    let mar,scene;
    try{
      const [{MindARThree},s]=await Promise.all([import('./vendor/mindar-image-three.prod.js'),ready]); scene=current=s;
      mar=new MindARThree({container:stage,imageTargetSrc:base+target,uiLoading:'no',uiScanning:'no',uiError:'no',filterMinCF:.001,filterBeta:1000,warmupTolerance:3,missTolerance:12});
      mar.renderer.setPixelRatio(Math.min(devicePixelRatio,2)); const anchors=marks.map((_,i)=>mar.addAnchor(i)); let anchor=anchors[0]; await mar.start();
      const root=new THREE.Group(); root.matrixAutoUpdate=true; root.visible=false; root.add(scene.object); scene.object.visible=true; mar.scene.add(root);
      const p=new THREE.Vector3(),qt=new THREE.Quaternion(),sc=new THREE.Vector3(); let seen=false,first=true,slow,jump=false,lit=0,light=null; const tint=new THREE.Color(1,1,1);
      const lookFor=()=>{api.hint('Hold the whole painting in view');slow=setTimeout(()=>{ if(!seen)api.again('Watch it here instead',()=>{ try{mar.renderer.setAnimationLoop(null);mar.stop()}catch(e){} root.remove(scene.object); onScreen() }) },14000)};
      begin(); lookFor();
      anchors.forEach((A,i)=>{A.onTargetFound=()=>{anchor=A;scene.object.position.y=-ASPECT*(.5-(marks[i][0]+marks[i][1])/2);seen=true;jump=true;clearTimeout(slow);if(first){api.again();api.hint('')} else if(api.lost){api.hint(api.before||'')} api.lost=false};
      A.onTargetLost=()=>{if(anchor!==A)return;seen=false;api.lost=true;setTimeout(()=>{if(!seen&&scene.anchored?.()){api.hint('Point your phone back at the painting')}},2500)}});
      taps({tap:e=>{if(!first)scene.tap(e)}});
      clock.getDelta();
      halt=p=>{ if(p){mar.controller?.stopProcessVideo?.();mar.renderer.setAnimationLoop(null)} else {mar.controller?.processVideo?.(mar.video);mar.renderer.setAnimationLoop(draw)} };
      const draw=()=>{
        if(seen){ anchor.group.matrix.decompose(p,qt,sc); if(first){root.position.copy(p);root.quaternion.copy(qt);root.scale.copy(sc);root.visible=true;first=false;scene.start('ar')} else if(jump){root.position.copy(p);root.quaternion.copy(qt);root.scale.copy(sc);jump=false} else {root.position.lerp(p,.35);root.quaternion.slerp(qt,.35);root.scale.lerp(sc,.35)} }
        root.updateMatrixWorld(); if(seen&&!first&&scene.tint){ light||=roomLight(mar.video,stage,scene.plate.material.map.image); if(performance.now()-lit>400){const jump=lit===0;lit=performance.now();light.read(root,mar.camera);if(jump)tint.copy(light.goal)} tint.lerp(light.goal,.05); scene.tint(tint) }
        if(!first)loop(scene,{root,cam:mar.camera}); mar.renderer.render(mar.scene,mar.camera);
      }; mar.renderer.setAnimationLoop(draw);
      window.__ar={mar,root,get seen(){return seen}};
    }catch(e){ console.warn('camera view unavailable',e); mode=null; onScreen('') }
  }
  camBtn.onclick=onPoster;
  seeBtn.onclick=async()=>{sound.start();await motion();onScreen()};
  if(!navigator.mediaDevices?.getUserMedia){
    camBtn.hidden=true;seeBtn.className='btn';seeBtn.textContent='Wake the painting'}
}
