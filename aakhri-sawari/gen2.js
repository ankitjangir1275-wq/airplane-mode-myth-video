// scene2.gen.js = shared parts of scene.js (materials, people, taxi, city, captions) + scene2.js (Part 2's own story)
const fs=require('fs'),s=fs.readFileSync('scene.js','utf8'),cut=(a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error('marker '+a+' / '+b);return s.slice(i,j)};
let lib=s.slice(0,s.indexOf('// ---- timeline: every shot')).replace('./story.js','./story2.js');
const sw=(a,b)=>{if(lib.split(a).length!=2)throw Error('patch '+a);lib=lib.replace(a,b)};
sw('transformed.z+=uMouth*.05*m;','transformed.z+=uMouth*.05*m;float sm=max(0.,-uMouth);transformed.y+=sm*(.085*smoothstep(.05,.24,abs(position.x))*exp(-pow((position.y+.57)/.12,2.))+.03*exp(-pow((abs(position.x)-.4)/.16,2.)-pow((position.y+.2)/.16,2.)))*smoothstep(.4,.62,position.z);');
lib+=cut('const lerpK=','const hitT=')+cut('const lvl=','const SH=')+cut('CAM.phone=','const INS=')+cut('// ---- 2D overlay','function overlay(t)')+cut('// ---- compositing','window.draw=');
fs.writeFileSync('scene2.gen.js',lib+fs.readFileSync('scene2.js','utf8'));
