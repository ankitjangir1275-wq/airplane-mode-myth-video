// Wish lines as transparent PNGs (kept inside the story-safe area)
const {chromium}=require('playwright'),fs=require('fs');const B=n=>fs.readFileSync(`../stadium/fonts/baloo-2-${n}-800-normal.woff2`).toString('base64');
const css=`@font-face{font-family:D;src:url(data:font/woff2;base64,${B('devanagari')});unicode-range:U+0900-097F,U+200C-200D}@font-face{font-family:D;src:url(data:font/woff2;base64,${B('latin')});unicode-range:U+0000-00FF}
*{margin:0}body{width:1080px;height:1920px;background:transparent;font-family:D;color:#fff;text-align:center;text-shadow:0 3px 26px rgba(0,0,0,.6),0 2px 5px rgba(0,0,0,.45)}div{position:absolute;left:70px;right:70px;line-height:1.22}.s{font-size:62px}.b{font-size:112px}.g{color:#ffd27a}`;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
await s('a1','<div class="b g" style="top:300px">शुक्रिया, 2026</div>');await s('a2','<div class=s style="top:446px">हर हँसी और हर सीख के लिए</div>');
await s('b1','<div class=s style="top:330px;font-size:78px">जो पीछे छूट गया,<br>उसे जाने दो</div>');
await s('c1','<div class=s style="top:1290px;font-size:84px">जो साथ हैं,<br><span class=g>उन्हें थामे रखो</span></div>');
await s('d1','<div class=b style="top:345px;font-size:128px">नया साल मुबारक</div>');await s('d2','<div class=g style="top:1240px;font-size:300px;line-height:1;letter-spacing:6px">2027</div>');await s('d3','<div class=s style="top:268px;font-size:58px">आपको और आपके परिवार को</div>');
await b.close()})()
