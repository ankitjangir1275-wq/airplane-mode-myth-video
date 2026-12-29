"""New Year reel: he looks back at 2026, 3-2-1, and turns round into 2027. python3 edit.py out.mp4 | test 0,1.5,..
Uses the renderer and clips of ../ahmedabad-fun, plus shots of the finished car reels (plates already hidden) and the stadium."""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE+'/../ahmedabad-fun')
src=open('edit.py').read().split("\nLY=")[0]
def rep(a,b):
    global src
    assert src.count(a)==1,a; src=src.replace(a,b)
i=src.index("S=[(0,"); j=src.index("\nGAIN="); src=src[:i]+"""S=[(0,'104347',0,0,(.42,.5),(1.0,1.12),(1,0,0)),
(2,'104362',2.35,1,(.5,.45),(1.0,1.1),(1.6,0,0)),(2.65,'104221',4.35,1.3,(.5,.55),(1.12,1.04),(1,.7,0)),(3.3,'104299',0,0,(.45,.55),(1.35,1.15),(1.6,0,0)),
(3.95,'merc',0,.55,(.5,.5),(1.12,1.0),(1.7,0,0)),(4.8,'104284',0,0,(.55,.58),(1.0,1.25),(1,.7,0)),(5.45,'104353',.2,1,(.5,.45),(1.05,1.2),(1,0,-.7)),
(5.95,'stad',.3,1,(.5,.42),(1.0,1.08),(1.6,0,0)),(6.5,'mini',0,.9,(.5,.5),(1.0,1.06),(1,-.7,0)),(6.95,'104317',0,0,(.55,.42),(1.05,1.3),(1,0,.7)),(7.45,'104281',0,0,(.72,.66),(1.15,1.35),(1,.7,0)),
(8,'turn60',0,.5,(.5,.5),(1.0,1.1),(1,0,0)),(10,'turn60',1.0,.48,(.55,.5),(1.08,1.18),(1.5,0,0)),
(12,'104326',0,0,(.40,.45),(1.05,1.25),(1.6,0,0)),(12.5,'104335',6.85,.9,(.5,.5),(1.0,1.05),(1,.8,0)),(13,'merc2',0,1,(.5,.5),(1.0,1.06),(1.6,0,0)),(13.5,'104365',.2,1.2,(.4,.6),(1.05,1.25),(1,-.7,0)),
(14,'104359',0,0,(.5,.5),(1.0,1.1),(1.6,0,0)),(14.5,'104308',.7,1.2,(.5,.4),(1.1,1.3),(1,0,-.7)),(15,'104290',0,0,(.36,.5),(1.0,1.12),(1,.7,0)),(15.5,'104293',0,0,(.42,.5),(1.2,1.35),(1,0,.7)),
(16,'104159',0,0,(.49,.60),(1.0,1.10),(1.5,0,0)),(30,)]
X={'merc':('../night-cars/red-mercedes.mp4',.15,.48),'merc2':('../night-cars/red-mercedes.mp4',.85,.65),'mini':('../night-cars/green-mini.mp4',1.45,.42)}"""+src[j:]
rep("N=1080,1920,30,768; DROP=16","N=1080,1920,30,540; DROP=10"); rep("25.6)-s0","18)-s0"); rep("t<24.4: zz","t<16: zz")
rep("def load(c):","""def load(c):
    if c=='stad': return list(np.load('../stadium/work/a.npy')[:90])
    if c in X: f,a,d=X[c]; return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-i',f,'-t',str(d),'-vf','fps=60','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout,np.uint8).reshape(-1,1920,1080,3)""")
rep("im=grade(SRC[c][i],c)","im=SRC[c][i] if c in X else grade(SRC[c][i],c)")
rep("drop=k==15","drop=k in(0,12)"); rep("glob.glob('png/*.png')","glob.glob('../new-year/png/*.png')"); rep("cv2.imread(f,-1).astype(np.float32) for","cv2.imread(f,-1).astype(np.float32) for")
rep("f[4:-4]","os.path.basename(f)[:-4]"); rep("q=t-DROP; x=over(x*(.72),'big',1,pop(q)*(1+.05*u),0,560)","x=over(x*(.8),'y27' if k else 'y26',1,(1-.16*np.exp(-(t-DROP)/.05) if k else 1)*(1+.05*u),0,600)")
MUTE='nosong' in sys.argv      # no song: plain captions, no sound track
exec(src); os.chdir(HERE); LY=json.load(open('lyrics.json')); SONG=[(0,7.98),(21.98,32)]   # join just before the beat, so the cut drum hit is not heard
def frame(n):
    t=n/FPS; k=max(i for i in range(len(S)-1) if S[i][0]<=t+1e-6); x=pic(k,t); s=S[k][0]
    if k and t-s<.1 and k!=11: q=int(14*(1-(t-s)/.1)); x[...,2]=np.roll(x[...,2],q,1); x[...,0]=np.roll(x[...,0],-q,1)
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-190,0),(270,480),interpolation=cv2.INTER_AREA),(0,0),9); x+=cv2.resize(hi,(W,H))*.55
    if 8<=t<10: x*=1-.55*min((t-8)/.3,1)
    x=x*(1-.36*min((t-16)/.25,1)) if t>=16 else x*(1-LOW)
    x*=VIG
    for a,c in((8.5,'c3'),(9,'c2'),(9.5,'c1')):
        if a<=t<a+.5: x=over(x,c,1 if t<a+.42 else (a+.5-t)/.08,pop(t-a)*(1+.12*(t-a)),0,920)
    if t<8:
        for i,l in enumerate(LY):
            a=l['w'][0][1]
            if a-.03<=t<l['end']+.02: j=max([q for q,w in enumerate(l['w']) if w[1]<=t+.02] or [0]); d=max(t-l['w'][j][1],0)
            if a-.03<=t<l['end']+.02 and MUTE: x=over(x,f'l{i}_{len(l["w"])}',1,1+(pop(t-a)-1)*(.6 if i else 0),0,1430)
            elif a-.03<=t<l['end']+.02: x=over(x,f'l{i}_{j}',1,1+(pop(d)-1)*((.6 if i else 0) if j==0 else .25),0,1430)
    if 10<=t<12: x=over(x,'h1',1,pop(t-10),0,1480)
    if 12<=t<16: x=over(x,'h2',1,1+(pop((t-12)%1)-1)*.6,0,1480)
    if t>=16: x=over(x,'e1',1,pop(t-16),0,500)
    if t>=16.4: x=over(x,'e2',1,pop(t-16.4),0,1480)
    if 0<=t-DROP<.12: x+=45*(1-(t-DROP)/.12)
    return np.clip(x+np.random.default_rng(n).normal(0,2.2,(H,W,1)),0,255).astype(np.uint8)
def sound(o):
    r=48000; a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','song.mp3','-ac','2','-ar',str(r),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    f=480; w=np.linspace(0,1,f)[:,None]; (a0,b0),(a1,b1)=SONG; p=a[int(a0*r):round(b0*r)+f]; q=a[round(a1*r):int(b1*r)].copy(); q[:f]=q[:f]*w+p[-f:]*(1-w); x=np.concatenate([p[:-f],q]); x[-2400:]*=np.linspace(1,0,2400)[:,None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(r),'-ac','2','-i','-','-af','volume=-2dB,alimiter=limit=.8:level=0','-ar',str(r),o],input=x.astype(np.float32).tobytes(),check=True)
if sys.argv[1]=='test':
    v=sys.argv[2].split(',')
    with Pool(4) as p: fs=p.map(frame,[int(float(a)*30+.01) for a in v],chunksize=2)
    fs=[cv2.resize(f,(216,384),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%11: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+11]) for i in range(0,len(fs),11)]))
elif sys.argv[1]=='sound': sound(sys.argv[2])
else:
    sound('mix.wav'); p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',*([] if MUTE else ['-i','mix.wav','-map','0:v','-map','1:a']),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-t','18','-c:v','libx264','-crf','18','-preset','fast','-maxrate','20M','-bufsize','40M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
