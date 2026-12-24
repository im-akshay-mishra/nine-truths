// See yourself in everyone: many colours, one light passing from heart to heart.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,lights,pic,story,dirOf,rng,quad,BOARD,EYE} from '../world.js';
async function gathering(api){
  const [env,map]=await Promise.all([skyAndWater('world/everyone_a.jpg','world/everyone_b.jpg',{shade:[[.86,.90,.96],[.96,.94,.93]],deep:[[.46,.52,.72],[.84,.76,.78]],glint:[[.08,.08,.10],[.10,.08,.05]]}),pic('figure.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t},R=rng(17),N=132,L=[];
  const rings=[[7,3.0,1.55],[11,4.6,1.75],[17,6.8,1.95],[24,9.6,2.2],[32,13.2,2.5],[41,18,2.9]];rings.forEach(([n,r,h],k)=>{for(let i=0;i<n;i++){const a=(i+(k%2)*.5)/n*6.283+(R()-.5)*.10;const rr=r*(1+(R()-.5)*.10);L.push({a,x:Math.sin(a)*rr,z:-Math.cos(a)*rr,r:rr,h:h*(.86+R()*.26)})}});
  // children sit among the grown-ups
  L.forEach((l,i)=>{if(i%6===3)l.h*=.62});L.sort((a,b)=>b.r-a.r);
  const pos=new Float32Array(N*4),inf=new Float32Array(N*4),lit=new Float32Array(N),hp=new Float32Array(N*4);L.forEach((l,i)=>{pos.set([l.x,-EYE,l.z,l.h],i*4);inf.set([R()*40,R(),.0,Math.floor(R()*6)],i*4);hp.set([l.x,-EYE+l.h*.60,l.z,l.h*.95],i*4);l.v=new THREE.Vector3(l.x,-EYE+l.h*.6,l.z);l.near=L.map((q,j)=>[Math.hypot(q.x-l.x,q.z-l.z),j]).sort((a,b)=>a[0]-b[0]).slice(1,4).map(q=>q[1])});
  const U={...T,map:{value:map},one:{value:0},show:{value:0}};
  const V=refl=>`attribute vec4 pos,inf;attribute float lit;uniform float t,one;varying vec2 v;varying float L,D;varying vec4 I;${BOARD}void main(){v=uv;L=lit;I=inf;D=smoothstep(3.,19.,length(pos.xz));float br=1.+.012*sin(t*.9+inf.x);vec2 q=vec2(position.x,(position.y+.5-.03)*br)*pos.w;${refl?'q.y=-q.y*.96;':''}gl_Position=projectionMatrix*modelViewMatrix*vec4(stand(pos.xyz,q,0.),1.);}`;
  const F=refl=>`varying vec2 v;varying float L,D;varying vec4 I;uniform sampler2D map;uniform float t,one,show;void main(){vec2 u=v;${refl?'u.x+=.010*sin(v.y*34.+t*1.8+I.x);':''}float a=texture2D(map,u).a;int c=int(I.w+.5);
    vec3 p=c==0?vec3(.42,.62,.86):c==1?vec3(.93,.58,.60):c==2?vec3(.96,.74,.42):c==3?vec3(.50,.74,.60):c==4?vec3(.68,.58,.86):vec3(.95,.66,.48);vec3 dim=mix(p,vec3(.70,.76,.90),.45);vec3 k=mix(dim,p*.97,L);k=mix(k,mix(vec3(1.,.76,.46),vec3(1.,.93,.72),smoothstep(.25,.85,v.y)),one*.72);
    float heart=exp(-dot((v-vec2(.5,.60))*vec2(1.,1.),(v-vec2(.5,.60)))*(26.-14.*one));k=mix(k,vec3(1.,.97,.86),heart*L*.85);
    gl_FragColor=vec4(mix(k,mix(vec3(.72,.78,.92),vec3(1.,.93,.80),one),D*.45),a*show*mix(.60,.86,L)*mix(1.,.80,D)*${refl?'.30*(1.25-v.y)':'1.'});}`;
  const at={pos:[pos,4],inf:[inf,4],lit:[lit,1]},body=[crowd({count:N,geometry:quad,order:2,uniforms:U,attributes:at,vertex:V(true),fragment:F(true)}),crowd({count:N,geometry:quad,order:4,uniforms:U,attributes:at,vertex:V(false),fragment:F(false)})];
  const hearts=lights({count:N,pos:hp,info:inf.map((x,i)=>i%4===2?0:i%4===3?.4:x),lit,uniforms:T,order:5,size:.23,standing:true});o.add(...body,hearts);
  const M=150,sp=new Float32Array(M*4),sq=new Float32Array(M*4);for(let i=0;i<M;i++){const a=R()*6.283,r=1.5+R()*10;sp.set([Math.sin(a)*r,R(),-Math.cos(a)*r,.10+R()*.2],i*4);sq.set([R()*40,.04+R()*.05,0,1],i*4)}const upU={...T,rise:{value:0}};const motes=lights({count:M,pos:sp,info:sq,uniforms:upU,order:6,vertexBody:'float k=fract(pos.y+t*inf.y);b.y=-1.4+k*6.;s*=rise*smoothstep(0.,.1,k)*smoothstep(1.,.7,k);'});motes.material.vertexShader='uniform float rise;'+motes.material.vertexShader;o.add(motes);
  const s=story();let aim=null,done=0,lastBell=0,step=0,cam0=new THREE.Quaternion(),v=new THREE.Vector3();
  const wake=(l,cam,quiet)=>{if(l.want)return;l.want=1;l.t=0;done++;const n=performance.now();if(quiet||n-lastBell<110)return;lastBell=n;v.copy(l.v).applyQuaternion(cam0.copy(cam.quaternion).invert());api.sound.bell([0,4,7,9,5,2,8][step++%7],.09,0,clamp(v.x/l.r,-1,1)*.85)};
  return{object:o,get aim(){return aim},get debug(){return s.state+done},
    start(){done=0;lit.fill(0);L.forEach(l=>{l.want=0;l.on=0;l.look=0;l.t=0});U.one.value=0;U.show.value=0;env.u.k.value=0;upU.rise.value=0;aim=dirOf(0,-.05);api.sound.bed('wind',.05);[...body,hearts].forEach(m=>m.geometry.attributes.lit.needsUpdate=true);s.go('in')},
    update(dt,t,{dir,cam,look}){s.st+=dt;T.t.value=t;U.show.value=Math.min(1,U.show.value+dt*.5);
      if(s.is('in')){s.once('a',3.4,()=>api.line('Each one looks different.'));s.once('b',8,()=>{api.line('');api.hint('Look at someone, and their heart lights up');aim=null;s.go('look')})}
      if(s.is('look')){const hx=Math.hypot(dir.x,dir.z)||1;L.forEach((l,i)=>{if(l.want){l.t+=dt;if(!l.passed&&l.t>2.2&&s.st>7){l.passed=1;if((i*7)%3!==0)wake(L[l.near[i%3]],cam)}return}const c=(l.x*dir.x+l.z*dir.z)/(l.r*hx),near=c>.965?1:c>.90?.25:0;l.look=near?l.look+dt*near:Math.max(0,l.look-dt);if(l.look>.5+l.r*.05)wake(l,cam)});
        s.once('h',7,()=>api.hint(''));s.once('l',10,()=>api.line('The light in each one is the same.'));s.once('l0',16,()=>api.line(''));s.once('b',18,()=>{if(look.turned<2.6)api.hint('There are more behind you')});s.once('b2',24,()=>api.hint(''));if(s.st>30){const l=L.find(l=>!l.want);if(l&&Math.random()<dt*12)wake(l,cam)}
        if(done>=N*.95)s.go('one')}
      if(s.is('one')){L.forEach(l=>{if(!l.want&&Math.random()<dt*2)wake(l,cam,true)});U.one.value=ease((s.st-1)/7);upU.rise.value=ease((s.st-3)/5);s.once('s',.5,()=>{api.hint('');api.sound.sing('u',7,.10);[0,4,7,9,12].forEach((n,i)=>api.sound.bell(n,.11,i*.25))});
        s.once('l1',2,()=>api.line('One Self shines in every being.'));s.once('l2',9.5,()=>api.line('When we see that, no one is a stranger.'));s.once('l3',17,()=>api.line('See yourself in everyone.'));s.once('y',24,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}
      let ch=0;L.forEach((l,i)=>{if(s.is('in'))l.passed=0;if(l.on<l.want){l.on=Math.min(1,l.on+dt*.8);lit[i]=ease(l.on);ch=1}});if(ch)[...body,hearts].forEach(m=>m.geometry.attributes.lit.needsUpdate=true);
      const k=s.is('one')?1:done/N*.35;env.u.k.value+=(k-env.u.k.value)*dt*.5;}};
}
door({name:'everyone',title:'See yourself in everyone',hot:[832,2250],hint:'Touch the light',colour:'#F6D79A',world:gathering,marks:[[.02,.40],[.38,.62]]});
