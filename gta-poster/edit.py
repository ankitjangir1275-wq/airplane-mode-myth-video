"""Game-poster reel. python3 edit.py out.mp4 | test 0,1.5,..   (after grab.py, mask.py, look.py, text.js)"""
import sys,subprocess,glob,os,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,480; INK=np.float32([15,4,22])
# start, picture, centre, zoom a>b, card
S=[(0,'turn',(.55,.44),(1.10,1.22),None),(2,'end',(.49,.60),(1.05,1.20),'boss'),(4,'merc',(.5,.5),(1.12,1.0),'ride'),(5,'mini',(.55,.55),(1.0,1.10),'ride2'),(6,'mercs',(.5,.5),(1.0,1.08),None),
(7,'build',(.45,.4),(1.0,1.15),'city'),(7.5,'tower',(.55,.42),(1.1,1.25),'city'),(8,'cruise',(.55,.55),(1.05,1.25),'river'),(9,'fafda',(.5,.55),(1.0,1.08),'mis'),(10.5,'food',(.5,.6),(1.12,1.25),'mis'),(11,'cheers',(.5,.45),(1.0,1.10),'party'),
(12,'side',(.42,.5),(1.0,1.12),None),(14,'*',0,0,None),(16,)]
PN={os.path.basename(f)[:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}; FR={}
def pics(k):
    if k not in FR: FR[k]=[np.load(f) for f in sorted(glob.glob(f'work/c_{k}_*.npy'))]
    return FR[k]
def pop(d): return 1+.22*np.exp(-d/.06)*np.cos(d*24) if d<.45 else 1.
def ease(u): u=np.clip(u,0,1); return 1-(1-u)**3
def over(x,n,a=1,sc=1.,dx=0.,cy=960):
    p=PN[n]
    if sc!=1 or dx: p=cv2.warpAffine(p,np.float32([[sc,0,W/2*(1-sc)+dx],[0,sc,cy*(1-sc)]]),(W,H))
    m=p[...,3:]/255*a; return x*(1-m)+p[...,:3]*m
def warp(a,c,z,kick=0):
    h,w=a.shape[:2]; hw,hh=W/2/z,H/2/z; x=np.clip(c[0]*w+kick,hw,w-hw); y=np.clip(c[1]*h,hh,h-hh); return cv2.warpAffine(a,np.float32([[z,0,W/2-z*x],[0,z,H/2-z*y]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT).astype(np.float32)
def shot(i,t):
    s,k,c,(z0,z1),card=S[i]; L=S[i+1][0]-s; d=max(t-s,0); u=min(d/L,1); P=pics(k); a=P[min(int(d*12+1e-6),len(P)-1)]; z=(z0+(z1-z0)*u)*(1+.035*np.exp(-(t%.5)/.08))
    b=warp(a,c,z); x=b[...,:3]
    if k in('end','side','merc','mini','turn'):                                       # the inked subject floats in front, the title goes behind
        if k=='turn': x=over(x*.92,'title',1,1+.03*u,0,520)
        z2=z*(1+.035*u) if len(P)==1 else z; f=warp(a,c,z2) if z2!=z else b; m=f[...,3:]/255; x=x*(1-m)+f[...,:3]*m
    if card:
        q=min(j for j in range(len(S)-1) if S[j][4]==card); e=t-S[q][0]; x=over(x,card,1,1,-1000*(1-ease((e-.08)/.22)))
    return x
# last picture: a wall of tilted panels
PA=[('merc',.5,.5,.72),('fafda',.5,.62,.75),('tower',.55,.45,.85),('side',.42,.42,.80),('mini',.55,.55,.62),('cruise',.6,.55,.95),('cheers',.5,.45,.70),('turn',.55,.40,.95),('food',.5,.66,.75)]
def quad(r,c): X=[-60,372,712,1140]; Y=[-60,650,1270,1980]; sk=lambda y,j:X[j]+(0 if j in(0,3) else (960-y)*.07); tl=lambda j,r:Y[r]+(0 if r in(0,3) else (X[j]-540)*(-.09 if r==1 else .09)); return np.float32([[sk(Y[r],c),tl(c,r)],[sk(Y[r],c+1),tl(c+1,r)],[sk(Y[r+1],c+1),tl(c+1,r+1)],[sk(Y[r+1],c),tl(c,r+1)]])
def wall(t):
    d=t-14; x=comp(11,13.99); x=x*(1-.75*min(d/.3,1))
    for n,(k,cx,cy,z) in enumerate(PA):
        r,c=divmod(n,3); q=quad(r,c); e=ease((d-.05*((n*4)%9))/.22)
        if e<=0: continue
        m=q.mean(0); q=m+(q-m)*(1-9/np.abs(q-m).max(0)); off=(1-e)*np.float32([(-1,0),(0,-1),(1,0)][(r+c)%3])*1300; P=pics(k); a=P[-1 if k=='turn' else 0][...,:3]; h,w=a.shape[:2]; zz=z*(1+.03*d)
        im=cv2.warpAffine(a,np.float32([[zz,0,m[0]+off[0]-zz*cx*w],[0,zz,m[1]+off[1]-zz*cy*h]]),(W,H),borderMode=cv2.BORDER_REFLECT).astype(np.float32); mk=np.zeros((H,W),np.uint8); cv2.fillPoly(mk,[np.round((q+off)*16).astype(np.int32)],255,cv2.LINE_AA,4); mk=mk[...,None]/255; x=x*(1-mk)+im*mk
    if d>=.5: x=over(x*(1-.18*min((d-.5)/.2,1)),'end',1,pop(d-.5)*(1+.015*d),0,960)
    return x
def comp(i,t): return wall(t) if S[i][1]=='*' else shot(i,t)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.20*np.clip((np.hypot((xx-540)/W,(yy-960)/H)-.36)/.5,0,1)**1.5)[...,None]
def frame(n):
    t=n/FPS; i=max(j for j in range(len(S)-1) if S[j][0]<=t+1e-6); d=t-S[i][0]; x=comp(i,t)
    if i and d<.2 and S[i][1]!='*':                                                     # slanted ink wipe, like turning a comic page
        p=ease((d+.034)/.2); s=1 if i%2 else -1; e=(xx-540)*s+(yy-960)*.28+810-p*1640; old=comp(i-1,S[i][0]-.01); m=np.clip(-e/2+.5,0,1)[...,None]; b=np.clip((26-np.abs(e))/2,0,1)[...,None]; x=(x*m+old*(1-m))*(1-b)+INK*b
    if 12.5<=t<14: x=over(x,'pass',1,pop(t-12.5),0,1430)
    if 2<=t<14: x=over(x,f'star{min(5,1+int((t-2)/2.1)) if t<12.5 else 5}')
    x=x*VIG
    if 14.5<=t<14.6: x=x+60*(1-(t-14.5)/.1)
    return np.clip(x+np.random.default_rng(n//2).normal(0,2.4,(H,W,1)),0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        v=sys.argv[2].split(',')
        with Pool(3) as p: fs=p.map(frame,[int(float(a)*30+.01) for a in v],chunksize=3)
        fs=[cv2.resize(f,(234,416),interpolation=cv2.INTER_AREA) for f in fs]; fs+=[fs[0]*0]*(-len(fs)%10); cv2.imwrite('test.png',np.vstack([np.hstack(fs[a:a+10]) for a in range(0,len(fs),10)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','fast','-maxrate','24M','-bufsize','48M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(N),chunksize=6): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
