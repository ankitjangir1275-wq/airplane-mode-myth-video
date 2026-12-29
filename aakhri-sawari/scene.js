// 'Aakhri Sawari': physically based night taxi scene with sculpted people (models/ from model.py).
import * as THREE from 'three';
import ST from './story.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const W=1920,H=1080,V3=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,S=Math.sin;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lp=(a,b,k)=>a+(b-a)*k,pr=(t,a,b)=>cl((t-a)/(b-a)),eio=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const rnd=n=>{let x=S(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,W/H,.05,260);sc.fog=new THREE.Fog('#0c1230',16,100);

// ---- materials
const noiseTex=(n,a,b,rep,f)=>{let c=document.createElement('canvas');c.width=c.height=n;let x=c.getContext('2d'),d=x.createImageData(n,n);for(let i=0;i<n*n;i++){let v=a+(b-a)*rnd(i*.731+n);d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);if(f)f(x,n);let t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.anisotropy=8;return t};
const grain=noiseTex(256,90,165,[3,3]);
const mats={},mat=(c,e=0,ro=.55,me=0)=>mats[c+e+ro+me]??=new THREE.MeshStandardMaterial({color:c,roughness:ro,metalness:me,emissive:c,emissiveIntensity:e});
const paint=c=>mats['p'+c]??=new THREE.MeshPhysicalMaterial({color:c,roughness:.42,metalness:.1,clearcoat:1,clearcoatRoughness:.08});
const leather=c=>mats['l'+c]??=new THREE.MeshStandardMaterial({color:c,roughness:.6,bumpMap:grain,bumpScale:1.2});
function M(g,c,{p=[0,0,0],r=[0,0,0],s=[1,1,1],e=0,to,sh=true}={}){let m=new THREE.Mesh(g,typeof c=='string'?mat(c,e):c);m.position.set(...p);m.rotation.set(...r);m.scale.set(...s);m.castShadow=m.receiveShadow=sh;to?.add(m);return m}
const G=(to,p=[0,0,0])=>{let g=new THREE.Group();g.position.set(...p);to.add(g);return g};
const box=(x,y,z,r=.06)=>new RoundedBoxGeometry(x,y,z,4,Math.min(r,x/2.1,y/2.1,z/2.1)),sph=(r,...a)=>new THREE.SphereGeometry(r,36,26,...a),cyl=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,28);
const leaf=(r,n)=>{let g=new THREE.IcosahedronGeometry(r,14),p=g.attributes.position;for(let i=0;i<p.count;i++){let a=V3(p.getX(i),p.getY(i),p.getZ(i)),k=1+.12*S(a.x*9/r+n)*S(a.y*8/r)*S(a.z*9/r+n)+.09*S(a.x*23/r)*S(a.y*27/r+n)*S(a.z*21/r);p.setXYZ(i,a.x*k,a.y*k,a.z*k)}g.computeVertexNormals();return g};
function label(txt,w,h,bg,fg,px){let c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=px+'px L';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+px*.04);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t})}
// limb between two points, re-aimed every frame
function limb(to,r,c){let m=M(cyl(r,r,1),c,{to});let a=M(sph(r),c,{to}),b=M(sph(r),c,{to});return(p,q)=>{m.position.copy(p).lerp(q,.5);m.scale.y=p.distanceTo(q);m.quaternion.setFromUnitVectors(V3(0,1,0),q.clone().sub(p).normalize());a.position.copy(p);b.position.copy(q)}}

// ---- people: sculpted meshes. Local z = forward, x = the person's left, head half-height 1
const U={};async function load(n){let b=await(await fetch('models/'+n+'.bin')).arrayBuffer(),[v,f]=new Uint32Array(b,0,2),o=8,g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,o,v*3),3));o+=v*12;g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o,v*3),3,true));o+=v*3;
 let c=new Uint8Array(b,o,v*3);o+=v*3;g.setAttribute('color',new THREE.BufferAttribute(c,3,true));g.setAttribute('jaw',new THREE.BufferAttribute(new Uint8Array(b,o,v),1,true));o+=v;o=Math.ceil(o/4)*4;g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,o,f*3),1));return g}
// skin / cloth / hair share vertex colours; skin also gets pores, a soft red terminator and the jaw hinge
function fleshy(kind,u){let m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:{skin:.5,cloth:.92,hair:.42}[kind],metalness:0,...(kind=='skin'?{sheen:.16,sheenRoughness:.5,sheenColor:new THREE.Color('#ff9a70'),specularIntensity:.6}:kind=='cloth'?{sheen:.4,sheenRoughness:.7,sheenColor:new THREE.Color('#8890a0')}:{specularIntensity:.5})});
 m.onBeforeCompile=s=>{s.uniforms.uJaw=u.jaw;s.uniforms.uMouth=u.o;
  s.vertexShader='attribute float jaw;uniform float uJaw,uMouth;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;vO=position;{float a=uJaw*jaw;vec2 q=transformed.yz-vec2(-.12,.0);transformed.yz=vec2(-.12,.0)+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));float m=exp(-pow((position.y+.58)/.2,2.))*smoothstep(.5,.7,position.z);transformed.x*=1.-uMouth*.32*m;transformed.z+=uMouth*.05*m;}`);
  s.fragmentShader='varying vec3 vO;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>\n diffuseColor.rgb=pow(diffuseColor.rgb,vec3(${kind=='skin'?'1.22':'1.1'}));`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n {float k=${kind=='skin'?'120.':kind=='cloth'?'210.':'40.'},e=.006;vec3 q=vO*k;float a=n3(q);vec3 g=vec3(n3(q+vec3(.35,0,0))-a,n3(q+vec3(0,.35,0))-a,n3(q+vec3(0,0,.35))-a);normal=normalize(normal-normalMatrix_*g*${kind=='skin'?'.085':kind=='cloth'?'.2':'.05'});}`)
   .replace('void main() {','uniform mat3 uNM;\n#define normalMatrix_ uNM\nvoid main() {')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n ${kind=='skin'?'{float l=dot(reflectedLight.directDiffuse,vec3(.33));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.11,.025,.008)*smoothstep(0.,.06,l)*(1.-smoothstep(.06,.4,l));}':''}`);s.uniforms.uNM=u.nm};
 m.customProgramCacheKey=()=>kind;return m}
const strandGeo=(()=>{let g=new THREE.ConeGeometry(1,1,4,3,true);g.translate(0,.5,0);let p=g.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i);p.setX(i,p.getX(i)+y*y*.0);p.setZ(i,p.getZ(i))}return g})();
function strands(g,n,len,w,col,dir,seed){let p=g.attributes.position,N=g.attributes.normal,m=new THREE.MeshStandardMaterial({roughness:.38,metalness:.05}),I=new THREE.InstancedMesh(strandGeo,m,n),q=new THREE.Quaternion(),up=V3(0,1,0),M4=new THREE.Matrix4(),C=new THREE.Color();
 for(let i=0;i<n;i++){let k=Math.floor(rnd(i*1.37+seed)*p.count),a=V3(p.getX(k),p.getY(k),p.getZ(k)),nn=V3(N.getX(k),N.getY(k),N.getZ(k)).normalize(),d=dir(a);d.addScaledVector(nn,-d.dot(nn)).normalize().addScaledVector(nn,seed==1?.03+.09*rnd(i+3):.12+.18*rnd(i+seed*3)).add(V3(rnd(i*3+1)-.5,rnd(i*5+2)-.5,rnd(i*7+3)-.5).multiplyScalar(.34)).normalize();q.setFromUnitVectors(up,d);let l=len*(.55+.8*rnd(i*2.1+seed));M4.compose(a.addScaledVector(nn,-.006),q,V3(w,l,w));I.setMatrixAt(i,M4);I.setColorAt(i,C.set(col[Math.floor(rnd(i*9.1)*col.length)]))}
 I.castShadow=false;I.receiveShadow=true;I.frustumCulled=false;return I}
const irisTex=(()=>{let c=document.createElement('canvas');c.width=c.height=512;let x=c.getContext('2d');let g=x.createRadialGradient(256,256,60,256,256,256);g.addColorStop(0,'#f3ece4');g.addColorStop(.55,'#ece0d6');g.addColorStop(1,'#c98f7f');x.fillStyle=g;x.fillRect(0,0,512,512);
 x.fillStyle='#1c0d07';x.beginPath();x.arc(256,256,103,0,7);x.fill();for(let i=0;i<220;i++){let a=i/220*PI*2,l=52+rnd(i)*40;x.strokeStyle=['#6d3a1a','#8a4e24','#4d2611','#a0642f'][i%4];x.lineWidth=2.2;x.beginPath();x.moveTo(256+Math.cos(a)*38,256+S(a)*38);x.lineTo(256+Math.cos(a)*(38+l*.62),256+S(a)*(38+l*.62));x.stroke()}
 x.fillStyle='#050304';x.beginPath();x.arc(256,256,46,0,7);x.fill();let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})();
const eyeGeo=(()=>{let g=new THREE.SphereGeometry(.172,40,30),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){let z=p.getZ(i);u.setXY(i,z>0?.5+p.getX(i)/.36:.02,z>0?.5+p.getY(i)/.36:.02)}return g})();
function person(to,p,n,o){let g=G(to,p);g.rotation.y=PI/2;g.scale.setScalar(.2);let u={jaw:{value:0},o:{value:0},nm:{value:new THREE.Matrix3()}},u0={jaw:{value:0},o:{value:0},nm:{value:new THREE.Matrix3()}},body=G(g),pv=G(g,[0,-.95,-.25]),h=G(pv,[0,.95,.25]),geo=U[n],sk=fleshy('skin',u),hr=fleshy('hair',u),add=(k,m,to)=>{let q=M(geo[k],m,{to});q.frustumCulled=false;return q};
 let hd=add('head',sk,h);hd.onBeforeRender=(r,s,c)=>{u.nm.value.getNormalMatrix(hd.modelViewMatrix)};add('hair',hr,h);if(geo.stache)add('stache',hr,h);add('body',fleshy('cloth',u0),body);let skh=fleshy('skin',u0);let hands=[add('hand0',skh,body),add('hand1',skh,body)];body.children[0].onBeforeRender=()=>u0.nm.value.getNormalMatrix(body.children[0].modelViewMatrix);
 let fur=o.fur;hr.color.set('#777');h.add(strands(geo.hair,o.nh,o.hl,.0062,o.hc,o.comb,1),...(geo.stache?[strands(geo.stache,2600,.085,.0052,fur,a=>V3(Math.sign(a.x)*(.35+Math.abs(a.x)*3),-1,.1),2)]:[]));M(new THREE.TorusGeometry(.235,.034,8,30,PI*.62),mat('#e9dfcd',0,.3),{p:[0,-.527,.475],r:[PI/2,0,PI*.19],s:[1,1,.9],to:h,sh:false});let lidM=new THREE.MeshPhysicalMaterial({color:new THREE.Color(...o.lid),roughness:.55,sheen:.3,sheenColor:new THREE.Color('#ff9a70')}),em=new THREE.MeshPhysicalMaterial({map:irisTex,roughness:.25,clearcoat:1,clearcoatRoughness:.03});
 let ey=[-1,1].map(q=>{let e=G(h,[q*.285,.07,.63]),b=M(eyeGeo,em,{to:e,sh:false});b.receiveShadow=true;let c1=M(sph(.0135),new THREE.MeshBasicMaterial({color:'#ffffff'}),{p:[-.035,.05,.172],s:[1,1.2,.3],to:e,sh:false});
  let up=M(new THREE.SphereGeometry(.186,36,18,0,PI*2,0,PI/2),lidM,{to:e}),lo=M(new THREE.SphereGeometry(.184,36,18,0,PI*2,0,PI/2),lidM,{to:e});let la=M(new THREE.TorusGeometry(.187,.007,6,40,PI),mat('#120b0a',0,.8),{to:up,r:[PI/2,0,0],sh:false});
  let br=M(geo.brow,hr,{to:h,s:[q,1,1]});br.frustumCulled=false;br.add(strands(geo.brow,geo.stache?850:420,geo.stache?.07:.04,geo.stache?.0048:.0036,fur,a=>V3(1,.55-a.x*1.9,.05),4));return{e,b,up,lo,br,q,c1}});
 let wet=new THREE.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.42,roughness:.03,clearcoat:1,specularIntensity:1}),drops=!o.sweat?[]:[[.12,.62],[-.2,.55],[.33,.52],[-.4,.45],[.02,.5],[.5,.3],[-.55,.2],[.24,.72],[-.08,.7],[-.5,-.05],[.56,-.02]].map(([x,y],i)=>{let z=-.12+.88*Math.sqrt(Math.max(.02,1-(x/.75)**2-((y-.33)/.76)**2));if(y<.1)z=.5;return M(sph(.017+.012*rnd(i)),wet,{p:[x,y,z+.006],s:[1,1.35,.55],to:h,sh:false})});
 for(let q of[-1,1]){M(new THREE.CapsuleGeometry(.5,2.3,6,20),mat(o.pant,0,.95),{p:[q*.55,-4.35,1.1],r:[PI/2-.1,0,0],to:body});}
 return{g,h,body,hands,pose(t,a){let bl=((t+(o.id||0))%3.4)<.13?1:0,br=S(t*(a.br||1.6)+(o.id||0));pv.rotation.set((a.pitch||0)+br*.008,a.yaw||0,a.roll||0);body.scale.set(1+br*.006,1,1+br*.014);body.rotation.set(a.lean||0,0,(a.roll||0)*.2);pv.position.z=-.25+(a.lean||0)*-1.2*-1;
  u.jaw.value=(a.talk||0)*.21+(a.o||0)*.2;u.o.value=(a.o||0)+(a.round||0);
  for(let e of ey){let c=Math.max(bl,a.lid||0),w=a.wide||0;e.c1.visible=c<.3;e.b.rotation.set(-(a.ly||0)*.3,(a.lx||0)*.45,0);e.up.rotation.x=lp(-.50-w*.25,.62,c);e.lo.rotation.x=PI-lp(-.60+w*.06,-.42,c)*1;e.br.position.set(0,(a.up||0)*.075-c*.02,0);e.br.rotation.z=0;let k=e.q*(a.brow||0)*-.26;e.br.rotation.z=k;e.br.position.y+=(a.brow||0)*.075;}
 }}}

// ---- taxi, facing +x
const taxi=G(sc),Bk=paint('#0b0b0e'),Ye=paint('#f0a400');
const ext=(sh,d,bv,m,p)=>{let g=new THREE.ExtrudeGeometry(sh,{depth:d-2*bv,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelSegments:5,curveSegments:28});g.translate(0,0,-d/2+bv);return M(g,m,{p,to:taxi})};
const chrome=mats.chrome=new THREE.MeshStandardMaterial({color:'#c9ccd2',metalness:1,roughness:.16});
{let b=new THREE.Shape();b.moveTo(-2.2,.44);b.lineTo(-1.9,.44);b.absarc(-1.42,.42,.47,PI,0,true);b.lineTo(.93,.44);b.absarc(1.4,.42,.47,PI,0,true);b.lineTo(2.16,.44);b.bezierCurveTo(2.28,.6,2.26,.86,2.1,.93);b.bezierCurveTo(1.7,1.02,1.3,1.03,.95,1.02);b.lineTo(-1.6,1.02);b.bezierCurveTo(-1.9,1.03,-2.12,1.0,-2.22,.9);b.bezierCurveTo(-2.3,.75,-2.28,.55,-2.2,.44);ext(b,1.84,.09,Bk,[0,0,0]);
 let poly=(a,h)=>{h.moveTo(...a[0]);for(let q of a.slice(1))h.lineTo(...q);h.closePath();return h};let c=poly([[1.02,1.04],[.62,2.24],[.5,2.32],[-1.22,2.32],[-1.36,2.24],[-1.8,1.04]],new THREE.Shape());c.holes.push(poly([[.86,1.12],[.5,2.2],[-.3,2.2],[-.3,1.12]],new THREE.Path()),poly([[-.4,1.12],[-.4,2.2],[-1.24,2.2],[-1.6,1.12]],new THREE.Path()));for(let q of[-1,1])ext(c,.07,.016,Ye,[0,0,q*.82]);
 let rf=new THREE.Shape();rf.moveTo(.66,2.24);rf.bezierCurveTo(.5,2.4,.1,2.42,-.36,2.42);rf.bezierCurveTo(-.9,2.42,-1.25,2.4,-1.4,2.24);rf.bezierCurveTo(-1.0,2.32,.2,2.32,.66,2.24);ext(rf,1.72,.03,Ye,[0,0,0]);
 M(box(1.9,.03,1.5,.01),mat('#8b7d68',0,.95),{p:[-.36,2.3,0],to:taxi});
 for(let q of[-1,1]){for(let x of[-.35,.98])M(box(.012,.52,.01,.002),mat('#000000',0,.9),{p:[x,.76,q*.925],to:taxi});for(let x of[-.2,-.95])M(box(.16,.03,.03,.012),chrome,{p:[x,.92,q*.94],to:taxi});M(box(3.9,.022,.012,.004),chrome,{p:[0,.84,q*.925],to:taxi})}
 M(box(.05,.07,1.5,.02),Ye,{p:[.64,2.27,0],to:taxi});for(let i=0;i<5;i++)M(box(.03,.016,.72,.005),chrome,{p:[2.40,.65+i*.042,0],to:taxi});M(box(.04,.24,.76,.02),mat('#050507',0,.6),{p:[2.372,.735,0],to:taxi})}
const glass=new THREE.MeshBasicMaterial({color:'#9fdcff',transparent:true,opacity:.1,side:THREE.DoubleSide,depthWrite:false});
{let w=M(new THREE.PlaneGeometry(1.55,1.1),glass,{p:[.79,1.58,0],to:taxi,o:0,sh:false});w.rotation.set(0,PI/2,0);w.rotation.order='ZYX';w.rotation.z=.3}
M(box(.5,.24,1.5,.1),'#3a3550',{p:[.86,1.02,0],to:taxi});                                   // dashboard
for(let z of[-.4,.4]){M(box(.5,.18,.68,.08),leather('#4a2415'),{p:[-.05,.93,z],to:taxi});M(box(.17,.72,.66,.08),leather('#4a2415'),{p:[-.36,1.24,z],r:[0,0,.12],to:taxi})}
M(box(.52,.18,1.5,.08),leather('#4a2415'),{p:[-1.02,.93,0],to:taxi});M(box(.17,.75,1.5,.08),leather('#4a2415'),{p:[-1.38,1.28,0],r:[0,0,.12],to:taxi});
const wheel=G(taxi,[.385,1.29,.4]);wheel.rotation.set(0,PI/2,0);const wr=G(wheel);wr.rotation.x=.35;M(new THREE.TorusGeometry(.165,.014,14,48),'#17171f',{to:wr,o:.008});M(box(.32,.03,.02,.01),'#17171f',{to:wr,o:0});
for(let x of[1.4,-1.42])for(let q of[-1,1]){let w=G(taxi,[x,.42,q*.86]);w.name='w';M(cyl(.42,.42,.26),'#1a1a24',{r:[PI/2,0,0],to:w,o:.02});M(cyl(.23,.23,.29),chrome,{r:[PI/2,0,0],to:w,o:.01});for(let i=0;i<4;i++)M(box(.34,.05,.31,.01),'#59627f',{r:[0,0,i*PI/4],to:w,o:0})}
const wheels=taxi.children.filter(c=>c.name=='w');
for(let q of[-1,1]){M(new THREE.TorusGeometry(.145,.022,12,36),chrome,{p:[2.375,.74,q*.62],r:[0,PI/2,0],to:taxi});M(sph(.17),'#fff3d0',{p:[2.34,.74,q*.62],s:[.42,.8,.8],to:taxi,e:2.2});M(box(.08,.17,.3,.03),'#ff3d3d',{p:[-2.36,.74,q*.66],to:taxi,e:1.1});M(box(.1,.14,.2,.05),Bk,{p:[.9,1.24,q*.98],to:taxi})}
for(let q of[-1,1])M(box(.13,.11,1.86,.05),chrome,{p:[q*2.40,.46,0],to:taxi});
const late=()=>{const nm=['CHAI STALL','MEDICAL','PAAN','MITHAI','KIRANA','MOBILE','BOOKS'],cs=['#d22b2b','#1f8f63','#7a3f9a','#e6713c','#2b57c9'];for(let[b,q,w,i]of shops){M(new THREE.PlaneGeometry(w*.72,.62),label(nm[i%7],420,74,cs[i%5],'#ffffff',58),{p:[0,2.78,-q*2.56],r:[0,q>0?PI:0,0],to:b,o:0,sh:false});for(let k=-2;k<3;k++)M(box(.06,1.7,.06,.01),'#8a5640',{p:[k*w*.17,1.1,-q*2.62],to:b,o:0});M(box(w*.7,.5,.3,.04),'#8a5640',{p:[0,.5,-q*2.7],to:b,o:.02})} // needs the font
 for(let q of[-1,1])M(new THREE.PlaneGeometry(.62,.17),label('WHAT IF',256,70,'#ffcf33','#1d1b3a',56),{p:[q*2.49,.47,0],r:[0,q*PI/2,0],to:taxi,o:0,sh:false});
 M(box(.26,.24,.74,.05),'#fff3c0',{p:[-.2,2.54,0],to:taxi,e:.5});for(let q of[-1,1])M(new THREE.PlaneGeometry(.66,.18),label('TAXI',256,70,'#fff3c0','#d22b2b',66),{p:[-.2+q*.135,2.54,0],r:[0,q*PI/2,0],to:taxi,o:0,sh:false});
 for(let q of[-1,1])M(new THREE.PlaneGeometry(.9,.2),label('AAKHRI SAWARI',360,80,'#23232f','#ffcf33',46),{p:[.3,.66,q*.945],r:[0,q>0?0:PI,0],to:taxi,o:0,sh:false})};
// hanging nimbu-mirchi charm and the mirror
const mirror=M(box(.05,.1,.3,.03),'#23232f',{p:[.6,2.18,0],to:taxi,o:.01});const charm=G(taxi,[.62,2.2,-.36]);charm.scale.setScalar(.55);M(cyl(.004,.004,.16),'#ffffff',{p:[0,-.08,0],to:charm,o:0});M(sph(.045),mat('#d8b414',0,.45),{p:[0,-.18,0],to:charm,o:.008});for(let i=0;i<3;i++)M(new THREE.ConeGeometry(.016,.1,10),'#35c98a',{p:[0,-.25-i*.03,(i-1)*.03],r:[PI+.3*(i-1),0,0],to:charm,o:.005});

let raghu,papa;const cast=()=>{raghu=person(taxi,[.06,1.88,.4],'raghu',{lid:[.36,.19,.10],hc:['#b9b6b4','#8f8c8b','#dcd9d5','#6d6a69'],fur:['#c9c5c0','#e6e2dc','#908c88'],nh:9000,hl:.12,comb:a=>V3(0,-1,-1.1),pant:'#2c2620',id:.7});
papa=person(taxi,[-.95,1.86,-.3],'papa',{lid:[.38,.20,.11],hc:['#120d0c','#1d1614','#2a201c'],fur:['#0f0b0a','#1a1412','#2b201b'],nh:14000,hl:.13,comb:a=>a.y>.45?V3(-.75,.1,-1):V3(0,-1,-.7),pant:'#1c1d24',sweat:1,id:1.9});};


// ---- city: scrolls towards -x and wraps
const road=new THREE.MeshStandardMaterial({color:'#1a1b20',roughness:.34,metalness:.0,bumpMap:noiseTex(256,60,200,[160,6]),bumpScale:1.6,roughnessMap:noiseTex(64,120,255,[26,2],(x,n)=>{x.filter='blur(5px)';x.drawImage(x.canvas,0,0)})});const city=G(sc),items=[],L=132;
M(new THREE.PlaneGeometry(320,11),road,{r:[-PI/2,0,0],to:sc,o:0});for(let q of[-1,1]){M(box(320,.24,3.6,.05),'#55545c',{p:[0,.1,q*7.3],to:sc,o:.02});M(new THREE.PlaneGeometry(320,.14),mat('#ffd76a',.25),{p:[0,.012,q*5.1],r:[-PI/2,0,0],to:sc,o:0})}
const put=(o,x)=>{city.add(o);items.push([o,x])};
for(let i=0;i<22;i++)put(M(box(2.4,.02,.18,.01),'#ffffff',{p:[0,.012,0],o:0,e:.25}),i*6);
const winTex=n=>{let c=document.createElement('canvas');c.width=128;c.height=256;let x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,128,256);for(let a=0;a<4;a++)for(let b=0;b<8;b++)if(rnd(n*40+a*9+b)>.48){x.fillStyle=['#ffd98a','#ffc15e','#9fd8ff'][Math.floor(rnd(n+a+b*3)*3)];let gx=11+a*29,gy=11+b*30;x.fillRect(gx,gy,19,19);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(gx+9,gy,1.5,19);x.fillRect(gx,gy+rnd(a+b*7+n)*12,19,7)}let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const cols=['#8a7f78','#6f7680','#94705e','#6d7d78','#8c7a5c','#777184'];
const wallTex=n=>{let c=document.createElement('canvas');c.width=256;c.height=512;let x=c.getContext('2d');x.fillStyle=cols[n%6];x.fillRect(0,0,256,512);for(let i=0;i<900;i++){x.fillStyle=`rgba(${rnd(i+n)>.5?'255,245,230':'10,10,20'},${.02+rnd(i*3+n)*.05})`;x.fillRect(rnd(i+n*7)*256,rnd(i*5+n)*512,4+rnd(i)*40,10+rnd(i*2)*80)}for(let b=0;b<8;b++){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,84+b*60,256,5);for(let a=0;a<4;a++){x.fillStyle='#d6d0c6';x.fillRect(18+a*58,18+b*60,46,46);x.fillStyle='#10131c';x.fillRect(22+a*58,22+b*60,38,38);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(18+a*58,64+b*60,46,10)}}let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const shops=[];for(let i=0;i<34;i++){let q=i%2?1:-1,h=6+rnd(i)*13,w=5.2+rnd(i+9)*2.4,m=new THREE.MeshStandardMaterial({color:'#ffffff',map:wallTex(i),roughness:.9,emissive:'#ffffff',emissiveMap:winTex(i),emissiveIntensity:1.1}),b=new THREE.Group(),top=mat(cols[(i+2)%6]);
 let g=new THREE.BoxGeometry(w,h,5),me=new THREE.Mesh(g,[top,top,top,top,m,m]);me.position.y=h/2;b.add(me);M(box(w+.3,.35,5.3,.05),cols[(i+3)%6],{p:[0,h,0],to:b,o:.03});
 if(i%3==0)M(cyl(.8,.8,1.3),'#33364f',{p:[1,h+.9,0],to:b,o:.03});
 M(box(w*.72,1.7,.2,.04),'#ffd98a',{p:[0,1.1,-q*2.5],to:b,e:.55,o:.03});M(box(w*.85,.14,1.1,.05),['#ff4d4d','#22b8c7','#35c98a'][i%3],{p:[0,2.25,-q*2.9],r:[q*.22,0,0],to:b,o:.02});
 shops.push([b,q,w,i]);b.position.z=q*12;put(b,(i>>1)*7.76+(q>0?3:0))}
const halo=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,210,130,.9)');g.addColorStop(.3,'rgba(255,180,90,.3)');g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const glow=(to,p,s,o=.8,c='#ffffff')=>{let m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(...p);m.scale.setScalar(s);to.add(m);return m};
const lamps=[];for(let i=0;i<22;i++){let q=i%2?1:-1,g=new THREE.Group();M(cyl(.06,.09,5.2),'#4a4d72',{p:[0,2.6,0],to:g});M(box(.1,.1,1.5,.04),'#4a4d72',{p:[0,5.2,-q*.7],to:g});M(box(.5,.14,.34,.05),'#ffe2a0',{p:[0,5.1,-q*1.35],to:g,e:1.8,o:.02});glow(g,[0,5,-q*1.35],3.4);
 let pool=new THREE.Mesh(new THREE.PlaneGeometry(6.5,5),new THREE.MeshBasicMaterial({map:halo,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false}));pool.rotation.x=-PI/2;pool.position.set(0,.03,-q*2.6);g.add(pool);g.position.z=q*6.1;put(g,(i>>1)*12+(q>0?6:0));if(q>0)lamps.push(g)}
for(let i=0;i<14;i++){let q=i%2?1:-1,g=new THREE.Group();M(cyl(.12,.17,1.5),'#6b4630',{p:[0,.9,0],to:g});for(let a of[[0,2.3,0,.95],[.55,1.95,.1,.65],[-.5,2,-.2,.7]])M(leaf(a[3],i),mat('#1f4a2c',0,.9),{p:a.slice(0,3),to:g,o:.03});g.position.z=q*8.2;put(g,i*9.4+2.5)}
// a parked auto-rickshaw or two for the street
for(let i=0;i<4;i++){let g=new THREE.Group();M(box(1.9,.7,1.1,.2),'#2f9f5a',{p:[0,.75,0],to:g,o:.025});M(box(1.6,.85,1.06,.25),'#ffcf33',{p:[-.12,1.45,0],to:g,o:.025});M(box(.5,.5,1.1,.05),'#26304f',{p:[.1,1.42,0],to:g,o:0});for(let x of[.69,-.93])M(box(.05,.46,.8,.02),'#8fc6e8',{p:[x,1.5,0],to:g,o:.015,e:.15});for(let x of[-.6,.75])M(cyl(.26,.26,1),'#1a1a24',{p:[x,.28,0],r:[PI/2,0,0],to:g});g.position.z=4.5;g.userData.auto=1;put(g,i*33+13)}
const moon=M(sph(4.2),new THREE.MeshBasicMaterial({color:'#fff3cf',fog:false}),{p:[110,46,-60],to:sc,o:0,sh:false});const stars=(()=>{let a=[];for(let i=0;i<420;i++){let u=rnd(i)*PI*2,v=.08+rnd(i+500)*1.2;a.push(Math.cos(u)*Math.cos(v)*200,S(v)*200,S(u)*Math.cos(v)*200)}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));let p=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffffff',size:2.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));sc.add(p);return p})();
// ---- lights: image-based night street plus practicals
{let e=new THREE.Scene(),q=(c,p,z,i)=>{let m=new THREE.Mesh(new THREE.SphereGeometry(z,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)}));m.position.set(...p);e.add(m)};let sky=new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){vec3 c=mix(vec3(.05,.06,.12),vec3(.035,.055,.16),smoothstep(-.1,.7,v.y));c+=vec3(.30,.16,.07)*exp(-pow(v.y/.16,2.));gl_FragColor=vec4(c,1.);}'}));e.add(sky);
 q('#ffc27a',[9,7,8],1.5,30);q('#ffc27a',[-12,7,9],1.3,24);q('#ffb060',[14,6,-9],1.2,18);q('#7fb0ff',[-8,9,-12],2,9);q('#ff5a4a',[-14,1,3],.8,10);sc.environment=new THREE.PMREMGenerator(R).fromScene(e,.02).texture;sc.environmentIntensity=.62}
sc.add(new THREE.HemisphereLight('#6d86d8','#2a1d18',.35));const key=new THREE.DirectionalLight('#8fa8ff',.9);key.position.set(6,12,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:40});key.shadow.bias=-.0006;key.shadow.normalBias=.02;sc.add(key);
const street=new THREE.SpotLight('#ffb066',0,18,1.1,.6,1.4);street.castShadow=true;street.shadow.mapSize.set(1024,1024);street.shadow.bias=-.0008;street.shadow.normalBias=.012;sc.add(street,street.target);const cab=new THREE.PointLight('#ffd2a0',.55,3,1.6);cab.position.set(.3,2.18,0);taxi.add(cab);
const face=new THREE.SpotLight('#ffc48a',0,5,.7,.8,1.5),rim=new THREE.SpotLight('#6fa0ff',0,6,.8,.8,1.4);face.castShadow=true;face.shadow.mapSize.set(1024,1024);face.shadow.bias=-.0006;face.shadow.normalBias=.006;face.shadow.camera.near=.1;sc.add(face,face.target,rim,rim.target);
const beam=new THREE.SpotLight('#fff0bf',90,34,.5,1,1.5);beam.position.set(2.55,.8,0);beam.target.position.set(14,-.2,0);taxi.add(beam,beam.target);
for(let q of[-1,1]){glow(taxi,[2.48,.74,q*.62],1.25,.75);glow(taxi,[-2.46,.74,q*.66],.8,.55,'#ff5050');let c=new THREE.Mesh(new THREE.ConeGeometry(1.25,7,30,1,true),new THREE.MeshBasicMaterial({color:'#ffe9a8',transparent:true,opacity:.02,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));c.rotation.z=PI/2;c.position.set(5.8,.62,q*.66);taxi.add(c)}

// ---- props for the story
const C_=ST.C,A0=k=>C_[k][0],Z0=k=>C_[k][1];
const phone=G(taxi,[.70,1.27,.06]);phone.rotation.set(0,PI/2+.12,0);phone.rotation.order='YXZ';M(box(.15,.27,.018,.012),'#0b0b10',{to:phone});let phS={};
const screen=(a,b,bg)=>{let c=document.createElement('canvas');c.width=280;c.height=520;let x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,520);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);x.fillStyle=g;x.fillRect(0,0,280,520);x.fillStyle='rgba(255,255,255,.2)';x.beginPath();x.arc(140,170,70,0,7);x.fill();x.fillStyle='#fff';x.textAlign='center';x.font='900 74px N';x.fillText(a[0]=='1'?'+':a[0],140,196);x.font='900 50px N';x.fillText(a,140,310);x.font='900 26px N';x.fillText(b,140,350);x.fillStyle='#e23b3b';x.beginPath();x.arc(140,440,36,0,7);x.fill();let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t})};
const lab=(to,txt,w,h,bg,fg,px,p,r,cw=512)=>M(new THREE.PlaneGeometry(w,h),label(txt,cw,Math.round(cw*h/w),bg,fg,px),{p,r,to,sh:false});
const wh=(to,x,z,r=.45,w=.3)=>{M(cyl(r,r,w),'#14141b',{p:[x,r,z],r:[PI/2,0,0],to});M(cyl(r*.5,r*.5,w+.03),chrome,{p:[x,r,z],r:[PI/2,0,0],to})};
// truck: painted highway truck, nose towards -x
const truck=G(sc);const props=()=>{phS.guddi=M(new THREE.PlaneGeometry(.135,.25),screen('Guddi','speaker par',['#3a6ea8','#16263f']),{p:[0,0,-.0105],r:[0,PI,0],to:phone,sh:false});phS.help=M(new THREE.PlaneGeometry(.135,.25),screen('108','Ambulance',['#b52a2a','#3a0f14']),{p:[0,0,-.0105],r:[0,PI,0],to:phone,sh:false});phS.off=M(new THREE.PlaneGeometry(.135,.25),mat('#0c1222',.4),{p:[0,0,-.0105],r:[0,PI,0],to:phone,sh:false});
 let T_=truck,o=paint('#c8551a');M(box(1.9,2.0,2.4,.16),o,{p:[.95,1.75,0],to:T_});M(box(1.2,.5,2.5,.1),paint('#f0a400'),{p:[.8,3.0,0],to:T_});M(box(.06,.85,2.05,.03),'#0d1420',{p:[-.02,2.25,0],to:T_});M(box(5.6,2.5,2.5,.06),paint('#7c2d1c'),{p:[4.9,2.15,0],to:T_});for(let i=0;i<6;i++)M(box(.12,2.4,2.58,.02),'#e0a22a',{p:[2.4+i,2.15,0],to:T_});
 M(box(.12,.5,1.3,.04),'#0a0a0d',{p:[-.03,1.3,0],to:T_});M(box(.3,.3,2.5,.06),chrome,{p:[-.1,.72,0],to:T_});for(let q of[-1,1]){M(sph(.2),'#fff6dc',{p:[-.05,1.25,q*.88],s:[.4,1,1],to:T_,e:4});glow(T_,[-.35,1.25,q*.88],4.6,1,'#fff2d0');wh(T_,1.0,q*1.05,.5);wh(T_,5.4,q*1.05,.5);wh(T_,6.8,q*1.05,.5);let d=M(box(.05,.03,.04,.01),'#ff9a2a',{p:[-.05,3.2,q*.9],to:T_,e:2})}
 lab(T_,'HORN OK PLEASE',1.7,.26,'#f0a400','#7a1414',64,[.18,3.02,0],[0,-PI/2,0]).position.x=.17;lab(T_,'SHUBH YATRA',2.6,.5,'#1f8f63','#ffe9a8',84,[4.9,2.4,1.32],[0,0,0]);
 // ambulance, nose +x
 let a=amb,wt=paint('#e9ecef'),rd=paint('#c4202a');M(box(4.3,1.65,1.9,.2),wt,{p:[-.35,1.45,0],to:a});M(box(1.2,.8,1.8,.18),wt,{p:[2.0,1.0,0],to:a});M(box(5.0,.26,1.94,.05),rd,{p:[0,1.12,0],to:a});M(box(.06,.7,1.5,.03),'#0d1420',{p:[-2.5,1.75,0],to:a});M(box(.05,1.5,.03,.01),'#8a8f98',{p:[-2.51,1.3,0],to:a});for(let q of[-1,1]){wh(a,1.7,q*.86,.4);wh(a,-1.5,q*.86,.4);M(box(.06,.4,.16,.02),'#ff3030',{p:[-2.5,1.0,q*.82],to:a,e:1.4});lab(a,'AMBULANCE 108',2.6,.42,'#e9ecef','#c4202a',66,[-.5,1.62,q*.965],[0,q>0?0:PI,0])}
 lab(a,'AMBULANCE',1.5,.26,'#e9ecef','#c4202a',84,[-2.53,2.16,0],[0,-PI/2,0]);
 M(box(.4,.2,1.4,.08),'#23232f',{p:[.4,2.36,0],to:a});bcn.push(M(box(.34,.2,.55,.08),new THREE.MeshBasicMaterial({color:'#ff2020'}),{p:[.4,2.46,.38],to:a,sh:false}),M(box(.34,.2,.55,.08),new THREE.MeshBasicMaterial({color:'#2060ff'}),{p:[.4,2.46,-.38],to:a,sh:false}),glow(a,[.4,2.6,.4],5,1,'#ff3030'),glow(a,[.4,2.6,-.4],5,1,'#3070ff'));
 // jam: rows of stopped cars and autos
 let cc=['#b9bec6','#7a1f24','#26426e','#d8d4c8','#2b2d33','#8a6a2c'];for(let i=0;i<26;i++){let g=G(jam,[5.6+(i>>1)*5.1+rnd(i)*.8,0,i%2?-3.2+rnd(i+3)*.4:-1.0+rnd(i+5)*.4]),b=paint(cc[i%6]);if(i%5==3){M(box(2,.7,1.15,.2),'#2f9f5a',{p:[0,.75,0],to:g});M(box(1.7,.9,1.1,.25),'#e8b21f',{p:[0,1.45,0],to:g});M(box(.05,.4,.7,.02),'#10151f',{p:[-.86,1.55,0],to:g});for(let x of[-.6,.75])wh(g,x,0,.26,1.0)}else{let bus=i%9==4;M(box(4,bus?2.4:.72,1.7,.2),b,{p:[0,bus?1.6:.74,0],to:g});if(!bus)M(box(2.2,.68,1.5,.24),mat('#10151f',0,.15),{p:[-.2,1.3,0],to:g});if(!bus)M(box(1.7,.08,1.4,.04),b,{p:[-.2,1.64,0],to:g});for(let x of[-1.25,1.25])for(let q of[-1,1])wh(g,x,q*.76,.33,.2)}for(let q of[-1,1]){M(box(.06,.16,.3,.03),'#ff2a2a',{p:[i%5==3?-1:-2.0,.85,q*(i%5==3?.4:.62)],to:g,e:2.4});if(i<12)glow(g,[i%5==3?-1.1:-2.12,.85,q*.6],1.3,.7,'#ff3a3a')}}
 // chai stall where Raghu rests
 let s=stall;M(box(2.4,.95,.8,.04),'#7a4a2c',{p:[0,.48,0],to:s});M(box(2.6,.06,.95,.02),'#b9bec6',{p:[0,.98,0],to:s});for(let q of[-1,1])M(cyl(.035,.035,2.3),'#5a5e70',{p:[q*1.2,1.15,.35],to:s});M(box(2.9,.07,1.5,.02),'#c9342c',{p:[0,2.32,.1],r:[.14,0,0],to:s});M(sph(.2),chrome,{p:[-.6,1.16,0],s:[1,.85,1],to:s});for(let i=0;i<5;i++)M(cyl(.045,.035,.1),'#c98a4a',{p:[.1+i*.17,1.06,.12],to:s});M(sph(.06),'#ffd98a',{p:[0,2.05,.2],to:s,e:4});glow(s,[0,2.0,.3],3.4,.9);lab(s,'GARAM CHAI',1.9,.36,'#f0a400','#5a1410',84,[0,2.12,.86],[0,0,0])};
const amb=G(sc),jam=G(sc),stall=G(sc),bcn=[];
// ---- indoor sets, far away from the street
const room=(z,wall)=>{let g=G(sc,[0,0,z]),w=new THREE.MeshStandardMaterial({color:wall,roughness:.95,bumpMap:grain,bumpScale:.8,emissive:wall,emissiveIntensity:.10});M(box(.2,6,12,.02),w,{p:[-2.6,2,0],to:g});M(box(8,6,.2,.02),w,{p:[0,2,-3.4],to:g});M(box(8,.1,12,.02),mat('#3a2c26',0,.8),{p:[0,0,0],to:g});let q=G(g);return[g,q]};
const [home,hf]=room(400,'#5f7a72'),[desk,df]=room(800,'#3d4c62');
{let h=home;M(box(.08,1.5,1.3,.03),'#8a6a48',{p:[-2.46,1.75,-1.0],to:h});M(box(.05,1.3,1.1,.02),'#17274a',{p:[-2.42,1.75,-1.0],to:h,e:.6});M(box(.07,1.3,.05,.01),'#8a6a48',{p:[-2.40,1.75,-1.0],to:h});M(box(.35,.05,1.6,.02),'#7a5436',{p:[-2.3,1.62,1.1],to:h});for(let i=0;i<9;i++)M(box(.2,.26+rnd(i)*.12,.07+rnd(i+4)*.05,.01),['#b33a3a','#2f5f94','#d19a2a','#3d7a52'][i%4],{p:[-2.3,1.8,.5+i*.12],to:h});M(sph(.13),'#ffdf9e',{p:[-2.2,2.45,.4],to:h,e:3});glow(h,[-2.1,2.45,.4],2.4,.9);M(box(.9,.06,1.5,.02),'#8a5f3c',{p:[.55,.86,0],to:h});M(cyl(.2,.17,.04),chrome,{p:[.55,.91,.28],to:h});M(sph(.1),'#e2c27a',{p:[.55,.93,.28],s:[1,.35,1],to:h});
 let d=desk;for(let i=0;i<8;i++){let z=-2.7+i*.8;M(box(.08,.62,.7,.03),'#0b0d12',{p:[-2.1+(i%2)*.4,1.45+(i%3==1?.75:0),z],to:d});M(new THREE.PlaneGeometry(.62,.54),mat(['#2f8fd0','#38b98a','#d0632f'][i%3],1.1),{p:[-2.05+(i%2)*.4,1.45+(i%3==1?.75:0),z],r:[0,PI/2,0],to:d,sh:false})}for(let i=0;i<3;i++){M(box(1.2,.06,.18,.02),'#dfe9ff',{p:[-1,3.2,-2+i*2],to:d,e:3})}M(box(.9,.06,2.2,.02),'#4a5264',{p:[.62,.84,0],to:d})}
let guddi,oper;const cast2=()=>{guddi=person(hf,[0,1.72,0],'guddi',{lid:[.40,.23,.14],hc:['#0f0a08','#1c1310','#2a1d17'],fur:['#0f0b0a','#1a1412'],nh:9000,hl:.10,comb:a=>V3(a.x*2,-1,-.5),pant:'#2b3d6b',id:.3});guddi.h.scale.setScalar(1.13);guddi.g.scale.setScalar(.185);oper=person(df,[0,1.72,0],'operator',{lid:[.38,.21,.12],hc:['#0d0908','#1a1210','#261a15'],fur:['#0f0b0a','#1a1412'],nh:9000,hl:.10,comb:a=>V3(a.x*1.5,-.6,-1.2),pant:'#1c1d24',id:2.4});
 M(box(.05,.72,.36,.03),'#101218',{p:[.93,-.42,.16],r:[-.25,0,.05],to:guddi.body});M(new THREE.TorusGeometry(.93,.045,12,50,PI),mat('#14161c',0,.4),{p:[0,.12,-.1],to:oper.h,sh:false});for(let q of[-1,1])M(cyl(.2,.2,.12),mat('#1c1f27',0,.5),{p:[q*.86,.0,-.08],r:[0,0,PI/2],to:oper.h});{let a=new THREE.CatmullRomCurve3([V3(-.88,-.05,.05),V3(-.84,-.42,.45),V3(-.42,-.66,.86)]);M(new THREE.TubeGeometry(a,24,.018,8),'#14161c',{to:oper.h});M(sph(.055),'#0c0d11',{p:[-.42,-.66,.86],to:oper.h})}
 M(sph(.035),mat('#a01420',0,.6),{p:[0,.36,.80],s:[1,1,.3],to:oper.h,sh:false});for(let p of[guddi,oper])for(let q of[-1,1])M(sph(.035),mats.gold??=new THREE.MeshStandardMaterial({color:'#e2b04a',metalness:1,roughness:.25}),{p:[q*.80,-.36,-.06],to:p.h})};

// ---- timeline: every shot starts on a spoken cue
const lerpK=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<ks[i][0])return lp(ks[i-1][1],ks[i][1],(t-ks[i-1][0])/(ks[i][0]-ks[i-1][0]));return ks.at(-1)[1]};
const word=(k,i)=>{let a=ST.caps.filter(c=>c.k==k).flatMap(c=>c.w);return a[i][1]};
const hitT=Z0('r4')+.55,parkT=word('a5',9),stop1=parkT+4.2,stop2=A0('o1')+3.2,go4=Z0('r8')+.5,TT=Z0('a0')+.45,END=ST.dur;
const SP=[[0,14],[A0('a1')-.4,14],[A0('a1')-.39,9],[A0('r3')-1.2,9],[A0('r3')-1,14],[hitT,16],[hitT+1,7],[A0('r5'),7],[A0('a4'),10],[parkT,9],[stop1,0],[go4,0],[go4+2.4,9],[A0('r11'),9],[A0('o0')-1.5,15],[A0('o1')+.4,14],[stop2,0],[END,0]];
let dist=[0];for(let i=1;i<=(END+1)*60;i++)dist[i]=dist[i-1]+lerpK(i/60,SP)/60;const D=t=>dist[Math.min(dist.length-1,Math.round(t*60))]+20;
const lvl=(t,w)=>{for(let[a,v]of ST.env[w]||[]){let i=(t-a)*24;if(i>=0&&i<v.length-1){let j=Math.floor(i);return cl(lp(v[j],v[j+1],i-j)*1.05-.12)}}return 0};
const look=(p,q,f)=>{cam.position.set(...p);cam.lookAt(...q);cam.fov=f;cam.updateProjectionMatrix()};
// camera set-ups: k 0..1 through the shot, z = taxi lane
const CAM={
 raghu:(k,z)=>look([lp(1.62,1.38,k),1.83,z+lp(.14,.2,k)],[.06,1.745,z+.34],36),
 tight:(k,z)=>look([lp(1.30,1.08,k),1.86,z+lp(.12,.2,k)],[.06,1.81,z+.385],36),
 side:(k,z)=>look([lp(.62,.52,k),1.84,z-lp(.52,.42,k)],[.05,1.75,z+.40],46),
 turn:(k,z)=>look([lp(1.32,1.02,eio(cl(k*4))),1.86,z+lp(.06,.18,k)],[.06,1.81,z+.38],37),
 papa:(k,z)=>look([lp(.20,.04,k),1.88,z-lp(.02,.1,k)],[-.95,1.70,z-.3],lp(53,49,k)),
 papaT:(k,z)=>look([lp(-.02,-.14,k),1.87,z-lp(.06,.14,k)],[-.95,1.77,z-.3],lp(46,42,k)),
 two:(k,z)=>look([lp(1.72,1.55,k),1.93,z-lp(.30,.22,k)],[-.4,1.71,z+.06],42),
 window:(k,z)=>look([lp(.72,.66,k),1.80,z+lp(.02,-.06,k)],[.10,1.69,z-1.2],50),
 front:(k,z)=>look([lp(8.6,6.2,k),lp(1.2,1.5,k),z+lp(2.6,2.0,k)],[.4,1.25,z],36),
 low:(k,z)=>look([lp(5.4,7.4,k),lp(.5,.8,k),z+lp(1.9,2.6,k)],[0,1.35,z],42),
 rear:(k,z)=>look([lp(-7.4,-6.2,k),lp(2.5,3.2,k),z+lp(2.4,-1.4,eio(k))],[2.6,1,z*.9],44),
 track:(k,z)=>look([lp(.8,-.6,k),1.45,z+lp(5.6,5.0,k)],[lp(.2,-.1,k),1.25,z],42),
 crane:(k,z)=>look([lp(13,7.4,eio(k)),lp(6,1.9,eio(k)),z+lp(4.2,3.2,k)],[lp(-1,.4,k),lp(.4,1.2,k),z],36),
 over:(k,z)=>look([lp(-8.5,-7,k),lp(4.2,3.6,k),lp(-.6,.2,k)],[10,.6,0],46),
 swerve:(k,z)=>look([lp(6.6,5.6,k),1.1,-4.4],[lp(1,-1.5,k),1.35,0],56),
 onc:(k,z)=>look([lp(-6.2,-5.4,k),2.75,z-lp(1.5,1.7,k)],[12,1.1,lp(1.5,1.7,k)],44),
 title:(k,z)=>look([lp(6.0,9.4,eio(k)),lp(.8,2.2,k),z+lp(1.2,2.2,k)],[0,2.15,z],40),
 park:(k,z)=>look([lp(5.2,4.4,k),lp(1.7,1.9,k),z+lp(5.2,4.2,k)],[-.3,1.2,z-.4],38),
 home:(k)=>look([lp(1.55,1.36,k),1.77,400+lp(.42,.3,k)],[0,1.63,400],37),
 oper:(k)=>look([lp(1.75,1.55,k),1.80,800-lp(.5,.36,k)],[0,1.64,800-.02],37),
 jam:(k)=>look([lp(-8.5,-5.5,eio(k)),lp(1.8,6.6,eio(k)),lp(2.2,1.6,k)],[lp(1,15,eio(k)),lp(1.5,.2,k),-1.6],46)};
const SH=[[0,'papa'],[A0('r0')-.2,'turn'],[A0('a0')-.25,'crane'],[word('a0',9)-.1,'two'],[word('a0',16)-.15,'rear'],[TT,'title'],
[A0('a1')-.6,'track'],[word('a1',3)-.1,'raghu'],[Z0('a1')+.35,'phone'],[A0('g0')-.25,'home'],[A0('r1')-.15,'raghu'],[A0('g1')-.15,'home'],[A0('r2')-.3,'side'],[A0('a2')-.15,'low'],
[A0('r3')-1.1,'raghu'],[A0('a3')-.6,'tight'],[word('a3',7)-.1,'over'],[word('a3',19)-.1,'tight'],[word('r4',1)+.62,'onc'],[Z0('r4')+.05,'swerve'],[A0('r5')-.6,'tight'],[A0('a4')-.2,'rear'],[Z0('a4')+.15,'raghu'],[A0('a5')-.1,'side'],[word('a5',1)-.1,'raghu'],[parkT-.1,'park'],[A0('r7')-.3,'side'],[A0('a6')-.2,'park2'],
[A0('p1')-1.0,'window'],[A0('r8')-.15,'raghuP'],[go4-.1,'crane'],[A0('p2')-.25,'papa'],[A0('r9')-.15,'side'],[A0('p3')-.2,'papaT'],[A0('r10')-.2,'turn'],[A0('p4')-.2,'papa'],
[A0('p0b')-.6,'papaT'],[A0('a7')-.2,'two'],[Z0('a7')+.1,'tight'],[A0('a8')-.15,'papaT'],[word('a8',12)-.1,'two'],[A0('p5')-.2,'papa'],[A0('r11')-.15,'turn'],
[Z0('r11')+.35,'phone'],[A0('o0')-.2,'oper'],[A0('r12')-.12,'raghu'],[A0('o1')-.1,'oper'],[word('o1',4)-.1,'front'],[word('o1',10)-.1,'oper'],[A0('p6')-.5,'papaT'],[A0('r13')-.15,'turn'],[A0('a9')-.25,'jam'],
[A0('r14')-.9,'papaT'],[A0('r14')-.1,'turn'],[Z0('r14')+.1,'papaT'],[A0('r15')-.15,'tight'],[A0('o2')-.15,'two'],[word('o2',3)-.05,'oper'],[A0('a10')-.2,'raghu'],[word('a10',10)-.15,'papaT'],[word('a10',15)-.15,'tight'],[Z0('a10')+.5,'title']];
CAM.phone=(k,z)=>look([lp(.16,.24,k),1.52,z+.10],[.70,1.27,z+.05],40);CAM.park2=(k,z)=>look([lp(-4.6,-3.4,k),lp(1.9,1.6,k),z+lp(4.6,3.6,k)],[.2,1.35,z],38);CAM.raghuP=(k,z)=>look([lp(1.32,1.2,k),1.83,z+lp(.30,.34,k)],[.06,1.77,z+.36],38);
const INS={papa:1,papaT:1,turn:1,raghu:1,raghuP:1,tight:1,side:1,two:1,window:1,phone:1},ROOM={home:1,oper:1};
const shot=t=>{let i=SH.findLastIndex(a=>t>=a[0]),e=(SH[i+1]||[END])[0];return[SH[i][1],cl((t-SH[i][0])/(e-SH[i][0])),i,SH[i][0]]};
const wetAt=t=>t<A0('a1')-.6||t>A0('p1')-1;            // it rains at 1:30, not earlier that night
function world(t){let[f,k]=shot(t),ins=INS[f],rm=ROOM[f],jm=f=='jam',d=D(t);
 home.visible=f=='home';desk.visible=f=='oper';amb.visible=jam.visible=jm;
 for(let[o,x]of items){o.position.x=((x-d)%L+L*2)%L-L*.42;if(o.userData.auto)o.visible=!jm&&!(f=='swerve')}
 let z=-2+S(t*.5)*.08*(d>0&&lerpK(t,SP)>1);z=lerpK(t,[[word('a3',4),z],[word('a3',19),1.35],[hitT-.5,1.35],[hitT+.05,-2.5],[hitT+1.1,-1.7],[hitT+2,-2],[parkT,-2],[stop1-.8,-3.7],[go4+.4,-3.7],[go4+2.4,-2],[A0('o1')+.6,-2],[stop2-.5,-3.6],[END,-3.6]]);if(f=='title'&&t<A0('a1'))z=-2;
 let dz=t>hitT-.6&&t<hitT+1.2,mv=cl(lerpK(t,SP)/6);
 taxi.visible=!jm&&!rm;taxi.position.set(0,(S(t*9)*.012+S(t*23)*.005)*mv,z);taxi.rotation.set((dz?.05*S((t-hitT)*6):0)+S(t*.9)*.004*mv,dz?.16*Math.cos((t-hitT)*3.2)*(t<hitT+.4?1:.3):0,S(t*7)*.004*mv);
 for(let w of wheels)w.rotation.z=-d/.42;
 let tx=(hitT+.18-t)*29;truck.visible=!ins&&!rm&&!jm&&Math.abs(tx)<95&&t>word('a3',7)-.2;truck.position.set(tx-1,S(t*13)*.015,1.9);
 let sx_=dist[Math.round(stop1*60)]+20-d;stall.visible=!rm&&!jm&&Math.abs(sx_)<40&&t<A0('p2');stall.position.set(sx_-3.9,.22,-6.1);
 let nr=lamps.reduce((a,b)=>Math.abs(b.position.x-1)<Math.abs(a.position.x-1)?b:a);street.position.set(nr.position.x,5,4.7);street.target.position.set(nr.position.x*.6,0,-1);street.intensity=95;
 if(t>stop1-.1&&t<go4||t>stop2-.1){street.position.set(2.6,5,1.2);street.target.position.set(0,.6,z)}
 charm.rotation.x=S(t*3.1)*.22*mv;charm.rotation.z=S(t*2.3)*.12*mv;wr.rotation.z=S(t*1.7)*.12*mv+(dz?.9*S((t-hitT)*5):0);
 let g=t>A0('g0')-1.6&&t<Z0('r2')+.3,h=t>Z0('r11')+.5;phS.guddi.visible=g;phS.help.visible=h;phS.off.visible=!g&&!h;
 // Raghu
 let doze=eio(pr(t,A0('a3')-.5,A0('a3')+.5))*(1-pr(t,Z0('a3')+.02,Z0('a3')+.1)),dr=t>A0('r3')-1.4&&t<A0('a3')?.42+.22*S(t*1.6)**2:t>=A0('r3')&&t<Z0('a3')?.42:t<A0('a1')-.6||t>Z0('r7')?0:.24,nap=t>A0('a6')-.4&&t<A0('p1')-1.2?1:0;if(t>=Z0('a3')+.02&&t<A0('r7'))dr=t<A0('r5')?0:.14;
 let sc_=eio(pr(t,Z0('a3')+.03,Z0('a3')+.2))*(1-pr(t,A0('r5')+1,A0('r5')+2.6)),sh1=t<A0('a1')-.6?eio(pr(t,A0('r0')-.1,A0('r0')+.2)):0,al=Math.max(sc_,sh1,t>A0('p0b')?.55*pr(t,A0('p0b')+1,A0('p0b')+1.5):0,t>A0('r14')-.4?1:0);
 let back=(f=='turn'||f=='raghuP')?1:0,L_=back?(f=='raghuP'?1:.86):0,lv=lvl(t,'raghu');
 raghu.pose(t,{lid:Math.max(dr*(1-al),doze*.95,nap),pitch:.02+doze*.34+nap*.30+S(t*.9)*.012+lv*.03,roll:doze*.14-nap*.12+S(t*.8)*.018,yaw:-L_*.42+S(t*.63)*.03+(f=='side'?-.10:0),lx:-L_*.9+(back?0:S(t*.7)*.16+(f=='side'?-.35:0)),ly:doze?-.2:0,wide:al,up:al*.85+(nap?0:.1),brow:t>A0('p0b')||t<A0('a1')-.6?.65:.3,talk:lv,o:Math.max(t>A0('r4')-.05&&t<Z0('r4')+.5?.6:0,t>A0('r3')-.9&&t<A0('r3')-.1?S(PI*pr(t,A0('r3')-.9,A0('r3')-.1))*1.1:0),round:.3*S(t*7)**2*(lv>0),br:sc_>.2||t>A0('r12')?4.4:1.6,lean:0});
 // Papa: at the kerb window first, then in the back seat
 let inn=t<A0('a1')-.6||t>go4-.1,kerb=t>A0('p1')-1.6&&!inn;papa.g.visible=inn||kerb;if(kerb){papa.g.position.set(.12,1.80,-1.36);papa.g.rotation.y=.22}else{papa.g.position.set(-.95,1.86,-.3);papa.g.rotation.y=PI/2}
 let ill=kerb?.15:t<A0('a1')?1:lerpK(t,[[go4,.25],[A0('p4'),.6],[A0('p0b'),1],[END,1]]),pu=Math.max(0,S(t*2.2)),out=t>A0('p6')?eio(pr(t,Z0('p6')+.6,Z0('p6')+3.5)):0,pl=lvl(t,'papa');
 papa.pose(t,{lid:Math.max((.14+.34*pu)*ill+.06,out),pitch:.03+(.07+pu*.07)*ill*(1-out)+out*.36+pl*.03,roll:(S(t*1.4)*.06+.05)*ill*(1-out)+out*.34,yaw:kerb?-.05:.12*(1-out),lx:kerb?.25:.35*(1-out),ly:.1,brow:.3+.7*ill*(1-out),up:.1,talk:Math.max(pl,(.10+.08*pu)*ill*(1-out),out*.16),br:out>.95?0:1.6+2.6*ill,lean:.03*pu*ill*(1-out)});
 if(guddi&&f=='home')guddi.pose(t,{lid:.12,pitch:.06+lvl(t,'guddi')*.03,roll:.07+S(t*1.1)*.03,yaw:.16+S(t*.7)*.04,lx:-.1+S(t*.9)*.12,ly:-.05,brow:.75,up:.3,talk:lvl(t,'guddi')});
 if(oper&&f=='oper')oper.pose(t,{lid:.08,pitch:.02+lvl(t,'operator')*.035,roll:S(t*.9)*.025,yaw:-.12+S(t*.6)*.05,lx:.1+S(t*.8)*.1,brow:.35,up:.15,talk:lvl(t,'operator')});
 // lights on the face in shot
 let who=f=='home'?guddi:f=='oper'?oper:(f=='papa'||f=='papaT'||f=='window')?papa:raghu,w=who.g.getWorldPosition(V3());face.color.set(rm?(f=='home'?'#ffd2a0':'#ffe2c8'):'#ffc48a');
 if(f=='window'){face.position.copy(w).add(V3(.55,.4,1.1));rim.position.copy(w).add(V3(.8,.6,-.8))}else{face.position.copy(w).add(V3(1.35,.45,rm?.8:-.75));rim.position.copy(w).add(V3(-1.0,.5,who==papa?.95:1.0))}
 face.target.position.copy(w).add(V3(0,-.08,0));face.intensity=(rm?3.2:2.2)*(rm||mv<.5?1:.85+.3*S(t*1.9)**2);rim.target.position.copy(w);rim.intensity=f=='oper'?1.6:rm?3:4;face.visible=rim.visible=!!(ins||rm);
 let tl=ins?pr(t,word('a3',19)-.1,hitT-.2)*(t<hitT+.1):0;if(tl>0&&t>word('a3',19)-.1){face.intensity+=tl*9;face.color.lerp(new THREE.Color('#ffffff'),tl)}
 cab.visible=!jm&&!rm;if(jm){let b=S(t*11)>0;bcn[0].visible=bcn[2].visible=b;bcn[1].visible=bcn[3].visible=!b;amb.position.set(0,0,-1.7);street.position.set(0,6,3);street.target.position.set(2,0,-1.6)}
 mirror.visible=charm.visible=!['turn','side','window','phone','raghuP','tight'].includes(f);wheel.visible=f!='phone';moon.visible=stars.visible=!wetAt(t);
 CAM[f](k,z);if(['turn','tight'].includes(f)&&al>.5){let j=.004*Math.max(sc_*2.4,(t<A0('a1')||t>A0('r14'))?1:.3);cam.position.x+=S(t*47)*j;cam.position.y+=S(t*59)*j}
}
// ---- 2D overlay
const c=document.getElementById('c').getContext('2d'),K='#0d0f16',Y='#ffcb3d',NC={raghu:'#ffb072',papa:'#8fd0ff',guddi:'#ff9ec7',operator:'#8df0c0'},NN={raghu:'Raghu:',papa:'Papa:',guddi:'Guddi:',operator:'108:'};
const F=z=>`900 ${z}px N`,pop=(t,a,d=.3)=>{let k=pr(t,a,a+d);return k<=0?0:1+1.7*Math.pow(k-1,3)+.7*Math.pow(k-1,2)};
const zoomed=(q,x,y,fn)=>{if(q<=0)return;c.save();c.translate(x,y);c.scale(lp(.7,1,q),lp(.7,1,q));c.globalAlpha=cl(q*1.6);c.translate(-x,-y);fn();c.restore()};
function chip(x,y,lines,z,{bg='rgba(13,15,22,.88)',fg='#fff',al='left',pad=20,bd}={}){c.font=F(z);let w=Math.max(...lines.map(l=>c.measureText(l).width))+pad*2,h=lines.length*z*1.2+pad*1.3,X=al=='right'?x-w:al=='center'?x-w/2:x;c.beginPath();c.roundRect(X,y,w,h,12);c.fillStyle=bg;c.fill();if(bd){c.strokeStyle=bd;c.lineWidth=4;c.stroke()}c.fillStyle=fg;c.textAlign='left';c.textBaseline='middle';lines.forEach((l,i)=>c.fillText(l,X+pad,y+pad*.65+z*(.64+i*1.2)))}
// question card, top left. rows: [text, shown at, answer ('x' | 'v'), revealed at]
function quiz(t,a,b,no,rows){if(t<a||t>b)return;rows=rows.filter(r=>t>=r[1]);if(!rows.length)return;let z=42,lh=58,x=64,y=56;c.font=F(z);let W_=Math.max(...rows.map(r=>c.measureText(r[0]).width+(r[2]&&t>=r[3]?62:0)))+48,n=rows.length;zoomed(pop(t,a)*(1-pr(t,b-.2,b)),x,y,()=>{
  let top=y+(no?46:0);if(no){c.font=F(28);let q=c.measureText('SAWAAL '+no).width;c.beginPath();c.roundRect(x,y,q+34,60,[12,12,0,0]);c.fillStyle=Y;c.fill();c.fillStyle=K;c.textAlign='left';c.textBaseline='middle';c.fillText('SAWAAL '+no,x+17,y+25)}
  c.beginPath();c.roundRect(x,top,W_,n*lh+22,no?[0,12,12,12]:12);c.fillStyle='#f7f3ea';c.fill();c.save();c.clip();
  rows.forEach((r,i)=>{let Y0=top+11+i*lh,done=r[2]&&t>=r[3],k=done?eio(pr(t,r[3],r[3]+.3)):0;if(done&&r[2]=='v'){c.fillStyle=Y;c.fillRect(x,Y0-(i?0:11),W_*k,lh+(i?0:11)+(i==n-1?11:0))}c.font=F(z);c.textAlign='left';c.textBaseline='middle';c.fillStyle=done&&r[2]=='x'?'#8d8a84':K;c.fillText(r[0],x+24,Y0+lh/2+2);let tw=c.measureText(r[0]).width,mx=x+24+tw+34,my=Y0+lh/2;c.lineCap='round';c.lineJoin='round';
   if(done&&r[2]=='x'){c.strokeStyle='#8d8a84';c.lineWidth=5;c.beginPath();c.moveTo(x+22,my+2);c.lineTo(x+22+(tw+4)*k,my+2);c.stroke();c.strokeStyle='#e02d2d';c.lineWidth=9;c.beginPath();c.moveTo(mx-13,my-13);c.lineTo(mx+13,my+13);c.moveTo(mx+13,my-13);c.lineTo(mx-13,my+13);c.stroke()}
   if(done&&r[2]=='v'){c.strokeStyle='#138a4b';c.lineWidth=10;c.beginPath();c.moveTo(mx-15,my+1);c.lineTo(mx-4,my+13);c.lineTo(mx+17,my-13);c.stroke()}});c.restore()})}
const live=(t,a,b,txt,o={})=>{if(t>=a&&t<b)zoomed(pop(t,a),W-64,56,()=>chip(W-64,56,[].concat(txt),42,{al:'right',fg:Y,...o}))};
const count=(t,a)=>{let n=3-Math.floor(t-a);if(t>=a&&n>0)zoomed(pop(t,a+3-n,.2),W-130,250,()=>{let p=(t-a)%1;c.beginPath();c.arc(W-130,235,72,0,7);c.fillStyle='rgba(13,15,22,.88)';c.fill();c.beginPath();c.arc(W-130,235,63,-PI/2,-PI/2+2*PI*(1-p));c.strokeStyle=n==1?'#ff4b4b':Y;c.lineWidth=11;c.stroke();c.font=F(84);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(n,W-130,241)})};
function say(p,t){let z=62;c.font=F(z);let N=NN[p.n],ws=[...(N?[N]:[]),...p.w.map(a=>a[0])],o=N?1:0,sp=c.measureText(' ').width,wd=ws.map(a=>c.measureText(a).width),tw=wd.reduce((a,b)=>a+b)+sp*(ws.length-1);if(tw>W-160){z*=(W-160)/tw;c.font=F(z);sp=c.measureText(' ').width;wd=ws.map(a=>c.measureText(a).width);tw=wd.reduce((a,b)=>a+b)+sp*(ws.length-1)}let x=W/2-tw/2,j=p.w.findLastIndex(a=>t>=a[1]-.04)+o;c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';ws.forEach((a,i)=>{if(i<=j){c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=14;c.shadowOffsetY=4;c.lineWidth=11;c.strokeStyle='rgba(10,10,16,.92)';c.strokeText(a,x,960);c.shadowColor='transparent';c.shadowOffsetY=0;c.fillStyle=o&&i==0?NC[p.n]:i==j&&t<p.e+.12?Y:'#fff';c.fillText(a,x,960)}x+=wd[i]+sp})}
const rain=(t,a)=>{for(let l=0;l<2;l++){c.strokeStyle=`rgba(200,215,240,${(l?.10:.17)*a})`;c.lineWidth=l?3:1.4;c.beginPath();for(let i=l*90;i<90+l*50;i++){let v=1900+rnd(i)*900,y=(rnd(i+7)*1300+t*v)%1300-110,x=((rnd(i+3)*2200-t*200)%2200+2200)%2200-120,q=(l?90:44)+rnd(i+1)*40;c.moveTo(x,y);c.lineTo(x-q*.11,y+q)}c.stroke()}};
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function overlay(t){let e=1e9,w=word;
 let s=ST.caps.find(s=>t>=s.w[0][1]-.05&&t<s.h);if(s)say(s,t);
 // hook
 quiz(t,A0('r0')+.7,A0('a0')+.2,'',[['GAS HAI YA',0],['HEART ATTACK?',0]]);live(t,.4,A0('a0')-.2,'RAAT 1:40');live(t,w('a0',5),w('a0',16)-.1,'HOSPITAL 6 KM');quiz(t,w('a0',16),TT,'',[['AAP DRIVER HOTE,',0],['TOH KYA KARTE?',0]]);
 // three hours earlier
 live(t,A0('a1'),A0('r3')-1.1,t<w('a1',7)?'RAAT 10:40':t<A0('g0')-.3?['RAAT 10:40','15 GHANTE SE DRIVING']:'RAAT 10:40');quiz(t,A0('g0')+.9,A0('r3')-1.2,'1/5',[['GHAR JAOGE YA',0],['EK AUR SAWARI?',0]]);
 // three seconds asleep
 live(t,A0('r3')-1.0,A0('a3')-.1,['RAAT 12:50','17 GHANTE SE DRIVING']);{let a=A0('a3')+.2;live(t,A0('a3')-.1,w('a3',7)-.1,'AANKH BAND: '+Math.min(3,1+Math.floor(Math.max(0,t-a)/.7))+' SEC');let m=Math.round(50*pr(t,w('a3',11),w('a3',19)));live(t,w('a3',7)-.1,A0('r4')-.02,[`SPEED 60 KM/H`,`BINA DRIVER: ${m} M`],{fg:m>=50?'#ff6b5e':Y})}
 quiz(t,w('a4',3)-.1,A0('r7')-.2,'2/5',[['KHIDKI KHOLO',w('a4',3)-.1,'x',w('a5',1)],['GAANA TEZ KARO',w('a4',5)-.1,'x',w('a5',3)],['GAADI ROKO',w('a4',9)-.1,'v',w('a5',9)]]);count(t,Z0('a4')+.1);
 live(t,w('a5',13),A0('r7')-.2,['15-20 MIN JHAPKI','+ CHAI / COFFEE']);live(t,A0('a6')-.1,A0('p1')-1.1,`JHAPKI: ${Math.round(20*pr(t,A0('a6'),A0('a6')+3))} MIN`);
 if(t>w('a6',5)&&t<A0('p1')-1.1)zoomed(pop(t,w('a6',5)),64,56,()=>chip(64,56,['USKO BHEJO JO RAAT MEIN','GAADI CHALATA HAI'],36,{bd:Y}));
 // the last ride: clues add up
 live(t,A0('p1')-1,A0('p2')-.3,'RAAT 1:30');let c1=w('p3',2),c2=w('p4',3),c3=w('p4',5),c4=w('p0b',4);live(t,c1,c2,['SANKET 1','THANDA PASEENA']);live(t,c2,c3,['SANKET 2','HAATH MEIN DARD']);live(t,c3,c4,['SANKET 3','JABDE MEIN DARD']);live(t,c4,A0('a7')-.2,['SANKET 4','SEENE MEIN DARD'],{fg:'#ff6b5e'});
 quiz(t,A0('r9')+.6,A0('p0b')-.7,'3/5',[['THAKAN HAI YA',0],['KUCH GADBAD?',0,'v',c2+.2]]);
 quiz(t,A0('a7'),A0('a8')-.1,'4/5',[['GAS HAI YA',0],['HEART ATTACK?',0]]);count(t,Z0('a7')+.1);
 quiz(t,A0('a8')-.05,A0('p5')-.1,'',[['SEENE MEIN DABAAV',w('a8',0)],['THANDA PASEENA',w('a8',3)],['HAATH / JABDE MEIN DARD',w('a8',5)],['SAANS PHOOLNA',w('a8',11)]]);if(t>w('a8',14)&&t<A0('p5')-.1)live(t,w('a8',14),A0('p5')-.1,['HEART ATTACK','HO SAKTA HAI'],{fg:'#ff6b5e'});
 quiz(t,w('p5',1),A0('o0')-.3,'5/5',[['GHAR CHHODOGE',0,'x',w('r11',2)],['YA 108 LAGAOGE?',0,'v',w('r11',5)]]);
 // the call
 live(t,A0('o0')-.2,A0('p6')-.5,'108 CALL  '+mmss(Math.max(0,t-A0('o0')+1)));quiz(t,w('o1',0),A0('p6')-.6,'',[['GAADI ROKO',w('o1',0),'v',w('o1',3)],['AARAM SE BITHAO',w('o1',4),'v',w('o1',7)],['CHALNE MAT DO',w('o1',8),'v',w('o1',10)],['PHONE MAT KAATO',w('o1',14),'v',w('o1',16)]]);
 live(t,A0('p6')-.5,A0('a9')-.2,'AMBULANCE 9 MIN');live(t,A0('a9')-.2,A0('r14')-.9,t<w('a9',6)?'AMBULANCE 9 MIN':`AMBULANCE ${Math.round(lp(9,14,pr(t,w('a9',6),w('a9',14))))} MIN`,{fg:t>w('a9',6)?'#ff6b5e':Y});
 live(t,A0('r14')-.9,A0('a10')-.2,['RAAT 1:46','AMBULANCE 12 MIN'],{fg:'#ff6b5e'});quiz(t,w('a10',5),Z0('a10')+.5,'',[['CPR DOGE YA',0],['DARR JAOGE?',0]]);if(t>w('a10',15)&&t<Z0('a10')+.5)zoomed(pop(t,w('a10',15)),W-64,56,()=>chip(W-64,56,['COMMENT KARO:','CPR / DARR'],42,{al:'right',bd:Y}));
 // title and end card
 let ti=t>TT+.2&&t<A0('a1')-.6,en=t>Z0('a10')+.7;if(ti||en){let q=pop(t,ti?TT+.2:Z0('a10')+.7,.45);zoomed(q,W/2,200,()=>{c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=40;c.font=F(en?120:150);c.fillStyle='#fff';c.fillText(en?'PAPA BACHENGE?':'AAKHRI SAWARI',W/2,150);c.font=F(54);c.fillStyle=Y;c.fillText(en?'PART 2 JALD AA RAHA HAI':'PART 1',W/2,258);c.shadowColor='transparent';c.shadowBlur=0});if(en&&t>Z0('a10')+1.5){zoomed(pop(t,Z0('a10')+1.5),W/2,930,()=>chip(W/2,880,['THE WHAT IF SHOW KO SUBSCRIBE KARO'],52,{al:'center',bg:Y,fg:K,pad:30}))}}
 // fades between nights
 let fd=0;for(let a of[A0('a1')-.6,A0('r3')-1.1,A0('p1')-1])fd=Math.max(fd,1-Math.abs(t-a)/.35);fd=Math.max(fd,1-pr(t,0,.25),pr(t,END-.6,END-.05));if(fd>0){c.fillStyle=`rgba(5,5,12,${cl(fd)})`;c.fillRect(0,0,W,H)}
 let fl=1-Math.abs(t-hitT)/.16;if(fl>0){c.fillStyle=`rgba(255,250,235,${fl*.7})`;c.fillRect(0,0,W,H)}
}
// ---- compositing: far layer blurred like a lens, near layer sharp, then bloom, grade and grain
const Q=+(new URLSearchParams(location.search).get('q')||.8),RW=Math.round(W*Q),RH=Math.round(H*Q);R.setSize(RW,RH,false);
const cv=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},sm=cv(480,270),sx=sm.getContext('2d'),gr=[0,1,2].map(k=>{let a=cv(480,270),x=a.getContext('2d'),d=x.createImageData(480,270);for(let i=0;i<480*270;i++){let v=rnd(i*.37+k*91)*255;d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);return a});
const fc=cv(640,360),fx=fc.getContext('2d');c.imageSmoothingQuality='high';
window.draw=t=>{world(t);let[f]=shot(t),rm=ROOM[f],near=INS[f]||rm,fg=f=='home'?hf:f=='oper'?df:taxi,wet=wetAt(t)&&!rm;
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#060a1c');g.addColorStop(.6,'#141a3a');g.addColorStop(1,'#2b2230');c.fillStyle=g;c.fillRect(0,0,W,H);
 if(near){fg.visible=false;let sh=[key.castShadow,face.castShadow,street.castShadow];R.shadowMap.autoUpdate=false;R.setSize(640,360,false);R.render(sc,cam);fx.globalCompositeOperation='copy';fx.filter=`blur(${rm?3.4:5}px) brightness(${rm?1:1.15})`;fx.drawImage(R.domElement,0,0);R.setSize(RW,RH,false);R.shadowMap.autoUpdate=true;c.drawImage(fc,-30,-20,W+60,H+40);if(wet)rain(t,.5);fg.visible=true;
  let hid=[],root=rm?fg.parent:sc;if(rm){for(let o of root.children)if(o!=fg&&o.visible){o.visible=false;hid.push(o)}}for(let o of sc.children)if(o!=taxi&&o!=root&&!o.isLight&&o.visible){o.visible=false;hid.push(o)}R.render(sc,cam);for(let o of hid)o.visible=true;c.drawImage(R.domElement,0,0,W,H)}
 else{R.render(sc,cam);c.drawImage(R.domElement,0,0,W,H);if(wet)rain(t,1)}
 sx.globalCompositeOperation='copy';sx.filter='brightness(.72) contrast(2.6) blur(7px)';sx.drawImage(c.canvas,0,0,480,270);c.globalCompositeOperation='screen';c.globalAlpha=near?.38:.55;c.drawImage(sm,0,0,W,H);c.globalAlpha=1;
 c.globalCompositeOperation='soft-light';c.globalAlpha=.08;c.drawImage(gr[Math.round(t*30)%3],0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 let v=c.createRadialGradient(W/2,H*.48,H*.45,W/2,H/2,H*1.1);v.addColorStop(0,'rgba(4,5,14,0)');v.addColorStop(1,'rgba(4,5,14,.68)');c.fillStyle=v;c.fillRect(0,0,W,H);overlay(t)};
window.SH=SH;window.DUR=END;
window.ready=(async()=>{await document.fonts.load('50px L');await document.fonts.load('900 50px N');for(let n of['raghu','papa','guddi','operator']){U[n]={};await Promise.all(['head','hair','body','hand0','hand1','brow',...(n=='raghu'||n=='papa'?['stache']:[])].map(async k=>U[n][k]=await load(n+'_'+k)))}cast();cast2();late();props();return 1})();
