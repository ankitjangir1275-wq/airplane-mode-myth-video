// The What If Show logo: writes logo, logo-transparent and wordmark as SVG + PNG. Usage: node logo/make.js
const fs=require('fs'),{chromium}=require('playwright'),d=__dirname;
const K='#1d1b3a',Y='#ffcf33',G='#35c98a';
const Q='M318 418C318 262 408 196 520 196C640 196 724 272 724 386C724 500 630 520 520 586L520 640';
let rays='';for(let i=0;i<12;i++)rays+=`<path d="M512 512L1400 400V624Z" transform="rotate(${i*30+15} 512 512)" fill="#ff6a5c"/>`;
const eye=(x,y,px,py)=>`<circle cx="${x}" cy="${y}" r="84" fill="#fff" stroke="${K}" stroke-width="22"/><circle cx="${x+px}" cy="${y+py}" r="38" fill="${K}"/><circle cx="${x+px+13}" cy="${y+py-15}" r="12" fill="#fff"/>`;
const mark=`<g stroke-linecap="round" stroke-linejoin="round" fill="none">
<path d="${Q}" stroke="${K}" stroke-width="222"/><path d="${Q}" stroke="${Y}" stroke-width="166"/>
<path d="M366 184L436 152M600 150L672 178" stroke="${K}" stroke-width="30"/></g>
${eye(428,306,20,14)}${eye(612,306,-14,14)}
<circle cx="520" cy="842" r="92" fill="${G}" stroke="${K}" stroke-width="28"/>
<path d="M498 808L498 876L556 842Z" fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round"/>`;
const svg=b=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${b}</svg>`;
const full=svg(`<rect width="1024" height="1024" fill="#e63e4d"/>${rays}<g transform="translate(-8 0)">${mark}</g>`),clear=svg(mark);
// horizontal lockup with the channel name; font embedded so the SVG is self-contained
const F=fs.readFileSync(d+'/../fonts/LilitaOne-Regular.ttf').toString('base64');
const t=(x,y,z,f,w,s)=>`<text x="${x}" y="${y}" font-family="LO" font-size="${z}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
const word=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2360 1024"><style>@font-face{font-family:LO;src:url(data:font/ttf;base64,${F})}</style><g transform="translate(-150 0)">${mark}</g>${t(770,300,170,'#fff',46,'THE')}${t(760,640,400,Y,64,'WHAT IF')}${t(770,880,230,'#fff',52,'SHOW')}</svg>`;
fs.writeFileSync(d+'/wordmark.svg',word);
fs.writeFileSync(d+'/logo.svg',full);fs.writeFileSync(d+'/logo-transparent.svg',clear);
(async()=>{const b=await chromium.launch(),p=await b.newPage();
const shot=async(h,w,ht,o)=>{await p.setViewportSize({width:w,height:ht});await p.setContent(`<style>body{margin:0}svg{display:block;width:100%}</style>`+h);await p.screenshot({path:o,omitBackground:true})};
await shot(full,1024,1024,d+'/logo.png');await shot(clear,1024,1024,d+'/logo-transparent.png');
await shot(word,2360,1024,d+'/wordmark.png');
if(process.argv[2]){const c=(s)=>`<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;flex:none">${full}</div>`;
const row=(bg)=>`<div style="background:${bg};display:flex;gap:40px;align-items:center;padding:30px">${[400,176,88,48,32].map(c).join('')}<div style="width:240px">${clear}</div></div>`;
await shot(row('#fff')+row('#0f0f0f')+`<div style="display:flex"><div style="width:50%;background:#fff">${word}</div><div style="width:50%;background:#0f0f0f">${word}</div></div>`,1300,1215,process.argv[2])}
await b.close()})();
