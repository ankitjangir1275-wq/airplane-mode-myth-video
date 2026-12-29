# Sound bed for the 3D sample (no voices): engine, rain, music, heartbeat, effects -> mix.wav
import numpy as np,wave
SR=44100;D=25;N=SR*D;rg=np.random.default_rng(6);t=np.arange(N)/SR
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F[(f<a)|(f>b)]=0;return np.fft.irfft(F,len(x))
def noise(d,a,b):
    x=bp(rg.normal(size=int(SR*d)),a,b);return x/x.std()
X=np.zeros(N)
def add(x,at,g):
    i=int(at*SR);n=min(len(x),N-i);X[i:i+n]+=x[:n]*g
def tone(f,d,k,h=(1,.3,.1)):
    u=T(d);return sum(a*np.sin(2*np.pi*f*(i+1)*u) for i,a in enumerate(h))*np.exp(-u*k)*np.minimum(1,u/.006)
def env(*p):return np.interp(t,[a for a,_ in p],[b for _,b in p])
rpm=env((0,62),(18.2,62),(19.3,96),(20.5,84),(23,104),(25,108));ph=2*np.pi*np.cumsum(rpm)/SR
eng=(np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3.01*ph)+.25*bp(rg.normal(size=N),60,300)*4)*(1+.15*np.sin(ph/4))
X+=eng*env((0,.02),(4,.05),(5.1,.035),(18.2,.035),(19,.075),(25,.06))
X+=noise(D,900,9000)*env((0,.028),(4.9,.028),(5.05,.009),(18.1,.009),(18.3,.03),(25,.026))
hz=lambda m:440*2**((m-69)/12)
for i,c in enumerate([[45,57,60,64],[41,53,57,60],[45,57,60,64],[40,52,56,59],[45,57,60,65],[41,53,57,60]]):
    u=T(4.4);e=np.minimum(1,np.minimum(u/.9,(4.4-u)/.6))
    add(sum(np.sin(2*np.pi*hz(m)*u+.4*np.sin(2*np.pi*.4*u+m)) for m in c)*e,i*4.17,.022)
    for k in range(8):add(tone(hz(c[1+k%3]+12),.9,4),i*4.17+k*.52,.03 if i<4 else .05)
for b in np.arange(9.7,18.1,.86):      # heartbeat while Papa is in pain
    for o,g in((0,.42),(.24,.28)):
        u=T(.3);add(np.sin(2*np.pi*(46*u+3*(1-np.exp(-u*30))))*np.exp(-u*16),b+o,g)
for a in(5,9.6,14,18.2,22.6):
    u=T(.45);add(noise(.45,300,5000)*np.sin(np.pi*u/.45)**3,a-.22,.07)
u=T(.9);add(np.sin(2*np.pi*(40*u+5*(1-np.exp(-u*18))))*np.exp(-u*5),14,.6);add(np.sin(2*np.pi*(40*u+5*(1-np.exp(-u*18))))*np.exp(-u*5),23,.6)
for a in(.7,18.5,19,19.25,19.5):
    u=T(.12);add(np.sin(2*np.pi*(300*u+2500*u*u))*np.exp(-u*30),a,.16)
for i in range(3):add(tone(660,.4,7,(1,.4)),19.8+i*.9,.15)
for a in(3.6,3.85,21.9,22.15):         # taxi horn
    u=T(.17);add(sum(np.sin(2*np.pi*f*u)+.4*np.sin(4*np.pi*f*u) for f in(392,494))*np.minimum(1,np.minimum(u/.01,(.17-u)/.03)),a,.055)
for i,m in enumerate((57,60,64,69)):add(tone(hz(m+12),1.6,2.2),23+i*.07,.11)
X=np.tanh(X*1.3)*env((0,0),(.4,1),(24.3,1),(25,0));X*=.75/np.abs(X).max()
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((X*32767).astype('<i2').tobytes());w.close()
