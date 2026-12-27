// Dimaagzilla brand kit: logo, transparent mascot, wordmark (SVG + PNG) and YouTube banner (2560x1440).
// Usage: node brand/make.js [preview.png]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),d=__dirname,root=path.join(d,'..');
const K='#1d1b3a',Y='#ffcf33',G='#35c98a',D='#23a06d',P='#ff8fb1',PD='#d95f88';
let rays='';for(let i=0;i<12;i++)rays+=`<path d="M512 512L1400 400V624Z" transform="rotate(${i*30+15} 512 512)" fill="#6f45b8"/>`;
const lumps=[[330,318,84],[402,232,92],[512,196,98],[622,232,92],[694,318,84],[430,330,100],[594,330,100],[512,320,110]];
const C=(a,x)=>a.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" ${x}/>`).join('');
const eye=(x,y,px)=>`<circle cx="${x}" cy="${y}" r="100" fill="#fff" stroke="${K}" stroke-width="24"/><circle cx="${x+px}" cy="${y+12}" r="47" fill="${K}"/><circle cx="${x+px+16}" cy="${y-6}" r="15" fill="#fff"/>`;
const head='M512 356C720 356 806 470 806 628C806 800 690 884 512 884C334 884 218 800 218 628C218 470 304 356 512 356Z';
const mark=`<g stroke-linejoin="round" stroke-linecap="round">
<g fill="${Y}" stroke="${K}" stroke-width="26"><path d="M262 470L120 446L228 566Z"/><path d="M232 610L92 644L240 722Z"/><path d="M762 470L904 446L796 566Z"/><path d="M792 610L932 644L784 722Z"/></g>
${C(lumps,`fill="${K}" stroke="${K}" stroke-width="52"`)}${C(lumps,`fill="${P}"`)}
<g fill="none" stroke="${PD}" stroke-width="20"><path d="M512 118C486 160 540 196 512 246C490 290 530 310 512 350"/><path d="M330 268C376 262 392 300 368 334"/><path d="M420 172C450 200 440 236 404 244"/><path d="M694 268C648 262 632 300 656 334"/><path d="M604 172C574 200 584 236 620 244"/></g>
<path d="${head}" fill="${G}" stroke="${K}" stroke-width="28"/>
<path d="M250 700C290 830 400 866 512 866C624 866 734 830 774 700C740 790 640 824 512 824C384 824 284 790 250 700Z" fill="${D}"/>
${eye(400,540,16)}${eye(624,540,-16)}
<path d="M300 424L424 440M724 424L600 440" stroke="${K}" stroke-width="32" fill="none"/>
<path d="M340 690C440 716 584 716 684 690C676 800 606 836 512 836C418 836 348 800 340 690Z" fill="#7c1f35" stroke="${K}" stroke-width="22"/>
<path d="M430 806C460 762 564 762 594 806C570 824 542 827 512 827C482 827 454 824 430 806Z" fill="#ff5d6c"/>
<path d="M384 700L456 709L424 768Z" fill="#fff" stroke="${K}" stroke-width="13"/><path d="M640 700L568 709L600 768Z" fill="#fff" stroke="${K}" stroke-width="13"/></g>`;
const svg=b=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${b}</svg>`;
const full=svg(`<rect width="1024" height="1024" fill="#5b32a3"/>${rays}<g transform="translate(51 66) scale(.9)">${mark}</g>`),clear=svg(mark);
const F=fs.readFileSync(root+'/fonts/LilitaOne-Regular.ttf').toString('base64');
const t=(x,y,z,f,w,s)=>`<text x="${x}" y="${y}" font-family="LO" font-size="${z}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
const word=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2620 1024"><style>@font-face{font-family:LO;src:url(data:font/ttf;base64,${F})}</style>${mark}${t(1000,530,400,Y,64,'DIMAAG')}${t(1000,890,400,'#fff',64,'ZILLA')}</svg>`;
for(const[n,s]of[['logo',full],['logo-transparent',clear],['wordmark',word]])fs.writeFileSync(`${d}/${n}.svg`,s);
(async()=>{const b=await chromium.launch(),p=await b.newPage();
const shot=async(h,w,ht,o)=>{await p.setViewportSize({width:w,height:ht});await p.setContent(`<style>body{margin:0}svg{display:block;width:100%}</style>`+h);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:o,omitBackground:true})};
await shot(full,1024,1024,d+'/logo.png');await shot(clear,1024,1024,d+'/logo-transparent.png');await shot(word,2620,1024,d+'/wordmark.png');
const uri='data:image/svg+xml;base64,'+Buffer.from(clear.replace('<svg ','<svg width="1024" height="1024" ')).toString('base64');
const q=await b.newPage();q.on('pageerror',e=>console.log('ERR',e.message));await q.goto('file://'+root+'/scene.html');await q.evaluate(()=>ready);
const url=await q.evaluate(async mark=>{const BW=2560,BH=1440,cv=document.getElementById('c');cv.width=BW;cv.height=BH;
 c.fillStyle=gr('#1a1547','#ff9f7a',0,1330,'#6b3fa0');c.fillRect(0,0,BW,BH);
 at(1280,720,1,0,()=>{c.globalAlpha=.07;for(let i=0;i<16;i++){c.rotate(PI/8);c.beginPath();c.moveTo(0,0);c.lineTo(1700,-170);c.lineTo(1700,170);c.closePath();c.fillStyle='#fff';c.fill()}c.globalAlpha=1});
 for(let i=0;i<150;i++){let y=rnd(i+300)*950,x=rnd(i)*BW;if(x>500&&x<2060&&y>500)continue;c.globalAlpha=.35+.6*rnd(i+7);ci(x,y,2+rnd(i+90)*4,'#fff',0)}c.globalAlpha=1;
 at(420,240,1,-.3,()=>{ci(0,0,110,'#ff8a5c',12);el(0,0,190,42,null,22);el(0,0,190,42,null,9,Y);c.beginPath();c.arc(0,0,104,PI*1.05,PI*1.95);c.closePath();c.fillStyle='#ff8a5c';c.fill()});
 ci(2130,230,100,'#fff4dc',12);ci(2100,200,20,'#e6d0ab',0);ci(2165,255,28,'#e6d0ab',0);ci(2110,275,13,'#e6d0ab',0);
 pt('M-40 1200Q500 1060 1100 1180T2100 1120T2620 1160L2620 1500L-40 1500Z','#3a2468');
 for(let i=0;i<32;i++){let h=60+rnd(i)*170;rr(i*84-20,1330-h,64,500,8,'#241748',7);for(let j=0;j<4;j++)if(rnd(i*5+j)>.35)rr(i*84-2,1350-h+j*36,14,16,2,Y,0)}
 cloud(110,890,.7,'#ffffffcc');cloud(2465,600,.7,'#ffffffcc');plane(235,690,.5,-.08,{});tower(2290,880,1,1.4);
 // mobile safe area: x 507-2053, y 508-932
 const im=new Image();im.src=mark;await im.decode();c.drawImage(im,70,60,884,850,540,520,416,400);
 let z=300;c.font=z+'px L';z*=1010/c.measureText('DIMAAGZILLA').width;tx('DIMAAG',995,672,z,Y,40,'left');c.font=z+'px L';let w=c.measureText('DIMAAG').width;tx('ZILLA',995+w,672,z,'#fff',40,'left');tx('DIMAAG',995,672,z,Y,0,'left');
 at(1500,830,1,-.02,()=>{rr(-490,-48,980,96,48,R,10);tx('Body • Raaz • Daily Life ka asli sach',0,3,53,'#fff')});
 return cv.toDataURL('image/png')},uri);
fs.writeFileSync(d+'/youtube-banner.png',Buffer.from(url.split(',')[1],'base64'));
if(process.argv[2]){const r=s=>`<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;flex:none">${full}</div>`,row=bg=>`<div style="background:${bg};display:flex;gap:30px;align-items:center;padding:20px">${[300,176,88,48,32].map(r).join('')}<div style="width:480px">${word}</div></div>`;
await shot(row('#fff')+row('#0f0f0f')+`<div style="width:1300px;height:356px;background:url(${url}) -426px -427px/2153px"></div><img src="${url}" style="width:1300px;display:block">`,1300,1770,process.argv[2])}
await b.close()})();
