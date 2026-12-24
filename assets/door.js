// Every painting is a doorway: light gathers at one point, the guest touches it, and its world opens.
import {THREE,experience,texture,picture,ease,clamp,ux,uy,ASPECT} from './ar.js';
const WHITE=new THREE.Color(1,1,1);
export function door({name,title,hot,hint,colour='#F2B35A',centre=-.3,world,intro,marks,emblem,paper}){
  const C=new THREE.Color(colour).convertLinearToSRGB();
  async function build(api){
    const o=new THREE.Group();o.visible=false;const plate=picture(await texture(`${name}/poster.jpg`),1,ASPECT,0,0);o.add(plate);
    const H=new THREE.Vector3(ux(hot[0]),uy(hot[1]),.004);
    const glow=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:{value:0},on:{value:0},go:{value:0},c:{value:new THREE.Vector3(C.r,C.g,C.b)}},
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float t,on,go;uniform vec3 c;void main(){float an=atan(v.y,v.x),r=length(v)*(1.+.05*sin(an*5.+t*.7)+.03*sin(an*9.-t));float a=0.;
        for(int i=0;i<3;i++){float p=fract(t*.22+float(i)/3.),R=.05+p*.42;a+=(exp(-pow((r-R)/(.006+.012*p),2.))*.8+smoothstep(R,R-.10,r)*step(r,R)*.10)*(1.-p)*smoothstep(0.,.12,p);}
        a+=exp(-r*r*90.)*.55*(.8+.2*sin(t*2.4));float R2=go*1.1;a=mix(a,smoothstep(R2,R2-.12,r)*.9,step(.001,go));vec3 q=mix(c,vec3(1.,.98,.92),exp(-r*r*40.)*.7+go*.3);gl_FragColor=vec4(q,clamp(a,0.,1.)*on*smoothstep(1.,.85,length(v)));}`}));
    glow.position.copy(H);glow.renderOrder=2;o.add(glow);
    const N=46,g=new THREE.BufferGeometry(),p=new Float32Array(N*3),q=new Float32Array(N*3);for(let i=0;i<N;i++){const a=i*2.4,r=.03+.33*Math.sqrt((i+.5)/N);p.set([H.x+Math.cos(a)*r,H.y+Math.sin(a)*r*.7,0],i*3);q.set([i*.73%1,.6+(i*.37%1)*.9,i*1.7],i*3)}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(q,3));
    const motes=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:glow.material.uniforms,
      vertexShader:'attribute vec3 s;uniform float t,on;varying float A;void main(){float k=fract(t*.12*s.y+s.x);vec3 p=position;p.z+=k*.55;p.y+=k*.12+.02*sin(t+s.z);p.x+=.03*sin(t*.8+s.z);A=on*smoothstep(0.,.15,k)*smoothstep(1.,.6,k);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float u=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(projectionMatrix[1][1]*u/-m.z*9.*s.y,3.,26.);}',
      fragmentShader:'uniform vec3 c;varying float A;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(c,vec3(1.,.99,.94),.45),smoothstep(1.,.2,r)*A*.9);}'}));motes.renderOrder=3;motes.frustumCulled=false;o.add(motes);
    const K={value:1},TT={value:0},hold=new THREE.Group();let em=null,up=0;hold.visible=false;let sheet=null;if(paper)texture(`${name}/paper.webp`).then(m=>{const [a,b,c,d]=paper;sheet=picture(m,ux(c)-ux(a),uy(b)-uy(d));sheet.position.set((ux(a)+ux(c))/2,(uy(b)+uy(d))/2,.002);sheet.renderOrder=1;sheet.material.opacity=0;o.add(sheet)}).catch(()=>{});o.add(hold);if(emblem)emblem({t:TT,k:K,order:4}).then(e=>{em=e;hold.add(e.object);if(e.at)e.home=new THREE.Vector3(ux(e.at[0]),uy(e.at[1]),.004)}).catch(e=>console.log('no model',e.message));
    let state='',st=0,f={},live=0,screen=true;const U=glow.material.uniforms,v=new THREE.Vector3(),go=s=>{state=s;st=0;f={}},once=(k,t,fn)=>{if(st>=t&&!f[k]){f[k]=1;fn()}},say=s=>{api.before=s;api.hint(s)};
    return{object:o,plate,tint:c=>plate.material.color.copy(c),centre,anchored:()=>true,get focus(){return state==='open'?1:.72},
      start(mode){screen=mode!=='ar';U.on.value=0;U.go.value=0;api.line('');api.again();go('wake')},
      tap(){if(state==='wait'){say('');api.sound.bell(4,.14);go('open')}},
      update(dt,time,{cam}){st+=dt;live+=dt;U.t.value=live;plate.material.opacity=screen?ease(state==='wake'?st/1.2:1):0;TT.value=live;
        if(em){up+=((state==='wait'||state==='open'||(state==='wake'&&st>1.2)?1:0)-up)*Math.min(1,dt*1.5);if(sheet){sheet.material.opacity=ease(up*2.2);sheet.material.color.copy(plate.material.color)}const go=state==='open'?ease(st/1.6):0,h=em.home||H;hold.visible=up>.01;hold.position.set(h.x,h.y+.02*up+.008*Math.sin(live*1.1)*up,h.z+.05+.16*up+.25*go);hold.scale.setScalar(em.size*(.55+.45*up)*(1+.35*go));em.pose(hold,live,up);const u=em.object.u;u.alpha.value=ease(up*1.6);u.tint.value.copy(plate.material.color).convertLinearToSRGB().lerp(WHITE,.12)}
        if(state==='wake'){U.on.value=ease((st-.4)/1.6);once('b',.7,()=>api.sound.bell(0,.1));once('w',2.2,()=>{say(hint);go('wait')})}
        if(state==='wait'){U.on.value=1;once('auto',16,()=>this.tap())}
        if(state==='open'){U.go.value=ease(st/1.5);once('d',.9,async()=>{o.updateWorldMatrix(true,false);v.copy(H).applyMatrix4(o.matrixWorld).project(cam);const ok=await api.transport([clamp(v.x*.5+.5),clamp(.5-v.y*.5)]);if(!ok){api.hint('This world could not open. Please check your connection and try again.');go('wake')}})}
      }};
  }
  experience({title,intro:intro||'Stand in front of the painting and hold the whole poster in view. Turn your sound on, then step inside.',poster:`${name}/poster.jpg`,target:`${name}/target.mind`,build,world,marks});
}
