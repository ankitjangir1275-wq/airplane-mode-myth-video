"""Defender photo reel: every cut happens through a headlight, wheel or screen. python3 reel.py out.mp4 ref.mp4 | test 0,10,.."""
import sys,subprocess,numpy as np,cv2
from multiprocessing import Pool
W,H=1080,1920; N=473; PAD=1500
def rr(q,r=.10,m=10):                                    # rounded corners
    q=np.float64(q); o=[]
    for i in range(4):
        p,a,b=q[i],q[i-1],q[(i+1)%4]; A=p+(a-p)*r; B=p+(b-p)*r*1.4
        for t in np.linspace(0,1,m): o.append((1-t)**2*A+2*t*(1-t)*p+t*t*B)
    return np.array(o)
def el(c,a,b,rot=0): t=np.linspace(0,2*np.pi,90,endpoint=False); r=np.radians(rot); x,y=a*np.cos(t),b*np.sin(t); return np.stack([c[0]+x*np.cos(r)-y*np.sin(r),c[1]+x*np.sin(r)+y*np.cos(r)],1)
# photo: point placed on screen, screen position, scale, feature outline, feature centre
P={37:((1830,1600),(560,930),.60,rr([(1391,1492),(2108,1405),(2045,1792),(1375,1862)]),(1735,1640)),
36:((2560,1640),(540,960),.56,el((2627,1683),118,118),(2627,1683)),
77:((2230,1420),(560,960),.60,rr([(1975,1240),(2512,1195),(2476,1492),(1968,1512)]),(2235,1360)),
70:((1922,1500),(540,960),.345,None,(1922,1500)),
373:((1794,1850),(540,1000),.45,el((1794,1850),632,632),(1794,1850)),
250:((2172,1440),(560,900),.62,el((2172,1440),500,545,-12),(2150,1430)),
5:((1970,930),(540,860),.62,rr([(1632,792),(2305,788),(2312,1068),(1632,1070)],.05),(1970,930)),
348:((2330,1500),(540,900),.60,None,(2330,1500)),43:((1920,2560),(540,960),.385,None,(1920,2560)),
54:((2080,1330),(540,960),.35,None,(1930,1330)),73:((1922,1500),(540,960),.352,None,(1922,1500))}
IM={}
def pic(k):
    if k not in IM:
        a=np.load(f'cache/{k}.npy',mmap_mode='r'); L=[a]
        for _ in range(3): L.append(cv2.pyrDown(np.asarray(L[-1])))
        IM[k]=L
    return IM[k]
def warp(k,M,s):
    j=int(np.clip(np.floor(np.log2(1/max(s,1e-3))+.25),0,3)); T=np.array([[2**j,0,0],[0,2**j,-PAD],[0,0,1.]]); return cv2.warpAffine(np.asarray(pic(k)[j]),(np.vstack([M,[0,0,1]])@T)[:2],(W,H),flags=cv2.INTER_CUBIC if s>1.2 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
def mat(p,q,s,r):                                        # photo point p goes to screen point q
    a=np.radians(r); R=s*np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); return np.hstack([R,(np.array(q,float)-R@np.array(p,float))[:,None]])
def poly(M,pts): 
    q=(M[:,:2]@pts.T).T+M[:,2]; m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(np.clip(q,-3e4,3e4)*16).astype(np.int32)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
def K(t,*kv):                                            # smooth keyframes (time,value)
    for (a,x),(b,y) in zip(kv,kv[1:]):
        if t<=a: return x
        if t<b: u=(t-a)/(b-a); u=u*u*u*(u*(6*u-15)+10); return x*(y/x)**u if x>0 and y>0 else x+(y-x)*u
    return kv[-1][1]
def home(k,z=1.,rot=0,dx=0,dy=0): p,q,s,_,_=P[k]; return mat(p,(q[0]+dx,q[1]+dy),s*z,rot)
def at(M,p): return M[:,:2]@np.array(p,float)+M[:,2]
C=(540,940)
def zoomed(k,u,z,rot):                                   # u 0: resting frame, 1: feature in the middle
    f=P[k][4]; h=at(home(k),f); return mat(f,(h[0]+(C[0]-h[0])*u,h[1]+(C[1]-h[1])*u),P[k][2]*z,rot)
def through(under,Mu,over,Mo,chip):                      # frame 'over' has its feature cut out; 'under' is seen inside; the cut-out piece floats as 'chip'
    b=warp(under,Mu,np.hypot(*Mu[:,0])); a=warp(over,Mo,np.hypot(*Mo[:,0])); m=poly(Mo,P[over][3])
    o=cv2.GaussianBlur(cv2.resize(1-m,(W//4,H//4),interpolation=3),(0,0),9); sh=cv2.resize(np.roll(o,(5,4),(0,1)),(W,H)); b=b*(1-.75*np.clip(sh*1.5,0,1))[...,None]       # the opening casts a shadow inside
    rim=np.clip(cv2.GaussianBlur(m,(0,0),3.5)*2,0,1)*(1-m)
    x=b*m[...,None]+(a+rim[...,None]*22)*(1-m[...,None])
    if chip is not None:
        c=warp(over,chip,np.hypot(*chip[:,0])); cm=poly(chip,P[over][3]); d=cv2.resize(cv2.GaussianBlur(cv2.resize(cm,(W//4,H//4),interpolation=3),(0,0),6),(W,H)); d=np.roll(d,(16,10),(0,1))*m; x=x*(1-.6*d*(1-cm))[...,None]; x=x*(1-cm[...,None])+c*cm[...,None]
    return x
def opening(a,b,t,t0,h0,h1,t1,zh,ch,rot,uz=1.22):          # a -> b through a's feature
    u=K(t,(t0,0),(h0,1)); z=K(t,(t0,1),(h0,zh),(h1,zh*1.06),(t1,zh*9)); r=K(t,(t0,0),(h0,rot),(h1,rot*1.1),(t1,rot*.2)); s=P[a][2]; w=K(t,(h1,0),(t1,1))
    Mb=mat(P[b][0],(P[b][1][0]+(C[0]-540)*(1-w),P[b][1][1]),P[b][2]*K(t,(h0,uz),(h1,uz*.96),(t1,1.)),K(t,(h0,-rot*1.6),(h1,-rot*1.4),(t1,0)))
    e=at(Mb,P[b][4]); f=at(zoomed(a,u,z,r),P[a][4]); c=f*(1-w)+e*w; cz=K(t,(t0,1),(h0,ch),(h1,ch*.98),(t1-3,.05)); chip=mat(P[a][4],c,s*cz,r+K(t,(t0,0),(t1,-rot))) if t<t1-3 else None
    return through(b,Mb,a,zoomed(a,u,z,r),chip)
def closing(a,b,t,t0,h0,h1,t1,zh,ch,rot,start=9):        # b closes around a, then its own feature drops in
    u=K(t,(h1,1),(t1,0)); z=K(t,(t0,zh*start),(h0,zh*1.05),(h1,zh),(t1,1)); r=K(t,(t0,rot*.3),(h0,rot),(h1,rot*1.05),(t1,0)); w=K(t,(t0,0),(h0,1))
    Ma=mat(P[a][0],P[a][1],P[a][2]*K(t,(t0,1.03),(h0,1.18),(h1,1.22),(t1,.8)),K(t,(t0,0),(h0,-rot*1.4),(t1,-rot*1.6))); Mo=zoomed(b,u,z,r)
    cz=K(t,(t0+4,.04),(h0,ch),(h1,ch*1.03),(t1,1.)); chip=mat(P[b][4],at(Mo,P[b][4]),P[b][2]*min(cz,z),r+K(t,(t0,-rot*3),(h0,0))) if t>t0+4 else None
    return through(a,Ma,b,Mo,chip)
def full(k,z=1.,rot=0,dx=0,dy=0): M=home(k,z,rot,dx,dy); return warp(k,M,np.hypot(*M[:,0]))
MK=None
def mini(x,k,M,al=1):                                    # small cut-out car
    global MK
    if MK is None: m=cv2.imread(f'cache/m{k}.png',0); MK=[m]; [MK.append(cv2.pyrDown(MK[-1])) for _ in range(3)]
    s=np.hypot(*M[:,0]); j=int(np.clip(np.floor(np.log2(1/s)+.25),0,3)); m=cv2.warpAffine(MK[j],(np.vstack([M,[0,0,1]])@np.diag([2**j,2**j,1.]))[:2],(W,H)).astype(np.float32)[...,None]/255*al; return x*(1-m)+np.clip(warp(k,M,s)*(1+.7*np.clip(1-s/.2,0,1)),0,255)*m
def comp(t):
    d=lambda t0,v=.0012:1+v*(t-t0)                       # slow push so nothing is ever frozen
    if t<9: return full(37,K(t,(0,1.035),(9,1)))
    if t<84: return opening(37,36,t,9,30,58,82,2.25,1.12,-9,.80)
    if t<115: return full(36,d(84))
    if t<190: return closing(36,77,t,115,131,154,184,2.9,1.9,10)
    if t<223:
        x=full(77,d(190))
        if t>=196:                                       # tiny car circles, then flies at the camera
            u=(t-196)/27; a=2*np.pi*(1.35*u)-np.pi*.65; g=K(t,(212,0),(223,1)); s=.062*K(t,(196,.55),(202,1)); q=np.array([540+430*np.cos(a),880+190*np.sin(a)]); q=q*(1-g)+np.array(P[70][1])*g; x=mini(x*(1-.25*g),70,mat(P[70][0],q,s*(P[70][2]/s)**g,0))
        return x
    if t<240: return full(70,K(t,(223,1.10),(230,1),(240,1.02)))
    if t<287: return closing(70,373,t,240,252,264,284,1.75,.78,8,6)
    if t<292: return full(373,1)
    if t<337: return opening(373,250,t,292,304,316,335,1.75,.80,-8)
    if t<343: return full(250,d(337))
    if t<376: return closing(250,5,t,343,354,365,375,2.05,.95,6,8)
    if t<386: return full(5,d(376,.002))
    if t<396:
        g=K(t,(386,0),(395.5,1)); x=full(5,1.02,0,W*.45*g)*(1-.45*g); y=full(348,1.04,0,-(1-g)*W*1.02); e=int(round(g*W*1.0)); X=np.arange(W)[None,:,None]; m=np.clip((g*W*1.02-X)/2+.5,0,1); sh=np.clip(1-(X-g*W)/90,0,1)*.6; return x*(1-sh)*(1-m)+y*m
    if t<410: return full(348,K(t,(396,1.04),(410,1.0)))
    if t<424: return full(43,K(t,(410,1.16),(417,1.02),(424,1.0)))
    if t<448: return full(54,K(t,(424,1.18),(431,1.02),(448,1.0)))
    return full(73,K(t,(448,1.18),(455,1.02),(473,1.0)))
CUT=[0,223,410,424,448,N]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx-540)/960; Y=(yy-960)/960; R2=X*X+Y*Y
def lens(t): return .16*max(K(t,(9,0),(28,1),(60,1),(80,0)),K(t,(115,0),(131,1),(154,1),(184,0)),K(t,(240,0),(252,1),(264,1),(284,0)),K(t,(292,0),(304,1),(316,1),(335,0)),K(t,(343,0),(354,1),(365,1),(375,0)))
VIG=(1-.38*np.clip(R2/1.32,0,1)**1.5)[...,None]
def frame(n):
    cv2.setNumThreads(1); a=max(c for c in CUT if c<=n); b=min(c for c in CUT if c>n)
    p,q=[cv2.resize(comp(float(np.clip(n+v,a,b-.01))),(135,240),interpolation=3) for v in(-.3,.3)]; f=cv2.calcOpticalFlowFarneback(cv2.cvtColor(p.clip(0,255).astype(np.uint8),6),cv2.cvtColor(q.clip(0,255).astype(np.uint8),6),None,.5,3,21,2,5,1.1,0); mv=np.percentile(np.hypot(f[...,0],f[...,1]),92)*8; k=1 if mv<2 else 5 if mv<14 else 9 if mv<40 else 13
    x=sum(comp(float(np.clip(n+.6*((j+.5)/k-.5),a,b-.01))) for j in range(k))/k
    l=lens(n)
    if l>.002: g=(1+l*R2)/(1+l*1.33); x=cv2.remap(x,540+(xx-540)*g,960+(yy-960)*g,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    hi=cv2.resize(cv2.GaussianBlur(cv2.resize(np.maximum(x-190,0),(270,480),interpolation=3),(0,0),8),(W,H)); x=(x+hi*.5)*VIG; rng=np.random.default_rng(n); x=x+cv2.resize(rng.normal(0,3.0,(H//2,W//2)).astype(np.float32),(W,H))[...,None]
    return np.clip(x,0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        v=sys.argv[2].split(',')
        with Pool(4) as p: g=p.map(frame,[int(a) for a in v],chunksize=4)
        w=int(sys.argv[3]) if len(sys.argv)>3 else 216; g=[cv2.putText(cv2.resize(f,(w,w*16//9),interpolation=3),a,(4,18),0,.55,(0,255,255),1) for f,a in zip(g,v)]; c=12 if w<220 else 6
        while len(g)%c: g.append(g[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(g[i:i+c]) for i in range(0,len(g),c)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',sys.argv[2],'-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-af',f'afade=t=out:st={N/30-.4:.2f}:d=0.4','-t',f'{N/30:.4f}','-c:v','libx264','-crf','17','-preset','fast','-maxrate','26M','-bufsize','52M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as o:
            for f in o.imap(frame,range(N),chunksize=6): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
