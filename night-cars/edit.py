"""Car reel cut to the reference frame for frame. select_shots.py first. python3 edit.py out.mp4 | test 0,10,... (frame numbers)"""
import sys,subprocess,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,N=1080,1920,394
# start frame, still, key point in the still, width shown, where the key sits on screen (y), whip direction
S=[(0,'merc',(.47,.52),.75,.50,1),(21,'glew',(.42,.63),1.,.52,1),(52,'rapidw',(.63,.70),.66,.52,-1),(67,'redw',(.34,.53),.60,.52,1),(82,'mg1',(.53,.55),.92,.50,-1),(97,'mg2',(.52,.58),1.,.52,-1),
(113,'creta1',(.45,.60),.94,.50,1),(125,'creta2',(.52,.52),1.,.48,1),(143,'gle',(.5,.58),1.,.52,-1),(157,'cday',(.76,.325),.56,.475,1),(165,'ciaz',(.33,.55),.72,.475,1),(166,'defe',(.51,.375),.55,.475,1),(168,'redn',(.66,.80),.75,.475,1),(170,'ecls',(.42,.46),.95,.475,1),(172,'xuv',(.42,.52),.85,.475,1),(176,'slv',(.55,.42),1.,.475,1),(179,'taj',(.33,.52),.54,.475,1),(187,'city',(.42,.42),.95,.475,1),(194,'cretan',(.44,.60),1.,.50,1),
(201,'badge',(.47,.65),.72,.52,1),(215,'ecls2',(.42,.47),1.,.50,-1),(231,'mini',(.76,.60),.42,.52,1),(263,'cab1',(.47,.30),.98,.46,-1),(277,'cab2',(.50,.42),.96,.48,-1),(294,'creta3',(.53,.67),.62,.52,1),(306,'creta2',(.655,.695),.60,.52,1),(322,'rapid',(.42,.55),.84,.52,1),(338,'xuv2',(.50,.53),.80,.52,-1),(353,'red',(.46,.46),.95,.50,1),(384,'merc',(.47,.55),.70,.52,1),(394,)]
PL=dict(mg1=[(.54,.56,.73,.612)],mg2=[(.525,.592,.815,.658)],gle=[(.375,.60,.755,.712)],cday=[(.575,.35,.70,.38)],ciaz=[(.32,.562,.45,.612),(.56,.545,.68,.605)],defe=[(.455,.393,.575,.428),(.06,.44,.15,.49)],redn=[(.53,.518,.68,.556),(.32,.885,.46,.97),(.82,.88,1,1)],ecls=[(.18,.425,.555,.52),(.63,.268,.82,.32)],xuv=[(.525,.505,.715,.585)],xuv2=[(.65,.49,.86,.585)],cretan=[(.12,.685,.36,.785)],ecls2=[(.175,.42,.56,.52),(.52,.29,.70,.35)],cab1=[(.565,.335,.77,.392)],red=[(.05,.43,.16,.50)],merc=[(.445,.66,.70,.745)],creta1=[(.115,.68,.335,.765)])
POLY=dict(gle=[(0,.335),(.45,.34),(.68,.365),(.80,.47),(.96,.55),(.95,.66),(1,.80),(1,1),(0,1)],xuv2=[(.2,.43),(.3,.405),(.55,.385),(.72,.395),(.85,.425),(.87,.50),(.85,.58),(.6,.645),(.48,.63),(.44,.68),(.34,.69),(.29,.62),(.27,.57),(.18,.53)],creta3=[(.55,.24),(1,.225),(1,.80),(.75,.78),(.6,.5)])
NOMASK={'taj','city','badge','redn','glew','xuv','defe','cday','ciaz'}
def load(n):
    im=cv2.imread(f'sel/{n}.png').astype(np.float32); h,w=im.shape[:2]
    for x0,y0,x1,y1 in PL.get(n,[]):                    # number plates
        X0,X1,Y0,Y1=[int(v) for v in(x0*w,x1*w,y0*h,y1*h)]; p=X1-X0; m=np.zeros((h,w),np.float32); cv2.rectangle(m,(X0,Y0),(X1,Y1),1,-1); m=cv2.GaussianBlur(m,(0,0),max(p*.03,1.5))[...,None]
        t=cv2.resize(cv2.resize(im[Y0:Y1,X0:X1],(5,2),interpolation=cv2.INTER_AREA),(X1-X0,Y1-Y0),interpolation=cv2.INTER_CUBIC); b=im.copy(); b[Y0:Y1,X0:X1]=t; im=im*(1-m)+cv2.GaussianBlur(b,(0,0),max(p*.04,2))*m
    if n=='cretan': im=cv2.fastNlMeansDenoisingColored(cv2.medianBlur(im.astype(np.uint8),3),None,5,5,5,15).astype(np.float32)
    a=cv2.imread(f'mask/{n}.png',0).astype(np.float32)/255
    if n in POLY: q=np.zeros((h,w),np.float32); cv2.fillPoly(q,[(np.float32(POLY[n])*[w,h]).astype(np.int32)],1); q=cv2.GaussianBlur(q,(0,0),w*.003); a=q if n!='creta3' else np.maximum(a,q)
    a=np.zeros((h,w),np.float32) if n in NOMASK else np.clip((a-.25)*2.2,0,1)
    return im,a
def prep(k):
    s,n,(kx,ky),wf,py,d=S[k]; im,a=load(n); h,w=im.shape[:2]; sc=W/(wf*w); ox=np.clip(W/2-kx*w*sc,W-w*sc,0); oy=np.clip(py*H-ky*h*sc,H-h*sc,0); P=260
    M=np.float32([[sc,0,ox+P],[0,sc,oy+P]]); f=cv2.INTER_LANCZOS4 if sc>1 else cv2.INTER_AREA; I=cv2.warpAffine(im,M,(W+2*P,H+2*P),flags=f,borderMode=cv2.BORDER_REFLECT_101); A=cv2.warpAffine(a,M,(W+2*P,H+2*P),flags=1,borderMode=cv2.BORDER_REPLICATE if n!='cab1' else cv2.BORDER_CONSTANT)
    I=np.clip(I+.75*(I-cv2.GaussianBlur(I,(0,0),2.4))+.22*(I-cv2.GaussianBlur(I,(0,0),28)),0,255)
    y=I[P:-P,P:-P]@np.float32([.11,.59,.3])/255; mu=float(y.mean()); g=np.clip(np.log(.33)/np.log(max(mu,.02)),.52,1.15); I=255*(I/255)**g
    if n=='cretan': I=np.clip((I-52)*1.75,0,255)
    if n in('creta1','creta2','creta3'): I=np.clip((I-22)*1.32,0,255)
    B=I
    if A.max()>.1:                                      # fill in behind the car
        q=8; b=cv2.resize(I,None,fx=1/q,fy=1/q,interpolation=3).astype(np.uint8); m=(cv2.dilate(cv2.resize(A,b.shape[1::-1],interpolation=3),np.ones((7,7)))>.06).astype(np.uint8); fl=cv2.GaussianBlur(cv2.inpaint(b,m,5,cv2.INPAINT_TELEA),(0,0),1.2); m2=cv2.resize(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2),I.shape[1::-1])[...,None]; B=I*(1-m2)+cv2.resize(fl,I.shape[1::-1],interpolation=cv2.INTER_CUBIC)*m2
    ys=np.where(A[P:-P].max(1)>.6)[0]; base=float(ys.max()) if len(ys) else py*H+250
    return I.astype(np.float32),A[...,None].astype(np.float32),B.astype(np.float32),base
R={}
def motion(k,n):                                        # how far the camera is off, -1..1, sign carries across the cut
    s=S[k][0]; e=S[k+1][0]; L=e-s; d=S[k][5]; nd=S[k+1][5] if k+1<len(S)-1 else 1; i=n-s; strip=157<=s<194
    a=np.exp(-i/2.1)*(1 if L>9 else .35)*(k>0 or 1); r=e-1-n; b=np.exp(-r/1.7)*(1 if L>9 else .0)*(k<len(S)-2)
    if S[k][1]=='gle': b=0
    return d*a-nd*b+.10*d*(.5-i/L)
def M(k,n,car):
    v=motion(k,n); base=R[k][3]; i=(n-S[k][0])/(S[k+1][0]-S[k][0]); wheel=S[k][0] in(21,52,67,294,306); D=(230 if wheel else 330)*v
    z=1.035+.045*i+.05*abs(v); th=np.deg2rad((2.2 if wheel else 6.5)*v*(.55 if car else 1)); sh=0 if car else -D/900.; tx=D*.30 if car else D*.30
    if S[k][1]=='cab1' and car: th*=0; tx*=.15
    # turn, zoom and lean about the point where the car meets the road, so it stays planted
    cx,cy=W/2,base; co,si=np.cos(th)*z,np.sin(th)*z; T=np.float64([[co,-si+sh,0],[si,co,0]]); T[:,2]=[cx+tx-T[0,0]*(cx+260)-T[0,1]*(cy+260),cy-T[1,0]*(cx+260)-T[1,1]*(cy+260)]; return T
def render(k,n,mid=None):
    I,A,B,_=R[k]; v0,v1=motion(k,n-.35),motion(k,n+.35); q=int(np.clip(abs(v1-v0)*46,1,13)); x=np.zeros((H,W,3),np.float32); c=np.zeros((H,W,4),np.float32); has=A.max()>.1
    for j in range(q):
        t=n+(-.35+.7*(j+.5)/q if q>1 else 0); x+=cv2.warpAffine(B,M(k,t,0),(W,H),flags=1,borderMode=cv2.BORDER_REFLECT_101)
    x/=q
    if mid: x=mid(x)
    if has:
        qc=max(1,q//3)
        for j in range(qc): t=n+(-.35+.7*(j+.5)/qc if qc>1 else 0); m=M(k,t,1); a=cv2.warpAffine(A,m,(W,H)); c[...,:3]+=cv2.warpAffine(I,m,(W,H),borderMode=cv2.BORDER_REPLICATE)*a[...,None]; c[...,3]+=a
        c/=qc; x=x*(1-c[...,3:])+c[...,:3]
    return x
def fly(x,n):                                           # the next car drops in over the last shot
    k=[s[1] for s in S[:-1]].index('cab1')
    if k not in R: R[k]=prep(k)
    I,A,_,b=R[k]; o=np.zeros((H,W,4),np.float32); q=8
    for j in range(q):
        u=np.clip((n-.3+.6*j/q-249)/13.5,0,1); e=(1-u)**2.6; m=M(k,263,1).copy(); r=np.deg2rad(20*e); C=np.float64([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0]]); C[:,2]=np.float64([540,b])-C[:,:2]@np.float64([540,b])+np.float64([560*e,-1500*e]); m=C[:,:2]@m+np.c_[np.zeros((2,2)),C[:,2]]
        a=cv2.warpAffine(A,m,(W,H))[...,None]; o+=np.dstack([cv2.warpAffine(I,m,(W,H))*a,a])
    o/=q; return x*(1-o[...,3:])+o[...,:3]
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.45*np.clip((np.hypot((gx-W/2)/W*.95,(gy-H*.48)/H)-.28)/.45,0,1)**1.5)[...,None]
BX=[151,152,153,154,155,156,157,160,165,170,178,186,190,193,194,195,196,197,198]; BH=[1.05,.93,.80,.72,.66,.62,.57,.47,.40,.35,.345,.41,.47,.57,.62,.68,.76,.86,1.05]
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n)
    if k not in R:
        for o in list(R):
            if abs(o-k)>1 and S[o][1]!='cab1': del R[o]
        R[k]=prep(k)
    x=render(k,n)
    if 250<=n<263: x=fly(x,n)
    return grade(x,n)
def grade(x,n):
    y=np.clip(x/255,0,1); l=(y@np.float32([.11,.59,.3]))[...,None]; y=l+(y-l)*1.10; y=np.clip(y,0,1); y=y*.45+.55*y*y*(3-2*y)                 # punchy, slightly matte
    y+=(1-l)**2*np.float32([.030,.018,-.012])+l*l*np.float32([-.035,0,.02]); y=.018+y*.965; x=y*255*VIG
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-200,0),(270,480),interpolation=3),(0,0),7); x+=cv2.resize(hi,(W,H))*.35
    x+=np.random.default_rng(n).normal(0,3.2,(H,W,1))
    if 151<=n<=198: h=np.interp(n,BX,BH)*H/2; x*=np.clip((h-np.abs(gy-H*.475))/10+.5,0,1)[...,None]
    return np.clip(x,0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        with Pool(4) as p: fs=p.map(frame,[int(v) for v in sys.argv[2].split(',')],chunksize=3)
        fs=[cv2.putText(cv2.resize(f,(216,384),interpolation=3),v,(4,16),0,.5,(0,255,255),1) for f,v in zip(fs,sys.argv[2].split(','))]
        while len(fs)%9: fs.append(fs[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+9]) for i in range(0,len(fs),9)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','clips/ref.mp4','-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-t',str(N/30),'-c:v','libx264','-crf','18','-preset','fast','-maxrate','24M','-bufsize','48M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(N),chunksize=8): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
