# Full sound: voices, foley for every movement, room tone and mood music. All effects are synthesised here.
# Events are written in story time and mapped onto the finished, tighter cut (warp.json: [from,to,speed]).
# Every buffer is a circle, so the sound runs from the last frame into the first without a gap.
# Footsteps come from steps.json (exact footfalls exported from the animation).
import numpy as np,subprocess,wave,json
SR=44100;TL=json.load(open('timeline.json'));WP=json.load(open('warp.json'));D=round(sum((b-a)/r for a,b,r in WP)*30)/30;N=int(SR*D);rg=np.random.default_rng(7)
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(a/np.maximum(f,1))**6)/(1+(f/b)**6);return np.fft.irfft(F*g,len(x))
def ns(d,a,b):
    x=bp(rg.normal(size=int(SR*d)),a,b);return x/(x.std()+1e-9)
def env(d,at=.005,re=.05):
    t=T(d);return np.minimum(1,np.minimum(t/at,(d-t)/re))
SG=[];_c=0.
for a,b,r_ in WP:SG.append((a,b,r_,_c));_c+=(b-a)/r_
def new(t,clamp=False):   # story time -> finished time; None when that moment was cut out
    for k,(a,b,r_,c) in enumerate(SG):
        if a<=t<=b:return c+(t-a)/r_
        if t<a:return c-(a-t) if a-t<=.35 else (c if clamp else None)
    return D if clamp else None
def raw(b,x,t,g=1.):      # finished time, wraps round the end
    b[(int(t*SR)+np.arange(len(x)))%N]+=x*g
def add(b,x,t,g=1.):
    t=new(t)
    if t is not None:raw(b,x,t,g)
def tone(f,d,dec,h=(1,.3,.1)):
    t=T(d);return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-t*dec)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)
F=np.zeros(N);O=np.zeros(N);X=np.zeros(N);M=np.zeros(N);A=np.zeros(N)  # indoor foley, outdoor foley, dry effects, music, ambience
# ---- foley building blocks
def step(w,run,out):
    k={'MAN':.95,'R1':1.05,'R2':.95,'R3':1.1,'PAPA':1.,'MUMMY':.75,'CHINTU':.55,'PINKY':.48}[w];d=.26;t=T(d);v=rg.uniform(.9,1.1)
    heel=np.sin(2*np.pi*(62/k**.5*v*t+2.2*(1-np.exp(-t*45))))*np.exp(-t*30)*(1.0+.5*run)*k
    slap=ns(d,500*v,3600)*np.exp(-t*85)*(.30+.25*run);t2=np.maximum(0,t-.055);sole=ns(d,900,5200)*np.exp(-t2*70)*(t>.055)*.11   # slipper slaps the heel
    y=heel*.9+slap*.8+sole
    if out:y=heel*.45+ns(d,900,7000)*np.exp(-t*24)*(rg.random(len(t))>.55)*.34     # grit outside
    return y*env(d,.001,.03)
def cloth(d,hi=5200,sh=1.):
    t=T(d);e=np.sin(np.pi*np.clip(t/d,0,1))**sh;m=bp(rg.normal(size=len(t)),2,22);m=.55+.45*m/(np.abs(m).max()+1e-9);return ns(d,900,hi)*e*m
def bang(d=.42):   # glass bangles
    y=np.zeros(int(SR*d))
    for _ in range(9):
        f=rg.uniform(3600,8200);s=int(rg.uniform(0,.16)*SR);z=tone(f,.24,rg.uniform(16,34),(1,.35));y[s:s+len(z)]+=z[:len(y)-s]*rg.uniform(.3,1)
    return y*.22
def grab():
    t=T(.22);return np.sin(2*np.pi*120*t)*np.exp(-t*45)*.8+ns(.22,300,2600)*np.exp(-t*50)*.6+cloth(.22)*.25
def click(f=2300,g=1.):
    t=T(.09);return (np.sin(2*np.pi*f*t)*np.exp(-t*190)+.6*np.sin(2*np.pi*f*.43*t)*np.exp(-t*95)+ns(.09,1500,9000)*np.exp(-t*260)*.7)*g
def thud(f=48,d=.8):
    t=T(d);return np.sin(2*np.pi*(f*t+4*(1-np.exp(-t*20))))*np.exp(-t*6)+ns(d,50,420)*np.exp(-t*13)*.5
def whoosh(d=.4,a=300,b=4500):return ns(d,a,b)*np.sin(np.pi*T(d)/d)**3*.4
def creak(d,f0,f1):
    t=T(d);f=np.linspace(f0,f1,len(t))*(1+.05*np.sin(2*np.pi*7*t));p=np.cumsum(f)/SR;y=((p%1)<.12).astype(float)-.12;return bp(y,350,3800)*env(d,.05,.08)*(.6+.4*np.sin(2*np.pi*5.3*t))
def sniff(d=.34):
    t=T(d);return ns(d,900,4200)*np.sin(np.pi*np.clip(t/d,0,1)**1.6)**1.5
def breath(d=.5):return ns(d,350,2300)*np.sin(np.pi*T(d)/d)**2
def swipe(t,g=.05,b=F):add(b,cloth(.3),t,g)

tt=np.arange(N)/SR;OT=np.zeros(N)
for a,b,r_,c in SG:
    m=(tt>=c-1e-9)&(tt<c+(b-a)/r_+1e-6);OT[m]=a+(tt[m]-c)*r_
W_=np.hanning(int(.07*SR));W_/=W_.sum()
def IP(x,y):              # curve over story time, softened across the cuts and round the end
    y=np.interp(OT,x,y);n=len(W_);z=np.r_[y[-n:],y,y[:n]];return np.convolve(z,W_,'same')[n:-n]
# ---- footsteps on the road, with the clothes that move with each step
for t,w,run,out,dist in json.load(open('steps.json')):
    g=(.32 if OT[min(N-1,int(t*SR))]>21 and OT[min(N-1,int(t*SR))]<26 else .55)*(6/max(4.,dist))**.8;raw(O,step(w,run,1),t,g);raw(O,cloth(.24+.1*(1-run),4200),t-.06,(.05+.05*run)*g*1.5)
# ---- engines: a harmonic buzz that follows the revs
def engine(rev,lev,cut,seed=1):
    rev=rev*np.round(rev.sum()/SR/2)*2/(rev.sum()/SR);ph=np.cumsum(rev)/SR;y=np.zeros(N)
    for k,a in((1,.9),(2,1.),(3,.5),(4,.62),(6,.35),(8,.22),(11,.12)):y+=a*np.sin(2*np.pi*k*ph+k*seed)
    y*=1+.25*np.sin(2*np.pi*ph*.5);y+=bp(rg.normal(size=N),60,900)*1.6*(1+.5*np.sin(2*np.pi*ph));return bp(y,30,cut)*lev
CAR=engine(IP([0,.84,1.1,25.4,25.7,26.1,26.5,27.2,27.3,28.2,29,31,45.6,46.6,48,49.6],[66,30,25,25,48,40,86,104,70,96,82,88,86,70,70,66]),IP([0,.8,1.1,6.1,6.3,7.2,7.5,12.8,13,15.7,15.9,25.4,25.8,26.3,28.1,28.6,34,38,41.3,45.6,46.6,48,49.6],[.24,.09,.045,.045,.02,.02,.04,.03,.01,.01,.04,.045,.12,.17,.20,.085,.07,.075,.06,.09,.06,.05,.24]),1100)
BLK=engine(IP([0,15,19.4,29.7,31,45.9,48],[24,26,29,80,60,40,46]),IP([0,17.2,17.4,19.3,19.45,29.4,29.5,31,31.1,45.7,46.6,48],[0,0,.012,.05,0,0,.055,.012,0,0,.10,0]),420,3)
WIND=bp(rg.normal(size=N),140,1300)*IP([0,.9,28.0,28.6,45.5,47,49.6],[.10,.0,.0,.10,.10,.03,.10])+bp(rg.normal(size=N),50,260)*IP([0,.9,28.0,28.6,45.5,47,49.6],[.3,.0,.0,.28,.28,.1,.3])
# ---- car parts
def skid(d,f0,f1):
    t=T(d);f=np.linspace(f0,f1,len(t))*(1+.02*np.sin(2*np.pi*31*t)+.012*rg.normal(size=len(t)).cumsum()/np.sqrt(len(t)));p=np.cumsum(f)/SR
    return (np.sin(2*np.pi*p)+.6*np.sin(4*np.pi*p+.5)+.35*np.sin(6.02*np.pi*p))*env(d,.04,.25)*.5+ns(d,700,4200)*env(d,.03,.3)*.35
def slam():
    t=T(.6);return np.sin(2*np.pi*(58*t+3*(1-np.exp(-t*30))))*np.exp(-t*11)*1.2+ns(.6,90,1800)*np.exp(-t*24)*.8+np.roll(ns(.6,1500,6500)*np.exp(-t*60)*.5,int(.045*SR))
def lock():
    t=T(.12);return np.sin(2*np.pi*190*t)*np.exp(-t*60)*.9+np.r_[click(1350,1.),np.zeros(len(t)-len(click(1350,1.)))]
def leaves(d):
    t=T(d);m=np.abs(bp(rg.normal(size=len(t)),5,30));m/=m.max();return ns(d,2200,9000)*m*np.sin(np.pi*np.clip(t/d,0,1))**.7
def gravel(d):
    y=np.zeros(int(SR*d))
    for _ in range(int(d*70)):
        k=int(rg.uniform(0,d-.05)*SR);z=ns(.03,600,6000)*np.exp(-T(.03)*160)*rg.uniform(.2,1);y[k:k+len(z)]+=z
    return y+ns(d,120,700)*.12
def motor(d):
    t=T(d);f=lambda k:np.sin(2*np.pi*k*t+.4*np.sin(2*np.pi*11*t));return (f(172)+.7*f(344)+.5*f(690)+.2*f(1380))*env(d,.05,.03)*.4+ns(d,900,3500)*env(d,.05,.05)*.08
def slapg():
    t=T(.4);return np.sin(2*np.pi*118*t)*np.exp(-t*26)+.5*np.sin(2*np.pi*287*t)*np.exp(-t*34)+ns(.4,500,5200)*np.exp(-t*55)*.9
# 1. brakes: the taxi stops a hand's width from him, then Papa's face
raw(O,skid(.92,1040,600)*np.interp(T(.92),[0,.16,.3,.92],[1.5,1.2,.8,.8]),-.06,.27);raw(O,gravel(.75),.10,.26);raw(F,thud(58,.6),.76,1.0);raw(O,ns(.5,120,900)*np.exp(-T(.5)*9),.76,.30);raw(F,creak(.35,130,80),.84,.09)
raw(X,thud(34,1.6),.02,1.1);raw(X,whoosh(.5,150,3500),-.25,.8);raw(X,whoosh(.3,300,5000),.90,.4);raw(F,cloth(.4),.98,.14);raw(F,grab(),1.05,.35);raw(F,breath(.35),1.42,.07);raw(F,cloth(.4),1.52,.12)
for i in range(4):add(F,click(2600,.35),1.75+i*.38,.16)          # hazard relay
# 2. handle, door, foot, Mummy grabs him
add(F,click(900,1.1),3.18,.6);add(F,lock(),3.24,.35);add(F,creak(.75,85,190),3.3,.15);add(F,cloth(.6),3.3,.12);add(O,step('PAPA',.3,1),4.05,.75);add(O,gravel(.35),4.1,.12)
add(F,cloth(.4,6500),4.5,.14);add(F,bang(),4.62,.55);add(F,grab(),4.82,.7);add(F,bang(),4.9,.45);add(F,cloth(.6),5.3,.15);add(F,bang(),5.7,.35);add(F,creak(.35,130,100),5.45,.06)
# 3. the eye: almost silence
add(X,thud(36,1.2),6.2,.5);add(X,ns(.05,1500,7000)*np.exp(-T(.05)*90),6.56,.12);add(O,breath(.5),6.75,.03);add(X,ns(.05,1500,7000)*np.exp(-T(.05)*90),7.17,.10)
add(F,cloth(.4),7.35,.12);add(F,grab(),7.45,.3);add(F,breath(.4),7.2,.05);add(F,cloth(.3),9.3,.09);add(F,breath(.45),9.5,.06)
# 4. bushes, then the trap in his head
for t,d,g in((9.95,.9,.10),(10.9,.6,.05),(11.3,.6,.10),(12.3,.6,.08)):add(O,leaves(d),t,g)
for i in range(4):add(O,breath(.62),10.1+i*.72,.05);add(O,cloth(.3),10.3+i*.72,.03)
add(O,click(520,.9),11.75,.3);add(O,click(430,.9),12.45,.25);add(X,thud(38,1.4),12.9,.8);add(X,whoosh(.5,200,3000),12.7,.4)
add(O,cloth(.4),13.0,.08);add(O,breath(.4),14.5,.10);add(O,cloth(.5),14.25,.10);add(X,whoosh(.6,250,2600),14.3,.25);add(O,leaves(.5),13.4,.05)
# 5. the car behind
add(F,cloth(.4),15.8,.12);add(F,creak(.12,420,300),16.0,.05);add(F,creak(.10,380,460),16.7,.04);add(F,breath(.5),16.6,.04);add(O,bp(gravel(2.05),80,2600)*np.linspace(.25,1,int(SR*2.05)),17.35,.30)
# 6. he sits up, they run
add(O,cloth(.6),19.45,.14);add(O,gravel(.6),19.5,.22);add(F,cloth(.35),20.2,.12);add(F,bang(),20.25,.6);add(F,grab(),20.3,.35);add(F,bang(),20.9,.45);add(O,leaves(.7),21.35,.18);add(O,leaves(.5),21.6,.12)
for i in range(6):add(O,breath(.26),21.5+i*.29,.09)
# 7. door, locks, glass, go
add(F,cloth(.35),22.28,.14);add(F,creak(.3,190,110),22.32,.12);add(F,slam(),22.66,1.5);add(F,cloth(.3),22.75,.10)
add(F,cloth(.25),23.15,.10)
for i in range(4):add(F,lock(),23.45+i*.022,.85)
add(F,motor(1.05),23.5,.16);add(F,thud(130,.2),24.54,.5);add(F,slapg(),24.59,1.3);add(F,creak(.3,520,380),24.75,.05)
for t in(24.93,25.10,25.24):add(F,slapg(),t,.7)
add(F,breath(.4),24.2,.10);add(F,breath(.4),24.8,.09)
add(F,click(700,1.2),25.42,.7);add(F,thud(105,.2),25.42,.4);add(F,cloth(.4),25.6,.10)
add(O,skid(1.15,760,1040),26.15,.24);add(O,gravel(1.0),26.3,.25);add(O,skid(.55,900,700),27.05,.16);add(X,whoosh(1.0,120,2400),27.45,.75);add(O,breath(.3),26.8,.08)
# 8. phone
P=np.zeros(N)
for i,(a,b) in enumerate(((697,1209),(697,1209),(697,1336))):
    y=T(.11);add(P,(np.sin(2*np.pi*a*y)+np.sin(2*np.pi*b*y))*env(.11,.004,.01),28.36+i*.17,.11);add(F,click(2600,.3),28.36+i*.17,.25)
add(F,cloth(.35),28.22,.10)
for t in(28.95,29.2):y=T(.2);add(P,np.sin(2*np.pi*400*y)*(1+.6*np.sin(2*np.pi*25*y))*env(.2,.01,.02),t,.055)
add(P,click(1800,.6),29.45,.4);y=T(4.6);add(P,ns(4.6,400,2800)*env(4.6,.02,.05),29.45,.007);add(X,click(420,1.),29.75,.5);add(X,thud(60,.5),29.75,.35)
for t in(31.0,31.9,32.45,33.4):add(F,cloth(.3),t,.07)
add(F,breath(.35),31.02,.07);add(F,breath(.3),32.62,.05)
for i,f in enumerate((880,1175,1568)):add(P,tone(f,.3,10),33.70+i*.07,.07)
# 9. relief
add(F,cloth(.7),35.45,.13);add(F,bang(),35.6,.5);add(F,cloth(.5),36.3,.09);add(F,bang(),36.6,.25);add(F,breath(.7),36.0,.05)
# 10. the pump goes by
add(X,whoosh(1.5,90,1500),37.15,.75);add(F,cloth(.35),37.9,.08);add(F,cloth(.4),38.35,.11);add(F,grab(),38.5,.2);add(F,cloth(.3),39.2,.06);add(F,breath(.4),40.0,.04)
# 11. the driver
add(F,cloth(.4),41.35,.06);add(X,thud(34,1.8),42.80,.9);add(F,creak(.25,200,150),43.4,.03);add(F,cloth(.35),43.4,.07);add(F,breath(.4),44.3,.09)
add(F,cloth(.25),44.6,.10);add(F,creak(.25,240,330),44.76,.06);add(F,click(1900,.6),45.0,.35);add(F,lock(),45.23,1.5);add(F,thud(90,.35),45.23,.7);add(F,cloth(.25),45.3,.10);add(F,breath(.35),45.32,.10)
add(O,skid(.4,520,420),45.75,.08);add(O,gravel(.8),45.8,.17);add(O,bp(gravel(.8),80,1800),45.8,.22)
# 12. another man on the road: his breath close to us, the taxi's tyres coming, straight into the brakes
E0=SG[-1][3];raw(X,thud(38,1.2),E0,.9);raw(X,whoosh(.4,200,3000),E0-.2,.35);raw(O,breath(.6),E0+.12,.16);raw(O,cloth(.35),E0+.1,.07)
y=T(D-E0+.1);raw(O,(bp(gravel(D-E0+.1),80,2600)[:len(y)]+ns(D-E0+.1,150,1600)[:len(y)]*.12)*(y/y[-1])**2*np.minimum(1,(y[-1]-y)/.1),E0,.75)
for t in(6.58,21.5):add(X,thud(44,.7),t+.05,.9);add(X,tone(92,.5,6,(1,.8,.6,.5,.4)),t+.05,.22)
# picture cuts and cards
for t in(3.0,4.5,10.0,17.35,19.4,21.45,28.2,31.0,34.05):add(X,whoosh(.34),t-.12,.15)
def pop():
    t=T(.1);return np.sin(2*np.pi*(320*t+2300*t*t))*np.exp(-t*34)
for t in(.02,3.5,3.62,22.77,22.87,23.77,28.32,34.22):add(X,pop(),t,.12)
for f,s in((170,0),(125,.15)):add(X,tone(f,.28,5,(1,.6,.4,.3)),15.15+s,.13)
for t in(23.52,24.6,33.95,35.3):
    for i,f in enumerate((988,1319)):add(X,tone(f,.45,8),t+i*.08,.055)
# ---- night outside: crickets, wind in the trees
cr=np.sin(2*np.pi*4350*tt)*(np.sin(2*np.pi*27*tt)>0)*((tt*1.45)%1<.42)+.6*np.sin(2*np.pi*3870*tt)*(np.sin(2*np.pi*22*tt)>.1)*((tt*1.1+.4)%1<.5)
A+=bp(cr,2500,7000)*.012*IP([0,1.2,1.7,6.1,6.25,7.3,7.5,9.9,10.1,15.7,15.9,21.3,22.6,23.7,24.5,26,27.5,28.2,45.6,46.6,48.6,49.6],[0,0,.9,.9,.12,.12,.7,.7,1.4,1.2,.4,.6,1,.8,.3,.3,.9,0,0,.9,.9,0])
A+=bp(rg.normal(size=N),120,700)*.016*IP([0,1.2,1.8,28,28.2,46,47,48.6,49.6],[0,0,1,1,0,0,1,1,0])
# ---- mood music
hz=lambda m:440*2**((m-69)/12)
def pad(ms,a,b,g,cut=900,det=.004,at=.5,re=.5,tr=0):
    a=new(a,1);b=new(b,1);d=b-a;at=min(at,d*.7);t=T(d);y=np.zeros(len(t))
    for m in ms:
        for q in(-1,1):y+=2*((hz(m)*(1+q*det)*t+rg.random())%1)-1
    y=bp(y,40,cut)*env(d,at,re);y*=(1-tr/2+tr/2*np.sin(2*np.pi*6.5*t)) if tr else 1;raw(M,y/len(ms),a,g)
def heart(t,g=.8):raw(M,thud(46,.35),t,g);raw(M,thud(42,.35),t+.24,g*.7)
def hearts(a,b,st,g):
    for t in np.arange(new(a,1),new(b,1)-.1,st):heart(t,g)
def pluck(m,t,g=.2,dec=7,h=(1,.5,.25,.12)):raw(M,tone(hz(m),.6,dec,h),t,g)
def hit(ms,t,g=.10,d=1.3):
    for m in ms:add(M,tone(hz(m),d,3,(1,.7,.5,.4,.3)),t,g)
hit((38,45,50,51),.05,.17);hit((58,59,64,65),1.40,.12)
pad([33,34,40],.0,6.15,.16,420,.006,.06,.05);pad([82,83],1.5,6.15,.018,5000,.003,1.,.03,.9)
hearts(1.7,6.0,.86,.5)
pad([88],6.2,7.3,.030,6500,.002,.12,.10,.5)                                       # one string over the silence
hit((46,47,53,58),6.56,.08,1.0);pad([33,39],7.4,12.9,.15,430,.006,.6,.05);pad([81,82],8.6,12.9,.018,5000,.003,1.5,.05,.9)
hearts(7.6,12.8,.80,.55)
hit((34,41,46,47),12.9,.12,2.0);pad([32,33,38],12.9,15.7,.19,470,.007,.1,.1);pad([80,81,87],13.2,15.6,.030,5600,.003,1.6,.05,.9)
hearts(13.0,15.6,.5,.6)
pad([33,34,39],15.75,19.4,.17,450,.007,.3,.05);pad([82,83,88],16.6,19.4,.026,6000,.003,2.2,.03,.9)
hearts(15.9,19.3,.62,.62)
hit((37,43,49,50),19.45,.12,1.4)
# chase
def drums(a,b,st,g=.17):
    a=new(a,1);b=new(b,1)
    for i in range(int((b-a)/st)):
        t=a+i*st;pluck([45,45,57,45,48,45,55,52][i%8]-12*(i%16>11),t,g,13,(1,.7,.5,.35,.2))
        if i%4==0:raw(M,thud(50,.3),t,.62)
        if i%4==2:raw(M,ns(.12,1500,8000)*np.exp(-T(.12)*40),t,.07)
drums(20.2,28.2,.160,.19);pad([57,58,64],20.2,24.6,.05,1500,.004,.2,.1);pad([45,52,57],24.6,28.2,.06,1300,.004,.1,.1);pad([82,83],20.2,22.7,.028,5600,.003,.4,.05,.9)
hit((38,45,50,51),22.67,.12,1.0);hit((46,47,53,58),24.6,.11,1.0)
drums(28.2,34.0,.2,.10);pad([53,57,60],28.2,34.05,.035,1000,.003,.4,.3)
# relief: warm chords and a small tune, which goes out of tune when the pump slides away
def warm(m,t,d,g):raw(M,tone(hz(m),d,1.4,(1,.45,.2,.08)),t,g)
for t,ch in((34.1,(48,55,60,64)),(35.6,(53,57,60,65)),(37.0,(48,55,60,64))):pad(list(ch),t,t+1.75,.045,1500,.002,.25,.35)
for i,m in enumerate((72,76,79,84,81,79,76,77,79,84)):warm(m,new(34.2)+i*.21,1.0,.075)
y=T(1.6)
for m,g in((72,.07),(67,.05),(60,.05)):
    f=hz(m)*2**(-np.clip((y-.2)/1.4,0,1)*5/12);add(M,np.sin(2*np.pi*np.cumsum(f)/SR)*env(1.6,.02,.5),37.75,g)
# last suspense: drone, heartbeat that quickens, rising strings
pad([33,34],38.9,41.4,.09,350,.005,1.4,.1)
pad([32,33,38],41.8,49.6,.22,430,.007,.9,.05);pad([80,81],42.8,49.6,.024,5400,.003,2.0,.05,.9);pad([87,88],44.95,49.6,.034,6500,.003,1.2,.05,.9)
hit((33,40,45,46),42.8,.11,2.2);hit((34,41,46,47),45.23,.13,2.0);hit((33,39,45,46),48.12,.15,1.5)
d=D-new(44.95);u=T(d);p=np.cumsum(170*2**(u/d*2.0))/SR;raw(M,((2*(p%1)-1)+.6*(2*(p*1.5%1)-1))*(u/d)**2*env(d,.1,.03),D-d,.040)
hearts(41.8,44.25,.80,.85)
for t in D-np.r_[np.arange(.34,1.7,.34),np.arange(1.95,3.0,.46)]:heart(t,.95)
# ---- voices, placed in the room they are spoken in
def fast(x,r_):           # quicker speech, same pitch
    return x if r_==1 else np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'rubberband=tempo={r_}:pitchq=quality:formant=preserved','-f','f32le','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stdout,np.float32).astype(float)
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
VD=np.zeros(N);VI=np.zeros(N);VO=np.zeros(N)
for f,a,b,o,_ in TL['lines']:
    x=load(f);act=np.abs(x)>.03;x=x*(.17/np.sqrt((x[act]**2).mean()));x=np.tanh(x*1.1)/1.1;s=x[int(a*SR):int(b*SR)].copy();a0=a+o;q=[z for z in SG if z[0]<=b+o-.4<=z[1]][0]
    if a0<q[0]-.05:s=s[int((q[0]-a0)*SR):];a0=q[0]                    # the sigh before 'Bach gaye' was cut
    s=s[:int((q[1]+.12-a0)*SR)];s=fast(s,q[2])
    n=int(.02*SR);s[:n]*=np.linspace(0,1,n);s[-n:]*=np.linspace(1,0,n)
    if f.startswith('operator'):s=np.tanh(bp(s,420,3000)*2.6)*.52
    if f=='driver':s=bp(s,70,7000)*1.35
    if f=='chintu':s*=1.1
    raw(VD if f in('abhinav','operator') else VI,s,q[3]+(a0-q[0])/q[2])
def rev(x,d,lo,hi,pre):
    n=int(d*SR);ir=ns(d,lo,hi)*np.exp(-T(d)*6.9/d);ir/=np.sqrt((ir**2).sum());return np.roll(np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(np.r_[ir,np.zeros(N-n)]),N),int(pre*SR))
V=VD+VI+rev(VI,.16,250,5000,.004)*.24
S=F+rev(F,.18,200,6000,.005)*.35+O+rev(O,.7,300,3000,.06)*.09+bp(P,350,3200)+(CAR+BLK+WIND)*.55
e=np.convolve(V**2,np.ones(8001)/8001,'same')**.5;du=np.clip(e/.08,0,1)
XX=X+rev(X,1.1,120,5000,.02)*.18
lift=IP([0,6.1,7.4,15.7,20.1,20.3,28,28.4,33.9,34.2,38.8,41.3,42.8,48],[1.1,1,1,1.1,1.1,1.05,1.05,1.0,1.1,1.7,1.4,.75,.85,.80]);ol=IP([0,28,28.3,34,45,48],[1.1,1.15,1.1,1.1,1.2,1.2])
g=.8/np.abs(V).max();mu=M*.62*lift*(1-.55*du);fo=(S*ol*(1-.18*du)+XX*(1-.58*du))*.92;mix=V*g+mu+fo+A*ol
mix=np.tanh(mix*1.2)/1.2
for n,y in(('V',V*g),('music',mu),('foley',fo)):print(n,'rms dB by 3 s:',[round(20*np.log10(y[int(i*SR):int((i+3)*SR)].std()+1e-6)) for i in range(0,int(D),3)])
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes());w.close()
print('join: last 0.3 s / first 0.3 s rms dB',*[round(20*np.log10(q.std()),1) for q in(mix[-int(.3*SR):],mix[:int(.3*SR)])],'step at the join',round(abs(mix[0]-mix[-1]),4),'typical step',round(np.abs(np.diff(mix[:4000])).mean(),4))
