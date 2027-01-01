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
    o=w=='R1';g=.62*(6/max(4.,dist))**.8;raw(O if o else F,step(w,run,o),t,g);raw(O if o else F,cloth(.24+.1*(1-run),4200),t-.06,(.05+.05*run)*g*1.5)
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

def knock(k):             # a fist, then a shoulder, on a wooden door: boom, rattle of bolt and frame
    t=T(.75);y=np.sin(2*np.pi*(74*t+2.6*(1-np.exp(-t*34))))*np.exp(-t*11)*1.25+np.sin(2*np.pi*163*t)*np.exp(-t*20)*.55+ns(.75,160,2300)*np.exp(-t*30)*.75
    for d_,g_ in((.03,.5),(.07,.4),(.115,.28),(.17,.18)):
        z=click(rg.uniform(1500,2600),1.);n=int(d_*SR);y[n:n+len(z)]+=z*g_*k*.5
    return y*k*env(.75,.001,.05)
def slide(d=.3):          # a steel rod in its rings
    t=T(d);return (ns(d,1400,6800)*.5+np.sin(2*np.pi*(820+260*t/d)*t)*.16)*env(d,.02,.03)*(.6+.4*np.sin(2*np.pi*38*t))
def clunk():
    t=T(.35);return np.sin(2*np.pi*150*t)*np.exp(-t*30)*1.1+np.r_[click(1250,1.2),np.zeros(len(t)-int(SR*.09))]+np.sin(2*np.pi*2950*t)*np.exp(-t*26)*.16
def rattle(d,n=9):        # the handle being worked
    y=np.zeros(int(SR*d))
    for i in range(n):
        z=click(rg.uniform(900,1900),rg.uniform(.5,1));k=int((i+rg.uniform(0,.5))/n*(d-.1)*SR);y[k:k+len(z)]+=z
    return y+creak(d,240,330)*.12
def drag(d):              # a heavy sofa over tiles
    t=T(d);j=.6+.4*np.abs(np.sin(2*np.pi*5.5*t+2*np.sin(7*t)));return (ns(d,70,620)*1.0+creak(d,95,135)*.8+ns(d,900,3200)*.16)*j*env(d,.08,.12)
def siren(d,f0=620,f1=1180,w=.62):
    t=T(d);f=f0+(f1-f0)*(.5-.5*np.cos(2*np.pi*w*t));p=np.cumsum(f)/SR;return bp(np.sin(2*np.pi*p)+.4*np.sin(4*np.pi*p),300,2600)*env(d,.5,.6)
P=np.zeros(N)
js=open('shots.js').read();i=js.index('const BL=')+9;BL=json.loads(js[i:js.index(';',i)].replace('[.','[0.').replace('-.','-0.').replace(',.',',0.'))
for a_,k_ in BL:
    raw(F,knock(k_),a_%D,.55 if not(.1<a_<4) else .22);raw(X,thud(40,.7),a_%D,.28*k_ if a_>19 or a_<.1 else .08);raw(F,ns(.5,2500,8000)*np.exp(-T(.5)*9),a_%D+.05,.018*k_)
# 1. hook
raw(X,thud(33,1.6),.02,1.2);raw(F,sniff(.3),.30,.07);raw(F,breath(.35),1.05,.07);raw(F,cloth(.4),.15,.08)
add(F,slide(.9),1.80,.16);add(F,rattle(.8,7),1.9,.16);add(F,breath(.3),2.35,.07);add(X,whoosh(.3,200,3500),2.72,.4);add(F,grab(),2.93,1.2);add(X,thud(50,.9),2.93,.9);add(F,cloth(.35),2.95,.2);add(F,sniff(.3),3.02,.16);add(F,clunk(),3.36,.35)
add(F,cloth(.5),3.5,.16);add(F,thud(80,.3),3.62,.25);add(F,breath(.3),4.2,.05);add(F,cloth(.3),3.85,.10)
# 2. peephole
add(F,creak(.25,210,260),5.08,.06);add(F,cloth(.35),5.1,.13);add(X,whoosh(.3,300,3000),5.85,.35);add(X,thud(36,1.3),5.97,.8);add(O,breath(.7),6.1,.12);add(O,cloth(.5),6.4,.07);add(O,breath(.7),7.05,.12)
add(X,thud(44,.7),6.67,.9);add(X,tone(92,.5,6,(1,.8,.6,.5,.4)),6.67,.24)
# 3. the copied voice: digital shimmer that travels
def glitch(d):
    y=np.zeros(int(SR*d))
    for i in range(int(d*17)):
        k=int(i/17*SR);f=rg.choice([440,554,659,880,1318]);z=np.sign(np.sin(2*np.pi*f*T(.05)))*env(.05,.002,.01)*rg.uniform(.2,1);y[k:k+len(z)]+=z[:len(y)-k]
    return bp(y,300,4200)
add(X,glitch(2.0),8.4,.045);add(X,whoosh(1.9,300,5200),8.5,.5);add(X,glitch(1.5),10.4,.055);add(X,whoosh(1.5,150,2600),10.2,.7);add(F,sniff(.25),11.1,.09);add(F,cloth(.3),11.3,.07)
add(X,click(420,1.),12.14,.4);add(O,cloth(.5),12.3,.08);add(O,breath(.7),13.1,.09)
# 4. run and catch
add(F,breath(.25),14.1,.08);add(F,cloth(.4),14.68,.22);add(F,bang(),14.72,.9);add(F,grab(),14.8,1.0);add(F,bang(),15.05,.5);add(F,sniff(.35),15.3,.12)
add(F,cloth(.3),16.6,.12);add(F,cloth(.25),17.3,.10)
add(X,thud(34,1.3),18.62,.55);add(O,breath(.55),18.75,.10);add(X,tone(61,.9,2.5,(1,.6)),19.1,.16)
add(F,rattle(.85,12),19.72,.75);add(F,slide(.3),20.1,.12)
# 5. bolt, sofa, back door
add(F,cloth(.35),20.62,.18);add(F,breath(.3),20.7,.09);add(F,slide(.15),20.97,.6);add(F,clunk(),21.10,1.1);add(F,cloth(.3),21.4,.10);add(F,breath(.4),21.6,.10)
add(F,drag(1.5),22.0,.20);add(F,bang(),22.1,.5);add(F,bang(),22.9,.4);add(F,cloth(.9),22.2,.14);add(F,breath(.45),22.35,.12);add(F,thud(70,.5),23.42,1.0);add(F,clunk(),23.44,.3)
for t in(23.6,23.9,24.2):add(F,breath(.22),t,.07)
add(F,cloth(.3),24.4,.14);add(F,slide(.15),24.61,.6);add(F,clunk(),24.74,1.1);add(F,thud(95,.25),24.42,.4)
# 6. the call
for t in(25.16,):y=T(.06);add(P,np.sin(2*np.pi*1400*y)*env(.06,.003,.01),t,.07)
add(P,click(1800,.6),25.2,.4);y=T(3.0);add(P,ns(3.0,400,2800)*env(3.0,.02,.05),25.2,.006);add(F,bang(),25.3,.35);add(F,breath(.3),25.85,.05);add(F,bang(),26.6,.4);add(F,cloth(.3),26.6,.12)
for t in(28.3,28.75,29.2):add(F,cloth(.35),t,.16);add(F,breath(.3),t+.12,.10)
add(F,drag(.25),28.46,.3);add(F,drag(.25),28.88,.35);add(F,drag(.25),29.32,.4)
# 7. lights
add(O,siren(3.6),28.95,.085);add(O,siren(2.6,520,980,.62),31.5,.022);add(O,skid(.5,900,620),29.75,.10)
for i in range(4):add(O,breath(.26),30.0+i*.3,.10)
add(F,grab(),31.4,.5);add(F,cloth(.6),31.38,.2);add(F,bang(),31.5,.25);add(F,breath(.8),31.1,.13);add(F,sniff(.3),31.9,.08)
add(F,cloth(.35),32.1,.12);add(F,cloth(.3),32.95,.10);add(F,sniff(.25),33.2,.09);add(F,cloth(.3),33.2,.06)
# 8. the store room: a bolt that moves by itself
add(X,thud(32,1.8),33.87,.95);add(F,slide(1.1),34.2,.42);add(F,rattle(1.0,6),34.4,.34);add(F,creak(1.0,120,88),34.45,.12)
add(F,breath(.25),35.55,.09);add(F,breath(.25),36.1,.09);add(F,cloth(.35),36.5,.18);add(F,grab(),36.72,.8);add(F,slide(.18),36.72,.5);add(F,clunk(),36.88,.9);add(F,sniff(.35),37.15,.15);add(F,breath(.3),37.55,.10)
add(X,whoosh(1.25,150,3800),36.75,1.0)
# picture cuts and cards
for t in(3.45,7.8,10.4,13.95,15.75,20.6,22.0,23.5,25.15,28.25,29.8):add(X,whoosh(.34),t-.12,.16)
def pop():
    t=T(.1);return np.sin(2*np.pi*(320*t+2300*t*t))*np.exp(-t*34)
for t in(.02,7.97,8.1,16.22,16.36,20.66,23.56,25.21):add(X,pop(),t,.12)
for f,s_ in((170,0),(125,.15)):add(X,tone(f,.28,5,(1,.6,.4,.3)),11.9+s_,.13)
for t in(18.45,21.16,24.82,26.5):
    for i,f in enumerate((988,1319)):add(X,tone(f,.45,8),t+i*.08,.055)
# ---- night: crickets outside, a clock and a fridge hum inside
cr=np.sin(2*np.pi*4350*tt)*(np.sin(2*np.pi*27*tt)>0)*((tt*1.45)%1<.42)+.6*np.sin(2*np.pi*3870*tt)*(np.sin(2*np.pi*22*tt)>.1)*((tt*1.1+.4)%1<.5)
OUT=IP([0,5.9,6.0,7.75,7.85,10.35,10.45,12.1,12.2,13.9,14,18.55,18.65,19.65,19.75,29.75,29.85,31,31.1,38],[.15,.15,1,1,1,1,.15,.15,1,1,.15,.15,.8,.8,.12,.12,.8,.8,.15,.15])
A+=bp(cr,2500,7000)*.012*OUT+bp(rg.normal(size=N),120,700)*.014*OUT+(np.sin(2*np.pi*round(50*D)/D*tt)+.4*np.sin(2*np.pi*round(100*D)/D*tt))*.006
for i in range(int(D)):raw(A,click(3100,.5),i+.25,.030)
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
def warm(m,t,d,g):raw(M,tone(hz(m),d,1.4,(1,.45,.2,.08)),t,g)

# 1. cold cluster under the hook, then one string over the peephole
pad([33,34,40],0,5.95,.20,430,.006,.05,.05);pad([82,83],.3,5.9,.024,5200,.003,.3,.05,.9);hit((38,45,50,51),.04,.17);hit((58,59,64,65),2.93,.13);hearts(.5,5.9,.62,.60)
hit((34,41,46,47),5.97,.14,1.8);pad([88,89],5.95,7.8,.032,6500,.002,.1,.05,.6);hit((46,47,53,58),6.64,.12,1.0);pad([29,30],5.95,7.8,.16,380,.006,.1,.05)
# 2. the voice thief: pulsing low notes, climbing
for i in range(20):pluck([33,33,45,34][i%4],7.85+i*.215,.24,9,(1,.7,.5,.35,.2))
pad([45,46,52],7.8,12.1,.06,1200,.005,.4,.05,.6);pad([81,82],9.0,12.1,.026,5600,.003,1.6,.03,.9);hit((32,39,44,45),11.9,.12,1.2)
pad([32,33,38],12.12,15.7,.20,460,.007,.2,.05);pad([80,81,87],12.6,15.7,.030,5800,.003,1.4,.05,.9);hearts(12.2,15.6,.46,.66);hit((37,43,49,50),14.8,.13,1.3)
# 3. her question, then nothing at all
pad([33,39],15.75,18.55,.14,430,.006,.2,.04);hearts(15.9,18.5,.7,.5)
pad([91],18.65,19.7,.030,7000,.002,.25,.03,.4);heart(new(18.75),.9);heart(new(19.35),.95)
# 4. chase through the house
hit((34,41,46,47),19.72,.15,1.2);drums(20.0,25.15,.150,.21);pad([57,58,64],20.0,25.15,.055,1500,.004,.2,.1);pad([82,83],20.6,25.1,.026,5600,.003,.5,.05,.9);hit((38,45,50,51),21.1,.12,1.0);hit((39,46,51,52),24.74,.12,1.0)
drums(25.15,26.6,.20,.12);drums(26.6,29.8,.140,.23);pad([58,59,65],25.15,29.8,.055,1500,.004,.3,.1);pad([84,85],27.0,29.8,.034,6000,.003,1.5,.05,.9)
for t in(28.44,28.86,29.30):hit((33,40,45,46),t,.12,.7)
# 5. a breath of relief that is cut off
for t,ch in((29.85,(50,57,62,66)),(31.05,(48,55,60,64)),(32.1,(45,52,57,60))):pad(list(ch),t,t+1.5,.05,1500,.002,.25,.4)
for i,m in enumerate((74,78,81,79,76,72)):warm(m,new(30.0)+i*.30,1.0,.07)
pad([33,34],32.6,33.9,.10,380,.005,.9,.05)
# 6. the door: drone, rising glide, heart that quickens, into the first blow
hit((33,39,45,46),33.87,.17,2.0);pad([32,33,38],33.85,38,.24,440,.007,.3,.03);pad([80,81],34.3,38,.026,5600,.003,1.2,.02,.9);pad([87,88],35.6,38,.036,6600,.003,.8,.02,.9)
d=3.6;u=T(d);p=np.cumsum(165*2**(u/d*2.0))/SR;raw(M,((2*(p%1)-1)+.6*(2*(p*1.5%1)-1))*(u/d)**2*env(d,.1,.03),D-d,.042)
for t in D-np.r_[np.arange(.34,1.7,.34),np.arange(1.95,4.0,.46)]:heart(t,.95)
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
    s*={0.12:1.35,2.32:1.45,7.85:1.2,30.8:1.35}.get(round(o,2),1)   # lines that compete with blows, music or the siren
    if f=='papa' and o<10:s*=1.15
    (raw(VO,s,o) if f.endswith('x') else raw(VD if f in('abhinav','operator') else VI,s,o))
def rev(x,d,lo,hi,pre):
    n=int(d*SR);ir=ns(d,lo,hi)*np.exp(-T(d)*6.9/d);ir/=np.sqrt((ir**2).sum());return np.roll(np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(np.r_[ir,np.zeros(N-n)]),N),int(pre*SR))
V=VD+VI+rev(VI,.20,250,5000,.004)*.24+VO+rev(VO,.45,250,2600,.012)*.38
S=F+rev(F,.18,200,6000,.005)*.35+O+rev(O,.7,300,3000,.06)*.09+bp(P,350,3200)
e=np.convolve(V**2,np.ones(8001)/8001,'same')**.5;du=np.clip(e/.08,0,1)
XX=X+rev(X,1.1,120,5000,.02)*.18
lift=IP([0,18.5,18.7,19.7,20,29.8,30,33.6,33.9,38],[.85,.85,1.0,1.0,.85,.85,1.5,1.5,.9,.85]);ol=1.15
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
