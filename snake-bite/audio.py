import numpy as np,subprocess,wave
SR=44100;D=33.4;N=int(SR*D);rg=np.random.default_rng(4)
def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
# speaker, cut from, cut to, offset added to get the timeline position (same offsets as VO in scene.html)
V=np.zeros(N)
for f,a,b,o in[('chintu',0,2.48,.1),('papa',0,2.2,3.76),('dadi',0,2.85,6.06),('papa',2.3,4.05,6.96),('dadi',2.95,6.3,8.07),('abhinav',0,3.76,14.94),('dadi',6.35,11.68,12.7),('doctor',0,4.88,25.04),('papa',4.25,7.2,26)]:
    x=load(f);act=np.abs(x)>.03;x=x*(.17/np.sqrt((x[act]**2).mean()));x=np.tanh(x*1.1)/1.1
    s=x[int(a*SR):int(b*SR)].copy();n=int(.02*SR);s[:n]*=np.linspace(0,1,n);s[-n:]*=np.linspace(1,0,n);p=int((a+o)*SR);V[p:p+len(s)]+=s[:N-p]
V*=.8/np.abs(V).max()
def add(b,x,t,g=1):
    i=(int(t*SR)+np.arange(len(x)))%N; np.add.at(b,i,x*g)   # circular => seamless loop
T=lambda d:np.arange(int(SR*d))/SR
def fft_bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F[(f<a)|(f>b)]=0;return np.fft.irfft(F,len(x))
def whoosh(d=.4):
    t=T(d);return fft_bp(rg.normal(size=len(t)),300,5000)*np.sin(np.pi*t/d)**3*.5
def tone(f,d,dec,h=(1,.3,.1)):
    t=T(d);return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-t*dec)*np.minimum(1,t/.004)
def pop():
    t=T(.12);return np.sin(2*np.pi*(300*t+2500*t*t))*np.exp(-t*30)
def buzz(d):  # GSM TDMA: 217 Hz pulse train, gated in bursts
    t=T(d);p=((t*217)%1<.13).astype(float)-.13;g=((t*8)%1<.72).astype(float);x=p*(.35+.65*g);x=fft_bp(x,120,6000);e=np.minimum(1,np.minimum(t/.03,(d-t)/.05));return x*e
M=np.zeros(N);X=np.zeros(N);bt=D/64  # 16 bars exactly
ch=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];hz=lambda m:440*2**((m-69)/12)
for b in range(64):
    c=ch[(b//4)%4]
    if b%2==0:add(M,tone(hz(c[0]-24),.8,4,(1,.5,.2)),b*bt,.5)
    for k in range(2):
        n=c[(b*2+k)%3]+(12 if (b+k)%4==3 else 0);add(M,tone(hz(n),.5,9),(b+k/2)*bt,.2)
    add(M,fft_bp(rg.normal(size=int(.05*SR)),6000,15000)*np.exp(-T(.05)*80),(b+.5)*bt,.25)
    if b%4==0:
        t=T(.25);add(M,np.sin(2*np.pi*(45*t+6*(1-np.exp(-t*30))))*np.exp(-t*14),b*bt,.7)
for t in[2.72,3.85,6.1,7,9.38,11.08,12.45,14.92,19.12,20.68,22.14,23.32,25.02,27.95,30.25]:add(X,whoosh(),t-.2,.42)
add(X,whoosh(1.5),31.8,.4)
for t in[2.85,3.15,6.2,7.15,12.55,15.02,15.4,15.62,15.84,26.8,28.65,31.2]:add(X,pop(),t,.35)
def clunk(f=190,d=.25):
    t=T(d);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.7*t))*np.exp(-t*28)+fft_bp(rg.normal(size=len(t)),800,5000)*np.exp(-t*60)*.7
def thud():
    t=T(.7);return np.sin(2*np.pi*(38*t+4*(1-np.exp(-t*22))))*np.exp(-t*7)+fft_bp(rg.normal(size=len(t)),60,500)*np.exp(-t*12)*2
def noise(d,lo,hi):
    x=fft_bp(rg.normal(size=int(SR*d)),lo,hi);return x/x.std()
def hiss(d):
    t=T(d);return noise(d,3500,12000)*np.minimum(1,t/.06)*np.exp(-t*1.6)*np.minimum(1,(d-t)/.1)
def cricket(d):
    t=T(d);return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>0)*((t*1.7)%1<.45)*np.minimum(1,np.minimum(t/.05,(d-t)/.1))
def wrong():
    y=np.zeros(int(SR*.6));a=tone(170,.2,3,(1,.6,.4,.3));b=tone(125,.35,4,(1,.6,.4,.3));y[:len(a)]+=a;y[int(.18*SR):int(.18*SR)+len(b)]+=b;return y
def right(t0):
    for i,f in enumerate((988,1319)):add(X,tone(f,.5,7),t0+i*.09,.16)
add(X,cricket(2.7),0,.02);add(X,hiss(1.1),.95,.05);add(X,hiss(.8),2.05,.045);add(X,thud(),.15,.45)
for t in(2.95,3.4):add(X,thud(),t,.3)
add(X,thud(),6.2,.6)
t=T(1.3);add(X,np.sin(2*np.pi*(90*t+70*t*t))*np.sin(np.pi*t/1.3)*(1+.4*np.sin(2*np.pi*9*t)),7.2,.16)
for t in(8.75,14.1):add(X,thud(),t,.55);add(X,wrong(),t,.26)
for i in range(3):add(X,clunk(240-i*30,.2),9.5+i*.42,.12)   # rope pulled
for i in range(4):add(X,thud(),12.7+i*.36,.22)               # blood pounding
for i in range(14):add(X,tone(1900 if i%2 else 1400,.04,60),15.9+i*.225,.09)
for i,t in enumerate((16.38,17.3,18.26)):add(X,tone(660,.35,7,(1,.4)),t-.05,.22)
add(X,tone(1320,.6,5,(1,.4)),18.95,.2)
right(19.95);right(21.2)
for i,t in enumerate((22.22,22.38,22.54)):add(X,tone((697,1336,852)[i],.12,3)+tone((1209,941,1336)[i],.12,3),t,.09)
t=T(.45);r=(np.sin(2*np.pi*440*t)+np.sin(2*np.pi*480*t))*np.minimum(1,np.minimum(t/.03,(.45-t)/.05));add(X,r,22.8,.05)
t=T(1.7);f=780+230*np.sign(np.sin(2*np.pi*1.7*t));add(X,np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,np.minimum(t/.3,(1.7-t)/.5)),23.35,.075)
for i,f in enumerate((784,988,1175,1568)):add(X,tone(f,.8,5),26.85+i*.06,.12)
for i,f in enumerate((659,784,1047,1319)):add(X,tone(f,.7,6),28.65+i*.09,.12)
for i in range(10):add(X,tone(1047*2**(((0,4,7,11,14)[i%5])/12),.7,5),31.2+i*.08,.04)
amb=fft_bp(rg.normal(size=N),60,500);amb/=amb.std()
env=np.convolve(np.r_[V[-4000:],np.abs(V),V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5
duck=1-.45*np.clip(env/.08,0,1)
mix=V+M*.16*duck+X*.75+amb*.006
mix=np.tanh(mix*1.25)/1.25
wv=lambda n,x:(lambda w:(w.setnchannels(1),w.setsampwidth(2),w.setframerate(SR),w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()),w.close()))(wave.open(n,'wb'))
wv('mix.wav',mix)
