// Graphics: HDR sky used as the light source, PBR material patches, planar reflections, GPU particles, rain,
// and the film pass (ambient occlusion, sun rays, motion blur, bloom, ACES, colour grade).
const Gfx = (() => {
THREE.ColorManagement.legacyMode = false; // colours below are written in sRGB and lit in linear light
const V2 = THREE.Vector2, V3 = THREE.Vector3, M4 = THREE.Matrix4;

// ---- one tiling noise texture drives ground colour, bumps, puddles, clouds and smoke. r height, gb slope, a second height
const NZ = 256, noise = (() => {
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, fbm = () => { const out = new Float32Array(NZ * NZ); let amp = 1; for (const p of [8, 16, 32, 64, 128]) { const g = Float32Array.from({ length: p * p }, R); for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) { const u = x / NZ * p, v = y / NZ * p, i = u | 0, j = v | 0, a = u - i, b = v - j, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), G = (q, w) => g[(w % p) * p + q % p]; out[y * NZ + x] += amp * ((G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h); } amp *= .55; } let lo = 9, hi = -9; for (const q of out) { lo = Math.min(lo, q); hi = Math.max(hi, q); } return out.map(q => (q - lo) / (hi - lo)); };
  const a = fbm(), b = fbm(), d = new Uint8Array(NZ * NZ * 4); for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) { const k = y * NZ + x, r = a[y * NZ + (x + 1) % NZ], u = a[((y + 1) % NZ) * NZ + x], c = v => Math.max(0, Math.min(255, v)); d.set([a[k] * 255, c(128 + (a[k] - r) * 1300), c(128 + (a[k] - u) * 1300), b[k] * 255], k * 4); }
  const t = new THREE.DataTexture(d, NZ, NZ); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
const U = { uTime: { value: 0 }, uNoise: { value: noise }, uWet: { value: 0 }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: new M4() }, uPlane: { value: 0 }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uFill: { value: new THREE.Color() } };

// ---- additions to three's standard material
const HEAD = 'varying vec3 vWP;uniform float uTime,uWet,uReflOn,uPlane;uniform sampler2D uNoise,uRefl;uniform mat4 uReflM;uniform vec3 uSunDir,uSunCol;\n#define NT(s) texture2D(uNoise,vWP.xz*s)\n';
const KIND = {
  ground: { col: 'vec4 n1=NT(.017),n2=NT(.11),n3=NT(.63);diffuseColor.rgb*=(.55+.9*n1.a)*(.7+.6*n2.r)*(.75+.5*n3.r);', nor: 'vec2 sl=(NT(.11).gb-.5)*.8+(NT(.63).gb-.5)*.9*exp(-length(vViewPosition)*.02);normal=normalize(normal+(viewMatrix*vec4(sl.x,0.,sl.y,0.)).xyz);' },
  // asphalt: worn grain, puddles where the noise is low, and a mirror of the cars, signs and sky
  road: { col: 'vec4 n1=NT(.019),n3=NT(.9);float pud=smoothstep(.40-.26*uWet,.31-.22*uWet,n1.a*.8+NT(.07).r*.2-.16*uWet)*smoothstep(.9,.99,vUp);float wet=max(uWet*.8,pud);diffuseColor.rgb*=(.7+.6*NT(.09).r)*(.72+.56*n3.r)*mix(1.,.42,wet);',
    rough: 'roughnessFactor=mix(roughnessFactor*(.85+.3*n3.r),uReflOn>.5?.45:.12,wet);',
    nor: 'vec2 sl=(n3.gb-.5)*.55*(1.-pud)*exp(-length(vViewPosition)*.03);vec2 rip=(texture2D(uNoise,vWP.xz*.5+vec2(uTime*.21,uTime*.13)).gb-.5)*(.05+.35*uWet);normal=normalize(normal+(viewMatrix*vec4(sl.x+rip.x*pud*.3,0.,sl.y+rip.y*pud*.3,0.)).xyz);',
    out: 'if(uReflOn>.5&&wet>.01){float dv=length(vViewPosition);vec4 q=uReflM*vec4(vWP.x,uPlane,vWP.z,1.);vec2 ru=q.xy/q.w+(rip+(n3.gb-.5)*.35*(1.-pud))*.09/(1.+dv*.06);float st=(1.-pud)*.022;vec3 rf=vec3(0.);for(int i=-2;i<3;i++)rf+=texture2D(uRefl,ru+vec2(0.,float(i)*st)).rgb*.2;float nv=clamp(dot(normalize(cameraPosition-vWP),vec3(0.,1.,0.)),0.,1.);float fr=mix(.1,1.,pow(1.-nv,3.));outgoingLight=mix(outgoingLight,rf,fr*mix(uWet*.62,.94,pud)*smoothstep(1.6,.5,abs(vWP.y-uPlane)));}' },
  sea: { nor: 'vec2 sl=(texture2D(uNoise,vWP.xz*.012+uTime*.006).gb-.5)*.5+(texture2D(uNoise,vWP.zx*.05-uTime*.012).gb-.5)*.45;normal=normalize(normal+(viewMatrix*vec4(sl.x,0.,sl.y,0.)).xyz*(.25+.75*exp(-length(vViewPosition)*.003)));' },
  wall: { col: 'diffuseColor.rgb*=(.78+.44*texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.05).r)*(.7+.3*smoothstep(6.,12.,vWP.y));' },
  // leaves: soft normals from both sides, and sunlight glowing through them
  leaf: { flat: 1, out: 'vec3 vd=normalize(vWP-cameraPosition);float tr=pow(clamp(dot(vd,uSunDir),0.,1.),3.);outgoingLight+=diffuseColor.rgb*uSunCol*(tr*.7+.02);', wind: 1 },
  car: { mask: 1 }, // marks its pixels so that motion blur leaves the car sharp
};
function patch(m, kind) {
  const k = KIND[kind]; m.customProgramCacheKey = () => kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const R = (a, b) => { if (!s.fragmentShader.includes(a)) throw Error('shader part missing: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    s.vertexShader = 'varying vec3 vWP;varying float vUp;uniform float uTime;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;vUp=objectNormal.y;');
    if (k.wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uTime*1.6+instanceMatrix[3].x+position.y)*.011*position.y;\n#endif');
    s.fragmentShader = HEAD + 'varying float vUp;\n' + s.fragmentShader;
    if (k.col) R('#include <color_fragment>', '#include <color_fragment>\n' + k.col); if (k.rough) R('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + k.rough); if (k.flat) R('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
    if (k.nor) R('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + k.nor); if (k.out) R('#include <output_fragment>', k.out + '\n#include <output_fragment>'); if (k.mask) R('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.a=.5;');
  };
  return m;
}
const std = (o = {}, kind) => { const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...o }); return kind ? patch(m, kind) : m; };

// ---- sky
const skyU = { ...U, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, disc: { value: 1 }, cloud: { value: .5 }, stars: { value: 0 }, sunS: { value: new V2(1, 1) } };
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,gnd,uSunDir,uSunCol;uniform vec2 sunS;uniform float disc,cloud,stars,uTime;uniform sampler2D uNoise;
  void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.12,.7,h));float s=max(dot(v,uSunDir),0.);vec3 sc=uSunCol/max(.001,max(uSunCol.r,max(uSunCol.g,uSunCol.b)));
  c+=sc*(pow(s,6.)*.22+pow(s,48.)*.7)*sunS.x;
  if(stars>0.&&v.y>.02){vec3 q=v*170.;vec3 f=floor(q);float r=fract(sin(dot(f,vec3(12.98,78.2,37.7)))*43758.5);c+=stars*step(.9972,r)*smoothstep(.5,.1,length(fract(q)-.5))*vec3(.9,.95,1.)*1.6;}
  c+=sc*smoothstep(.99955,.9998,s)*disc*sunS.y;
  if(v.y>.0){vec2 u=v.xz/(v.y+.16)*.085+uTime*.0006;float n=texture2D(uNoise,u).r*.62+texture2D(uNoise,u*3.1+.3).a*.28+texture2D(uNoise,u*9.).r*.1;float k=smoothstep(1.-cloud,1.28-cloud,n)*smoothstep(.0,.16,v.y);vec3 cc=mix(low*.55+top*.35,low*1.05+sc*.35*sunS.x,smoothstep(.75,.3,n)+.6*pow(s,4.));c=mix(c,cc,k*.88);}
  if(v.y<0.)c=mix(low,gnd,smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);}` });

// ---- film pass
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const P = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + f });
const LIN = 'uniform sampler2D tD;uniform vec2 nf,tn;float Z(vec2 u){float d=texture2D(tD,u).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}float ign(vec2 p){return fract(52.9829*fract(dot(p,vec2(.06711,.00584))));}\n';
const f = {}, v = x => ({ value: x });
f.ao = P({ tD: v(null), nf: v(new V2()), tn: v(new V2()) }, LIN + `vec3 W(vec2 u){float z=Z(u);return vec3((u*2.-1.)*tn*z,-z);}
void main(){vec3 p=W(v);if(-p.z>140.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float a=ign(gl_FragCoord.xy)*6.283,o=0.,R=1.1;for(int i=0;i<9;i++){float k=(float(i)+.6)/9.;a+=2.4;vec2 u=v+vec2(cos(a),sin(a))*k*R/(-p.z)/tn*.5;vec3 q=W(u)-p;float d=dot(q,q);o+=max(0.,dot(q,n)/sqrt(d+1e-4)-.1)/(1.+d*1.6);}gl_FragColor=vec4(clamp(1.-o/9.*2.3,0.,1.));}`);
f.ray = P({ tD: v(null), tC: v(null), nf: v(new V2()), tn: v(new V2()), sun: v(new V2()), k: v(0) }, LIN + `uniform sampler2D tC;uniform vec2 sun;uniform float k;void main(){if(k<.01){gl_FragColor=vec4(0.);return;}vec2 s=(sun-v)/30.,u=v+s*ign(gl_FragCoord.xy);float w=1.;vec3 c=vec3(0.);for(int i=0;i<30;i++){if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.&&texture2D(tD,u).x>.99999)c+=min(texture2D(tC,u).rgb,vec3(3.))*w;w*=.955;u+=s;}gl_FragColor=vec4(c/30.*k*exp(-length((sun-v)*vec2(tn.x/tn.y,1.))*1.6),1.);}`);
f.down = P({ t: v(null), px: v(new V2()), cut: v(0) }, 'uniform sampler2D t;uniform vec2 px;uniform float cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,v+o*px).rgb,vec3(12.))*.25;}float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(cut>0.?c*smoothstep(cut,cut*2.6,l):c,1.);}');
f.up = P({ t: v(null), px: v(new V2()) }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,v+vec2(cos(a),sin(a))*px*1.4).rgb*.125;c+=texture2D(t,v+vec2(cos(a+.785),sin(a+.785))*px*1.4).rgb*.0625;}gl_FragColor=vec4(c,1.);}'); f.up.blending = THREE.AdditiveBlending; f.up.transparent = true;
f.film = P({ tC: v(null), tD: v(null), tA: v(null), tB: v(null), tR: v(null), nf: v(new V2()), tn: v(new V2()), inv: v(new M4()), prev: v(new M4()), blur: v(0), aoOn: v(1), apx: v(new V2()), ex: v(1), time: v(0), warm: v(1), bl: v(.5) }, LIN + `uniform sampler2D tC,tA,tB,tR;uniform mat4 inv,prev;uniform float blur,aoOn,ex,time,warm,bl;uniform vec2 apx;
vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
void main(){vec4 c=texture2D(tC,v);float d=texture2D(tD,v).x;
if(blur>0.&&c.a>.8){vec4 w=inv*vec4(vec3(v,d)*2.-1.,1.);w/=w.w;vec4 p=prev*w;vec2 m=(v-(p.xy/p.w*.5+.5))*blur;float l=length(m);if(p.w>0.&&l>.0006){m*=min(1.,.045/l);float j=ign(gl_FragCoord.xy)-.5,n=1.;for(int i=0;i<8;i++){vec4 s=texture2D(tC,v+m*((float(i)+.5+j)/8.-.5));if(s.a>.8){c.rgb+=s.rgb;n++;}}c.rgb/=n;}}
if(aoOn>.5&&d<.99999){float a=0.,z=Z(v),n=0.;for(int i=0;i<9;i++){vec2 u=v+vec2(mod(float(i),3.)-1.,floor(float(i)/3.)-1.)*apx*1.3;float k=step(abs(Z(u)-z),.06*z+.1)+.001;a+=texture2D(tA,u).r*k;n+=k;}c.rgb*=mix(1.,a/n,exp(-z*.012));}
c.rgb+=texture2D(tB,v).rgb*bl+texture2D(tR,v).rgb;c.rgb=aces(c.rgb*ex);
float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 g=mix(c.rgb*vec3(.86,.98,1.16)+vec3(0.,.004,.014),c.rgb*vec3(1.09,1.01,.88),smoothstep(.08,.62,l));c.rgb=mix(c.rgb,g,warm);c.rgb=mix(vec3(l),c.rgb,1.1);
vec2 q=v-.5;c.rgb*=1.-dot(q,q)*.62;c.rgb=pow(clamp(c.rgb,0.,1.),vec3(1./2.2));c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.22);c.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c.rgb,1.);}`);

// ---- GPU particles: the CPU writes a birth, the vertex shader does the rest
const PN = 1400, pg = new THREE.BufferGeometry(), pa = {}; for (const [n, s] of [['position', 3], ['vel', 4], ['life', 4], ['tint', 4]]) { pa[n] = new THREE.BufferAttribute(new Float32Array(PN * s), s).setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, pa[n]); } pa.life.array.fill(-99);
const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, k: { value: 1 } }, vertexShader: `attribute vec4 vel,life,tint;uniform float uTime,k;uniform vec3 uSunCol,uFill;varying vec4 c;varying float sd,ho;void main(){float a=uTime-life.x,u=a/max(.01,life.y);if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float dr=(1.-exp(-a*1.4))/1.4;vec3 p=position+vel.xyz*dr;p.y-=.5*vel.w*a*a;float s=max(.04,life.z+life.w*(1.-exp(-a*2.)));vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;vec4 q=e;q.z=min(-.5,q.z+s*.6);q=projectionMatrix*q;gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=min(420.,s*k/-e.z);ho=step(tint.a,-.001);c=vec4(ho>.5?tint.rgb*6.:tint.rgb*(uFill*1.1+uSunCol*.24),abs(tint.a)*(1.-u)*smoothstep(0.,.06,u)*smoothstep(.6,3.,-e.z));sd=fract(life.x*7.3+position.x);}`,
  fragmentShader: 'uniform sampler2D uNoise;varying vec4 c;varying float sd,ho;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;if(d>1.)discard;float n=texture2D(uNoise,p*.33+sd).r*.7+texture2D(uNoise,p*.9-sd).a*.3;float a=ho>.5?smoothstep(1.,.2,d):smoothstep(1.,.15,d+(n-.5)*.9);gl_FragColor=vec4(c.rgb*(.75+.5*n)*(1.-p.y*.35),c.a*a);}' });
const points = new THREE.Points(pg, pm); points.frustumCulled = false; let pi = 0, dirty = false;
function emit(x, y, z, o) { pi = (pi + 1) % PN; const i = pi * 4; pa.position.array.set([x, y, z], pi * 3); pa.vel.array.set([o.vx || 0, o.vy || 0, o.vz || 0, o.f || 0], i); pa.life.array.set([U.uTime.value, o.t || 1, o.s || 1, o.g || 0], i); pa.tint.array.set([...o.c, o.hot ? -o.a : o.a], i); dirty = true; }

// ---- rain
const RN = 2600, rp = new Float32Array(RN * 6), re = new Float32Array(RN * 2); for (let i = 0; i < RN; i++) { const a = [Math.random() * 44, Math.random() * 22, Math.random() * 44]; rp.set([...a, ...a], i * 6); re[i * 2 + 1] = 1; }
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('e', new THREE.BufferAttribute(re, 1));
const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, cv: { value: new V3() } }, vertexShader: 'attribute float e;uniform float uTime;uniform vec3 cv;varying float a;void main(){vec3 b=vec3(44.,22.,44.),w=vec3(-2.5,-19.,1.5),p=mod(position+w*uTime-cameraPosition,b)-b*.5+cameraPosition;p-=(w-cv)*.034*e;a=(1.-e)*.8+.1;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.5,.58,.7)*a*.42,1.);}' })); rain.frustumCulled = false; rain.visible = false;

// ---- visible light beams, for headlights and street lamps
const beamMat = (col, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, col: { value: new THREE.Color(col) }, k: { value: k } }, vertexShader: 'varying float t,r;varying vec3 w;void main(){vec4 p=vec4(position,1.);vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;n=mat3(instanceMatrix)*n;\n#endif\np=modelMatrix*p;n=normalize(mat3(modelMatrix)*n);w=p.xyz;vec3 e=normalize(cameraPosition-w);r=abs(dot(n,e));t=uv.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform vec3 col;uniform float k,uTime;uniform sampler2D uNoise;varying float t,r;varying vec3 w;void main(){float n=texture2D(uNoise,w.xz*.05+vec2(uTime*.02,w.y*.05)).r;gl_FragColor=vec4(col*k*pow(t,2.2)*pow(r,2.)*(.5+n),1.);}' });

// ---- the renderer
function create(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.autoClear = true; gl.setClearColor('#000', 1); gl.info.autoReset = false;
  const hdr = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'), HF = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, sm = { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3700, 32, 24), skyMat()); dome.renderOrder = -2; dome.frustumCulled = false;
  const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat())); const pmrem = new THREE.PMREMGenerator(gl); let env = null;
  const Q = { ratio: 1, tier: 3, blur: true }, rt = {}, prev = new M4(), vp = new M4(), rc = new THREE.PerspectiveCamera(), sv = new V3(); let W = 1, H = 1, first = true;
  function size(w, h) {
    W = Math.max(2, Math.round(w * Q.ratio)); H = Math.max(2, Math.round(h * Q.ratio)); gl.setPixelRatio(1); gl.setSize(W, H, false); for (const k in rt) { rt[k].depthTexture?.dispose(); rt[k].dispose(); }
    const T = (d, o) => new THREE.WebGLRenderTarget(Math.max(1, W / d | 0), Math.max(1, H / d | 0), o); rt.main = T(1, { ...sm, depthBuffer: true, samples: Q.tier === 3 ? 4 : Q.tier === 2 ? 2 : 0 }); rt.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    rt.refl = T(Q.tier === 3 ? 2 : 3, { ...sm, depthBuffer: true }); rt.ao = T(2, { minFilter: THREE.LinearFilter, depthBuffer: false }); rt.ray = T(4, sm); for (let i = 0; i < 4; i++) rt['b' + i] = T(4 << i, sm); first = true;
  }
  const pass = (m, t) => { quad.material = m; gl.setRenderTarget(t); const a = gl.autoClear; if (m === f.up) gl.autoClear = false; gl.render(qs, qc); gl.autoClear = a; };
  function sky(s) {
    for (const k of ['top', 'mid', 'low', 'gnd']) skyU[k].value.set(s[k]).multiplyScalar(s.sky); skyU.cloud.value = s.cloud; skyU.stars.value = s.stars; skyU.sunS.value.set(s.glow, s.disc); U.uSunDir.value.set(...s.dir).normalize(); U.uSunCol.value.set(s.sun).multiplyScalar(s.si); U.uFill.value.set(s.mid).multiplyScalar(s.sky * .8); U.uWet.value = s.wet; f.film.uniforms.ex.value = s.ex; f.film.uniforms.bl.value = s.bloom; f.ray.uniforms.k.userK = s.rays; rain.visible = !!s.rain;
    skyU.disc.value = .12; env?.dispose(); env = pmrem.fromScene(envS, .01, .1, 100); skyU.disc.value = 1; return env.texture;
  }
  // the scene mirrored about the road surface near the car
  function mirror(scene, cam, y, hide) {
    U.uRefl.value = black; U.uReflOn.value = 0; if (Q.tier < 2) return; const cp = cam.position; if (cp.y - y < .3) return;
    rc.position.set(cp.x, 2 * y - cp.y, cp.z); const d = sv.set(0, 0, -1).applyQuaternion(cam.quaternion); const tx = cp.x + d.x, ty = 2 * y - (cp.y + d.y), tz = cp.z + d.z; rc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rc.up.y *= -1; rc.lookAt(tx, ty, tz); rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix); rc.far = cam.far;
    U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse); U.uPlane.value = y;
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, y + .04, 0)).applyMatrix4(rc.matrixWorldInverse), cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = rc.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(q)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1; e[14] = cl.w; rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    const was = hide.map(o => o.visible); hide.forEach(o => o.visible = false); gl.setRenderTarget(rt.refl); gl.render(scene, rc); hide.forEach((o, i) => o.visible = was[i]); U.uRefl.value = rt.refl.texture; U.uReflOn.value = 1; gl.shadowMap.autoUpdate = false;
  }
  function render(scene, cam, dt, o) {
    gl.info.reset(); U.uTime.value += dt; if (dirty) { for (const k in pa) pa[k].needsUpdate = true; dirty = false; }
    pm.uniforms.k.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); dome.position.copy(cam.position);
    gl.shadowMap.autoUpdate = true; mirror(scene, cam, o.plane, o.hide || []); gl.setRenderTarget(rt.main); gl.render(scene, cam); gl.shadowMap.autoUpdate = true;
    const D = rt.main.depthTexture, C = rt.main.texture, tn = Math.tan(cam.fov * Math.PI / 360), F = f.film.uniforms; for (const m of [f.ao, f.ray, f.film]) { m.uniforms.tD.value = D; m.uniforms.nf.value.set(cam.near, cam.far); m.uniforms.tn.value.set(tn * cam.aspect, tn); }
    F.aoOn.value = Q.tier > 1 ? 1 : 0; if (Q.tier > 1) pass(f.ao, rt.ao);
    const s = sv.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam), vis = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) * 1.4) : 0; f.ray.uniforms.k.value = vis * (f.ray.uniforms.k.userK || 0); f.ray.uniforms.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); f.ray.uniforms.tC.value = C; pass(f.ray, rt.ray);
    let src = C, w = W, h = H; for (let i = 0; i < 4; i++) { f.down.uniforms.t.value = src; f.down.uniforms.px.value.set(1 / w, 1 / h); f.down.uniforms.cut.value = i ? 0 : .95; const t = rt['b' + i]; pass(f.down, t); src = t.texture; w = t.width; h = t.height; }
    for (let i = 3; i > 0; i--) { const t = rt['b' + i]; f.up.uniforms.t.value = t.texture; f.up.uniforms.px.value.set(1 / t.width, 1 / t.height); pass(f.up, rt['b' + (i - 1)]); }
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.inv.value.copy(vp).invert(); F.prev.value.copy(first ? vp : prev); prev.copy(vp); first = false;
    F.tC.value = C; F.tA.value = rt.ao.texture; F.tB.value = rt.b0.texture; F.tR.value = rt.ray.texture; F.apx.value.set(1 / rt.ao.width, 1 / rt.ao.height); F.time.value = U.uTime.value; F.blur.value = Q.blur && !o.cut ? .62 * Math.min(1.5, (1 / 60) / Math.max(dt, .004)) : 0; pass(f.film, null);
  }
  return { gl, dome, Q, size, sky, render };
}
return { create, std, patch, U, noise, emit, points, rain, beamMat };
})();
