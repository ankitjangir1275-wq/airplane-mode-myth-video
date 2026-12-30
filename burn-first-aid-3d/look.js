// quick character sheet: node render.js look
import * as THREE from 'three';import{RoomEnvironment}from'three/examples/jsm/environments/RoomEnvironment.js';import*as P from'./people.js';
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(1600,1300);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const s=new THREE.Scene();s.background=new THREE.Color('#1b2440');s.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;s.environmentIntensity=.32;
let k=new THREE.DirectionalLight('#ffd9ab',3.2);k.position.set(-3,3.2,4.5);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-4,right:4,top:3,bottom:-3});k.shadow.radius=6;k.shadow.bias=-.0004;k.shadow.normalBias=.02;s.add(k);for(let[c,i,p]of[['#5f8cff',4,[3.5,2,-3]],['#ff8a4a',2.2,[-4,1,-3]]]){let l=new THREE.DirectionalLight(c,i);l.position.set(...p);s.add(l)}
const cam=new THREE.PerspectiveCamera(30,1600/1300,.1,50);cam.position.set(0,-.45,8.6);cam.lookAt(0,-.45,0);
const F={PAPA:{wide:1,open:.8,round:.6,brow:1,sad:.2,sweat:1},MUMMY:{open:.5,sad:.9,brow:.6,wide:.4},CHINTU:{lid:.75,open:1,sad:1,smile:-.5,tears:1},PINKY:{smile:1,open:.35,brow:.5}};
const F2={PAPA:{smile:.7,open:.05},MUMMY:{smile:.8,open:.25,brow:.2},CHINTU:{smile:.9,open:.4,lx:.6,brow:.4},PINKY:{smile:-.4,sad:-.7,lx:-.6,open:.05}};
let i=0;for(let[f,y]of[[F,.95],[F2,-1.35]]){let x=-2.05;for(let n in f){let q=P.person(P.CAST[n]);q.root.position.set(x,y,0);q.root.scale.setScalar(.86);q.root.rotation.y=-x*.09;s.add(q.root);q.rest();q.face(f[n],1.1);if(n=='PINKY'&&f==F)q.arm(1,[.55,-.75,.25],[0,0,0],0,1);if(n=='MUMMY'&&f==F)q.arm(0,[-.5,-.8,.3],[0,0,0],.2);x+=1.37}}
s.children.forEach(o=>0);R.render(s,cam);const g=document.getElementById('c');g.width=1600;g.height=1300;g.getContext('2d').drawImage(R.domElement,0,0);window.ready=1;
