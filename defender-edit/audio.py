"""Original dark half-time beat, cut to the same frames as edit.py, over the clip's own road noise. Writes mix.wav"""
import subprocess, wave, numpy as np
SR=48000; N=int(368/30*SR); rng=np.random.default_rng(5)
C=[f/30 for f in(0,46,71,87,102,118,133,149,167,180,195,211,226,242,257,273,288,304,319)]; b=.5167; t0=71/30
T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo=0,hi=2e4,n=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=1/np.sqrt(1+(f/hi)**(2*n))
    if lo: g*=1-1/np.sqrt(1+(f/lo)**(2*n))
    return np.fft.irfft(X*g,len(x))
def add(o,x,t,g=1.):
    i=int(t*SR); k=max(0,-i); i=max(i,0); x=x[k:k+max(0,N-i)]; o[i:i+len(x)]+=x*g
mid=lambda m:440*2**((m-69)/12)
def kick(): t=T(.5); return np.tanh(1.8*np.sin(2*np.pi*(45*t+3.2*(1-np.exp(-t*38))))*np.exp(-t*9))+.12*filt(rng.normal(size=len(t)),1500,6000)*np.exp(-t*260)
def snare():
    t=T(.45); n=rng.normal(size=len(t)); return .8*filt(n,1100,7000)*np.exp(-t*19)+.5*np.sin(2*np.pi*182*t)*np.exp(-t*30)
def hat(d): t=T(.25); return filt(rng.normal(size=len(t)),6500,13000)*np.exp(-t*d)
def sub(m,d):
    t=T(d); f=mid(m); x=np.sin(2*np.pi*(f*t+.5*(1-np.exp(-t*25)))); return np.tanh(2.2*x)*np.minimum(1,t*250)*np.minimum(1,(t[-1]-t)*25)*np.exp(-t*.8)
def keys(m,d):
    t=T(d); f=mid(m); return sum(a*np.sin(2*np.pi*f*k*(1+rng.normal()*4e-4)*t+rng.random()*6)*np.exp(-t*(1.1+k*.9)) for k,a in((1,1),(2,.42),(3,.18),(4,.08),(6.02,.05)))*np.minimum(1,t*160)
def pad(ms,d):
    t=T(d); x=sum(np.sin(2*np.pi*mid(m)*(1+dt)*t+rng.random()*6)+.5*np.sin(4*np.pi*mid(m)*(1-dt)*t+rng.random()*6) for m in ms for dt in(-.003,.0025)); return x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.6)
def swoosh(d,lo,hi):
    t=T(d); u=t/d; e=np.exp(-((u-.62)/.19)**2); n=rng.normal(size=len(t)); return (filt(n,lo,hi)*u+filt(n,lo/3,hi/4)*(1-u))*e
dr=np.zeros(N); mu=np.zeros(N); lo=np.zeros(N); fx=np.zeros(N)
hum=lambda:rng.normal()*.004
chords=[(57,60,64),(53,57,60),(50,53,57),(52,56,59)]; roots=[33,29,26,28]
add(mu,pad((45,52,57),2.6),0,.05)
for k,(c,r) in enumerate(zip(chords+chords[:1],roots+roots[:1])):
    t=t0+k*4*b
    if k==4: add(mu,pad(c,1.7),t,.045); [add(mu,keys(m,2),t+.01*i,.12) for i,m in enumerate(c)]; add(lo,sub(r,1.6),t,.4); continue
    add(mu,pad(c,4*b+.5),t,.045)
    for q,i in((0,0),(.75,2),(1.5,1),(2.5,2),(3.25,0)): add(mu,keys(c[i]+12,1.6),t+q*b+hum(),.13*(1+.25*rng.normal()))
    for q,d,o in((0,1.3,0),(1.5,.45,0),(2.5,1.2,0),(3.5,.4,7 if k%2 else 0)): add(lo,sub(r+o,d*b),t+q*b,.42)
    for q in(0,1.5,2.5)+((3.75,) if k%2 else ()): add(dr,kick(),t+q*b,.72)
    for q in(1,3): add(dr,snare(),t+q*b+hum(),.36)
    for q in range(16):
        if rng.random()<.86: add(dr,hat(70 if q%4!=2 else 28),t+q*b/4+(.012 if q%2 else 0)+hum(),(.10 if q%2==0 else .06)*(1+.3*rng.normal()))
    if k==3: [add(dr,hat(90),t+3.5*b+i*b/12,.05+.012*i) for i in range(6)]
for i,m in enumerate((69,72,76)): add(mu,keys(m,2.2),.25+.42*i,.11)                # intro: sparse keys and a slow pulse
add(dr,filt(kick(),0,120),0,.5); add(dr,filt(kick(),0,120),.86,.4); add(dr,kick(),C[1],.6); add(lo,sub(33,.7),C[1],.4)
for i,t in enumerate(C[1:],1): add(fx,swoosh(.42+.12*rng.random(),500+400*rng.random(),4000+3000*rng.random()),t-.27,.13 if i not in(1,2,8,18) else .26)
t=T(1.1); add(fx,filt(rng.normal(size=len(t)),200,2500)*(t/1.1)**3,t0-1.1,.16)
r=subprocess.run(['ffmpeg','-v','error','-i','clips/defender.mp4','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
a=filt(np.frombuffer(r,np.float32).astype(float),70,900); a/=a.std(); g=np.interp(np.arange(N)/SR,[0,.3,1.4,t0,C[18],C[18]+.5,12.27],[0,.05,.05,.018,.018,.06,.045])
road=np.concatenate([a,a[::-1]])[:N]*g
# one shared room so nothing sounds pasted on
t=T(1.5); L,R=[],[]
for ch in(L,R):
    ir=filt(rng.normal(size=len(t)),250,4500)*np.exp(-t*4.2); ir/=np.sqrt((ir**2).sum()); n=N+len(ir); s=mu+.35*dr+.7*fx
    ch.append(np.fft.irfft(np.fft.rfft(s,n)*np.fft.rfft(ir,n),n)[:N])
dry=mu*.8+lo+dr+fx*.8
x=np.stack([dry+.38*L[0],dry+.38*R[0]],1)+road[:,None]
x=np.tanh(x*1.15); f=np.ones(N); k=int(.35*SR); f[-k:]=np.linspace(1,0,k)**1.5; x*=f[:,None]; x*=.89/np.abs(x).max()
with wave.open('mix.wav','wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x*32767).astype('<i2').tobytes())
