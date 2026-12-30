// English titles as transparent PNGs. NAME="..." node text.js adds a sign-off to the last shot
const {chromium}=require('playwright'),fs=require('fs');const B=n=>fs.readFileSync(`fonts/instrument-serif-latin-400-${n}.woff2`).toString('base64');
const css=`@font-face{font-family:I;src:url(data:font/woff2;base64,${B('normal')})}@font-face{font-family:I;font-style:italic;src:url(data:font/woff2;base64,${B('italic')})}*{margin:0}body{width:1080px;height:1920px;background:transparent;font-family:I;color:#fff;text-align:center;text-shadow:0 2px 24px rgba(0,0,0,.6),0 1px 4px rgba(0,0,0,.45)}div{position:absolute;left:50px;right:50px;line-height:1;letter-spacing:-.01em}i{color:#ffdc9a}`;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});fs.mkdirSync('png',{recursive:true});
const s=async(n,h)=>{await p.setContent(`<style>${css}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`png/${n}.png`,omitBackground:true})};
const d=(y,z,t)=>`<div style="top:${y}px;font-size:${z}px">${t}</div>`;
await s('i1',d(215,118,'One last look<br>at <i>2026</i>'));await s('i1s',d(275,118,'One last look<br>at <i>2026</i>'));await s('i2',d(1330,120,'Every laugh,<br><i>every lesson</i>'));await s('i3',d(1330,150,'Thank you, <i>2026</i>'));
await s('hello',d(1090,160,'<i>Hello,</i>')+d(1205,330,'2027'));
await s('m1',d(1330,170,'New <i>year</i>'));await s('m2',d(1330,170,'New <i>roads</i>'));await s('m3',d(1330,170,'New <i>memories</i>'));await s('m4',d(1330,170,'Same <i>me</i>'));
await s('m5',d(1330,170,'New <i>wins</i>'));await s('end1',d(265,170,'<i>Happy New Year</i>'));await s('end2',d(415,370,'2027'));if(process.env.NAME)await s('name',d(1325,58,'with love,')+d(1385,132,`<i>${process.env.NAME}</i>`));else fs.rmSync('png/name.png',{force:true});await b.close()})()
