import numpy as np,subprocess,wave
SR=44100;D=33.4;N=int(SR*D);rg=np.random.default_rng(4)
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
for t in[3.7,6.22,9.3,13.45,17.55,21.65,24.84,27.55,31.92]:add(X,whoosh(),t-.2,.5)
add(X,whoosh(1.4),31.95,.35)
for t in[1.0,2.35,2.8,4.9,14.75,27.95,28.7]:add(X,pop(),t,.35)
for i in range(4):add(X,tone(880 if i%2 else 660,.18,8),4.5+i*.33,.13)
t=T(1.9);add(X,np.sin(2*np.pi*(700*t-120*t*t))*np.sin(np.pi*t/1.9)**2,4.1,.06)
for i,f in enumerate((784,988,1318)):add(X,tone(f,.6,6),8.2+i*.07,.16)
for i in range(3):add(X,tone(520,.16,6,(1,.5,.4)),11.05+i*.24,.18)
for i in range(3):add(X,tone(1200,.1,20),14.4+i*.9,.1)
add(X,buzz(2.2),19.2,.42);add(X,buzz(1.45),23.05,.40);add(X,buzz(3.0),28.5,.15)
for i in range(16):add(X,pop(),25.3+i*.072,.12)
amb=fft_bp(rg.normal(size=N),60,500);amb/=amb.std()
env=np.convolve(np.r_[V[-4000:],np.abs(V),V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5
duck=1-.45*np.clip(env/.08,0,1)
mix=V+M*.16*duck+X*.75+amb*.006
mix=np.tanh(mix*1.25)/1.25
wv=lambda n,x:(lambda w:(w.setnchannels(1),w.setsampwidth(2),w.setframerate(SR),w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()),w.close()))(wave.open(n,'wb'))
wv('mix.wav',mix)
