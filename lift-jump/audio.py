import numpy as np,wave
SR=44100;D=20;N=int(SR*D);rg=np.random.default_rng(7)
def add(b,x,t,g=1):
    i=(int(t*SR)+np.arange(len(x)))%N; np.add.at(b,i,x*g)   # circular => seamless loop
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F[(f<a)|(f>b)]=0;return np.fft.irfft(F,len(x))
nz=lambda d,a,b:(lambda x:x/x.std())(bp(rg.normal(size=int(SR*d)),a,b))
def whoosh(d=.4):
    t=T(d);return nz(d,300,5000)*np.sin(np.pi*t/d)**3*.25
def tone(f,d,dec,h=(1,.3,.1)):
    t=T(d);return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-t*dec)*np.minimum(1,t/.004)
def pop():
    t=T(.12);return np.sin(2*np.pi*(300*t+2500*t*t))*np.exp(-t*30)
def clunk(f=190,d=.3):
    t=T(d);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.7*t))*np.exp(-t*24)+nz(d,800,6000)*np.exp(-t*50)*.3
def boom(d=1.6):
    t=T(d);return np.sin(2*np.pi*(34*t+5*(1-np.exp(-t*18))))*np.exp(-t*3)+nz(d,40,900)*np.exp(-t*6)*.5
hz=lambda m:440*2**((m-69)/12)
M=np.zeros(N);X=np.zeros(N);bt=.5   # 40 beats exactly
prog=[57,57,53,55,57,53,52,57,53,55]
for b in range(40):
    r=prog[b//4];third=4 if r in(53,55,52) else 3;t0=b*bt
    if 8.4<t0<9.4:continue
    if b%4==0:
        t=T(2.4);e=np.minimum(1,t/.5)*np.minimum(1,(2.4-t)/.6)
        add(M,sum(np.sin(2*np.pi*hz(r+k-12)*t*(1+dt)) for k in(0,third,7) for dt in(-.002,.002))*e,t0,.09)
    add(M,tone(hz(r-24),.45,6,(1,.5,.2)),t0,.4)
    a=[0,7,12,12+third][b%4];add(M,tone(hz(r+12+a),.7,6),t0+.25,.09 if t0<15 else .16)
    if 2<=t0<8.4 or 11<=t0<14:add(M,boom(.3),t0,.35)
for q in(.55,15.4):
    add(X,tone(1047,.9,5),q,.2);add(X,tone(784,1.1,4),q+.28,.2)
add(X,clunk(520,.3),2.2,1.0);add(X,tone(1900,.5,9,(1,.7,.5)),2.2,.25);add(X,boom(.8),2.22,.5)
def wind(d,up):
    t=T(d);return nz(d,150,2800)*(up*t/d+(1-up)*.8)*np.minimum(1,np.minimum(t/.2,(d-t)/.08))
add(X,wind(4.5,1),2.3,.13);add(X,wind(1.9,0),6.6,.03);add(X,wind(1.45,0),11,.1)
for q in np.arange(2.7,6.5,.4):add(X,tone(880,.14,8,(1,.4,.3)),q,.12)
for q in np.arange(11.1,12.3,.4):add(X,tone(880,.14,8,(1,.4,.3)),q,.12)
for q in(6.7,7.35,8.0):add(X,boom(.35),q,.5)
add(X,whoosh(.6),7.0,.8);add(X,boom(),8.42,1.1);add(X,clunk(120,.4),8.42,.8)
for q in(9.05,9.3):add(X,tone(130,.35,7,(1,.6,.4,.3)),q,.4)
add(X,pop(),9.65,.4);add(X,whoosh(.5),10.8,.8);add(X,pop(),11.15,.3)
d=1.45;t=T(d);f=2300-900*t/d+60*np.sin(2*np.pi*31*t);p=2*np.pi*np.cumsum(f)/SR
add(X,(np.sin(p)*.4+np.sin(1.51*p)*.25+nz(d,1800,7000)*.35)*np.minimum(1,t/.03)*(1-t/d)**.6,12.3,.2)
add(X,clunk(150,.4),12.3,1);add(X,clunk(95,.5),13.7,1.1);add(X,boom(.9),13.7,.6)
for i,q in enumerate((659,784,1047)):add(X,tone(q,.8,5),15.75+i*.08,.13)
for q in(16.73,17.17,17.6):add(X,boom(.2),q,.3)
add(X,whoosh(.9),18.7,.7)
hum=nz(D,50,240)*.012
m=M*.5+X*.7+hum;m/=np.abs(m).max()/1.3;m=np.tanh(m)*.8
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
