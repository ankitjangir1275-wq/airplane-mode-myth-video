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
const U = { uTime: { value: 0 }, uNoise: { value: noise }, uWet: { value: 0 }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: new M4() }, uPlane: { value: 0 }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uFill: { value: new THREE.Color() }, uHaze: { value: 0 }, uShade: { value: 0 }, uFar: { value: black }, uFarOn: { value: 0 }, uFarM: { value: new M4() }, uFarC: { value: new V2() }, uCube: { value: null }, uCubeOn: { value: 0 }, uNight: { value: 0 } };

// ---- sun shadows: the further the thing that casts one, the softer its edge. Ten samples turned differently at each pixel
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], a = c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a < 0 || b < a) throw Error('no shadow code'); THREE.ShaderChunk[k] = c.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
  {vec2 tx=1./shadowMapSize;float an=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832,zb=0.,nb=0.;if(shadowRadius<1.1){shadow=0.;for(int i=0;i<4;i++){float t=an+float(i)*1.571;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*1.3*tx,shadowCoord.z)*.25;}}else{for(int i=0;i<5;i++){float q=sqrt((float(i)+.5)/5.)*7.,t=an+float(i)*2.4;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*q*tx));if(z<shadowCoord.z){zb+=z;nb++;}}
  if(nb>0.){float pr=clamp((shadowCoord.z-zb/nb)*420.,shadowRadius,9.);shadow=0.;for(int i=0;i<10;i++){float q=sqrt((float(i)+.5)/10.)*pr,t=an+float(i)*2.4;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*q*tx,shadowCoord.z)*.1;}}}}
` + c.slice(b); }

// ---- additions to three's standard material
const HEAD = 'varying vec3 vWP;uniform float uTime,uWet,uReflOn,uPlane;uniform sampler2D uNoise,uRefl;uniform mat4 uReflM;uniform vec3 uSunDir,uSunCol;uniform float uHaze,uShade;varying vec3 vOP;\n#define NT(s) texture2D(uNoise,vWP.xz*s)\nuniform samplerCube uCube;uniform float uCubeOn,uNight;uniform sampler2D uFar;uniform mat4 uFarM;uniform vec2 uFarC;uniform float uFarOn;float farSh(){if(uFarOn<.5)return 1.;float k=smoothstep(40.,54.,length(vWP.xz-uFarC));if(k<.01)return 1.;vec4 q=uFarM*vec4(vWP,1.);if(abs(q.x-.5)>.495||abs(q.y-.5)>.495)return 1.;float s=0.,an=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832;for(int i=0;i<7;i++){float t=an+float(i)*2.4;vec2 o=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/7.)*.0011;s+=step(q.z-.0013,texture2D(uFar,q.xy+o).r)/7.;}return mix(1.,s,k);}\n';
const SHADE = 'diffuseColor.rgb*=1.-uShade*smoothstep(.42,.62,texture2D(uNoise,(vWP.xz+vec2(uTime*3.,uTime*1.2))*.0011).r);'; // cloud shadows drifting over the land
// fog that lies thicker near the ground and glows towards the sun
const FOG = `#ifdef USE_FOG
{vec3 fv=vWP-cameraPosition;float fl=length(fv),fh=max(.5,(vWP.y+cameraPosition.y)*.5);float ff=1.-exp(-fogDensity*fogDensity*fl*fl-uHaze*fl*exp(-fh*.035));vec3 fs=uSunCol/max(.001,max(uSunCol.r,max(uSunCol.g,uSunCol.b)));float fg=pow(max(dot(fv/max(fl,.01),uSunDir),0.),7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+fs*fg*.5*min(1.,length(uSunCol)*.3),ff);}
#endif`;
const GRIME = 'vec2 gq=vec2(vWP.x+vWP.z*.83,vWP.y);float g1=texture2D(uNoise,gq*.07).r,g2=texture2D(uNoise,gq*.55).a;';
const CUBE = k => `if(uCubeOn>.5){vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vWP-cameraPosition),rr=reflect(vd,wn);float fr=${k};outgoingLight+=min(textureCube(uCube,rr).rgb,vec3(6.))*fr;}`;
const KIND = {
  plain: { col: GRIME + 'diffuseColor.rgb*=(.8+.4*g1)*(.86+.28*g2);', rough: 'roughnessFactor=clamp(roughnessFactor*(.7+.6*g2),.04,1.);' },
  // painted or galvanised steel: rust where the noise is high
  metal: { col: GRIME + 'float ru=smoothstep(.78,.9,g2*.6+g1*.45);diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*g2),vec3(.16,.065,.03),ru*.85);', rough: 'roughnessFactor=mix(roughnessFactor*(.7+.6*g2),.95,ru);', metal: 'metalnessFactor*=1.-ru;' },
  // metallic flakes under the lacquer
  paint: { mask: 1, out: CUBE('(.05+.95*pow(1.-clamp(dot(-vd,wn),0.,1.),4.))*(1.-roughness)+.5*metalness*(1.-roughness)*dot(diffuseColor.rgb,vec3(.33))'), nor: 'vec3 fk=floor(vOP*420.);normal=normalize(normal+(fract(sin(vec3(dot(fk,vec3(12.9,78.2,37.7)),dot(fk,vec3(39.3,11.1,83.1)),dot(fk,vec3(73.1,52.2,9.7))))*43758.5)-.5)*.022*exp(-length(vViewPosition)*.2));' },
  ground: { dull: 1, col: SHADE + 'vec4 n1=NT(.017),n2=NT(.11),n3=NT(.63);vec4 n4=NT(2.3);float dr=smoothstep(.56,.8,n1.r*.6+n2.a*.45);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.02,.78),dr*.75);diffuseColor.rgb*=(.6+.8*n1.a)*(.68+.64*n2.r)*(.66+.68*n3.r)*(.72+.56*mix(.5,n4.a,exp(-length(vViewPosition)*.05)));', nor: 'vec2 sl=(NT(.11).gb-.5)*.8+(NT(.63).gb-.5)*1.1*exp(-length(vViewPosition)*.02)+(NT(2.3).gb-.5)*.7*exp(-length(vViewPosition)*.08);normal=normalize(normal+(viewMatrix*vec4(sl.x,0.,sl.y,0.)).xyz);' },
  // asphalt: worn grain, puddles where the noise is low, and a mirror of the cars, signs and sky
  road: { col: SHADE + 'vec4 n1=NT(.019),n3=NT(.9);float pud=smoothstep(.34-.2*uWet,.26-.17*uWet,n1.a*.8+NT(.07).r*.2-.16*uWet)*smoothstep(.9,.99,vUp)*step(.001,uWet);float wet=max(uWet*.8,pud);diffuseColor.rgb*=(.8+.4*NT(.09).r)*(.8+.4*n3.r)*mix(1.,.42,wet);',
    rough: 'roughnessFactor=mix(roughnessFactor*(.85+.3*n3.r),uReflOn>.5?.45:.12,wet);',
    nor: 'vec2 sl=(n3.gb-.5)*.3*(1.-pud)*exp(-length(vViewPosition)*.03);vec2 rip=(texture2D(uNoise,vWP.xz*.5+vec2(uTime*.21,uTime*.13)).gb-.5)*(.05+.35*uWet);normal=normalize(normal+(viewMatrix*vec4(sl.x+rip.x*pud*.3,0.,sl.y+rip.y*pud*.3,0.)).xyz);',
    out: 'if(uReflOn>.5){float dv=length(vViewPosition);vec4 q=uReflM*vec4(vWP.x,uPlane,vWP.z,1.);vec2 ru=q.xy/q.w+(rip+(n3.gb-.5)*.35*(1.-pud))*.09/(1.+dv*.06);float st=(1.-pud)*.022;vec3 rf=vec3(0.);for(int i=-2;i<3;i++)rf+=texture2D(uRefl,ru+vec2(0.,float(i)*st)).rgb*.2;float nv=clamp(dot(normalize(cameraPosition-vWP),vec3(0.,1.,0.)),0.,1.);float fr=mix(.1,1.,pow(1.-nv,3.));outgoingLight=mix(outgoingLight,rf,fr*mix(max(uWet*.62,.07),.94,pud)*smoothstep(1.6,.5,abs(vWP.y-uPlane)));}' },
  sea: { nor: 'vec2 sl=(texture2D(uNoise,vWP.xz*.012+uTime*.006).gb-.5)*.5+(texture2D(uNoise,vWP.zx*.05-uTime*.012).gb-.5)*.45;normal=normalize(normal+(viewMatrix*vec4(sl.x,0.,sl.y,0.)).xyz*(.25+.75*exp(-length(vViewPosition)*.003)));' },
  wall: { col: GRIME + 'diffuseColor.rgb*=(.74+.5*g1)*(.9+.2*g2)*(1.-.25*smoothstep(.5,.9,texture2D(uNoise,vec2(gq.x*.4,gq.y*.018)).r));' },
  // leaves: soft normals from both sides, and sunlight glowing through them
  leaf: { flat: 1, dull: 1, nor: 'normal=normalize(normal+vec3((texture2D(uNoise,vWP.xy*.9+vWP.z*.4).gb-.5)*.7,0.));', out: 'vec3 vd=normalize(vWP-cameraPosition);float tr=pow(clamp(dot(vd,uSunDir),0.,1.),3.);outgoingLight+=diffuseColor.rgb*uSunCol*(tr*.7+.02);', wind: 1 },
  glass: { out: CUBE('(.09+.91*pow(1.-clamp(dot(-vd,wn),0.,1.),3.))/max(.2,opacity)') },
  // street traffic: every point of the mesh says how rough, metallic, painted and bright it is
  fleet: { fleet: 1, rough: 'roughnessFactor=vPm.x;', metal: 'metalnessFactor=vPm.y;', out: 'outgoingLight+=vColor*vPm.w*(.35+uNight*4.);' },
  car: { mask: 1 }, // marks its pixels so that motion blur leaves the car sharp
};
function patch(m, kind) {
  const k = KIND[kind]; m.customProgramCacheKey = () => kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const R = (a, b) => { if (!s.fragmentShader.includes(a)) throw Error('shader part missing: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    s.vertexShader = 'varying vec3 vWP,vOP;varying float vUp;uniform float uTime;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;vOP=position;vUp=objectNormal.y;');
    if (k.wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uTime*1.6+instanceMatrix[3].x+position.y)*.011*position.y;\n#endif');
    if (k.fleet) { s.vertexShader = 'attribute vec4 pm;varying vec4 vPm;\n' + s.vertexShader.replace('#include <color_vertex>', 'vPm=pm;vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(pm.z>.5)vColor*=instanceColor;\n#endif'); s.fragmentShader = 'varying vec4 vPm;\n' + s.fragmentShader; }
    s.fragmentShader = HEAD + 'varying float vUp;\n' + s.fragmentShader;
    { const a = 'getShadow( directionalShadowMap[ i ]', L = THREE.ShaderChunk.lights_fragment_begin; if (!L.includes(a)) throw Error('no shadow call'); R('#include <lights_fragment_begin>', L.replace(a, 'farSh()*' + a)); }
    if (k.col) R('#include <color_fragment>', '#include <color_fragment>\n' + k.col); if (k.rough) R('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + k.rough); if (k.dull) R('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.12;'); if (k.metal) R('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + k.metal); R('#include <fog_fragment>', FOG); if (k.flat) R('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
    if (k.nor) R('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + k.nor); if (k.out) R('#include <output_fragment>', k.out + '\n#include <output_fragment>'); if (k.mask) R('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.a=.5;');
  };
  return m;
}
const std = (o = {}, kind = 'plain') => { const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...o }); return kind ? patch(m, kind) : m; };

// ---- sky: air that scatters sunlight and clouds with real depth, both marched ray by ray into a picture of the
// whole sky. The picture is redrawn a strip at a time and cross-faded, so that a phone can afford it.
const CN = 40, cloudTex = (() => {
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, cells = [4, 8, 14].map(n => ({ n, p: Float32Array.from({ length: n * n * n * 3 }, R) })), d = new Uint8Array(CN * CN * CN * 2);
  const worley = ({ n, p }, x, y, z) => { x *= n; y *= n; z *= n; const i = x | 0, j = y | 0, k = z | 0; let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = (((k + c + n) % n) * n * n + ((j + b + n) % n) * n + (i + a + n) % n) * 3, u = i + a + p[q] - x, v = j + b + p[q + 1] - y, w = k + c + p[q + 2] - z; m = Math.min(m, u * u + v * v + w * w); } return 1 - Math.min(1, Math.sqrt(m)); };
  for (let z = 0; z < CN; z++) for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) { const [a, b, c] = cells.map(q => worley(q, x / CN, y / CN, z / CN)), k = ((z * CN + y) * CN + x) * 2; d[k] = 255 * (a * .62 + b * .27 + c * .11); d[k + 1] = 255 * (b * .55 + c * .45); }
  const t = new THREE.Data3DTexture(d, CN, CN, CN); t.format = THREE.RGFormat; t.unpackAlignment = 1; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const C3 = () => ({ value: new THREE.Color() }), skyU = { ...U, tA: { value: black }, tB: { value: black }, mixK: { value: 0 }, low: C3(), gnd: C3(), disc: { value: 1 }, stars: { value: 0 }, sunS: { value: new V2(1, 1) } };
const volU = { ...U, tN: { value: cloudTex }, top: C3(), mid: C3(), low: C3(), cloud: { value: .5 }, thick: { value: 1 }, atm: { value: .5 }, sunS: skyU.sunS, cT: { value: 0 }, bank: { value: 0 }, cirrus: { value: 0 }, lit: C3(), amb: C3() };
const SKYUV = 'p.xz/(1.+p.y)/1.08*.5+.5'; // looking up is the middle of the picture, the horizon is near its rim
const volFrag = steps => `precision highp sampler3D;uniform sampler3D tN;uniform sampler2D uNoise;uniform vec3 top,mid,low,uSunDir,uSunCol,lit,amb;uniform vec2 sunS;uniform float cloud,thick,atm,cT,bank,cirrus;
const float RE=6360.;
float shell(vec3 d,float h){float b=RE*d.y;return -b+sqrt(max(0.,b*b+2.*RE*h+h*h));}
vec3 air(vec3 d,vec3 L){vec3 bR=vec3(.0058,.0135,.0331),sR=vec3(0.);float bM=.006,sM=0.,oR=0.,oM=0.,far=min(shell(d,60.),420.),ds=far/12.;for(int i=0;i<12;i++){float t=(float(i)+.5)*ds;vec3 p=vec3(0.,RE,0.)+d*t;float h=length(p)-RE,a=exp(-h/8.)*ds,m=exp(-h/1.2)*ds;oR+=a;oM+=m;float lr=0.,lm=0.;float ll=60./max(.12,L.y+.08)/4.;for(int k=0;k<4;k++){float q=length(p+L*(float(k)+.5)*ll)-RE;lr+=exp(-q/8.)*ll;lm+=exp(-q/1.2)*ll;}vec3 T=exp(-bR*(oR+lr)-bM*1.1*(oM+lm));sR+=T*a;sM+=T.g*m;}
 float c=dot(d,L),g=.76;return 18.*(sR*bR*.0597*(1.+c*c)+vec3(1.,.93,.82)*sM*bM*.1194*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5)));}
float dens(vec3 p,float h,float fine){vec2 w=p.xz+vec2(cT*.02,cT*.008);float cv=texture2D(uNoise,w*.0125).r*.6+texture2D(uNoise,w*.041+.4).a*.4;float cd=cloud+bank*smoothstep(30.,75.,length(p.xz));cv=smoothstep(1.-cd-.13,1.-cd+.27,cv);if(cv<.01)return 0.;
 vec3 q=vec3(w.x,p.y,w.y);float s=texture(tN,q*.17).r;s*=smoothstep(0.,.13,h)*smoothstep(1.,.35,h);float d=clamp((s-(1.-cv*.86)*.62)*3.2,0.,1.);if(fine>.5&&d>0.)d=clamp(d-(1.-texture(tN,q*.71+vec3(0.,cT*.004,0.)).g)*.42*(1.-d*.7),0.,1.);return d*cv;}
void main(){vec2 u=(v*2.-1.)*1.08;float r2=dot(u,u);if(r2>1.166){gl_FragColor=vec4(low,1.);return;}vec3 d=vec3(2.*u.x,1.-r2,2.*u.y)/(1.+r2);float h=max(d.y,0.);vec3 dd=normalize(vec3(d.x,max(d.y,.004),d.z)),L=uSunDir;float mu=dot(dd,L);
 vec3 c=mix(low,mid,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.12,.7,h));vec3 sc=uSunCol/max(.001,max(uSunCol.r,max(uSunCol.g,uSunCol.b)));if(atm>0.)c=mix(c,air(dd,L)*length(mid)*1.15,atm);float s=max(mu,0.);c+=sc*(pow(s,6.)*.2+pow(s,48.)*.6)*sunS.x;
 if(cirrus>0.){float ct=shell(dd,8.5);vec2 q=dd.xz*ct+vec2(cT*.03,cT*.01);q=mat2(.82,.57,-.57,.82)*q;q.y+=(texture2D(uNoise,q*.004).r-.5)*9.;float a=texture2D(uNoise,q*vec2(.0035,.024)).r*.6+texture2D(uNoise,q*vec2(.009,.075)+.3).a*.27+texture2D(uNoise,q*vec2(.02,.2)+.6).r*.13,m=smoothstep(.5,.72,texture2D(uNoise,q*.0045+.17).a);a=smoothstep(.42,.84,a)*m*.8*cirrus*exp(-ct*.006)*smoothstep(.03,.2,h);c=mix(c,lit*.62*(.75+.6*pow(s,4.))+amb*.25,a);}
 float T=1.;vec3 S=vec3(0.);float b=1.5,e=b+1.9*thick,t0=shell(dd,b),t1=min(shell(dd,e),t0+16.),dt=(t1-t0)/${steps}.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),near=0.,W=0.;
 float ph=mix(.0796*(1.-.49)/pow(1.49-1.4*mu,1.5),.0796*(1.-.09)/pow(1.09+.6*mu,1.5),.45)*5.+.32;
 if(cloud>.01&&t0<110.)for(int i=0;i<${steps};i++){float t=t0+(float(i)+j)*dt;vec3 p=vec3(0.,RE,0.)+dd*t;float a=(length(p)-RE-b)/(e-b);p.y-=RE;float n=dens(p,a,1.);if(n>.004){float o=0.,ls=.09;for(int k=0;k<5;k++){vec3 q=p+L*ls;o+=dens(q,clamp(a+L.y*ls/(e-b),0.,1.),0.)*ls;ls*=1.75;}
  float x=n*dt*7.,sh=exp(-o*7.)*.78+exp(-o*1.6)*.22;vec3 E=lit*ph*sh*(1.-.55*exp(-n*9.))+amb*(.35+.65*a);float k=exp(-x);S+=T*(1.-k)*E;near+=T*(1.-k)*t;W+=T*(1.-k);T*=k;if(T<.015){T=0.;break;}}}
 if(W>0.){float f=exp(-near/W*.021);vec3 hz=c*W;S=mix(hz,S,f);}gl_FragColor=vec4(c*T+S,T);}`;
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 low,gnd,uSunDir,uSunCol;uniform vec2 sunS;uniform float disc,stars,mixK;uniform sampler2D tA,tB;
  void main(){vec3 p=normalize(d);float y=p.y;p=normalize(vec3(p.x,max(p.y,-.03),p.z));vec2 u=${SKYUV};vec4 m=mix(texture2D(tA,u),texture2D(tB,u),mixK);vec3 c=m.rgb;float s=max(dot(p,uSunDir),0.);vec3 sc=uSunCol/max(.001,max(uSunCol.r,max(uSunCol.g,uSunCol.b)));
  if(stars>0.&&y>.02){vec3 q=p*170.;float r=fract(sin(dot(floor(q),vec3(12.98,78.2,37.7)))*43758.5);c+=m.a*stars*step(.9972,r)*smoothstep(.5,.1,length(fract(q)-.5))*vec3(.9,.95,1.)*1.6;}
  c+=sc*smoothstep(.99955,.9998,s)*disc*sunS.y*m.a*m.a;if(y<0.)c=mix(c,gnd,smoothstep(0.,-.12,y));gl_FragColor=vec4(c,1.);}` });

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
f.film = P({ tC: v(null), tD: v(null), tA: v(null), tB: v(null), tR: v(null), nf: v(new V2()), tn: v(new V2()), inv: v(new M4()), prev: v(new M4()), blur: v(0), aoOn: v(1), apx: v(new V2()), ex: v(1), time: v(0), warm: v(1), bl: v(.5), gA: v(new V3(1, 1, 1)), gB: v(new V3(0, 0, 0)), gC: v(new V3(1, 1, .62)) }, LIN + `uniform sampler2D tC,tA,tB,tR;uniform mat4 inv,prev;uniform float blur,aoOn,ex,time,warm,bl;uniform vec3 gA,gB,gC;uniform vec2 apx;
vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
void main(){vec4 c=texture2D(tC,v);float d=texture2D(tD,v).x;
if(blur>0.&&c.a>.8){vec4 w=inv*vec4(vec3(v,d)*2.-1.,1.);w/=w.w;vec4 p=prev*w;vec2 m=(v-(p.xy/p.w*.5+.5))*blur;float l=length(m);if(p.w>0.&&l>.0006){m*=min(1.,.045/l);float j=ign(gl_FragCoord.xy)-.5,n=1.;for(int i=0;i<8;i++){vec4 s=texture2D(tC,v+m*((float(i)+.5+j)/8.-.5));if(s.a>.8){c.rgb+=s.rgb;n++;}}c.rgb/=n;}}
if(aoOn>.5&&d<.99999){float a=0.,z=Z(v),n=0.;for(int i=0;i<9;i++){vec2 u=v+vec2(mod(float(i),3.)-1.,floor(float(i)/3.)-1.)*apx*1.3;float k=step(abs(Z(u)-z),.06*z+.1)+.001;a+=texture2D(tA,u).r*k;n+=k;}c.rgb*=mix(1.,a/n,exp(-z*.012));}
c.rgb+=texture2D(tB,v).rgb*bl+texture2D(tR,v).rgb;c.rgb=aces(c.rgb*ex);
float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 g=mix(c.rgb*vec3(.86,.98,1.16)+vec3(0.,.004,.014),c.rgb*vec3(1.09,1.01,.88),smoothstep(.08,.62,l));c.rgb=mix(c.rgb,g,warm*.6)*gA+gB*(1.-l);l=dot(c.rgb,vec3(.2126,.7152,.0722));c.rgb=mix(vec3(l),c.rgb,gC.x*.97);
vec2 q=v-.5;c.rgb*=1.-dot(q,q)*gC.z;c.rgb=pow(clamp(c.rgb,0.,1.),vec3(1./2.2));c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.22*gC.y);c.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c.rgb,1.);}`);
// last step: smooth the stair-steps on edges, then bring back crispness everywhere else
f.aa = P({ t: v(null), px: v(new V2()), sh: v(.3) }, `uniform sampler2D t;uniform vec2 px;uniform float sh;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=texture2D(t,v).rgb,a=texture2D(t,v+vec2(-1.,-1.)*px).rgb,b=texture2D(t,v+vec2(1.,-1.)*px).rgb,c=texture2D(t,v+vec2(-1.,1.)*px).rgb,d=texture2D(t,v+px).rgb;float A=L(a),B=L(b),C=L(c),D=L(d),M=L(m),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));
if(hi-lo<max(.03,hi*.09)){vec3 n=texture2D(t,v+vec2(0.,-1.)*px).rgb+texture2D(t,v+vec2(0.,1.)*px).rgb+texture2D(t,v+vec2(1.,0.)*px).rgb+texture2D(t,v+vec2(-1.,0.)*px).rgb;gl_FragColor=vec4(clamp(m+(m-n*.25)*sh*2.,m-.06,m+.06),1.);return;}
vec2 e=vec2(-((A+B)-(C+D)),(A+C)-(B+D));float r=1./(min(abs(e.x),abs(e.y))+max((A+B+C+D)*.03125,.0078));e=clamp(e*r,-8.,8.)*px;vec3 p=.5*(texture2D(t,v+e*(-1./6.)).rgb+texture2D(t,v+e/6.).rgb),q=p*.5+.25*(texture2D(t,v-e*.5).rgb+texture2D(t,v+e*.5).rgb);float Q=L(q);gl_FragColor=vec4(Q<lo||Q>hi?p:q,1.);}`);

// ---- GPU particles: the CPU writes a birth, the vertex shader does the rest
const PN = 2200, pg = new THREE.BufferGeometry(), pa = {}; for (const [n, s] of [['position', 3], ['vel', 4], ['life', 4], ['tint', 4]]) { pa[n] = new THREE.BufferAttribute(new Float32Array(PN * s), s).setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, pa[n]); } pa.life.array.fill(-99);
const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, k: { value: 1 } }, vertexShader: `attribute vec4 vel,life,tint;uniform float uTime,k;uniform vec3 uSunCol,uFill;varying vec4 c;varying float sd,ho;void main(){float a=uTime-life.x,u=a/max(.01,life.y);if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float dr=(1.-exp(-a*1.4))/1.4;vec3 p=position+vel.xyz*dr;p.y-=.5*vel.w*a*a;float s=max(.04,life.z+life.w*(1.-exp(-a*2.)));vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;vec4 q=e;q.z=min(-.5,q.z+s*.6);q=projectionMatrix*q;gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=min(420.,s*k/-e.z);ho=step(tint.a,-.001);c=vec4(ho>.5?tint.rgb*6.:tint.rgb*(uFill*1.1+uSunCol*.24),abs(tint.a)*(1.-u)*smoothstep(0.,.06,u)*smoothstep(.6,3.,-e.z));sd=fract(life.x*7.3+position.x);}`,
  fragmentShader: 'uniform sampler2D uNoise;varying vec4 c;varying float sd,ho;void main(){vec2 p0=gl_PointCoord-.5,p=mat2(cos(sd*6.3),-sin(sd*6.3),sin(sd*6.3),cos(sd*6.3))*p0;float d=length(p)*2.;if(d>1.)discard;float n=texture2D(uNoise,p*.33+sd).r*.7+texture2D(uNoise,p*.9-sd).a*.3;float a=ho>.5?smoothstep(1.,.2,d):smoothstep(1.,.15,d+(n-.5)*.9);gl_FragColor=vec4(c.rgb*(.6+.8*n)*(1.-p0.y*.7),c.a*a);}' });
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
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6500, 32, 24), skyMat()); dome.renderOrder = -2; dome.frustumCulled = false;
  const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat())); const pmrem = new THREE.PMREMGenerator(gl); let env = null;
  // the sky picture: two finished ones are blended while a third is drawn
  const vm = [24, 34, 48].map(n => P(volU, volFrag(n))), vt = []; let vs = 0, vi = 0, vo = [0, 1, 2], vlive = false, STR = 48;
  const strip = (t, a, b) => { quad.material = vm[Q.tier - 1]; t.scissorTest = true; t.scissor.set(0, Math.floor(vs * a), vs, Math.ceil(vs * (b - a)) + 1); t.viewport.set(0, 0, vs, vs); gl.setRenderTarget(t); const ac = gl.autoClear; gl.autoClear = false; gl.render(qs, qc); gl.autoClear = ac; };
  function vsize() { const n = [512, 768, 1024][Q.tier - 1]; if (n === vs) return; vs = n; vt.forEach(t => t.dispose()); for (let i = 0; i < 3; i++) vt[i] = new THREE.WebGLRenderTarget(n, n, sm); vlive = false; }
  function vfull() { vsize(); volU.cT.value = U.uTime.value; for (let k = 0; k < 8; k++) strip(vt[0], k / 8, (k + 1) / 8); vo = [0, 0, 1]; vi = 0; vlive = true; skyU.tA.value = skyU.tB.value = vt[0].texture; skyU.mixK.value = 0; }
  function vstep() { if (!vlive) return vfull(); if (!vi) volU.cT.value = U.uTime.value + 1.6; strip(vt[vo[2]], vi / STR, (vi + 1) / STR); vi++; skyU.mixK.value = vi / STR; if (vi === STR) { const [, b, c] = vo; vo = [b, c, [0, 1, 2].find(q => q !== b && q !== c)]; vi = 0; skyU.tA.value = vt[vo[0]].texture; skyU.tB.value = vt[vo[1]].texture; skyU.mixK.value = 0; } }
  const Q = { ratio: 1, tier: 3, blur: true }, rt = {}, prev = new M4(), vp = new M4(), rc = new THREE.PerspectiveCamera(), sv = new V3(); let W = 1, H = 1, first = true;
  function size(w, h) {
    W = Math.max(2, Math.round(w * Q.ratio)); H = Math.max(2, Math.round(h * Q.ratio)); gl.setPixelRatio(1); gl.setSize(W, H, false); for (const k in rt) { rt[k].depthTexture?.dispose(); rt[k].dispose(); }
    const T = (d, o) => new THREE.WebGLRenderTarget(Math.max(1, W / d | 0), Math.max(1, H / d | 0), o); rt.main = T(1, { ...sm, depthBuffer: true, samples: Q.tier === 3 ? 4 : Q.tier === 2 ? 2 : 0 }); rt.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    rt.refl = T(Q.tier === 3 ? 2 : 3, { ...sm, depthBuffer: true }); rt.ao = T(2, { minFilter: THREE.LinearFilter, depthBuffer: false }); rt.ray = T(4, sm); rt.ldr = T(1, { minFilter: THREE.LinearFilter, depthBuffer: false }); for (let i = 0; i < 4; i++) rt['b' + i] = T(4 << i, sm); first = true;
  }
  const pass = (m, t) => { quad.material = m; gl.setRenderTarget(t); const a = gl.autoClear; if (m === f.up) gl.autoClear = false; gl.render(qs, qc); gl.autoClear = a; };
  function sky(s) {
    for (const k of ['top', 'mid', 'low']) volU[k].value.set(s[k]).multiplyScalar(s.sky); for (const k of ['low', 'gnd']) skyU[k].value.set(s[k]).multiplyScalar(s.sky); volU.cloud.value = s.cloud; volU.thick.value = s.thick; volU.bank.value = s.bank || 0; volU.cirrus.value = s.cirrus || 0; volU.atm.value = s.atm; volU.lit.value.set(s.sun).multiplyScalar(s.cl); volU.amb.value.set(s.mid).lerp(new THREE.Color(s.top), .35).multiplyScalar(s.sky * s.ca); U.uHaze.value = s.haze; U.uShade.value = s.shade; skyU.stars.value = s.stars; skyU.sunS.value.set(s.glow, s.disc); U.uSunDir.value.set(...s.dir).normalize(); U.uSunCol.value.set(s.sun).multiplyScalar(s.si); U.uFill.value.set(s.mid).multiplyScalar(s.sky * .8); U.uWet.value = s.wet; U.uNight.value = s.night; f.film.uniforms.ex.value = s.ex; f.film.uniforms.bl.value = s.bloom; f.ray.uniforms.k.userK = s.rays; rain.visible = !!s.rain;
    farOff = true; vfull(); skyU.disc.value = .12; env?.dispose(); env = pmrem.fromScene(envS, .01, .1, 100); skyU.disc.value = 1; return env.texture;
  }
  // the scene mirrored about the road surface near the car
  function mirror(scene, cam, y, hide, o2) {
    U.uRefl.value = black; U.uReflOn.value = 0; if (Q.tier < 2 || !U.uWet.value) return; const cp = cam.position; if (cp.y - y < .3 || o2) return;
    rc.position.set(cp.x, 2 * y - cp.y, cp.z); const d = sv.set(0, 0, -1).applyQuaternion(cam.quaternion); const tx = cp.x + d.x, ty = 2 * y - (cp.y + d.y), tz = cp.z + d.z; rc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rc.up.y *= -1; rc.lookAt(tx, ty, tz); rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix); rc.far = cam.far;
    U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse); U.uPlane.value = y;
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, y + .04, 0)).applyMatrix4(rc.matrixWorldInverse), cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = rc.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(q)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1; e[14] = cl.w; rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    const was = hide.map(o => o.visible); hide.forEach(o => o.visible = false); gl.setRenderTarget(rt.refl); gl.render(scene, rc); hide.forEach((o, i) => o.visible = was[i]); U.uRefl.value = rt.refl.texture; U.uReflOn.value = 1; gl.shadowMap.autoUpdate = false;
  }
  // what the car's paint and glass mirror: a small picture of the surroundings in six directions, one direction a frame
  const cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), cubeCam = new THREE.CubeCamera(.5, 230, cubeRT); let face = -6, turn = 0;
  function cube(scene, o) {
    if (Q.tier < 2 || !o) { U.uCubeOn.value = 0; face = -6; return; } cubeCam.position.copy(o.at); cubeCam.updateMatrixWorld(); const was = o.hide.map(q => q.visible); o.hide.forEach(q => q.visible = false); dome.position.copy(o.at); dome.scale.setScalar(.04); dome.updateMatrixWorld(); const au = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; U.uCube.value = null; U.uCubeOn.value = 0;
    do { gl.setRenderTarget(cubeRT, (face + 6) % 6); gl.render(scene, cubeCam.children[(face + 6) % 6]); face++; } while (face < 0); face %= 6;
    gl.shadowMap.autoUpdate = au; dome.scale.setScalar(1); o.hide.forEach((q, i) => q.visible = was[i]); U.uCube.value = cubeRT.texture; U.uCubeOn.value = 1;
  }
  // sun shadows for everything further off: one wide picture from the sun, taken again only when the car has moved on
  let farRT = null, farOff = true; const farC = new THREE.OrthographicCamera(-290, 290, 290, -290, 10, 1500), farM = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), farAt = new V3(1e9, 0, 0);
  function far(scene, x, y, z, hide) {
    if (Q.tier < 2) { U.uFarOn.value = 0; farOff = true; return; } if (!farOff && Math.hypot(farAt.x - x, farAt.z - z) < 60) return; farAt.set(x, y, z); farOff = false; const n = Q.tier === 3 ? 2048 : 1536;
    if (!farRT || farRT.width !== n) { farRT?.depthTexture.dispose(); farRT?.dispose(); farRT = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); farRT.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); }
    farC.position.set(x, y, z).addScaledVector(U.uSunDir.value, 750); farC.lookAt(x, y, z); farC.updateMatrixWorld(); farC.updateProjectionMatrix(); const all = [dome, points, rain, ...hide], was = all.map(q => q.visible); all.forEach(q => q.visible = false); const au = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; U.uFar.value = black; scene.overrideMaterial = farM; gl.setRenderTarget(farRT); gl.render(scene, farC); scene.overrideMaterial = null; gl.shadowMap.autoUpdate = au; all.forEach((q, i) => q.visible = was[i]);
    U.uFar.value = farRT.depthTexture; U.uFarOn.value = 1; U.uFarM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(farC.projectionMatrix).multiply(farC.matrixWorldInverse);
  }
  function render(scene, cam, dt, o) {
    gl.info.reset(); U.uTime.value += dt; if (dirty) { for (const k in pa) pa[k].needsUpdate = true; dirty = false; }
    pm.uniforms.k.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); dome.position.copy(cam.position);
    vstep(); if (o.far) { U.uFarC.value.set(o.near.x, o.near.z); far(scene, o.far.x, o.far.y, o.far.z, o.noFar || []); } gl.shadowMap.autoUpdate = true; turn ^= 1; if (Q.tier !== 2 || turn) cube(scene, o.cube); dome.position.copy(cam.position); dome.updateMatrixWorld(); if (Q.tier !== 2 || !turn) mirror(scene, cam, o.plane, o.hide || []); gl.setRenderTarget(rt.main); gl.render(scene, cam); gl.shadowMap.autoUpdate = true;
    const D = rt.main.depthTexture, C = rt.main.texture, tn = Math.tan(cam.fov * Math.PI / 360), F = f.film.uniforms; for (const m of [f.ao, f.ray, f.film]) { m.uniforms.tD.value = D; m.uniforms.nf.value.set(cam.near, cam.far); m.uniforms.tn.value.set(tn * cam.aspect, tn); }
    F.aoOn.value = Q.tier > 1 ? 1 : 0; if (Q.tier > 1) pass(f.ao, rt.ao);
    const s = sv.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam), vis = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) * 1.4) : 0; f.ray.uniforms.k.value = vis * (f.ray.uniforms.k.userK || 0); f.ray.uniforms.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); f.ray.uniforms.tC.value = C; pass(f.ray, rt.ray);
    let src = C, w = W, h = H; for (let i = 0; i < 4; i++) { f.down.uniforms.t.value = src; f.down.uniforms.px.value.set(1 / w, 1 / h); f.down.uniforms.cut.value = i ? 0 : .95; const t = rt['b' + i]; pass(f.down, t); src = t.texture; w = t.width; h = t.height; }
    for (let i = 3; i > 0; i--) { const t = rt['b' + i]; f.up.uniforms.t.value = t.texture; f.up.uniforms.px.value.set(1 / t.width, 1 / t.height); pass(f.up, rt['b' + (i - 1)]); }
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.inv.value.copy(vp).invert(); F.prev.value.copy(first ? vp : prev); prev.copy(vp); first = false;
    F.tC.value = C; F.tA.value = rt.ao.texture; F.tB.value = rt.b0.texture; F.tR.value = rt.ray.texture; F.apx.value.set(1 / rt.ao.width, 1 / rt.ao.height); F.time.value = U.uTime.value; F.blur.value = Q.blur && !o.cut ? .62 * (1 - .85 * (o.sharp || 0)) * Math.min(1.5, (1 / 60) / Math.max(dt, .004)) : 0; pass(f.film, rt.ldr); f.aa.uniforms.t.value = rt.ldr.texture; f.aa.uniforms.px.value.set(1 / W, 1 / H); pass(f.aa, null);
  }
  const grade = g => { f.film.uniforms.gA.value.set(...g.gain); f.film.uniforms.gB.value.set(...g.lift); f.film.uniforms.gC.value.set(g.sat, g.con, g.vig); };
  return { gl, dome, Q, size, sky, render, grade };
}
return { create, std, patch, U, noise, emit, points, rain, beamMat };
})();
