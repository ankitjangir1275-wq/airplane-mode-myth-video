# Voices + sound design for Part 2 -> mix2.wav
import numpy as np,wave,json
from story2 import PCM
J=json.load(open('story2.json'));C=J['C'];SR=44100;D=J['dur'];N=int(SR*D);rg=np.random.default_rng(9);t=np.arange(N)/SR
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F[(f<a)|(f>b)]=0;return np.fft.irfft(F,len(x))
def noise(d,a,b):
    x=bp(rg.normal(size=int(SR*d)),a,b);return x/x.std()
X=np.zeros(N);V=np.zeros(N)
def add(x,at,g,B=None):
    B=X if B is None else B;i=int(at*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),N-i)
    if n>0:B[i:i+n]+=x[:n]*g
def env(*p):
    p=sorted(p);return np.interp(t,[a for a,_ in p],[b for _,b in p])
def tone(f,d,k,h=(1,.3,.1)):
    u=T(d);return sum(a*np.sin(2*np.pi*f*(i+1)*u) for i,a in enumerate(h))*np.exp(-u*k)*np.minimum(1,u/.006)
hz=lambda m:440*2**((m-69)/12)
W=lambda k,i:[w for c in J['caps'] if c['k']==k for w in c['w']][i][1]
A=lambda k:C[k][0];Z=lambda k:C[k][1]
floor=Z('s0')+.35;swap=A('s1')-.15;arr=A('r6')-.7;team=W('a10',8)-.15;zap=W('a10',14)+.15;back=A('a11')-.05;hos=A('c0')-1.3;morn=A('g0')-1.2;B0=Z('a6')+.35;B1=B0+7.6;BPM=110/60
close={'o0':0,'o1':(0,W('o1',2)-.1),'o2':(0,W('o2',5)-.1),'o5':(0,W('o5',3)-.1),'o6':0}   # she is on screen here; elsewhere she comes through the phone
for c in J['clips']:
    x=PCM[c['n']][int(c['a']*SR):int(c['b']*SR)].copy();x=bp(x,70,16000);f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f*3:]*=np.linspace(1,0,f*3)
    fr=np.sqrt(np.convolve(x**2,np.ones(2205)/2205,'same'));x*=.16/np.sqrt((x[fr>fr.max()*.18]**2).mean())
    if c['n']=='operator':
        p=bp(x,350,3300)*1.25;q=close.get(c['k'],1)
        if q==1:x=p
        elif q:i=int((q[1]-c['at'])*SR);m=np.clip((np.arange(len(x))-i)/2000,0,1);x=x*(1-m)+p*m
    add(np.tanh(x*1.5)/1.5,c['at'],{'papa':.98,'guddi':.92,'chintu':.95,'operator':.97,'abhinav':1.05}.get(c['n'],1.0),V)
room=np.zeros(N)
def span(a,b,v=1):room[int(a*SR):int(b*SR)]=v
for a,b in((A('o0')-.1,A('a0')-.15),(A('o1')-.9,W('o1',2)-.1),(A('o2')-.12,W('o2',5)-.1),(A('o5')-.1,W('o5',3)-.1),(A('o6')-.1,A('s1')-.3),(hos,A('a12')-.25),(A('a14')-.2,W('a14',14)-.1)):span(a,b)
k=int(.05*SR);room=np.convolve(room,np.ones(k)/k,'same')
rain=noise(D,900,9000);X+=rain*.016*(1-.93*room)+noise(D,60,250)*.004*(1-room)
# music: tense pads, an open major turn from the heartbeat on
hope=lambda a:a>back
Pm=[[45,57,60,64],[41,53,57,60],[45,57,60,64],[40,52,56,59]];PM=[[48,60,64,67],[43,59,62,67],[45,60,64,69],[41,57,60,65]]
i=0;b=0.
while b<D:
    c=(PM if hope(b) else Pm)[i%4];u=T(4.6);e=np.minimum(1,np.minimum(u/.9,(4.6-u)/.7));q=1 if not(Z('a10')+.3<b<back) else .2
    add(sum(np.sin(2*np.pi*hz(m)*u+.4*np.sin(2*np.pi*.4*u+m)) for m in c)*e,b,(.019 if hope(b) else .016)*q)
    for k in range(8):
        if not(B0-.3<b+k*.52<B1):
            add(tone(hz(c[1+k%3]+12),.9,4),b+k*.52,.026*q)
            if not hope(b):add(np.sin(2*np.pi*(52*T(.2)+2*(1-np.exp(-T(.2)*40))))*np.exp(-T(.2)*18),b+k*.52,.085*q)
    b+=4.16;i+=1
def whoosh(a,g=.07,d=.45):u=T(d);add(noise(d,300,5000)*np.sin(np.pi*u/d)**3,a-d/2,g)
def boom(a,g=.5):u=T(1.1);add(np.sin(2*np.pi*(38*u+6*(1-np.exp(-u*16))))*np.exp(-u*4.2),a,g)
def pop(a,g=.13):u=T(.12);add(np.sin(2*np.pi*(300*u+2500*u*u))*np.exp(-u*30),a,g)
def wrong(a):
    for o in(0,.16):u=T(.15);add(np.sign(np.sin(2*np.pi*(170-o*150)*u))*np.exp(-u*9),a+o,.055)
def right(a):
    for i,m in enumerate((76,81)):add(tone(hz(m),.6,6),a+i*.1,.10)
def tick(a):
    for i in range(3):add(tone(660,.4,7,(1,.4)),a+i,.14)
def horn(a,d,fs,g):u=T(d);add(sum(np.sin(2*np.pi*f*u)+.5*np.sin(4*np.pi*f*u)+.3*np.sin(6*np.pi*f*u) for f in fs)*np.minimum(1,np.minimum(u/.02,(d-u)/.05)),a,g)
def push(a,g):u=T(.16);add(np.sin(2*np.pi*(70*u+3*(1-np.exp(-u*40))))*np.exp(-u*22),a+.17,.30*g);add(noise(.10,200,1800)*np.exp(-T(.10)*45),a+.17,.05*g)
def clap(a):
    for o,g in((0,1),(.011,.7),(.023,.9)):add(noise(.13,900,5200)*np.exp(-T(.13)*42),a+o,.085*g)
for p,q,g in((A('o4')+.9,A('o4')+6,.8),(A('r4')-.2,A('r5')-.1,1),(A('r5')-.1,A('o6')+.6,.5),(swap+.25,A('a8')-.2,1),(A('r6')-1.15,team-.1,1),(W('a13',10)-.3,A('a14')-.2,.8)):
    n=np.ceil((p-B0)*BPM);
    while B0+n/BPM<q:
        x=B0+n/BPM
        if not(B0-.05<=x<B1):push(x,g*.7)
        n+=1
for n in range(int(7.6*BPM)):
    x=B0+n/BPM;push(x,1.2);clap(x+.15);add(tone(hz(69 if n%4 else 76),.12,30,(1,.3)),x+.15,.07)
def heart(a,b,g,bpm):
    q=a
    while q<b:
        for o,k in((0,1),(.24,.66)):u=T(.3);add(np.sin(2*np.pi*(46*u+3*(1-np.exp(-u*30))))*np.exp(-u*16),q+o,g*k)
        q+=60/bpm
heart(.1,Z('a0'),.26,85);heart(back,hos-.3,.42,72)
for a in(A('a3')-.2,A('r2')-.1,A('a8')-.2,A('a9')-.1,A('a10')-.05,hos,morn,A('a12')-.25,A('a13')-.2):whoosh(a,.08,.6)
for a in('o0','o1','r1','o2','r3','s0','a4','o3','o4','r4','o5','a5','a6','a7','o6','s1','d0','c1','p0','r7','c2','r8','g0','r9'):whoosh(A(a)-.12,.03)
for a in(Z('a0')+.65,floor,Z('a14')+.6,W('a0',11)):boom(a,.45)
for i,o in enumerate((0,.18)):u=T(.3);add(noise(.3,60,900)*np.exp(-u*22),A('r2')-.35+o,.13)
for a in(W('a1',8),W('a1',11),W('a1',16),W('a2',6),W('a2',9),W('a4',3),W('a4',5),W('a4',8),W('r4',5),W('o5',3),W('a5',3),W('a5',9),W('r5',1),W('a8',5),W('d1',0),W('d1',4),W('d1',7),W('r8',3),W('a13',5),W('a13',7),W('a13',10),W('a13',19),W('a14',17),W('a14',19),W('a3',2)):pop(a)
for a in(W('o2',3),W('o3',0),W('a6',1)-.2,W('o6',0)):wrong(a)
for a in(W('a1',10),W('a1',14),W('o2',8),W('o3',2),W('o3',10),W('o4',3),W('o4',6),W('o4',12),W('a6',2),W('o6',5),W('a9',2)):right(a)
for k in('a2','a4','a5','a8'):tick(Z(k)+.1)
for a in(W('a3',2),W('a3',2)+.5,W('a3',2)+1.1):add(tone(1568,.12,18,(1,.2)),a,.05)        # phone cameras
def siren(a,b,g0,g1):u=T(b-a);f=720+240*np.sin(2*np.pi*.42*u);add(np.sin(2*np.pi*np.cumsum(f)/SR)*np.linspace(g0,g1,len(u))*np.minimum(1,np.minimum(u/.5,(b-a-u)/.5)),a,1)
siren(W('a0',7)-.2,W('a0',11),.035,.035);siren(A('a8')-.2,A('a9')-.1,.04,.045);siren(A('a9')-.1,arr,.045,.03);siren(arr,A('a10')+1.2,.015,.075)
for i in range(11):horn(A('a8')+.2+i*.6+rg.random()*.3,.18+rg.random()*.35,(rg.choice([330,392,440,494]),),.018)
u=T(9);add((np.sin(2*np.pi*48*u)+.5*np.sin(2*np.pi*97*u))*np.sin(np.pi*u/9),A('a9'),.03)
# defibrillator: charge, shock, one long tone, then a pulse
u=T(1.5);add(np.sin(2*np.pi*(500*u+430*u*u)),zap-1.6,.045);u=T(.35);add(noise(.35,80,6000)*np.exp(-u*16),zap,.30);boom(zap,.7)
L=back-.12-(zap+.7);u=T(L);add(np.sin(2*np.pi*880*u)*np.minimum(1,np.minimum(u/.02,(L-u)/.02)),zap+.7,.055)
beep=lambda a,g:add(np.sin(2*np.pi*980*T(.11))*np.minimum(1,np.minimum(T(.11)/.005,(.11-T(.11))/.01)),a,g)
q=back-.10
while q<hos-.2:beep(q,.10);q+=60/72
q=hos+.4
while q<morn-.3:beep(q,.022);q+=60/78
u=T(1.6);add(sum(np.sin(2*np.pi*hz(m)*u) for m in(72,76,79,84))*np.minimum(1,u/.05)*np.exp(-u*1.6),back+.05,.06)
for i in range(16):                                                    # sparrows at home
    a=morn+.3+i*.55+rg.random()*.3
    if a<A('a12')-.5:u=T(.09);add(np.sin(2*np.pi*(3400*u+rg.choice([-1,1])*6000*u*u))*np.sin(np.pi*u/.09),a,.022)
e=np.sqrt(np.convolve(V**2,np.ones(4410)/4410,'same'));e=np.minimum(1,e/.05);k=int(.12*SR);e=np.convolve(e,np.ones(k)/k,'same')
X=np.tanh(X*1.2)*(1-.50*e)
M=(X*.85+V*1.9)*env((0,0),(.12,1),(D-1.2,1),(D,0));M=np.tanh(M*.95);M*=.8/np.abs(M).max()
print('voice/bed rms',np.sqrt((V[e>.6]**2).mean())*1.9,np.sqrt(((X*.85)[e>.6]**2).mean()))
w=wave.open('mix2.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((M*32767).astype('<i2').tobytes());w.close()
