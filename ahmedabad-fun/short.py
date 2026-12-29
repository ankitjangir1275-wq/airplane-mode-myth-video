"""14 s version: the turn and big AMDAVAD come first, and the end loops into the start. python3 short.py out.mp4 | test 0,1.5,.."""
src=open('edit.py').read().split("\nLY=")[0]
def rep(a,b):
    global src
    assert src.count(a)==1,a; src=src.replace(a,b)
i=src.index("S=[(0,"); j=src.index("\nGAIN="); src=src[:i]+"""S=[(0,'turn60',.66,.6,(.55,.5),(1.08,1.2),(1,0,0)),
(2,'104221',4.35,1,(.5,.5),(1.16,1.06),(1.6,0,0)),(3,'104284',0,0,(.55,.58),(1.0,1.3),(1.6,0,0)),(4,'104293',0,0,(.42,.62),(1.25,1.1),(1,0,.7)),(5,'104317',0,0,(.55,.42),(1.05,1.4),(1,0,.7)),
(6,'104290',0,0,(.36,.5),(1.0,1.12),(1,.7,0)),(7,'104347',0,0,(.42,.5),(1.0,1.12),(1,-.7,0)),(8,'104353',.2,1,(.5,.45),(1.05,1.2),(1.6,0,0)),(9,'104281',0,0,(.72,.66),(1.15,1.4),(1,.7,0)),
(10,'104362',2.35,1,(.5,.45),(1.0,1.1),(1.7,0,0)),(10.5,'104326',0,0,(.40,.45),(1.05,1.2),(1.4,0,0)),(11,'104299',0,0,(.45,.55),(1.35,1.15),(1.7,0,0)),(11.5,'104359',0,0,(.5,.5),(1.0,1.1),(1,.7,0)),
(12,'104159',0,0,(.49,.60),(1.0,1.10),(1.5,0,0)),(30,)]"""+src[j:]
rep("N=1080,1920,30,768; DROP=16","N=1080,1920,30,420; DROP=0"); rep("25.6)-s0","14)-s0"); rep("t<24.4: zz","t<12: zz"); rep("drop=k==15","drop=k==0"); rep("'big',1,pop(q)*(1+.05*u)","'big',1,.97+.05*u-.10*np.exp(-q/.05)")   # first frame doubles as the cover
exec(src)
LY=json.load(open('lyrics.json'))
def frame(n):
    t=n/FPS; k=max(i for i in range(len(S)-1) if S[i][0]<=t+1e-6); x=pic(k,t); s=S[k][0]
    if k and t-s<.1: q=int(16*(1-(t-s)/.1)); x[...,2]=np.roll(x[...,2],q,1); x[...,0]=np.roll(x[...,0],-q,1)
    hi=cv2.GaussianBlur(cv2.resize(np.maximum(x-190,0),(270,480),interpolation=cv2.INTER_AREA),(0,0),9); x+=cv2.resize(hi,(W,H))*.55
    x=x*(1-.34*min((t-12)/.25,1)) if t>=12 else x*(1-LOW)
    x*=VIG
    if t<2: x=over(x,'s_hook',1,1+(pop(t)-1)*.4,0,1450)          # readable from the very first frame
    if t>=12: x=over(x,'e1',1,pop(t-12),0,430)
    if t>=12.3: x=over(x,'s_end',1,pop(t-12.3),0,1500)
    v=t-2                                                        # song time
    if 0<=v<10:
        for i,l in enumerate(LY):
            a=l['w'][0][1]
            if a-.03<=v<l['end']: j=max([q for q,w in enumerate(l['w']) if w[1]<=v+.02] or [0]); d=max(v-l['w'][j][1],0); x=over(x,f'l{i}_{j}',1,1+(pop(d)-1)*(1 if j==0 else .35),0,1420)
    if t<.1: x+=22*(1-t/.1)
    return np.clip(x+np.random.default_rng(n).normal(0,2.2,(H,W,1)),0,255).astype(np.uint8)
def sound(o):                                               # drop bar (16-18 s), then the song from the top; sample-exact joins
    r=48000; a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','song.mp3','-ac','2','-ar',str(r),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    f=480; p=a[16*r:18*r+f].copy(); q=a[:12*r].copy(); w=np.linspace(0,1,f)[:,None]; q[:f]=q[:f]*w+p[-f:]*(1-w); x=np.concatenate([p[:-f],q]); x[-240:]*=np.linspace(1,0,240)[:,None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(r),'-ac','2','-i','-','-af','volume=-2dB,alimiter=limit=.8:level=0','-ar',str(r),o],input=x.astype(np.float32).tobytes(),check=True)
if sys.argv[1]=='test':
    v=sys.argv[2].split(',')
    with Pool(4) as p: fs=p.map(frame,[int(float(a)*30+.01) for a in v],chunksize=1)
    fs=[cv2.resize(f,(270,480),interpolation=cv2.INTER_AREA) for f in fs]
    while len(fs)%9: fs.append(fs[0]*0)
    cv2.imwrite('test.png',np.vstack([np.hstack(fs[i:i+9]) for i in range(0,len(fs),9)]))
elif sys.argv[1]=='sound': sound(sys.argv[2])
else:
    sound('mask/short.wav'); p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','mask/short.wav','-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-t','14','-c:v','libx264','-crf','18','-preset','fast','-maxrate','20M','-bufsize','40M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for f in pool.imap(frame,range(N),chunksize=4): p.stdin.write(f.tobytes())
    p.stdin.close(); sys.exit(p.wait())
