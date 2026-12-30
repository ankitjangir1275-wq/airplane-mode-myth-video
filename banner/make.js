// YouTube banner (2560x1440), composed for the mobile safe area. Reuses the art in scene.html.
// Usage: node banner/make.js            -> The What If Show
//        node banner/make.js samjho studio -> banner/samjho-studio-*.png (uses logo/samjho-studio-logo-transparent.png, which already holds the name)
//        node banner/make.js samjho lab    -> banner/samjho-lab-*.png
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),root=path.join(__dirname,'..');
const [N1,N2]=process.argv.slice(2).map(x=>x.toUpperCase()),pre=N1?`${N1}-${N2}-`.toLowerCase():'';
const nl=__dirname+`/../logo/${pre}logo-transparent.png`,newLogo=N1&&fs.existsSync(nl)?'data:image/png;base64,'+fs.readFileSync(nl).toString('base64'):'';
const mark='data:image/svg+xml;base64,'+Buffer.from(fs.readFileSync(root+'/logo/logo-transparent.svg','utf8').replace('<svg ','<svg width="1024" height="1024" ')).toString('base64');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+root+'/scene.html');await p.evaluate(()=>ready);
const crops=await p.evaluate(async([mark,N1,N2,newLogo])=>{
 const BW=2560,BH=1440,cv=document.getElementById('c');cv.width=BW;cv.height=BH;
 c.fillStyle=gr('#1a1547','#ff9f7a',0,1330,'#6b3fa0');c.fillRect(0,0,BW,BH);
 at(1280,720,1,0,()=>{c.globalAlpha=.07;for(let i=0;i<16;i++){c.rotate(PI/8);c.beginPath();c.moveTo(0,0);c.lineTo(1700,-170);c.lineTo(1700,170);c.closePath();c.fillStyle='#fff';c.fill()}c.globalAlpha=1});
 for(let i=0;i<150;i++){c.globalAlpha=.35+.6*rnd(i+7);ci(rnd(i)*BW,rnd(i+300)*950,2+rnd(i+90)*4,'#fff',0)}c.globalAlpha=1;
 // TV-only area: planet, moon, skyline
 at(420,240,1,-.3,()=>{ci(0,0,110,'#ff8a5c',12);el(0,0,190,42,null,22);el(0,0,190,42,null,9,Y);c.beginPath();c.arc(0,0,104,PI*1.05,PI*1.95);c.closePath();c.fillStyle='#ff8a5c';c.fill()});
 ci(2130,230,100,'#fff4dc',12);ci(2100,200,20,'#e6d0ab',0);ci(2165,255,28,'#e6d0ab',0);ci(2110,275,13,'#e6d0ab',0);
 pt('M-40 1200Q500 1060 1100 1180T2100 1120T2620 1160L2620 1500L-40 1500Z','#3a2468');
 for(let i=0;i<32;i++){let h=60+rnd(i)*170;rr(i*84-20,1330-h,64,500,8,'#241748',7);for(let j=0;j<4;j++)if(rnd(i*5+j)>.35)rr(i*84-2,1350-h+j*36,14,16,2,Y,0)}
 // desktop band, outside the mobile area
 cloud(110,890,.7,'#ffffffcc');cloud(2465,600,.7,'#ffffffcc');
 plane(235,690,.5,-.08,{});
 tower(2290,880,1,1.4);
 // mobile safe area: x 507-2053, y 508-932
 const im=new Image();im.src=newLogo||mark;await im.decode();
 if(newLogo){const o=document.createElement('canvas');o.width=o.height=1024;const q=o.getContext('2d');q.drawImage(im,0,0);const d=q.getImageData(0,0,1024,1024).data;let x0=1024,x1=0,y0=1024,y1=0;
  for(let i=3,k=0;i<d.length;i+=4,k++)if(d[i]>20){const x=k%1024,y=k>>10;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const h=398,w=h*(x1-x0)/(y1-y0);c.drawImage(im,x0,y0,x1-x0,y1-y0,535,521,w,h)}
 else{let s=396/863;c.drawImage(im,207,85,628,863,560,522,628*s,396)}
 const pill=(x,y,w=410)=>at(x+w/2,y,w/410,-.03,()=>{rr(-205,-40,410,80,40,R,9);tx('Kya hoga agar...?',0,3,48,'#fff')});
 if(newLogo){tx('KYA HOGA',1115,650,128,'#fff',30,'left');tx('AGAR...?',1115,800,150,Y,32,'left')}
 else if(N1){const wd=(q,z)=>{c.font=`${z}px LO`;c.font=c.font.includes('LO')?c.font:`${z}px "Lilita One"`;return c.measureText(q).width};
  const z=Math.min(230,200*770/wd(N1,200)),w2=wd(N2,120);tx(N1,900,632,z,Y,38,'left');tx(N2,905,826,120,'#fff',26,'left');pill(905+w2+32,832,Math.min(410,1690-(905+w2+32)))}
 else{tx('THE',905,560,76,'#fff',22,'left');tx('WHAT IF',900,692,200,Y,38,'left');tx('SHOW',905,842,112,'#fff',26,'left');pill(1243,848)}
 waves(1860,715,.1,{n:2,max:165,a0:-.7,a1:.75,col:Y,lw:11});waves(1860,715,.1,{n:2,max:165,a0:PI-.7,a1:PI+.7,col:Y,lw:11});
 phone(1860,720,.66,.1,{face:1,t:.6,lx:-.8,ly:0,mouth:'o'});
 const crop=(x,y,w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(cv,-x,-y);return o.toDataURL('image/png')};
 return{'youtube-banner':cv.toDataURL('image/png'),'preview-mobile':crop(507,508,1546,423),'preview-desktop':crop(0,508,2560,423)}},[mark,N1,N2,newLogo]);
for(const[k,v]of Object.entries(crops))fs.writeFileSync(`${__dirname}/${pre}${k}.png`,Buffer.from(v.split(',')[1],'base64'));
await b.close()})();
