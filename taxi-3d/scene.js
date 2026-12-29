// 3D sample for the long taxi story: toon-shaded night city, taxi, driver and passenger.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const W=1920,H=1080,V3=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,S=Math.sin;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lp=(a,b,k)=>a+(b-a)*k,pr=(t,a,b)=>cl((t-a)/(b-a)),eio=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const rnd=n=>{let x=S(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,W/H,.05,260);sc.background=new THREE.Color('#131a44');sc.fog=new THREE.Fog('#1b2456',22,95);

// ---- materials: 4-step toon ramp plus a dark hull for the outline
const ramp=new THREE.DataTexture(new Uint8Array([70,140,205,255]),4,1,THREE.RedFormat);ramp.minFilter=ramp.magFilter=THREE.NearestFilter;ramp.needsUpdate=true;
const mats={},mat=(c,e=0)=>mats[c+e]??=new THREE.MeshToonMaterial({color:c,gradientMap:ramp,emissive:c,emissiveIntensity:e});
const hulls={},hull=w=>hulls[w]??=(()=>{let m=new THREE.MeshBasicMaterial({color:'#15132e',side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normalize(normal)*${w.toFixed(4)};`)};m.customProgramCacheKey=()=>'h'+w;return m})();
function M(g,c,{p=[0,0,0],r=[0,0,0],s=[1,1,1],o=.018,e=0,to,sh=true}={}){let m=new THREE.Mesh(g,typeof c=='string'?mat(c,e):c);m.position.set(...p);m.rotation.set(...r);m.scale.set(...s);m.castShadow=m.receiveShadow=sh;if(o){let h=new THREE.Mesh(g,hull(o));h.scale.setScalar(1);m.add(h)}to?.add(m);return m}
const G=(to,p=[0,0,0])=>{let g=new THREE.Group();g.position.set(...p);to.add(g);return g};
const box=(x,y,z,r=.06)=>new RoundedBoxGeometry(x,y,z,4,Math.min(r,x/2.1,y/2.1,z/2.1)),sph=(r,...a)=>new THREE.SphereGeometry(r,36,26,...a),cyl=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,28);
function label(txt,w,h,bg,fg,px){let c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=px+'px L';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+px*.04);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t})}
// limb between two points, re-aimed every frame
function limb(to,r,c){let m=M(cyl(r,r,1),c,{to});let a=M(sph(r),c,{to}),b=M(sph(r),c,{to});return(p,q)=>{m.position.copy(p).lerp(q,.5);m.scale.y=p.distanceTo(q);m.quaternion.setFromUnitVectors(V3(0,1,0),q.clone().sub(p).normalize());a.position.copy(p);b.position.copy(q)}}

// ---- people. They face +x like the taxi. Head radius about .3
function person(to,p,o){let g=G(to,p),h=G(g,[0,.98,0]),sk=o.skin;
 M(new THREE.CapsuleGeometry(.29,.34,8,28),o.shirt,{p:[0,.3,0],s:[.85,1,1.12],to:g});M(cyl(.1,.11,.2),sk,{p:[0,.68,0],to:g});
 M(sph(.3),sk,{s:[.95,1.12,1],to:h});for(let q of[-1,1])M(sph(.07),sk,{p:[-.02,0,q*.3],s:[.7,1.1,.6],to:h});
 M(sph(.325,0,PI*2,0,PI*.5),o.hair,{p:[-.035,.07,0],r:[0,0,.62],s:[.97,1.06,1.02],to:h});
 M(sph(.045),sk,{p:[.3,-.05,0],s:[1,1.1,.9],to:h,o:.01});
 let ey=[-1,1].map(q=>{let e=G(h,[.225,.05,q*.115]);M(sph(.092),'#ffffff',{s:[.72,1.12,1],to:e,o:.01,e:.25});let pu=M(sph(.043),'#17131f',{to:e,o:0,s:[.5,1.1,1]});M(sph(.014),'#ffffff',{p:[.02,.022,.016],to:pu,o:0,e:1});let lg=new THREE.Group(),li=M(sph(.1,0,PI*2,0,PI/2),sk,{to:lg,o:.006});lg.scale.set(.8,1.17,1.06);e.add(lg);let br=M(box(.04,.035,.15,.015),o.hair,{p:[.07,.16,0],to:e,o:.008});return{e,pu,li,br,q}});
 let mo=M(sph(.075),'#7a1f2e',{p:[.262,-.19,0],to:h,o:.012,s:[.35,.3,1]});
 if(o.must)for(let q of[-1,1])M(new THREE.CapsuleGeometry(.032,.1,6,14),o.hair,{p:[.29,-.125,q*.065],r:[PI/2+q*.3,0,0],to:h,o:.01});
 if(o.beard){M(sph(.312,0,PI*2,PI*.6,PI*.4),o.beard,{s:[.96,1.12,1.01],p:[.004,-.004,0],to:h,o:.012});mo.position.x=.27;for(let q of[-1,1])M(new THREE.CapsuleGeometry(.022,.08,6,14),o.beard,{p:[.292,-.12,q*.055],r:[PI/2+q*.3,0,0],to:h,o:.008})}
 if(o.scarf){M(new THREE.TorusGeometry(.17,.07,14,30),o.scarf,{p:[.01,.64,0],r:[PI/2,0,0],to:g});M(box(.07,.4,.14,.03),o.scarf,{p:[.26,.42,.09],r:[0,0,.08],to:g})}
 if(o.badge)M(box(.02,.09,.16,.01),'#ffcf33',{p:[.27,.44,-.16],to:g,o:.008});
 let drops=o.sweat?[0,1,2].map(i=>M(sph(.026),'#8fe0ff',{to:h,o:.006,e:.4,s:[1,1.4,1]})):[];
 let armL=limb(g,.075,o.shirt),foreL=limb(g,.062,o.shirt),armR=limb(g,.075,o.shirt),foreR=limb(g,.062,o.shirt),hd=[0,1].map(()=>M(sph(.085),sk,{to:g}));
 return{g,h,pose(t,a){let bl=((t+(o.id||0))%3.1)<.12?1:0;h.rotation.set(a.roll||0,a.yaw||0,-(a.pitch||0));
  for(let e of ey){e.pu.position.set(.066,(a.ly||0)*.04,(a.lz||0)*.036);let c=Math.max(bl,a.lid||0);e.li.rotation.z=lp(.95,-.55,c);e.br.position.y=.16+(a.up||0)*.022-(a.lid||0)*.025;e.br.rotation.x=e.q*(a.brow||0)*.4;let w=1+(a.wide||0)*.16;e.e.scale.set(1,w,w)}
  let k=a.talk||0;mo.scale.set(.35,.16+k*.62+(a.o||0)*.5,1-k*.25-(a.o||0)*.45);
  drops.forEach((d,i)=>{let k=((t*.55+i*.36)%1);d.position.set(.2-.05*i,.2-k*.36,(i%2?1:-1)*(.24+.03*i));d.visible=k<.9});
  let arm=(f1,f2,q,to)=>{let s=V3(0,.5,q*.3),e=s.clone().lerp(to,.5).add(V3(-.04,-.14,q*.1));f1(s,e);f2(e,to);hd[q>0?0:1].position.copy(to)};arm(armL,foreL,1,a.l);arm(armR,foreR,-1,a.r)}}}

// ---- taxi, facing +x
const taxi=G(sc),Bk='#23232f',Ye='#ffc21f';
M(box(4.5,.62,1.86,.2),Bk,{p:[0,.72,0],to:taxi,o:.03});M(box(1.25,.16,1.72,.08),Ye,{p:[1.48,1.06,0],to:taxi,o:.02});M(box(.85,.16,1.72,.08),Ye,{p:[-1.72,1.06,0],to:taxi,o:.02});
M(box(4.54,.1,1.9,.04),Ye,{p:[0,.86,0],to:taxi,o:.012});
M(box(2.05,.13,1.62,.06),Ye,{p:[-.3,2.33,0],to:taxi,o:.028});
{let pi=limb(taxi,.045,Ye);let P=(a,b)=>limb(taxi,.045,Ye)(V3(...a),V3(...b));pi(V3(.95,1.05,.8),V3(.62,2.3,.74));P([.95,1.05,-.8],[.62,2.3,-.74]);for(let q of[-1,1]){P([-.32,1.05,q*.84],[-.32,2.3,q*.76]);P([-1.5,1.05,q*.8],[-1.22,2.3,q*.74])}}
const glass=new THREE.MeshBasicMaterial({color:'#9fdcff',transparent:true,opacity:.1,side:THREE.DoubleSide,depthWrite:false});
{let w=M(new THREE.PlaneGeometry(1.55,1.1),glass,{p:[.79,1.58,0],to:taxi,o:0,sh:false});w.rotation.set(0,PI/2,0);w.rotation.order='ZYX';w.rotation.z=.3}
M(box(.5,.24,1.5,.1),'#3a3550',{p:[.86,1.02,0],to:taxi});                                   // dashboard
for(let z of[-.4,.4]){M(box(.5,.18,.68,.08),'#7a4a34',{p:[-.05,.93,z],to:taxi});M(box(.17,.72,.66,.08),'#8a5640',{p:[-.36,1.24,z],r:[0,0,.12],to:taxi})}
M(box(.52,.18,1.5,.08),'#7a4a34',{p:[-1.02,.93,0],to:taxi});M(box(.17,.75,1.5,.08),'#8a5640',{p:[-1.38,1.28,0],r:[0,0,.12],to:taxi});
const wheel=G(taxi,[.53,1.27,.4]);wheel.rotation.set(0,PI/2,0);const wr=G(wheel);wr.rotation.x=.35;M(new THREE.TorusGeometry(.2,.024,12,36),'#17171f',{to:wr,o:.008});M(box(.37,.035,.03,.01),'#17171f',{to:wr,o:0});
for(let x of[1.4,-1.42])for(let q of[-1,1]){let w=G(taxi,[x,.42,q*.86]);w.name='w';M(cyl(.42,.42,.26),'#1a1a24',{r:[PI/2,0,0],to:w,o:.02});M(cyl(.23,.23,.29),'#d5dcec',{r:[PI/2,0,0],to:w,o:.01});for(let i=0;i<4;i++)M(box(.34,.05,.31,.01),'#59627f',{r:[0,0,i*PI/4],to:w,o:0})}
const wheels=taxi.children.filter(c=>c.name=='w');
for(let q of[-1,1]){M(sph(.17),'#fff3c0',{p:[2.2,.84,q*.62],s:[.5,1,1],to:taxi,e:1.6});M(box(.08,.17,.3,.03),'#ff3d3d',{p:[-2.26,.88,q*.66],to:taxi,e:1.1});M(box(.1,.14,.2,.05),Bk,{p:[.9,1.24,q*.98],to:taxi})}
M(box(.09,.2,.78,.04),'#d5dcec',{p:[2.25,.82,0],to:taxi});M(box(.16,.15,1.9,.06),'#d5dcec',{p:[2.27,.5,0],to:taxi});M(box(.16,.15,1.9,.06),'#d5dcec',{p:[-2.27,.5,0],to:taxi});
const late=()=>{const nm=['CHAI STALL','MEDICAL','PAAN','MITHAI','KIRANA','MOBILE','BOOKS'],cs=['#d22b2b','#1f8f63','#7a3f9a','#e6713c','#2b57c9'];for(let[b,q,w,i]of shops){M(new THREE.PlaneGeometry(w*.72,.62),label(nm[i%7],420,74,cs[i%5],'#ffffff',58),{p:[0,2.78,-q*2.56],r:[0,q>0?PI:0,0],to:b,o:0,sh:false});for(let k=-2;k<3;k++)M(box(.06,1.7,.06,.01),'#8a5640',{p:[k*w*.17,1.1,-q*2.62],to:b,o:0});M(box(w*.7,.5,.3,.04),'#8a5640',{p:[0,.5,-q*2.7],to:b,o:.02})} // needs the font
 for(let q of[-1,1])M(new THREE.PlaneGeometry(.62,.17),label('WHAT IF',256,70,'#ffcf33','#1d1b3a',56),{p:[q*2.36,.5,0],r:[0,q*PI/2,0],to:taxi,o:0,sh:false});
 M(box(.26,.24,.74,.05),'#fff3c0',{p:[-.2,2.52,0],to:taxi,e:.5});for(let q of[-1,1])M(new THREE.PlaneGeometry(.66,.18),label('TAXI',256,70,'#fff3c0','#d22b2b',66),{p:[-.2+q*.135,2.52,0],r:[0,q*PI/2,0],to:taxi,o:0,sh:false});
 for(let q of[-1,1])M(new THREE.PlaneGeometry(.9,.2),label('AAKHRI SAWARI',360,80,'#23232f','#ffcf33',46),{p:[.3,.66,q*.945],r:[0,q>0?0:PI,0],to:taxi,o:0,sh:false})};
// hanging nimbu-mirchi charm and the mirror
const mirror=M(box(.05,.1,.3,.03),'#23232f',{p:[.6,2.18,0],to:taxi,o:.01});const charm=G(taxi,[.64,2.13,0]);M(cyl(.004,.004,.16),'#ffffff',{p:[0,-.08,0],to:charm,o:0});M(sph(.045),'#ffe14d',{p:[0,-.18,0],to:charm,o:.008});for(let i=0;i<3;i++)M(new THREE.ConeGeometry(.016,.1,10),'#35c98a',{p:[0,-.25-i*.03,(i-1)*.03],r:[PI+.3*(i-1),0,0],to:charm,o:.005});

const raghu=person(taxi,[-.08,.92,.4],{skin:'#a86f45',hair:'#8d8a97',beard:'#b9b6c4',shirt:'#c9a566',scarf:'#d8343c',badge:1,id:.7});
const papa=person(taxi,[-1.06,.92,-.32],{skin:'#b87a4b',hair:'#1f1a22',shirt:'#3f7fd1',must:1,sweat:1,id:1.9});
raghu.g.scale.setScalar(.88);papa.g.scale.setScalar(.88);

// ---- city: scrolls towards -x and wraps
const city=G(sc),items=[],L=132;
M(new THREE.PlaneGeometry(320,11),'#34365a',{r:[-PI/2,0,0],to:sc,o:0});for(let q of[-1,1]){M(box(320,.24,3.6,.05),'#6a6890',{p:[0,.1,q*7.3],to:sc,o:.02});M(new THREE.PlaneGeometry(320,.14),mat('#ffd76a',.25),{p:[0,.012,q*5.1],r:[-PI/2,0,0],to:sc,o:0})}
const put=(o,x)=>{city.add(o);items.push([o,x])};
for(let i=0;i<22;i++)put(M(box(2.4,.02,.18,.01),'#ffffff',{p:[0,.012,-1.6],o:0,e:.25}),i*6);
const winTex=n=>{let c=document.createElement('canvas');c.width=128;c.height=256;let x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,128,256);for(let a=0;a<4;a++)for(let b=0;b<8;b++)if(rnd(n*40+a*9+b)>.48){x.fillStyle=['#ffd98a','#ffc15e','#9fd8ff'][Math.floor(rnd(n+a+b*3)*3)];x.fillRect(12+a*29,12+b*30,17,18)}let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const cols=['#7b4f8f','#3f6d9a','#a8574f','#4c7f7a','#8a6a45','#5a539a'];
const shops=[];for(let i=0;i<34;i++){let q=i%2?1:-1,h=6+rnd(i)*13,w=5.2+rnd(i+9)*2.4,m=new THREE.MeshToonMaterial({color:cols[i%6],gradientMap:ramp,emissive:'#ffffff',emissiveMap:winTex(i),emissiveIntensity:.95}),b=new THREE.Group(),top=mat(cols[(i+2)%6]);
 let g=new THREE.BoxGeometry(w,h,5),me=new THREE.Mesh(g,[top,top,top,top,m,m]);me.position.y=h/2;b.add(me);let hu=new THREE.Mesh(g,hull(.05));me.add(hu);M(box(w+.3,.35,5.3,.05),cols[(i+3)%6],{p:[0,h,0],to:b,o:.03});
 if(i%3==0)M(cyl(.8,.8,1.3),'#33364f',{p:[1,h+.9,0],to:b,o:.03});
 M(box(w*.72,1.7,.2,.04),'#ffd98a',{p:[0,1.1,-q*2.5],to:b,e:.55,o:.03});M(box(w*.85,.14,1.1,.05),['#ff4d4d','#22b8c7','#35c98a'][i%3],{p:[0,2.25,-q*2.9],r:[q*.22,0,0],to:b,o:.02});
 shops.push([b,q,w,i]);b.position.z=q*12;put(b,(i>>1)*7.76+(q>0?3:0))}
const halo=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,210,130,.9)');g.addColorStop(.3,'rgba(255,180,90,.3)');g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const glow=(to,p,s,o=.8,c='#ffffff')=>{let m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(...p);m.scale.setScalar(s);to.add(m);return m};
const lamps=[];for(let i=0;i<22;i++){let q=i%2?1:-1,g=new THREE.Group();M(cyl(.06,.09,5.2),'#4a4d72',{p:[0,2.6,0],to:g});M(box(.1,.1,1.5,.04),'#4a4d72',{p:[0,5.2,-q*.7],to:g});M(box(.5,.14,.34,.05),'#ffe2a0',{p:[0,5.1,-q*1.35],to:g,e:1.8,o:.02});glow(g,[0,5,-q*1.35],3.4);
 let pool=new THREE.Mesh(new THREE.PlaneGeometry(6.5,5),new THREE.MeshBasicMaterial({map:halo,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false}));pool.rotation.x=-PI/2;pool.position.set(0,.03,-q*2.6);g.add(pool);g.position.z=q*6.1;put(g,(i>>1)*12+(q>0?6:0));if(q>0)lamps.push(g)}
for(let i=0;i<14;i++){let q=i%2?1:-1,g=new THREE.Group();M(cyl(.12,.17,1.5),'#6b4630',{p:[0,.9,0],to:g});for(let a of[[0,2.3,0,.95],[.55,1.95,.1,.65],[-.5,2,-.2,.7]])M(sph(a[3]),'#2f8f63',{p:a.slice(0,3),to:g,o:.03});g.position.z=q*8.2;put(g,i*9.4+2.5)}
// a parked auto-rickshaw or two for the street
for(let i=0;i<4;i++){let g=new THREE.Group();M(box(1.9,.7,1.1,.2),'#2f9f5a',{p:[0,.75,0],to:g,o:.025});M(box(1.6,.85,1.06,.25),'#ffcf33',{p:[-.12,1.45,0],to:g,o:.025});M(box(.5,.5,1.1,.05),'#26304f',{p:[.1,1.42,0],to:g,o:0});for(let x of[.69,-.93])M(box(.05,.46,.8,.02),'#8fc6e8',{p:[x,1.5,0],to:g,o:.015,e:.15});for(let x of[-.6,.75])M(cyl(.26,.26,1),'#1a1a24',{p:[x,.28,0],r:[PI/2,0,0],to:g});g.position.z=4.5;g.userData.auto=1;put(g,i*33+13)}
const moon=M(sph(4.2),new THREE.MeshBasicMaterial({color:'#fff3cf',fog:false}),{p:[110,46,-60],to:sc,o:0,sh:false});const stars=(()=>{let a=[];for(let i=0;i<420;i++){let u=rnd(i)*PI*2,v=.08+rnd(i+500)*1.2;a.push(Math.cos(u)*Math.cos(v)*200,S(v)*200,S(u)*Math.cos(v)*200)}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));let p=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffffff',size:2.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));sc.add(p);return p})();
// ---- lights
sc.add(new THREE.HemisphereLight('#8fa4ff','#3a2c58',1.35));const key=new THREE.DirectionalLight('#b9c6ff',1.7);key.position.set(6,12,7);key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});key.shadow.bias=-.0015;key.shadow.normalBias=.03;sc.add(key);
const street=new THREE.PointLight('#ffb35c',0,14,1.4);sc.add(street);const cab=new THREE.PointLight('#ffd9a0',2.4,3.4,1.3);cab.position.set(.42,2.1,0);taxi.add(cab);
const beam=new THREE.SpotLight('#fff0bf',90,34,.42,.7,1.5);beam.position.set(2.3,.9,0);beam.target.position.set(14,-.2,0);taxi.add(beam,beam.target);
for(let q of[-1,1]){glow(taxi,[2.35,.84,q*.62],1.25,.75);glow(taxi,[-2.38,.88,q*.66],.8,.55,'#ff5050');let c=new THREE.Mesh(new THREE.ConeGeometry(1.25,7,30,1,true),new THREE.MeshBasicMaterial({color:'#ffe9a8',transparent:true,opacity:.055,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));c.rotation.z=PI/2;c.position.set(5.8,.62,q*.66);taxi.add(c)}

// ---- timeline
const T=[0,5,9.6,14,18.2,22.6,25];
const speed=t=>t<18.2?9:9+9*eio(pr(t,18.2,19.4));let dist=[0];for(let i=1;i<=25*60;i++)dist[i]=dist[i-1]+speed(i/60)/60;const D=t=>dist[Math.min(dist.length-1,Math.round(t*60))]+20;
const SAY=[[5.5,7.1,'RAGHU BHAIYA','Bas... aakhri sawari'],[7.3,9.2,'RAGHU BHAIYA','phir seedha ghar...'],[10.1,11.7,'PAPA','Bhaiya... seene mein...'],[11.9,13.6,'PAPA','bahut dard ho raha hai!'],[14.5,15.7,'RAGHU BHAIYA','Kya?!'],[15.9,17.9,'RAGHU BHAIYA','Gas hai... ya HEART ATTACK?']];
const talk=(t,w)=>SAY.some(s=>s[2]==w&&t>=s[0]&&t<s[1]-.25)?Math.abs(S(t*15))*(.55+.45*S(t*6.1)**2):0;
const look=(p,q,f)=>{cam.position.set(...p);cam.lookAt(...q);cam.fov=f;cam.updateProjectionMatrix()};
function world(t){let d=D(t),v=speed(t);for(let[o,x]of items)o.position.x=((x-d)%L+L*2)%L-L*.42;
 for(let[o,x]of items)if(o.userData.auto)o.visible=t>=5||((x-D(5))%L+L*2)%L-L*.42<-14; // opening shot: keep the camera path clear
 for(let w of wheels)w.rotation.z=-d/.42;taxi.position.y=S(t*9)*.012+S(t*23)*.005;let sw=t>18.2?S(t*2.6)*.05:S(t*.9)*.015;taxi.rotation.set(sw*.35,0,S(t*7)*.004+(t>18.2?.022*(1-pr(t,19,21)):0));taxi.position.z=1.9+(t>18.2?S((t-18.2)*1.3)*.5:0);taxi.rotation.y=t>18.2?-Math.cos((t-18.2)*1.3)*.04:0;
 let near=lamps.reduce((a,b)=>Math.abs(b.position.x-1)<Math.abs(a.position.x-1)?b:a);street.position.set(near.position.x,4.4,4.4);street.intensity=46;charm.rotation.x=S(t*3.1)*.22;charm.rotation.z=S(t*2.3)*.12;wr.rotation.z=S(t*1.7)*.12;
 let sleepy=t<9.6?eio(pr(t,6.8,8.6))*(1-pr(t,9.0,9.15)):0,al=eio(pr(t,14,14.35)),w=S(t*1.7)*.12,go=t>18.2;
 raghu.pose(t,{lid:t<9.6?.28+sleepy*.6:0,pitch:t<9.6?.02+sleepy*.3:go?.02:-.03,roll:sleepy*.12,yaw:al*(go?0:.28*(1-pr(t,15.7,16.1))),lz:t>13.9&&!go?-.7*(1-pr(t,15.7,16.1)):0,ly:t<9.6?-.3:.1,wide:al,up:al,brow:t>14?.55:.25,talk:talk(t,'RAGHU BHAIYA'),o:t>14&&t<14.5?1:0,l:V3(.56,.36+w*.4,.2),r:V3(.56,.36-w*.4,-.2)});
 let pain=pr(t,9.6,10.4),b=S(t*5)*.015;papa.pose(t,{lid:.3+.35*Math.max(0,S(t*2.2)),pitch:.12+b*2,roll:S(t*1.4)*.08,brow:.95,up:.5,ly:.1,lz:.2,talk:talk(t,'PAPA'),l:V3(.3,.36+b,.05),r:V3(.29,.3+b,-.04)});papa.g.rotation.z=-.1*pain;
 let f=T.findLastIndex(a=>t>=a),z=taxi.position.z;mirror.visible=charm.visible=f!=3;
 if(f<=0){let k=eio(pr(t,0,5));look([lp(15,6.6,k),lp(7.5,1.7,k),z+lp(3.6,3.4,k)],[lp(-1,.4,k),lp(2.4,1.25,k),z-lp(1,0,k)],lp(38,34,k))}
 else if(f==1){let k=pr(t,5,9.6);look([lp(2.25,1.72,k),1.8,z+lp(.3,.42,k)],[-.08,1.73,z+.3],38)}
 else if(f==2){let k=pr(t,9.6,14);look([lp(.12,-.06,k),1.9,z-lp(.14,.2,k)],[-1.1,1.76,z-.3],lp(48,42,k))}
 else if(f==3){let k=eio(pr(t,14,14.5)),j=(1-pr(t,14,14.7))*.012;look([lp(1.75,1.12,k)+S(t*60)*j,1.8+S(t*71)*j,z+lp(.2,.32,k)],[-.08,1.76,z+.36],lp(42,40,k))}
 else if(f==4){let k=pr(t,18.2,22.6);look([lp(-7.6,-6.4,k),lp(2.6,3.4,k),z+lp(3,-2.6,eio(k))],[2.6,1,z*.8],44)}
 else{let k=eio(pr(t,22.6,25));look([lp(6.2,10,k),lp(.7,2.4,k),z+lp(1.2,-1.4,k)],[0,1.6,z],36)}
}
// ---- 2D overlay, same caption style as the shorts
const c=document.getElementById('c').getContext('2d'),K='#1d1b3a',Y='#ffcf33';
const pop=(t,a,d=.35)=>{let k=pr(t,a,a+d);return k<=0?0:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2)};
function tx(s,x,y,z,f='#fff',lw=0,al='center'){c.font=z+'px L';c.textAlign=al;c.textBaseline='middle';c.lineJoin='round';if(lw){c.lineWidth=lw;c.strokeStyle=K;c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)}
function rr(x,y,w,h,r,f,lw=8,st=K){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(lw){c.lineWidth=lw;c.strokeStyle=st;c.stroke()}}
const at=(x,y,s,r,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore()};
const rain=t=>{c.strokeStyle='rgba(190,215,255,.26)';c.lineWidth=2;c.beginPath();for(let i=0;i<170;i++){let v=1500+rnd(i)*900,y=(rnd(i+7)*1300+t*v)%1300-110,x=(rnd(i+3)*2200-t*260)%2200;x=(x+2200)%2200-120;let l=34+rnd(i+1)*46;c.moveTo(x,y);c.lineTo(x-l*.16,y+l)}c.stroke()};
function overlay(t){let f=T.findLastIndex(a=>t>=a);if(f==0||f==4||f==5)rain(t);
 let v=c.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H*1.12);v.addColorStop(0,'rgba(8,8,30,0)');v.addColorStop(1,'rgba(8,8,30,.62)');c.fillStyle=v;c.fillRect(0,0,W,H);
 if(t<5){let q=pop(t,.7);if(q&&t<4.7)at(90,110,q,0,()=>{rr(0,-46,430,92,26,Y);tx('RAAT 1:40 BAJE',215,4,56,K)})}
 let s=SAY.find(s=>t>=s[0]&&t<s[1]);if(s){let w=s[3].toUpperCase().split(' '),j=Math.floor(pr(t,s[0],s[1]-.35)*w.length*.999);c.font='84px L';let sp=22,ws=w.map(a=>c.measureText(a).width),tw=ws.reduce((a,b)=>a+b)+sp*(w.length-1);
  c.font='42px L';let n=c.measureText(s[2]).width+52;rr(W/2-n/2,838,n,60,22,s[2]=='PAPA'?'#7fd0ff':'#ffa94d',7);tx(s[2],W/2,870,42,K);let x=W/2-tw/2;w.forEach((a,i)=>{tx(a,x+ws[i]/2,956,84,i==j?(/HEART|ATTACK|DARD/.test(a)?'#ff6b5e':Y):'#fff',24);x+=ws[i]+sp})}
 if(f==4){let q=pop(t,18.5);if(q)at(W/2,130,q,-.015,()=>tx('AAP DRIVER HOTE, TOH KYA KARTE?',0,0,96,Y,28));
  [['A','PAANI PILATE','#ff4d4d'],['B','GHAR CHHODTE','#ff8a3c'],['C','HOSPITAL JAATE','#35c98a']].forEach((a,i)=>{let q=pop(t,19+i*.25);if(q)at(350+i*610,930,q,0,()=>{rr(-285,-62,570,124,36,a[2],10,'#fff');c.beginPath();c.arc(-218,0,42,0,7);c.fillStyle='#fff';c.fill();tx(a[0],-218,4,62,K);tx(a[1],-160,4,52,'#fff',12,'left')})});
  let n=t>=19.8?3-Math.floor((t-19.8)/.9):0;if(n>0){let q=pop(t,19.8+(3-n)*.9,.25);at(1740,330,q,0,()=>{c.beginPath();c.arc(0,0,92,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=12;c.strokeStyle=K;c.stroke();tx(String(n),0,8,130,K)})}}
 if(f>=5){let q=pop(t,23);if(q)at(W/2,H*.3,q,-.03,()=>{tx('AAKHRI SAWARI',0,0,190,Y,46);tx('THE WHAT IF SHOW',0,140,62,'#fff',20)})}
 let e=T.slice(1,6).reduce((m,a)=>Math.max(m,1-Math.abs(t-a)/.1),0),fd=Math.max(1-pr(t,0,.5),pr(t,24.6,25));if(fd>0){c.fillStyle=`rgba(5,5,20,${fd})`;c.fillRect(0,0,W,H)}
}
window.draw=t=>{world(t);R.render(sc,cam);c.drawImage(R.domElement,0,0);overlay(t)};
window.ready=document.fonts.load('50px L').then(()=>{late();return 1});
