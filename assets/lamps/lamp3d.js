// The clay lamp as a real 3D object. Shaped in Blender, painted with the brushwork of the poster.
import {THREE,texture} from '../ar.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {NOISE} from '../world.js';
export const TIP=new THREE.Vector3(1.13,1.10,0), RIM=.93;
export async function lampModel(){
  const [g,clay,light]=await Promise.all([new GLTFLoader().loadAsync(new URL('./lamp.glb',import.meta.url).href),texture('lamps/clay.jpg'),texture('lamps/light.jpg')]);
  for(const t of[clay,light]){t.wrapS=THREE.RepeatWrapping;t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true}clay.anisotropy=8;
  const geo={};g.scene.traverse(m=>{if(m.isMesh)geo[m.name]=m.geometry});
  const VS=`varying vec2 v;varying vec3 N,V,P;uniform float fat;void main(){v=uv;P=position;vec3 p=position+normal*fat*(.7+.6*sin(position.x*7.+position.z*9.)*sin(position.y*11.));N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);V=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const HEAD=`varying vec2 v;varying vec3 N,V,P;uniform sampler2D clay,light;uniform float t,k,lit,alpha,seed;uniform vec3 tint,eye;${NOISE}
    float flick(){return 1.+.10*sin(t*3.1+seed)+.05*sin(t*7.7+seed*2.)+.03*sin(t*13.+seed);}
    float bands(float x,float n){float q=x*4.5+(n-.5)*1.1;return mix(x,(floor(q)+smoothstep(.0,.22,fract(q)))/4.5,.55);}`;
  const BOWL=HEAD+`void main(){vec3 n=normalize(N),e=normalize(eye-V);if(dot(n,e)<0.)n=-n;vec3 a=texture2D(clay,v).rgb;a=mix(vec3(dot(a,vec3(.35,.5,.15))),a,.80)*vec3(.97,1.02,1.06);vec2 l=texture2D(light,v).rg;float ns=vn(v*vec2(26.,18.))*.6+vn(v*vec2(70.,50.))*.4;
    float sky=.5+.5*n.y,side=.5+.5*dot(n,normalize(vec3(-.45,.35,.6)));float amb=bands(.42+.34*sky+.30*side,ns)*mix(.62,1.,l.r);
    vec3 c=a*amb*mix(vec3(.60,.56,.80),vec3(1.10,1.06,1.02),k);
    vec3 f=vec3(${TIP.x},${(TIP.y+.28).toFixed(2)},0.);float d=length(f-P),near=1./(1.+d*d*1.5);float fl=(l.g*1.10+near*.17)*lit*flick();fl=bands(fl,ns);
    c+=a*fl*mix(vec3(1.75,1.10,.52),vec3(.70,.50,.30),k);c+=vec3(1.,.46,.14)*pow(near,2.2)*lit*.24*flick()*(1.-k*.5);
    float rim=pow(1.-max(0.,dot(n,e)),3.);c+=rim*mix(vec3(.26,.18,.40),vec3(.30,.26,.22),k)*.55*a.r;
    gl_FragColor=vec4(c*tint,alpha);}`;
  const OIL=HEAD+`void main(){vec3 e=normalize(eye-V);vec2 p=P.xz;float w1=vn(p*6.+t*.18)-.5,w2=vn(p*13.-t*.22)-.5;vec3 n=normalize(vec3(w1*.10+w2*.05,1.,w2*.10));
    float r=length(p);vec3 a=mix(vec3(.93,.62,.20),vec3(.50,.22,.07),smoothstep(.15,.86,r+(vn(p*4.+3.)-.5)*.5));a=mix(a,vec3(.99,.82,.44),smoothstep(.60,.72,vn(p*vec2(3.,5.)+8.))*.45);
    vec3 c=a*mix(vec3(.58,.48,.66),vec3(1.1,1.02,.92),k);vec3 f=vec3(${TIP.x},${(TIP.y+.30).toFixed(2)},0.)-P;float d=length(f);c+=a*lit*flick()*mix(vec3(1.5,.9,.4),vec3(.6,.42,.24),k)/(1.+d*d*1.1);
    vec3 eo=normalize(e*mat3(1.));vec3 h=normalize(normalize((modelF*vec4(f,0.)).xyz)+eo);float s=pow(max(0.,dot(n,h)),90.);c+=vec3(1.,.86,.55)*s*lit*1.5*flick();
    float fr=pow(1.-max(0.,dot(n,e)),4.);c+=fr*mix(vec3(.34,.26,.52),vec3(.85,.80,.78),k)*.5;c*=mix(1.,.55,smoothstep(.80,.90,r)*step(P.x,.8));gl_FragColor=vec4(c*tint,alpha);}`.replace('void main','uniform mat4 modelF;void main');
  const WICK=HEAD+`void main(){float y=1.-v.y,s=.5+.5*sin((v.x*3.+y*30.)*6.283);vec3 a=mix(vec3(.80,.70,.52),vec3(.99,.95,.84),s);a=mix(a,vec3(.88,.66,.30),smoothstep(.55,.2,y)*.55);a=mix(a,vec3(.10,.08,.10),smoothstep(.84,.92,y+(vn(v*vec2(9.,40.))-.5)*.08));
    vec3 n=normalize(N);float sh=.80+.28*(.5+.5*n.y);vec3 c=a*sh*mix(vec3(.62,.55,.80),vec3(1.12,1.06,1.),k);c+=a*lit*flick()*vec3(1.3,.8,.36)*smoothstep(.2,1.,y)*(1.-k*.5);c+=vec3(1.,.36,.08)*smoothstep(.93,1.,y)*lit*(.8+.4*sin(t*5.+seed));gl_FragColor=vec4(c*tint,alpha);}`;
  const LINE=HEAD+`void main(){float n=vn(P.xy*9.+P.z*7.+seed);vec3 c=mix(vec3(.20,.11,.12),vec3(.34,.20,.14),n)*mix(vec3(.75,.70,1.),vec3(1.),k);c+=lit*vec3(.25,.12,.03);gl_FragColor=vec4(c*tint,alpha*(.55+.45*smoothstep(.25,.5,n)));}`;
  return({k,t,seed=Math.random()*40,alpha=1,mirror=false,order=4})=>{
    const u={t,k,lit:{value:0},alpha:{value:alpha},seed:{value:seed},tint:{value:new THREE.Color(1,1,1)},eye:{value:new THREE.Vector3()},clay:{value:clay},light:{value:light},modelF:{value:new THREE.Matrix4()}};if(mirror)u.tint.value.setRGB(.62,.58,.74);
    const o=new THREE.Group(),mk=(ge,fs,fat,side,ord)=>{const m=new THREE.Mesh(ge,new THREE.ShaderMaterial({uniforms:{...u,fat:{value:fat}},vertexShader:VS,fragmentShader:fs,side,transparent:true,depthTest:true,depthWrite:true}));m.renderOrder=ord;m.frustumCulled=false;o.add(m);return m};
    const D=THREE.DoubleSide,first=mk(geo.bowl,LINE,.016,mirror?THREE.FrontSide:THREE.BackSide,order);mk(geo.bowl,BOWL,0,D,order+.001);mk(geo.oil,OIL,0,D,order+.002);if(!mirror)mk(geo.wick,LINE,.004,THREE.BackSide,order+.003);mk(geo.wick,WICK,0,D,order+.004);
    first.onBeforeRender=(r,s,c)=>{r.clearDepth();u.eye.value.setFromMatrixPosition(c.matrixWorld);u.modelF.value.copy(first.matrixWorld)};
    o.u=u;return o};
}
