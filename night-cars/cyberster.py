"""Black convertible reel, all from one moving clip. cyber_prep.py first. python3 cyberster.py out.mp4 | test 0,10,... (frame numbers)"""
import sys,subprocess,numpy as np,cv2
from multiprocessing import Pool
import edit as E
from mini import words
W,H=E.W,E.H; N=352; X=750; I_,A_,B_=[np.load(f'cy_{c}.npy',mmap_mode='r') for c in 'IAB']; FL=np.load('cy_flow.npy',mmap_mode='r'); w=I_.shape[2]
# paths of the details in the clip: clip frame, x, y (of 544x960)
RW=[(10,53,327),(20,108,336),(30,214,301),(40,206,329),(50,103,348),(60,119,420),(70,172,446),(80,269,475),(96,462,589)]; FW=[(80,20,300),(96,84,333)]
CAR=[(8,190,290),(20,260,270),(30,320,225),(40,310,245),(50,262,265),(60,272,320),(70,290,330),(80,290,350),(97,300,380)]
LOGO=[(40,470,190),(50,385,205),(60,430,258),(70,470,290)]; LAMP=[(40,300,240),(50,270,280),(60,290,350),(70,370,380)]; MIR=[(70,20,215),(80,95,225),(96,185,245)]
# start, path, first and last clip frame, width shown, key height, whip direction
S=[(0,CAR,28,38,.95,.50,1),(21,RW,50,66,.56,.53,1),(52,LOGO,50,57,.46,.48,-1),(67,RW,82,96,.55,.52,1),(82,CAR,56,97,.97,.49,-1),(113,LAMP,54,62,.50,.50,1),(128,MIR,82,96,.56,.47,-1),(143,CAR,38,48,.90,.49,1),
(157,RW,89,96,.60,.475,1),(165,LOGO,51,53,.40,.475,1),(168,LAMP,56,59,.50,.475,-1),(172,MIR,92,95,.45,.475,1),(176,RW,60,62,.42,.475,1),(179,CAR,42,49,1.,.475,1),(187,CAR,52,70,.95,.50,-1),
(201,CAR,29,42,.99,.54,1),(263,CAR,29,97,.99,.50,-1),(294,RW,66,75,.50,.52,1),(306,RW,82,97,.52,.52,1),(322,CAR,44,58,.95,.50,1),(N,)]
E.S=[(s[0],'cy',0,0,0,s[6]) if len(s)>1 else s for s in S]; E.R={}
BASE=632; TX=words('CYBERSTER','MG',BASE)
def title(x,n):                                          # the name rises from behind the roof on the beat
    if n<216: return x
    a=0
    for j in range(6):
        u=np.clip((n+(j-2.5)/6*.7-216)/11,0,1); e=1-(1-u)**3*(1-1.6*u); z=1+.0005*(n-216); a=a+cv2.warpAffine(TX,np.float32([[z,0,W/2*(1-z)],[0,z,BASE*(1-z)+(1-e)*460]]),(W,H))/6
    a=a*.97*np.clip((BASE+70-np.arange(H,dtype=np.float32))/50,0,1)[:,None]   # never show beside the car body
    return x*(1-a)+240*a
def src(k,t):
    s=S[k]; L=S[k+1][0]-1-s[0]; u=np.clip((t-s[0])/L,0,1)
    if s[0] in(82,263): u=u+.11*np.sin(2*np.pi*u)          # quick, slow, quick
    return s[2]+(s[3]-s[2])*u
def layers(f):                                           # true in-between frames for slow motion
    if f>=66: f=round(f)                                 # wheel turns too fast here to blend, use real frames
    i=int(min(f,len(I_)-2)); r=float(f-i)
    if r<.04 or r>.96: j=i+(r>.5); return [np.asarray(Z[j],np.float32) for Z in(I_,A_,B_)]
    h=I_.shape[1]; g=np.zeros((h//8,w//8,2),np.float32); fl=cv2.resize(np.asarray(FL[i]),(w//8,(h-X)//8)); g[h//8-fl.shape[0]:]=fl; g=cv2.resize(g,(w,h)); y,x=np.mgrid[0:h,0:w].astype(np.float32); o=[]
    for Z in(I_,A_,B_): a=cv2.remap(np.asarray(Z[i],np.float32),x-r*g[...,0],y-r*g[...,1],1,borderMode=1); b=cv2.remap(np.asarray(Z[i+1],np.float32),x+(1-r)*g[...,0],y+(1-r)*g[...,1],1,borderMode=1); o.append(a*(1-r)+b*r)
    return o
def crop(k,t):
    s=S[k]; P=np.float32(s[1]); f=src(k,t); q=[sum(np.interp(f+d,P[:,0],P[:,c]) for d in(-3,0,3))/3*2.5 for c in(1,2)]; sc=W/(s[4]*w); ox=np.clip(W/2-q[0]*sc,W-w*sc,0); oy=np.clip(s[5]*H-(X+q[1])*sc,H-I_.shape[1]*sc,0); return np.float64([[sc,0,ox+260],[0,sc,oy+260],[0,0,1]])
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n); s=S[k]; I,A,B=layers(src(k,n)); A=A/255; E.R[k]=(0,0,0,s[5]*H+(430 if s[1] is CAR else 300)); C=crop(k,n)
    mv=lambda t,c:np.vstack([E.M(k,t,c),[0,0,1]])@C; d=np.abs(mv(n+.35,0)-mv(n-.35,0)); q=int(np.clip((d[0,2]+d[1,2]+d[0,0]*w*.5+d[0,1]*1500)/7,1,15)); lo,hi=s[0]-.35,S[k+1][0]-.65
    T=[float(np.clip(n-.35+.7*(j+.5)/q if q>1 else n,lo,hi)) for j in range(q)]; x=sum(cv2.warpAffine(B,mv(t,0)[:2],(W,H),flags=1,borderMode=cv2.BORDER_REFLECT_101) for t in T)/q
    if s[0]==201: x=title(x,n)
    c=a=0
    for t in T: m=mv(t,1)[:2]; v=cv2.warpAffine(A,m,(W,H),borderMode=cv2.BORDER_REPLICATE); c=c+cv2.warpAffine(I,m,(W,H),borderMode=cv2.BORDER_REPLICATE)*v; a=a+v
    x=x*(1-a/q)+c/q; x=255*(np.clip(x,0,255)/255)**float(np.interp(src(k,n),[70,86],[.80,.64]))
    return E.grade(np.repeat(np.float32(x)[...,None],3,2),n)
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
