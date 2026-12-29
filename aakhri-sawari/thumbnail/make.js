// Thumbnail for Part 1: a clean frame of the episode (no captions) with the title. Usage: node thumbnail/make.js (after npm run build and story.py)
const {chromium}=require('playwright'),fs=require('fs'),d=__dirname+'/..';
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
let p=await b.newPage();await p.goto('file://'+d+'/index.html');await p.evaluate(()=>ready);
const img=await p.evaluate(()=>{const P=CanvasRenderingContext2D.prototype,no=()=>{};for(const k of['fillText','strokeText','roundRect','fill','stroke'])P[k]=no;draw(187.6);return document.getElementById('c').toDataURL('image/png')});
p=await b.newPage({viewport:{width:1280,height:720}});
const f=fs.readFileSync(d+'/fonts/LilitaOne-Regular.ttf').toString('base64');
await p.setContent(`<style>@font-face{font-family:L;src:url(data:font/ttf;base64,${f})}*{margin:0}body{width:1280px;height:720px;overflow:hidden;position:relative;background:#000}
img{position:absolute;width:1350px;left:0;top:-30px;filter:brightness(1.12) contrast(1.08) saturate(1.18)}
.s{position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,6,16,.88),rgba(6,6,16,.6) 30%,transparent 46%)}
div.t{position:absolute;left:44px;font:150px/1 L;color:#fff;-webkit-text-stroke:16px #0b0b14;paint-order:stroke fill;white-space:nowrap}
.r{background:#e3172b;left:28px!important;padding:12px 18px 16px;border-radius:18px;-webkit-text-stroke:0!important;transform:rotate(-3deg);box-shadow:0 10px 30px #000a}</style>
<img src="${img}"><div class=s></div><div class=t style="top:70px;color:#ffc83d">GAS</div><div class=t style="top:226px;font-size:92px">YA</div>
<div class="t r" style="top:360px;font-size:102px;line-height:.98">HEART<br>ATTACK?</div>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.screenshot({path:__dirname+'/thumbnail-part1.jpg',type:'jpeg',quality:92});await b.close()})()
