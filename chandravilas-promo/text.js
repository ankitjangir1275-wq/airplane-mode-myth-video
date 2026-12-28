// Renders every caption/title state to a transparent PNG (Chromium shapes the Gujarati correctly)
const {chromium}=require('playwright'),fs=require('fs');const F=n=>fs.readFileSync(`fonts/${n}.woff2`).toString('base64');
const G='U+0964-0965,U+0A80-0AFF,U+200C-200D,U+25CC';
const face=(f,g,l,w)=>`@font-face{font-family:${f};font-weight:${w};src:url(data:font/woff2;base64,${F(g)});unicode-range:${G}}@font-face{font-family:${f};font-weight:${w};src:url(data:font/woff2;base64,${F(l)})}`;
const css=face('Bhai','baloo-bhai-2-gujarati-800-normal','baloo-bhai-2-latin-800-normal',800).replace(/(latin[^}]*)/,'$1')+face('Rasa','rasa-gujarati-700-normal','rasa-latin-700-normal',700)+`
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#FFF3DC;text-align:center}
.cap{position:absolute;left:60px;right:60px;top:1290px;font:800 108px/1.14 Bhai;text-wrap:balance;filter:drop-shadow(0 5px 0 #4a0f12) drop-shadow(0 0 16px rgba(40,5,5,.75))}
.cap b{color:#FFC22E;font-weight:800}.cap .big{font-size:176px;line-height:1.1}
.t{position:absolute;left:50px;right:50px;filter:drop-shadow(0 4px 14px rgba(20,0,0,.8))}
.gold{background:linear-gradient(180deg,#FFF0B8 10%,#F2B838 52%,#C97F14 90%);-webkit-background-clip:text;color:transparent}`;
const L=JSON.parse(fs.readFileSync('lyrics.json'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const shot=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
for(let i=0;i<L.length;i++)for(let k=0;k<L[i].w.length;k++)await shot(`l${i}_${k}`,`<div class="cap"><span class="${L[i].big?'big':''}">${L[i].w.map((w,j)=>j==k?`<b>${w[0]}</b>`:w[0]).join(' ')}</span></div>`);
await shot('t0',`<div class="t" style="top:1270px;font:700 164px/1.02 Rasa">અમદાવાદની<br><span class="gold">સવાર</span></div>`);
await shot('t1',`<div class="t" style="top:1335px;font:700 92px/1 Rasa">સ્થાપના<br><span class="gold" style="font-size:270px;line-height:.95">૧૯૦૦</span></div>`);
await shot('t2',`<div class="t" style="top:1290px;font:700 124px/1.05 Rasa">આપણો ઐતિહાસિક<br><span class="gold">વારસો</span></div>`);
await shot('e0',`<div class="t" style="top:205px"><div style="font:700 76px/1 Rasa;color:#FFE2A0">સ્થાપના ઈ.સ. ૧૯૦૦</div></div>`);
await shot('e1',`<div class="t" style="top:300px"><div class="gold" style="font:700 238px/1 Rasa">ચંદ્રવિલાસ</div><div style="font:700 112px/1 Rasa;margin-top:-18px">રેસ્ટોરન્ટ</div></div>`);
await shot('e2',`<div class="t" style="top:1400px"><div style="font:800 104px/1.15 Bhai;color:#FFC22E">ગાંધીરોડ, અમદાવાદ</div><div style="font:700 60px/1.3 Rasa">Chandravilas Restaurant · Since 1900</div></div>`);
await b.close()})()
