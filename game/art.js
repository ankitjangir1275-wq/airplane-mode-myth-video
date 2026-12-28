// Drawing helpers and characters, copied from ../scene.html so the game matches the video.
const W=1080,H=1920,D=33.4,c=document.getElementById('c').getContext('2d');
const K='#1d1b3a',Y='#ffcf33',R='#ff4d4d',G='#35c98a',T='#22b8c7',CR='#fff4dc';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lp=(a,b,k)=>a+(b-a)*k,pr=(t,a,b)=>cl((t-a)/(b-a));
const eo=k=>1-Math.pow(1-k,3),eio=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const pop=(t,a,d=.4)=>{let k=pr(t,a,a+d);return k<=0?0:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2)};
const S=Math.sin,PI=Math.PI,rnd=n=>{let x=S(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
function at(x,y,s,r,f){c.save();c.translate(x,y);if(r)c.rotate(r);if(Array.isArray(s))c.scale(...s);else if(s!==1)c.scale(s,s);f();c.restore()}
function fs(fill,lw=9,st=K){if(fill){c.fillStyle=fill;c.fill()}if(lw){c.lineWidth=lw;c.strokeStyle=st;c.lineJoin=c.lineCap='round';c.stroke()}}
function rr(x,y,w,h,r,f,lw,st){c.beginPath();c.roundRect(x,y,w,h,r);fs(f,lw,st)}
function ci(x,y,r,f,lw,st){c.beginPath();c.arc(x,y,r,0,7);fs(f,lw,st)}
function el(x,y,a,b,f,lw,st){c.beginPath();c.ellipse(x,y,a,b,0,0,7);fs(f,lw,st)}
function pt(d,f,lw,st){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(lw!==0){c.lineWidth=lw||9;c.strokeStyle=st||K;c.lineJoin=c.lineCap='round';c.stroke(p)}}
function gr(a,b,y0=0,y1=H,m){let g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);if(m)g.addColorStop(.55,m);g.addColorStop(1,b);return g}
function bg(f){c.fillStyle=f;c.fillRect(-300,-300,W+600,H+600)}
function tx(s,x,y,z,f='#fff',lw=0,al='center',st=K){c.font=z+'px L';c.textAlign=al;c.textBaseline='middle';if(lw){c.lineWidth=lw;c.strokeStyle=st;c.lineJoin='round';c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)}
function cloud(x,y,s,f='#fff',lw=0){at(x,y,s,0,()=>{pt('M-150 40C-210 40-210-40-140-45C-130-110-40-120-10-75C30-120 120-100 120-40C190-45 200 40 140 40Z',f,lw)})}
function waves(x,y,t,o={}){let {n=4,max=360,a0=0,a1=PI*2,col=R,lw=12,sp=1}=o;for(let i=0;i<n;i++){let k=((t*sp+i/n)%1+1)%1;c.beginPath();c.arc(x,y,20+k*max,a0,a1);c.globalAlpha=S(k*PI)*.95;fs(null,lw,col);c.globalAlpha=1}}
function jag(x0,y0,x1,y1,t,amp=30,n=14,col=R,lw=12){let dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),f=Math.floor(t*20);c.beginPath();c.moveTo(x0,y0);for(let i=1;i<n;i++){let k=i/n,o=(i%2?1:-1)*amp*(.4+rnd(i+f*7));c.lineTo(x0+dx*k-dy/l*o,y0+dy*k+dx/l*o)}c.lineTo(x1,y1);c.lineJoin='round';fs(null,lw+10,K);fs(null,lw,col)}

// ---- characters
function face(o){let {skin='#c98a5b',hair='#2a1c1c',t=0,lx=0,ly=0,mouth='flat',brow=0,talk=0,big=0,cap=0,head=0,sweat=0,beard=0,long=0,wide=0}=o;
 if(long)pt('M-128-40C-150 150-120 190-90 190L90 190C120 190 150 150 128-40Z',hair);
 rr(-34,90,68,80,20,skin);
 ci(-108,10,26,skin);ci(108,10,26,skin);
 pt('M-104-40C-104-130 104-130 104-40L104 30C104 100 50 132 0 132C-50 132-104 100-104 30Z',skin);
 if(beard)pt('M-100 25C-60 62-40 50 0 50C40 50 60 62 100 25C104 100 50 132 0 132C-50 132-104 100-100 25Z',hair,0);
 if(!cap)pt('M-112-20C-130-150-30-165 20-150C100-155 130-90 112-20C95-60 80-75 40-78C0-60-70-70-90-60C-100-50-104-40-112-20Z',hair);
 let bl=((t+3*(o.id||0)*.37)%2.7+2.7)%2.7<.12;
 for(let s of[-1,1]){if(bl){c.beginPath();c.moveTo(s*44-22,0);c.lineTo(s*44+22,0);fs(null,8)}else{el(s*44,-4,27+wide*5,30+wide*8,'#fff',7);ci(s*44+lx*11,-4+ly*13,13-wide*3,K,0);ci(s*44+lx*11+4,-9+ly*13,4,'#fff',0)}
  at(s*44,-50-wide*12,1,s*brow*.35,()=>{c.beginPath();c.moveTo(-26,0);c.lineTo(26,0);fs(null,12,beard||cap?'#2a1c1c':hair)})}
 c.beginPath();c.moveTo(-4,14);c.quadraticCurveTo(16,38,-6,38);fs(null,7,'#0005');
 let my=78;
 if(mouth=='smile'){pt(`M-40 ${my-14}Q0 ${my+40} 40 ${my-14}Z`,'#7a1f2e',7)}
 else if(mouth=='o')el(0,my,17,22,'#7a1f2e',7);
 else if(mouth=='talk')el(0,my,30,6+talk*22,'#7a1f2e',7);
 else if(mouth=='grit'){rr(-42,my-16,84,34,12,'#fff',7);for(let i=-1;i<2;i++){c.beginPath();c.moveTo(i*21,my-16);c.lineTo(i*21,my+18);fs(null,5)}}
 else if(mouth=='wavy'){c.beginPath();c.moveTo(-38,my);for(let i=1;i<=8;i++)c.lineTo(-38+i*9.5,my+(i%2?-9:9));fs(null,8)}
 else{c.beginPath();c.moveTo(-26,my);c.lineTo(26,my);fs(null,9)}
 if(cap){pt('M-140-78C-150-190 150-190 140-78Z','#26305e');pt('M-118-80L118-80L112-44C50-64-50-64-112-44Z',K);rr(-120,-100,240,26,8,Y,7);pt('M-34-128L0-112L34-128L12-140L0-150L-12-140Z',Y,5)}
 if(head){c.beginPath();c.arc(0,-10,140,PI*1.02,PI*1.98);fs(null,34);fs(null,18,'#59627f');let j=(o.shake||0);for(let s of[-1,1])rr(s*128-30+S(t*90+s)*j,-34+S(t*77)*j,60,96,24,head=='r'?R:'#59627f');
  c.beginPath();c.moveTo(-124,58);c.quadraticCurveTo(-110,118,-48,100);fs(null,16);fs(null,7,'#59627f');ci(-46,100,13,K,0)}
 if(sweat)for(let i=0;i<3;i++){let k=((t*.9+i*.37)%1+1)%1,s=i%2?1:-1;at(s*(98+i*12),-60+k*130,.9,0,()=>{c.globalAlpha=1-k*k;pt('M0-22C16 0 14 18 0 18C-14 18-16 0 0-22Z','#7fdcff',5);c.globalAlpha=1})}
}
function pilot(x,y,s,o){at(x,y,s,o.rot||0,()=>{
 pt('M-210 1100L-210 420C-210 230-150 175-60 160L60 160C150 175 210 230 210 420L210 1100Z','#fff');
 for(let q of[-1,1])at(q*140,212,1,q*.42,()=>{rr(-46,-18,92,36,8,K,0);for(let i=-1;i<2;i++)rr(-5+i*22,-14,9,28,2,Y,0)});
 pt('M-52 158L0 215L52 158L30 150L-30 150Z','#e8ecf5',7);pt('M-16 210L16 210L26 380L0 410L-26 380Z',K,4);for(let i=0;i<4;i++)ci(0,470+i*90,8,K,0);
 face({cap:1,head:1,...o})})}
function phone(x,y,s,r,o={}){at(x,y,s,r,()=>{rr(-130,-250,260,500,44,K,0);rr(-114,-232,228,464,30,o.scr||'#8ee3f0',0);rr(-34,-222,68,16,8,K,0);
 if(o.face){let t=o.t,lx=o.lx||0,ly=o.ly||0;for(let q of[-1,1]){el(q*48,-50,34,40,'#fff',7);ci(q*48+lx*14,-50+ly*16,16,K,0);ci(q*48+lx*14+5,-57+ly*16,5,'#fff',0)}
  if(o.mouth=='o')el(0,48,22,28,'#7a1f2e',7);else pt('M-36 36Q0 82 36 36Z','#7a1f2e',7);
  for(let i=0;i<4;i++){let on=((Math.floor(t*4))%5)>i;rr(-56+i*30,150-i*16,20,24+i*16,5,on?R:'#0003',0)}}
 if(o.draw)o.draw()})}
function plane(x,y,s,r,o={}){at(x,y,s,r,()=>{let b=o.col||'#fff';
 pt('M-300-20L-440 40L-350 46L-200 20Z','#c9d3ea');
 let p='M-400-40C-385-78-340-85-300-85L240-85C340-85 410-30 412 8C410 60 320 82 220 82L-160 82C-300 74-385 20-400-40Z';
 pt('M-385-50L-450-220L-355-220L-215-80Z',o.acc||R);
 pt(p,b);c.save();c.clip(new Path2D(p));c.fillStyle=o.acc||R;c.fillRect(-420,38,860,60);c.fillStyle='#0001';c.fillRect(-420,20,860,18);c.restore();pt(p,null);
 for(let i=0;i<8;i++)rr(-215+i*55,-46,34,46,14,o.win||'#8fd9f2',7);
 pt('M268-50L330-44C350-32 360-20 366-6L268-6Z','#8fd9f2',7);
 at(30,120,1,0,()=>rr(-60,-30,130,62,28,'#59627f'));
 pt('M70 40L-170 210L-80 212L190 44Z','#e3e9f6');
 if(o.face){for(let q of[0,1]){}}
})}
function minime(i,x,y,s,t,o={}){let sk=['#c98a5b','#e0ab7c','#8f5a3a','#b87a4b'][i%4],h=['#2a1c1c','#4a2c1c','#111','#5c3a21'][(i*3)%4],sh=[T,Y,'#ff8a5c','#9b7bff',G][(i*2)%5];
 at(x,y,s,0,()=>{rr(-150,-120,300,420,50,'#3a4b8f');pt('M-140 330C-140 210-90 170-40 160L40 160C90 170 140 210 140 330Z',sh);face({skin:sk,hair:h,t:t+i,id:i,ly:1,long:i%3==1,mouth:i%4==2?'smile':'flat',beard:i%5==3});
  at(0,235,.46,S(i)*.1,()=>{phone(0,0,1,0,{scr:'#fff'})})})}

