import numpy as np,subprocess,wave
SR=44100;D=32.2;N=int(SR*D);rg=np.random.default_rng(4)
v=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i','voice.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
V=np.zeros(N);V[:min(N,len(v))]=v[:N];V[len(v)-300:len(v)]*=np.linspace(1,0,300);V*=.8/np.abs(V).max()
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
for t in[3.68,5.6,9.62,12.33,14.5,17.64,19.4,24.26,27.8,30.12]:add(X,whoosh(),t-.2,.45)
add(X,whoosh(1.6),30.5,.4)
for t in[1.15,3.85,5.95,8.15,9.8,10.95,17.75,20.1,20.45,20.8,22.5,25.85,28.45]:add(X,pop(),t,.35)
def clunk(f=190,d=.25):
    t=T(d);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.7*t))*np.exp(-t*28)+fft_bp(rg.normal(size=len(t)),800,5000)*np.exp(-t*60)*.7
def thud():
    t=T(.7);return np.sin(2*np.pi*(38*t+4*(1-np.exp(-t*22))))*np.exp(-t*7)+fft_bp(rg.normal(size=len(t)),60,500)*np.exp(-t*12)*2
def noise(d,lo,hi):
    x=fft_bp(rg.normal(size=int(SR*d)),lo,hi);return x/x.std()
def ping(f=1250,d=1.4):   # sonar-like space ping with echo
    y=np.zeros(int(SR*(d+.9)));p=tone(f,d,4,(1,.15))
    for k in range(3):y[int(k*.3*SR):int(k*.3*SR)+len(p)]+=p*.45**k
    return y
def static(d):
    t=T(d);return noise(d,900,7000)*(.5+.5*(np.sin(2*np.pi*13*t)*np.sin(2*np.pi*5.3*t)>0))*np.minimum(1,np.minimum(t/.05,(d-t)/.1))
for t in(.05,.85,1.65,2.45):add(X,ping(),t,.1)
for i in range(9):add(X,tone(1500,.05,40),1.2+i*.09,.08)
add(X,static(1.1),3.75,.03);add(X,static(2.1),6.1,.028);add(X,ping(900),6.4,.1);add(X,ping(900),7.3,.1)
for i in range(5):add(X,tone(1760,.09,12,(1,.4)),8.2+i*.18,.12)
for i in range(6):add(X,tone(620,.05,40),9.75+i*.19,.08)
t=T(.65);add(X,np.sin(2*np.pi*(350*t+1000*t*t))*np.minimum(1,(.65-t)/.05),10.9,.13);add(X,thud(),11.5,.55)
for i in range(4):add(X,tone(1760,.09,12,(1,.4)),11.5+i*.17,.13)
add(X,thud(),13.2,.45);add(X,tone(988,.5,6),13.22,.12)
def scratch(d):   # pen on paper
    t=T(d);return noise(d,2200,8000)*np.abs(np.sin(2*np.pi*(4.5*t+.6*np.sin(5*t))))**.7*np.minimum(1,np.minimum(t/.03,(d-t)/.05))
add(X,scratch(.5),14.75,.045)
for i in range(4):add(X,scratch(.29),15.5+i*.3125,.055)
add(X,thud(),16.8,.6)
for i,f in enumerate((784,988,1175,1568)):add(X,tone(f,.8,5),16.8+i*.06,.13)
for i,f in enumerate((659,784,1047)):add(X,tone(f,.6,6),17.8+i*.08,.12)
for i in range(4):add(X,ping(760,.8),19.6+i*.75,.09)
add(X,static(.8),21.6,.03)
add(X,tone(150,.5,5,(1,.6,.4,.3)),23.32,.3);add(X,tone(112,.7,4,(1,.6,.4,.3)),23.52,.3)
for i in range(10):add(X,tone(1047*2**(((0,4,7,11,14)[i%5])/12),.9,4),24.4+i*.11,.05)
def bloop(f):
    t=T(.2);return np.sin(2*np.pi*(f*t+90*np.sin(2*np.pi*4*t)/12+f*2*t*t))*np.sin(np.pi*t/.2)
for i,f in enumerate((260,340,240,390,300)):add(X,bloop(f),28.45+i*.19,.2)
amb=fft_bp(rg.normal(size=N),60,500);amb/=amb.std()
env=np.convolve(np.r_[V[-4000:],np.abs(V),V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5
duck=1-.45*np.clip(env/.08,0,1)
mix=V+M*.16*duck+X*.75+amb*.006
mix=np.tanh(mix*1.25)/1.25
wv=lambda n,x:(lambda w:(w.setnchannels(1),w.setsampwidth(2),w.setframerate(SR),w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()),w.close()))(wave.open(n,'wb'))
wv('mix.wav',mix)
