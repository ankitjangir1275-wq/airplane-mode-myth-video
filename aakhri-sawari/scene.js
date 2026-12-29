// 'Aakhri Sawari': physically based night taxi scene with sculpted people (models/ from model.py).
import * as THREE from 'three';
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
 let hd=add('head',sk,h);hd.onBeforeRender=(r,s,c)=>{u.nm.value.getNormalMatrix(hd.modelViewMatrix)};add('hair',hr,h);add('stache',hr,h);add('body',fleshy('cloth',u0),body);let skh=fleshy('skin',u0);let hands=[add('hand0',skh,body),add('hand1',skh,body)];body.children[0].onBeforeRender=()=>u0.nm.value.getNormalMatrix(body.children[0].modelViewMatrix);
 let fur=o.fur;hr.color.set('#777');h.add(strands(geo.hair,o.nh,o.hl,.0062,o.hc,o.comb,1),strands(geo.stache,2600,.085,.0052,fur,a=>V3(Math.sign(a.x)*(.35+Math.abs(a.x)*3),-1,.1),2));M(new THREE.TorusGeometry(.235,.034,8,30,PI*.62),mat('#e9dfcd',0,.3),{p:[0,-.527,.475],r:[PI/2,0,PI*.19],s:[1,1,.9],to:h,sh:false});let lidM=new THREE.MeshPhysicalMaterial({color:new THREE.Color(...o.lid),roughness:.55,sheen:.3,sheenColor:new THREE.Color('#ff9a70')}),em=new THREE.MeshPhysicalMaterial({map:irisTex,roughness:.25,clearcoat:1,clearcoatRoughness:.03});
 let ey=[-1,1].map(q=>{let e=G(h,[q*.285,.07,.63]),b=M(eyeGeo,em,{to:e,sh:false});b.receiveShadow=true;let c1=M(sph(.0135),new THREE.MeshBasicMaterial({color:'#ffffff'}),{p:[-.035,.05,.172],s:[1,1.2,.3],to:e,sh:false});
  let up=M(new THREE.SphereGeometry(.186,36,18,0,PI*2,0,PI/2),lidM,{to:e}),lo=M(new THREE.SphereGeometry(.184,36,18,0,PI*2,0,PI/2),lidM,{to:e});let la=M(new THREE.TorusGeometry(.187,.007,6,40,PI),mat('#120b0a',0,.8),{to:up,r:[PI/2,0,0],sh:false});
  let br=M(geo.brow,hr,{to:h,s:[q,1,1]});br.frustumCulled=false;br.add(strands(geo.brow,850,.07,.0048,fur,a=>V3(1,.55-a.x*1.9,.05),4));return{e,b,up,lo,br,q,c1}});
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
for(let i=0;i<22;i++)put(M(box(2.4,.02,.18,.01),'#ffffff',{p:[0,.012,-1.6],o:0,e:.25}),i*6);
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

// ---- timeline
const T=[0,5,9.6,14,18.2,22.6,25];
const speed=t=>t<18.2?9:9+9*eio(pr(t,18.2,19.4));let dist=[0];for(let i=1;i<=25*60;i++)dist[i]=dist[i-1]+speed(i/60)/60;const D=t=>dist[Math.min(dist.length-1,Math.round(t*60))]+20;
const SAY=[[5.5,7.1,'RAGHU','Bas... aakhri sawari'],[7.3,9.2,'RAGHU','phir seedha ghar...'],[10.1,11.7,'PAPA','Bhaiya... seene mein...'],[11.9,13.6,'PAPA','bahut dard ho raha hai!'],[14.5,15.7,'RAGHU','Kya?!'],[15.9,17.9,'RAGHU','Gas hai... ya HEART ATTACK?']];
const talk=(t,w)=>SAY.some(s=>s[2]==w&&t>=s[0]&&t<s[1]-.25)?Math.abs(S(t*15))*(.55+.45*S(t*6.1)**2):0;
const look=(p,q,f)=>{cam.position.set(...p);cam.lookAt(...q);cam.fov=f;cam.updateProjectionMatrix()};
function world(t){let d=D(t),v=speed(t);for(let[o,x]of items)o.position.x=((x-d)%L+L*2)%L-L*.42;
 for(let[o,x]of items)if(o.userData.auto)o.visible=(t>=5&&t<18.2)||((x-D(t<5?5:25))%L+L*2)%L-L*.42<-14&&t<5; // opening shot: keep the camera path clear
 for(let w of wheels)w.rotation.z=-d/.42;taxi.position.y=S(t*9)*.012+S(t*23)*.005;let sw=t>18.2?S(t*2.6)*.05:S(t*.9)*.015;taxi.rotation.set(sw*.35,0,S(t*7)*.004+(t>18.2?.022*(1-pr(t,19,21)):0));taxi.position.z=1.9+(t>18.2?S((t-18.2)*1.3)*.5:0);taxi.rotation.y=t>18.2?-Math.cos((t-18.2)*1.3)*.04:0;
 let near=lamps.reduce((a,b)=>Math.abs(b.position.x-1)<Math.abs(a.position.x-1)?b:a);street.position.set(near.position.x,5,4.7);street.target.position.set(near.position.x*.6,0,2);street.intensity=85;charm.rotation.x=S(t*3.1)*.22;charm.rotation.z=S(t*2.3)*.12;wr.rotation.z=S(t*1.7)*.12;
 let sleepy=t<9.6?eio(pr(t,6.8,8.6))*(1-pr(t,9.0,9.15)):0,al=eio(pr(t,14,14.3)),turn=1-pr(t,15.7,16.1),go=t>18.2;
 raghu.pose(t,{lid:t<9.6?.30+sleepy*.55:0,pitch:t<9.6?.03+sleepy*.30:-.02,roll:sleepy*.13+S(t*.8)*.015,yaw:al*(go?0:-.42*turn),lx:t>13.9&&!go?-.9*turn:S(t*.7)*.12,ly:t<9.6?-.25:.0,wide:al,up:al*.9,brow:t>14?.55:.3,talk:talk(t,'RAGHU'),o:t>14&&t<14.5?.8:0,round:.25*S(t*7)**2*(talk(t,'RAGHU')>0)});
 let pain=pr(t,9.6,10.4),pu=Math.max(0,S(t*2.2));papa.pose(t,{lid:.22+.38*pu,pitch:.10+pu*.07,roll:S(t*1.4)*.06+.05,yaw:.12,lx:.35,ly:.1,brow:1,up:.1,talk:Math.max(talk(t,'PAPA'),.12+.1*pu),br:4.2,lean:.03*pu});
 {let a=raghu.g.getWorldPosition(V3()),b=papa.g.getWorldPosition(V3()),w=t>=9.6&&t<14?b:a;face.position.copy(w).add(V3(1.35,.45,-.75));face.target.position.copy(w).add(V3(0,-.08,0));face.intensity=(t<14?2.3:1.3)*(.85+.3*S(t*1.9)**2);rim.position.copy(w).add(V3(-1.0,.5,w==b?.95:1.0));rim.target.position.copy(w);rim.intensity=4;let cl_=t>=5&&t<18.2;face.visible=rim.visible=cl_}
 let f=T.findLastIndex(a=>t>=a),z=taxi.position.z;mirror.visible=charm.visible=f!=3;
 if(f<=0){let k=eio(pr(t,0,5));look([lp(15,6.6,k),lp(7.5,1.7,k),z+lp(3.6,3.4,k)],[lp(-1,.4,k),lp(2.4,1.25,k),z-lp(1,0,k)],lp(38,34,k))}
 else if(f==1){let k=pr(t,5,9.6);look([lp(1.75,1.35,k),1.82,z+lp(.12,.2,k)],[.06,1.74,z+.33],36)}
 else if(f==2){let k=pr(t,9.6,14);look([lp(.22,.02,k),1.88,z-lp(.02,.1,k)],[-.95,1.70,z-.3],lp(53,49,k))}
 else if(f==3){let k=eio(pr(t,14,14.5)),j=(1-pr(t,14,14.7))*.01;look([lp(1.5,.98,k)+S(t*60)*j,1.86+S(t*71)*j,z+lp(.05,.2,k)],[.06,1.83,z+.40],lp(40,36,k))}
 else if(f==4){let k=pr(t,18.2,22.6);look([lp(-7.6,-6.4,k),lp(2.6,3.4,k),z+lp(3,-2.6,eio(k))],[2.6,1,z*.8],44)}
 else{let k=eio(pr(t,22.6,25));look([lp(6.2,10,k),lp(.8,2.4,k),z+lp(1.2,-1.4,k)],[0,2.15,z],40)}
}
// ---- 2D overlay: rounded white captions, speaker's name in colour, spoken word in amber
const c=document.getElementById('c').getContext('2d'),K='#0d0f16',Y='#ffcb3d',NC={RAGHU:'#ffb072',PAPA:'#8fd0ff'};
const F=z=>`900 ${z}px N`,pop=(t,a,d=.3)=>{let k=pr(t,a,a+d);return k<=0?0:1+1.7*Math.pow(k-1,3)+.7*Math.pow(k-1,2)};
function chip(x,y,lines,z,{bg='rgba(13,15,22,.86)',fg='#fff',al='left',pad=20}={}){c.font=F(z);let w=Math.max(...lines.map(l=>c.measureText(l).width))+pad*2,h=lines.length*z*1.2+pad*1.3,X=al=='right'?x-w:al=='center'?x-w/2:x;c.beginPath();c.roundRect(X,y,w,h,12);c.fillStyle=bg;c.fill();c.fillStyle=fg;c.textAlign='left';c.textBaseline='middle';lines.forEach((l,i)=>c.fillText(l,X+pad,y+pad*.65+z*(.64+i*1.2)));return[X,w,h]}
function say(n,txt,k){let z=62;c.font=F(z);let N=n[0]+n.slice(1).toLowerCase()+':',w=[N,...txt.split(' ')],sp=c.measureText(' ').width,ws=w.map(a=>c.measureText(a).width),tw=ws.reduce((a,b)=>a+b)+sp*(w.length-1),x=W/2-tw/2,j=Math.floor(k*(w.length-1)*.999)+1;c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';w.forEach((a,i)=>{if(i<=j){c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=14;c.shadowOffsetY=4;c.lineWidth=11;c.strokeStyle='rgba(10,10,16,.92)';c.strokeText(a,x,950);c.shadowColor='transparent';c.fillStyle=i==0?NC[n]:i==j?Y:'#fff';c.fillText(a,x,950)}x+=ws[i]+sp})}
const rain=(t,a)=>{for(let l=0;l<2;l++){c.strokeStyle=`rgba(200,215,240,${(l?.10:.17)*a})`;c.lineWidth=l?3:1.4;c.beginPath();for(let i=l*90;i<90+l*50;i++){let v=1900+rnd(i)*900,y=(rnd(i+7)*1300+t*v)%1300-110,x=((rnd(i+3)*2200-t*200)%2200+2200)%2200-120,q=(l?90:44)+rnd(i+1)*40;c.moveTo(x,y);c.lineTo(x-q*.11,y+q)}c.stroke()}};
function overlay(t){let f=T.findLastIndex(a=>t>=a);
 if(t<5){let q=pop(t,.7);if(q)chip(70,60,['RAAT 1:40 BAJE'],40)}
 let s=SAY.find(s=>t>=s[0]&&t<s[1]);if(s)say(s[2],s[3],pr(t,s[0],s[1]-.45));
 if(t>14.3&&t<18.2)chip(70,60,['GAS HAI YA','HEART ATTACK?'],38,{bg:'#f6f2e8',fg:K});
 if(f==2)chip(W-70,60,['HOSPITAL  6 KM'],38,{al:'right',fg:Y});
 if(f==4){let q=pop(t,18.5);if(q)chip(W/2,70,['Aap driver hote, toh kya karte?'],64,{al:'center',bg:Y,fg:K,pad:30});['A  Paani pilate','B  Ghar chhodte','C  Hospital jaate'].forEach((a,i)=>{if(pop(t,19+i*.25))chip(W/2+(i-1)*560,890,[a],50,{al:'center',pad:30})});let n=t>=19.8?3-Math.floor((t-19.8)/.9):0;if(n>0)chip(W-70,220,[String(n)],90,{al:'right',fg:Y,pad:36})}
 if(f>=5&&pop(t,23)){c.font=F(150);c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=40;c.fillStyle='#fff';c.fillText('AAKHRI SAWARI',W/2,150);c.font=F(44);c.fillStyle=Y;c.fillText('THE WHAT IF SHOW',W/2,250);c.shadowColor='transparent'}
 let fd=Math.max(1-pr(t,0,.5),pr(t,24.6,25));if(fd>0){c.fillStyle=`rgba(5,5,12,${fd})`;c.fillRect(0,0,W,H)}
}
// ---- compositing: far layer blurred like a lens, near layer sharp, then bloom, grade and grain
const cv=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},sm=cv(480,270),sx=sm.getContext('2d'),gr=[0,1,2].map(k=>{let a=cv(480,270),x=a.getContext('2d'),d=x.createImageData(480,270);for(let i=0;i<480*270;i++){let v=rnd(i*.37+k*91)*255;d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);return a});
const far=[],fc=cv(640,360),fx=fc.getContext('2d');
window.draw=t=>{world(t);let f=T.findLastIndex(a=>t>=a),near=f>=1&&f<=3,bl=near?15:0;
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#060a1c');g.addColorStop(.6,'#141a3a');g.addColorStop(1,'#2b2230');c.fillStyle=g;c.fillRect(0,0,W,H);
 if(near){taxi.visible=false;R.setSize(640,360,false);R.render(sc,cam);fx.globalCompositeOperation='copy';fx.filter=`blur(${bl/3}px) brightness(1.15)`;fx.drawImage(R.domElement,0,0);R.setSize(W,H,false);c.drawImage(fc,-30,-20,W+60,H+40);rain(t,.5);taxi.visible=true;for(let o of far)o.visible=false;R.render(sc,cam);for(let o of far)o.visible=true;c.drawImage(R.domElement,0,0)}
 else{R.render(sc,cam);c.drawImage(R.domElement,0,0);rain(t,1)}
 sx.globalCompositeOperation='copy';sx.filter='brightness(.72) contrast(2.6) blur(7px)';sx.drawImage(c.canvas,0,0,480,270);c.globalCompositeOperation='screen';c.globalAlpha=near?.38:.55;c.drawImage(sm,0,0,W,H);c.globalAlpha=1;
 c.globalCompositeOperation='soft-light';c.globalAlpha=.08;c.drawImage(gr[Math.round(t*30)%3],0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 let v=c.createRadialGradient(W/2,H*.48,H*.45,W/2,H/2,H*1.1);v.addColorStop(0,'rgba(4,5,14,0)');v.addColorStop(1,'rgba(4,5,14,.68)');c.fillStyle=v;c.fillRect(0,0,W,H);overlay(t)};
window.ready=(async()=>{await document.fonts.load('50px L');await document.fonts.load('900 50px N');for(let n of['raghu','papa']){U[n]={};await Promise.all(['head','hair','body','hand0','hand1','brow','stache'].map(async k=>U[n][k]=await load(n+'_'+k)))}cast();late();for(let o of sc.children)if(o!=taxi&&!o.isLight)far.push(o);return 1})();
window.DBG={world,R,sc,cam,px(){let g=R.getContext(),b=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b)}};
