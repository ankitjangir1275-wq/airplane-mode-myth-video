"""Porsche edit on the reference's cuts. python3 edit.py out.mp4 | python3 edit.py test 10,40,..."""
import sys, subprocess, numpy as np, cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,N=1080,1920,792; sw,sh=720,1280
G=np.load('src.npy',mmap_mode='r'); Z=np.load('mask.npz'); CAR=Z['car']; LOGO=Z['logo'].astype(np.float32); LA=LOGO[...,3:]/255; LP=np.dstack([LOGO[...,:3]*LA,LA*255]); T=np.load('logo_track.npy')
SM=lambda x:x*x*(3-2*x)
# start frame, source frame, centre, view width a>b, in/out = (zoom, dx, dy, degrees, bulge)
O=(1,0,0,0,0)
S=[(0,0,(362,790),(560,520),(1.25,.25,0,6,.25),O),(13,214,(345,690),(455,440),O,O),(31,345,(362,735),(560,545),O,O),(50,30,(362,800),(445,440),O,O),
(68,148,(370,820),(640,610),(1,0,0,0,.05),(1.12,-.45,0,0,.25)),(86,50,(390,760),(600,585),(1.15,0,-.1,0,.2),O),(92,350,(362,735),(560,600),(1.35,0,0,0,.25),(.85,0,.1,0,.2)),
(102,2,(362,738),(600,790),(1.9,0,0,0,.3),O),(148,),
(362,148,(370,820),(600,560),(1.05,0,0,0,.2),(1.2,-.5,0,0,.35)),(379,83,(375,815),(620,585),(.85,.55,0,0,.35),(1.12,-.3,0,0,.2)),(398,52,(400,790),(640,690),(1.4,0,.12,0,.3),(1.35,0,.1,0,.3)),
(417,348,(362,740),(500,480),(.8,0,-.15,0,.35),(.8,0,-.15,0,.35)),(435,60,(500,740),(430,455),(1.35,-.3,.1,0,.35),(1.35,-.25,.1,0,.35)),(454,352,(470,770),(330,300),(.7,.35,0,0,.35),(.75,0,-.25,0,.35)),
(472,248,(360,640),(700,665),(.95,-.2,.25,0,.4),(1.2,0,.2,0,.3)),(490,182,(400,850),(560,530),(1.3,.35,-.1,0,.35),(1,-.5,0,0,.3)),
(508,216,(345,690),(620,560),(1,.4,0,0,.4),O),(527,150,(366,800),(470,460),O,O),(544,352,(362,735),(560,545),O,O),(563,22,(362,800),(445,440),O,O),
(582,20,(372,790),(620,560),(1,-.1,0,0,.1),(1.05,.3,0,0,.2)),(602,58,(390,770),(690,660),(1.7,0,0,0,.35),(1.75,0,0,0,.35)),(620,280,(400,780),(560,520),(.6,0,-.2,0,.35),(.6,0,-.2,0,.35)),
(638,116,(330,610),(600,570),(1.1,.4,0,0,.35),(1.15,-.35,.1,0,.35)),(656,160,(370,790),(690,650),(1.1,.25,.15,0,.3),(1.1,-.2,0,0,.2)),(674,314,(380,690),(620,590),(1.3,-.3,.1,0,.35),(1.15,.2,0,0,.3)),
(692,95,(420,810),(400,380),(1.1,.5,0,0,.35),(1.15,-.4,0,0,.3)),(713,345,(362,700),(820,780),(1.2,0,0,0,.2),(1.1,0,0,0,.15)),(729,66,(410,770),(560,540),(1.15,.1,.1,14,.3),(1.2,-.4,.15,0,.3)),
(748,356,(362,745),(470,450),(1.1,-.3,.1,16,.35),(1.1,.1,.1,14,.35)),(766,2,(362,735),(765,790),(1.12,0,0,0,.1),O),(N,)]
A1=([0,6,10,14,17,24,29,33,36,42,48,51,54,58,63,66,68],[-3,-4,-7,-40,-78,-90,-103,-130,-168,-180,-194,-222,-256,-272,-284,-318,-360])
A2=([508,512,516,522,527,530,537,541,545,549,555,560,563,567,572,577,580,582],[0,-20,-30,-38,-58,-84,-100,-112,-142,-176,-188,-198,-222,-258,-270,-284,-318,-360])
def ang(k,t):
    if t<68 and k<4: return np.interp(t,*A1)
    if 508<=t<582: return np.interp(t,*A2)
    return {729:-27,748:0}.get(S[k][0],0)
gy,gx=np.mgrid[0:H//8+1,0:W//8+1].astype(np.float32)*8; gx=(gx-W/2)/(W/2); gy=(gy-H/2)/(W/2)
def up(A): return cv2.resize(A.astype(np.float32),(W+8,H+8))[4:H+4,4:W+4]
def grid(k,t):
    s0,_,(cx,cy),(v0,v1),mi,mo=S[k]; L=S[k+1][0]-s0; j=t-s0; u=np.clip(j/L,0,1); e=np.exp(-max(j,0)/1.9); o=np.exp(-max(L-j,0)/1.7)
    sp=(t<68 or 508<=t<582); z=mi[0]**e*mo[0]**o; dx=mi[1]*e+mo[1]*o; dy=mi[2]*e+mo[2]*o; b=mi[4]*e+mo[4]*o+(.09 if sp else .02); a=np.deg2rad(ang(k,t)+mi[3]*e+mo[3]*o)
    v=(v0+(v1-v0)*(1-(1-u)**2))/z/2; X,Y=gx-dx,gy-dy; r=X*X+Y*Y; f=(1+b*r)/(1+b*.35); X,Y=X*f,Y*f
    x,y=cx+v*(X*np.cos(a)+Y*np.sin(a)),cy+v*(-X*np.sin(a)+Y*np.cos(a))
    if sp: m=34.; x=np.where(x<m,m*np.exp(np.minimum(x-m,0)/m),x); q=sw-1-x; x=np.where(q<m,sw-1-m*np.exp(np.minimum(q-m,0)/m),x)   # stretch the edge, no mirrored car
    return x,y,v
def tex(k,t):
    a=S[k][1]; i=a+int((t-S[k][0])); E=[0,49,81,114,147,180,213,246,278,311,344,386]; q=max(j for j in range(11) if E[j]<=a); hi=min(E[q+1]-1,371); i=min(i,hi); return i
def shot(k,t):
    img=G[tex(k,t)]; a,b=grid(k,t),grid(k,t+.55); d=max(np.abs(a[0]-b[0]).max(),np.abs(a[1]-b[1]).max())*W/2/a[2]; n=int(np.clip(d/14,1,20)); x=np.zeros((H,W,3),np.float32)
    for q in range(n):
        X,Y,_=grid(k,t+.55*q/n) if n>1 else a; x+=cv2.remap(img,up(X),up(Y),cv2.INTER_CUBIC if n<3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    return x/n
def place(im,cx,cy,sc,ox,oy): return cv2.warpAffine(im,np.float32([[sc,0,cx-sc*ox],[0,sc,cy-sc*oy]]),(W,H),flags=cv2.INTER_AREA if sc<.5 else cv2.INTER_LINEAR)
def halo(x,g): s=cv2.resize(x,(W//8,H//8),interpolation=cv2.INTER_AREA); return sum(cv2.resize(cv2.GaussianBlur(s,(0,0),q),(W,H))*w for q,w in g)
TK={355:(380,650,170,40,150),356:(380,715,172,30,150),357:(400,765,175,30,90),358:(395,755,180,20,40),359:(340,745,205,60,150),360:(300,735,245,50,150),361:(265,730,285,60,150)}
def logo(n):
    if n<155: return np.zeros((H,W,3),np.float32)
    if n in TK: x,y,r,l,an=TK[n]
    else:
        _,x,y,a,b,an,_=T[n-140]; r=min(b,a); l=2.0*(a-b)*(a-b>7)
        if y+r>1180: r=min(r,175)
    q=1.5; dx,dy=np.cos(np.deg2rad(an))*l*q,np.sin(np.deg2rad(an))*l*q; c=int(np.clip(np.hypot(dx,dy)/7,1,20)); s=2.18*r*q/LP.shape[0]; one=0
    if c==1: one=place(LP,x*q,y*q,s,LP.shape[1]/2,LP.shape[0]/2)
    else:
        for i in np.linspace(-.5,.5,c): one=one+place(LP,x*q+dx*i,y*q+dy*i,s,LP.shape[1]/2,LP.shape[0]/2)/c
    x_=one[...,:3]*1.1; g=halo(one[...,3],[(5,.34),(14,.30)])*(1+.35*np.exp(-((n-155)%15)/4)); x_=x_+(g*(1-one[...,3]/255*.8))[...,None]*np.float32([1,.98,.96])
    return x_*np.interp(n,[155,162],[.12,1])
def car(n,f,cy0=None):
    """the next shot's car, cut out and landing where that shot begins"""
    s=1080/S[9][3][0]*1.0; sc=s*f; cx,cy=S[9][2]; a=place(CAR,W/2+(1-f)*-60,H/2,sc,cx,cy)[...,None]/255.; c=place(G[147],W/2+(1-f)*-60,H/2,sc,cx,cy).astype(np.float32); return a,c
YY,XX=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.30*np.clip((np.hypot((XX-W/2)/W,(YY-H/2)/H)-.3)/.5,0,1)**1.6)[...,None]
rng=np.random.default_rng(3); GR=[cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.9)[...,None]*2.2 for _ in range(6)]
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n)
    if S[k][0]==148:
        x=logo(n)
        if n>=353:
            f=np.interp(n,[353,355,357,358,361],[.22,.36,.62,.74,.98]); a,c=car(n,f); g=halo(a[...,0]*255,[(3,.75),(9,.55)]); x=x*(1-a)+(c*1.9+38)*a+g[...,None]*(1-a)*np.interp(n,[353,361],[.8,1.25])
        return np.clip(x,0,255).astype(np.uint8)
    x=shot(k,n)
    if 58<=n<68:                                                           # the next car pops in over the spin, as in the reference
        f=np.interp(n,[58,61,67],[.35,.72,1])*W/640; a=place(CAR,W/2,H/2,f,370,820)[...,None]/255.; c=place(G[147],W/2,H/2,f,370,820).astype(np.float32); x=x*(1-a)+c*a
    x=x+halo(np.clip(x-105,0,255),[(4,.30),(12,.22)])*np.float32([.92,.98,1.05])      # bloom
    x=x*VIG+GR[n%6]
    if n>=140 and n<148: x*=(148-n)/8
    if k and S[k][0] in(362,): x=x+np.exp(-(n-362)/1.5)*70
    if n>N-6: x*=(N-n)/6
    return np.clip(x,0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(v) for v in sys.argv[2].split(',')],chunksize=1)
    fs=[cv2.resize(f,(135,240),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%14: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+14]) for i in range(0,len(fs),14)]))
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','clips/reference.mp4','-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','fast','-maxrate','25M','-bufsize','50M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','copy','-t','26.4','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
