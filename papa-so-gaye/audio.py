# Full sound: voices, foley for every movement, room tone and mood music. All effects are synthesised here.
# Events are written in story time and mapped onto the finished, tighter cut (warp.json: [from,to,speed]).
# Every buffer is a circle, so the sound runs from the last frame into the first without a gap.
# A voice copied by AI is heard through a phone speaker behind the door (lines named ...x).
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
# ---- footsteps, with the clothes that move with each step
for t,w,run,out,dist in json.load(open('steps.json')):
    o=True;g=.62*(6/max(4.,dist))**.8;raw(O if o else F,step(w,run,o),t,g);raw(O if o else F,cloth(.24+.1*(1-run),4200),t-.06,(.05+.05*run)*g*1.5)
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

def engine(rev,lev,cut,seed=1):
    rev=rev*np.round(rev.sum()/SR/2)*2/(rev.sum()/SR);ph=np.cumsum(rev)/SR;y=np.zeros(N)
    for k,a in((1,.9),(2,1.),(3,.5),(4,.62),(6,.35),(8,.22),(11,.12)):y+=a*np.sin(2*np.pi*k*ph+k*seed)
    y*=1+.25*np.sin(2*np.pi*ph*.5);y+=bp(rg.normal(size=N),60,900)*1.6*(1+.5*np.sin(2*np.pi*ph));return bp(y,30,cut)*lev

P=np.zeros(N)
def slide(d=.3):          # a steel rod in its rings
    t=T(d);return (ns(d,1400,6800)*.5+np.sin(2*np.pi*(820+260*t/d)*t)*.16)*env(d,.02,.03)*(.6+.4*np.sin(2*np.pi*38*t))
def clunk():
    t=T(.35);return np.sin(2*np.pi*150*t)*np.exp(-t*30)*1.1+np.r_[click(1250,1.2),np.zeros(len(t)-int(SR*.09))]+np.sin(2*np.pi*2950*t)*np.exp(-t*26)*.16
def rattle(d,n=9):        # the handle being worked
    y=np.zeros(int(SR*d))
    for i in range(n):
        z=click(rg.uniform(900,1900),rg.uniform(.5,1));k=int((i+rg.uniform(0,.5))/n*(d-.1)*SR);y[k:k+len(z)]+=z
    return y+creak(d,240,330)*.12
# ---- engines: the family car, the truck, wind
CAR=engine(IP([0,2.9,3.2,4.2,4.6,4.9,7.3,7.4,9,10.4,12,17.7,18.8,20.3,20.5,20.6,24.2,24.4,24.8,24.9,28,30.8,33,35.5,38],[84,88,104,90,40,26,26,74,76,70,76,78,60,34,26,26,26,46,40,66,68,68,70,80,84]),
 IP([0,2.9,3.2,4.2,4.6,4.9,7.3,7.4,9,9.6,10.4,12,12.1,17.7,18.8,20.3,20.5,20.6,24.25,24.3,24.8,24.9,28,29.6,29.9,33,35.5,38],[.10,.10,.17,.15,.05,.045,.045,.06,.06,.005,.0,.0,.07,.07,.06,.04,.02,0,0,.09,.05,.06,.05,.05,.012,.012,.07,.10]),1000)
TRK=engine(IP([0,3,3.3,4.3,33,36,38],[44,50,54,38,38,40,44]),IP([0,2.3,3.2,3.5,4.0,4.6,33.4,35.6,37,38],[.16,.20,.34,.40,.16,0,0,.05,.10,.16]),620,3)
WIND=bp(rg.normal(size=N),140,1300)*IP([0,3,4.5,5,7.3,7.4,9.5,10,12,14.2,14.6,15.2,15.3,17.7,20,20.5,24.9,25,29.6,30,33,38],[.12,.12,.1,.10,.10,.04,.04,0,.05,.06,.40,.40,.06,.05,.05,.025,.025,.05,.05,.01,.02,.12])
def horn(d,fs=(233,294,349),bend=0.):   # a big lorry's air horn
    t=T(d);y=np.zeros(len(t))
    for f in fs:
        p_=np.cumsum(f*(1+bend*t/d)*np.ones(len(t)))/SR;y+=np.tanh(2.2*np.sin(2*np.pi*p_)+.8*np.sin(4*np.pi*p_))
    return bp(y/len(fs),160,3600)*env(d,.03,.12)
def fx(x,d=.5):return x*np.minimum(1,np.arange(len(x))[::-1]/(d*SR))
def crunch(d):            # steel dragged along steel
    t=T(d);j=np.abs(bp(rg.normal(size=len(t)),8,45));j/=j.max();return (ns(d,900,7000)*.7+creak(d,620,410)*1.2+ns(d,120,700)*.6)*(.35+j)*env(d,.01,.2)
def rocks(d,n):           # stones bouncing down and away
    y=np.zeros(int(SR*d))
    for i in range(n):
        u=rg.random()**.8;k=int(u*(d-.2)*SR);z=(np.sin(2*np.pi*rg.uniform(240,720)*T(.12))*np.exp(-T(.12)*55)+ns(.12,500,5000)*np.exp(-T(.12)*80)*.6)*(1-.75*u)*rg.uniform(.3,1);y[k:k+len(z)]+=z
    return y
def tick():return click(1700,.8)+np.r_[np.zeros(300),click(1150,.5)[:-300]]
def pour(d):t=T(d);return bp(rg.normal(size=len(t)),500,3200)*.6*(1+.4*np.sin(2*np.pi*9*t))*env(d,.05,.1)
# 1. asleep: horn, screams, tyres. The horn is already sounding when the video starts again
raw(O,horn(2.35),D-.95,.36);raw(O,horn(1.1),1.78,.46);raw(O,horn(1.15,bend=-.13),2.98,.60);raw(X,thud(33,1.6),.02,1.1);raw(X,whoosh(.35,200,4000),.02,.3)
raw(F,cloth(.5),.15,.14);raw(F,grab(),.12,.5)
for t in(.5,.85,1.3,1.7,2.05):raw(F,cloth(.25),t,.12)
raw(F,breath(.8),.1,.05);raw(F,bang(),1.3,.5);raw(F,bang(),1.75,.4);raw(X,thud(44,.8),2.3,.7);raw(F,sniff(.3),2.7,.25);raw(F,cloth(.3),2.9,.22);raw(F,grab(),2.92,.6)
raw(O,skid(1.15,980,620),2.98,.30);raw(O,crunch(.55),3.42,.42);raw(X,thud(52,.6),3.42,.9);raw(F,rattle(.6,8),3.45,.25);raw(O,whoosh(.9,80,900),3.3,1.0)
# 2. the edge
raw(O,skid(.62,860,520),4.25,.26);raw(O,gravel(.9),4.3,.40);raw(X,thud(46,1.0),4.86,1.1);raw(F,creak(.6,140,85),4.95,.14);raw(F,rattle(.4,5),4.9,.2);raw(O,rocks(2.6,46),4.7,.34)
raw(F,breath(.35),5.35,.10);raw(F,breath(.35),5.95,.06);raw(F,cloth(.3),5.55,.10);raw(F,click(600,.5),5.62,.25);raw(F,creak(.9,92,70),6.45,.12);raw(O,rocks(1.6,18),6.1,.22);raw(O,whoosh(1.0,120,900),6.45,.5)
# 3. into the eye; the sound goes out with the light
raw(X,whoosh(1.5,120,2600),7.5,.55);raw(F,breath(.5),7.45,.09);raw(X,thud(36,1.8),9.02,1.1);raw(X,tone(70,1.3,2.2,(1,.6,.3)),9.02,.3)
raw(F,breath(.9),10.7,.09);raw(F,cloth(.5),11.1,.05)
# 4. music up, window down: neither helps
raw(X,whoosh(.25,300,4000),11.95,.3);raw(F,cloth(.35),12.05,.15)
for t in(12.3,12.55,12.8):raw(F,cloth(.16,6000),t,.07)
raw(F,cloth(.3),13.28,.14)
for i in range(7):raw(F,tick(),13.42+i*.075,.32)
raw(F,motor(.55),14.18,.22)
for i in range(6):raw(F,tick(),14.2+i*.085,.10)
raw(F,bang(),14.3,.4);raw(F,np.abs(np.sin(2*np.pi*8*T(1.0)))*ns(1.0,500,4500)*env(1.0,.3,.1),14.35,.10)
raw(F,breath(.9),15.3,.10);raw(F,cloth(.3),16.45,.12);raw(F,grab(),16.6,.4);raw(F,creak(.25,180,140),16.7,.05)
# 5. enough
raw(F,bang(),17.72,.9);raw(F,grab(),17.72,.6);raw(F,cloth(.3),17.7,.2);raw(F,bang(),18.65,.6);raw(F,click(1100,1.2),18.84,.7);raw(F,thud(120,.2),18.84,.4);raw(F,tick(),17.72,.5)
b=18.8
while b<20.45:raw(F,click(900,1.),b,.34);raw(F,click(640,.8),b+.367,.26);b+=.667
raw(O,gravel(1.1),19.25,.24);raw(O,skid(.35,560,420),20.0,.06);raw(F,rattle(.3,4),20.28,.15);raw(O,slam(),20.46,.45)
def snore(d):t=T(d);return ns(d,110,700)*(.5+.5*np.sign(np.sin(2*np.pi*27*t)))*np.sin(np.pi*t/d)**1.5
raw(O,snore(.7),20.75,.14);raw(O,snore(.7),21.55,.12);raw(O,cloth(1.2),20.6,.26);raw(O,cloth(.5),21.6,.12);raw(O,creak(.5,120,95),20.9,.10)
raw(O,pour(.25),22.55,.07);raw(O,ns(.28,1500,5200)*env(.28,.05,.08),22.62,.07);raw(O,tone(2450,.4,12,(1,.4)),22.28,.05);raw(O,breath(.5),22.98,.10);raw(O,cloth(.3),23.0,.08)
for i in range(9):raw(O,tone(rg.uniform(3200,6200),.16,26,(1,.5)),23.0+i*.085,.05)
raw(O,bang(),23.02,.35);raw(F,slam(),23.62,.6);raw(F,cloth(.35),23.68,.18);raw(F,slide(.35),23.72,.18);raw(F,clunk(),24.06,.6);raw(F,bang(),23.9,.4)
raw(F,motor(.34),24.22,.30);raw(X,thud(70,.4),24.5,.3)
# 6. all is well: two children giggling, then the song goes sour
def giggle(f0,n):
    y=np.zeros(int(SR*(n*.13+.2)))
    for i in range(n):
        t=T(.095);f=f0*(1+.10*np.sin(i*1.9))*(1-.9*t);v=np.cumsum(f)/SR;z=bp(sum(np.sin(2*np.pi*k*v)/k for k in range(1,9)),500,3200)*np.sin(np.pi*t/.095)**.7+ns(.095,1200,4500)*.12;k=int(i*.13*SR);y[k:k+len(z)]+=z*(1-.5*i/n)
    return y
raw(F,giggle(410,7),24.85,.055);raw(F,giggle(520,7),26.85,.06);raw(F,giggle(430,6),27.1,.05);raw(F,tone(2450,.4,12,(1,.4)),26.95,.03);raw(F,cloth(.3),25.0,.07)
raw(F,cloth(.3),27.95,.12);raw(F,grab(),28.0,.25);raw(F,sniff(.3),29.55,.06)
raw(X,thud(36,1.5),30.15,.9);raw(F,cloth(.25),30.2,.10);raw(F,breath(.35),30.45,.05)
raw(F,ns(.5,300,1400)*env(.5,.1,.1),30.9,.03);raw(F,creak(.5,150,120),31.3,.05);raw(X,thud(34,1.5),32.05,1.0);raw(X,thud(34,1.3),33.1,.9)
# 7. light, lids, and the same horn from far away
raw(O,bp(horn(1.0,(233,294,349)),150,900),34.1,.10);raw(O,bp(horn(.9),150,1500),35.75,.20);raw(F,rattle(2.6,16),34.6,.10);raw(F,breath(.9),34.7,.14);raw(X,whoosh(2.4,150,3800),35.6,1.1);raw(X,thud(33,1.4),35.55,.9);raw(F,cloth(.4),35.3,.12);raw(F,breath(.8),36.6,.07)
for t in(3.2,4.3,5.5,6.45,10.45,13.25,14.2,15.2,16.45,20.5,22.2,26.9):raw(X,whoosh(.3),t-.12,.15)
def pop():
    t=T(.1);return np.sin(2*np.pi*(320*t+2300*t*t))*np.exp(-t*34)
for t in(13.2,13.35,14.3,18.9,19.1,20.6,23.7):raw(X,pop(),t,.10)
for t0 in(15.75,16.15):
    for f,s_ in((170,0),(125,.12)):raw(X,tone(f,.26,5,(1,.6,.4,.3)),t0+s_,.11)
for t in(20.35,21.95,24.5):
    for i,f in enumerate((988,1319)):raw(X,tone(f,.45,8),t+i*.08,.055)
# ---- night outside
cr=np.sin(2*np.pi*4350*tt)*(np.sin(2*np.pi*27*tt)>0)*((tt*1.45)%1<.42)
OUT=IP([0,4.7,5,7.3,7.4,20,20.5,23.6,23.7,38],[0,0,.9,.9,0,0,1,1,0,0])
A+=bp(cr,2500,7000)*.014*OUT+bp(rg.normal(size=N),120,700)*.012*OUT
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
def drums(a,b,st,g=.17):
    a=new(a,1);b=new(b,1)
    for i in range(int((b-a)/st)):
        t=a+i*st;pluck([45,45,57,45,48,45,55,52][i%8]-12*(i%16>11),t,g,13,(1,.7,.5,.35,.2))
        if i%4==0:raw(M,thud(50,.3),t,.62)
        if i%4==2:raw(M,ns(.12,1500,8000)*np.exp(-T(.12)*40),t,.07)
def warm(m,t,d,g):raw(M,tone(hz(m),d,1.4,(1,.45,.2,.08)),t,g)


# 1. cluster and a racing heart
pad([33,34,40],0,7.3,.20,430,.006,.03,.05);pad([82,83],.1,7.2,.024,5200,.003,.1,.05,.9);hit((38,45,50,51),.02,.15);hearts(.34,4.2,.36,.75);hit((34,41,46,47),2.3,.12,1.0);hit((33,40,45,46),3.2,.13,1.2);hit((37,43,49,50),4.86,.14,1.6);hearts(5.1,7.3,.5,.65);pad([88,89],5.5,7.3,.028,6500,.002,.6,.05,.6)
# 2. inside the eye: one heartbeat in the silence
pad([32,33,38],7.35,9.05,.16,430,.006,.2,.04);pad([81,82,87],7.5,9.05,.03,5600,.003,1.2,.02,.9);hit((32,39,44,45),9.02,.15,1.8);heart(9.75,1.0);heart(10.75,1.0);pad([91],9.3,12.0,.018,7000,.002,.4,.05,.4);pad([27,28],9.1,12.0,.12,300,.006,.5,.1)
# 3. the car's own song, tinny from the dashboard; louder with the knob, choppy with the wind
SNG=np.zeros(N);so=M;M=SNG
for i in range(int((17.72-12.1)/.15)):
    t=12.1+i*.15;pluck([69,72,76,72,74,72,69,67,69,72,77,76,74,72,71,69][i%16],t,.22,9,(1,.6,.5,.4,.3));
    if i%2==0:raw(M,thud(95,.14),t,.5)
    if i%4==2:raw(M,ns(.07,2000,7000)*np.exp(-T(.07)*60),t,.16)
M=so;SNG=bp(SNG,320,4200)*IP([0,12.0,12.1,13.4,13.95,15.2,15.3,17.68,17.74,38],[0,0,.16,.16,1.0,.95,.55,.45,0,0])
pad([33,34,39],14.9,17.75,.16,450,.007,.8,.03);pad([82,83],15.4,17.75,.028,6000,.003,1.6,.03,.9);hearts(15.4,17.7,.55,.6);hit((38,45,50,51),17.72,.10,1.0)
# 4. resolve, then warmth
for i in range(14):pluck([45,57,52,57][i%4],18.0+i*.17,.16,9,(1,.6,.4,.25,.1))
CH=[(57,61,64,69),(54,57,61,66),(50,57,62,66),(52,56,59,64)];WS=np.zeros(N);so=M;M=WS
for k in range(5):
    t=20.4+k*1.6;pad(list(CH[k%4]),t,t+1.75,.055,1500,.002,.3,.35)
    for i,m in enumerate([(76,81,85,81),(73,78,81,78),(74,78,81,86),(76,80,83,80)][k%4]):warm(m,t+i*.4,1.3,.085);pluck(CH[k%4][i%3]-12,t+i*.4,.13,6)
# the same tune goes on, slower and flat
for i,(m,t) in enumerate(((81,28.45),(85,28.95),(80.6,29.5),(83.4,30.2),(77.3,31.0),(79.5,31.9),(72.4,32.8))):warm(m,t,1.7,.075);warm(m+.35,t+.03,1.7,.05)
pad([57,61,63.5],28.3,30.2,.05,1200,.02,.3,.3);M=so;M+=WS
pad([33,34],28.6,33.2,.13,380,.006,1.4,.05);pad([88,88.6],30.2,33.2,.026,6600,.003,.8,.04,.5);hit((32,39,44,45),30.15,.12,1.6);hit((34,41,46,47),32.05,.13,1.6);heart(31.2,.8);heart(32.5,.9)
# 5. the climb into the first frame
hit((33,39,45,46),33.1,.15,1.8);pad([32,33,38],33.1,38,.24,440,.007,.3,.02);pad([80,81],33.4,38,.026,5600,.003,1.2,.02,.9);pad([87,88],35.2,38,.034,6600,.003,.8,.02,.9)
d=3.6;u=T(d);p=np.cumsum(165*2**(u/d*2.0))/SR;raw(M,((2*(p%1)-1)+.6*(2*(p*1.5%1)-1))*(u/d)**2*env(d,.1,.03),D-d,.042)
for t in D-np.r_[np.arange(.36,1.9,.36),np.arange(2.3,4.9,.5)]:heart(t,.9)
# ---- voices, placed in the room they are spoken in
def fast(x,r_):           # quicker speech, same pitch
    return x if r_==1 else np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'rubberband=tempo={r_}:pitchq=quality:formant=preserved','-f','f32le','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stdout,np.float32).astype(float)
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
VD=np.zeros(N);VI=np.zeros(N);VO=np.zeros(N)
for f,a,b,o,sp_,_ in TL['lines']:
    x=load(f.rstrip('x'));act=np.abs(x)>.03;x=x*(.17/np.sqrt((x[act]**2).mean()));x=np.tanh(x*1.1)/1.1;s=fast(x[int(a*SR):int(b*SR)].copy(),sp_)
    n=int(.02*SR);s[:n]*=np.linspace(0,1,n);s[-n:]*=np.linspace(1,0,n)
    if f=='operator':s=np.tanh(bp(s,420,3000)*2.6)*.52
    if f.endswith('x'):   # from a phone speaker, through the door: thin, a little broken, a hollow tail
        z=bp(s,210,3100);z=np.tanh(z*2.4)*.50;z=z+.35*np.roll(z,int(.021*SR))*np.cos(2*np.pi*31*np.arange(len(z))/SR);s=z*1.25
    if f=='chintu':s*=1.12
    s*={0.05:1.35,1.98:1.45,5.2:1.2,15.25:1.2,17.75:1.15,7.4:1.1,28.0:1.25}.get(round(o,2),1)   # lines that compete with blows, music or the siren
    (raw(VO,s,o) if f.endswith('x') else raw(VD if f in('abhinav','operator') else VI,s,o))
def rev(x,d,lo,hi,pre):
    n=int(d*SR);ir=ns(d,lo,hi)*np.exp(-T(d)*6.9/d);ir/=np.sqrt((ir**2).sum());return np.roll(np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(np.r_[ir,np.zeros(N-n)]),N),int(pre*SR))
V=VD+VI+rev(VI,.20,250,5000,.004)*.24+VO+rev(VO,.45,250,2600,.012)*.38
S=F+rev(F,.18,200,6000,.005)*.35+O+rev(O,.7,300,3000,.06)*.09+(CAR+TRK+WIND)*.9+SNG*.30
e=np.convolve(V**2,np.ones(8001)/8001,'same')**.5;du=np.clip(e/.08,0,1)
XX=X+rev(X,1.1,120,5000,.02)*.18
lift=IP([0,17.7,18,20.3,20.6,27.9,28.2,33,33.3,38],[.85,.85,.95,.95,1.5,1.5,1.35,1.3,.9,.85]);ol=1.1
g=.8/np.abs(V).max();mu=M*.62*lift*(1-.68*du);fo=(S*ol*(1-.60*du)*.62+XX*(1-.58*du))*.92;mix=V*g+mu+fo+A*ol
mix=np.tanh(mix*1.2)/1.2
for n,y in(('V',V*g),('music',mu),('foley',fo)):print(n,'rms dB by 3 s:',[round(20*np.log10(y[int(i*SR):int((i+3)*SR)].std()+1e-6)) for i in range(0,int(D),3)])
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes());w.close()
print('join: last 0.3 s / first 0.3 s rms dB',*[round(20*np.log10(q.std()),1) for q in(mix[-int(.3*SR):],mix[:int(.3*SR)])],'step at the join',round(abs(mix[0]-mix[-1]),4),'typical step',round(np.abs(np.diff(mix[:4000])).mean(),4))
# how far each spoken line stands above everything else (speech band)
sb=lambda x:bp(x,300,3500)
VB,RB=sb(V*g),sb(mu+fo+A*ol)
for f,a,b,o,r_,s_ in TL['lines']:
    i,j=int(o*SR),int((o+(b-a)/r_)*SR);print(f'{o:6.2f} {f:9s} {20*np.log10(VB[i:j].std()/RB[i:j].std()):5.1f} dB')
