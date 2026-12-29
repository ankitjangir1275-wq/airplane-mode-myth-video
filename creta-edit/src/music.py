import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
R=48000;FR=R//30;N=784*FR;B=14*FR;rng=np.random.default_rng(7)
def bus():return np.zeros((N+R*4,2))
def add(b,x,s,g=1,pan=0):
    s=int(s);x=x[:len(b)-s]
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.414
    b[s:s+len(x)]+=x*g
def flt(x,k,f,o=2):return sosfilt(butter(o,f,k,fs=R,output='sos'),x,axis=0)
def T(d):return np.arange(int(d*R))/R
def hz(m):return 440*2**((m-69)/12)
def bell(m,d=.38):
    t=T(d);f=hz(m);q=lambda f:np.sign(np.sin(2*np.pi*f*t))
    x=q(f)+.75*q(f*1.482);x=flt(x,'bandpass',[f*.8,min(f*5,9000)])
    return np.tanh(x*np.exp(-t*9)*1.7)*np.minimum(1,(d-t)/.02)*.6
def kick():
    t=T(.42);p=2*np.pi*np.cumsum(46+150*np.exp(-t*32))/R
    return np.tanh(np.sin(p)*np.exp(-t*7)*2.6)+.25*flt(rng.normal(size=len(t)),'highpass',2500)*np.exp(-t*220)
def b808(m,d,to=None):
    t=T(d);f=hz(m)*np.ones(len(t))
    if to:f=hz(m+(to-m)*np.clip((t-d*.55)/(d*.3),0,1))
    x=np.sin(2*np.pi*np.cumsum(f)/R);x=np.tanh(x*3.4)+.25*np.tanh(8*x)
    return flt(x,'lowpass',1500)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03)*np.exp(-t*.7)
def clap():
    t=T(.3);n=flt(rng.normal(size=len(t)),'bandpass',[900,7000]);e=np.exp(-t*20)
    for o in (.011,.022):e+=np.where(t>o,np.exp(-(t-o)*70),0)
    return np.tanh(n*e*1.3)
def hat(o=0):
    t=T(.25 if o else .06);return flt(rng.normal(size=len(t)),'highpass',7500)*np.exp(-t*(14 if o else 75))
def crash(d=2.4):
    t=T(d);return flt(rng.normal(size=(len(t),2)),'highpass',2500)*np.exp(-t*2.2)[:,None]
def impact():
    t=T(2.2);return np.tanh(2.5*np.sin(2*np.pi*np.cumsum(28+75*np.exp(-t*6))/R)*np.exp(-t*2))
def riser(d):
    t=T(d);p=t/d;n=rng.normal(size=len(t));o=np.zeros(len(t));k=24
    for i in range(k):
        a,b=len(t)*i//k,len(t)*(i+1)//k;f=400*(20**(i/k));o[a:b]=flt(n,'bandpass',[f,f*1.8])[a:b]
    s=np.sin(2*np.pi*np.cumsum(180*4**p)/R);return (o*1.3+.25*s)*p**2
def whoosh(d=.4):
    t=T(d);n=flt(rng.normal(size=len(t)),'bandpass',[500,5000]);return n*np.sin(np.pi*t/d)**3
def rev(d,pts):
    t=T(d);r=np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
    r=r*(1+.012*np.sin(2*np.pi*11*t));ph=2*np.pi*np.cumsum(r/60*2)/R
    x=sum(a*np.sin(ph*k+k*k) for k,a in ((.5,.6),(1,1),(1.5,.45),(2,.7),(3,.4),(4,.3),(6,.2)))
    x+=rng.normal(size=len(t))*.35*(1+np.sin(ph))
    return flt(np.tanh(x*1.2),'lowpass',2600)*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.25)*(r/r.max())**.7
dr,ml,ba,fx=bus(),bus(),bus(),bus()
K=[0,1.5,2.5];bar=4*B
# phrase in F# minor, 16ths; two-bar cell
M=[[(0,78),(2,78),(3,81),(5,78),(6,76),(8,73),(10,76),(11,78),(13,76),(14,73)],
   [(0,78),(2,78),(3,81),(5,83),(6,81),(8,78),(10,76),(11,73),(13,74),(14,73)]]
def melody(b,g,dst=ml,cut=None):
    for s,m in M[b%2]:
        x=bell(m)
        if cut:x=flt(x,'lowpass',cut)
        add(dst,x,b*bar+s*B/4,g,.25*(-1)**s);add(dst,bell(m-12)if not cut else x*0,b*bar+s*B/4,g*.4)
for b in (0,1):melody(b,.30,cut=900)
for b in (2,3):
    for s,m in M[b%2]:
        if b==3 and s>=12:continue
        add(ml,flt(bell(m),'lowpass',1800+1500*(b-2)),b*bar+s*B/4,.42)
for q in range(4):add(dr,kick(),2*bar+q*B,.75)
for q in range(6):add(dr,kick(),3*bar+q*B/2,.7);add(dr,clap(),3*bar+q*B/2,.18+.05*q)
for b in range(4,14):
    last=b>=13
    if not last:
        melody(b,.46)
        for k in K+([3.75] if b%2 else []):add(dr,kick(),b*bar+k*B,1)
        for q in (1,3):add(dr,clap(),b*bar+q*B,.6)
        for s in range(16):add(dr,hat(s%4==2),b*bar+s*B/4,.16 if s%4==2 else .11*(1+.4*(s%2)),.3)
        if b in (7,10):
            for s in range(6):add(dr,hat(),b*bar+(3+s/6)*B,.16)
        n=[30,30,33,28][b%4]
        for k,d,to in ((0,1.4,None),(1.5,.9,None),(2.5,1.4,n+(5 if b%2 else -2))):add(ba,b808(n,d*B/R,to),b*bar+k*B,.62)
# last bar: hit, let it ring
add(dr,kick(),13*bar,1);add(ba,b808(30,1.8),13*bar,.6);add(ml,bell(78,.6),13*bar,.45);add(fx,crash(),13*bar,.25)
for b in (4,6,10,12):add(fx,crash(),b*bar,.32)
add(fx,impact(),4*bar,.8);add(fx,impact(),12*bar,.6);add(fx,impact(),0,.3)
add(fx,riser(6*B/R+B/R),2*bar,.55);add(fx,whoosh(.45),4*bar-.4*R,.7)
for b in (6,7,8,9,10,11):add(fx,whoosh(),b*bar-.2*R,.4,(-1)**b*.5)
# engine: start-up blip + build rev
add(fx,rev(3.5,[(0,700),(.35,2600),(.9,1100),(1.6,900),(2.0,4200),(2.7,1500),(3.5,900)]),.13*R,.20)
add(fx,rev(1.6,[(0,1500),(1.3,6200),(1.6,5200)]),4*bar-1.75*R,.22)
# relay clicks for the hazard blink
for q in range(8):add(fx,flt(rng.normal(size=900)*np.exp(-np.arange(900)/90),'bandpass',[1500,6000]),q*B,.35)
# drone in intro
t=T(4*bar/R);d=flt(sum(np.sign(np.sin(2*np.pi*hz(42)*a*t)) for a in (1,1.006,.5)),'lowpass',260)
add(fx,d*np.minimum(1,t/1)*np.where(t>(4*bar-B)/R,0,1),0,.10)
# sidechain
sc=np.ones(N+R*4)
for b in range(4,13):
    for k in K:
        s=int(b*bar+k*B);e=np.arange(int(.2*R))/(.2*R);sc[s:s+len(e)]=np.minimum(sc[s:s+len(e)],.35+.65*e)
ml*=sc[:,None]**.7;ba*=sc[:,None]
t=T(1.6);ir=rng.normal(size=(len(t),2))*np.exp(-t*4.2)[:,None];ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(flt(ml[:,c],'highpass',300),ir[:,c])[:len(ml)] for c in (0,1)],1)
gap=np.ones(N+R*4);gap[4*bar-B:4*bar]=.35  # breath before the drop
mix=dr*.85+ml*.8+wet*.22+ba*.8
mix=(mix*gap[:,None]+fx)[:N]
mix=np.tanh(flt(mix,'highpass',26)*.95);f=int(.35*R);mix[-f:]*=np.linspace(1,0,f)[:,None]
wavfile.write('mix.wav',R,(mix/np.abs(mix).max()*.92*32767).astype('i2'))
