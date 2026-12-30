// Dark Samjho Studio banner (2560x1440): name logo + "POV KAHANIYAN. ASLI FACTS." inside the mobile safe area. Usage: node banner/dark.js
const fs=require('fs'),{chromium}=require('playwright'),r=__dirname+'/..';
const F=fs.readFileSync(r+'/fonts/LilitaOne-Regular.ttf').toString('base64'),L=fs.readFileSync(r+'/logo/samjho-studio-logo-transparent.png').toString('base64');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.setContent(`<style>@font-face{font-family:LO;src:url(data:font/ttf;base64,${F})}</style><canvas id=c width=2560 height=1440></canvas>`);
const o=await p.evaluate(async L=>{await document.fonts.load('100px LO');const cv=document.getElementById('c'),c=cv.getContext('2d');
let g=c.createLinearGradient(0,0,0,1440);g.addColorStop(0,'#0c0a18');g.addColorStop(.6,'#15112a');g.addColorStop(1,'#0c0a18');c.fillStyle=g;c.fillRect(0,0,2560,1440);
g=c.createRadialGradient(1280,720,0,1280,720,1100);g.addColorStop(0,'rgba(110,70,190,.30)');g.addColorStop(1,'rgba(110,70,190,0)');c.fillStyle=g;c.fillRect(0,0,2560,1440);
let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
for(let i=0;i<130;i++){c.globalAlpha=.12+R()*.3;c.fillStyle='#fff';c.beginPath();c.arc(R()*2560,R()*1000,1+R()*2.2,0,7);c.fill()}c.globalAlpha=1;
for(let x=0;x<2560;){const w=60+R()*50,h=90+R()*230;c.fillStyle='#07060f';c.fillRect(x,1440-h,w,h);for(let y=1440-h+22;y<1420;y+=38)for(let k=x+14;k<x+w-18;k+=26)if(R()>.8){c.fillStyle='rgba(255,207,51,.5)';c.fillRect(k,y,11,15)}x+=w+6}
const im=new Image();im.src='data:image/png;base64,'+L;await im.decode();
const t=document.createElement('canvas');t.width=t.height=1024;const q=t.getContext('2d');q.drawImage(im,0,0);const d=q.getImageData(0,0,1024,1024).data;let x0=1024,x1=0,y0=1024,y1=0;
for(let i=3,k=0;i<d.length;i+=4,k++)if(d[i]>20){const x=k%1024,y=k>>10;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
const h=392,w=h*(x1-x0)/(y1-y0);c.drawImage(im,x0,y0,x1-x0,y1-y0,535,524,w,h);
const tx=(q,y,W,f)=>{c.font='100px LO';const z=100*W/c.measureText(q).width;c.font=z+'px LO';c.fillStyle=f;c.fillText(q,1130,y);return z};
c.textBaseline='alphabetic';tx('POV KAHANIYAN.',705,880,'#fff');tx('ASLI FACTS.',862,800,'#ffcf33');
const crop=(x,y,w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(cv,-x,-y);return o.toDataURL()};
return{'youtube-banner':cv.toDataURL(),'preview-mobile':crop(507,508,1546,423)}},L);
for(const[k,v]of Object.entries(o))fs.writeFileSync(`${__dirname}/samjho-studio-dark-${k}.png`,Buffer.from(v.split(',')[1],'base64'));
await b.close()})();
