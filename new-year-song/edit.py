"""New Year 2027 reel cut to the song in the user's own clip (89 BPM, drop at 5.93 s). node text.js; python3 edit.py out.mp4 [story|long] | test 0,1.5,.. [story]   Photos and clips go in src/ (not in git)."""
import sys,subprocess,glob,os,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); W,H,FPS,N=1080,1920,30,513; A='../ahmedabad-fun/'; P=.6742; b=lambda k:6.27+k*P
def fit(i): h,w=i.shape[:2]; s=max(W/w,H/h); return cv2.resize(i,(max(W,round(w*s)),max(H,round(h*s))),interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)
def clip(f,a,e,rot=None):
    c=cv2.VideoCapture(f); r=c.get(5); L=[]; n=0
    while n<e*r:
        ok,i=c.read()
        if not ok: break
        if n>=a*r: L.append(i if rot is None else cv2.rotate(i,rot))
        n+=1
    return L
def soft(i,x0,y0,x1,y1): i=i.copy(); c=i[y0:y1,x0:x1]; m=np.zeros(i.shape[:2],np.float32); m[y0+6:y1-6,x0+6:x1-6]=1; m=cv2.GaussianBlur(m,(0,0),4)[...,None]; g=i.copy(); g[y0:y1,x0:x1]=c.mean((0,1)); g=cv2.GaussianBlur(g,(0,0),9); return (i*(1-m)+g*m).astype(np.uint8)
R=lambda f:cv2.imread('src/'+f)
PH={k:R(k+'.jpg') for k in('turban','mirror','flowers','lights','rail','glass','river','autumn','palace')}; PH['bmw']=R('bmw.png'); PH['bw']=R('mirrorbw.png')
PH['lc']=soft(R('lc.jpg'),332,685,384,782)[120:1092]; PH['fort']=soft(R('fort.png'),62,850,428,975)                      # number plates hidden
PH={k:fit(v) for k,v in PH.items()}
V={'spin':clip('src/spin.mp4',.55,3.3),'food':clip('src/food.mp4',0,1.5),'shades':clip('src/song.mp4',15.6,16.6),'selfie':clip('src/selfie.mp4',10.6,12),'sip':clip('src/sip.mp4',1.0,2.4,cv2.ROTATE_90_COUNTERCLOCKWISE),'turn':clip(A+'clips/turn60.mp4',.7,1.71)}
TM=np.load(A+'mask/turn.npy')
# start, picture, centre from > to, zoom from > to
S=[(0,'palace',(.5,.55),(.5,.6),1.0,1.14),(2.62,'lights',(.42,.45),(.5,.42),1.0,1.10),(4.33,'autumn',(.5,.5),(.48,.42),1.0,1.14),(5.93,'spin',(.5,.5),(.5,.48),1.0,1.10),
(b(2),'turban',(.5,.45),(.5,.42),1.12,1.0),(b(3),'shades',(.5,.5),(.5,.5),1.0,1.08),(b(4),'bmw',(.42,.5),(.5,.52),1.0,1.10),(b(5),'lc',(.36,.5),(.60,.5),1.0,1.05),(b(6),'fort',(.32,.5),(.52,.5),1.0,1.05),
(b(7),'food',(.5,.5),(.5,.5),1.0,1.08),(b(8),'flowers',(.5,.36),(.5,.33),1.15,1.28),(b(9),'river',(.5,.5),(.5,.5),1.0,1.10),(b(10),'mirror',(.30,.55),(.30,.55),1.05,1.1),(b(10.5),'bw',(.42,.5),(.42,.5),1.0,1.05),(b(11),'sip',(.5,.5),(.5,.5),1.0,1.05),(b(11.5),'selfie',(.5,.5),(.5,.5),1.0,1.05),
(b(12),'rail',(.5,.45),(.5,.42),1.05,1.12),(b(12.5),'glass',(.5,.45),(.5,.45),1.0,1.06),(b(13),'turn',(.6,.4),(.6,.38),1.0,1.10),(17.2,)]
T=[('i1',.3,2.4,0),('i2',2.95,4.15,0),('i3',4.6,5.85,0),('hello',5.97,b(2)-.02,1),('m1',b(2)+.02,b(4)-.02,1),('m2',b(4)+.02,b(7)-.02,1),('m3',b(7)+.02,b(10)-.02,1),('m4',b(10)+.02,b(13)-.02,1)]
O=0
if 'story' in sys.argv:                                                            # 14.9 s: starts on the first sung word, ends one bar beat earlier
    O=35/FPS; N=447; D={s[0 if len(s)==1 else 1]:s for s in S}
    S=[(O,'palace',(.5,.55),(.5,.6),1.0,1.12),(2.95,)+D['lights'][1:],(4.45,)+D['autumn'][1:]]+[s for s in S[3:12]]+[(b(10),)+D['mirror'][1:],(b(10.5),)+D['bw'][1:],(b(11),)+D['rail'][1:],(b(11.5),)+D['glass'][1:],(b(12),)+D['turn'][1:],(O+N/FPS+.01,)]
    T=[('i1s',O-.35,2.85,0),('i2',3.1,4.35,0),('i3',4.6,5.85,0)]+T[3:7]+[('m4',b(10)+.02,b(12)-.02,1)]
if 'long' in sys.argv:                                                             # 22.5 s: eight beats of the song repeat (long.wav), room for the second batch
    N=674; D={s[1]:s for s in S if len(s)>1}; c=(.5,.5); w=R('audi.jpg'); w=soft(w,*[round(v*w.shape[1]/1333) for v in(436,1300,786,1420)]); p=R('purple.jpg'); q=p.shape[1]/1080
    E={'palm':R('palm.jpg'),'sepia':R('sepia.webp'),'purple':soft(p,*[round(v*q) for v in(632,1190,735,1500)]),'kcar':R('kcar.jpg'),'drive':R('drive.jpg'),'audi':w,'three':R('three.jpg'),'duo':R('duo.jpg'),'thumbs':R('thumbs.jpg')[345:1412],'four':R('four.jpg'),'raas':R('raas.jpg')[160:862,167:562],'award':R('award.jpg'),'awards':R('awards.jpg'),'mono':R('mono.jpg')}
    for k in('purple','kcar'): E[k]=(255*(E[k]/255.)**.72).astype(np.uint8)                       # lift the two darkest photos a little
    PH.update({k:fit(v) for k,v in E.items()}); V['street']=clip('src/street.mp4',1.9,3.1); V['scarf']=clip('src/scarf.mp4',1.9,3.6)
    X={'palm':((.42,.62),(.46,.60),1.12,1.0),'scarf':(c,c,1.0,1.06),'sepia':((.45,.42),(.45,.40),1.05,1.12),'purple':((.45,.45),(.5,.42),1.0,1.06),'kcar':((.42,.55),(.46,.52),1.0,1.06),'drive':((.62,.5),(.55,.5),1.0,1.08),'audi':((.5,.55),(.6,.5),1.0,1.10),
       'street':(c,c,1.0,1.05),'three':((.51,.6),(.51,.58),1.0,1.0),'duo':((.53,.5),(.53,.5),1.0,1.04),'thumbs':((.43,.5),(.43,.5),1.0,1.0),'four':((.46,.5),(.47,.5),1.0,1.0),'raas':((.5,.5),(.5,.48),1.0,1.05),'award':((.5,.45),(.5,.43),1.0,1.06),'awards':((.5,.30),(.5,.28),1.0,1.05),'mono':(c,c,1.0,1.05)}
    Q=[(2,'turban'),(3,'palm'),(4,'scarf'),(5.5,'sepia'),(6,'bmw'),(7,'purple'),(7.5,'kcar'),(8,'drive'),(9,'audi'),(10,'lc'),(10.5,'fort'),(11,'street'),(12,'food'),(12.5,'river'),(13,'three'),(14,'duo'),(14.5,'thumbs'),(15,'four'),(16,'raas'),(16.5,'flowers'),(17,'award'),(17.5,'awards'),(18,'mirror'),(18.5,'bw'),(19,'mono'),(19.5,'rail'),(20,'glass'),(20.5,'shades'),(21,'turn')]
    S=S[:4]+[(b(k),n)+(X[n] if n in X else D[n][2:]) for k,n in Q]+[(N/FPS+.1,)]
    T=T[:4]+[(m,b(u)+.02,b(v)-.02,1) for m,u,v in(('m1',2,6),('m2',6,11),('m3',11,17),('m5',17,18),('m4',18,21))]
PN={os.path.basename(f)[:-4]:cv2.imread(f,-1).astype(np.float32) for f in glob.glob('png/*.png')}
sm=lambda u:(lambda v:v*v*(3-2*v))(min(max(u,0.),1.))
def over(x,k,o=1,s=1.,dy=0,cy=600):
    p=PN[k]
    if s!=1 or dy: p=cv2.warpAffine(p,np.float32([[s,0,W/2*(1-s)],[0,s,cy*(1-s)+dy]]),(W,H))
    m=p[...,3:]/255*o; return x*(1-m)+p[...,:3]*m
def shot(i,t,blur=True):
    a,k,c0,c1,z0,z1=S[i]; L=S[i+1][0]-a; d=max(t-a,0); u=min(d/L,1); m=None
    if k in V:
        F=V[k]; q=u*.999 if k!='turn' else 1-(1-min(d/(1.5 if not O else 1.2),1))**1.7; j=q*(len(F)-1); n=int(j); f=j-n; x=F[n] if n+1>=len(F) else cv2.addWeighted(F[n],1-f,F[n+1],f,0)
        if k=='turn': m=cv2.resize(TM[min(42+round(j),len(TM)-1)],(W,H),interpolation=2)
        x=fit(x)
        if k=='selfie': x=cv2.convertScaleAbs(x,alpha=1.6)
    else: x=PH[k]
    z=z0+(z1-z0)*u
    if i>=3: z*=1+.10*np.exp(-d/.07)
    h,w=x.shape[:2]; hw,hh=W/2/z,H/2/z; cx=np.clip((c0[0]+(c1[0]-c0[0])*u)*w,hw,w-hw); cy=np.clip((c0[1]+(c1[1]-c0[1])*u)*h,hh,h-hh); M=np.float32([[z,0,W/2-z*cx],[0,z,H/2-z*cy]])
    x=cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    if i>=3 and d<.1:                                                              # a quick camera whip right after each cut
        l=int(150*(1-d/.1))|1; x=cv2.blur(x,(l,1) if i%2 else (1,l))
    return x,(None if m is None else np.clip((cv2.warpAffine(m,M,(W,H)).astype(np.float32)-110)/70,0,1)[...,None])
yy=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; LOW=1-.45*np.exp(-((yy-.74)/.12)**2); TOP=1-.40*np.clip((.40-yy)/.3,0,1)
def frame(n):
    t=O+n/FPS; i=max(j for j in range(len(S)-1) if S[j][0]<=t+1/60); x,m=shot(i,t)
    if i in(1,2) and t-S[i][0]<.45: o=sm((t-S[i][0])/.45); x=shot(i-1,t)[0]*(1-o)+x*o
    raw=x; x=x*(TOP if i in(0,len(S)-2) else LOW)
    for k,a,e,fast in T:
        if a<=t<e:
            if fast: x=over(x,k,sm((t-a)/.12),1+.10*np.exp(-(t-a)/.08),0,1400)
            else: x=over(x,k,sm((t-a)/.45)*(1-sm((t-e+.25)/.25)),1,22*(1-sm((t-a)/.45)))
    if i==len(S)-2:
        d=t-S[i][0]; x=over(x,'end2',sm((d-.34)/.12),1+.12*np.exp(-max(d-.34,0)/.09),0,600)
        x=x*(1-m)+raw*m; x=over(x,'end1',sm((d-.02)/.15))
        if 'name' in PN: o=sm((d-.45)/.25); x=over(x*(1-(1-LOW)*o),'name',o,1,18*(1-o))
    return np.clip(x+np.random.default_rng(n).normal(0,1.5,(H,W,1)),0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        with Pool(4) as p: f=p.map(frame,[int(float(a)*30+.01) for a in sys.argv[2].split(',')])
        f=[cv2.resize(i,(270,480),interpolation=cv2.INTER_AREA) for i in f]; f+=[f[0]*0]*(-len(f)%8); cv2.imwrite('test.png',np.vstack([np.hstack(f[i:i+8]) for i in range(0,len(f),8)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','story.wav' if O else 'long.wav' if N>600 else 'song.wav','-map','0:v','-map','1:a','-t',str(N/FPS),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','fast','-maxrate','20M','-bufsize','40M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as q:
            for f in q.imap(frame,range(N),chunksize=6): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
