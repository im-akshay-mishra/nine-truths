// The lake of lamps: everything you look at, you light.
import {THREE,texture,clamp,ease} from '../ar.js';
import {skyAndWater,crowd} from '../world.js';
import {lampModel,TIP} from './lamp3d.js';
const N=150, EYE=1.45;
export async function lampWorld(api){
  const [make,env,big,small,bud]=await Promise.all([lampModel().catch(()=>null),skyAndWater('lamps/dusk.jpg','lamps/dawn.jpg'),texture('lamps/big.webp'),texture('lamps/small.webp'),texture('lamps/j1.webp')]);
  const o=new THREE.Group();o.add(env.mesh);
  // where the lamps float. lamp 0 is the first one, straight ahead and already burning
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647, L=[{a:0,r:3.0,s:1.5,first:1}];
  for(let i=1;i<N;i++){let a,r,ok=0,c=0;while(!ok&&c++<30){a=rnd()*Math.PI*2;r=2.1+Math.pow(rnd(),1.35)*19;ok=L.every(q=>Math.hypot(Math.sin(a)*r-Math.sin(q.a)*q.r,Math.cos(a)*r-Math.cos(q.a)*q.r)>(r<6?.95:.7))&&!(r<5&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.34)}L.push({a,r,s:.62+rnd()*.35})}
  L.sort((p,q)=>q.r-p.r);const first=L.findIndex(l=>l.first);
  const pos=new Float32Array(N*4),inf=new Float32Array(N*4),lit=new Float32Array(N);
  const NEAR=make?6.2:0;L.forEach((l,i)=>{l.x=Math.sin(l.a)*l.r;l.z=-Math.cos(l.a)*l.r;l.look=0;l.on=0;l.want=0;pos.set([l.x,-EYE,l.z,l.s],i*4);const solid=l.r<NEAR;inf.set([rnd()*40,rnd()<.5?-1:1,!l.first&&!solid&&rnd()<.5?.5+rnd()*.5:0,rnd()],i*4);l.solid=solid;if(solid)inf[i*4+1]=0});
  const U={t:{value:0},rise:{value:0},k:env.u.k,map:{value:small}}, at={pos:[pos,4],inf:[inf,4],lit:[lit,1]};
  const place=`attribute vec4 pos,inf;attribute float lit;uniform float t,rise,k;varying vec2 v;varying float L,D,F;varying vec4 I;
    vec3 base(){vec3 p=pos.xyz;p.y+=.018*sin(t*.9+inf.x);p.x+=.05*sin(t*.23+inf.x);p.z+=.05*cos(t*.19+inf.x*1.3);float h=inf.z*rise;p.y+=h*(3.+7.*inf.w)*smoothstep(0.,1.,rise*1.6-inf.w*.6);p.x+=h*sin(t*.2+inf.x)*.5;return p;}
    vec3 board(vec3 b,vec2 q,float roll){vec3 f=normalize(vec3(b.x,0.,b.z)),r=vec3(-f.z,0.,f.x);float c=cos(roll),n=sin(roll);q=mat2(c,n,-n,c)*q;return b+r*q.x+vec3(0.,q.y,0.);}
    void set(){v=uv;L=lit;I=inf;D=length(pos.xz);F=smoothstep(26.,7.,D);}`;
  const quad=new THREE.PlaneGeometry(1,1), W=.62, Hh=W*218/332, wick=[(44/332-.5)*W,(1-19/218)*Hh];
  const M=(order,vertex,fragment,extra={},additive)=>{const m=crowd({count:N,geometry:quad,vertex:place+vertex,fragment:'varying vec2 v;varying float L,D,F;varying vec4 I;uniform float t,k,rise;uniform sampler2D map;'+fragment,uniforms:{...U,...extra},attributes:at,order,additive});o.add(m);return m};
  const haze='vec3 air(vec3 c){return mix(c,mix(vec3(.24,.18,.40),vec3(.93,.78,.72),k),(1.-F)*.55);}';
  // light on the water
  const pool=M(1,`void main(){set();vec3 b=base();float up=clamp((b.y+${EYE})*.5,0.,1.);b.y=-${EYE};vec3 f=normalize(vec3(b.x,0.,b.z)),r=vec3(-f.z,0.,f.x);vec2 q=position.xy*vec2(1.5,2.6)*pos.w;L*=1.-up*.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(b+r*q.x-f*(q.y+.2),1.);}`,
    `void main(){vec2 p=v*2.-1.;p.x+=.10*sin(p.y*14.+t*2.+I.x);float a=exp(-dot(p,p)*3.2)*smoothstep(1.,.6,length(p));gl_FragColor=vec4(vec3(1.,.55,.22)*a*L*.55*(1.-k*.55),1.);}`,{},true);
  // mirror image
  M(2,`void main(){set();vec3 b=base();float h=b.y+${EYE};b.y=-${EYE}-h;gl_Position=projectionMatrix*modelViewMatrix*vec4(board(b,vec2(position.x*inf.y*${W},-(position.y+.5)*${Hh.toFixed(4)}*1.05)*pos.w,0.),1.);}`,
    `${haze}void main(){vec2 u=v;u.x+=.035*sin(v.y*22.+t*2.2+I.x)*(1.-v.y*.3);vec4 c=texture2D(map,u);vec3 q=c.rgb*mix(vec3(.30,.30,.48),vec3(.85,.62,.50),L);gl_FragColor=vec4(air(q),c.a*.40*(1.-v.y*.35));}`);
  M(3,`void main(){set();vec3 b=base();gl_Position=projectionMatrix*modelViewMatrix*vec4(board(b,vec2(position.x*inf.y*${W},(position.y+.46)*${Hh.toFixed(4)})*pos.w,.035*sin(t*.8+inf.x)),1.);}`,
    `${haze}void main(){vec4 c=texture2D(map,v);vec3 q=c.rgb*mix(mix(vec3(.36,.36,.56),vec3(.80,.78,.84),k),vec3(1.16,1.0,.88),L);gl_FragColor=vec4(air(q),c.a);
    #include <colorspace_fragment>
    }`);
  const flat=M(4,`void main(){set();if(inf.y==0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 b=base();float S=1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(board(b,(vec2(${wick[0].toFixed(4)}*inf.y,${(wick[1]-.04*Hh).toFixed(4)})+position.xy*S+vec2(0.,S*.02))*pos.w,0.),1.);}`,
    `float n(float x){return sin(x)+.5*sin(x*2.3+1.7)+.25*sin(x*4.1+.6);}
    void main(){vec2 p=(v-vec2(.5,.48))*vec2(1.,1.)*1.25; float e=I.x,on=L; float H=.30*on*(1.+.09*n(t*3.1+e)); float y=p.y/max(.02,H); float x=p.x-(.022*n(t*1.7+e)+.012*n(t*4.3+e+y*2.))*y*y;
      float q=clamp(y,0.,1.),w=.105*pow(q+.015,.42)*pow(1.-q,.78)*mix(.6,1.,on),d=abs(x)/max(w,.0008),a=(y>0.&&y<1.)?smoothstep(1.05,.82,d):0.;
      vec3 c=mix(vec3(1.,.98,.88),vec3(1.,.78,.36),smoothstep(.3,.85,d)*.8);c=mix(c,vec3(.96,.50,.18),smoothstep(.72,1.,d));c=mix(c,vec3(.95,.52,.2),smoothstep(.3,0.,q)*.5);
      float r=length(p-vec2(0.,.12)); float g=(exp(-r*r*34.)*.75+exp(-r*r*9.)*.30)*smoothstep(.62,.35,r)*on*(1.+.10*n(t*2.3+e))*(1.-k*.45);
      float A=a+g*(1.-a);gl_FragColor=vec4(mix(vec3(1.,.70,.32),c,a/max(A,.001)),A);}`);
  // near lamps: turning a little on the water, each with its own shadow side, oil and reflection
  const near=L.filter(l=>l.solid),flameF=flat.material.fragmentShader,fp=new Float32Array(near.length*4),fi=new Float32Array(near.length*4),fl_=new Float32Array(near.length);
  near.forEach((l,j)=>{const seed=inf[L.indexOf(l)*4],f=new THREE.Vector3(l.x,0,l.z).normalize(),flip=l.first?1:(j%2?-1:1),c=Math.cos(.23),n=Math.sin(.23);const ax=(-f.z*c)*flip-f.x*n,az=(f.x*c)*flip-f.z*n;l.yaw=Math.atan2(-az,ax);l.sc=.27*l.s;l.seed=seed;l.m=make({k:U.k,t:U.t,seed,order:4.1+j*.02});l.rf=make({k:U.k,t:U.t,seed,mirror:true,alpha:.36,order:2.1+j*.02});l.m.scale.setScalar(l.sc);l.rf.scale.set(l.sc,-l.sc,l.sc);o.add(l.m,l.rf);fi.set([seed,1,0,0],j*4);
    // its own flame, drawn right after it so nearer lamps can pass in front
    const g=new THREE.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv);g.instanceCount=1;l.fp=new THREE.InstancedBufferAttribute(new Float32Array(4),4).setUsage(THREE.DynamicDrawUsage);l.fl=new THREE.InstancedBufferAttribute(new Float32Array(1),1).setUsage(THREE.DynamicDrawUsage);g.setAttribute('pos',l.fp);g.setAttribute('inf',new THREE.InstancedBufferAttribute(new Float32Array([seed,1,0,0]),4));g.setAttribute('lit',l.fl);
    l.flame=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,uniforms:{...U},vertexShader:place+'void main(){set();float S=1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(board(pos.xyz,(position.xy*S+vec2(0.,S*.02-.012))*pos.w,0.),1.);}',fragmentShader:flameF}));l.flame.frustumCulled=false;l.flame.renderOrder=4.1+j*.02+.012;o.add(l.flame)});
  const tip=new THREE.Vector3();
  const pose=t=>near.forEach((l,j)=>{const e=l.seed,y=-EYE-.085*l.sc/.27+.016*Math.sin(t*.9+e),x=l.x+.05*Math.sin(t*.23+e),z=l.z+.05*Math.cos(t*.19+e*1.3),yaw=l.yaw+(l.first?.32:.5)*Math.sin(t*(l.first?.21:.15)+(l.first?0:e)),rx=.035*Math.sin(t*.7+e),rz=.04*Math.sin(t*.56+e*2);
    l.m.position.set(x,y,z);l.m.rotation.set(rx,yaw,rz);l.rf.position.set(x,2*-EYE-y-.0,z);l.rf.rotation.set(-rx,yaw,-rz);const a=l.lit||0;l.m.u.lit.value=l.rf.u.lit.value=a;l.m.updateMatrixWorld();tip.copy(TIP).applyMatrix4(l.m.matrix);l.fp.setXYZW(0,tip.x,tip.y,tip.z,l.s);l.fp.needsUpdate=true;l.fl.setX(0,a);l.fl.needsUpdate=true});
  // jasmine drifting down, some of it close enough to pass your face
  const P=110,pp=new Float32Array(P*4),pi=new Float32Array(P*4);for(let i=0;i<P;i++){const a=rnd()*6.283,r=.9+Math.pow(rnd(),1.6)*8;pp.set([Math.sin(a)*r,rnd(),-Math.cos(a)*r,.06+rnd()*.05],i*4);pi.set([rnd()*40,rnd()<.5?-1:1,.05+rnd()*.05,rnd()],i*4)}
  const petals=crowd({count:P,geometry:quad,order:6,attributes:{pos:[pp,4],inf:[pi,4],lit:[new Float32Array(P),1]},uniforms:{...U,map:{value:bud},show:{value:0}},
    vertex:place+`uniform float show;varying float A;void main(){set();float y=fract(pos.y-t*inf.z*.55);vec3 b=vec3(pos.x+.35*sin(t*.5+inf.x),-${EYE}+y*5.2,pos.z+.35*cos(t*.4+inf.x));A=show*smoothstep(0.,.06,y)*smoothstep(1.,.85,y);gl_Position=projectionMatrix*modelViewMatrix*vec4(board(b,position.xy*vec2(1.3,1.)*pos.w,t*inf.y*.7+inf.x),1.);}`,
    fragment:`varying vec2 v;varying float A;uniform sampler2D map;uniform float k;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*mix(vec3(.80,.74,.92),vec3(1.05),k),c.a*A);
    #include <colorspace_fragment>
    }`});o.add(petals);

  let st=0,state='',done=0,ringT=-1,lastBell=0,step=0,flags={};const v=new THREE.Vector3(),fl=new THREE.Vector3();
  const go=x=>{state=x;st=0;flags={}},once=(k,t,f)=>{if(st>=t&&!flags[k]){flags[k]=1;f()}};
  const light=(l,quiet,cam)=>{ if(l.want)return; l.want=1;done++; const now=performance.now(); if(quiet||now-lastBell<90)return; lastBell=now; v.set(l.x,0,l.z).applyQuaternion(fl.q||(fl.q=new THREE.Quaternion())); api.sound.bell([0,2,4,5,7,3,6,1][step++%8],.10*clamp(1.2-l.r/26,.35,1),0,clamp(v.x/l.r,-1,1)*.85); try{navigator.vibrate&&navigator.vibrate(8)}catch(e){} };
  function start(){L.forEach((l,i)=>{l.want=l.first?1:0;l.on=l.first?1:0;l.look=0;lit[i]=l.on});done=1;U.rise.value=0;env.u.k.value=0;env.u.warm.value=.1;env.u.ring.value=-1;ringT=-1;petals.material.uniforms.show.value=0;api.line('');api.again();go('arrive')}
  function update(dt,t,{cam,dir,look}){
    st+=dt;U.t.value=t;env.u.t.value=t;fl.q=(fl.q||new THREE.Quaternion()).copy(cam.quaternion).invert();
    petals.material.uniforms.show.value+=(1-petals.material.uniforms.show.value)*dt*.35;
    if(state==='arrive'){once('l',3.4,()=>api.line('One lamp is burning.'));once('g',7,()=>{api.line('');api.hint(look.has?'Turn around slowly. Look at a lamp to light it.':'Drag to look around. Look at a lamp to light it.');go('light')})}
    if(state==='light'){
      const hx=Math.hypot(dir.x,dir.z)||1;
      for(const l of L){ if(l.want)continue; const c=(l.x*dir.x+l.z*dir.z)/(l.r*hx), near=c>.93?1:c>.86?.35:0; l.look=near?l.look+dt*near:Math.max(0,l.look-dt); if(l.look>.35+(l.r/22)*.9)light(l) }
      const f=done/N;env.u.warm.value+=(f*1.1+.1-env.u.warm.value)*dt;env.u.k.value+=(f*.16-env.u.k.value)*dt*.5;
      if(done>4)once('h',4,()=>api.hint(''));
      once('b',11,()=>{if(look.turned<2.4)api.hint('There is more behind you')});once('b2',17,()=>api.hint(''));
      if(st>34){const l=L.filter(l=>!l.want).sort((a,b)=>a.r-b.r)[0];if(l&&Math.random()<dt*14)light(l)}
      if(done>=N*.93)go('dawn') }
    if(state==='dawn'){ L.forEach(l=>{if(!l.want&&Math.random()<dt*2)light(l,true)}); once('w',.1,()=>{api.hint('');ringT=0;[0,2,4,7].forEach((n,i)=>api.sound.bell(n,.12,i*.22))});
      const f=ease((st-1.2)/9);env.u.k.value=Math.max(env.u.k.value,.16+.84*f);U.rise.value=clamp((st-1.5)/16);
      once('l1',2.5,()=>api.line('It gave its light to all, and lost nothing.'));once('l2',10.5,()=>api.line('You are already whole.'));once('l3',18,()=>{api.line('');api.again('Return to the painting',()=>api.leave())});
    }
    if(ringT>=0){ringT+=dt;env.u.ring.value=ringT*5.5;if(ringT>7){ringT=-1;env.u.ring.value=-1}}
    L.forEach((l,i)=>{l.lit=lit[i]});pose(t);let ch=false;L.forEach((l,i)=>{if(l.on<l.want){l.on=Math.min(1,l.on+dt*1.1);lit[i]=ease(l.on)*(1+.35*Math.sin(l.on*Math.PI));ch=true}});
    if(ch||flags.first===undefined){flags.first=1;o.traverse(m=>{const a=m.geometry?.attributes?.lit;if(a&&a.count===N)a.needsUpdate=true})}
  }
  return{object:o,start,update,get debug(){return{state,done,st}}};
}
