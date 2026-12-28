"""Defender edit, 120 BPM. python3 edit.py grade | python3 edit.py out.mp4 | python3 edit.py test 10,40,... (frames)"""
import sys, subprocess, os, numpy as np, cv2
from multiprocessing import Pool
cv2.setNumThreads(1)
W,H,FPS,B,N=1080,1920,60,30,732
D=np.load('prep.npz'); F,T,HI=D['F'],D['T'],D['hi']; UH,UL=4,2.5; h,w=F.shape[1:3]
I3=lambda M:np.vstack([M,[0,0,1]]); SM=lambda x:x*x*(3-2*x)
# ---------- grade: matte black car, deep shadows, bright grey sky, only the red kept strong
def lut(p): x,y=zip(*p); return np.interp(np.arange(256),x,y).astype(np.float32)
OUT=lut([(0,0),(40,2),(80,12),(120,34),(150,62),(170,88),(190,128),(205,168),(225,186),(255,205)])
CAR=lut([(0,0),(14,0),(35,7),(60,27),(90,62),(130,112),(170,150),(210,178),(255,232)])
def grade(im,M,sc):
    hh,ww=im.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww].astype(np.float32)/sc; f=im.astype(np.float32)
    if M is None: win=np.zeros((hh,ww),np.float32)
    else:
        A=np.linalg.inv(I3(M)).astype(np.float32); X=A[0,0]*xx+A[0,1]*yy+A[0,2]; Y=A[1,0]*xx+A[1,1]*yy+A[1,2]
        win=SM(np.clip((1.32-np.hypot((X-150)/172,(Y-335)/158))/.45,0,1))
    l=f@np.array([.09,.61,.3],np.float32); s=cv2.resize(l,(ww//4,hh//4),interpolation=cv2.INTER_AREA)
    l2=np.clip(l+.45*(l-cv2.resize(cv2.GaussianBlur(s,(0,0),2.2*sc),(ww,hh)))*(.35+.65*win),0,255)          # clarity
    i=l2.astype(np.int32); n=OUT[i]*(1-win)+CAR[i]*win; n*=1-.28*np.clip(1-yy/300,0,1)*(1-win)
    red=np.clip((f[...,2]-np.maximum(f[...,0],f[...,1])-20)/40,0,1)*win
    c=(f-l[...,None])*(n/(l+10))[...,None]; t=(n/255)[...,None]
    o=n[...,None]+c*(.32+.38*win[...,None]+2.1*red[...,None])+np.array([5,1,-4],np.float32)*(1-t)*t*4*.8+np.array([-6,0,5],np.float32)*t*t
    return np.clip(o,0,255).astype(np.uint8)
def _g(i): return grade(np.load('live.npy',mmap_mode='r')[i],T[i],UL)
if sys.argv[1]=='grade':
    L=np.load('live.npy',mmap_mode='r'); o=np.lib.format.open_memmap('graded.npy','w+',np.uint8,L.shape)
    with Pool(4) as p:
        for i,f in enumerate(p.imap(_g,range(len(T)))): o[i]=f
    sys.exit()
GL=np.load('graded.npy',mmap_mode='r'); GH=grade(HI,np.eye(3)[:2],UH)
# motion between neighbouring frames (after car tracking), so slow motion moves the road and trees instead of cross-fading them
def _f(i):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); m=(I3(T[i+1])@np.linalg.inv(I3(T[i])))[:2]
    q=cv2.warpAffine(F[i+1],m,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE); g=lambda x:cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)
    return cv2.GaussianBlur(d.calc(g(F[i]),g(q),None),(0,0),1.5)
with Pool(4) as _p: FL=np.array(_p.map(_f,range(106)),np.float16)
# lamps, in car coordinates, so they can light up on the beat
LM=np.zeros(HI.shape[:2],np.float32); yy,xx=np.mgrid[0:HI.shape[0],0:HI.shape[1]].astype(np.float32)/UH
hf=HI.astype(np.float32); red=np.clip((hf[...,2]-np.maximum(hf[...,0],hf[...,1])-18)/40,0,1)
for x0,y0,x1,y1 in((212,290,248,358),(0,322,18,390)): LM[y0*UH:y1*UH,x0*UH:x1*UH]=red[y0*UH:y1*UH,x0*UH:x1*UH]
LM=cv2.GaussianBlur(LM,(0,0),2); P=np.arange(256,dtype=np.float32)**2/255; del hf,red,yy,xx
# ---------- shots: start, source, live frames as (u,f) keys, centre, width, angle a>b, move in, move out, focus, lamps
# move = (zoom, degrees, dx, dy)
S=[
 (0,  'hi', None,(104,322),(92,84),(-9,-5),(1,0,0,0),(1.5,4,0,0),.6,0),
 (60, 'hi', None,(226,326),(150,138),(-10,-7),(1.6,6,0,0),(1,0,0,0),.5,1.0),
 (90, 'raw',[(0,104),(.45,66),(.8,26),(1,9)],(0,0),(300,330),(-5,2),(1,0,0,0),(1.25,3,0,0),0,.5),
 (120,'car',[(0,8),(.25,12),(1,19)],(152,335),(350,372),(-7,-3),(1.7,-7,0,0),(1.1,10,0,0),0,1.0),
 (180,'hi', None,(236,336),(128,118),(9,5),(1.5,-16,0,0),(1.05,0,.7,0),.55,1.0),
 (210,'car',[(0,13),(1,19)],(262,395),(205,190),(7,4),(1.05,0,-.7,0),(1.4,-14,0,0),0,0),
 (240,'car',[(0,18),(.3,38),(1,48)],(155,335),(392,362),(10,5),(1.5,15,0,0),(1.2,-8,0,0),0,.8),
 (300,'hi', None,(107,322),(238,214),(-10,-2),(1.45,14,0,0),(1,0,0,0),0,0),
 (330,'raw',[(0,52),(.3,60),(1,100)],(0,40),(372,325),(-7,-2),(1,0,0,0),(1.5,8,0,0),0,0),
 (420,'hi', None,(226,440),(150,138),(-8,-4),(1.5,-12,0,0),(1.05,0,-.7,0),.5,0),
 (450,'car',[(0,20),(1,27)],(238,300),(232,214),(9,5),(1.05,0,.7,0),(1.3,12,0,0),0,0),
 (480,'raw',[(0,100),(.32,58),(.55,24),(1,11)],(0,0),(310,345),(8,-3),(1.3,-10,0,0),(1.15,-14,0,0),0,1.0),
 (540,'car',[(0,30),(1,40)],(170,338),(330,306),(-12,-8),(1.4,16,0,0),(1.3,-12,0,0),0,1.0),
 (570,'hi', None,(107,322),(196,180),(12,2),(1.4,20,0,0),(1.9,-38,0,0),.3,0),
 (600,'raw',[(0,14),(.12,22),(1,44)],(26,34),(438,405),(-8,-3.5),(1.8,12,0,0),(1,0,0,0),0,1.0),
 (N,)]
rng=np.random.default_rng(11); _k=np.arange(0,N+40,20)
nz=[np.interp(np.arange(0,N+4,.02),_k,rng.normal(size=len(_k))) for _ in range(3)]
gy,gx=np.mgrid[0:H//8+1,0:W//8+1].astype(np.float32)*8; gx=(gx-W/2)/W; gy=(gy-H/2)/W
def keys(ks,u):
    x=[a for a,_ in ks]; y=[b for _,b in ks]; return float(np.interp(u,x,y))
def grid(k,t):
    s0,src,fr,c,(v0,v1),(a0,a1),mi,mo,_,_=S[k]; L=S[k+1][0]-s0; j=t-s0; u=float(np.clip(j/L,0,1))
    e=np.exp(-max(j,0)/4.6); o=np.exp(-max(L-j,0)/3.6) if k<len(S)-2 else 0
    z=mi[0]**e*mo[0]**o; a=a0+(a1-a0)*u-mi[1]*e+mo[1]*o; dx=mi[2]*e-mo[2]*o; dy=mi[3]*e-mo[3]*o
    if t>=120 and s0!=600: z*=1+.03*np.exp(-(t%B)/5)                               # small push on every beat
    q=int(t*50)%len(nz[0]); a+=.22*nz[0][q]; dx+=.003*nz[1][q]; dy+=.004*nz[2][q]
    if s0 in(120,600) and j<34: g=np.exp(-j/9); a+=1.3*g*np.sin(j*1.1); dy+=.014*g*np.sin(j*1.6); dx+=.010*g*np.cos(j*1.35)
    li=keys(fr,u) if fr else 0; v=(v0+(v1-v0)*u)/z; cx,cy=c
    if src=='raw':
        i=int(min(li,len(T)-2)); M=T[i]*(1-li+i)+T[i+1]*(li-i); p=M@[150,335,1]; cx+=p[0]; cy+=p[1]
        r=np.sqrt(abs(np.linalg.det(M[:,:2])))
        if s0 in(90,480): v=max(v*r**.55,v*.55)
    a=np.deg2rad(a); X,Y=gx-dx,gy-dy; return cx+v*(X*np.cos(a)+Y*np.sin(a)),cy+v*(-X*np.sin(a)+Y*np.cos(a)),li,v
def up(A): return cv2.resize(A.astype(np.float32),(W+8,H+8))[4:H+4,4:W+4]
def fit(X,Y):
    r=[]
    for A,lim in((X,w-2),(Y,h-2)):
        q=(A[0,0],A[0,-1],A[-1,0],A[-1,-1]); lo,hi=min(q),max(q); r.append(A+((lim-hi-lo)/2 if hi-lo>lim else max(0,1-lo)-max(0,hi-lim)))
    return r
def get(img,X,Y,s): return P[cv2.remap(img,up(X*s+(s-1)/2),up(Y*s+(s-1)/2),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)]
def one(k,t,lamps=False):
    src=S[k][1]; X,Y,li,v=grid(k,t)
    if src=='hi': return cv2.remap(LM,up(X*UH),up(Y*UH),cv2.INTER_LINEAR) if lamps else get(GH,X,Y,UH)
    i=int(min(li,len(T)-2)); f=li-i; M=T[i]*(1-f)+T[i+1]*f
    if src=='raw': X,Y=fit(X,Y); A=np.linalg.inv(I3(M)); X,Y=A[0,0]*X+A[0,1]*Y+A[0,2],A[1,0]*X+A[1,1]*Y+A[1,2]     # to car space
    else: a,b=fit(M[0,0]*X+M[0,1]*Y+M[0,2],M[1,0]*X+M[1,1]*Y+M[1,2]); A=np.linalg.inv(I3(M)); X,Y=A[0,0]*a+A[0,1]*b+A[0,2],A[1,0]*a+A[1,1]*b+A[1,2]
    if lamps: return cv2.remap(LM,up(X*UH),up(Y*UH),cv2.INTER_LINEAR)
    m=T[i]; px,py=(m[0,0]*X+m[0,1]*Y+m[0,2]).astype(np.float32),(m[1,0]*X+m[1,1]*Y+m[1,2]).astype(np.float32)
    if f<.04: return get(GL[i],px,py,UL)
    fl=cv2.remap(FL[i].astype(np.float32),px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); a=get(GL[i],px-f*fl[...,0],py-f*fl[...,1],UL)
    m=I3(T[i+1])@np.linalg.inv(I3(T[i])); qx,qy=px+(1-f)*fl[...,0],py+(1-f)*fl[...,1]
    b=get(GL[i+1],m[0,0]*qx+m[0,1]*qy+m[0,2],m[1,0]*qx+m[1,1]*qy+m[1,2],UL)
    d=cv2.GaussianBlur(np.abs(np.sqrt(cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA))-np.sqrt(cv2.resize(b,(W//4,H//4),interpolation=cv2.INTER_AREA))).max(2),(0,0),2)
    c=cv2.resize(np.clip((d-.8)/1.5,0,1),(W,H)); wt=(f*(1-c)+float(f>.5)*c)[...,None]       # where they still disagree, use one real frame
    return a*(1-wt)+b*wt
def shot(k,t):
    a,b=grid(k,t),grid(k,t+.6); sc=W/a[3]; d=max(np.abs(a[0]-b[0]).max(),np.abs(a[1]-b[1]).max())*sc+abs(a[2]-b[2])*55; n=int(np.clip(d/8,1,18)); x=0
    for q in range(n): x=x+one(k,t+.6*q/n)
    x=x/n; g=S[k][9]
    if g:                                                                          # lamps flare on the beat and fall back
        s0=S[k][0]; p=t%(2*B) if s0 not in(60,90) else t-s0; amp=g*(.18+.95*np.exp(-p/13)) if s0!=60 else g*SM(np.clip((t-66)/10,0,1))
        m=one(k,t,True); s=cv2.resize(m,(W//12,H//12),interpolation=cv2.INTER_AREA); bl=cv2.resize(cv2.GaussianBlur(s,(0,0),3)*.8+cv2.GaussianBlur(s,(0,0),10)*1.1,(W,H))
        x=x+(m[...,None]*np.array([4,10,120],np.float32)+bl[...,None]*np.array([3,6,95],np.float32))*amp
    return x
YY,XX=np.mgrid[0:H,0:W].astype(np.float32); RR=np.hypot((XX-W/2)/W,(YY-H/2)/H*1.05); VIG=(1-.34*np.clip((RR-.3)/.5,0,1)**1.7)[...,None]
GRN=[cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.85)[...,None]*1.9 for _ in range(9)]
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n); s0=S[k][0]; j=n-s0; x=shot(k,n)
    if s0==0:              # a light travels along the lettering
        c=-.75*W+2.5*W*SM(np.clip(n/58,0,1)); x=x*(.10+1.5*np.exp(-(((XX+.35*(YY-H/2))-c)/330)**2))[...,None]
    if s0==60: x=x*(.55-.25*np.clip(j/30,0,1))
    if s0==90: x=x*(.35+.65*(j/30))
    if s0==300 and j>=10:  # the next shot opens up from inside the spare-wheel cover
        X,Y,_,v=grid(k,n); r=up(np.hypot(X-107,Y-322)); q=(j-9)/21; R=v*1.25*q**2.6+2; m=np.clip((R-r)/(v*.012+1.5*q)+.5,0,1)[...,None]
        x=x*(1-m)*(1-.5*np.exp(-np.clip(r-R,0,None)/14))[...,None]+shot(k+1,330)*m
    fo=S[k][8]
    if fo:
        s=cv2.resize(cv2.GaussianBlur(cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),4),(W,H)); m=(np.clip((RR-.24)/.32,0,1)*fo*1.4).clip(0,1)[...,None]; x=x*(1-m)+s*m
    hal=cv2.resize(cv2.GaussianBlur(np.clip(cv2.resize(x,(W//8,H//8),interpolation=cv2.INTER_AREA)-110,0,255),(0,0),6),(W,H)); x=x+hal*np.array([.12,.14,.22],np.float32)
    x=np.sqrt(np.clip(x*VIG*VIG,0,255)*255); x+=.45*(x-cv2.GaussianBlur(x,(0,0),2.0))
    x=np.interp(x,[0,12,30,68,100,141,200,255],[0,3,17,54,96,154,222,252]).astype(np.float32)
    if s0 in(120,600): x*=1+.35*np.exp(-j/4)
    l=x.mean(2,keepdims=True); x+=GRN[(n//2*5)%9][:, ::-1 if n%4>1 else 1]*(.7+1.2*np.exp(-((l-85)/75)**2))
    if n<10: x*=n/10
    if n>N-26: x*=SM((N-1-n)/25)
    return np.clip(x,0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(v) for v in sys.argv[2].split(',')],chunksize=1)
    print('luma pct 10/25/50/75/90',np.percentile(np.concatenate([x[...,1].ravel()[::50] for x in fs]),[10,25,50,75,90]))
    fs=[cv2.resize(f,(216,384),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%9: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+9]) for i in range(0,len(fs),9)]))
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','fast','-maxrate','30M','-bufsize','60M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
