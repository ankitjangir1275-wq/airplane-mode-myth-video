"""World's biggest stadium reel. prep.py first. python3 edit.py out.mp4 | python3 edit.py test 1,2,... (seconds)"""
import sys,subprocess,json,glob,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
from prep import sky
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,750; DROP=12
# start, shot, in-point s, speed, centre, zoom a>b, entry (zoom,dx,dy)
S=[(0,'a',.45,.55,(.56,.40),(1.45,1.2),(1,0,0)),(2,'b',.1,.8,(.5,.42),(1.1,1.3),(1.5,0,0)),(4,'d',.2,.8,(.5,.42),(1.05,1.2),(1,.7,0)),(6,'c',.1,.6,(.5,.42),(1.35,1.15),(1.5,0,0)),(7,'g',.3,.9,(.5,.42),(1.1,1.25),(1,-.7,0)),(8,'e',.1,.9,(.5,.40),(1.1,1.25),(1,0,.6)),(10,'f',.2,.8,(.5,.42),(1.1,1.2),(1,.7,0)),
(12,'h',.0,.7,(.60,.38),(1.15,1.35),(1.7,0,0)),(13,'d',1.6,.8,(.5,.40),(1.5,1.3),(1.5,0,0)),(14,'j',.2,.8,(.5,.42),(1.1,1.3),(1,-.7,0)),(15,'b',.9,.9,(.45,.38),(1.5,1.7),(1.5,0,0)),(16,'a',1.0,.8,(.6,.38),(1.3,1.5),(1.7,0,0)),(17,'g',1.2,.9,(.5,.40),(1.5,1.3),(1,.7,0)),(18,'c',.3,.6,(.5,.42),(1.1,1.35),(1.5,0,0)),(19,'h',1.2,.8,(.55,.40),(1.05,1.25),(1.5,0,0)),
(20,'d',.3,1,(.5,.42),(1.2,1.1),(1.7,0,0)),(20.5,'e',.8,1,(.5,.40),(1.4,1.5),(1,.7,0)),(21,'f',1.2,1,(.5,.42),(1.2,1.4),(1,-.7,0)),(21.5,'j',1.2,1,(.5,.40),(1.3,1.5),(1.5,0,0)),(22,'i',.2,1.0,(.5,.5),(1.0,1.1),(1.5,0,0)),(23.5,'a',.5,.5,(.56,.42),(1.35,1.15),(1.7,0,0)),(30,)]
SRC={k:np.load(f'work/{k}.npy') for k in {s[1] for s in S[:-1]}}
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.42*np.clip((np.hypot((gx-W/2)/W,(gy-H/2)/H)-.30)/.5,0,1)**1.4)[...,None]; LOW=(np.clip((gy-960)/420,0,1)*.45)[...,None]
CX,CY=540,880; ANG=np.arctan2(gy-CY,gx-CX); RAD=np.hypot(gx-CX,gy-CY)
def view(k,t):
    s0,_,_,_,(cx,cy),(a,b),(z,dx,dy)=S[k]; L=min(S[k+1][0],25)-s0; u=np.clip((t-s0)/L,0,1); e=np.exp(-max(t-s0,0)/.05)*(k>0); o=np.exp(-max(S[k+1][0]-t,0)/.03)*(k<len(S)-2)
    zz=(a+(b-a)*u)*z**e*(1+.12*o)*(1+(.06 if t>=DROP else .02)*np.exp(-(t%.5)/.09)*(t<24.2)); sc=W/464*zz; hw,hh=W/2/sc,H/2/sc
    x=np.clip(cx*464,hw,464-hw)-dx*e*hw*1.2; y=np.clip(cy*832,hh,832-hh)-dy*e*hh*1.2
    for h,p in((12,38),(16,26),(20,30),(24,30)):
        if 0<=t-h<.7: q=np.exp(-(t-h)/.15)*p/sc; x+=q*np.sin(t*77); y+=q*np.cos(t*63)
    return sc,x,y
def warp(im,v,fl): sc,x,y=v; return cv2.warpAffine(im,np.float32([[sc,0,W/2-sc*x],[0,sc,H/2-sc*y]]),(W,H),flags=fl,borderMode=cv2.BORDER_REFLECT)
PN={f[4:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}
def over(x,p,a=1.,sc=1.,cy=1365,mk=None):
    p=PN[p] if isinstance(p,str) else p
    if sc!=1: p=cv2.warpAffine(p,np.float32([[sc,0,W/2*(1-sc)],[0,sc,cy*(1-sc)]]),(W,H))
    m=p[...,3:]/255*a
    if mk is not None: m=m*(1-mk)
    return x*(1-m)+p[...,:3]*m
def pop(d,a=.35): return 1+a*np.exp(-d/.055) if d<.4 else 1.
def num(s,size,cy):
    f=ImageFont.truetype('fonts/Anton-Regular.ttf',size); im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im); d.text((W/2,cy),s,font=f,fill=(255,196,0,255),anchor='mm',stroke_width=6,stroke_fill=(60,8,0,255)); return np.array(im)[...,[2,1,0,3]].astype(np.float32)
RG=np.random.default_rng(5); EM=RG.random((150,6))
LY=json.load(open('lyrics.json'))
def frame(n):
    t=n/FPS; k=max(i for i in range(len(S)-1) if S[i][0]<=t+1e-6); s0,c,ip,sp=S[k][:4]; F=SRC[c]; f=F[min(int(round((ip+(t-s0)*sp)*60)),len(F)-1)]; hot=t>=DROP
    a,b=view(k,t),view(k,t+.018); d=max(abs(a[1]-b[1]),abs(a[2]-b[2]))*a[0]+abs(a[0]/b[0]-1)*900; m=int(np.clip(d/12,1,12)); x=np.zeros((H,W,3),np.float32)
    for q in range(m): x+=warp(f,view(k,t+.018*q/m),cv2.INTER_LANCZOS4 if m<2 else cv2.INTER_LINEAR)
    x/=m
    if m<3: x+=.7*(x-cv2.GaussianBlur(x,(0,0),2.6))
    g=sky(f) if c!='i' else np.ones(f.shape[:2],np.uint8); g[500:]=1; fg=np.clip(warp(cv2.GaussianBlur(g.astype(np.float32),(0,0),.7),a,cv2.INTER_LINEAR)*1.5-.2,0,1)[...,None]
    # moody grade: crushed contrast, cool shadows, warm lights
    y=np.clip(x,0,255)/255; l=(y@np.float32([.11,.59,.3]))[...,None]; y=l+(y-l)*1.12; y=np.clip(y,0,1)**1.55; y=y*np.float32([.92,.95,1.06] if hot else [1.04,.97,.93])*1.12
    # sky: storm-dark, with light bursting out from behind the stadium
    v=np.clip(gy/900,0,1)[...,None]; dark=(np.float32([.10,.03,.05])*(1-v)+np.float32([.06,.16,.62])*v) if hot else (np.float32([.10,.05,.03])*(1-v)+np.float32([.42,.22,.12])*v)
    ray=(.5+.5*np.sin(ANG*14+t*1.1))*(.5+.5*np.sin(ANG*23-t*.7)); beat=np.exp(-(t%.5)/.16); gl=np.exp(-RAD/(430 if hot else 330)); r=(ray*np.exp(-RAD/700)*(.55+.6*beat if hot else .3)+gl*(.55+.35*beat if hot else .35))[...,None]
    sk=dark+y*.22+r*(np.float32([.10,.42,1.0]) if hot else np.float32([.85,.5,.25]))
    y=y*fg+sk*(1-fg) if c!='i' else y
    y+=.10*r*fg*(np.float32([.1,.4,1.]) if hot else np.float32([.8,.5,.3])); x=y*255
    # numbers standing behind the stadium
    if 4<=t<6: u=min((t-4.1)/1.3,1); u=max(u,0); v_=int(132000*(1-(1-u)**3)); s=f'{v_:06d}' if v_>=100000 else f'{v_:05d}'; s=(s[0]+','+s[1:3]+','+s[3:]) if len(s)==6 else s[:2]+','+s[2:]; x=over(x,num(s,285,560),1,pop(max(t-5.4,0),.12) if t>=5.4 else 1,560,fg); x=over(x,'cap',min((t-4)/.15,1))
    if 8<=t<10: x=over(x,num('63',470,560),1,pop(t-8),560,fg); x=over(x,'acre',min(max(t-8.5,0)/.12,1))
    if hot and c!='i':                                # embers
        e=np.zeros((480,270,3),np.float32)
        for q in EM:
            yy=(q[1]-t*(.10+.25*q[2]))%1; xx=(q[0]+.03*np.sin(t*3+q[3]*9))%1; w=(.4+.6*abs(np.sin(t*9*q[4]+q[5]*7))); cv2.circle(e,(int(xx*270),int(yy*480)),1 if q[4]<.8 else 2,(30*w,130*w,255*w),-1)
        e=cv2.resize(e+cv2.GaussianBlur(e,(0,0),2)*2,(W,H)); x+=e*.8
    x=x*VIG*(1-LOW)
    if 11.5<=t<12: x*=.35
    if t>=8 and t-s0<.1: q=int(18*(1-(t-s0)/.1)); x[...,2]=np.roll(x[...,2],q,1); x[...,0]=np.roll(x[...,0],-q,1)
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-180,0),(270,480),interpolation=cv2.INTER_AREA),(0,0),9); x+=cv2.resize(hi,(W,H))*.5
    if 10<=t<12:                                      # eleven pitches: six red, five black soil
        for i in range(11):
            q=np.clip((t-10.05-i*.09)/.12,0,1)
            if q>0: X=92+i*83; h=int(330*q); cv2.rectangle(x,(X-4,610-h-4),(X+64,614),(10,10,20),-1); cv2.rectangle(x,(X,610-h),(X+60,610),(48,84,190) if i<6 else (52,50,56),-1); [cv2.line(x,(X+6,yy),(X+54,yy),(240,240,240),4) for yy in(610-h+24,586) if q==1]
        if t>=11: x=over(x,'soil',1,pop(t-11),680)
    for i,o in enumerate(LY):
        s=o['w'][0][1]
        if s-.03<=t<o['end']: j=max([q for q,w in enumerate(o['w']) if w[1]<=t+.02] or [0]); dd=max(t-o['w'][j][1],0); x=over(x,f'l{i}_{j}',1,pop(dd,.16 if o['big'] else .10))
    if 20<=t<22: x=over(x,'ipl',1,pop(t-20,.15))
    if 21<=t<22: x=over(x,'gui',1,pop(t-21),400)
    if 22<=t<23.5: x=over(x,'met',1,pop(t-22,.2))
    if t>=23.5: x=over(x,'e1',1,pop(t-23.5,.2),420)
    if t>=24: x=over(x,'e2',1,pop(t-24,.12),1420)
    for h,p in((12,190),(16,110),(20,120),(24,90)):
        if 0<=t-h<.12: x+=p*(1-(t-h)/.12)
    return np.clip(x+np.random.default_rng(n).normal(0,3.,(H,W,1)),0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(float(v)*30+.01) for v in sys.argv[2].split(',')],chunksize=1)
    fs=[cv2.resize(f,(234,416),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%8: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+8]) for i in range(0,len(fs),8)]))
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','song.mp3','-filter_complex','[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[1:a]atrim=0:25,afade=t=out:st=24.6:d=0.4,loudnorm=I=-13:TP=-1.5:LRA=11,aresample=48000[a]','-map','[v]','-map','[a]','-c:v','libx264','-crf','20','-preset','fast','-maxrate','18M','-bufsize','36M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
