// ---- overlay cards
function hookCard(t){let a=pop(t,2.0,.25)*(1-pr(t,5.75,5.95));if(a<=0)return;out.save();out.translate(54,210);out.scale(a,a);out.textAlign='left';out.textBaseline='middle';FT(52);rr(0,0,574,84,16,Y);txt('SWITCH DABAOGE?',22,45,K);out.restore()}
function list(t,a0,b0,title,R0,w=520){let a=pop(t,a0,.3)*(1-pr(t,b0-.2,b0));if(a<=0)return;out.save();out.translate(54,210);out.scale(a,a);out.textAlign='left';out.textBaseline='middle';FT(42);rr(0,0,w,70,14,Y);txt(title,18,37,K);R0=R0.filter(r=>t>r[1]);if(R0.length){rr(0,76,w,R0.length*64+18,14,'#fffaf0');R0.forEach(([s,q,e,ok],i)=>{let y=76+42+i*64,d=t>=e;if(d&&ok)rr(8,y-29,w-16,60,10,'#ffe27a');FT(42);let W1=out.measureText(s).width;out.globalAlpha=d&&!ok?.45:1;txt(s,18,y+2,K);out.globalAlpha=1;if(d&&!ok){out.fillStyle='#e2342c';out.fillRect(16,y-2,W1*eo(pr(t,e,e+.2))+4,6)}if(d)mark(W1+38,y,ok)})}out.restore()}
// big question on the very first frame, a danger meter that every wrong idea pushes up, and the cut to black
function bigHook(t){let k=1-pr(t,1.85,2.02);if(k<=0)return;let a=1+.05*Math.max(0,1-t/.25);out.save();out.globalAlpha=k;out.translate(540,215);out.scale(a,a);out.textAlign='center';out.textBaseline='middle';out.lineJoin='round';[['GAS LEAK HAI',104,0,'#fff'],['SWITCH DABAOGE?',90,108,Y]].forEach(([s,z,y,c])=>{FT(z);out.lineWidth=26;out.strokeStyle='#0b0a14';out.strokeText(s,0,y);out.fillStyle=c;out.fillText(s,0,y)});out.restore()}
const MT=[[2,.4],[2.4,.5],[3.2,.88],[4.6,.88],[4.9,.5],[15.6,.5],[16.9,.55],[17.5,.88],[18.5,.5],[20.9,.6],[21.6,.9],[22.6,1],[23.6,.6],[24.7,.55],[25.0,.35],[25.8,.3],[26.3,.18],[28,.10],[38.8,.18],[41,.5],[42.4,.75],[43.9,1]];
function meter(t){let on=(t>2&&t<5.95)||(t>15.65&&t<28.45)||(t>38.8&&t<44);if(!on)return;let i=0;while(i<MT.length-2&&t>=MT[i+1][0])i++;let v=lp(MT[i][1],MT[i+1][1],pr(t,MT[i][0],MT[i+1][0])),hot=v>.7,c=hot?'#ff3b30':v>.35?'#ffb020':'#35c98a',j=hot?3*S(t*50):0;out.save();out.translate(770+j,210);out.textAlign='left';out.textBaseline='middle';rr(0,0,256,84,14,'rgba(10,10,20,.88)',c,4);FT(30);txt('KHATRA',18,25,'#fff');for(let n=0;n<8;n++){out.globalAlpha=v*8>n+.05?1:.18;out.fillStyle=c;out.fillRect(18+n*28,45,23,24)}out.restore()}
function black(t){if(t<44)return;out.fillStyle='#000';out.fillRect(0,0,W,H);let k=pop(t,44.28,.22);if(k<=0)return;out.save();out.translate(540,900);out.scale(k,k);out.textAlign='center';out.textBaseline='middle';FT(112);out.fillStyle='#fff';out.fillText('PHIR KYA HUA?',0,0);out.restore()}
// ---- film finish: the frame is rendered to a float target, then inked, graded gold and grained
const RTc=new THREE.WebGLRenderTarget(W*Q,H*Q,{type:THREE.HalfFloatType,samples:4});
qm.uniforms.c={value:RTc.texture};qm.uniforms.tm={value:0};qm.uniforms.go={value:1};qm.transparent=false;qm.fragmentShader=qm.fragmentShader.replace('uniform sampler2D t;','uniform sampler2D t,c;uniform float tm,go;float hs(vec2 p){p=fract(p*vec2(123.34,456.21)+tm*.137);p+=dot(p,p+45.32);return fract(p.x*p.y);}').replace(/gl_FragColor=vec4\(\.045[^;]*;/,`
 vec3 k=mix(texture2D(c,v).rgb,vec3(.018,.009,.014),e*.93);
 vec2 q=(v-.5)*vec2(1.,1.35);k*=mix(1.,.40,smoothstep(.28,.88,length(q)));
 k*=.92;float Y0=dot(k,vec3(.2126,.7152,.0722))+1e-4;vec3 A=(k*(2.51*k+.03))/(k*(2.43*k+.59)+.14);float Y1=(Y0*(2.51*Y0+.03))/(Y0*(2.43*Y0+.59)+.14);k=mix(A,k*Y1/Y0,.55);k=pow(clamp(k,0.,1.),vec3(1./2.2));
 float l=dot(k,vec3(.299,.587,.114));vec3 g=mix(vec3(l),k,.80);g=mix(g,vec3(1.,.93,.76)*max(l,.86),smoothstep(.74,1.,l)*.75);
 g*=mix(vec3(.86,.98,1.10),vec3(1.09,.985,.78),smoothstep(.08,.62,l));g=mix(g,g*g*(3.-2.*g),.45);g=g*.955+vec3(.026,.018,.012);k=g;
 k+=(hs(floor(v/px/${Q.toFixed(1)}))-.5)*.040*(1.-l*.6);gl_FragColor=vec4(k,1.);`);qm.needsUpdate=true;
let ready0=false;const warm=out.createRadialGradient(120,300,60,300,600,1500);warm.addColorStop(0,'rgba(255,190,90,.12)');warm.addColorStop(1,'rgba(255,190,80,0)');
window.draw=t=>{now=t;if(!ready0){prep(sc);prep(iw);ready0=true}
 let i=0;while(i<SH.length-1&&t>=SH[i+1][0])i++;let[,f,cl0]=SH[i],s=cl0?iw:sc;f(t);qm.uniforms.tm.value=Math.round(t*24)%97;
 s.overrideMaterial=null;R.setRenderTarget(RTc);R.setClearColor('#080a14',1);cam.layers.set(0);cam.layers.enable(2);R.clear();R.render(s,cam);cam.layers.set(0);s.overrideMaterial=inkM;R.setRenderTarget(RTk);R.setClearColor(0,0);R.clear();R.shadowMap.autoUpdate=false;R.render(s,cam);R.shadowMap.autoUpdate=true;s.overrideMaterial=null;R.setRenderTarget(null);R.render(qs,qc);
 out.setTransform(Q,0,0,Q,0,0);out.globalAlpha=1;out.filter='none';out.imageSmoothingQuality='high';out.drawImage(R.domElement,0,0,W,H);
 bl.filter='brightness(.72) contrast(2.4) sepia(.55) saturate(1.7) blur(9px)';bl.drawImage(out.canvas,0,0,270,480);out.globalCompositeOperation='lighter';out.globalAlpha=.13;out.drawImage(bl.canvas,0,0,W,H);out.globalAlpha=1;if(!cl0){out.fillStyle=warm;out.fillRect(0,0,W,H)}out.globalCompositeOperation='source-over';
 for(let[a,c,m]of[[7.75,'#fff2c8',.95],[14.35,'#fff2c8',.8]])if(t>=a&&t<a+.35){out.globalAlpha=m*(1-pr(t,a,a+.35));out.fillStyle=c;out.fillRect(0,0,W,H);out.globalAlpha=1}
 if(t>7.75&&t<10.25)badge(t,7.9,10.2,'SOCHO','KHATRA!','#ff8a4a');
 hookCard(t);list(t,15.75,23.9,'GAS LEAK!',[['LIGHT',15.8,15.95,0],['EXHAUST FAN',16.4,18.4,0],['MAACHIS',21.25,23.1,0]]);
 list(t,24,36.05,'GAS LEAK!',[['REGULATOR BAND',24.1,25.0,1],['KHIDKI-DARWAZE KHOLO',25.45,26.3,1],['SAB BAHAR',26.7,27.6,1],['1906 PAR CALL',27.7,29.5,1]],690);
 badge(t,28.6,36.05,'LPG HELPLINE','1906','#6fe0a0');meter(t);bigHook(t);caption(t);black(t)};
// exact footfalls for the sound track
window.steps=()=>{let r=[],last={};for(let i=0;i<D*60;i++){let t=i/60,j=0;now=t;while(j<SH.length-1&&t>=SH[j+1][0])j++;STEPS.length=0;SH[j][1](t);let sj=j;for(let[,n,p,run]of STEPS){let k=n+j;if(last[k]!=null&&last[k]!==p&&P[n].root.visible)r.push([+t.toFixed(3),n,+run.toFixed(2),ext.visible?1:0,+P[n].root.position.distanceTo(cam.position).toFixed(1)]);last[k]=p}}return r};
let CAPS;window.boot=(async()=>{CAPS=CAPDATA})();
// side view of one gait cycle, for checking the walk and the run (run.js)
window.gait=(n,run,k,yaw=PI/2)=>{SH.unshift([-1,()=>{outside();let L=stride(n,run);act(n,-.2,1,yaw,{d:k*L,amp:1,run});look([-.2,1.5,13.5],[-.2,1.55,1],30)}]);let b=bigHook;draw(-.5);SH.shift()};
