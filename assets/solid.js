// Real 3D objects, shaped in Blender and painted here like watercolour: soft bands of light, washes, dried edges, a pencil line.
import {THREE,texture} from './ar.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {NOISE} from './world.js';
const kept={};
export const model=n=>kept[n]||(kept[n]=new GLTFLoader().loadAsync(new URL(`./models/${n}.glb`,import.meta.url).href).then(g=>{const o={};g.scene.traverse(m=>{if(m.isMesh)o[m.name]=m.geometry});return o}).catch(e=>{delete kept[n];throw e}));
export const raw=async n=>{const t=await texture(n);t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t};
// k: 0 dusk .. 1 day.  dusk/day: colour of the light in each.  sun: where it comes from
export const LIGHT=`uniform vec3 dusk,day,tint,eye,sun;uniform float t,k,alpha,lift;varying vec2 v;varying vec3 N,V,P,C;varying float Q;${NOISE}
  float wash(vec3 p,float s){return vn(p.xy*s+p.z*s*.7)*.6+vn(p.zy*s*2.7+p.x*s)*.4;}
  float bands(float x,float n){float q=x*5.+(n-.5)*1.2;return mix(x,(floor(q)+smoothstep(0.,.25,fract(q)))/5.,.5);}
  vec3 lit(vec3 a,vec3 n,float w){vec3 e=normalize(eye-V);float s=.5+.5*dot(n,normalize(sun)),u=.5+.5*n.y;float b=bands(.40+.26*u+.46*s*s,w);
    vec3 c=a*b*mix(dusk,day,k)*(.94+.12*w);c+=a*lift;float r=pow(1.-abs(dot(n,e)),3.);c+=r*a*.22*mix(dusk,day,k);return c;}
  vec3 nrm(){vec3 n=normalize(N);return dot(n,eye-V)<0.?-n:n;}`;
export const COMMON=()=>({dusk:{value:new THREE.Vector3(.62,.60,.86)},day:{value:new THREE.Vector3(1.12,1.08,1.02)},tint:{value:new THREE.Color(1,1,1)},eye:{value:new THREE.Vector3()},sun:{value:new THREE.Vector3(-.5,.8,.6)},alpha:{value:1},lift:{value:0}});
export function solid(geo,{u,vars='',move='',paint,fat=0,side=THREE.DoubleSide,order=4,clear=false,line=0,count=0,attributes}){
  let g=geo;if(count){g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);g.instanceCount=count;for(const n in attributes){const a=attributes[n];g.setAttribute(n,a.isBufferAttribute?a:new THREE.InstancedBufferAttribute(a[0],a[1]))}}
  const has=n=>!!geo.attributes[n];
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:line?THREE.BackSide:side,transparent:true,depthTest:true,depthWrite:true,
    vertexShader:`${has('color')?`attribute vec${geo.attributes.color.itemSize} color;`:''}varying vec2 v;varying vec3 N,V,P,C;varying float Q;${vars}uniform float t;
      void main(){v=${has('uv')?'vec2(uv.x,1.-uv.y)':'vec2(.5)'};C=${has('color')?'color.rgb':'vec3(1.)'};Q=0.;vec3 p=position,n=normal;P=p;${line?`p+=n*${line.toFixed(4)}*(.7+.6*sin(position.x*7.+position.z*9.)*sin(position.y*11.));`:''}${move}
      N=mat3(modelMatrix)*n;vec4 w=modelMatrix*vec4(p,1.);V=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:LIGHT+(line?'void main(){float n=vn(P.xy*9.+P.z*7.);gl_FragColor=vec4(mix(vec3(.24,.16,.18),vec3(.36,.24,.22),n)*mix(dusk*.9,vec3(1.),k)*tint,alpha*(.5+.5*smoothstep(.25,.5,n)));}':paint)}));
  m.renderOrder=order;m.frustumCulled=false;m.onBeforeRender=(r,s,c)=>{if(clear)r.clearDepth();u.eye.value.setFromMatrixPosition(c.matrixWorld)};return m}
// ---- flowers: every petal keeps its veins and a thin dried edge
export const PETAL=`uniform float fog;void main(){vec3 n=nrm();float w=wash(P,5.),x=abs(v.x-.5)*2.;vec3 a=C;float sheet=step(.001,abs(v.x-.5));
  float vein=smoothstep(.80,1.,sin((v.x-.5)*44.*(.6+.4*v.y)))*smoothstep(.05,.3,v.y)*smoothstep(1.,.7,v.y);a*=1.-.13*vein*sheet;a=mix(a,vec3(1.,.98,.94),.10*smoothstep(.55,.75,w));
  float ed=smoothstep(.86,.985,max(x,smoothstep(.90,1.,v.y)*.985))*(.45+.55*w)*sheet;vec3 c=lit(a,n,w);c*=1.-.30*ed;c=mix(c,vec3(.93,.91,.93),fog);gl_FragColor=vec4(c*tint,alpha);}`;
export async function flower(name,{t,k,order=5,clear=true}){const g=(await model('flowers'))[name],o=new THREE.Group(),u={t,k,...COMMON(),fog:{value:0}};o.add(solid(g,{u,paint:PETAL,order,clear}));o.u=u;return o}
// ---- lotus: one petal shaped in Blender, repeated and bent open by the phone
const RINGS=[[7,-16,30,.86,0],[8,8,46,.98,.1],[8,30,46,.96,.25],[7,50,42,.88,.45],[5,66,34,.74,.7]],PET=RINGS.reduce((a,r)=>a+r[0],0);
export async function lotuses(list,{t,k,order=4,hide=-99}){ // list: {x,z,s,seed}. each has .open 0..1
  const G=await model('lotus'),n=list.length*PET,A=new Float32Array(n*4),B=new Float32Array(n*4),D=new Float32Array(n*4),pA=new Float32Array(list.length*4),pD=new Float32Array(list.length*4);
  let i=0;list.forEach((l,j)=>{RINGS.forEach(([c,e,bend,len,r],ri)=>{for(let q=0;q<c;q++,i++){const h=Math.sin(l.seed*7+i*12.9)*.5+.5;A.set([l.x,l.y,l.z,l.s],i*4);B.set([(q+.5*(ri%2)+(h-.5)*.22)/c*6.2832+l.seed,(e+(h-.5)*9)/57.3,bend/57.3,len*(.95+.1*h)],i*4)}});pA.set([l.x,l.y,l.z,l.s],j*4)});
  const od=new THREE.InstancedBufferAttribute(D,4).setUsage(THREE.DynamicDrawUsage),pd=new THREE.InstancedBufferAttribute(pD,4).setUsage(THREE.DynamicDrawUsage),pa=new THREE.InstancedBufferAttribute(A,4),pp=new THREE.InstancedBufferAttribute(pA,4);let z=0;list.forEach((l,j)=>RINGS.forEach((r,ri)=>{for(let q=0;q<r[0];q++)D[z++*4+1]=l.seed}));list.forEach((l,j)=>pD[j*4+1]=l.seed);
  const u={t,k,...COMMON(),hide:{value:hide}},o=new THREE.Group();
  const sway=`float sw=.035*sin(t*.6+st.y*9.);p.x+=sw*p.y;`;
  o.add(solid(G.petal,{u,order,clear:true,count:n,attributes:{at:pa,bn:[B,4],st:od},vars:'attribute vec4 at,bn,st;',
    move:`float L=bn.w,y=v.y,go=clamp(st.x*1.5-(1.-cos(bn.y+.35))*.0-smoothstep(.2,1.3,bn.y)*.35,0.,1.);go=go*go*(3.-2.*go);go+=.03*sin(t*.8+st.y*5.+bn.x);
      float e0=mix(1.02+.22*bn.y,bn.y,go),bd=mix(1.15,bn.z,go);float e=e0+bd*y;float r=(sin(e)-sin(e0))/bd*L,h=(cos(e0)-cos(e))/bd*L;float cup=mix(1.7,1.,go);
      vec3 T=vec3(cos(e),sin(e),0.),U=vec3(-sin(e),cos(e),0.);float zc=position.y;float sx=position.x*L*mix(.92,1.,go);
      p=vec3(.035+r,h,sx)+U*zc*cup*L*.62;vec3 nl=normalize(U-vec3(0.,0.,1.)*sign(sx)*abs(v.x-.5)*1.5*cup);float ca=cos(bn.x),sa=sin(bn.x);p=vec3(p.x*ca-p.z*sa,p.y,p.x*sa+p.z*ca);n=vec3(nl.x*ca-nl.z*sa,nl.y,nl.x*sa+nl.z*ca);${sway}
      P=vec3(p.xz*1.7,st.y*30.+bn.x*5.);C=vec3(go,bn.y,st.z);p=p*at.w*(.35+.65*smoothstep(0.,.55,st.x))*.62+at.xyz;p.y-=(1.-smoothstep(0.,.35,st.x))*.55*at.w;Q=p.y;`,
    paint:`uniform float hide;void main(){if(Q<hide)discard;vec3 n=nrm();float w=wash(P,4.),x=abs(v.x-.5)*2.;float tip=smoothstep(.30,1.02,v.y+(w-.5)*.22+x*.10);
      vec3 a=mix(vec3(.99,.955,.885),vec3(.965,.69,.755),tip*.80);a=mix(a,vec3(.875,.36,.52),smoothstep(.80,1.03,v.y+(w-.5)*.12)*.80);a=mix(a,vec3(.93,.93,.70),smoothstep(.20,.0,v.y)*.6);
      float vein=smoothstep(.72,1.,sin((v.x-.5)*34.*(1.-.35*v.y)))*smoothstep(.10,.35,v.y);a=mix(a,vec3(.86,.45,.58),vein*.26*(.4+tip));float ao=mix(.70,1.,smoothstep(.0,.55,v.y));
      vec3 c=lit(a,n,w)*mix(vec3(.86,.78,.82),vec3(1.),ao)+vec3(.05,.045,.035);float ed=smoothstep(.80,.97,x)*(.4+.6*w);c=mix(c,vec3(.60,.27,.38),ed*.42);c+=C.b*vec3(.12,.09,.05);gl_FragColor=vec4(c*tint,alpha);}`}));
  o.add(solid(G.pod,{u,order:order+.001,count:list.length,attributes:{at:pp,st:pd},vars:'attribute vec4 at,st;',move:`${sway}P=p*3.;p=p*at.w*.62*(.35+.65*smoothstep(0.,.55,st.x))*step(.25,st.x)+at.xyz;p.y-=(1.-smoothstep(0.,.35,st.x))*.55*at.w;Q=p.y;`,paint:'uniform float hide;void main(){if(Q<hide)discard;vec3 n=nrm();gl_FragColor=vec4(lit(C,n,wash(P,5.))*tint,alpha);}'}));
  o.u=u;o.sync=()=>{let i=0;for(let j=0;j<list.length;j++){const a=list[j].open||0,g=list[j].glow||0;pD[j*4]=a;pD[j*4+2]=g;for(let q=0;q<PET;q++,i++){D[i*4]=a;D[i*4+2]=g}}od.needsUpdate=pd.needsUpdate=true};o.sync();return o}
// ---- shell: two halves on a hinge, mother of pearl that shifts as it turns
export async function shell({t,k,order=3}){
  const G=await model('shell'),u={t,k,...COMMON(),glow:{value:0},pearl:{value:new THREE.Vector3()}},o=new THREE.Group(),body=new THREE.Group(),low=new THREE.Group(),up=new THREE.Group(),hinge=.93;
  const IN=`uniform float glow;uniform vec3 pearl;void main(){vec3 n=nrm(),e=normalize(eye-V);float w=wash(P,3.),f=dot(n,e);float h=f*2.6+w*1.5+P.x*1.1;vec3 ir=.5+.5*cos(6.283*(h*.55+vec3(.0,.30,.58)));vec3 a=C*mix(vec3(1.),.84+.26*ir,.50)*.78;
    float ed=smoothstep(.012,.0,abs(fract(w*4.)-.5)*.1);a*=1.-.06*ed;float s=pow(max(0.,dot(n,normalize(normalize(sun)+e))),26.);vec3 c=lit(a,n,w)+s*.14*vec3(1.,.95,.98);float d=length(pearl-V);c+=a*glow*vec3(1.,.90,.76)*.55/(1.+d*d*7.);c*=1.-.28*smoothstep(.985,1.,v.y);gl_FragColor=vec4(c*tint,alpha);}`;
  const OUT=`void main(){vec3 n=nrm();float w=wash(P,4.);vec3 a=C*(.80+.42*vn(vec2(v.x*70.,v.y*7.)))*(.88+.24*w);gl_FragColor=vec4(lit(a,n,w)*tint,alpha);}`;
  const half=(g,i)=>{g.add(solid(G.outside,{u,line:.012,order:order+i*.01,clear:!i}),solid(G.outside,{u,paint:OUT,order:order+i*.01+.001}),solid(G.inside,{u,paint:IN,order:order+i*.01+.002}))};half(low,0);half(up,1);low.add(solid(G.hinge,{u,paint:OUT,order:order+.003}));
  up.children.forEach(m=>{m.scale.y=-1;m.position.x=-hinge});up.position.x=hinge;body.add(low,up);o.add(body);o.u=u;o.open=a=>{up.rotation.z=-a};o.body=body;o.open(.8);return o}
export function pearl({t,k,order=5}){const u={t,k,...COMMON()},g=new THREE.SphereGeometry(.5,40,28);const m=solid(g,{u,order,paint:`void main(){vec3 n=nrm(),e=normalize(eye-V);float w=wash(N,2.2),f=max(0.,dot(n,e));vec3 ir=.5+.5*cos(6.283*(f*1.1+w*.35+vec3(.02,.28,.60)));vec3 a=mix(vec3(.93,.90,.95),ir,.16);float s=dot(n,normalize(sun));
  float b=bands(.62+.36*s,w);vec3 c=a*b*mix(vec3(.90,.88,1.04),vec3(1.08,1.06,1.04),k);c=mix(c,vec3(.72,.66,.84),smoothstep(.45,.05,f)*.35);float h=pow(max(0.,dot(n,normalize(normalize(sun)+e))),60.);c+=h*.9+pow(1.-f,2.5)*.20;gl_FragColor=vec4(c*tint,alpha);}`});m.u=u;return m}
// ---- lily pads: the painted leaf laid down on the water, its rim lifting a little
export async function pads(list,{t,k,order=2}){const map=await raw('world/leaf.webp'),g=new THREE.PlaneGeometry(1,1,14,14),A=new Float32Array(list.length*4),B=new Float32Array(list.length*4);list.forEach((l,i)=>{A.set([l.x,l.y,l.z,l.s],i*4);B[i*4]=l.a;B[i*4+1]=l.a*7});
  const u={t,k,...COMMON(),map:{value:map}};return solid(g,{u,order,count:list.length,attributes:{at:[A,4],st:[B,4]},vars:'attribute vec4 at,st;',move:`v.y=1.-v.y;vec2 q=position.xy;float r=length(q)*2.;float h=.045*r*r*(.6+sin(atan(q.y,q.x)*5.+st.y))+.006*sin(t*.9+st.y+q.x*6.);float c=cos(st.x),s=sin(st.x);p=vec3(q.x*c-q.y*s,h*.8,-(q.x*s+q.y*c));n=normalize(vec3(-p.x*.35,1.,-p.z*.35));P=p*3.+st.y;p=p*at.w+at.xyz;`,
    paint:`uniform sampler2D map;void main(){vec4 x=texture2D(map,v);if(x.a<.4)discard;float w=wash(P,2.);vec3 c=lit(x.rgb*1.04,nrm(),w);gl_FragColor=vec4(c*tint,smoothstep(.4,.7,x.a)*alpha);}`})}
// ---- boat
const WOOD=`vec3 wood(vec2 p){float g=vn(vec2(p.x*3.,p.y*22.))*.5+vn(vec2(p.x*8.,p.y*64.))*.25+vn(p*vec2(1.3,3.))*.5;vec3 c=mix(vec3(.36,.27,.24),vec3(.70,.565,.455),g);c=mix(c,vec3(.84,.74,.63),smoothstep(.60,.85,vn(p*vec2(1.7,3.6)+3.))*.5);c=mix(c,vec3(.66,.36,.22),smoothstep(.66,.9,vn(p*vec2(1.1,5.)+17.))*.35);return c;}`;
export async function boat({t,k,order=3}){const G=await model('boat'),u={t,k,...COMMON(),glow:{value:0},gdir:{value:new THREE.Vector3(0,.1,1)}},o=new THREE.Group();
  const fs=x=>`uniform float glow;uniform vec3 gdir;${WOOD}void main(){vec3 n=nrm();float w=wash(P,3.);${x};float ao=C.r;a*=mix(vec3(.30,.24,.34),vec3(1.),smoothstep(.0,.95,ao));vec3 c=lit(a,n,w);float g=max(0.,dot(n,normalize(gdir)));c+=a*glow*vec3(1.,.74,.42)*(g*.55+pow(1.-abs(dot(n,normalize(eye-V))),3.)*.25)*ao;gl_FragColor=vec4(c*tint,alpha);}`;
  o.add(solid(G.planks,{u,order,clear:true,paint:fs('float f=fract(v.y),id=floor(v.y);vec3 a=wood(vec2(v.x+id*1.7,f*.8+id*3.1))*(.90+.22*h2(vec2(id,3.)));a*=1.-.62*smoothstep(.07,.0,f)-.45*smoothstep(.95,1.,f);float nx=fract(v.x*5.),nail=smoothstep(.05,.03,length(vec2((nx-.5)*.9,(f-.82)*.8)));a=mix(a,vec3(.26,.19,.20),nail*.7)')}),
    solid(G.timber,{u,order:order+.01,paint:fs('vec3 a=wood(v)*1.10;a*=1.-.18*smoothstep(.62,.70,vn(v*vec2(2.,9.)+5.))')}),solid(G.rope,{u,order:order+.02,paint:fs('vec3 a=mix(vec3(.62,.50,.36),vec3(.95,.86,.68),smoothstep(-.5,.8,sin(v.x*6.283*1.2+v.y*5.)))')}));o.u=u;return o}
// ---- Om, cut from a solid piece
export async function omSign({t,k,order=6}){const G=await model('om'),u={t,k,...COMMON(),glow:{value:0},ca:{value:new THREE.Vector3(.46,.19,.45)},cb:{value:new THREE.Vector3(.72,.34,.52)}},o=new THREE.Group();
  o.add(solid(G.om,{u,order,clear:true,line:.012}),solid(G.om,{u,order:order+.001,paint:`uniform float glow;uniform vec3 ca,cb;void main(){vec3 n=nrm(),e=normalize(eye-V);float w=wash(P,3.5);vec3 a=mix(ca,cb,smoothstep(.25,.75,w));float f=abs(dot(n,e));vec3 c=lit(a,n,w)*.98*(.86+.28*w);c+=pow(1.-f,1.8)*vec3(1.,.72,.55)*(.22+.55*glow);c+=pow(max(0.,dot(n,normalize(normalize(sun)+e))),18.)*vec3(1.,.86,.72)*.16;c=mix(c,vec3(1.,.86,.66),glow*.22);gl_FragColor=vec4(c*tint,alpha);}`}));o.u=u;return o}
// ---- peacock: the painting itself, given a rounded body. he breathes and turns his head
export async function peacock({t,k,order=6}){const [G,map]=await Promise.all([model('peacock'),raw('world/peacock.webp')]),u={t,k,...COMMON(),map:{value:map},head:{value:0},nod:{value:0}},o=new THREE.Group();
  o.add(solid(G.bird,{u,order,clear:true,vars:'uniform float head,nod;',move:`P=vec3(p.xy*9.,1.);float b=smoothstep(.10,.25,p.x)*smoothstep(.16,.30,p.y);p.z*=1.+.05*b*sin(t*1.7);float h=smoothstep(.40,.56,p.y)*smoothstep(.34,.40,p.x),a=head*h;vec2 c0=vec2(.435,0.);vec2 q=vec2(p.x-c0.x,p.z);p.x=c0.x+q.x*cos(a)+q.y*sin(a);p.z=-q.x*sin(a)+q.y*cos(a);n=vec3(n.x*cos(a)+n.z*sin(a),n.y,-n.x*sin(a)+n.z*cos(a));p.y+=nod*h*.012;`,
    paint:`uniform sampler2D map;void main(){vec4 x=texture2D(map,v);if(x.a<.30)discard;vec3 n=nrm();float w=wash(P,1.);float s=dot(n,normalize(sun));vec3 c=x.rgb*mix(dusk,day,k)*(.74+.26*bands(.5+.5*s,w));c+=pow(1.-abs(dot(n,normalize(eye-V))),3.)*x.rgb*.12;gl_FragColor=vec4(c*tint,x.a*alpha);}`}));o.u=u;return o}
