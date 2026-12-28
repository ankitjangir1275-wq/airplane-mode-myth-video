"""Fun in Ahmedabad reel. python3 edit.py out.mp4 | python3 edit.py test 1,2.5,... (seconds)"""
import sys,subprocess,json,glob,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,768; DROP=16
# start, source, in-point, speed, centre, zoom a>b, entry (zoom,dx,dy)
S=[(0,'104221',4.35,1,(.5,.5),(1.16,1.06),(1,0,0)),(1,'104284',0,0,(.55,.58),(1.0,1.3),(1.6,0,0)),(2,'104293',0,0,(.42,.62),(1.25,1.1),(1,0,.7)),(3,'104317',0,0,(.55,.42),(1.05,1.4),(1,0,.7)),
(4,'104290',0,0,(.36,.5),(1.0,1.12),(1,.7,0)),(5,'104347',0,0,(.42,.5),(1.0,1.12),(1,-.7,0)),(6,'104353',.2,1,(.5,.45),(1.05,1.2),(1.6,0,0)),(7,'104281',0,0,(.72,.66),(1.15,1.4),(1,.7,0)),
(8,'104362',2.35,1,(.5,.45),(1.0,1.1),(1.7,0,0)),(9,'104326',0,0,(.40,.45),(1.05,1.25),(1.4,0,0)),(10,'104308',.7,1.2,(.5,.4),(1.1,1.3),(1,0,-.7)),(11,'104365',.2,1.2,(.4,.6),(1.05,1.25),(1,-.7,0)),
(12,'104299',0,0,(.45,.55),(1.35,1.15),(1.7,0,0)),(13,'104359',0,0,(.5,.5),(1.0,1.1),(1,.7,0)),(14,'turn60',0,.5,(.5,.5),(1.0,1.1),(1,0,0)),
(16,'turn60',1.0,.48,(.55,.5),(1.12,1.2),(1.5,0,0)),(17.5,'104362',.1,1.2,(.5,.45),(1.15,1.05),(1.6,0,0)),(18,'104159',0,0,(.49,.68),(1.2,1.3),(1,.7,0)),(19,'104299',0,0,(.45,.55),(1.6,1.45),(1.6,0,0)),(19.5,'104320',0,0,(.4,.55),(1.1,1.25),(1,-.7,0)),
(20,'104335',6.85,.9,(.5,.5),(1.0,1.05),(1,.8,0)),(21,'104308',1.4,1.2,(.5,.4),(1.2,1.4),(1,0,.7)),(21.5,'104293',0,0,(.42,.4),(1.1,1.3),(1,0,-.7)),(22,'104359',0,0,(.5,.46),(1.12,1.25),(1.6,0,0)),(23,'104221',7.7,1.1,(.5,.42),(1.1,1.25),(1,-.7,0)),(24,'104159',0,0,(.49,.60),(1.0,1.08),(1.5,0,0)),(30,)]
GAIN={'104308':1.35,'104335':1.15,'104317':1.25,'104284':1.15,'104159':1.12,'104281':1.1,'104221':.95}; CUT={'104159','104359','104347'}
CV=np.interp(np.arange(256),[0,18,60,128,200,255],[0,8,52,140,222,255])
def grade(f,c):
    f=CV[np.clip(f.astype(np.float32)*GAIN.get(c,1),0,255).astype(np.uint8)].astype(np.float32); l=(f@np.float32([.11,.59,.3]))[...,None]
    return np.clip(l+(f-l)*(1.06 if c in CUT|{'turn60','104290'} else .92 if c in('104299','104320','104326','104362') else 1.14),0,255).astype(np.uint8)
def solid(m):
    m=np.clip((m.astype(np.float32)-150)/80,0,1); n,lb,st,_=cv2.connectedComponentsWithStats((m>.5).astype(np.uint8)); k=1+st[1:,4].argmax(); return m*(cv2.dilate((lb==k).astype(np.uint8),np.ones((5,5)))>0)
def load(c):
    if glob.glob(f'clips/{c}.jpg'): return [grade(cv2.imread(f'clips/{c}.jpg'),c)]
    r=['-vf','fps=60']; h,w=cv2.VideoCapture(f'clips/{c}.mp4').read()[1].shape[:2]
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'clips/{c}.mp4',*r,'-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout,np.uint8).reshape(-1,h,w,3)
SRC={c:load(c) for c in {s[1] for s in S[:-1]}}; MK={c:solid(cv2.imread(f'mask/{c}.png',0)) for c in CUT}; TM=np.load('mask/turn.npy')
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.22*np.clip((np.hypot((gx-W/2)/W,(gy-H/2)/H)-.34)/.5,0,1)**1.5)[...,None]; LOW=np.clip((gy-1130)/500,0,1)[...,None]*.38
def view(k,t,sh):
    s0,c,_,_,(cx,cy),(a,b),(z,dx,dy)=S[k]; L=min(S[k+1][0],25.6)-s0; u=np.clip((t-s0)/L,0,1); e=np.exp(-max(t-s0,0)/.05)*(k>0); o=np.exp(-max(S[k+1][0]-t,0)/.03)*(k<len(S)-2)
    zz=(a+(b-a)*u)*z**e*(1+.12*o)
    if t>=DROP and t<24.4: zz*=1+.045*np.exp(-(t%.5)/.09)
    h,w=sh[:2]; sc=max(W/w,H/h)*zz; hw,hh=W/2/sc,H/2/sc; x=np.clip(cx*w,hw,w-hw)-dx*e*hw*1.3; y=np.clip(cy*h,hh,h-hh)-dy*e*hh*1.3
    if t>=DROP: q=np.exp(-(t-DROP)/.16); x+=q*26/sc*np.sin(t*75); y+=q*30/sc*np.cos(t*61)
    return sc,x,y
def warp(im,v,bm=cv2.BORDER_REFLECT,fl=cv2.INTER_LINEAR):
    sc,x,y=v; return cv2.warpAffine(im,np.float32([[sc,0,W/2-sc*x],[0,sc,H/2-sc*y]]),(W,H),flags=fl,borderMode=bm)
PN={f[4:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}
def over(x,n,a,sc=1.,dy=0.,cy=1450):
    p=PN[n]
    if sc!=1 or dy: p=cv2.warpAffine(p,np.float32([[sc,0,W/2*(1-sc)],[0,sc,cy*(1-sc)+dy]]),(W,H))
    m=p[...,3:]/255*a; return x*(1-m)+p[...,:3]*m
def pop(d): return 1+.28*np.exp(-d/.06)*np.cos(d*24) if d<.45 else 1.
def pic(k,t):
    c=S[k][1]; m=None
    if len(SRC[c])==1: im=SRC[c][0]; m=MK.get(c)
    else:
        i=min(int(round((S[k][2]+(t-S[k][0])*S[k][3])*60)),len(SRC[c])-1); im=grade(SRC[c][i],c)
        if c=='turn60': m=solid(TM[min(i,len(TM)-1)])
    a,b=view(k,t,im.shape),view(k,t+.018,im.shape); d=max(abs(a[1]-b[1]),abs(a[2]-b[2]))*a[0]+abs(a[0]/b[0]-1)*900; n=int(np.clip(d/12,1,14)); x=np.zeros((H,W,3),np.float32)
    for q in range(n): x+=warp(im,view(k,t+.018*q/n,im.shape),fl=cv2.INTER_LANCZOS4 if n<2 else cv2.INTER_LINEAR)
    x/=n
    if n<3: x+=.45*(x-cv2.GaussianBlur(x,(0,0),2.))
    drop=k==15
    if m is not None and (c in CUT or drop):       # lift him off the background; the drop title goes in between
        u=np.clip((t-S[k][0])/(S[k+1][0]-S[k][0] if S[k+1][0]<30 else 1.6),0,1); f=1+(.05*u if c in CUT else 0); bot=a[2]+H/2/a[0]; v=(a[0]*f,a[1],bot-H/2/(a[0]*f))
        fg=warp(im,v,fl=cv2.INTER_LANCZOS4) if f>1 or n>1 else x; mk=warp(m,v)[...,None]
        if drop: q=t-DROP; x=over(x*(.72),'big',1,pop(q)*(1+.05*u),0,560)
        if n<4 or drop: x=x*(1-mk)+fg*mk
    return x
LY=json.load(open('lyrics.json'))
def frame(n):
    t=n/FPS; k=max(i for i in range(len(S)-1) if S[i][0]<=t+1e-6); x=pic(k,t); s=S[k][0]
    if 14<=t<16: x*=1-.35*min((t-14)/.3,1)*(1 if t<15.93 else .3)
    if t>=8 and t-s<.1:                                # short colour split on the cut
        q=int(16*(1-(t-s)/.1)); x[...,2]=np.roll(x[...,2],q,1); x[...,0]=np.roll(x[...,0],-q,1)
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-190,0),(270,480),interpolation=cv2.INTER_AREA),(0,0),9); x+=cv2.resize(hi,(W,H))*.55
    if t>=24: d=min((t-24)/.25,1); x*=1-.34*d
    else: x=x*(1-LOW)
    x*=VIG
    if .0<=t<2.0: x=over(x,'hook',1 if t<1.85 else (2-t)/.15,1,0,400)
    if 16.5<=t<17.5: x=over(x,'moj',1,pop(t-16.5),0,1500)
    for a,b in((19,20),(20,21),(22,23)):
        if a<=t<b: x=over(x,'moj',1,pop((t-a)%.5),0,1500)
    if t>=24: x=over(x,'e1',1,pop(t-24),0,430)
    if t>=24.4: x=over(x,'e2',1,pop(t-24.4),0,1500)
    if t<16:
        for i,l in enumerate(LY):
            a=l['w'][0][1]
            if a-.03<=t<l['end']: j=max([q for q,w in enumerate(l['w']) if w[1]<=t+.02] or [0]); d=max(t-l['w'][j][1],0); x=over(x,f'l{i}_{j}',1,1+(pop(d)-1)*(1 if j==0 else .35),0,1420)
    if 0<=t-DROP<.12: x+=150*(1-(t-DROP)/.12)
    return np.clip(x+np.random.default_rng(n).normal(0,2.2,(H,W,1)),0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(float(v)*30+.01) for v in sys.argv[2].split(',')],chunksize=1)
    fs=[cv2.resize(f,(234,416),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%8: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+8]) for i in range(0,len(fs),8)]))
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','song.mp3','-filter_complex','[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[1:a]atrim=0:25.6,afade=t=out:st=25.2:d=0.4,loudnorm=I=-13:TP=-1.5:LRA=11,aresample=48000[a]','-map','[v]','-map','[a]','-c:v','libx264','-crf','19','-preset','fast','-maxrate','18M','-bufsize','36M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
