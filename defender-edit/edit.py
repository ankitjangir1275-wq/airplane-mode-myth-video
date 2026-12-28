"""Dark cinematic car edit. python3 edit.py out.mp4 | python3 edit.py test 10,40,... (frames)"""
import sys, subprocess, numpy as np, cv2
cv2.setNumThreads(1)
W,H,FPS,N=1080,1920,30,368
D=np.load('prep.npz'); F,T,HI=D['F'],D['T'],D['hi']; U=4; h,w=F.shape[1:3]
I3=lambda M:np.vstack([M,[0,0,1]])
# ---------- grade (measured against the reference: ~45% of the picture near black, low saturation, red lamps kept)
def lut(p): x,y=zip(*p); return np.interp(np.arange(256),x,y).astype(np.float32)
OUT=lut([(0,0),(50,4),(100,17),(140,38),(165,66),(185,112),(203,172),(230,212),(255,240)])
CAR=lut([(0,0),(18,0),(45,7),(80,32),(120,74),(170,116),(210,150),(255,215)])
def grade(im,M,sc=1):
    """M: car (frame-0) coords -> this image; a soft window keeps the car lighter than the road"""
    hh,ww=im.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww].astype(np.float32)/sc
    if M is None: win=np.zeros((hh,ww),np.float32)
    else:
        A=np.linalg.inv(I3(M)).astype(np.float32); X=A[0,0]*xx+A[0,1]*yy+A[0,2]; Y=A[1,0]*xx+A[1,1]*yy+A[1,2]
        win=np.clip(1.45-np.hypot((X-150)/165,(Y-335)/160),0,1); win=win*win*(3-2*win)
    f=im.astype(np.float32); l=f@np.array([.09,.61,.3],np.float32); q=np.clip(l,0,255).astype(np.uint8)
    n=cv2.LUT(q,OUT)*(1-win)+cv2.LUT(q,CAR)*win
    n*=1-.3*np.clip(1-yy/(260 if M is None else 300),0,1)*(1-win)              # sky falls off towards the top
    red=np.clip((f[...,2]-np.maximum(f[...,0],f[...,1])-22)/45,0,1)*win
    c=(f-l[...,None])*(n/(l+12))[...,None]
    o=n[...,None]*(1+.12*red[...,None])+c*(.6+1.9*red[...,None])
    o*=np.array([.985,1,1.012],np.float32); return np.clip(o,0,255).astype(np.uint8)
GF=[grade(F[i],T[i]) if i<len(T) else grade(F[i],None) for i in range(len(F))]
GH=grade(HI,np.eye(3)[:2],U)
P=np.arange(256,dtype=np.float32)**2/255                                        # blur in light, not in gamma
# ---------- shots: start frame, source, frames (a,b), centre, view width, angle (a,b), move in, move out, focus
# moves are (zoom, degrees, dx, dy, twirl) in units of the view
S=[(0,'open',(13,42),(150,338),385,(0,0),(1,0,0,0,0),(1.25,-9,0,0,0),0),
 (46,'hi',None,(240,328),112,(-20,-13),(1,0,0,0,0),(1.5,16,0,0,0),.6),
 (71,'hi',None,(238,447),128,(5,9),(.62,-30,0,0,0),(1.7,8,0,0,.2),.6),
 (87,'car',(24,37),(152,335),372,(7,10),(.62,0,0,.04,-.35),(1.05,-14,0,0,0),0),
 (102,'car',(38,52),(152,335),356,(-8,-12),(1.15,16,0,0,0),(1.2,8,-.35,.1,0),0),
 (118,'hi',None,(212,362),84,(16,12),(1.1,8,.55,-.2,0),(1.2,18,0,.1,0),.7),
 (133,'raw',(231,241),(205,628),262,(-3,2),(1.35,-16,0,-.1,.25),(1.1,-12,0,.25,0),0),
 (149,'car',(9,19),(205,338),252,(-13,-8),(1.2,14,0,-.4,0),(1.05,8,.12,0,0),0),
 (167,'hi',None,(107,322),205,(-3,-9),(1,0,0,0,0),(.8,-22,0,0,-.45),0),
 (180,'hi',None,(238,268),158,(9,5),(1.35,22,0,0,.4),(1.35,-14,0,0,0),0),
 (195,'hi',None,(103,322),128,(8,-12),(.62,25,0,0,0),(.62,-26,0,0,0),.5),
 (211,'car',(46,60),(155,335),392,(2,-11),(1.4,18,0,.05,0),(1.25,-22,.1,0,0),0),
 (226,'hi',None,(232,326),70,(-2,-5),(1.25,26,-.1,.1,0),(1.1,-10,.3,0,0),.6),
 (242,'hi',None,(66,446),132,(4,8),(1.1,12,-.5,0,0),(1.2,-20,0,0,0),.4),
 (257,'car',(28,41),(185,338),285,(13,9),(1.3,24,0,0,0),(1.05,4,-.5,0,0),0),
 (273,'hi',None,(222,446),92,(-7,-4),(1.1,0,.6,0,0),(1.5,14,0,0,0),.6),
 (288,'hi',None,(107,322),176,(-14,0),(.55,-24,0,0,0),(2.6,55,0,0,.45),.2),
 (304,'car',(20,32),(225,345),262,(-8,-5),(2.0,-34,0,0,-.4),(1.05,3,.4,-.1,0),0),
 (319,'end',(50,99),(0,0),372,(-15,-8.5),(1.15,8,-.55,.1,0),(1,0,0,0,0),0),
 (N,)]
rng=np.random.default_rng(11)
nz=[np.interp(np.arange(0,N+2,.01),np.arange(0,N+12,9),rng.normal(size=len(np.arange(0,N+12,9)))) for _ in range(3)]
SM=lambda x:x*x*(3-2*x)
gy,gx=np.mgrid[0:H//8+1,0:W//8+1].astype(np.float32)*8; gx=(gx-W/2)/W; gy=(gy-H/2)/W; gr=np.hypot(gx,gy)

def cam(k,t):
    """camera of shot k at (fractional) frame t: centre, view width, angle, twirl, live frame"""
    s0,src,fr,c,vw,(a0,a1),mi,mo,_=S[k]; L=S[k+1][0]-s0; j=t-s0; u=np.clip(j/L,0,1)
    e=np.exp(-max(j,0)/2.6); o=np.exp(-max(L-j,0)/2.1) if k<len(S)-2 else 0     # fast in, float, fast out
    z=mi[0]**e*mo[0]**o*(1+.045*u); ang=a0+(a1-a0)*u-mi[1]*e+mo[1]*o; dx=mi[2]*e-mo[2]*o; dy=mi[3]*e-mo[3]*o; tw=mi[4]*e+mo[4]*o
    q=int(t*100)%len(nz[0]); ang+=.35*nz[0][q]; dx+=.004*nz[1][q]; dy+=.005*nz[2][q]          # hand-held float
    li=fr[0]+(fr[1]-fr[0])*(u if src!='open' else u**.9) if fr else 0
    cx,cy=c
    if src=='open':
        g=SM(np.clip((j-3)/30,0,1)); vw=66*(vw/66)**g; ang+=-34*(1-g)**1.3-2; cx=104+(cx-104)*g; cy=322+(cy-322)*g
    if src=='end':
        p=T[min(int(li),len(T)-2)]*(1-li%1)+T[min(int(li)+1,len(T)-1)]*(li%1); q=p@[150,335,1]; cx,cy=q[0]*.75+239*.25,q[1]+75; vw*=1-.06*u
    return cx,cy,vw/z,ang,dx,dy,tw,li,src

def grid(k,t):
    cx,cy,v,ang,dx,dy,tw,li,src=cam(k,t); a=np.deg2rad(ang)+tw*np.exp(-(gr/.42)**2)*1.6
    X=gx-dx; Y=gy-dy; ca,sa=np.cos(a),np.sin(a); b=1+.10*abs(tw)*gr*gr
    return cx+v*b*(X*ca+Y*sa),cy+v*b*(-X*sa+Y*ca),li,src,v
def pull(img,X,Y): return cv2.remap(img,cv2.resize(X.astype(np.float32),(W+8,H+8),interpolation=cv2.INTER_LINEAR)[4:H+4,4:W+4],cv2.resize(Y.astype(np.float32),(W+8,H+8),interpolation=cv2.INTER_LINEAR)[4:H+4,4:W+4],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def fit(X,Y):   # slide the view back inside the frame instead of showing its edge
    m=[X[0,0],X[0,-1],X[-1,0],X[-1,-1]]; n=[Y[0,0],Y[0,-1],Y[-1,0],Y[-1,-1]]
    for q,lim,A in((m,w-2,X),(n,h-2,Y)):
        lo,hi=min(q),max(q)
        A+= (lim-hi-lo)/2 if hi-lo>lim else max(0,1-lo)-max(0,hi-lim)
    return X,Y
def one(k,t,rim=False):
    X,Y,li,src,v=grid(k,t); RX,RY=X,Y
    def live(X,Y):
        i=int(li); f=li-i
        if src in('raw','end'): A,B=fit(X.copy(),Y.copy()); M=None
        else: M=T[i]*(1-f)+T[i+1]*f; A,B=fit(M[0,0]*X+M[0,1]*Y+M[0,2],M[1,0]*X+M[1,1]*Y+M[1,2])
        return pull(GF[int(round(li))],A,B)
    if src=='hi': im=pull(GH,X*U,Y*U)
    elif src=='open':
        m=SM(np.clip((v-135)/110,0,1)); im=pull(GH,X*U,Y*U) if m<1 else None
        if m>0: q=live(X,Y); im=q if im is None else cv2.addWeighted(im,1-m,q,m,0)
    else: im=live(X,Y)
    return (P[im],cv2.resize(np.hypot(RX-107,RY-322),(W,H))) if rim else P[im]
def shot(k,t,rim=False):
    """average of sub-frames over a 200 degree shutter"""
    a,b=[grid(k,t+q) for q in(0,.56)]; sc=W/a[4]
    d=max(np.abs(a[0]-b[0]).max(),np.abs(a[1]-b[1]).max())*sc; n=int(np.clip(d/7,1,26))
    if rim: return one(k,t,True)
    acc=0
    for q in range(n): acc=acc+one(k,t+.56*q/n)
    return acc/n
YY,XX=np.mgrid[0:H,0:W].astype(np.float32); RR=np.hypot((XX-W/2)/W,(YY-H/2)/H*1.05)
VIG=(1-.45*np.clip((RR-.28)/.5,0,1)**1.7)[...,None]
GR=[(cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.9)*1.9+cv2.resize(rng.normal(0,1,(H//3,W//3)).astype(np.float32),(W,H))*.35)[...,None] for _ in range(9)]
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n); j=n-S[k][0]; x=shot(k,n)
    if k==1 and j<8:       # the lamp cluster slides across like something passing the lens
        d=(XX-W/2)*np.sin(.62)+(YY-H/2)*np.cos(.62); e=SM((j+.5)/8); pos=1250-2500*e
        m=np.clip((d-pos)/150+.5,0,1)[...,None]; x=shot(0,n)*(1-m)+x*m*np.clip((d-pos)/500+.35,.25,1)[...,None]
    if k==8 and j<8:       # spare-wheel cover rolls in over the previous shot
        e=(1-(j+.5)/8)**1.6; im,r=one(8,n,True); sh=int(1150*e); q=np.float32([[1,0,sh],[0,1,0]])
        im=cv2.warpAffine(im,q,(W,H)); r=cv2.warpAffine(r,q,(W,H),borderValue=999); m=np.clip((78-r)/5+.5,0,1)
        b=int(230*e)|1; im=cv2.blur(im*m[...,None],(b,3)); m=cv2.blur(m,(b,3)); g=SM(np.clip((j-4)/4,0,1))
        x=(shot(7,n)*(1-m[...,None])+im)*(1-g)+x*g
    fo=S[k][8]
    if fo:                 # shallow depth of field on the close-ups
        s=cv2.resize(cv2.GaussianBlur(cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),4.5),(W,H)); m=(np.clip((RR-.2)/.32,0,1)*fo*1.4).clip(0,1)[...,None]; x=x*(1-m)+s*m
    hal=cv2.resize(cv2.GaussianBlur(np.clip(cv2.resize(x,(W//8,H//8),interpolation=cv2.INTER_AREA)-95,0,255),(0,0),5),(W,H))
    x=x+hal*np.array([.10,.13,.26],np.float32)                                   # faint warm glow round highlights
    x=np.sqrt(np.clip(x*VIG*VIG,0,255)*255)
    if not fo: x+=.55*(x-cv2.GaussianBlur(x,(0,0),2.4))
    x=np.interp(x,[0,10,24,48,80,120,170,215,255],[0,3,14,42,88,142,200,236,252]).astype(np.float32)
    L=x.mean(2,keepdims=True); g=GR[(n*5)%9][:, ::-1 if n%2 else 1]
    x+=g*(1.6+3.4*np.exp(-((L-85)/75)**2)); x+=1.5
    if n<5: x*=(n+1)/6
    return np.clip(x,0,255).astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import Pool
    if sys.argv[1]=='test':
        with Pool(4) as p: fs=p.map(frame,[int(v) for v in sys.argv[2].split(',')],chunksize=1)
        L=[x[...,1].ravel()[::50] for x in fs]; print('luma pct 10/25/50/75/90',np.percentile(np.concatenate(L),[10,25,50,75,90]))
        fs=[cv2.resize(f,(216,384),interpolation=cv2.INTER_AREA) for f in fs]
        while len(fs)%9: fs.append(fs[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+9]) for i in range(0,len(fs),9)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(N),chunksize=3): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
