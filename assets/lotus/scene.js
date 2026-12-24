// Stay steady: rain on one side, sun on the other. Hold still, and the lotuses open.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,cut,mirror,lights,pic,story,dirOf,toward,rng,quad,BOARD,EYE} from '../world.js';
import {lotuses,pads} from '../solid.js';
async function pond(api){
  const [env,lotus,leaf]=await Promise.all([skyAndWater('world/lotus_a.jpg','world/lotus_b.jpg',{shade:[[.80,.86,.90],[.92,.95,.95]],deep:[[.34,.46,.52],[.62,.76,.80]],glint:[[.10,.10,.08],[.12,.10,.07]]}),pic('lotus.webp'),pic('leaf.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t},R=rng(12);
  // rain falls only on the left half of the world
  const N=620,p=new Float32Array(N*4),q=new Float32Array(N*4);for(let i=0;i<N;i++){const a=-(.16+R()*2.75),r=1.6+Math.pow(R(),1.4)*13;p.set([Math.sin(a)*r,R(),-Math.cos(a)*r,.6+R()*.8],i*4);q.set([R()*40,.75+R()*.5,R(),Math.min(1,Math.min(-a-.1,3.0+a)*2.2)],i*4)}const rainU={...T,show:{value:0}};
  o.add(crowd({count:N,geometry:quad,order:6,uniforms:rainU,attributes:{pos:[p,4],inf:[q,4]},vertex:`attribute vec4 pos,inf;uniform float t;varying vec2 v;varying float A;${BOARD}void main(){v=uv;float k=fract(pos.y+t*inf.y*.62);vec3 b=vec3(pos.x,-${EYE}+(1.-k)*7.,pos.z);b.x+=(1.-k)*.7;A=inf.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(stand(b,(position.xy+vec2(0.,.5))*vec2(.022,.62)*pos.w,-.10),1.);}`,
    fragment:'varying vec2 v;varying float A;uniform float show;void main(){float x=abs(v.x-.5)*2.,a=smoothstep(1.,.2,x)*smoothstep(0.,.12,v.y)*pow(1.-v.y,.7);gl_FragColor=vec4(.93,.96,1.,a*.50*A*show);}'}));
  const M=130,rp=new Float32Array(M*4),rq=new Float32Array(M*4);for(let i=0;i<M;i++){const a=-(.16+R()*2.75),r=1.7+Math.pow(R(),1.3)*11;rp.set([Math.sin(a)*r,0,-Math.cos(a)*r,.35+R()*.5],i*4);rq.set([R(),.5+R()*.5,0,0],i*4)}
  o.add(crowd({count:M,geometry:quad,order:1,uniforms:rainU,attributes:{pos:[rp,4],inf:[rq,4]},vertex:`attribute vec4 pos,inf;uniform float t;varying vec2 v;varying float K;void main(){v=uv*2.-1.;K=fract(t*inf.y+inf.x);vec3 b=vec3(pos.x+position.x*pos.w*2.*K,-${EYE},pos.z+position.y*pos.w*2.*K);gl_Position=projectionMatrix*modelViewMatrix*vec4(b,1.);}`,
    fragment:'varying vec2 v;varying float K;uniform float show;void main(){float r=length(v);float a=exp(-pow((r-.82)/.07,2.))+.5*exp(-pow((r-.52)/.06,2.));gl_FragColor=vec4(.95,.98,1.,a*(1.-K)*.6*show);}'}));
  // light on the right half: warm motes hanging in the air
  const S=170,sp=new Float32Array(S*4),sq=new Float32Array(S*4);for(let i=0;i<S;i++){const a=.2+R()*2.75,r=1.6+R()*9;sp.set([Math.sin(a)*r,-1.2+R()*4,-Math.cos(a)*r,.10+R()*.22],i*4);sq.set([R()*40,0,0,R()*2],i*4)}o.add(lights({count:S,pos:sp,info:sq,uniforms:T,order:6,vertexBody:'b.y+=.3*sin(t*.3+inf.x);b.x+=.2*sin(t*.21+inf.x*2.);'}));
  // the lotuses waiting under the water. only the flower is used, the stem stays below
  const cutY=.385,F=(1-cutY)*523/421,L=[];for(let i=0;i<64;i++){let a,r,k=0;do{a=R()*6.283;r=2.6+Math.pow(R(),1.2)*13}while(k++<20&&(L.some(l=>Math.hypot(Math.sin(a)*r-l.x,-Math.cos(a)*r-l.z)<1.05)||(r<5.2&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.45)));L.push({x:Math.sin(a)*r,z:-Math.cos(a)*r,r,s:.8+R()*.5})}
  L.sort((a,b)=>b.r-a.r);const lp=new Float32Array(64*4),li=new Float32Array(64*4),lit=new Float32Array(64);L.forEach((l,i)=>{lp.set([l.x,-EYE,l.z,l.s],i*4);li.set([R()*40,R()<.5?-1:1,R(),0],i*4)});const near=L.filter(l=>l.r<8.2),flat=lp.slice();L.forEach((l,i)=>{if(l.r<8.2)flat[i*4+3]=0});const byNear=[...L.keys()].sort((a,b)=>L[a].r-L[b].r);
  const flowerV=refl=>`attribute vec4 pos,inf;attribute float lit;uniform float t;varying vec2 v;varying float L;${BOARD}void main(){L=lit;v=vec2(uv.x,mix(${cutY},1.,uv.y));float g=clamp(lit,0.,1.),w=mix(.28,1.,g)*mix(1.,1.06,sin(t*.8+inf.x)*.5+.5),h=mix(.12,1.,g);vec2 q=vec2(position.x*w*inf.y,(position.y+.5-.06)*h*${F.toFixed(4)})*pos.w;${refl?'q.y=-q.y;':''}gl_Position=projectionMatrix*modelViewMatrix*vec4(stand(pos.xyz,q,.03*sin(t*.6+inf.x)*${refl?-1:1}.),1.);}`;
  const flowers=[crowd({count:64,geometry:quad,order:2,uniforms:{...T,map:{value:lotus}},attributes:{pos:[lp,4],inf:[li,4],lit:[lit,1]},vertex:flowerV(true),fragment:'varying vec2 v;varying float L;uniform sampler2D map;uniform float t;void main(){vec4 c=texture2D(map,v+vec2(.012*sin(v.y*40.+t*2.),0.));gl_FragColor=vec4(c.rgb*vec3(.72,.70,.80),c.a*.30*smoothstep(0.,.3,L)*(1.4-v.y));\n#include <colorspace_fragment>\n}'}),
    crowd({count:64,geometry:quad,order:4,uniforms:{...T,map:{value:lotus}},attributes:{pos:[flat,4],inf:[li,4],lit:[lit,1]},vertex:flowerV(false),fragment:'varying vec2 v;varying float L;uniform sampler2D map;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(mix(c.rgb*.9,c.rgb*1.05,L),c.a*smoothstep(0.,.2,L));\n#include <colorspace_fragment>\n}'})];o.add(...flowers);
  // the first lotus and its leaf, straight ahead, between the two
  const at=new THREE.Vector3(.12,-EYE,-2.75),fw=1.15,g=new THREE.PlaneGeometry(fw,fw*F),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,cutY+uv.getY(i)*(1-cutY));g.translate(0,fw*F*.5-.06,0);
  const main=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:lotus,transparent:true,depthTest:false,depthWrite:false}));main.position.copy(at);main.lookAt(0,at.y,0);main.renderOrder=5;
  // the near lotuses are real flowers whose petals bend open one ring at a time
  const hero={x:at.x,y:-EYE+.13,z:at.z,s:1.12,seed:.3,open:.4},near3=near.map((l,i)=>({x:l.x,y:-EYE+.10*l.s,z:l.z,s:l.s*.92,seed:i*1.7+1,l}));
  const real=await lotuses([hero,...near3],{t:T.t,k:env.u.k,order:4.5,hide:-EYE});real.u.dusk.value.set(.96,.97,1.02);real.u.day.value.set(1.24,1.19,1.14);main.visible=false;
  const lf=await pads([{x:-.62,y:-EYE+.02,z:-2.7,s:1.25,a:.35},{x:.98,y:-EYE+.02,z:-3.35,s:.85,a:2.5},...near.filter((l,i)=>i%2).slice(0,14).map((l,i)=>({x:l.x+.62*Math.cos(i*2.4),y:-EYE+.02,z:l.z+.62*Math.sin(i*2.4),s:.7+.4*((i*.37)%1),a:i*1.9}))],{t:T.t,k:env.u.k,order:3});lf.material.uniforms.dusk.value.set(.92,.95,.98);o.add(real);o.add(mirror(lotus,{w:fw,h:fw*523/421,at:new THREE.Vector3(.12,0,-2.75),t:T.t,top:1-cutY,alpha:.3}),lf,main);
  const s=story(),last=new THREE.Vector3(0,0,-1);let aim=null,still=0,turn=0,open=0,rain=null,want=0;
  return{object:o,get aim(){return aim},get debug(){return s.state+still.toFixed(2)},
    start(){still=open=want=0;lit.fill(0);flowers.forEach(f=>f.geometry.attributes.lit.needsUpdate=true);rainU.show.value=0;env.u.k.value=0;rain=api.sound.bed('rain',.05);aim=dirOf(0,-.25);s.go('in')},
    update(dt,t,{dir}){s.st+=dt;T.t.value=t;const w=last.angleTo(dir)/Math.max(dt,.004);last.copy(dir);turn+=(w-turn)*Math.min(1,dt*4);
      const side=clamp(.5-dir.x*.6);if(rain&&!s.is('open'))rain.set(.02+.09*side,.4);
      if(!s.is('open'))rainU.show.value=Math.min(1,rainU.show.value+dt*.4);
      if(s.is('in')){s.once('a',3.4,()=>api.line('On one side, rain.'));s.once('a2',4.6,()=>aim=dirOf(-1.25,.05));s.once('b',10.5,()=>{api.line('On the other, sun.');aim=dirOf(1.25,.05)});s.once('c',17,()=>{aim=dirOf(0,-.2);api.line('')});s.once('d',20,()=>{api.hint('Now hold your phone still');s.go('still')})}
      if(s.is('still')){if(s.st>3)aim=null;const calm=turn<.30;still=clamp(still+(calm?dt/15:-dt*.02)+(s.st>45?dt*.05:0));if(!calm&&s.st>3)s.once('mv',0,()=>{api.hint('Let the phone rest. Let yourself rest.')});if(calm&&still>.12)s.once('q',0,()=>api.hint(''));
        const n=Math.floor(ease(still)*64);while(want<n){L[byNear[want]].want=1;if(want%3===0)api.sound.bell([0,2,4,5,7,9][(want/3|0)%6],.06+.04*Math.random());want++}
        s.once('l',7,()=>api.line('Success will come, and so will failure.'));s.once('l2',13,()=>api.line(''));if(still>=1)s.go('open')}
      if(s.is('open')){aim=null;rainU.show.value=Math.max(0,rainU.show.value-dt*.16);rain&&s.once('r',0,()=>rain.set(0,3));s.once('b',.3,()=>{api.hint('');[0,4,7,9].forEach((n,i)=>api.sound.bell(n,.13,i*.25))});env.u.k.value=ease((s.st-1)/9);
        s.once('l1',2,()=>api.line('Something in us stays whole, whatever the day brings.'));s.once('l2',11,()=>api.line('This evenness is yoga.'));s.once('y',19,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}
      let ch=0;L.forEach((l,i)=>{const g=l.want&&!s.is('in')?1:0;if(s.is('in'))l.want=0;if(lit[i]<g){lit[i]=Math.min(1,lit[i]+dt*.38);ch=1}});if(ch)flowers.forEach(f=>f.geometry.attributes.lit.needsUpdate=true);
      open+=((s.is('in')?0:still)-open)*dt*2;hero.open=.40+.60*open;hero.glow=.5*open;near3.forEach(n=>n.open=lit[L.indexOf(n.l)]);real.sync();const b=.86+.24*open+.012*Math.sin(t*1.1);main.scale.set(b,b,b);main.material.color.setScalar(.95+.12*open);}};
}
door({name:'lotus',title:'Stay steady',hot:[921,1910],hint:'Touch the lotus',colour:'#EE9DB0',emblem:async c=>{const l=[{x:0,y:-.32,z:0,s:1.45,seed:.3,open:.45}],f=await lotuses(l,c);return{object:f,size:.20,pose:(o,t,up)=>{l[0].open=.42+.5*up+.04*Math.sin(t);f.sync();o.rotation.set(.32,.4*Math.sin(t*.5),0)}}},world:pond});
