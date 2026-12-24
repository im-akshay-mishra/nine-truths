// You are already whole: light one lamp from another, and the first loses nothing.
import {lampWorld} from './world.js';
import {lampModel,TIP,RIM} from './lamp3d.js';
import {THREE,experience,texture,picture,cutout,shadow,flame,ease,clamp,softPatch,ux,uy,PX,ASPECT} from '../ar.js';
const BOX={big:[275,1890,743,2192],small:[729,1997,1061,2215],j1:[581,2181,728,2293],j2:[717,2245,863,2339],j3:[1035,2221,1173,2286],j4:[1115,2115,1246,2186]};
const WICK={big:[712,1934],small:[773,2016]}, COUNT=26, WHITE=new THREE.Color(1,1,1);

async function build(api){
  const names=Object.keys(BOX), maps=Object.fromEntries(await Promise.all(names.map(async n=>[n,await texture(`lamps/${n}.webp`)]))), plateMap=await texture('lamps/plate.jpg');
  const o=new THREE.Group(); o.visible=false;
  const plate=picture(plateMap,1,ASPECT,0,0); o.add(plate);
  const parts={}, sh={};
  for(const n of names){ const b=BOX[n], big=n==='big'||n==='small', w=(b[2]-b[0])/PX;
    const s=shadow(w*(big?1.35:1.2),w*(big?.34:.3),1); s.home=[ux((b[0]+b[2])/2)+(n==='big'?-.03:.03)*(big?1:.3),uy(b[3])+(big?.012:.012)]; s.position.set(...s.home,0.001); o.add(s); sh[n]=s;
    const c=cutout(maps[n],b,2); c.material.opacity=0; o.add(c); parts[n]=c; }
  const lift={big:.12,small:.19,j1:.24,j2:.30,j3:.27,j4:.15};
  const fl={}; for(const n of ['big','small']){ const f=flame((n==='big'?148:118)/PX,3,1.15); f.position.set(ux(WICK[n][0])-parts[n].home.x,uy(WICK[n][1])-parts[n].home.y,.002); parts[n].add(f); fl[n]=f; f.on=0; }
  // rim radius and rim centre of each lamp, measured in the painting
  const solid={},K={value:1},TT={value:0};lampModel().then(make=>{for(const [n,R,cx,cy,yaw] of [['big',197,477,1976,-.23],['small',140,919,2061,Math.PI+.23]]){const g=new THREE.Group(),m=make({k:K,t:TT,order:n==='big'?2.2:2.4,alpha:0});m.position.y=-RIM;m.rotation.y=yaw;const h=new THREE.Group();h.add(m);h.scale.setScalar(R/PX);h.position.set(ux(cx)-parts[n].home.x,uy(cy)-parts[n].home.y,0);g.add(h);o.add(g);solid[n]={g,h,m,yaw,at:h.position.clone()};fl[n].renderOrder=n==='big'?2.3:2.5}}).catch(()=>{});
  const spark=flame(.05,5,1.6); spark.on=0; o.add(spark);
  // the lamps that are lit from the first one
  const many=[], sw=(BOX.small[2]-BOX.small[0])/PX, shh=(BOX.small[3]-BOX.small[1])/PX, wx=ux(WICK.small[0])-parts.small.home.x, wy=uy(WICK.small[1])-parts.small.home.y;
  for(let i=0;i<COUNT;i++){ const g=new THREE.Group(), m=picture(maps.small,sw,shh,4), f=flame(118/PX,4,1); f.position.set(wx,wy,.001); g.add(m,f); g.visible=false; g.lamp=m; g.fl=f; f.on=0;
    const ring=i%3, a=i*2.39996; g.a=a; g.r=[.40,.68,1.05][ring]+((i*37)%10)/50; g.y0=-.45+((i*53)%26)/26*1.25; g.sp=.09-.02*ring; g.size=[.55,.62,.7][ring]; g.mirror=i%2?-1:1; g.bob=i*1.7; o.add(g); many.push(g); }

  let state='idle',t=0,since=0,flags={}; const inv=new THREE.Quaternion(),cq=new THREE.Quaternion(),v=new THREE.Vector3(),from=new THREE.Vector3(),to=new THREE.Vector3();
  const go=s=>{state=s;since=0;flags={}}, once=(k,at,fn)=>{ if(since>=at&&!flags[k]){flags[k]=1;fn()} };
  const hint=s=>{api.before=s;api.hint(s)};
  let up=0, wake=0, small=0, bigOn=0, leave=0;
  const start=mode=>{ if(mode==='ar'&&!plate.material.alphaMap){plate.material.alphaMap=softPatch(-.20);plate.material.needsUpdate=true} t=0;up=wake=small=bigOn=leave=0; for(const g of many){g.visible=false;g.fl.on=0} api.line('');api.again(); go('wake') };

  function update(dt,time,{root,cam}){
    t+=dt; since+=dt;
    if(state==='wake'){ wake=clamp(since/1.4); bigOn=ease((since-.5)/1.4); up=ease((since-1.4)/2.6); once('b',.6,()=>api.sound.bell(0,.1)); once('h',3.6,()=>{hint('Touch the flame');go('wait')}); }
    if(state==='wait'){ up=1; once('nudge',9,()=>hint('Touch the big flame to light the small lamp')); once('auto',18,()=>tap()); }
    if(state==='pass'){ const k=ease(since/1.5); parts.big.localToWorld(from.copy(fl.big.position).add(v.set(0,.05,0))); parts.small.localToWorld(to.copy(fl.small.position)); o.worldToLocal(from);o.worldToLocal(to);
      spark.position.lerpVectors(from,to,k); spark.position.y+=Math.sin(k*Math.PI)*.10; spark.position.z+=Math.sin(k*Math.PI)*.10; spark.on=clamp(since*5)*clamp((1.6-since)*8); small=ease((since-1.35)/1.1);
      once('b',1.4,()=>api.sound.bell(4,.14)); once('n',2.7,()=>{spark.on=0;go('spread')}); }
    if(state==='spread'){ small=1; once('door',.9,()=>{ parts.small.localToWorld(v.copy(fl.small.position)).project(cam); api.transport([clamp(v.x*.5+.5),clamp(.5-v.y*.5)]) });
      if(api.world&&since>.9)return; once('l1',2.6,()=>api.line('It gave its light to all, and lost nothing.')); once('l2',10.5,()=>api.line('You are already whole.')); once('home',19,()=>go('home')); }
    if(state==='home'){ leave=ease(since/3.5); up=1-ease((since-1.5)/3); once('end',5,()=>{go('rest');api.again('Light it again',()=>start())}); once('q',4,()=>api.line('')); }
    if(state==='rest'){ up=0; }
    plate.material.opacity=ease(wake);
    for(const n in parts){ const c=parts[n], b=lift[n]*up, i=names.indexOf(n); c.material.opacity=ease(wake*1.6); c.position.set(c.home.x+Math.sin(time*.5+i)*.006*up,c.home.y+b*.16+Math.sin(time*.9+i*1.3)*.007*up,b); c.rotation.z=Math.sin(time*.6+i*2)*(n[0]==='j'?.12:.012)*up;
      const s=sh[n].material.uniforms; s.o.value=ease(wake)*(1-.55*up)*(n[0]==='j'?.7:1); s.s.value=up; }
    TT.value=time;for(const n in solid){const s=solid[n],q=ease((up-.02)/.30),c=parts[n];s.g.visible=q>0;s.g.position.copy(c.position);s.g.position.z+=.02;c.material.opacity*=1-ease((q-.55)/.45);s.m.u.alpha.value=ease(q/.6);
      s.h.rotation.x=.41-.10*up+.03*Math.sin(time*.7)*up;s.m.rotation.y=s.yaw+(n==='big'?.38:-.42)*Math.sin(time*.55)*up;s.h.scale.setScalar((n==='big'?197:140)/PX*(1+.10*up));s.m.u.lit.value=n==='big'?bigOn:small;s.m.u.tint.value.copy(plate.material.color).convertLinearToSRGB();
      o.updateWorldMatrix(true,false);s.g.updateMatrixWorld(true);v.copy(TIP).applyMatrix4(s.m.matrixWorld);c.updateWorldMatrix(true,false);c.worldToLocal(v);const w=n==='big'?WICK.big:WICK.small;fl[n].position.set(ux(w[0])-c.home.x,uy(w[1])-c.home.y,.002).lerp(v,ease(q))}
    fl.big.on=bigOn; fl.small.on=small;
    cam.getWorldQuaternion(cq); root.getWorldQuaternion(inv).invert(); cq.premultiply(inv);
    parts.small.getWorldPosition(from); o.worldToLocal(from);
    const live=state==='spread'||state==='home', T=state==='spread'?since:state==='home'?19+since:0;
    many.forEach((g,i)=>{ const age=T-.35-i*.3; g.visible=live&&age>0&&leave<1; if(!g.visible)return;
      if(!g.rang||g.rang>T){} if(state==='spread'&&!flags['r'+i]){flags['r'+i]=1; if(i<18)api.sound.bell(i%8,.05+.02*(i%3))}
      const k=ease(age/4.2), a=g.a+time*g.sp; to.set(Math.cos(a)*g.r,g.y0+Math.sin(time*.6+g.bob)*.03,.35+Math.sin(a)*g.r*.55);
      g.position.lerpVectors(from,to,k); g.position.y+=Math.sin(k*Math.PI)*.16+leave*.5; g.quaternion.copy(cq);
      const s=g.size*(.25+.75*ease(age/2)); g.scale.set(s*g.mirror,s,s); g.lamp.material.opacity=ease(age/1.2)*(1-leave); g.fl.on=ease((age-.3)/1)*(1-leave); });
  }
  const tap=()=>{ if(state==='wait'){hint('');go('pass')} };
  const tint=c=>{ plate.material.color.copy(c); for(const n in parts)parts[n].material.color.copy(c); for(const g of many)g.lamp.material.color.copy(c).lerp(WHITE,.35) };
  return {object:o,plate,tint,start,update,tap,centre:-.36,centreX:-.05,get focus(){return state==='rest'?0:state==='spread'?.35:1},anchored:()=>state!=='rest'};
}
experience({title:'You are already whole',intro:'Stand in front of the painting and hold the whole poster in view. Then turn your sound on, and step inside.',poster:'lamps/poster.jpg',target:'lamps/target.mind',build,world:lampWorld});
