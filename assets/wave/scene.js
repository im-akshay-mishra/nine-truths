// You are That: let the names dissolve, and the waves become the ocean.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,lights,words,story,dirOf,toward,rng,NOISE,EYE} from '../world.js';
async function ocean(api){
  const env=await skyAndWater('world/wave_a.jpg','world/wave_b.jpg',{shade:[[.62,.80,.86],[.86,.97,.95]],deep:[[.08,.28,.38],[.38,.72,.74]],glint:[[.12,.16,.16],[.16,.13,.09]]});
  try{await document.fonts.load('96px Fondamento')}catch(e){}
  const o=new THREE.Group();o.add(env.mesh);const U={t:env.u.t,calm:{value:0},k:env.u.k};
  // rings of painted waves all around, each a sheet of wet colour with a white paper crest
  const radii=[30,24,19,15,11.8,9.2,7.1,5.4,4.0];radii.forEach((r,i)=>{const S=220,g=new THREE.BufferGeometry(),p=[],u=[],ix=[];for(let j=0;j<=S;j++){const a=j/S*Math.PI*2;for(let y=0;y<2;y++){p.push(Math.sin(a)*r,0,-Math.cos(a)*r);u.push(j/S,y)}if(j<S){const b=j*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false,uniforms:{...U,r:{value:r},id:{value:i}},
      vertexShader:`uniform float t,calm,r,id;varying vec2 v;varying float h,ay;varying vec2 w;
        float crest(float a,float s){float d=mod(id,2.)*2.-1.;float x=a*floor(3.+r*.55)+d*t*(.42-.008*r)+id*1.7;float b=a*floor(2.+r*.3)-d*t*.21+id*3.1;float z=.5+.5*sin(x);return pow(z,2.7)*.78+.28*(.5+.5*sin(b));}
        void main(){v=uv;float a=uv.x*6.2831853;float storm=1.-calm;float H=(.34+.140*r)*storm*(.55+.45*sin(t*.33+id*1.3+a));H=max(H,.0);h=crest(a,1.)*H;float e=.02;float hn=crest(a+e,1.)*H;vec3 b=position;float lean=(hn-h)*uv.y*1.4;ay=mix(-.55,h,uv.y);b.y=-${EYE}+ay;vec2 tn=normalize(vec2(-b.z,b.x));b.x+=tn.x*lean;b.z+=tn.y*lean;w=vec2(a*r,ay);gl_Position=projectionMatrix*modelViewMatrix*vec4(b,1.);}`,
      fragmentShader:`uniform float t,calm,r,id,k;varying vec2 v,w;varying float h,ay;${NOISE}void main(){float up=h-ay;float hz=clamp((r-4.)/26.,0.,1.);
        float n=vn(vec2(w.x*.8,w.y*2.2)+id*7.)*.6+vn(vec2(w.x*2.6,w.y*7.)+id*3.)*.4;
        vec3 deep=mix(vec3(.06,.27,.38),vec3(.16,.50,.58),n),lightc=mix(vec3(.36,.72,.70),vec3(.62,.86,.78),n);vec3 c=mix(lightc,deep,smoothstep(0.,.9+.3*h,up+n*.35));
        c=mix(c,mix(vec3(.52,.72,.76),vec3(.92,.90,.82),k),hz*.55);
        float wash=fract((up*2.1+n*1.1));c*=1.-.13*smoothstep(.12,0.,wash);
        float f=smoothstep(.12+.34*n*n*(1.+h*.6),.015,up)*smoothstep(.10,.45,h);c=mix(c,vec3(.98,.99,.96),f*(.65+.35*step(.32,vn(vec2(w.x*9.,up*40.)))));
        float drip=step(.60,vn(vec2(w.x*5.,w.y*1.2+id)))*smoothstep(.5,.1,up)*smoothstep(.2,.6,h);c=mix(c,vec3(.93,.98,.95),drip*.22);
        float a=smoothstep(.0,.03,up)*smoothstep(-.55,-.12,ay)*mix(.94,.80,hz)*smoothstep(1.,.80,calm);gl_FragColor=vec4(c,a);}`}));m.renderOrder=-3+i*.1;m.frustumCulled=false;o.add(m)});
  const names=['I am my name','I am my body','I am my thoughts','I am this','This is mine'],L=names.map((w,i)=>{const d=dirOf(i*Math.PI*2/5+(i?0:0),.10+(i%2)*.07).multiplyScalar(4.6);const m=words(w,{size:.72,at:d});o.add(m);return{m,d,look:0,gone:0,want:0}});
  // drops that rise when a name lets go
  const N=260,R=rng(4),p=new Float32Array(N*4),q=new Float32Array(N*4);for(let i=0;i<N;i++){const a=R()*6.283,r=2+R()*12;p.set([Math.sin(a)*r,-EYE+R()*5,-Math.cos(a)*r,.16+R()*.3],i*4);q.set([R()*40,0,.7*R(),R()*2],i*4)}const lit=new Float32Array(N),sp=lights({count:N,pos:p,info:q,lit,uniforms:{t:U.t},order:3,vertexBody:'b.y+=.25*sin(t*.5+inf.x);'});o.add(sp);
  const s=story();let aim=null,done=0,sea=null,calm=0;
  return{object:o,get aim(){return aim},get debug(){return s.state+done},
    start(){done=0;calm=0;lit.fill(0);sp.geometry.attributes.lit.needsUpdate=true;L.forEach(l=>{l.look=l.gone=l.want=0;l.m.visible=true;l.m.material.uniforms.gone.value=0;l.m.material.uniforms.o.value=0});env.u.k.value=0;U.calm.value=0;env.u.rough.value=1;sea=api.sound.bed('sea',.34);s.go('in')},
    update(dt,t,{dir}){s.st+=dt;U.t.value=t;L.forEach((l,i)=>{const u=l.m.material.uniforms;u.o.value=Math.min(1,u.o.value+(s.st>4||!s.is('in')?dt*.6:0));l.m.position.y=l.d.y+.10*Math.sin(t*.7+i*2);if(l.want){l.gone=Math.min(1,l.gone+dt*.42);u.gone.value=l.gone;if(l.gone>=1)l.m.visible=false}});
      if(s.is('in')){s.once('a',3.4,()=>api.line('Let the labels go, one by one.'));s.once('b',8,()=>{api.line('');api.hint('Look at a name until it dissolves');s.go('names')})}
      if(s.is('names')){let best=null,bc=-2;L.forEach((l,i)=>{if(l.want)return;const c=toward(dir,l.d);if(c>bc){bc=c;best=l}l.look=c>.955?l.look+dt:Math.max(0,l.look-dt);if(l.look>1.5||(s.st>50+i*4)){l.want=1;done++;s.st=Math.min(s.st,40);api.sound.bell(done+2,.13);api.sound.bell(done+4,.08,.25);if(done===1)api.hint('')}});aim=best?best.d:null;
        if(done===2)s.once('m',0,()=>{api.line('Who has been watching all along?');s.f.t=t});if(s.f.t&&t-s.f.t>6)s.once('n',0,()=>api.line(''));
        if(done>=5){aim=null;s.go('still')}}
      const goal=s.is('still')?1:done*.13;calm+=(goal-calm)*dt*(s.is('still')?.42:.5);if(s.is('still')&&s.st>9)calm=Math.min(1,calm+dt*.05);U.calm.value=calm;env.u.rough.value=1-.72*calm;env.u.k.value=clamp(calm*1.02);env.u.sun.value+=((s.is('still')?.85*ease((s.st-5)/8):0)-env.u.sun.value)*dt;sea&&s.once('sea'+done,0,()=>sea.set(.34*(1-done*.14)));
      if(s.is('still')){s.once('s',.5,()=>{const h=Math.hypot(dir.x,dir.z)||1;env.u.sdir.value.set(dir.x/h,.09,dir.z/h).normalize();api.hint('');sea.set(.06,3);api.sound.sing('a',6,.10)});s.once('a',2.5,()=>api.line('You thought you were a wave.'));s.once('b',10,()=>{api.line('You are the ocean.');api.sound.sing('m',7,.14);[0,4,7,9].forEach((n,i)=>api.sound.bell(n,.12,i*.3))});
        const w=ease((s.st-7)/6);if(w<1.01&&s.st>7&&s.st<14){lit.fill(w*.9);sp.geometry.attributes.lit.needsUpdate=true}s.once('y',20,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}
    }};
}
door({name:'wave',title:'You are That',hot:[658,2015],hint:'Touch the wave',colour:'#5FC2B8',world:ocean});
