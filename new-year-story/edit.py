"""New Year wish story, 14 s, no sound. node text.js; python3 edit.py out.mp4 | test 0,1.5,.."""
import sys,subprocess,glob,os,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,420; A='../ahmedabad-fun/'
def clip(f,a,b):
    c=cv2.VideoCapture(f); r=c.get(5); L=[]
    while 1:
        ok,i=c.read()
        if not ok: break
        L.append(i)
    return L[round(a*r):round(b*r)]
def fit(i): h,w=i.shape[:2]; s=max(W/w,H/h); return cv2.resize(i,(round(w*s),round(h*s)),interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)
V={'bridge':clip(A+'clips/104353.mp4',0,2.4),'glass':clip(A+'clips/104362.mp4',1.0,3.0),'turn':clip(A+'clips/turn60.mp4',.25,1.71)}
END=fit(cv2.imread(A+'clips/104159.jpg'))
# start, end, picture, zoom from > to, centre
S=[(0,4.0,'bridge',1.0,1.07,(.5,.5)),(3.5,7.2,'end',1.0,1.09,(.45,.55)),(6.7,9.7,'glass',1.0,1.06,(.5,.4)),(9.2,14,'turn',1.0,1.09,(.6,.35))]
# picture, in, out
T=[('a1',.35,3.3),('a2',.9,3.3),('b1',4.1,6.5),('c1',7.2,9.1),('d3',10.3,99),('d1',10.7,99),('d2',11.5,99)]
PN={os.path.basename(f)[:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}
sm=lambda u:(lambda v:v*v*(3-2*v))(min(max(u,0),1))
def pic(k,t,L):
    if k=='end': return END.astype(np.float32)
    F=V[k]; u=min(t/L,1)
    if k=='turn': v=min(t/3.9,1); u=1-(1-v)**1.6                     # the turn slows down into the smile
    p=u*(len(F)-1); i=int(p); f=p-i; j=min(i+1,len(F)-1); return fit(cv2.addWeighted(F[i],1-f,F[j],f,0)).astype(np.float32)
def shot(s,t):
    a,b,k,z0,z1,c=s; x=pic(k,t-a,b-a); z=z0+(z1-z0)*(t-a)/(b-a); h,w=x.shape[:2]; hw,hh=W/2/z,H/2/z; cx=np.clip(c[0]*w,hw,w-hw); cy=np.clip(c[1]*h,hh,h-hh)
    return cv2.warpAffine(x,np.float32([[z,0,W/2-z*cx],[0,z,H/2-z*cy]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
y=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; TOP=1-.42*np.clip((.36-y)/.3,0,1); BOT=1-.55*np.clip((y-.54)/.3,0,1)
def frame(n):
    t=n/FPS; x=None
    for s in S:
        if s[0]<=t<s[1]+1e-6: i=shot(s,t); x=i if x is None else x*(1-sm((t-s[0])/.5))+i*sm((t-s[0])/.5)
    x=x*TOP; x=x*(1-(1-BOT)*max(sm((t-11.2)/.6),sm((t-6.9)/.5)*(1-sm((t-9.2)/.5))))
    for k,a,b in T:
        o=sm((t-a)/.55)*(1-sm((t-b)/.4))
        if o>0:
            p=PN[k]; d=26*(1-sm((t-a)/.55)); p=cv2.warpAffine(p,np.float32([[1,0,0],[0,1,d]]),(W,H)) if d>.05 else p
            m=p[...,3:]/255*o; x=x*(1-m)+p[...,:3]*m
    return np.clip(x+np.random.default_rng(n).normal(0,1.2,(H,W,1)),0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        with Pool(4) as p: f=p.map(frame,[int(float(a)*30+.01) for a in sys.argv[2].split(',')])
        f=[cv2.resize(i,(320,569),interpolation=cv2.INTER_AREA) for i in f]; cv2.imwrite('test.png',np.vstack([np.hstack(f[i:i+6]) for i in range(0,len(f),6)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','fast','-maxrate','20M','-bufsize','40M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as q:
            for f in q.imap(frame,range(N),chunksize=6): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
