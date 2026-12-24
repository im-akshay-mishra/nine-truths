// From darkness to light: you sit in the boat. Turn, find the light, and it carries you home.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,pic,story,dirOf,toward,rng,quad,NOISE,EYE} from '../world.js';
import {boat,flower} from '../solid.js';
async function river(api){
  const [env,petals]=await Promise.all([skyAndWater('world/boat_a.jpg','world/boat_b.jpg',{shade:[[.60,.64,.82],[.92,.92,.96]],deep:[[.07,.08,.22],[.48,.52,.74]],glint:[[.08,.08,.13],[.16,.11,.07]]}),pic('petals.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t,k:env.u.k},R=rng(21);
  // the boat around you, built plank by plank in Blender, with your flowers on the seat
  const hull=new THREE.Group(),wood=await boat({t:T.t,k:T.k,order:3});wood.u.dusk.value.set(.44,.46,.74);wood.u.day.value.set(1.08,1.0,.94);wood.u.gdir.value.set(0,.12,1);hull.add(wood);o.add(hull);
  await Promise.all([['marigold',-.13,-1.08,.105,.3],['marigold',.10,-1.00,.10,1.9],['marigold',.02,-1.17,.095,4],['jasmine',.29,-1.02,.075,.6],['jasmine',-.33,-1.02,.07,2.2],['rose',.24,-1.15,.075,5]].map(async([n,x,z,r,a],i)=>{const f=await flower(n,{t:T.t,k:T.k,order:3.2,clear:false});f.scale.setScalar(r);f.position.set(x,-.80+r*(n==='marigold'?.52:.36),z);f.rotation.set(.45*Math.cos(a),a,.35*Math.sin(a));f.u.dusk.value.set(.50,.48,.74);hull.add(f)}));
  // petals and glints on the river, passing as you move
  const N=150,p=new Float32Array(N*4),q=new Float32Array(N*4);for(let i=0;i<N;i++){let x=(R()*2-1);x=Math.sign(x)*(1.0+Math.pow(Math.abs(x),1.4)*13);p.set([x,R()*36,0,.10+R()*.14],i*4);q.set([R()*40,R()<.5?-1:1,R(),[0,1,2,3,5,4][Math.floor(R()*6)]],i*4)}const flow={value:0};
  o.add(crowd({count:N,geometry:quad,order:1,uniforms:{...T,flow,map:{value:petals}},attributes:{pos:[p,4],inf:[q,4]},vertex:`attribute vec4 pos,inf;uniform float t,flow;varying vec2 v;varying float A;void main(){v=(uv+vec2(mod(inf.w,4.),1.-floor(inf.w/4.)))*vec2(.25,.5);float z=mod(pos.y-flow,36.)-18.;A=smoothstep(18.,13.,abs(z));float a=inf.x+t*.12*inf.y,c=cos(a),s=sin(a);vec2 q=mat2(c,s,-s,c)*position.xy*pos.w*1.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos.x+q.x+.1*sin(t*.4+inf.x),-${EYE}+.03,z+q.y,1.);}`,
    fragment:'varying vec2 v;varying float A;uniform sampler2D map;uniform float k;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*mix(vec3(.42,.42,.70),vec3(1.05,1.,.96),k),c.a*A*.95);\n#include <colorspace_fragment>\n}'}));
  const s=story(),light=dirOf(Math.PI,.05);env.u.sdir.value.set(0,.075,1).normalize();let aim=null,speed=0,way=0,seen=0,yaw=0,sea=null;
  return{object:o,get aim(){return aim},get debug(){return s.state+way.toFixed(2)},
    start(){speed=way=seen=yaw=0;hull.rotation.set(0,0,0);env.u.k.value=0;env.u.sun.value=.10;env.u.move.value.set(0,0);sea=api.sound.bed('sea',.16);aim=dirOf(0,-.45);s.go('dark')},
    update(dt,t,{dir}){s.st+=dt;T.t.value=t;const facing=toward(dir,light);
      if(s.is('dark')){env.u.sun.value=.10+.08*Math.sin(t*.8)*.5+.25*clamp((s.st-4)/8);yaw=.05*Math.sin(t*.25);s.once('a',3.4,()=>api.line('You are drifting.'));s.once('b',8,()=>{api.line('');api.hint('Turn around. Find the light.');aim=light});if(s.st>8){seen=facing>.86?seen+dt:Math.max(0,seen-dt);if(seen>1.1){aim=null;s.go('turn')}}}
      if(s.is('turn')){const e=ease(s.st/6.5);yaw=Math.PI*e;env.u.sun.value+=(.55-env.u.sun.value)*dt*.6;s.once('h',.3,()=>{api.hint('');api.sound.bell(4,.13);api.line('Lead me back.')});speed=.5*e;if(e>=1)s.go('home')}
      if(s.is('home')){yaw=Math.PI+.02*Math.sin(t*.3);const look=clamp((facing-.2)/.6);speed+=((.55+1.1*look)-speed)*dt*.7;way=clamp(way+dt*(.35+.65*look)/32);env.u.sun.value=.55+.45*ease(way*1.3);env.u.k.value=ease(way*1.08);sea&&s.once('sea',2,()=>sea.set(.22));aim=way<.9?light:null;
        s.once('h',1.5,()=>{api.line('');api.hint('Look at the light, and it draws you closer')});s.once('h2',8,()=>api.hint(''));
        [[.22,'From illusion to truth.'],[.45,'From confusion to clarity.'],[.68,'From what passes away to what never dies.'],[.94,'From darkness to light.']].forEach(([w,x],i)=>{if(way>w)s.once('l'+i,0,()=>{api.line(x);[0,4,7].forEach((n,j)=>api.sound.bell(n+i,.10,j*.2))})});if(way>=1){s.once('y0',0,()=>{s.f.at=s.st});if(s.st-s.f.at>7)s.once('y',0,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}}
      wood.u.glow.value=env.u.sun.value*.85;flow.value+=dt*speed;env.u.move.value.y+=dt*speed;hull.rotation.y=yaw;hull.position.y=.012*Math.sin(t*.9);hull.rotation.z=.012*Math.sin(t*.7);hull.rotation.x=.008*Math.sin(t*.53);}};
}
door({name:'boat',title:'From darkness to light',hot:[578,2064],hint:'Touch the boat',colour:'#F4C47A',emblem:async c=>{const f=await boat(c);f.children.forEach(m=>m.position.set(0,.75,.62));return{object:f,size:.105,pose:(o,t)=>o.rotation.set(.42+.04*Math.sin(t*.9),-.95+.30*Math.sin(t*.4),.05*Math.sin(t*.7))}},world:river});
