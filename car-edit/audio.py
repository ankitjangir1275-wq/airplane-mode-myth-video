"""Original phonk-style track plus clean traffic ambience, in sync with edit.py. Writes mix.wav"""
import subprocess, wave, numpy as np
SR=48000; B=22400; N=32*B; rng=np.random.default_rng(7)
def T(b): return np.arange(int(b*B))/SR
def add(o,x,b,g=1.):
    i=int(b*B); x=x[:max(0,N-i)]; o[i:i+len(x)]+=x*g
def filt(x,lo=0,hi=1e9):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)
    return np.fft.irfft(X/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1e-3))**4) if lo else 1),len(x))
def kick():
    t=T(.9); return np.tanh(2.2*np.sin(2*np.pi*(46*t+22*(1-np.exp(-t*28))/4))*np.exp(-t*8))+.25*rng.normal(size=len(t))*np.exp(-t*400)
def clap():
    t=T(.7); n=filt(rng.normal(size=len(t)),900,6500); return n*(np.exp(-t*22)+.7*np.exp(-((t-.012)%.03)*200)*(t<.045))
def hat(d=60): t=T(.4); return filt(rng.normal(size=len(t)),7500)*np.exp(-t*d)
def bell(m,d=.5):
    f=440*2**((m-69)/12); t=T(d); s=lambda f:np.sign(np.sin(2*np.pi*f*t))
    return filt(np.tanh(1.6*(s(f)+.7*s(f*1.482))*(np.exp(-t*11)+.25*np.exp(-t*4))),350,5200)*np.minimum(1,(t[-1]-t)*200)
def bass(m,d):
    f=440*2**((m-69)/12); t=T(d); return np.tanh(3*np.sin(2*np.pi*f*t+.6*np.exp(-t*30)))*np.minimum(1,t*300)*np.minimum(1,(t[-1]-t)*80)*np.exp(-t*.9)
def whoosh(d,up=False):
    t=T(d); u=t/t[-1]; e=u**2.5 if up else np.sin(np.pi*u)**2
    n=rng.normal(size=len(t)); return (filt(n,300,1500)*(1-u)+filt(n,1500,7000)*u)*e
def impact():
    t=T(3); return np.tanh(2*np.sin(2*np.pi*(34*t+40*(1-np.exp(-t*9))/9))*np.exp(-t*2.6))+.5*filt(rng.normal(size=len(t)),200,5000)*np.exp(-t*4)
def amb(p,a,d):
    r=subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(d),'-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(r,np.float32).astype(float); f=np.minimum(1,np.minimum(np.arange(len(x)),np.arange(len(x))[::-1])/4000); return filt(x,120)*f/(np.std(x)+1e-9)

mel=np.zeros(N); low=np.zeros(N); dr=np.zeros(N); fx=np.zeros(N)
A=[(0,69),(.75,69),(1.5,72),(2,69),(2.75,67),(3.25,64),(3.5,67)]          # two-bar riff in A minor
Z=[(0,69),(.75,72),(1.5,76),(2,74),(2.75,72),(3.25,69),(3.5,67)]
for bar in range(8):
    if bar==1: ns=[x for x in Z if x[0]<3.4]
    else: ns=Z if bar%2 else A
    if bar==7: ns=[x for x in Z if x[0]<=2]
    for b,m in ns: add(mel,bell(m),bar*4+b,.32)
intro=filt(mel[:8*B],0,900)*1.3; mel[:8*B]=intro
for bar in range(2,8):
    r=[33,33,29,31,33,33][bar-2]
    for b,d,o in [(0,1.4,0),(1.5,.9,0),(2.5,.7,12),(3.25,.7,0)]:
        if bar==7 and b>2: continue
        add(low,bass(r+o,d),bar*4+b,.42)
K=[]
for b in range(8,31):
    K+= [b]+([b+.5] if b%4==1 else [])+([b+.75] if b%4==3 and b<30 else [])
    if b%2: add(dr,clap(),b,.5)
    for q in range(4):
        if b<30: add(dr,hat(25 if q==2 else 75),b+q/4,.16 if q==2 else .1)
for k in K: add(dr,kick(),k,.75)
for b in(0,2,4,5,6,6.5,7,7.25): add(dr,filt(kick(),0,300),b,.4)
for q in range(8): add(dr,clap(),6.5+q/8,.05+.03*q)
duck=np.ones(N)                                                             # sidechain
for k in K:
    i=int(k*B); e=1-.65*np.exp(-np.arange(min(9000,N-i))/2600); duck[i:i+len(e)]=np.minimum(duck[i:i+len(e)],e)
add(fx,whoosh(3.6,True),3.95,.32); add(fx,whoosh(2,True),22,.3)
for b in(8,24): add(fx,impact(),b,.55)
for b in(12,18,22): add(fx,whoosh(.7),b-.35,.45)
for b in(4,16,20,28): add(fx,whoosh(.5),b-.3,.25)
add(fx,amb('clips/day-sedan.mp4',1.2,2.0),0,.05); add(fx,amb('clips/day-suv.mp4',.9,1.8),4,.06)
add(fx,impact(),30.7,.3)
m=(mel+low)*duck+dr*.9+fx
gap=np.ones(N); a,b=int(7.6*B),8*B; gap[a:b]=np.maximum(0,1-np.arange(b-a)/1500); m*=gap   # silence before the drop
m[int(31*B):]*=np.linspace(1,0,N-31*B)**1.5
w=filt(mel*duck+fx,300); d=int(.011*SR)                                      # light stereo width
L,R=m+.18*np.roll(w,d),m-.18*np.roll(w,d)
x=np.tanh(np.stack([L,R],1)*1.1); x*=.9/np.abs(x).max()
with wave.open('mix.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x*32767).astype('<i2').tobytes())
