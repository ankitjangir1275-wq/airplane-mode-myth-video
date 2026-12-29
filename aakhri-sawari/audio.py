# Voices + sound design for Part 1 -> mix.wav (story.json gives every cue)
import numpy as np,wave,json
from story import PCM
J=json.load(open('story.json'));C=J['C'];SR=44100;D=J['dur'];N=int(SR*D);rg=np.random.default_rng(6);t=np.arange(N)/SR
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
# voices, each line levelled on its own; the operator is heard through the phone on the taxi shots
for c in J['clips']:
    x=PCM[c['n']][int(c['a']*SR):int(c['b']*SR)].copy();x=bp(x,70,16000);f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f*3:]*=np.linspace(1,0,f*3)
    fr=np.sqrt(np.convolve(x**2,np.ones(2205)/2205,'same'));x*=.16/np.sqrt((x[fr>fr.max()*.18]**2).mean())
    if c['k']=='o2':p=bp(x,350,3300)*1.25;i=int((W('o2',3)-c['at'])*SR);m=np.clip((np.arange(len(x))-i)/2000,0,1);x=p*(1-m)+x*m
    x=np.tanh(x*1.5)/1.5;add(x,c['at'],{'raghu':1.0,'papa':.98,'guddi':.92,'operator':.95,'abhinav':1.05}[c['n']],V)
A=lambda k:C[k][0];Z=lambda k:C[k][1]
hit=Z('r4')+.55;park=W('a5',9);s1=park+4.2;go=Z('r8')+.5;s2=A('o1')+3.2;TT=Z('a0')+.45;wd1=A('p1')-1
sp=env((0,14),(A('a1')-.4,14),(A('a1')-.3,9),(A('r3')-1.2,9),(A('r3')-1,14),(hit,16),(hit+1,7),(A('a4'),10),(park,9),(s1,0),(go,0),(go+2.4,9),(A('r11'),9),(A('o0')-1.5,15),(A('o1')+.4,14),(s2,0),(D,0))
rooms=np.zeros(N)
for a,b in((A('g0')-.25,A('r1')-.15),(A('g1')-.15,A('r2')-.3),(A('o0')-.2,A('r12')-.12),(A('o1')-.1,W('o1',4)-.1),(W('o1',10)-.1,A('p6')-.5),(A('a9')-.25,A('r14')-.9),(W('o2',3)-.05,A('a10')-.2)):rooms[int(a*SR):int(b*SR)]=1
ph=2*np.pi*np.cumsum(44+sp*3.6)/SR;eng=(np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3.01*ph)+.25*bp(rg.normal(size=N),60,300)*4)*(1+.15*np.sin(ph/4))
X+=eng*(.010+sp*.0021)*(1-.85*rooms)*np.where((t>s1+1)&(t<go-.2),.12,1)*np.where(t>s2+1,.35,1)
wet=np.where((t<A('a1')-.6)|(t>wd1),1.0,0);X+=noise(D,900,9000)*(.0035*(1-wet)+.017*wet)*(1-.7*rooms)
tyre=noise(D,120,700);X+=tyre*sp*.0011*(1-rooms)
# music: low minor pads, a pulse in the tense parts
tense=lambda a:a<TT or A('a3')-.5<a<hit+1 or a>A('p4')
P=[[45,57,60,64],[41,53,57,60],[45,57,60,64],[40,52,56,59],[45,57,60,65],[41,53,57,60]]
i=0;b=0.
while b<D:
    c=P[i%6];u=T(4.6);e=np.minimum(1,np.minimum(u/.9,(4.6-u)/.7));add(sum(np.sin(2*np.pi*hz(m)*u+.4*np.sin(2*np.pi*.4*u+m)) for m in c)*e,b,.017)
    for k in range(8):
        add(tone(hz(c[1+k%3]+12),.9,4),b+k*.52,.030 if tense(b) else .020)
        if tense(b):add(np.sin(2*np.pi*(52*T(.2)+2*(1-np.exp(-T(.2)*40))))*np.exp(-T(.2)*18),b+k*.52,.10)
    b+=4.16;i+=1
def heart(a,b,g,g2=None):
    q=a
    while q<b:
        for o,k in((0,1),(.24,.66)):u=T(.3);add(np.sin(2*np.pi*(46*u+3*(1-np.exp(-u*30))))*np.exp(-u*16),q+o,(g if g2 is None else g+(g2-g)*(q-a)/(b-a))*k)
        q+=.86
heart(.1,TT,.30);heart(A('a3')-.4,hit,.36);heart(A('p0b')-.4,A('p5'),.32);heart(A('p6')-.4,A('a9')-.3,.34,.24)
def whoosh(a,g=.07,d=.45):u=T(d);add(noise(d,300,5000)*np.sin(np.pi*u/d)**3,a-d/2,g)
def boom(a,g=.5):u=T(1.1);add(np.sin(2*np.pi*(38*u+6*(1-np.exp(-u*16))))*np.exp(-u*4.2),a,g)
def pop(a,g=.13):u=T(.12);add(np.sin(2*np.pi*(300*u+2500*u*u))*np.exp(-u*30),a,g)
def wrong(a):
    for o in(0,.16):u=T(.15);add(np.sign(np.sin(2*np.pi*(170-o*150)*u))*np.exp(-u*9),a+o,.055)
def right(a):
    for i,m in enumerate((76,81)):add(tone(hz(m),.6,6),a+i*.1,.11)
def tick(a):
    for i in range(3):add(tone(660,.4,7,(1,.4)),a+i,.14)
def horn(a,d,fs,g):u=T(d);add(sum(np.sin(2*np.pi*f*u)+.5*np.sin(4*np.pi*f*u)+.3*np.sin(6*np.pi*f*u) for f in fs)*np.minimum(1,np.minimum(u/.02,(d-u)/.05)),a,g)
for k in('r0','a0','g0','r1','g1','r2','p2','r9','p3','r10','p4','p5','r12','p6','r13','r14','a10'):whoosh(A(k)-.2,.035)
for a in(A('a1')-.6,A('r3')-1.1,wd1,A('a9')-.25):whoosh(a,.09,.7)
for a in(A('r0'),TT+.2,Z('a10')+.7,A('r14')-.8,A('p0b')-.1):boom(a)
for a in(A('r0')+.7,W('a0',5),W('a0',16),A('a1'),A('g0')+.9,A('a3')-.1,W('a3',7),W('a4',3),W('a4',5),W('a4',9),W('a5',13),W('a6',5),A('r9')+.6,W('p3',2),W('p4',3),W('p4',5),W('p0b',4),A('a7'),*[W('a8',i) for i in(0,3,5,11,14)],W('p5',1),A('p6')-.5,W('a10',5),W('a10',15)):pop(a)
wrong(W('a5',0));wrong(W('a5',3));wrong(W('r11',2))
for a in(W('a5',9),W('p4',3)+.2,W('r11',5),*[W('o1',i) for i in(3,7,10,16)]):right(a)
tick(Z('a4')+.1);tick(Z('a7')+.1)
for i in range(2):                                            # Guddi's call rings
    for f in(0,.18,.36):add(tone(1046,.16,9)+tone(1318,.16,9),Z('a1')+.40+i*.62+f*.8,.06)
for i in range(3):add(tone([770,697,852][i],.16,2,(1,)),Z('r11')+.45+i*.2,.07)   # 1-0-8, then ringback
for a in(Z('r11')+1.2,Z('r11')+1.95):u=T(.5);add((np.sin(2*np.pi*400*u)+np.sin(2*np.pi*450*u))*np.minimum(1,np.minimum(u/.02,(.5-u)/.02)),a,.04)
# the truck: far horn, near horn bending down as it passes, rush of air, tyres
horn(W('a3',15),.5,(277,330),.02);horn(W('a3',19)+.1,hit-W('a3',19)-.15,(277,330,415),.05);horn(hit,1.3,(247,294,370),.055)
u=T(3.2);add(noise(3.2,50,1400)*np.exp(-((u-1.6)/.42)**2),hit-1.6,.30);u=T(1.0);add(bp(np.sin(2*np.pi*(950*u+60*np.sin(2*np.pi*23*u))),500,4000)*np.exp(-u*2.5),hit-.1,.10);boom(hit,.7)
u=T(1.1);add(noise(1.1,250,2200)*np.sin(np.pi*u/1.1)**2,Z('r5')+.02,.018)
for a in(s1,s2):u=T(.35);add(noise(.35,80,500)*np.exp(-u*12),a-.1,.10)
for a in(Z('p1')+.1,Z('r8')+.35):u=T(.3);add(noise(.3,60,900)*np.exp(-u*22),a,.16)  # taxi door
# siren stuck in the jam, distant car horns
a,b=A('a9')-.2,A('r14')-.4;u=T(b-a);f=720+240*np.sin(2*np.pi*.42*u);add(np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,np.minimum(u/.8,(b-a-u)/1.2)),a,.045)
for i in range(9):horn(a+.8+i*.62+rg.random()*.3,.18+rg.random()*.35,(rg.choice([330,392,440,494]),),.022)
for a_ in np.arange(A('r14')-.9,D-1,.9*2):add(tone(hz(33),1.6,1.5),a_,.10)
# duck the bed under speech
e=np.sqrt(np.convolve(V**2,np.ones(4410)/4410,'same'));e=np.minimum(1,e/.05);k=int(.12*SR);e=np.convolve(e,np.ones(k)/k,'same')
hl=env((hit-1.2,0),(hit-.4,1),(hit+1.2,1),(hit+1.8,0));X=np.tanh(X*1.2)*(1-.50*e*(1-.6*hl))
M=(X*.85+V*1.9)*env((0,0),(.15,1),(D-1.2,1),(D,0));M=np.tanh(M*.95);M*=.8/np.abs(M).max()
print('voice/bed rms',np.sqrt((V[e>.6]**2).mean())*1.9,np.sqrt(((X*.85)[e>.6]**2).mean()))
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((M*32767).astype('<i2').tobytes());w.close()
