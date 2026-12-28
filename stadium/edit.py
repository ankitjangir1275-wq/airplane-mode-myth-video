"""World's biggest stadium reel. prep.py first. python3 edit.py out.mp4 | python3 edit.py test 1,2,... (seconds)"""
import sys,subprocess,json,glob,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
from prep import sky
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,780; DROP=14
# start, shot, in-point s, speed, centre, zoom a>b, entry (zoom,dx,dy)
S=[(0,'a',.45,.55,(.56,.40),(1.45,1.2),(1,0,0)),(1.5,'b',.1,.8,(.5,.42),(1.1,1.3),(1.5,0,0)),(3.25,'d',.2,.8,(.5,.42),(1.05,1.2),(1,.7,0)),
(6,'g',.3,.9,(.5,.42),(1.05,1.15),(1.5,0,0)),(8,'d',1.4,.8,(.5,.42),(1.05,1.15),(1,-.7,0)),(10,'f',.2,.8,(.5,.42),(1.05,1.15),(1,.7,0)),(12,'b',.3,.8,(.5,.42),(1.05,1.12),(1.5,0,0)),
(14,'g',1.2,.9,(.5,.42),(1.05,1.15),(1.7,0,0)),(15,'d',.3,.8,(.5,.42),(1.15,1.05),(1,.7,0)),(16,'j',.2,.8,(.5,.42),(1.05,1.15),(1.5,0,0)),(17,'c',.2,.8,(.5,.42),(1.05,1.15),(1,-.7,0)),(18,'f',1.5,.9,(.5,.42),(1.05,1.15),(1.7,0,0)),(19,'g',.2,.9,(.5,.42),(1.15,1.05),(1,.7,0)),(20,'b',.8,.8,(.5,.42),(1.05,1.15),(1.5,0,0)),(21,'d',2,.8,(.5,.42),(1.15,1.05),(1,-.7,0)),
(22,'i',.2,1.0,(.5,.5),(1.0,1.1),(1.5,0,0)),(23.5,'a',.5,.5,(.56,.42),(1.35,1.15),(1.7,0,0)),(30,)]
SRC={k:np.load(f'work/{k}.npy') for k in {s[1] for s in S[:-1]}}
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.16*np.clip((np.hypot((gx-W/2)/W,(gy-H/2)/H)-.30)/.5,0,1)**1.4)[...,None]; LOW=(np.clip((gy-960)/420,0,1)*.26)[...,None]
CX,CY=540,880; ANG=np.arctan2(gy-CY,gx-CX); RAD=np.hypot(gx-CX,gy-CY)
def mksky(k):                                         # colour of the real sky, top to horizon
    f=SRC[k][30].astype(np.float32)/255; m=sky(SRC[k][30])==0; r=[np.median(f[i:i+20][m[i:i+20]],0) if m[i:i+20].sum()>900 else None for i in range(0,420,20)]
    g=[q for q in r if q is not None]; n=len(g); u=np.arange(n)/max(n-1,1); p=np.stack([np.polyval(np.polyfit(u,np.array(g)[:,j],1),np.linspace(0,1.25,24)) for j in range(3)],1)
    p=p*np.float32([1.04,1.03,1.03])*(1+.05*np.linspace(0,1,24)[:,None]); return np.repeat(p[:,None],4,1).astype(np.float32)
SKY={k:mksky(k) for k in SRC if k!='i'}
def view(k,t):
    s0,_,_,_,(cx,cy),(a,b),(z,dx,dy)=S[k]; L=min(S[k+1][0],26)-s0; u=np.clip((t-s0)/L,0,1); e=np.exp(-max(t-s0,0)/.05)*(k>0); o=np.exp(-max(S[k+1][0]-t,0)/.03)*(k<len(S)-2)
    zz=(a+(b-a)*u)*z**e*(1+.12*o)*(1+(.06 if t>=DROP else .02)*np.exp(-(t%.5)/.09)*(t<24.5)); sc=W/464*zz; hw,hh=W/2/sc,H/2/sc
    x=np.clip(cx*464,hw,464-hw)-dx*e*hw*1.2; y=np.clip(cy*832,hh,832-hh)-dy*e*hh*1.2
    for h,p in((6,20),(8.95,26),(10.98,28),(12,20),(14.45,34),(15.45,30),(18.45,34),(19.45,30)):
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
PR={f[6:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('props/*.png')}
for q in PR.values(): q[...,:3]=np.clip(q[...,:3]*.90+np.float32([14,17,20]),0,255)   # sit in the same hazy evening light
def spr(x,n,cx,cy,sc,rot=0.,sx=1.,mk=None,v=(0,0),a=1.):
    p=PR[n]; h,w=p.shape[:2]; co,si=np.cos(rot),np.sin(rot); k=int(np.clip(max(abs(v[0]),abs(v[1]))/14,1,9)); out=np.zeros((H,W,4),np.float32); pm=p.copy(); pm[...,:3]*=p[...,3:]/255
    for i in range(k):
        f=(i/k-.5) if k>1 else 0; M=np.float32([[sc*sx*co,-sc*si,0],[sc*sx*si,sc*co,0]]); M[:,2]=np.float32([cx+v[0]*f,cy+v[1]*f])-M[:,:2]@np.float32([w/2,h/2]); out+=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_AREA if sc<.5 else cv2.INTER_LINEAR)
    out/=k; m=out[...,3:]/255*a; c=out[...,:3]*a
    if mk is not None: m=m*(1-mk); c=c*(1-mk)
    return x*(1-m)+c
def leap(d,y0=1250.,y1=430.):                            # springy jump out from behind the rim
    if d<0: return y0
    return y1+(y0-y1)*np.exp(-d*8.5)*np.cos(d*9.5)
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
    # natural light: the clip's own colours, a little haze removed, slightly brighter and warmer
    y=np.clip(x,0,255)/255; l=(y@np.float32([.11,.59,.3]))[...,None]; y=l+(y-l)*1.18; y=np.clip((y-.035)/.93,0,1); y=y+.10*(y*y*(3-2*y)-y)*2; y=y*np.float32([.97,1.0,1.035])*1.05
    if c!='i':                                        # the clip's own sky, window marks smoothed away
        q=SKY[c]; v=np.clip(cv2.resize(q,(W,H),interpolation=cv2.INTER_CUBIC),0,1); y=y*fg+(y*.25+v*.75)*(1-fg)
    x=y*255
    # numbers standing behind the stadium
    if 3.28<=t<6: u=min((t-3.3)/1.4,1); u=max(u,0); v_=int(132000*(1-(1-u)**3)); s=f'{v_:06d}' if v_>=100000 else f'{v_:05d}'; s=(s[0]+','+s[1:3]+','+s[3:]) if len(s)==6 else s[:2]+','+s[2:]; x=over(x,num(s,285,560),1,pop(max(t-4.7,0),.12) if t>=4.7 else 1,560,fg); x=over(x,'cap',min((t-3.28)/.15,1))
    def jersey(x,n,t0,cx,sc,y1=430.):
        d=t-t0
        if d<0: return x
        y=leap(d,1250,y1); vy=(leap(d+.01,1250,y1)-leap(d-.01,1250,y1))/.02*.022 if d>.01 else 0; sp=np.exp(-d*6); y-=26*abs(np.sin(np.pi*(t%.5)/.5))*(d>.5)
        return spr(x,n,cx,y,sc,.07*np.sin(t*2*np.pi)*(1-sp)+.5*sp,max(abs(np.cos(min(d/.42,1)*2*np.pi)),.06) if d<.42 else 1.,fg,(0,vy))
    if 6<=t<8: x=jersey(x,'KOHLI',6.0,540,.80)
    if 8<=t<10:
        q=np.clip((t-8.78)/.24,0,1); q=q*q*(3-2*q); x=spr(x,'bat',900-120*q,470-60*q,.62,1.0-2.5*q,1,fg,(150 if 0<q<1 else 0,0)); x=jersey(x,'ROHIT',8.0,500,.76)
    if 10<=t<12:
        x=jersey(x,'BUMRAH',10.0,400,.76); d=t-10.98
        for i,(vx,vy,w) in enumerate(((-190,-820,-5.),(130,-1080,7.),(330,-760,9.))):
            X=850+i*70; Y=560+max(0,900*np.exp(-(t-10.1)*12)); e=max(d,0); x=spr(x,'stump',X+vx*e,Y+vy*e+1500*e*e,.62,w*e,1,fg if d<0 else None,(0,(vy+3000*e)*.02) if d>0 else (0,0))
        if -.3<d<0: u=1+d/.3; x=spr(x,'ball',-100+1000*u,1000-430*u,.55-.2*u,t*20,1,None,(90,-40))
    if 12<=t<14: x=jersey(x,'GILL',12.0,285,.58,470); x=jersey(x,'HARDIK',12.48,800,.58,470)
    if 14<=t<22:                                      # everyone dances behind the rim
        for i,n_ in enumerate(('GILL','ROHIT','KOHLI','BUMRAH','HARDIK')):
            ph=(t+(i%2)*.25)%.5/.5; hop=4*ph*(1-ph); x=spr(x,n_,120+i*210,690-190*hop+(700*np.exp(-(t-14)*14) if t<14.6 else 0),.35 if i!=2 else .42,.16*np.sin(np.pi*2*t+i),1,fg,(0,(1-2*ph)*30))
    x=x*VIG*(1-LOW)
    if t>=8 and t-s0<.1: q=int(18*(1-(t-s0)/.1)); x[...,2]=np.roll(x[...,2],q,1); x[...,0]=np.roll(x[...,0],-q,1)
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-180,0),(270,480),interpolation=cv2.INTER_AREA),(0,0),9); x+=cv2.resize(hi,(W,H))*.5
    if t>=14:                                         # paper confetti
        for q in EM:
            d=t-14-q[4]*1.5
            if 0<d and t<23.5: yy=(q[1]*.9-.95+d*(.32+.2*q[2]))%1.1-.05; xx=q[0]+.04*np.sin(t*2.2+q[3]*9); w=8+10*q[5]; cs=abs(np.cos(t*7*(.5+q[2])+q[3]*6)); c_=[(40,140,255),(245,245,245),(60,150,40),(210,110,30),(40,200,250)][int(q[3]*5)]; cv2.fillPoly(x,[cv2.boxPoints(((xx*W,yy*H),(w*1.6,max(w*cs,2)),q[5]*180+t*90)).astype(np.int32)],tuple(float(v)*(.55+.45*cs) for v in c_))
    for tb,sg in((8.98,1),(14.45,1),(15.45,-1),(18.45,-1),(19.45,1)):   # the ball flies out of the ground at you
        d=(t-tb)/.62
        if 0<=d<1: z=.10+2.6*d**2.6; x=spr(x,'ball',540+sg*(60+620*d**1.8),720-900*d+620*d*d*d,z,t*14,1,fg if d<.12 else None,(sg*50*d,-40))
    for k_,a_,b_ in(('KOHLI',6.45,8),('ROHIT',8.45,10),('BUMRAH',10.45,12),('GILL',12.35,14),('HARDIK',12.85,14)):
        if a_<=t<b_: x=over(x,'s_'+k_,1,pop(t-a_,.14),940)
    for i,o in enumerate(LY):
        s=o['w'][0][1]
        if s-.03<=t<o['end']: j=max([q for q,w in enumerate(o['w']) if w[1]<=t+.02] or [0]); dd=max(t-o['w'][j][1],0); x=over(x,f'l{i}_{j}',1,pop(dd,.16 if o['big'] else .10))
    if 22<=t<23.5: x=over(x,'met',1,pop(t-22,.2))
    if t>=23.5: x=over(x,'e1',1,pop(t-23.5,.2),420)
    if t>=24: x=over(x,'e2',1,pop(t-24,.12),1420)
    for h,p in((14,70),):
        if 0<=t-h<.12: x+=p*(1-(t-h)/.12)
    return np.clip(x+np.random.default_rng(n).normal(0,3.,(H,W,1)),0,255).astype(np.uint8)
if sys.argv[1]=='test':
    with Pool(4) as p: fs=p.map(frame,[int(float(v)*30+.01) for v in sys.argv[2].split(',')],chunksize=1)
    fs=[cv2.resize(f,(234,416),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%8: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+8]) for i in range(0,len(fs),8)]))
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','song.mp3','-filter_complex','[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[1:a]atrim=0:26,afade=t=out:st=25.5:d=0.5,loudnorm=I=-13:TP=-1.5:LRA=11,aresample=48000[a]','-map','[v]','-map','[a]','-c:v','libx264','-crf','20','-preset','fast','-maxrate','18M','-bufsize','36M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
