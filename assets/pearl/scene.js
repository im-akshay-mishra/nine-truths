// Rare gift: of all the stars, one falls into your shell and becomes a pearl.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,cut,mirror,lights,pic,story,dirOf,toward,rng,quad,BOARD,EYE} from '../world.js';
import {shell as shell3,pearl as pearl3} from '../solid.js';
async function night(api){
  const [env,shell,pearl]=await Promise.all([skyAndWater('world/pearl_a.jpg','world/pearl_b.jpg',{shade:[[.66,.70,.88],[.84,.84,.95]],deep:[[.10,.12,.30],[.34,.36,.62]]}),pic('shell.webp'),pic('pearl.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t},R=rng(9);
  const N=520,p=new Float32Array(N*4),q=new Float32Array(N*4);for(let i=0;i<N;i++){const d=dirOf(R()*6.283,Math.asin(.05+.93*R())).multiplyScalar(26);p.set([d.x,d.y,d.z,.5+Math.pow(R(),5)*2.4],i*4);q.set([R()*40,0,R(),R()*2],i*4)}
  o.add(lights({count:N,pos:p,info:q,uniforms:T,order:-5,size:.62,cross:true}));
  const at=new THREE.Vector3(0,-EYE-.06,-3),W=2.15,H=W*596/756,P=new THREE.Vector3(.0,-EYE+.42-.20,-2.98);
  const SK={value:0},sh=await shell3({t:T.t,k:SK,order:3});sh.position.set(0,-EYE+.42,-3.02);sh.u.pearl.value.copy(P);sh.u.dusk.value.set(.62,.60,.86);let gape=.1;const mir=mirror(shell,{w:W,h:H,at,t:T.t,alpha:.26});
  const pr=pearl3({t:T.t,k:SK,order:5}),glowU={t:T.t,o:{value:0},s:{value:1}};
  const glow=new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:glowU,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float t,o;void main(){float r=length(v),a=exp(-r*r*5.)*.7+exp(-r*r*40.)*.8;float an=atan(v.y,v.x);a+=pow(.5+.5*sin(an*7.+t*.4),6.)*exp(-r*3.2)*.5;gl_FragColor=vec4(vec3(1.,.93,.82)*a*o*smoothstep(1.,.6,r),1.);}'}));glow.position.copy(P);glow.scale.setScalar(3.4);glow.renderOrder=4;pr.position.copy(P);o.add(mir,sh,glow,pr);
  // the falling star and its tail
  const K=70,tp=new Float32Array(K*4),ti=new Float32Array(K*4),tl=new Float32Array(K);for(let i=0;i<K;i++)ti.set([i,0,.25,1],i*4);const tail=lights({count:K,pos:tp,info:ti,lit:tl,uniforms:T,order:6,size:1,cross:false});tail.geometry.attributes.pos.setUsage(THREE.DynamicDrawUsage);o.add(tail);
  const sp=new Float32Array(4),si=new Float32Array([0,0,.1,.4]),star=lights({count:1,pos:sp,info:si,uniforms:T,order:7,size:1,cross:true});star.geometry.attributes.pos.setUsage(THREE.DynamicDrawUsage);o.add(star);
  // a gentle rain of stars afterwards
  const M=60,mp=new Float32Array(M*4),mi=new Float32Array(M*4);for(let i=0;i<M;i++){mp.set([R()*6.283,5+R()*14,R(),.7+R()*.8],i*4);mi.set([R()*40,.05+R()*.05,R(),0],i*4)}const rainU={...T,show:{value:0}};
  o.add(crowd({count:M,geometry:quad,order:1,additive:true,uniforms:rainU,attributes:{pos:[mp,4],inf:[mi,4]},vertex:`attribute vec4 pos,inf;uniform float t;varying vec2 v;varying float A;${BOARD}void main(){v=uv;float k=fract(t*inf.y+pos.z);vec3 b=vec3(sin(pos.x)*pos.y,-${EYE}+(1.-k)*(6.+pos.y*.4),-cos(pos.x)*pos.y);A=smoothstep(0.,.08,k)*smoothstep(1.,.93,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(stand(b,(position.xy+vec2(0.,.5))*vec2(.10,1.5)*pos.w,.22),1.);}`,
    fragment:'varying vec2 v;varying float A;uniform float show;void main(){float x=abs(v.x-.5)*2.,a=exp(-x*x*9.)*pow(1.-v.y,2.2)+exp(-dot((v-vec2(.5,.05))*vec2(2.,16.),(v-vec2(.5,.05))*vec2(2.,16.))*3.);gl_FragColor=vec4(vec3(.98,.92,.86)*a*A*show*.9,1.);}'}));
  const A0=2.35,E0=.66,s=story(),pos=new THREE.Vector3();let aim=null,look=0,kk=0;
  const path=(k,out)=>{const e=k*k*(3-2*k),az=A0*(1-e),el=E0*(1-e)+Math.sin(e*Math.PI)*.32,d=26*Math.pow(1-e,1.35)+3*(1-Math.pow(1-e,1.35));if(k>=1)return out.copy(P);dirOf(az,el,out);out.copy(dirOf(az,el)).multiplyScalar(d);return out.lerp(P,ease((k-.82)/.18))};
  const line=[['Three things are rare, and given only by divine grace.',2.5],['To be born human.',9],['To yearn for higher truth.',14],['To find the guidance of wise, noble souls.',19]];
  return{object:o,get aim(){return aim},get debug(){return s.state},
    start(){look=0;kk=0;tl.fill(0);pr.visible=false;glowU.o.value=0;rainU.show.value=0;env.u.k.value=0;SK.value=0;gape=.10;sh.u.glow.value=0;aim=dirOf(0,-.2);api.sound.bed('sea',.10);s.go('shell')},
    update(dt,t,{dir}){s.st+=dt;T.t.value=t;if(!s.is('shell')||s.st>2.6)gape+=(.74-gape)*dt*.75;sh.open(gape+.03*Math.sin(t*.7));sh.body.rotation.set(.10,.95+.20*Math.sin(t*.23),.02*Math.sin(t*.6));const tw=1+.25*Math.sin(t*3);
      path(kk,pos);sp.set([pos.x,pos.y,pos.z,(s.is('done')?0:1)*(kk>0?.9+1.6*(1-kk):3.4)*tw*(kk>.98?.3:1)]);star.geometry.attributes.pos.needsUpdate=true;
      if(s.is('shell')){s.once('a',3.4,()=>api.line('An empty shell.'));s.once('b',7,()=>{api.line('');api.hint('Among all these stars, one is brighter. Find it.');s.go('seek');aim=dirOf(A0,E0)})}
      if(s.is('seek')){const c=toward(dir,pos);look=c>.94?look+dt:Math.max(0,look-dt*.5);if(look>1.3||s.st>40){api.hint('Follow it');api.sound.bell(9,.14);s.go('fall')}}
      if(s.is('fall')){kk=clamp(s.st/6.5);aim=pos.clone();for(let i=0;i<K;i++){const b=kk-i*.0042;path(Math.max(0,b),pos);tp.set([pos.x,pos.y,pos.z,(1-i/K)*(.25+.8*(1-kk))],i*4);tl[i]=b>0?(1-i/K)*.55*clamp((1.02-kk)*20):0}tail.geometry.attributes.pos.needsUpdate=tail.geometry.attributes.lit.needsUpdate=true;
        for(let j=0;j<6;j++)s.once('c'+j,1+j*.85,()=>api.sound.bell(9-j,.09));
        if(kk>=1){tl.fill(0);tail.geometry.attributes.lit.needsUpdate=true;api.hint('');aim=dirOf(0,-.2);[0,4,7,9].forEach((n,i)=>api.sound.bell(n,.14,i*.12));try{navigator.vibrate&&navigator.vibrate([20,60,40])}catch(e){}s.go('done')}}
      if(s.is('done')){const a=ease(s.st/1.6);pr.visible=true;pr.scale.setScalar(.34*(.2+.8*a+.12*Math.sin(Math.min(1,s.st/1.6)*Math.PI)));pr.rotation.y=t*.2;sh.u.glow.value=glowU.o.value*.32;glowU.o.value=(.55*Math.exp(-s.st*.9)+.42)*(.92+.08*Math.sin(t*2));SK.value=a*.62;env.u.k.value=.95*ease(s.st/16);rainU.show.value=ease((s.st-4)/5);s.once('z',4,()=>aim=null);
        line.forEach(([w,at],i)=>s.once('l'+i,at,()=>{api.line(w);api.sound.bell([0,2,4,7][i],.10)}));s.once('g',25.5,()=>api.line('This life is a rare gift.'));s.once('y',33,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}
    }};
}
door({name:'pearl',title:'This life is a rare gift',hot:[1062,2181],hint:'Touch the pearl',colour:'#C9A9E0',emblem:async c=>{const f=pearl3(c);return{object:f,size:.125,u:f.u,pose:(o,t)=>o.rotation.set(0,t*.4,.2*Math.sin(t*.6))}},world:night});
