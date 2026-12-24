// A painted world you can turn around in. The phone's motion sensors steer the view; dragging works too.
import * as THREE from 'three';
import {clamp,ease,texture} from './ar.js';

export class Look{                                  // phone orientation -> camera direction
  constructor(el){ this.q=new THREE.Quaternion();this.has=false;this.yaw=0;this.pitch=0;this.offset=null;this.turned=0;this.last=null;
    const e=new THREE.Euler(),q1=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),z=new THREE.Vector3(0,0,1),q0=new THREE.Quaternion(),r=Math.PI/180;
    this.on=ev=>{ if(ev.alpha==null||ev.beta==null)return; const o=(screen.orientation?.angle??window.orientation??0)*r; e.set(ev.beta*r,ev.alpha*r,-ev.gamma*r,'YXZ'); this.raw=(this.raw||new THREE.Quaternion()).setFromEuler(e).multiply(q1).multiply(q0.setFromAxisAngle(z,-o)); this.has=true };
    addEventListener('deviceorientation',this.on);
    let p=null; el.addEventListener('pointerdown',v=>{p=[v.clientX,v.clientY]}); addEventListener('pointerup',()=>p=null); addEventListener('pointercancel',()=>p=null);
    addEventListener('pointermove',v=>{ if(!p)return; const s=1.5/Math.min(innerWidth,innerHeight); this.yaw+=(v.clientX-p[0])*s; this.pitch=clamp(this.pitch+(v.clientY-p[1])*s,-.9,1.2); p=[v.clientX,v.clientY] });
  }
  facing(){this.offset=null;this.yaw=0;this.pitch=0;this.turned=0;this.last=null}          // "ahead" becomes wherever the phone points now
  update(cam,dt){ const f=new THREE.Vector3(0,0,-1), up=new THREE.Vector3(0,1,0), g=new THREE.Quaternion();
    if(this.has){ g.copy(this.raw); if(this.offset===null){ f.applyQuaternion(g); this.offset=Math.hypot(f.x,f.z)>.15?Math.atan2(f.x,-f.z):0 } g.premultiply(new THREE.Quaternion().setFromAxisAngle(up,this.offset)) }
    const tgt=new THREE.Quaternion().setFromAxisAngle(up,this.yaw).multiply(g).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),this.pitch));
    if(this.last===null)cam.quaternion.copy(tgt); else cam.quaternion.slerp(tgt,1-Math.exp(-dt*16));
    const d=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion),a=Math.atan2(d.x,-d.z); if(this.last!==null){let k=a-this.last;k=Math.atan2(Math.sin(k),Math.cos(k));this.turned+=Math.abs(k)} this.last=a;
    return d }
}

export const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
export const BOARD=`vec3 stand(vec3 b,vec2 q,float roll){vec3 f=normalize(vec3(b.x,0.,b.z)),r=vec3(-f.z,0.,f.x);float c=cos(roll),n=sin(roll);q=mat2(c,n,-n,c)*q;return b+r*q.x+vec3(0.,q.y,0.);}
vec3 face(vec3 b,vec2 q,float roll){vec3 f=normalize(b),r=normalize(cross(f,abs(f.y)>.98?vec3(0.,0.,1.):vec3(0.,1.,0.))),u=cross(r,f);float c=cos(roll),n=sin(roll);q=mat2(c,n,-n,c)*q;return b+r*q.x+u*q.y;}`;
export const petalGeo=new THREE.PlaneGeometry(1,1,4,4);
export const CURL=`varying float SH;vec3 curl(vec3 b,vec2 q,float s,float ph,float t,float amt){vec3 p=vec3(q,(q.x*q.x*1.5+q.y*q.y*1.1*sin(ph*3.)-.16)*amt),n=normalize(vec3(-3.*q.x*amt,-2.2*q.y*sin(ph*3.)*amt,1.));
  float a=t*.55+ph,c=t*.8*(fract(ph)<.5?-1.:1.)+ph*2.,d=1.15*sin(a);mat2 A=mat2(cos(c),sin(c),-sin(c),cos(c)),B=mat2(cos(d),sin(d),-sin(d),cos(d));p.yz=B*p.yz;n.yz=B*n.yz;p.xz=A*p.xz;n.xz=A*n.xz;
  vec3 f=normalize(b),r=normalize(cross(f,abs(f.y)>.98?vec3(0.,0.,1.):vec3(0.,1.,0.))),u=cross(r,f);n=r*n.x+u*n.y-f*n.z;if(dot(n,-f)<0.)n=-n;SH=.90+.15*dot(n,normalize(vec3(-.4,.8,.3)))+.06*dot(n,-f);return b+(r*p.x+u*p.y-f*p.z)*s;}`;
export const EYE=1.45;
export const hex=h=>new THREE.Color(h).convertLinearToSRGB();
export const rng=(s=7)=>()=>(s=(s*16807)%2147483647)/2147483647;
export const dirOf=(az,el=0)=>new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
export const quad=new THREE.PlaneGeometry(1,1);
export const pic=async n=>{const t=await texture('world/'+n);return t};

// painted surroundings. water: the lower half mirrors the sky; full: a whole sphere of paint
export async function skyAndWater(dusk,dawn,{full=false,shade=[[.72,.74,.86],[.90,.95,.97]],deep=[[.16,.17,.38],[.62,.80,.84]],glint=[[.10,.08,.12],[.12,.10,.07]]}={}){
  const [a,b]=await Promise.all([texture(dusk),texture(dawn)]); for(const t of[a,b]){t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.colorSpace=THREE.NoColorSpace}
  const V=c=>({value:new THREE.Vector3(...c)});
  const u={a:{value:a},b:{value:b},k:{value:0},t:{value:0},warm:{value:0},ring:{value:-1},move:{value:new THREE.Vector2()},rough:{value:1},sun:{value:0},sdir:{value:new THREE.Vector3(0,.03,1).normalize()},tint:V([1,1,1]),s0:V(shade[0]),s1:V(shade[1]),d0:V(deep[0]),d1:V(deep[1]),g0:V(glint[0]),g1:V(glint[1])};
  const m=new THREE.Mesh(new THREE.SphereGeometry(60,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:u,defines:full?{FULL:1}:{},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`precision highp float;varying vec3 d;uniform sampler2D a,b;uniform float k,t,warm,ring,sun,rough;uniform vec2 move;uniform vec3 sdir,tint,s0,s1,d0,d1,g0,g1;${NOISE}
      vec3 sky(vec3 n){
      #ifdef FULL
        vec2 uv=vec2(atan(n.x,-n.z)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.1415927+.5);
      #else
        vec2 uv=vec2(atan(n.x,-n.z)/6.2831853+.5,clamp(.014+.982*asin(clamp(n.y,0.,1.))/1.5707963,.014,.996));
      #endif
        vec3 c=mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,k);
        if(sun>0.){float q=max(0.,dot(n,sdir));c=mix(c,vec3(1.,.90,.66),clamp(sun*(pow(q,260.)*1.+pow(q,28.)*.55+pow(q,5.)*.28),0.,1.));}
        return c;}
      void main(){vec3 n=normalize(d);vec3 c;
      #ifdef FULL
        c=sky(n);
      #else
        if(n.y>=0.)c=sky(n);
        else{ vec2 p=n.xz/max(.02,-n.y)*1.4; float far=length(p), f=rough/(1.+far*.09)*smoothstep(.012,.07,-n.y); p+=move;
          float r=(vn(p*vec2(1.3,2.6)+vec2(t*.25,t*.1))-.5)+(vn(p*vec2(3.1,6.)-vec2(t*.3,-t*.2))-.5)*.5;
          vec3 q=normalize(vec3(n.x+r*.05*f,.002+max(0.,-n.y+r*.10*f),n.z)); c=sky(q);
          c=mix(c*mix(s0,s1,k),mix(d0,d1,k),smoothstep(.1,1.,-n.y)*.55);
          float s=smoothstep(.62,.74,vn(p*vec2(1.1,4.2)+vec2(t*.18,r)))*f; c+=s*mix(g0,g1,k);
          if(sun>0.){vec2 h=normalize(sdir.xz),g=n.xz/max(.02,-n.y);float along=dot(g,h),side=abs(dot(g,vec2(-h.y,h.x)));float w=smoothstep(.16*along+.35,0.,side+.5*abs(r)*f)*step(0.,along);c=mix(c,vec3(1.,.88,.62),clamp(sun*w*(.25+.75*smoothstep(.40,.62,vn(p*vec2(1.2,5.)+vec2(t*.35,0.))))*.85,0.,1.));}
          if(ring>0.){float w=exp(-pow((far-ring)/(.35+ring*.05),2.));c+=w*vec3(1.,.66,.30)*.38*exp(-ring*.05);}
        }
      #endif
        c+=warm*vec3(.30,.16,.05)*exp(-abs(n.y)*7.)*(1.-k);
        gl_FragColor=vec4(c*tint,1.);
      }`}));
  m.renderOrder=-10;m.frustumCulled=false;return{mesh:m,u};
}

// a single painted cut-out standing in the world
export function cut(map,{w,h,at,foot=true,order=5,flip=false,alpha=1,color}){
  const g=new THREE.PlaneGeometry(w,h);if(foot)g.translate(0,h/2,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,opacity:alpha,side:THREE.DoubleSide,depthTest:false,depthWrite:false,color:color||0xffffff}));
  m.position.copy(at);m.lookAt(0,foot?at.y:0,0);if(flip)m.scale.x=-1;m.renderOrder=order;m.frustumCulled=false;return m;
}
// its reflection in the water
export function mirror(map,{w,h,at,order=2,alpha=.32,t,flip=false,top=1}){
  const g=new THREE.PlaneGeometry(w,h*top);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:{map:{value:map},t,o:{value:alpha},c:{value:new THREE.Vector3(.75,.78,.9)}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D map;uniform float t,o;uniform vec3 c;void main(){vec2 u=vec2(v.x+.012*sin(v.y*30.+t*2.),${(1-top).toFixed(3)}+(1.-v.y)*${top.toFixed(3)});vec4 q=texture2D(map,u);gl_FragColor=vec4(q.rgb*c,q.a*o*v.y);
    #include <colorspace_fragment>
    }`}));m.position.set(at.x,-EYE-h*top/2,at.z);m.lookAt(0,m.position.y,0);if(flip)m.scale.x=-1;m.renderOrder=order;m.frustumCulled=false;return m;
}
// words floating in the air
export function words(text,{size=.5,at,order=8,color='#FFFDF4',shadow='rgba(30,50,80,.55)'}){
  const c=document.createElement('canvas'),x=c.getContext('2d'),f="96px Fondamento, Georgia, serif";x.font=f;const w=Math.ceil(x.measureText(text).width)+80;c.width=w;c.height=170;x.font=f;x.textAlign='center';x.textBaseline='middle';x.shadowColor=shadow;x.shadowBlur=18;x.fillStyle=color;x.fillText(text,w/2,88);x.fillText(text,w/2,88);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.NoColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(size*w/170,size),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{map:{value:map},gone:{value:0},o:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D map;uniform float gone,o;${NOISE}void main(){float n=vn(v*vec2(26.,9.))*.6+vn(v*vec2(60.,22.))*.4;float e=smoothstep(gone*1.25-.2,gone*1.25,n+(1.-v.y)*.12);vec4 c=texture2D(map,v+vec2(0.,(1.-e)*.10*gone));gl_FragColor=vec4(c.rgb,c.a*e*o);}`}));
  m.position.copy(at);m.lookAt(0,0,0);m.renderOrder=order;m.frustumCulled=false;return m;
}
// drifting petals, seeds of cotton, anything small in the air. atlas is 4 x 2
export function drift(map,{count,cells,seed=3,near=.9,far=8,size=[.06,.12],fall=1,up=5.2,order=6,uniforms,rise=false}){
  const r=rng(seed),p=new Float32Array(count*4),q=new Float32Array(count*4);for(let i=0;i<count;i++){const a=r()*6.283,d=near+Math.pow(r(),1.6)*(far-near);p.set([Math.sin(a)*d,r(),-Math.cos(a)*d,size[0]+r()*(size[1]-size[0])],i*4);q.set([r()*40,r()<.5?-1:1,.05+r()*.05,cells[Math.floor(r()*cells.length)]],i*4)}
  return crowd({count,geometry:petalGeo,order,attributes:{pos:[p,4],inf:[q,4]},uniforms:{map:{value:map},show:{value:0},...uniforms},
    vertex:`attribute vec4 pos,inf;uniform float t,show;varying vec2 v;varying float A;${CURL}void main(){v=(uv+vec2(mod(inf.w,4.),1.-floor(inf.w/4.)))*vec2(.25,.5);float y=fract(pos.y${rise?'+':'-'}t*inf.z*${(.55*fall).toFixed(3)});vec3 b=vec3(pos.x+.35*sin(t*.5+inf.x),-${EYE}+y*${up.toFixed(2)},pos.z+.35*cos(t*.4+inf.x));A=show*smoothstep(0.,.06,y)*smoothstep(1.,.85,y);gl_Position=projectionMatrix*modelViewMatrix*vec4(curl(b,position.xy,pos.w*1.5,inf.x,t*1.3,inf.w>4.5?.35:1.),1.);}`,
    fragment:`varying vec2 v;varying float A,SH;uniform sampler2D map;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*SH*SH,c.a*A);
    #include <colorspace_fragment>
    }`});
}
// soft round lights (stars, sparks, hearts)
export function lights({count,pos,info,lit,uniforms,order=4,size=.3,cross=false,standing=false,vertexBody=''}){
  return crowd({count,geometry:quad,order,additive:true,attributes:{pos:[pos,4],inf:[info,4],...(lit?{lit:[lit,1]}:{})},uniforms,
    vertex:`attribute vec4 pos,inf;${lit?'attribute float lit;':''}uniform float t;varying vec2 v;varying float L;varying vec4 I;${BOARD}void main(){v=uv*2.-1.;I=inf;L=${lit?'lit':'1.'};vec3 b=pos.xyz;float s=pos.w*${size.toFixed(3)};${vertexBody}gl_Position=projectionMatrix*modelViewMatrix*vec4(${standing?'stand':'face'}(b,position.xy*s,0.),1.);}`,
    fragment:`varying vec2 v;varying float L;varying vec4 I;uniform float t;void main(){float r=length(v),a=exp(-r*r*9.)*.8+exp(-r*r*60.);${cross?'a+=(exp(-abs(v.x)*26.)*exp(-abs(v.y)*3.6)+exp(-abs(v.y)*26.)*exp(-abs(v.x)*3.6))*.6;':''}a*=smoothstep(1.,.7,r)*L*(.78+.22*sin(t*(1.+I.w)+I.x));gl_FragColor=vec4(mix(vec3(1.,.93,.78),vec3(.84,.9,1.),I.z)*a,1.);}`});
}
// timeline helper shared by all worlds
export function story(){const s={state:'',st:0,f:{},go(x){s.state=x;s.st=0;s.f={}},once(k,t,fn){if(s.st>=t&&!s.f[k]){s.f[k]=1;fn()}},is:x=>s.state===x};return s}
export const toward=(dir,v)=>{const l=Math.hypot(v.x,v.y,v.z)||1;return(dir.x*v.x+dir.y*v.y+dir.z*v.z)/l};

// one draw call for many billboards that stand on the water and face the guest
export function crowd({count,geometry,vertex,fragment,uniforms,attributes,order,additive}){
  const g=new THREE.InstancedBufferGeometry(); g.index=geometry.index; g.setAttribute('position',geometry.attributes.position); g.setAttribute('uv',geometry.attributes.uv); g.instanceCount=count;
  for(const [n,[arr,size]] of Object.entries(attributes)){const at=new THREE.InstancedBufferAttribute(arr,size);if(n==='lit'||size<0)at.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,at)}
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms,vertexShader:vertex,fragmentShader:fragment}));
  m.frustumCulled=false;m.renderOrder=order;return m;
}

// opens the world out of one point of the screen, like wet paint spreading, then runs it
export function openWorld({stage,ui,world,look,at=[.5,.6],onCovered}){
  const arrow=document.createElement('div');arrow.className='way';arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';(ui||stage).append(arrow);let lost=0;const inv=new THREE.Quaternion(),av=new THREE.Vector3();
  const box=document.createElement('div');box.style.cssText='position:absolute;inset:0;z-index:1;touch-action:none';stage.append(box);
  window.__world=world;const r=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});let ratio=Math.min(devicePixelRatio,1.75);r.setPixelRatio(ratio);box.append(r.domElement);
  const cam=new THREE.PerspectiveCamera(70,1,.05,200);const size=()=>{const w=box.clientWidth,h=box.clientHeight;r.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?72:56;cam.updateProjectionMatrix()};size();addEventListener('resize',size);
  look.facing();const clock=new THREE.Clock();let t=0,covered=false,slow=0,n=0;const scene=new THREE.Scene();scene.add(world.object);world.start();
  r.setAnimationLoop(()=>{const raw=clock.getDelta(),dt=Math.min(raw,.05);t+=dt;
    if(!covered){const k=ease(t/3.2),R=k*150;const m=`radial-gradient(circle at ${at[0]*100}% ${at[1]*100}%,#000 ${Math.max(0,R-22)}%,rgba(0,0,0,.75) ${Math.max(0,R-10)}%,transparent ${R}%)`;box.style.webkitMaskImage=m;box.style.maskImage=m;if(t>3.3){covered=true;box.style.webkitMaskImage=box.style.maskImage='none';onCovered&&onCovered()}}
    else if(ratio>1&&++n>40){slow=slow*.95+raw*.05;if(slow>.034){ratio=Math.max(1,ratio-.35);r.setPixelRatio(ratio);size();n=0;slow=0}}   // keep older phones smooth
    const d=look.update(cam,dt);cam.position.set(d.x*.12,Math.sin(t*.6)*.025+d.y*.08,d.z*.12);cam.rotateZ(Math.sin(t*.43)*.006);
    world.update(dt,t,{cam,dir:d,look});
    const aim=covered&&world.aim;if(aim){av.copy(aim).normalize().applyQuaternion(inv.copy(cam.quaternion).invert());const x=av.x/Math.max(.001,-av.z),y=av.y/Math.max(.001,-av.z),h=Math.tan(cam.fov*Math.PI/360),out=av.z>-.05||Math.abs(x)>h*cam.aspect*.92||Math.abs(y)>h*.92;lost=out?lost+dt:0;
      if(lost>1.4){let ax=av.x,ay=av.y;if(av.z>-.05&&Math.abs(ax)<.15)ax=.4;if(av.z>0)ay*=.3;const g=Math.atan2(-ay,ax),k=.40;arrow.style.transform=`translate(-50%,-50%) translate(${Math.cos(g)*k*innerWidth}px,${Math.sin(g)*k*Math.min(innerHeight,innerWidth*1.5)}px) rotate(${g}rad)`;arrow.classList.add('on')}else arrow.classList.remove('on')}else{lost=0;arrow.classList.remove('on')}r.render(scene,cam)});
  return{close(){arrow.remove();r.setAnimationLoop(null);removeEventListener('resize',size);box.style.transition='opacity 1.2s';box.style.opacity=0;setTimeout(()=>{r.dispose();box.remove()},1300)}};
}
