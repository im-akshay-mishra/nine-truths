// May all be happy: a small circle of petals that grows with you until it leaves no one out.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,lights,pic,story,dirOf,rng,quad,CURL,petalGeo} from '../world.js';
import {flower} from '../solid.js';
async function circle(api){
  const [env,map]=await Promise.all([skyAndWater('world/petals_a.jpg','world/petals_b.jpg',{full:true}),pic('petals.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t},R=rng(41),N=1150;
  // every petal belongs to a ring. inner rings are deep and close, outer rings are wide and pale
  const P=[];for(let i=0;i<N;i++){const k=Math.pow((i+.5)/N,.62);P.push({k,a:R()*6.283,y:(R()+R()+R()-1.5)/1.5,s:.10+R()*.11,c:k<.22?[0,0,1,6][R()*4|0]:k<.55?[1,2,2,3,5][R()*5|0]:[3,4,3,5,1][R()*5|0]})}P.sort((a,b)=>b.k-a.k);
  const p=new Float32Array(N*4),q=new Float32Array(N*4);P.forEach((e,i)=>{p.set([e.a,e.k,e.y,e.s],i*4);q.set([R()*40,R()<.5?-1:1,R(),e.c],i*4)});
  const U={...T,map:{value:map},grow:{value:0},spin:{value:0},free:{value:0}};
  const swirl=crowd({count:N,geometry:petalGeo,order:3,uniforms:U,attributes:{pos:[p,4],inf:[q,4]},vertex:`attribute vec4 pos,inf;uniform float t,grow,spin,free;varying vec2 v;varying float A,D;${CURL}void main(){v=(uv+vec2(mod(inf.w,4.),1.-floor(inf.w/4.)))*vec2(.25,.5);float k=pos.y;float born=smoothstep(k-.10,k+.03,grow*1.12+.02);
      float rr=mix(.9,1.55+k*k*9.5+k*2.0,smoothstep(0.,1.,grow*1.3-k*.35));float a=pos.x+spin*(1.25-.85*k)+t*.10*(1.2-k);float tilt=.42*sin(a*1.+1.3)*(1.-k*.5);float y=pos.z*(.34+k*7.4*smoothstep(.1,1.,grow))+rr*.16*tilt+.12*sin(t*.7+inf.x);y+=free*(1.5+4.*inf.z)*k*sin(t*.2+inf.x*3.)*.5;
      vec3 b=vec3(sin(a)*rr,y-.18*(1.-grow),-cos(a)*rr);A=born;D=clamp((rr-2.)/14.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(curl(b,position.xy,pos.w*(1.5+k*4.2)*(.5+.5*born),inf.x,t,inf.w>4.5?.35:1.),1.);}`,
    fragment:'varying vec2 v;varying float A,D,SH;uniform sampler2D map;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(mix(c.rgb*SH*SH,vec3(1.,.90,.80),D*.30),c.a*A*mix(1.,.80,D));\n#include <colorspace_fragment>\n}'});o.add(swirl);
  const M=140,sp=new Float32Array(M*4),sq=new Float32Array(M*4);for(let i=0;i<M;i++){const d=dirOf(R()*6.283,(R()-.5)*2.2).multiplyScalar(2+R()*9);sp.set([d.x,d.y,d.z,.12+R()*.25],i*4);sq.set([R()*40,0,0,R()*2],i*4)}const gU={...T,rise:{value:0}},gl=lights({count:M,pos:sp,info:sq,uniforms:gU,order:4,vertexBody:'s*=rise;b.y+=.3*sin(t*.3+inf.x);'});gl.material.vertexShader='uniform float rise;'+gl.material.vertexShader;o.add(gl);
  // whole flowers travelling with the petals
  const W=[];await Promise.all([['rose',.0,1.75,.05,.17],['marigold',2.2,1.95,-.35,.16],['jasmine',4.1,1.8,.32,.12],['marigold',1.2,3.0,.9,.21],['rose',3.4,3.2,-.55,.24],['frangipani',5.3,2.9,.55,.20],['rose',.6,4.4,-1.0,.27],['jasmine',2.7,4.2,1.5,.20],['marigold',4.7,4.6,-.2,.28]].map(async([n,a,r,y,z],i)=>{try{const f=await flower(n,{t:T.t,k:{value:1},order:i<3?3.6-i*.05:2.9-i*.02});f.info={a,r,y,z,i};o.add(f);W.push(f)}catch(e){}}));
  const drive=t=>W.forEach(f=>{const {a,r,y,z,i}=f.info,b=ease(clamp((g-(r-1.7)*.16)*5)),A=a+spin*(1.2-r*.12)+t*.07;f.visible=b>0;f.scale.setScalar(z*b);f.position.set(Math.sin(A)*r,y+.10*Math.sin(t*.7+i),-Math.cos(A)*r);f.u.sun.value.set(-f.position.x-.6,-f.position.y+1.8,-f.position.z);f.u.lift.value=.08;f.rotation.set(.9+.5*Math.sin(t*.4+i),A*-1+.6*Math.sin(t*.3+i*2),.4*Math.sin(t*.35+i))});
  const s=story();let aim=null,g=0,spin=0,lastA=null,vel=.25,step=0,wind=null;
  return{object:o,get aim(){return aim},get debug(){return s.state+g.toFixed(2)},
    start(){g=.10;spin=0;vel=.25;U.free.value=0;gU.rise.value=0;env.u.k.value=0;aim=null;lastA=null;wind=api.sound.bed('wind',.06);s.go('in')},
    update(dt,t,{dir,look}){s.st+=dt;T.t.value=t;const a=Math.atan2(dir.x,-dir.z);let d=0;if(lastA!==null){d=a-lastA;d=Math.atan2(Math.sin(d),Math.cos(d))}lastA=a;const rate=Math.min(2.5,Math.abs(d)/Math.max(dt,.004));
      vel+=((.22+rate*.55)*(s.is('all')?.7:1)-vel)*dt*1.4;spin+=vel*dt*(1.-.2*g);const g0=g;
      if(s.is('in')){g=Math.min(.24,g+dt*.02);s.once('a',3.4,()=>api.line('It begins with a small circle.'));s.once('b',8,()=>{api.line('');api.hint('Turn around slowly. The circle grows with you.');s.go('grow')})}
      if(s.is('grow')){g=Math.min(1,g+Math.abs(d)*.085+dt*.0075);if(g>.34)s.once('h',0,()=>api.hint(''));if(g>.44)s.once('l1',0,()=>api.line('When our circle of care keeps growing,'));if(g>.66)s.once('l2',0,()=>api.line('the heart grows with it.'));if(g>.86)s.once('l3',0,()=>api.line(''));if(s.st>14&&g<.42)s.once('n',0,()=>api.hint('Keep turning, all the way around'));if(g>=1)s.go('all')}
      if(Math.floor(g*26)>Math.floor(g0*26)){api.sound.bell([0,2,4,7,9,7,4,2,5][step++%9]+(step>14?5:0),.10);wind&&wind.set(.06+.10*g)}
      if(s.is('all')){g=1;U.free.value=ease((s.st-2)/8);gU.rise.value=ease((s.st-1)/5);s.once('c',.4,()=>[0,4,7,9,12].forEach((n,i)=>api.sound.bell(n,.12,i*.18)));s.once('a',1.5,()=>api.line('This prayer leaves no one out.'));s.once('b',9,()=>{api.line('May all beings everywhere be happy.');api.sound.sing('u',6,.09)});s.once('c2',17,()=>{api.line('')});s.once('y',18.5,()=>api.again('Return to the painting',()=>api.leave()))}
      drive(t);U.grow.value+=(g-U.grow.value)*Math.min(1,dt*1.6);U.spin.value=spin;env.u.k.value+=((s.is('all')?1:g*.75)-env.u.k.value)*dt*.8;}};
}
door({name:'petals',title:'May all be happy',hot:[579,1940],hint:'Touch the rose',colour:'#F08FA2',emblem:async c=>{const f=await flower('rose',c);return{object:f,size:.125,pose:(o,t)=>o.rotation.set(1.0+.12*Math.sin(t*.8),.45*Math.sin(t*.5),.1*Math.sin(t*.6))}},world:circle});
