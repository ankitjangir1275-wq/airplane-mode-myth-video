import numpy as np,subprocess,wave
SR=44100;D=36;N=int(SR*D);rg=np.random.default_rng(4)
def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
# speaker, cut from, cut to, offset added to get the timeline position (same offsets as VO in scene.html)
V=np.zeros(N)
for f,a,b,o in[('chintu',0,2.5,0),('abhinav',0,1.95,2.5),('mummy',0,1.98,4.55),('abhinav',2,4.6,4.55),('papa',0,1.5,9.2),('abhinav',4.64,7.95,6.11),('abhinav',8,11.52,6.1),('pinky',0,4.93,17.8),('papa',1.55,2.84,21.15),('pinky',5,10.32,19.01),('mummy',2.45,4.28,27),('chintu',2.55,7.23,28.7)]:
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
for t in[2.47,4.5,6.55,9.15,10.75,14.08,17.76,19.5,22.76,24.05,25.15,26.88,29.45,34.4]:add(X,whoosh(),t-.2,.42)
for t in[2.65,3.05,3.25,3.45,5.65,7.6,9.65,12.7,14.25,17.97,21.28,22.88,24.18,26.98,27.15,28.15,29.63,29.78,29.93,30.08,34.78]:add(X,pop(),t,.35)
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
def sizzle(d):   # hot tawa: hiss + random crackle
    t=T(d);x=noise(d,2500,11000)*(.6+.4*np.sin(2*np.pi*3*t)**2);k=rg.random(len(t))>.9994;cr=np.convolve(k*rg.normal(size=len(t)),np.exp(-T(.012)*500),'same')*9
    return (x+cr)*np.minimum(1,np.minimum(t/.05,(d-t)/.15))
def water(d):
    t=T(d);x=noise(d,350,6500)*(1+.25*np.sin(2*np.pi*7*t))
    return x*np.minimum(1,np.minimum(t/.15,(d-t)/.25))
def ding(t0,g=.12):
    for i,f in enumerate((784,988,1175,1568)):add(X,tone(f,.8,5),t0+i*.06,g)
add(X,sizzle(4.05),34.42,.03)                                 # wraps over the loop point
add(X,hiss(.8),.05,.07);add(X,thud(),.06,.55)
for t in(4.5,9.15):add(X,thud(),t,.3)
add(X,fft_bp(noise(.55,200,1800),200,1800)*np.sin(np.pi*T(.55)/.55),6.5,.05)  # paste squeezed out
for t in(8.15,11.15):add(X,thud(),t,.55);add(X,wrong(),t,.26)
add(X,sizzle(1.4),7.5,.03)
for i in range(6):add(X,noise(.13,1500,7000)*np.sin(np.pi*T(.13)/.13),11.2+i*.24,.035)  # ice rubbed
for i,t in enumerate((12.0,12.3,12.6)):add(X,clunk(900+i*250,.18),t,.12)                 # ice cracks
for i in range(12):add(X,tone(1900 if i%2 else 1400,.04,60),14.4+i*.27,.08)
for t in(15.54,16.34,17.14):add(X,tone(660,.35,7,(1,.4)),t-.05,.22)
ding(17.85);add(X,water(3.3),19.5,.035);right(20.65)
for i in range(6):add(X,tone(2100 if i%2 else 1600,.04,60),21.3+i*.24,.09)
for i in range(16):add(X,tone(2300 if i%2 else 1900,.05,40),22.8+i*.05,.07)              # alarm clock
t=T(.9);add(X,noise(.9,1500,8000)*np.sin(np.pi*t/.9)*(.6+.4*np.sin(2*np.pi*22*t)),25.4,.03);right(26.35)
add(X,tone(220,.4,5,(1,.6,.3)),27.0,.14);right(28.55)
ding(29.6)
for i,f in enumerate((523,494,466,392)):add(X,tone(f,.35,5,(1,.5,.3)),31.3+i*.13,.09)     # sheepish Mummy
t=T(.75);add(X,np.sin(2*np.pi*(300*t+420*t*t))*np.sin(np.pi*t/.75),35.15,.07)              # hand goes back to the tawa
amb=fft_bp(rg.normal(size=N),60,500);amb/=amb.std()
env=np.convolve(np.r_[V[-4000:],np.abs(V),V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5
duck=1-.45*np.clip(env/.08,0,1)
mix=V+M*.16*duck+X*.75+amb*.006
mix=np.tanh(mix*1.25)/1.25
wv=lambda n,x:(lambda w:(w.setnchannels(1),w.setsampwidth(2),w.setframerate(SR),w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()),w.close()))(wave.open(n,'wb'))
wv('mix.wav',mix)
