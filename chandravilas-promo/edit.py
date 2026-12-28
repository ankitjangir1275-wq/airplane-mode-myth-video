"""Chandravilas promo. python3 edit.py out.mp4 | python3 edit.py test 10,40,... (frames)"""
import sys, subprocess, json, glob, numpy as np, cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,930
# start s, source, in-point s, speed, view centre (0-1), zoom a>b, transition (zoom, dx, dy)
S=[(0,'104275',0,.55,(.5,.44),(1.25,1.45),(1,0,0)),(2,'104242',2.6,.8,(.5,.5),(1.0,1.12),(1.5,0,0)),(3.5,'104251',.2,1.6,(.5,.45),(1.12,1.12),(1,.6,0)),(5,'104269',2.6,1,(.52,.5),(1.15,1.3),(1,0,.4)),
(6,'104272',.75,.6,(.5,.48),(1.05,1.25),(1.7,0,0)),(7,'104275',.35,.8,(.45,.4),(1.35,1.5),(1.3,0,0)),(7.75,'thali',0,0,(.2,.60),(2.1,1.75),(1.5,-.4,0)),(9,'104221',7.4,.7,(.42,.76),(1.7,1.9),(1,.5,0)),
(10,'sign',0,0,(.40,.17),(1.6,1.45),(1,0,-.5)),(12,'sign',0,0,(.62,.57),(1.55,1.85),(1.4,0,0)),(13,'104242',5.4,.8,(.5,.55),(1.05,1.15),(.8,0,0)),
(14,'104251',2.6,1,(.55,.5),(1.35,1.5),(1,.6,0)),(15,'104269',4.6,1,(.55,.6),(1.4,1.5),(1,-.5,0)),(16,'104221',4.35,.85,(.52,.42),(1.12,1.25),(1.35,0,0)),
(18,'104245',.1,.8,(.5,.62),(1.2,1.3),(1.5,0,0)),(19,'104245',3.1,.9,(.5,.62),(1.1,1.25),(1,.5,0)),(20,'thali',0,0,(.72,.50),(2.0,1.8),(1.3,0,.3)),(21,'104236',4.1,1,(.45,.62),(1.25,1.35),(1,-.5,0)),
(22,'104272',2.2,.8,(.5,.45),(1.35,1.5),(1.6,0,0)),(23,'104245',4.6,.9,(.45,.62),(1.4,1.55),(1,.5,0)),(24,'104236',6.0,1,(.5,.45),(1.1,1.2),(1.35,0,0)),(25,'thali',0,0,(.5,.58),(1.5,1.3),(1,0,.5)),(26,'thali',0,0,(.5,.52),(1.12,1.0),(1.3,0,0)),(31,)]
def lut(p): x,y=zip(*p); return np.interp(np.arange(256),x,y).astype(np.uint8)
CV=lut([(0,0),(28,16),(70,62),(128,136),(190,208),(235,246),(255,255)])
def grade(f,warm=1.):
    f=CV[f].astype(np.float32); f*=np.float32([1-.075*warm,1.0,1+.035*warm]); l=f@np.float32([.11,.59,.3])
    y=np.clip((np.minimum(f[...,1],f[...,2])-f[...,0])/90,0,1)                       # yellow/orange food gets the extra colour
    return np.clip(l[...,None]+(f-l[...,None])*(1.10+.28*y[...,None]),0,255).astype(np.uint8)
def load(c):
    if c in('sign','thali'): return [grade(cv2.imread(f'clips/{c}.jpg'),.6 if c=='sign' else .8)]
    b=subprocess.run(['ffmpeg','-v','error','-i',f'clips/{c}.mp4','-vf','fps=60','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout; return np.frombuffer(b,np.uint8).reshape(-1,832,464,3)
SRC={c:load(c) for c in {s[1] for s in S[:-1]}}
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.26*np.clip((np.hypot((gx-W/2)/W,(gy-H/2)/H)-.32)/.5,0,1)**1.5)[...,None]; del gx,gy
def view(k,t,img,raw):
    s0,_,_,_,(cx,cy),(a,b),(z,dx,dy)=S[k]; L=S[k+1][0]-s0; u=np.clip((t-s0)/L,0,1); e=np.exp(-max(t-s0,0)/.055)*(k>0); o=np.exp(-max(S[k+1][0]-t,0)/.035)*(k<len(S)-2)
    zz=(a+(b-a)*(u if L<3 else 1-(1-u)**2))*z**e*(1+.10*o)
    if 6<=t<26: zz*=1+.018*np.exp(-((t%.5)/.09))
    h,w=img.shape[:2]; sc=max(W/w,H/h)*zz; hw,hh=W/2/sc,H/2/sc; x=np.clip(cx*w,hw,w-hw)-dx*e*hw*1.2; y=np.clip(cy*h,hh,h-hh)-dy*e*hh*1.2
    return sc,x,y
def pic(k,t):
    c=S[k][1]
    if c in('sign','thali'): img=SRC[c][0]
    else: F=SRC[c]; img=grade(F[min(int(round((S[k][2]+(t-S[k][0])*S[k][3])*60)),len(F)-1)])
    a=view(k,t,img,0); b=view(k,t+.018,img,0); d=max(abs(a[1]-b[1]),abs(a[2]-b[2]))*a[0]+abs(a[0]/b[0]-1)*900; n=int(np.clip(d/12,1,14)); x=np.zeros((H,W,3),np.float32)
    for q in range(n):
        sc,cx,cy=view(k,t+.018*q/n,img,0); x+=cv2.warpAffine(img,np.float32([[sc,0,W/2-sc*cx],[0,sc,H/2-sc*cy]]),(W,H),flags=cv2.INTER_LANCZOS4 if n<2 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    x/=n
    return x+.55*(x-cv2.GaussianBlur(x,(0,0),2.2)) if n<3 else x
PN={f[4:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}
def over(x,n,a,sc=1.,dy=0.,cy=1400):
    p=PN[n]
    if sc!=1 or dy: p=cv2.warpAffine(p,np.float32([[sc,0,W/2*(1-sc)],[0,sc,cy*(1-sc)+dy]]),(W,H),flags=cv2.INTER_LINEAR)
    m=p[...,3:]/255*a; return x*(1-m)+p[...,:3]*m
def pop(d): return 1+.22*np.exp(-d/.07)*np.cos(d*22) if d<.5 else 1.
LY=json.load(open('lyrics.json')); T3=[('t0',.25,1.95,1420),('t1',2.05,3.45,1420),('t2',3.6,4.95,1420)]
def frame(n):
    t=n/FPS; k=max(i for i in range(len(S)-1) if S[i][0]<=t+1e-6); x=pic(k,t)
    if t>=26:
        d=min((t-26)/.35,1); yy=np.arange(H,dtype=np.float32)[:,None,None]/H; m=(np.interp(yy,[0,.30,.42,.66,.76,1],[.80,.74,.16,.10,.70,.86])*d).astype(np.float32); x=x*(1-m)+np.float32([18,10,46])*m
        for q,s,c in(('e0',26.35,250),('e1',26.0,430),('e2',26.75,1500)):
            if t>=s: d=t-s; x=over(x,q,min(d/.12,1),pop(d),0 if d>.4 else 50*(1-d/.4)**3,c)
    else:
        lo=np.clip((np.arange(H,dtype=np.float32)-1100)/500,0,1)[:,None,None]*.46; x=x*(1-lo)+np.float32([12,6,26])*lo
    x*=VIG
    for q,s,e,c in T3:
        if s<=t<e: d=t-s; x=over(x,q,min(d/.15,1,(e-t)/.12),pop(d),60*np.exp(-d/.08),c)
    for i,l in enumerate(LY):
        s=l['w'][0][1]
        if s-.03<=t<l['end'] and i!=3:          # line 3 is sung over the restaurant's own sign
            j=max([a for a,w in enumerate(l['w']) if w[1]<=t+.02] or [0]); d=max(t-s,0); x=over(x,f'l{i}_{j}',min(d/.07+.3,1),pop(d),0,1400)
    if abs(t-6)<.1 and t>=6: x+=90*(1-(t-6)/.1)
    if n<6: x*=n/6
    if n>N-12: x*=(N-1-n)/11
    return np.clip(x,0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(float(v)*30) for v in sys.argv[2].split(',')],chunksize=1)
    fs=[cv2.resize(f,(234,416),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%8: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+8]) for i in range(0,len(fs),8)]))
else:
    # song from 18 s, plus the real sizzle of the fafda kadhai
    af='[1:a]atrim=18:49,asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=30.3:d=0.7[m];[2:a]atrim=0:2.6,asetpts=PTS-STARTPTS,volume=1.3,afade=t=out:st=1.6:d=1[s1];[2:a]atrim=2.4:4.6,asetpts=PTS-STARTPTS,volume=.8,afade=t=in:d=0.05,afade=t=out:st=1.2:d=1,adelay=5950:all=1[s2];[m][s1][s2]amix=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]'
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','song.mp3','-i','clips/104275.mp4','-filter_complex','[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];'+af,'-map','[v]','-map','[a]','-c:v','libx264','-crf','18','-preset','fast','-maxrate','20M','-bufsize','40M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-t','31','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
