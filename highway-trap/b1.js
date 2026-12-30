import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {V3,PI,S,C,cl,lp,sst,rnd,phys,skin,mesh,group,ball,tube,person,CAST} from './people.js';
const W=1080,H=1920,D=1148/30,K='#15132b',Y='#ffcf33',RD='#ff5147',GR='#2fc77d';
const pr=(t,a,b)=>cl((t-a)/(b-a)),eo=k=>1-(1-k)**3,eio=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2,pop=(t,a,d=.35)=>{let k=pr(t,a,a+d);return k<=0?0:1+2.2*(k-1)**3+1.2*(k-1)**2};
const R=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});const Q=+(new URLSearchParams(location.search).get('q')||1);R.setPixelRatio(1);R.setSize(W*Q,H*Q);document.getElementById('c').width=W*Q;document.getElementById('c').height=H*Q;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0,0);R.autoClear=false;
const cam=new THREE.PerspectiveCamera(30,W/H,.1,60);
const light=(to,c,i,p,sh,b=4)=>{let l=new THREE.DirectionalLight(c,i);l.position.set(...p);if(sh){l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-b,right:b,top:b,bottom:-b,near:.5,far:20});l.shadow.radius=7;l.shadow.bias=-.0005;l.shadow.normalBias=.02}l.layers.enableAll();to.add(l,l.target);return l};
const tex=(w,h,f,rep)=>{let c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t};
const rbox=(x,y,z,r=.04)=>new RoundedBoxGeometry(x,y,z,4,Math.min(r,x/2.1,y/2.1,z/2.1)),cyl=(a,b,h,n=40)=>new THREE.CylinderGeometry(a,b,h,n);
const steel=phys('#c9ced8',{metalness:1,roughness:.24}),iron=phys('#2a2b33',{metalness:.6,roughness:.45}),wood=phys('#7a4526',{roughness:.6});



const sp=(n,t)=>{let e=ENV[n];if(!e)return 0;let f=cl(now*30,0,e.length-2),i=Math.floor(f);return lp(e[i],e[i+1],f-i)};
const TALK=(n,t,a={})=>{let e=sp(n,t);return{...a,open:Math.max(a.open||0,e*.85),pitch:(a.pitch||0)+e*.05,brow:(a.brow||0)+e*.25}};

