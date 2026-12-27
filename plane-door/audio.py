import numpy as np,subprocess,wave
SR=44100;D=32.8;N=int(SR*D);rg=np.random.default_rng(4)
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
for t in[3.0,5.52,8.74,12.5,16.5,19.1,22.08,24.17,25.62,27.4,28.93,31.52]:add(X,whoosh(),t-.2,.45)
add(X,whoosh(1.3),31.5,.35)
for t in[3.1,7.7,9.15,10.4,11.0,13.75,18.0,19.5,22.1,24.25,27.85]:add(X,pop(),t,.35)
def clunk(f=190,d=.25):
    t=T(d);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.7*t))*np.exp(-t*28)+fft_bp(rg.normal(size=len(t)),800,5000)*np.exp(-t*60)*.7
def thud():
    t=T(.7);return np.sin(2*np.pi*(38*t+4*(1-np.exp(-t*22))))*np.exp(-t*7)+fft_bp(rg.normal(size=len(t)),60,500)*np.exp(-t*12)*2
def trumpet(d=.75):
    t=T(d);f=430+260*np.sin(np.pi*t/d)+18*np.sin(2*np.pi*28*t);p=2*np.pi*np.cumsum(f)/SR
    return fft_bp(np.tanh(2.5*(np.sin(p)+.5*np.sin(2*p)+.3*np.sin(3*p))),300,4000)*np.sin(np.pi*t/d)**.6
def wind(d):
    t=T(d);x=fft_bp(rg.normal(size=len(t)),200,2600);return x/x.std()*(.7+.3*np.sin(2*np.pi*2.3*t))*np.minimum(1,np.minimum(t/.12,(d-t)/.25))
add(X,clunk(),1.85,.45);add(X,clunk(240),1.98,.3)
for i in range(12):add(X,tone(500+i*45,.07,30),3.35+i*.11,.08)
for i in range(7):add(X,clunk(150+20*(i%3),.18),5.95+i*.25,.22)
add(X,tone(150,.5,5,(1,.6,.4,.3)),7.72,.3);add(X,tone(112,.7,4,(1,.6,.4,.3)),7.92,.3)
add(X,wind(3.0),9.2,.022)
for i in range(3):add(X,thud(),12.95+i*.12,.16)
for i in range(10):add(X,tone(300+i*40,.09,24),13.95+i*.09,.13)
add(X,thud(),14.9,.5);add(X,thud(),17.35,.6);add(X,thud(),17.9,.7);add(X,trumpet(),18.15,.13)
t=T(1.0);add(X,np.sin(2*np.pi*(700*t-220*t*t))*np.sin(np.pi*t)**1,20.35,.09)
for i in range(2):add(X,tone((784,622)[i],.5,6),24.3+i*.22,.13)
add(X,clunk(),25.95,.5);add(X,whoosh(.6),26.15,.7);add(X,wind(1.35),26.2,.075)
for i,f in enumerate((784,988,1318)):add(X,tone(f,.6,6),27.9+i*.07,.16)
add(X,clunk(420,.15),29.93,.6);add(X,clunk(620,.1),29.98,.4)
amb=fft_bp(rg.normal(size=N),60,500);amb/=amb.std()
env=np.convolve(np.r_[V[-4000:],np.abs(V),V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5
duck=1-.45*np.clip(env/.08,0,1)
mix=V+M*.16*duck+X*.75+amb*.006
mix=np.tanh(mix*1.25)/1.25
wv=lambda n,x:(lambda w:(w.setnchannels(1),w.setsampwidth(2),w.setframerate(SR),w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()),w.close()))(wave.open(n,'wb'))
wv('mix.wav',mix)
