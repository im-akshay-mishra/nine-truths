// Entrance: look up, and the peacock opens his tail across the whole sky.
import {THREE,clamp,ease} from '../ar.js';
import {door} from '../door.js';
import {skyAndWater,crowd,cut,mirror,drift,pic,story,dirOf,toward,rng,quad,BOARD,NOISE,EYE} from '../world.js';
import {peacock} from '../solid.js';
async function garden(api){
  const [env,bird,petals]=await Promise.all([skyAndWater('world/welcome_a.jpg','world/welcome_b.jpg',{shade:[[.86,.92,.90],[.80,.92,.88]],deep:[[.60,.76,.74],[.24,.52,.52]],glint:[[.10,.10,.06],[.16,.12,.05]]}),pic('peacock.webp'),pic('petals.webp')]);
  const o=new THREE.Group();o.add(env.mesh);const T={t:env.u.t};
  const at=new THREE.Vector3(-.35,-EYE,-4.6),W=3.1,H=W*632/1033,C=new THREE.Vector3(.12,-EYE+1.12,-4.75);
  // the tail: rows of painted feathers, each a hand's width wide and as long as the row allows
  const rows=[[27,6.6,104],[24,5.5,100],[21,4.4,94],[17,3.35,86],[13,2.4,74]],n=rows.reduce((a,r)=>a+r[0],0),pos=new Float32Array(n*4),inf=new Float32Array(n*4),R=rng(5);let i=0;
  rows.forEach(([c,l,sp],ri)=>{for(let j=0;j<c;j++,i++){const a=((j+.5)/c*2-1)*sp*Math.PI/180;pos.set([a,l*(.96+R()*.07),.5+.06*ri,ri],i*4);inf.set([R()*40,Math.abs(a)/1.85,R(),ri/5],i*4)}});
  const U={...T,open:{value:0},shine:{value:0},C:{value:C}};
  const featherPaint=`${NOISE}
    vec4 feather(vec2 p,float len,float seed,float sh){ // p in metres: x across, y from the root
      float y=p.y/len,x=p.x,e=len-.40;vec2 q=vec2(x,p.y-e);
      float barb=.5+.5*sin((p.y*1.0-abs(x)*1.6)*46.+vn(vec2(p.y*5.,seed))*5.);
      float w=mix(.05,.21,smoothstep(0.,.85,y))*(.80+.20*vn(vec2(p.y*9.+seed,1.)))+.02*barb;
      float side=smoothstep(w,w*.35,abs(x))*(.32+.5*barb)*smoothstep(0.,.12,y)*step(p.y,e+.05);
      vec3 c=mix(vec3(.18,.47,.42),vec3(.46,.66,.36),vn(vec2(p.y*2.3+seed,x*7.)));c=mix(c,vec3(.80,.72,.36),.28*barb);
      float d=length(q*vec2(1.18,.92+.18*step(0.,q.y))),wob=.016*vn(q*18.+seed);d+=wob;
      float fr=smoothstep(.285,.20,d+.05*(.5+.5*sin(atan(q.y,q.x)*34.+seed))*smoothstep(.12,.28,d));
      vec3 eye=mix(vec3(.38,.56,.36),vec3(.68,.66,.40),smoothstep(.24,.19,d));eye=mix(eye,vec3(.80,.55,.32),smoothstep(.178,.166,d));eye=mix(eye,vec3(.20,.62,.64),smoothstep(.122,.110,d));
      float heart=length((q-vec2(0.,-.012))*vec2(1.,1.12))+.022*smoothstep(.03,0.,abs(q.x))*step(0.,-q.y+.03)*2.;eye=mix(eye,vec3(.11,.17,.46),smoothstep(.076,.064,heart));
      eye*=.90+.18*vn(q*26.+seed);eye+=sh*vec3(.07,.06,.02);
      float stem=smoothstep(.013,.006,abs(x))*step(p.y,e-.05);
      float a=max(side,fr);c=mix(c,eye,fr);c=mix(c,vec3(.90,.86,.68),stem*.8);a=max(a,stem*.8);
      return vec4(c+sh*.05,a);}`;
  const fan=crowd({count:n,geometry:quad,order:4,uniforms:U,attributes:{pos:[pos,4],inf:[inf,4]},
    vertex:`attribute vec4 pos,inf;uniform float t,open;uniform vec3 C;varying vec2 v;varying float Ln,A;varying vec4 I;void main(){I=inf;Ln=pos.y;float o=smoothstep(0.,1.,clamp(open*1.5-inf.y*.45-pos.w*.03,0.,1.));float grow=smoothstep(0.,.55,open*1.25-pos.w*.04);A=smoothstep(.0,.12,open);
      v=vec2(position.x*.66,(position.y+.5)*pos.y);float a=mix(-1.75,pos.x,o)+.012*sin(t*1.1+pos.x*6.+pos.w)*o;float L=v.y*mix(.42,1.,grow);vec2 p=vec2(v.x*cos(a)+L*sin(a),-v.x*sin(a)+L*cos(a));vec3 b=C+vec3(p,0.);b.z+=dot(p,p)*.046*o-pos.w*.01;gl_Position=projectionMatrix*modelViewMatrix*vec4(b,1.);}`,
    fragment:`varying vec2 v;varying float Ln,A;varying vec4 I;uniform float t,shine;${featherPaint}void main(){vec4 f=feather(v,Ln,I.x,shine*(.5+.5*sin(t*1.6-Ln*1.1+I.y*3.)));gl_FragColor=vec4(f.rgb*mix(.86,1.04,1.-I.w),f.a*A);}`});
  // loose feathers floating everywhere else
  const M=40,fp=new Float32Array(M*4),fi=new Float32Array(M*4),lit=new Float32Array(M),F=[];for(let k=0;k<M;k++){const a=.62+(k/M)*(6.283-1.24)+R()*.1,r=2.4+R()*5,y=-.7+R()*3.4;F.push({v:new THREE.Vector3(Math.sin(a)*r,y,-Math.cos(a)*r),on:0,want:0});fp.set([Math.sin(a)*r,y,-Math.cos(a)*r,.75+R()*.4],k*4);fi.set([R()*40,R()<.5?-1:1,R(),R()],k*4)}
  const loose=crowd({count:M,geometry:quad,order:5,uniforms:{...U,show:{value:0}},attributes:{pos:[fp,4],inf:[fi,4],lit:[lit,1]},
    vertex:`attribute vec4 pos,inf;attribute float lit;uniform float t;varying vec2 v;varying float L;varying vec4 I;${BOARD}void main(){I=inf;L=lit;v=vec2(position.x*.66,(position.y+.5)*1.15);vec3 b=pos.xyz+vec3(.2*sin(t*.3+inf.x),.18*sin(t*.45+inf.x*2.),.2*cos(t*.27+inf.x));float w=.45+.55*abs(cos(t*.25*inf.y+inf.x));w=mix(w,1.,lit);gl_Position=projectionMatrix*modelViewMatrix*vec4(face(b,vec2(position.x*.66*w,position.y*1.15)*pos.w*(1.+.35*lit),inf.y*(.7+.35*sin(t*.35+inf.x))),1.);}`,
    fragment:`varying vec2 v;varying float L;varying vec4 I;uniform float t,show;${featherPaint}void main(){vec4 f=feather(v,1.15,I.x,L*(.7+.3*sin(t*3.)));gl_FragColor=vec4(mix(f.rgb*.92+.05,f.rgb+.06,L),f.a*show*mix(.62,1.,L));}`});
  const fall=drift(petals,{count:120,cells:[1,2,3,5,2],uniforms:T,size:[.05,.10]});
  const pk=await peacock({t:T.t,k:{value:1},order:6}),stand=new THREE.Group();stand.position.copy(at);stand.lookAt(0,at.y,0);pk.scale.setScalar(W);stand.add(pk);o.add(mirror(bird,{w:W,h:H,at,t:T.t}),fan,loose,stand,fall);
  const s=story();let open=0,got=0,last=0,aim=null,step=0;
  return{object:o,get aim(){return aim},get debug(){return s.state},
    start(){open=got=0;env.u.k.value=0;U.shine.value=0;loose.material.uniforms.show.value=0;fall.material.uniforms.show.value=0;F.forEach(f=>{f.on=f.want=0});aim=dirOf(0,.02);api.sound.bed('wind',.06);s.go('meet')},
    update(dt,t,{dir,look}){s.st+=dt;T.t.value=t;fall.material.uniforms.show.value=clamp(t/6);
      if(s.is('meet')){s.once('a',3.4,()=>api.line('Welcome.'));s.once('b',6.6,()=>{api.line('');api.hint('Now slowly look up');aim=dirOf(0,.62);s.go('up')})}
      if(s.is('up')){const want=Math.max(open,clamp((dir.y-.02)/.42),clamp((s.st-9)/7));const o0=open;open+=clamp(want-open,0,dt*.34);if(Math.floor(open*8)>Math.floor(o0*8))api.sound.bell([0,2,4,5,7,8,9,10][step++%8],.10);
        if(open>.97){s.go('wide');aim=null;api.hint('')}}
      if(s.is('wide')){open=Math.min(1,open+dt*.3);U.shine.value+=(1-U.shine.value)*dt*.6;loose.material.uniforms.show.value=clamp((s.st-2)/3);s.once('l',1.2,()=>api.line('A new life is on its way to us.'));s.once('m',7,()=>{api.line('');api.hint('Turn around. Catch the feathers with your eyes.');aim=dirOf(2.6,.1)});
        s.once('n',10.5,()=>aim=null);s.once('h',13,()=>api.hint(''));if(s.st>7)F.forEach((f,k)=>{if(!f.want&&toward(dir,f.v)>.965){f.want=1;got++;if(t-last>.12){last=t;api.sound.bell([4,5,7,8,9,10,12][got%7],.09)}}});
        s.once('w',22,()=>api.line('Walk slowly. Read with your heart.'));s.once('x',29,()=>api.line('Notice what awakens in you.'));s.once('y',35,()=>{api.line('');api.again('Return to the painting',()=>api.leave())})}
      let ch=0;F.forEach((f,k)=>{if(f.on<f.want){f.on=Math.min(1,f.on+dt*1.4);lit[k]=ease(f.on);ch=1}});if(ch||s.st<.1)loose.geometry.attributes.lit.needsUpdate=true;if(s.st<.1&&s.is('meet'))lit.fill(0);
      pk.rotation.y=.16*Math.sin(t*.33)+.10*ease(open)*Math.sin(t*.8);pk.u.head.value=-.55*Math.max(0,Math.sin(t*.5))+.35*Math.max(0,Math.sin(t*.5+2.6));pk.u.nod.value=Math.sin(t*1.3);U.open.value=ease(open);env.u.k.value+=((open*.95)-env.u.k.value)*dt*.8;}};
}
door({name:'welcome',title:'Nine truths for a new life',hot:[1060,2085],hint:'Touch the peacock',colour:'#4FB3AE',paper:[71,1758,1198,2486],emblem:async c=>{const f=await peacock(c);f.children[0].position.y=-.306;return{object:f,size:.6175,at:[634,2122],pose:(o,t)=>{o.rotation.set(0,.30*Math.sin(t*.5),0);f.u.head.value=-.5*Math.sin(t*.8);f.u.nod.value=Math.sin(t*1.3)}}},world:garden});
