"""Beat-synced car edit. python3 edit.py out.mp4 | python3 edit.py part.mp4 first last+1 (frames) | python3 edit.py test 1.2,4.5"""
import sys, subprocess, functools, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W,H,FPS=1080,1920,60
B=28                      # frames per beat (128.57 BPM)
N=32*B
cv2.setNumThreads(1)

def load(p):
    # decode upright at 60 fps source timing kept; returns frames, fps
    w,h=(464,832) if 'day' in p else (576,1024)
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(-1,h,w,3),(60 if 'day' in p else 30)
# number plates: (src s, centre x, centre y, width, height) in 464x832 pixels; optical flow fills the frames between
PLATES={
 'day-suv':[[(1.95,445,417,38,16),(2,432,420,38,16),(2.2,381,428,38,16),(2.4,357,431,38,16),(2.6,348,436,38,17),(2.8,334,443,40,18),(3,321,450,44,18),(3.1,312,455,48,20),(3.2,296,462,48,22),
   (3.3,273,468,48,24),(3.4,235,475,48,28),(3.5,184,487,44,30),(3.6,121,493,42,32),(3.7,50,503,42,36),(3.78,-8,510,40,36)],
  [(4.33,428,437,24,32),(4.4,388,439,30,32),(4.5,334,440,44,32),(4.6,293,441,54,32),(4.8,236,444,66,32),(5,214,447,70,30),(5.2,209,451,70,30),(5.5,220,464,70,28),(5.8,237,486,70,28),(6.1,246,500,70,28),(6.35,231,503,64,26)]],
 'day-sedan':[[(.9,226,388,22,10),(1.2,227,383,24,10),(1.6,259,359,30,13),(2,326,327,34,14),(2.3,311,321,36,16),(2.4,308,321,36,16)],
  [(4.2,221,344,38,18),(4.4,193,349,38,20),(4.6,171,359,36,22),(4.8,148,371,30,24),(5,125,377,26,26),(5.2,100,378,20,30),(5.4,88,381,18,30),(5.5,87,384,16,30)]]}
def blur_plates(fr,tracks):
    fr=fr.copy(); src=fr.copy(); h,w=fr.shape[1:3]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    for tr in tracks:
        for a,b in zip(tr,tr[1:]):
            i0,i1=round(a[0]*60),min(round(b[0]*60),len(fr)-1); P=[np.array(a[1:3],float)]
            for i in range(i0,i1):
                x,y=P[-1]; hw,hh=a[3]/2,a[4]/2; X0,X1=int(max(0,x-hw)),int(min(w,x+hw)); Y0,Y1=int(y-hh),int(y+hh); v=(np.array(b[1:3])-a[1:3])/(i1-i0)
                if X1-X0>8:
                    c0,c1=max(0,X0-90),X1+90; g=[cv2.cvtColor(src[q][Y0-60:Y1+60,c0:c1],cv2.COLOR_BGR2GRAY) for q in(i,i+1)]
                    f=np.median(d.calc(*g,None)[60:60+Y1-Y0,X0-c0:X1-c0],axis=(0,1))
                    if np.hypot(*(f-v))<8: v=f
                P.append(P[-1]+v)
            err=np.array(b[1:3])-P[-1]
            for q in range(i1-i0+(b is tr[-1])):
                k=q/(i1-i0); x,y=P[q]+err*k; pw,ph=np.array(a[3:])*(1-k)+np.array(b[3:])*k; i=i0+q
                m=np.clip(1.6*(1.5-np.maximum(np.abs(xx-x)/(pw/2),np.abs(yy-y)/(ph/2))),0,1)[...,None]   # solid past the edge, then feathered
                Y0=int(max(0,y-90)); Y1=int(y+90); r=src[i][Y0:Y1]
                bl=cv2.GaussianBlur(r,(0,0),max(4,ph*.42)); fr[i][Y0:Y1]=(r*(1-m[Y0:Y1])+bl*m[Y0:Y1]).astype(np.uint8)
    return fr

C={'a':load('clips/day-sedan.mp4'),'b':load('clips/day-suv.mp4'),'n':load('clips/night-city.mp4')}
for _k,_n in(('a','day-sedan'),('b','day-suv')): C[_k]=(blur_plates(C[_k][0],PLATES[_n]),60)

# clip, start beat, end beat, time keys (u,src s), framing keys (u,zoom,cx,cy), look, transition in
S=[
 ('a',0,4,  [(0,.2),(1,2.3)],                 [(0,1.05,.5,.45),(1,1.3,.6,.35)], 'cold','fade'),
 ('b',4,7,  [(0,.45),(.55,1.35),(1,2.6)],     [(0,1.05,.5,.45),(1,1.2,.6,.45)], 'cold','flash'),
 ('b',7,8,  [(0,2.6),(1,2.95)],               [(0,1.3,.8,.5),(1,2.1,.88,.5)],  'cold','cut'),
 ('a',8,12, [(0,4.25),(.09,4.84),(.75,5.12),(1,5.45)], [(0,1.2,.6,.45),(.12,1.5,.62,.44),(1,1.62,.6,.45)],'day','drop'),
 ('b',12,16,[(0,2.9),(.15,3.3),(.75,3.85),(1,4.45)],[(0,1.35,.65,.5),(.15,1.2,.55,.52),(1,1.08,.5,.5)],'day','whipL'),
 ('a',16,17,[(0,4.95),(1,5.2)],               [(0,2.1,.52,.46),(1,2.35,.52,.47)],'day','flash'),
 ('b',17,18,[(0,3.55),(1,3.78)],              [(0,1.9,.42,.66),(1,2.15,.42,.66)],'day','cut'),
 ('a',18,19,[(0,5.75),(1,6.15)],              [(0,1.45,.55,.45),(1,1.3,.5,.45)],'day','whipR'),
 ('b',19,20,[(0,4.3),(1,4.75)],               [(0,1.6,.55,.55),(1,1.35,.5,.52)],'day','cut'),
 ('b',20,22,[(0,4.75),(.6,5.5),(1,6.3)],      [(0,1.15,.5,.55),(1,1.35,.55,.58)],'day','flash'),
 ('n',22,24,[(0,2.35),(.5,2.75),(1,3.75)],    [(0,1.1,.5,.45),(1,1.15,.5,.45)],'night','whipL'),
 ('n',24,28,[(0,3.95),(.15,4.6),(.8,5.3),(1,6.0)],[(0,1.3,.4,.4),(.15,1.08,.5,.45),(1,1.12,.5,.42)],'night','drop'),
 ('n',28,30,[(0,6.2),(1,8.1)],                [(0,1.1,.4,.55),(1,1.35,.35,.62)],'night','flash'),
 ('n',30,32,[(0,8.2),(.45,8.85),(1,9.5)],     [(0,1.25,.5,.45),(1,1.05,.5,.45)],'night','cut'),
]
def key(ks,u):
    for a,b in zip(ks,ks[1:]):
        if u<=b[0]:
            k=(u-a[0])/(b[0]-a[0]); return np.array(a[1:])*(1-k)+np.array(b[1:])*k
    return np.array(ks[-1][1:],float)

dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gy,gx=None,None
@functools.lru_cache(8)
def flow(c,i):
    ga,gb=[cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in C[c][0][i:i+2]]
    return dis.calc(ga,gb,None),dis.calc(gb,ga,None)
def sample(c,t):
    """source frame at fractional time, optical-flow interpolated"""
    fr,f=C[c]; p=min(max(t*f,0),len(fr)-1.001); i=int(p); k=float(p-i)
    if k<.08: return fr[i]
    if k>.92: return fr[i+1]
    a,b=fr[i],fr[i+1]; fl,bl=flow(c,i); h,w=a.shape[:2]
    X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    wa=cv2.remap(a,X-fl[...,0]*k,Y-fl[...,1]*k,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    wb=cv2.remap(b,X-bl[...,0]*(1-k),Y-bl[...,1]*(1-k),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(wa,1-k,wb,k,0)

def curve(pts):
    x,y=zip(*pts); return np.interp(np.arange(256),x,y).astype(np.float32)
LUT={ # B,G,R curves, saturation
 'cold':([(0,16),(128,122),(255,232)],[(0,6),(128,108),(255,226)],[(0,2),(128,94),(255,218)],.35),
 'day':([(0,16),(64,54),(128,120),(192,184),(255,232)],[(0,4),(64,46),(128,122),(192,198),(255,250)],[(0,0),(64,42),(128,130),(192,212),(255,255)],1.22),
 'night':([(0,14),(64,62),(128,136),(255,255)],[(0,2),(64,50),(128,124),(255,248)],[(0,4),(64,60),(128,142),(255,255)],1.3)}
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
VIG=(1-.5*np.clip(np.hypot((XX-W/2)/W,(YY-H/2)/H*.95)-.32,0,1)**1.3*1.8)[...,None].astype(np.float32)
rng=np.random.default_rng(4)
GR=[cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.8)[...,None]*8 for _ in range(6)]

def grade(im,look):
    b,g,r,s=LUT[look]; x=np.stack([cv2.LUT(im[...,i],curve(c)) for i,c in enumerate((b,g,r))],-1)
    l=(x@np.array([.11,.59,.3],np.float32))[...,None]; x=l+(x-l)*s
    small=cv2.resize(x,(W//6,H//6),interpolation=cv2.INTER_AREA)   # highlight bloom
    glow=cv2.resize(cv2.GaussianBlur(np.clip(small-170,0,255),(0,0),9),(W,H))
    return x+glow*(.75 if look=='night' else .35)

TY=.2     # title height
def text(s,size,sp):
    f=ImageFont.truetype('fonts/Anton-Regular.ttf',size); im=Image.new('L',(W,H)); d=ImageDraw.Draw(im)
    ws=[d.textlength(c,font=f) for c in s]; x=(W-sum(ws)-sp*(len(s)-1))/2
    for c,w in zip(s,ws): d.text((x,H*TY),c,font=f,fill=255,anchor='lm'); x+=w+sp
    return np.asarray(im,np.float32)/255
TX={8:text('DAY',430,30),24:text('NIGHT',400,14)}

# name tags: start beat, end beat, small line, big line, big size, side, baseline y
def tag(small,big,size,right,y):
    im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); f1=ImageFont.truetype('fonts/Anton-Regular.ttf',int(size*.3)); f2=ImageFont.truetype('fonts/Anton-Regular.ttf',size)
    sp=size*.045; w1=sum(d.textlength(c,font=f1)+sp for c in small)-sp; w2=d.textlength(big,font=f2); w=max(w1,w2)
    x=W-90-w if right else 90; top=y-size*1.45
    d.rectangle((x-26,top,x-18,y),fill=255); q=x
    for c in small: d.text((q,top+size*.34),c,font=f1,fill=255,anchor='ls'); q+=d.textlength(c,font=f1)+sp
    d.text((x,y),big,font=f2,fill=255,anchor='ls'); return np.asarray(im,np.float32)/255
TAGS=[(9.6,11.8,tag('MERCEDES-BENZ','C-CLASS',190,False,1500),-1),
      (12.3,15.8,tag('MERCEDES-BENZ','GLE',180,False,1640),-1),
      (23.5,25.6,tag('ROYAL ENFIELD','GT 650',180,True,1600),1)]

def frame(n):
    bt=n/B
    c,b0,b1,tk,fk,look,tr=next(s for s in S if s[1]*B<=n<s[2]*B)
    L=(b1-b0)*B; j=n-b0*B; u=j/L
    t=key(tk,u)[0]; t2=key(tk,min(1,u+1/L))[0]; sp=(t2-t)*FPS
    if sp>1.6:   # shutter blur on the fast part of a ramp
        k=int(min(24,6+sp*3)); src=np.mean([sample(c,t+(t2-t)*.9*q/k).astype(np.float32) for q in range(k)],0).astype(np.uint8)
    else: src=sample(c,t)
    z,cx,cy=key(fk,u)
    since=n%B/B; drop=8<=bt<30
    if drop: z*=1+.055*np.exp(-since*7)                      # kick punch
    ang=0; dx=dy=0; bx=0
    e=np.exp(-j/6)
    if tr=='drop': z*=1+.45*e; q=np.exp(-j/9); dx+=26*q*np.sin(j*2.3); dy+=30*q*np.cos(j*1.9); ang=2.5*q*np.sin(j*1.5)
    if tr.startswith('whip'): d=1 if tr[-1]=='L' else -1; q=np.exp(-j/3.2); dx+=d*620*q; bx=260*q
    i=S.index(next(s for s in S if s[1]==b0)); nx=S[i+1][6] if i+1<len(S) else ''
    if nx.startswith('whip') and L-j<=7: d=1 if nx[-1]=='L' else -1; q=((8-(L-j))/7)**2; dx-=d*520*q; bx=max(bx,240*q)
    if nx=='drop' and L-j<=12: z*=1+.35*((13-(L-j))/12)**2
    h,w=src.shape[:2]; s=max(W/w,H/h)*z
    hw,hh=W/2/s,H/2/s; px=np.clip(cx*w,hw,w-hw); py=np.clip(cy*h,hh,h-hh)
    M=cv2.getRotationMatrix2D((float(px),float(py)),ang,s); M[0,2]+=W/2-px+dx; M[1,2]+=H/2-py+dy
    im=cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    im=cv2.addWeighted(im,1.55,cv2.GaussianBlur(im,(0,0),2.6),-.55,0)
    if bx>6: im=cv2.blur(im,(int(bx)|1,1))
    x=grade(im,look)
    ca=0
    if drop: ca=7*np.exp(-since*8)
    if tr=='drop': ca+=26*e
    ca=int(ca)
    if ca: x[...,2]=np.roll(x[...,2],ca,1); x[...,0]=np.roll(x[...,0],-ca,1)
    x*=VIG
    if tr in('flash','drop'): x+=(255-x)*(.85 if tr=='drop' else .5)*np.exp(-j/3.5)
    for bb,m in TX.items():
        q=n-bb*B
        if 0<=q<2*B:
            o=1-np.clip((q-1.55*B)/(B*.45),0,1); sc=1+.7*np.exp(-q/3.5)+q*.0011
            R=cv2.getRotationMatrix2D((W/2,H*TY),0,sc); mm=cv2.warpAffine(m,R,(W,H))
            if q>1.55*B: mm=cv2.blur(mm,(int(1+(q-1.55*B)*9)|1,1))
            x*=1-.45*o*cv2.GaussianBlur(cv2.resize(mm,(270,480)),(0,0),6).repeat(4,0).repeat(4,1)[...,None]
            x+=(np.array([245,250,255],np.float32)-x)*(mm*o)[...,None]
    for t0,t1,m,d in TAGS:
        if t0<=bt<t1:
            q=n-t0*B; e=np.exp(-q/3.2); o=min(1,(q+1)/5,(t1*B-n)/7)           # slides in, fades out
            mm=cv2.warpAffine(m,np.float32([[1,0,d*420*e],[0,1,0]]),(W,H))
            if e>.03: mm=cv2.blur(mm,(int(150*e)|1,1))
            x*=1-.5*o*cv2.GaussianBlur(cv2.resize(mm,(270,480)),(0,0),5).repeat(4,0).repeat(4,1)[...,None]
            x+=(np.array([245,250,255],np.float32)-x)*(mm*o)[...,None]
    if n<14: x*=n/14
    if 7.5*B<=n<8*B: x*=0 if n>=7.72*B else .5              # blackout just before the drop
    if n>=30.7*B: x*=max(0,1-(n-30.7*B)/(1.2*B))
    bar=int(np.interp(bt,[0,7.99,8,8.25],[190,190,190,0]))
    if bar: x[:bar]=0; x[-bar:]=0
    x+=GR[n%6]
    return np.clip(x,0,255).astype(np.uint8)

if __name__=='__main__':
    if sys.argv[1]=='test':
        fs=[cv2.resize(frame(int(float(v)*FPS)),(270,480),interpolation=cv2.INTER_AREA) for v in sys.argv[2].split(',')]
        while len(fs)%8: fs.append(fs[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+8]) for i in range(0,len(fs),8)]))
    else:
        from multiprocessing import Pool
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','19','-preset','medium','-maxrate','16M','-bufsize','32M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(*map(int,sys.argv[2:4])) if len(sys.argv)>3 else range(N),chunksize=4): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
