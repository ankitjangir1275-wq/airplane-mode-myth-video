function list(t,a0,b0,title,R0,w=520){let a=pop(t,a0,.3)*(1-pr(t,b0-.2,b0));if(a<=0)return;out.save();out.translate(54,210);out.scale(a,a);out.textAlign='left';out.textBaseline='middle';FT(42);rr(0,0,w,70,14,Y);txt(title,18,37,K);R0=R0.filter(r=>t>r[1]);if(R0.length){rr(0,76,w,R0.length*64+18,14,'#fffaf0');R0.forEach(([s,q,e,ok],i)=>{let y=76+42+i*64,d=t>=e;if(d&&ok)rr(8,y-29,w-16,60,10,'#ffe27a');FT(42);let W1=out.measureText(s).width;out.globalAlpha=d&&!ok?.45:1;txt(s,18,y+2,K);out.globalAlpha=1;if(d&&!ok){out.fillStyle='#e2342c';out.fillRect(16,y-2,W1*eo(pr(t,e,e+.2))+4,6)}if(d)mark(W1+38,y,ok)})}out.restore()}
// big question on the very first frame, a danger meter, and the slow fade
function bigHook(t){let k=1-pr(t,3.30,3.44);if(k<=0)return;let b0=Math.max(0,jolt(t)),j=6*b0*S(t*140),a=1+.06*b0;out.save();out.globalAlpha=k;out.translate(540+j,215);out.scale(a,a);out.textAlign='center';out.textBaseline='middle';out.lineJoin='round';[['PAPA BAHAR HAIN',104,0,'#fff'],['KHOLOGE?',118,118,Y]].forEach(([s,z,y,c])=>{FT(z);out.lineWidth=26;out.strokeStyle='#0b0a14';out.strokeText(s,0,y);out.fillStyle=c;out.fillText(s,0,y)});out.restore()}
const MT=[[3.6,.35],[5,.5],[6.6,.68],[10.4,.72],[12.1,.8],[14,.9],[15.4,.75],[18.6,.72],[19.7,.9],[22,.85],[25,.78],[26.6,.9],[28.3,1],[29.8,1],[31,.6],[32,.15],[33,.1]];
function meter(t){let on=t>3.5&&t<33;if(!on)return;let i=0;while(i<MT.length-2&&t>=MT[i+1][0])i++;let v=lp(MT[i][1],MT[i+1][1],pr(t,MT[i][0],MT[i+1][0])),hot=v>.7,c=hot?'#ff3b30':v>.35?'#ffb020':'#35c98a',j=hot?3*S(t*50):0;out.save();out.translate(770+j,210);out.textAlign='left';out.textBaseline='middle';rr(0,0,256,84,14,'rgba(10,10,20,.88)',c,4);FT(30);txt('KHATRA',18,25,'#fff');for(let n=0;n<8;n++){out.globalAlpha=v*8>n+.05?1:.18;out.fillStyle=c;out.fillRect(18+n*28,45,23,24)}out.restore()}
// one short word that slams in on a new danger
function hit(t,a,d,s,y=470){if(t<a||t>a+d)return;let k=pr(t,a,a+.10),z=lp(2.1,1,eo(k)),o=Math.min(1,k*3)*(1-pr(t,a+d-.08,a+d));out.save();out.globalAlpha=o;out.translate(540+(k>=1?4*S(t*90)*(1-pr(t,a+.1,a+.35)):0),y);out.rotate(-.05);out.scale(z,z);out.textAlign='center';out.textBaseline='middle';out.lineJoin='round';FT(170);out.lineWidth=34;out.strokeStyle='#0b0a14';out.strokeText(s,0,0);out.fillStyle='#ff3426';out.fillText(s,0,0);out.restore()}
// ---- film finish: the frame is rendered to a float target, then inked, graded gold and grained
const RTc=new THREE.WebGLRenderTarget(W*Q,H*Q,{type:THREE.HalfFloatType,samples:4});
qm.uniforms.c={value:RTc.texture};qm.uniforms.tm={value:0};qm.uniforms.go={value:1};qm.transparent=false;qm.fragmentShader=qm.fragmentShader.replace('uniform sampler2D t;','uniform sampler2D t,c;uniform float tm,go;float hs(vec2 p){p=fract(p*vec2(123.34,456.21)+tm*.137);p+=dot(p,p+45.32);return fract(p.x*p.y);}').replace(/gl_FragColor=vec4\(\.045[^;]*;/,`
 vec3 k=mix(texture2D(c,v).rgb,vec3(.018,.009,.014),e*.93);
 vec2 q=(v-.5)*vec2(1.,1.35);k*=mix(1.,.46,smoothstep(.30,.90,length(q)));
 k*=.92;float Y0=dot(k,vec3(.2126,.7152,.0722))+1e-4;vec3 A=(k*(2.51*k+.03))/(k*(2.43*k+.59)+.14);float Y1=(Y0*(2.51*Y0+.03))/(Y0*(2.43*Y0+.59)+.14);k=mix(A,k*Y1/Y0,.55);k=pow(clamp(k,0.,1.),vec3(1./2.2));
 float l=dot(k,vec3(.299,.587,.114));vec3 g=mix(vec3(l),k,.80);g=mix(g,vec3(1.,.93,.76)*max(l,.86),smoothstep(.74,1.,l)*.75);
 g*=mix(vec3(.86,.98,1.10),vec3(1.09,.985,.78),smoothstep(.08,.62,l));g=mix(g,g*g*(3.-2.*g),.45);g=g*.955+vec3(.026,.018,.012);k=g;
 k+=(hs(floor(v/px/${Q.toFixed(1)}))-.5)*.040*(1.-l*.6);gl_FragColor=vec4(k,1.);`);qm.needsUpdate=true;
let ready0=false;const warm=out.createRadialGradient(120,300,60,300,600,1500);warm.addColorStop(0,'rgba(255,190,90,.12)');warm.addColorStop(1,'rgba(255,190,80,0)');
const WP=WARP;let wAcc=0;const SEG=WP.map(([a,b,r])=>{let q=[a,b,r,wAcc];wAcc+=(b-a)/r;return q});
// story time (shots, captions, lists) for a moment of the finished, tighter cut
const storyT=t=>{let s=SEG[0];for(let q of SEG)if(t>=q[3]-1e-6)s=q;return Math.min(s[1]-1e-4,s[0]+(t-s[3])*s[2])};
window.draw=t=>draw0(storyT(t));const draw0=t=>{now=t;if(!ready0){prep(sc);prep(iw);ready0=true}
 let i=0;while(i<SH.length-1&&t>=SH[i+1][0])i++;let[,f,cl0]=SH[i],s=cl0?iw:sc;f(t);qm.uniforms.tm.value=Math.round(t*24)%97;
 if(LIVE){s.overrideMaterial=null;phone.visible=false;R.setRenderTarget(RTp);R.setClearColor('#c98a3c',1);R.clear();R.render(s,pcam);phone.visible=true}s.overrideMaterial=null;R.setRenderTarget(RTc);R.setClearColor('#080a14',1);cam.layers.set(0);cam.layers.enable(2);R.clear();R.render(s,cam);cam.layers.set(0);s.overrideMaterial=inkM;R.setRenderTarget(RTk);R.setClearColor(0,0);R.clear();R.shadowMap.autoUpdate=false;R.render(s,cam);R.shadowMap.autoUpdate=true;s.overrideMaterial=null;R.setRenderTarget(null);R.render(qs,qc);
 out.setTransform(Q,0,0,Q,0,0);out.globalAlpha=1;out.filter='none';out.imageSmoothingQuality='high';out.drawImage(R.domElement,0,0,W,H);
 bl.filter='brightness(.72) contrast(2.4) sepia(.55) saturate(1.7) blur(9px)';bl.drawImage(out.canvas,0,0,270,480);out.globalCompositeOperation='lighter';out.globalAlpha=.13;out.drawImage(bl.canvas,0,0,W,H);out.globalAlpha=1;if(!cl0){out.fillStyle=warm;out.fillRect(0,0,W,H)}out.globalCompositeOperation='source-over';
 if(t>=5.95&&t<7.8){let g=out.createRadialGradient(540,960,330,540,960,545);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.72,'rgba(0,0,0,.18)');g.addColorStop(.93,'rgba(4,3,8,.96)');g.addColorStop(1,'#040308');out.fillStyle=g;out.fillRect(0,0,W,H)}
 list(t,7.95,15.55,'DARWAZE PAR KAUN?',[['AWAAZ SUNKAR KHOLO',8.1,11.9,0]],600);
 list(t,16.2,29.8,'DARWAZE PAR KAUN?',[['CODE WORD POOCHHO',16.35,18.45,1],['KUNDI LAGAO',20.65,21.12,1],['PEECHE KA DARWAZA',23.55,24.76,1],['112 PAR CALL',25.2,26.5,1]],600);
 meter(t);bigHook(t);hit(t,6.62,.75,'NAKLI!',1560);caption(t)};
// exact footfalls for the sound track
window.steps=()=>{let r=[],last={};for(let i=0;i<D*60;i++){let T1=i/60,t=storyT(T1),j=0;now=t;while(j<SH.length-1&&t>=SH[j+1][0])j++;STEPS.length=0;SH[j][1](t);let sj=j;for(let[,n,p,run]of STEPS){let k=n+j;if(last[k]!=null&&last[k]!==p&&P[n].root.visible)r.push([+T1.toFixed(3),n,+run.toFixed(2),1,+P[n].root.position.distanceTo(cam.position).toFixed(1)]);last[k]=p}}return r};
let CAPS;window.boot=(async()=>{CAPS=CAPDATA})();
// side view of one gait cycle, for checking the walk and the run (run.js)
window.gait=(n,run,k,yaw=PI/2)=>{SH.unshift([-1,()=>{base(0);hall();let L=stride(n,run);act(n,-.2,30,yaw,{d:k*L,amp:1,run});look([-.2,1.5,42.5],[-.2,1.55,30],30)}]);let b=bigHook;draw0(-.5);SH.shift()};
