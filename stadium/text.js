// Every sung word, big and in front, as transparent PNGs
const {chromium}=require('playwright'),fs=require('fs');const B=n=>fs.readFileSync('fonts/'+n).toString('base64');
const css=`@font-face{font-family:H;font-weight:800;src:url(data:font/woff2;base64,${B('baloo-2-devanagari-800-normal.woff2')});unicode-range:U+0900-097F,U+200C-200D,U+25CC,U+A8E0-A8FF}@font-face{font-family:H;font-weight:800;src:url(data:font/woff2;base64,${B('baloo-2-latin-800-normal.woff2')})}@font-face{font-family:A;src:url(data:font/ttf;base64,${B('Anton-Regular.ttf')})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#fff;text-align:center;font:800 100px H}
.c{position:absolute;left:36px;right:36px;top:1130px;height:470px;display:flex;align-items:center;justify-content:center;transform:skewX(-6deg);filter:drop-shadow(0 8px 0 #7a0000) drop-shadow(0 0 22px rgba(0,0,0,.9))}
.c p{font-size:158px;line-height:1.12;text-wrap:balance;-webkit-text-stroke:14px #120000;paint-order:stroke fill}.c.h p{font-size:196px;white-space:nowrap}
.c b{color:#FFC400}.c.h b{color:#FF3B1F}.off{opacity:.0}
.t{position:absolute;left:30px;right:30px;filter:drop-shadow(0 6px 0 #7a0000) drop-shadow(0 0 20px rgba(0,0,0,.9));-webkit-text-stroke:10px #120000;paint-order:stroke fill}`;
const L=JSON.parse(fs.readFileSync('lyrics.json'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
for(let i=0;i<L.length;i++)for(let k=0;k<L[i].w.length;k++)await s(`l${i}_${k}`,`<div class="c ${L[i].big?'h':''}"><p>${L[i].w.map((w,j)=>j==k?`<b>${w[0]}</b>`:j>k?`<span class=off>${w[0]}</span>`:w[0]).join(' ')}</p></div>`);
await s('cap',`<div class=t style="top:270px;font-size:84px">लोगों की क्षमता</div>`);
await s('s_KOHLI',`<div class=t style="top:850px;font-size:80px;line-height:1.14">IPL 2025 की ट्रॉफी<br><span style="color:#FFC400">यहीं जीती!</span></div>`);
await s('s_ROHIT',`<div class=t style="top:850px;font-size:80px;line-height:1.14">पाकिस्तान के खिलाफ़ 86 रन<br><span style="color:#FFC400">वर्ल्ड कप 2023</span></div>`);
await s('s_BUMRAH',`<div class=t style="top:850px;font-size:80px;line-height:1.14">पाकिस्तान के 2 विकेट, 19 रन<br><span style="color:#FFC400">प्लेयर ऑफ़ द मैच</span></div>`);
await s('s_GILL',`<div class=t style="top:850px;right:540px;left:10px;font-size:78px;line-height:1.14"><span style="color:#FFC400">126*</span><br>T20 इंटरनेशनल</div>`);
await s('s_HARDIK',`<div class=t style="top:850px;left:540px;right:10px;font-size:64px;line-height:1.14"><span style="color:#FFC400">17 रन, 3 विकेट</span><br>IPL फ़ाइनल 2022</div>`);
await s('met',`<div class=t style="top:1230px;font-size:128px;line-height:1.12">मेट्रो से<br><span style="color:#FFC400">ऐसा नज़ारा!</span></div>`);
await s('e1',`<div class=t style="top:260px;font-size:150px;line-height:1.05">नरेंद्र मोदी<br><span style="color:#FFC400">स्टेडियम</span></div>`);
await s('e2',`<div class=t style="top:1260px"><div style="font-size:120px;line-height:1.15">अहमदाबाद</div><div style="font-size:72px;-webkit-text-stroke:0;background:#E0200A;display:inline-block;padding:8px 36px 0;border-radius:18px;margin-top:20px">आपका फेवरेट कौन? कमेंट करो</div></div>`);
await b.close()})()
