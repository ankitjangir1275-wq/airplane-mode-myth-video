// Samjho Studio name logo: the name on a tilted speech bubble ("samjho" = understand), STUDIO on a red tag, the O is an eye.
// Writes samjho-studio-logo.svg/png (+ -transparent). Usage: node logo/samjho.js [preview.png]
const fs=require('fs'),{chromium}=require('playwright'),d=__dirname,K='#1d1b3a',Y='#ffcf33',R='#ff4d4d';
const F=fs.readFileSync(d+'/../fonts/LilitaOne-Regular.ttf').toString('base64');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.setContent(`<style>@font-face{font-family:LO;src:url(data:font/ttf;base64,${F})}</style><p style="font-family:LO">x</p>`);
// measure so every line is exactly as wide as wanted
const W=await p.evaluate(async()=>{await document.fonts.load('100px LO');const c=document.createElement('canvas').getContext('2d');c.font='100px LO';return{j:c.measureText('SAMJH').width,o:c.measureText('O').width,s:c.measureText('STUDIO').width}});
const z=70600/(W.j+W.o),x0=512-(W.j+W.o)*z/200,ox=x0+W.j*z/100+W.o*z/200,base=395+z*.355,cy=base-z*.355,rx=W.o*z/200*.95,ry=z*.375*1.32;
const T=(x,y,s,f,t)=>`<text x="${x}" y="${y}" font-family="LO" font-size="${s}" fill="${f}">${t}</text>`;
const bub='M118 262Q118 216 164 216H860Q906 216 906 262V528Q906 574 860 574H300L176 706L212 574H164Q118 574 118 528Z';
const z2=140,w2=W.s*z2/100;
const mark=`<g transform="rotate(-5 512 512)"><path d="${bub}" transform="translate(12 16)" fill="${K}" stroke="${K}" stroke-width="30" stroke-linejoin="round"/>
<path d="${bub}" fill="${Y}" stroke="${K}" stroke-width="26" stroke-linejoin="round"/>
<g transform="translate(0 ${cy}) scale(1 1.4) translate(0 ${-cy})">${T(x0,base,z,K,'SAMJH')}</g>
<ellipse cx="${ox}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${K}" stroke-width="22"/><circle cx="${ox-6}" cy="${cy+12}" r="${rx*.56}" fill="${K}"/><circle cx="${ox+8}" cy="${cy-8}" r="${rx*.2}" fill="#fff"/></g>
<g transform="translate(556 690) rotate(3)"><rect x="${-w2/2-40}" y="-88" width="${w2+80}" height="176" rx="26" transform="translate(10 14)" fill="${K}" stroke="${K}" stroke-width="26"/>
<rect x="${-w2/2-40}" y="-88" width="${w2+80}" height="176" rx="26" fill="${R}" stroke="${K}" stroke-width="24"/>${T(-w2/2,z2*.355,z2,'#fff','STUDIO')}</g>`;
let rays='';for(let i=0;i<12;i++)rays+=`<path d="M512 512L1400 400V624Z" transform="rotate(${i*30+15} 512 512)" fill="#5b35a0"/>`;
const svg=x=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><style>@font-face{font-family:LO;src:url(data:font/ttf;base64,${F})}</style>${x}</svg>`;
const full=svg(`<rect width="1024" height="1024" fill="#47288a"/>${rays}<g transform="translate(5 26) scale(.99)">${mark}</g>`),clear=svg(mark);
fs.writeFileSync(d+'/samjho-studio-logo.svg',full);fs.writeFileSync(d+'/samjho-studio-logo-transparent.svg',clear);
const shot=async(h,w,ht,o)=>{await p.setViewportSize({width:w,height:ht});await p.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>'+h);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:o,omitBackground:true})};
await shot(full,1024,1024,d+'/samjho-studio-logo.png');await shot(clear,1024,1024,d+'/samjho-studio-logo-transparent.png');
if(process.argv[2]){const c=s=>`<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;flex:none">${full}</div>`,row=g=>`<div style="background:${g};display:flex;gap:40px;align-items:center;padding:30px">${[500,176,88,48,32].map(c).join('')}</div>`;await shot(row('#fff')+row('#0f0f0f'),1130,1120,process.argv[2])}
await b.close()})();
