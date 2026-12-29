// Titles and sung-word captions as transparent PNGs
const {chromium}=require('playwright'),fs=require('fs');const B=n=>fs.readFileSync('fonts/'+n).toString('base64');
const css=`@font-face{font-family:A;src:url(data:font/ttf;base64,${B('Anton-Regular.ttf')})}@font-face{font-family:G;font-weight:800;src:url(data:font/woff2;base64,${B('baloo-bhai-2-gujarati-800-normal.woff2')})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#fff;text-align:center;text-transform:uppercase}
.c{position:absolute;left:40px;right:40px;top:1330px;font:118px/1.16 A;letter-spacing:1px;text-wrap:balance;filter:drop-shadow(0 5px 0 #0b0820) drop-shadow(0 0 14px rgba(5,0,30,.8))}.c b{color:#FFE11A;font-weight:400}.c .h{font-size:158px;white-space:nowrap}
.t{position:absolute;left:0;right:0;filter:drop-shadow(0 4px 16px rgba(5,0,30,.85))}`;
const L=JSON.parse(fs.readFileSync('lyrics.json'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
for(let i=0;i<L.length;i++)for(let k=0;k<L[i].w.length;k++)await s(`l${i}_${k}`,`<div class=c><span class=${L[i].big?'h':'n'}>${L[i].w.map((w,j)=>j==k?`<b>${w[0]}</b>`:w[0]).join(' ')}</span></div>`);
await s('hook',`<div class=t style="top:170px"><span style="font:58px/1 A;background:#FFE11A;color:#120a2e;padding:12px 30px 16px;border-radius:16px">POV</span><div style="font:100px/1.15 A;margin-top:18px;white-space:nowrap">Ahmedabad mein ek din</div></div>`);
await s('big',`<div class=t style="top:330px;filter:drop-shadow(0 0 26px rgba(255,190,0,.75))"><div style="font:276px/1.2 A;color:#FFE11A;transform:scaleY(1.32);white-space:nowrap">AMDAVAD</div></div>`);
await s('moj',`<div class=t style="top:1330px"><div style="font:172px/1.08 A">MOJ PADI<br><span style="color:#FFE11A">GAI!</span></div></div>`);
await s('e1',`<div class=t style="top:250px"><div style="font:112px/1.1 A">AMDAVAD MA</div><div style="font:184px/1.12 A;color:#FFE11A;white-space:nowrap">MOJ PADI GAI!</div></div>`);
await s('e2',`<div class=t style="top:1370px"><div style="font:800 88px/1.15 G;text-transform:none">તમે કોની સાથે જશો?</div><div style="font:62px/1.3 A;color:#120a2e;background:#FFE11A;display:inline-block;padding:4px 34px 8px;border-radius:18px;margin-top:22px">US DOST KO TAG KARO</div></div>`);
await s('s_hook',`<div class=t style="top:1290px"><div style="font:112px/1.14 A">AAKE YE NAHI KIYA</div><div style="font:150px/1.14 A;color:#FFE11A;white-space:nowrap">TOH KYA KIYA?</div></div>`);
await s('s_end',`<div class=t style="top:1350px"><div style="font:800 92px/1.15 G;text-transform:none">તમે કોની સાથે જશો?</div><div style="font:74px/1.3 A;color:#120a2e;background:#FFE11A;display:inline-block;padding:4px 36px 10px;border-radius:18px;margin-top:18px">YE REEL US DOST KO BHEJO</div></div>`);
await b.close()})()
