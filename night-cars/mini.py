"""Green Mini reel from two photos and one clip. select_shots.py and 'fuse_live.py 105446 live_mini.npy 68' first. python3 mini.py out.mp4 | test 0,10,... (frame numbers)"""
import sys,subprocess,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
import edit as E
W,H=E.W,E.H; N=352; L=np.load('live_mini.npy',mmap_mode='r'); X=900
# start, picture, key point (one, or start and end of a pan), width shown, key height on screen, whip direction, first clip frame
FW=(.625,.84); RW=(.125,.68); HL=(.90,.485)
S=[(0,'badge',(.47,.65),.72,.50,1),(21,'mini',[(.21,.5),(.79,.5)],.42,.50,1),(52,'mini',FW,.35,.64,-1),(67,'live',(.29,.5),.5625,.50,1,0),(82,'mini',[(.93,.49),(.84,.50)],.34,.48,-1),(113,'live',(.27,.5),.52,.50,1,48),(128,'mini',RW,.27,.50,-1),(143,'mini',[(.31,.36),(.36,.36)],.38,.47,-1),
(157,'live',(.5,.36),1.,.475,1,1),(165,'badge',(.47,.65),.50,.475,1),(168,'mini',HL,.30,.475,1),(172,'mini',(.625,.82),.36,.475,1),(176,'mini',(.29,.36),.30,.475,1),(179,'live',(.42,.46),.84,.475,1,52),(187,'mini',[(.62,.5),(.34,.5)],.55,.50,1),
(201,'mini',(.5,.5),1.,.52,1),(263,'mini',[(.80,.5),(.28,.5)],.40,.50,-1),(294,'mini',FW,.31,.64,1),(306,'mini',HL,.32,.50,1),(322,'badge',(.47,.65),.70,.50,1),(N,)]
E.S=S; E.R={}
def words(t,sub,base):
    f=lambda s:ImageFont.truetype('../car-edit/fonts/Anton-Regular.ttf',s); im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); s=int(200*980/d.textlength(t,font=f(200))); a=d.textbbox((0,0),t,font=f(s)); d.text(((W-a[2]-a[0])/2,base-a[3]),t,font=f(s),fill=255); g=f(84); w=sum(d.textlength(c,font=g)+34 for c in sub)-34; x=(W-w)/2; top=base-(a[3]-a[1]); b=d.textbbox((0,0),sub,font=g)
    for c in sub: d.text((x,top-34-b[3]),c,font=g,fill=255); x+=d.textlength(c,font=g)+34
    return np.array(im,np.float32)/255
BASE=672; TX=words('COUNTRYMAN','MINI',BASE)
def title(x,n):                                          # the name rises from behind the roof on the beat
    if n<216: return x
    a=0
    for j in range(6):
        u=np.clip((n+(j-2.5)/6*.7-216)/11,0,1); e=1-(1-u)**3*(1-1.6*u); z=1+.0005*(n-216); a=a+cv2.warpAffine(TX,np.float32([[z,0,W/2*(1-z)],[0,z,BASE*(1-z)+(1-e)*420]]),(W,H))/6
    a=a[...,None]*.96; return x*(1-a)+np.float32([214,228,236])*a
def tone(I,g):
    I=np.clip(I+.55*(I-cv2.GaussianBlur(I,(0,0),2.2))+.20*(I-cv2.GaussianBlur(I,(0,0),24)),0,255); return 255*(I/255)**g
def pic(n):
    im,a=E.load(n); I=tone(im,.86 if n=='mini' else 1.); h,w=I.shape[:2]
    m=(cv2.dilate(cv2.resize(a,(w//8,h//8),interpolation=3),np.ones((7,7)))>.06).astype(np.uint8); B=I
    if m.any(): b=cv2.resize(I,(w//8,h//8),interpolation=3).astype(np.uint8); fl=cv2.GaussianBlur(cv2.inpaint(b,m,5,cv2.INPAINT_TELEA),(0,0),1.2); q=cv2.resize(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2),(w,h))[...,None]; B=I*(1-q)+cv2.resize(fl,(w,h),interpolation=cv2.INTER_CUBIC)*q
    if n!='mini': return I,a[...,None],B,0
    y=np.arange(-X,h+X,dtype=np.float32); up=np.clip(-y/520,0,1); dn=np.clip((y-h+70)/190,0,1); fade=((1-up)**1.3*(1-dn)**1.5)[:,None,None]   # the photo is wide: let sky and ground fall into the dark
    def grow(Z):
        Z=cv2.copyMakeBorder(Z,X,X,0,0,cv2.BORDER_REFLECT_101); s=cv2.resize(cv2.GaussianBlur(cv2.resize(Z,None,fx=.125,fy=.125,interpolation=3),(0,0),5),(w,h+2*X)); k=np.clip(np.maximum(-y,y-h)/60,0,1)[:,None,None]; return (Z*(1-k)+s*k)*fade
    return grow(I),cv2.copyMakeBorder(a,X,X,0,0,cv2.BORDER_REPLICATE)[...,None]*(y>=0)[:,None,None],grow(B),X
C={}
def get(k,n):
    s=S[k]
    if s[1]=='live':
        I=tone(np.asarray(L[int(s[6]+n-s[0])]).astype(np.float32),.80); return I,None,I,0
    if s[1] not in C: C[s[1]]=pic(s[1])
    return C[s[1]]
def crop(k,t,sh):                                        # picture -> screen
    s=S[k]; I,_,_,x0=get(k,int(t+.5) if s[1]!='live' else s[0]); h,w=I.shape[0]-2*x0,I.shape[1]; u=np.clip((t-s[0])/(S[k+1][0]-1-s[0]),0,1); u=u*u*(3-2*u); p=np.array(s[2],float); p=p[0]*(1-u)+p[1]*u if p.ndim>1 else p
    sc=W/(s[3]*w); ox=np.clip(W/2-p[0]*w*sc,W-w*sc,0); oy=s[4]*H-p[1]*h*sc
    if not x0 and h*sc>=H: oy=np.clip(oy,H-h*sc,0)
    return np.float64([[sc,0,ox+260],[0,sc,oy-x0*sc+260],[0,0,1]])
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n); I,A,B,x0=get(k,n); s=S[k]; py=s[4]*H; E.R[k]=(0,0,0,1300. if s[0]==201 else min(py+300,1500))
    mv=lambda t,c:np.vstack([E.M(k,t,c),[0,0,1]])@crop(k,t,x0); d=np.abs(mv(n+.35,0)-mv(n-.35,0)); q=int(np.clip((d[0,2]+d[1,2]+d[0,0]*B.shape[1]*.5+d[0,1]*B.shape[0]*.5)/7,1,15)); x=0; bm=cv2.BORDER_REFLECT_101
    T=[n-.35+.7*(j+.5)/q if q>1 else n for j in range(q)]; T=[float(np.clip(t,s[0]-.35,S[k+1][0]-.65)) for t in T]
    for t in T: x=x+cv2.warpAffine(B,mv(t,0)[:2],(W,H),flags=1,borderMode=bm)
    x=x/q
    if s[0]==201: x=title(x,n)
    if A is not None and A.max()>.1:
        c=0; a=0
        for t in T: m=mv(t,1)[:2]; w=cv2.warpAffine(A.astype(np.float32),m,(W,H),borderMode=cv2.BORDER_REPLICATE)[...,None]; c=c+cv2.warpAffine(I,m,(W,H),borderMode=cv2.BORDER_REPLICATE)*w; a=a+w
        x=x*(1-a/q)+c/q
    return E.grade(np.float32(x),n)
if __name__=='__main__':
    if sys.argv[1]=='test':
        v=sys.argv[2].split(',')
        with Pool(4) as p: g=p.map(frame,[int(a) for a in v],chunksize=3)
        g=[cv2.putText(cv2.resize(f,(216,384),interpolation=3),a,(4,16),0,.5,(0,255,255),1) for f,a in zip(g,v)]
        while len(g)%9: g.append(g[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(g[i:i+9]) for i in range(0,len(g),9)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','clips/ref.mp4','-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-af',f'afade=t=out:st={N/30-.45:.2f}:d=0.45','-t',str(N/30),'-c:v','libx264','-crf','18','-preset','fast','-maxrate','24M','-bufsize','48M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(N),chunksize=8): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
