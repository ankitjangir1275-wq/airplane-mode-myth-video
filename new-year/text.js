// Titles and sung-word captions as transparent PNGs
const {chromium}=require('playwright'),fs=require('fs');const F=fs.readdirSync('../stadium/fonts').find(f=>/devanagari/i.test(f)&&/woff2|ttf/.test(f));
const B=p=>fs.readFileSync(p).toString('base64');
const css=`@font-face{font-family:D;src:url(data:font/woff2;base64,${B('../stadium/fonts/'+F)});font-weight:100 900}@font-face{font-family:A;src:url(data:font/ttf;base64,${B('../ahmedabad-fun/fonts/Anton-Regular.ttf')})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#fff;text-align:center}
.t{position:absolute;left:30px;right:30px;filter:drop-shadow(0 4px 3px rgba(5,2,16,.9)) drop-shadow(0 0 16px rgba(5,2,16,.7))}b{color:#FFD21F;font-weight:inherit}`;
const L=JSON.parse(fs.readFileSync('lyrics.json'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
for(let i=0;i<L.length;i++)for(let k=0;k<=L[i].w.length;k++)await s(`l${i}_${k}`,`<div class=t style="top:1300px;font:800 122px/1.28 D;text-wrap:balance">${L[i].w.map((w,j)=>j==k?`<b>${w[0]}</b>`:w[0]).map((x,j)=>x+(j==[2,3,3,1][i]?'<br>':' ')).join('')}</div>`);
const Y=(n,c)=>`<div class=t style="top:300px;filter:drop-shadow(0 0 24px rgba(0,0,0,.45))"><div style="font:440px/1.15 A;letter-spacing:6px;color:${c};transform:scaleY(1.12)">${n}</div></div>`;
await s('y26',Y(2026,'#fff'));await s('y27',Y(2027,'#FFD21F'));
for(const n of [3,2,1])await s('c'+n,`<div class=t style="top:470px"><div style="font:820px/1.1 A">${n}</div></div>`);
await s('h1',`<div class=t style="top:1300px;font:800 150px/1.25 D">नया साल<br><b>आ गया!</b></div>`);
await s('h2',`<div class=t style="top:1300px;font:800 150px/1.25 D">हैप्पी<br><b>न्यू ईयर!</b></div>`);
await s('e1',`<div class=t style="top:210px"><div style="font:800 128px/1.3 D">हैप्पी न्यू ईयर</div><div style="font:330px/1.1 A;letter-spacing:5px;color:#FFD21F">2027</div></div>`);
await s('e2',`<div class=t style="top:1330px"><div style="font:800 88px/1.3 D">नया साल किसके साथ?</div><div style="font:800 68px/1.35 D;color:#1a1024;background:#FFD21F;display:inline-block;padding:10px 38px 12px;border-radius:18px;margin-top:20px;filter:none">उसे ये रील भेजो</div></div>`);
await b.close()})()
