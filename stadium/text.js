// Every sung word, big and in front, as transparent PNGs
const {chromium}=require('playwright'),fs=require('fs');const B=n=>fs.readFileSync('fonts/'+n).toString('base64');
const css=`@font-face{font-family:H;font-weight:800;src:url(data:font/woff2;base64,${B('baloo-2-devanagari-800-normal.woff2')});unicode-range:U+0900-097F,U+200C-200D,U+25CC,U+A8E0-A8FF}@font-face{font-family:H;font-weight:800;src:url(data:font/woff2;base64,${B('baloo-2-latin-800-normal.woff2')})}@font-face{font-family:A;src:url(data:font/ttf;base64,${B('Anton-Regular.ttf')})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#fff;text-align:center;font:800 100px H}
.c{position:absolute;left:36px;right:36px;top:1130px;height:470px;display:flex;align-items:center;justify-content:center;transform:skewX(-6deg);filter:drop-shadow(0 8px 0 #7a0000) drop-shadow(0 0 22px rgba(0,0,0,.9))}
.c p{font-size:158px;line-height:1.12;text-wrap:balance;-webkit-text-stroke:14px #120000;paint-order:stroke fill}.c.h p{font-size:226px;white-space:nowrap}
.c b{color:#FFC400}.c.h b{color:#FF3B1F}.off{opacity:.0}
.t{position:absolute;left:30px;right:30px;filter:drop-shadow(0 6px 0 #7a0000) drop-shadow(0 0 20px rgba(0,0,0,.9));-webkit-text-stroke:10px #120000;paint-order:stroke fill}`;
const L=JSON.parse(fs.readFileSync('lyrics.json'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
for(let i=0;i<L.length;i++)for(let k=0;k<L[i].w.length;k++)await s(`l${i}_${k}`,`<div class="c ${L[i].big?'h':''}"><p>${L[i].w.map((w,j)=>j==k?`<b>${w[0]}</b>`:j>k?`<span class=off>${w[0]}</span>`:w[0]).join(' ')}</p></div>`);
await s('cap',`<div class=t style="top:270px;font-size:84px">लोगों की क्षमता</div>`);
await s('acre',`<div class=t style="top:190px;font-size:84px">एकड़ का इलाका</div>`);
await s('soil',`<div class=t style="top:640px;font-size:66px"><span style="color:#FF7A45">6 लाल</span> + <span style="color:#d6ccc4">5 काली मिट्टी</span></div>`);
await s('ipl',`<div class=t style="top:1190px"><div style="font-size:96px;line-height:1.15;color:#FFC400">IPL फ़ाइनल 2022</div><div style="font:210px/1.2 A;color:#fff">1,01,566</div><div style="font-size:84px;line-height:1.2">लोग एक साथ!</div></div>`);
await s('gui',`<div class=t style="top:300px;font-size:92px;line-height:1.12">गिनीज़<br><span style="color:#FFC400">वर्ल्ड रिकॉर्ड</span></div>`);
await s('met',`<div class=t style="top:1230px;font-size:128px;line-height:1.12">मेट्रो से<br><span style="color:#FFC400">ऐसा नज़ारा!</span></div>`);
await s('e1',`<div class=t style="top:260px;font-size:150px;line-height:1.05">नरेंद्र मोदी<br><span style="color:#FFC400">स्टेडियम</span></div>`);
await s('e2',`<div class=t style="top:1260px"><div style="font-size:120px;line-height:1.15">अहमदाबाद</div><div style="font-size:72px;-webkit-text-stroke:0;background:#E0200A;display:inline-block;padding:8px 36px 0;border-radius:18px;margin-top:20px">यहाँ मैच देखा है? कमेंट करो</div></div>`);
await b.close()})()
