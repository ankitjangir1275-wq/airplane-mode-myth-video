# Full sound: voices, foley for every movement, room tone and mood music. All effects are synthesised here.
# Footsteps come from steps.json (exact footfalls exported from the animation).
import numpy as np,subprocess,wave,json
SR=44100;TL=json.load(open('timeline.json'));D=TL['D'];N=int(SR*D);rg=np.random.default_rng(7)
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(a/np.maximum(f,1))**6)/(1+(f/b)**6);return np.fft.irfft(F*g,len(x))
def ns(d,a,b):
    x=bp(rg.normal(size=int(SR*d)),a,b);return x/(x.std()+1e-9)
def env(d,at=.005,re=.05):
    t=T(d);return np.minimum(1,np.minimum(t/at,(d-t)/re))
def add(b,x,t,g=1.):
    i=(int(t*SR)+np.arange(len(x)))%N;np.add.at(b,i,x*g)      # circular, so the loop is seamless
def tone(f,d,dec,h=(1,.3,.1)):
    t=T(d);return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-t*dec)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)
F=np.zeros(N);O=np.zeros(N);X=np.zeros(N);M=np.zeros(N);A=np.zeros(N)  # indoor foley, outdoor foley, dry effects, music, ambience
# ---- foley building blocks
def step(w,run,out):
    k={'DADI':.62,'PAPA':1.,'MUMMY':.75,'CHINTU':.55,'PINKY':.48}[w];d=.26;t=T(d);v=rg.uniform(.9,1.1)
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
# ---- footsteps, with the clothes that move with each step
for t,w,run,out,dist in json.load(open('steps.json')):
    b=O if out else F;g=.55*(6/max(4.,dist))**.8;add(b,step(w,run,out),t,g)
    add(b,cloth(.24+.1*(1-run),6200 if w=='MUMMY' else 4200),t-.06,(.042+.05*run)*(1.7 if w in('MUMMY','DADI') else 1)*g*1.6)
    if w=='MUMMY':add(b,bang(),t+.02,.34*g)
# ---- scene by scene
for t in(.05,.62):add(F,sniff(),t,.055)
swipe(1.1,.07);swipe(1.5,.06);add(F,cloth(.9),2.0,.05);add(F,click(1500,.5),3.12,.35)                     # finger rests on the switch
for i in range(9):add(F,click(3200,.2),3.14+i*.017*2,.10)                                                  # nervous rattle
add(F,grab(),4.42,.75);add(F,cloth(.55,6500),4.50,.16);add(F,cloth(.4),4.78,.12);add(F,step('PINKY',1,0),4.63,.6);add(F,breath(.45),5.02,.05);swipe(5.35,.06)
hg=np.zeros(N);tt=np.arange(N)/SR                                                                           # the leak: hiss until the regulator is closed
lev=np.interp(tt,[0,2,3.3,6.0,6.15,7.7,7.76,10.2,10.3,15.4,15.6,20,23.9,24.0,24.42,24.93,24.98,D-2.4,D],[.5,.5,.5,.5,2.2,1.5,0,0,0,0,.45,.4,.4,1.7,1.7,.25,0,0,0])
hs=bp(rg.normal(size=N),3200,11000);hs/=hs.std();hg=hs*lev*(1+.12*np.sin(2*np.pi*9*tt));F+=hg*.017
# imagined fire
r=T(1.55);add(X,ns(1.55,200,5000)*(r/1.55)**3,6.2,.10);add(X,thud(34,2.2),7.75,1.15);add(X,ns(1.6,60,1200)*np.exp(-T(1.6)*3),7.75,.38)
fire=ns(2.55,70,1500)*(.7+.3*np.sin(2*np.pi*3.1*T(2.55)))*env(2.55,.08,.25);add(X,fire,7.75,.13)
for _ in range(60):add(X,click(rg.uniform(900,3500),.6),7.8+rg.random()*2.3,rg.uniform(.05,.22))
add(X,tone(5200,2.0,1.3,(1,)),8.0,.018);add(F,breath(.4),8.5,.05);rv=(whoosh(.7,200,3500))[::-1];add(X,rv,9.75,.35)
# inside the switch
h=T(5.2);hum=(np.sin(2*np.pi*50*h)+.6*np.sin(2*np.pi*100*h)+.3*np.sin(2*np.pi*150*h))*env(5.2,.3,.1);add(X,hum,10.25,.045)
add(X,creak(.7,60,120),11.0,.10);add(X,click(700,1.),11.7,.9);add(X,thud(90,.3),11.7,.5)
z=T(2.2);arc=((z*100)%1<.35)*ns(2.2,1200,12000)*(rg.random(len(z)//441+1).repeat(441)[:len(z)]>.35)*env(2.2,.002,.1);add(X,arc,11.72,.085)
for i in range(26):add(X,tone(rg.uniform(500,1300),.09,45,(1,.2)),12.1+i*.085,.05)
add(X,thud(40,1.6),14.35,1.0);add(X,ns(1.25,80,2600)*np.exp(-T(1.25)*2.2),14.35,.30)
# Mummy at the fan switch, Papa slides in
add(F,bang(),17.0,.4);swipe(16.95,.07);add(F,click(1500,.4),17.4,.25);add(F,grab(),18.28,.25);add(F,bang(),18.25,.55);add(F,cloth(.4,6200),18.2,.12)
for i in range(5):add(F,cloth(.16),19.35+i*.18,.06)
# Chintu's matchbox
for i in range(9):
    for _ in range(5):add(F,click(rg.uniform(3500,6500),.35),20.95+i*.15+rg.random()*.05,.16)
add(X,thud(60,.5),22.33,.6)
for t in(22.4,22.5,22.62):add(F,cloth(.35),t,.09)
add(F,grab(),23.2,.9);add(F,cloth(.4,6500),23.22,.13);add(F,step('CHINTU',1,0),23.52,.6)
for _ in range(10):add(F,click(rg.uniform(3500,6500),.4),23.3+rg.random()*.35,.18)
# regulator, window
add(F,cloth(.5),23.95,.12);add(F,step('PAPA',.4,0),24.12,.5);add(F,step('PAPA',.4,0),24.32,.4);add(F,grab(),24.38,.35)
for i in range(11):add(F,click(1700+30*i,.5),24.45+i*.045,.34)
add(F,click(950,1.2),24.95,1.0);add(F,thud(110,.2),24.95,.35);add(F,breath(.4),25.0,.06)
add(F,click(1200,.8),25.46,.7);add(F,creak(.62,95,260),25.52,.13);add(F,creak(.5,140,330),25.6,.08);add(F,bang(),25.55,.4)
for t in(26.18,26.23):add(F,thud(130,.22),t,.45);add(F,click(800,.8),t,.4)
w=T(1.1);add(X,ns(1.1,250,1400)*np.sin(np.pi*w/1.1),25.9,.045)                                             # night air comes in
add(O,creak(.35,160,240),26.6,.07);add(O,thud(85,.3),26.72,.5)
for t in(27.0,27.6,28.1):add(O,breath(.4),t,.055)
# the call: keys, ring, line click, line noise
P=np.zeros(N)
for i,(a,b) in enumerate(((697,1209),(852,1477),(941,1336),(770,1477))):
    y=T(.11);add(P,(np.sin(2*np.pi*a*y)+np.sin(2*np.pi*b*y))*env(.11,.004,.01),28.62+i*.17,.10);add(O,click(2600,.3),28.62+i*.17,.2)
add(O,cloth(.35),28.55,.08);add(O,bang(),28.6,.5);add(O,bang(),29.3,.2)
for t in(29.4,29.85):y=T(.32);add(P,np.sin(2*np.pi*400*y)*(1+.6*np.sin(2*np.pi*25*y))*env(.32,.01,.02),t,.055)
add(P,click(1800,.6),30.17,.4);y=T(5.8);add(P,ns(5.8,400,2800)*env(5.8,.02,.05),30.2,.006);add(O,bang(),32.5,.25);add(O,cloth(.3),33.2,.05)
# one is missing: everyone turns, Papa runs back
add(O,cloth(.35),36.2,.06);add(O,breath(.45),37.05,.07);add(O,sniff(.3),37.3,.06)
for t in(37.4,37.5,37.62):add(O,cloth(.34),t,.09)
add(O,bang(),37.45,.45);add(O,cloth(.5),37.85,.12)
# inside, in the dark: slow slippers (from the animation), old door, breathing, a hand along the wall
add(F,creak(.9,70,150),38.72,.10);add(F,bang(),40.9,.25);add(F,cloth(.7),41.0,.08);add(F,breath(.7),39.75,.035);add(F,breath(.7),41.9,.04)
for i in range(7):add(F,cloth(.16,3000),42.45+i*.14,.035)
add(F,bang(),42.5,.3)
add(X,ns(1.65,300,6000)*(T(1.65)/1.65)**2.5,42.35,.10)
# picture cuts and cards
for t in(3.28,15.5,20.15,23.92,26.58,28.47,30.15,32.2,34.32,36.05,38.66,42.36):add(X,whoosh(.34),t-.12,.17)
def pop():
    t=T(.1);return np.sin(2*np.pi*(320*t+2300*t*t))*np.exp(-t*34)
for t in(.3,15.8,16.42,21.27,24.03,24.12,25.47,26.72,27.72):add(X,pop(),t,.13)
for t in(15.95,18.4,23.1):
    for f,s in((170,0),(125,.15)):add(X,tone(f,.28,5,(1,.6,.4,.3)),t+s,.11)
for t in(25.0,26.3,27.6,29.5):
    for i,f in enumerate((988,1319)):add(X,tone(f,.45,8),t+i*.08,.07)
# ---- ambience: humming fridge and clock indoors, crickets outside
def gate(a,b,f=.12):return np.interp(tt,[a-f,a+f,b-f,b+f],[0,1,1,0]) if a>0 else np.interp(tt,[0,b-f,b+f],[1,1,0])
ind=np.clip(gate(0,7.75)+gate(15.55,26.6)+gate(38.7,D+1),0,1);outd=gate(26.6,38.7)+.25*gate(25.9,26.6)
A+=(np.sin(2*np.pi*50*tt)*.006+bp(rg.normal(size=N),40,260)*.03)*ind
for i in range(int(D)):add(F,click(2900 if i%2 else 2400,.25),i+.5,.05*float(np.interp(i+.5,tt[::441],ind[::441])))
cr=np.sin(2*np.pi*4350*tt)*(np.sin(2*np.pi*27*tt)>0)*((tt*1.45)%1<.42)+.6*np.sin(2*np.pi*3870*tt)*(np.sin(2*np.pi*22*tt)>.1)*((tt*1.1+.4)%1<.5);A+=bp(cr,2500,7000)*.011*outd+bp(rg.normal(size=N),120,700)*.010*outd
# ---- mood music
hz=lambda m:440*2**((m-69)/12)
def pad(ms,a,b,g,cut=900,det=.004,at=.5,re=.5,tr=0):
    d=b-a;t=T(d);y=np.zeros(len(t))
    for m in ms:
        for q in(-1,1):y+=2*((hz(m)*(1+q*det)*t+rg.random())%1)-1
    y=bp(y,40,cut)*env(d,at,re);y*=(1-tr/2+tr/2*np.sin(2*np.pi*6.5*t)) if tr else 1;add(M,y/len(ms),a,g)
def heart(t,g=.8):add(M,thud(46,.35),t,g);add(M,thud(42,.35),t+.24,g*.7)
def pluck(m,t,g=.2,dec=7,h=(1,.5,.25,.12)):add(M,tone(hz(m),.6,dec,h),t,g)
# horror: low cluster, trembling high strings, heartbeat (wraps over the loop)
pad([33,34,40],0,3.28,.17,420,.006,.06,.03);pad([82,83],0,3.28,.020,5000,.003,.5,.03,.9)
for i,t in enumerate(np.arange(.02,3.0,.82)):heart(t,.55)
for m in(58,59,64,65):add(M,tone(hz(m),1.0,3.5,(1,.7,.5,.4,.3)),3.32,.09)                                    # sting: stop!
pad([45,46],3.4,6.0,.07,500,.005,.2,.3)
pad([33,34,39],6.0,10.2,.20,480,.007,.3,.25);pad([80,81,86],6.1,10.2,.030,5200,.003,1.3,.2,.9)
for t in np.arange(6.1,7.7,.5):heart(t,.6)
for i in range(16):add(M,thud(52,.3),7.9+i*.145,.35)
# inside the switch: ticking pulse
pad([36,43],10.3,15.5,.09,380,.004,.4,.2);pad([72,73],12.0,14.35,.018,4000,.003,1.2,.05,.8)
for i in range(16):pluck(48 if i%4 else 60,10.4+i*.25,.13,14)
# cheerful, a little silly
for i,m in enumerate([60,64,67,72,71,67,64,65,69,72]):pluck(m,15.65+i*.25,.17,10);pluck(m-12 if i%2==0 else m-5,15.65+i*.25,.12,12)
t=T(.35);add(M,ns(.35,500,4000)*np.sin(2*np.pi*14*t)*env(.35),18.18,.10)                                    # record scratch
for i,m in enumerate((63,62,61,60)):add(M,tone(hz(m),.36,4,(1,.6,.35,.2)),19.05+i*.24,.10)
wt=0
for m,d in((76,.2),(79,.2),(84,.34),(83,.2),(79,.2),(81,.2),(83,.2),(84,.46)):                                # Chintu whistles in
    y=T(d);add(M,np.sin(2*np.pi*hz(m)*y+.35*np.sin(2*np.pi*6*y)/1)*env(d,.03,.05)+ns(d,3000,6000)*.02*env(d,.03,.05),20.2+wt,.045);wt+=d
for i in range(8):pluck([60,67,64,67][i%4],20.2+i*.26,.13,11)
for m in(48,54,59,60):add(M,tone(hz(m),.9,3,(1,.7,.5,.4,.3)),22.34,.09)
# action
for i in range(int((30.1-23.95)/.1875)):
    t=23.95+i*.1875;pluck([45,45,57,45,48,45,55,52][i%8]-(0 if t<27 else 2 if t<28.5 else 0),t,.17,13,(1,.7,.5,.35,.2))
    if i%4==0:add(M,thud(50,.3),t,.5)
    if i%4==2:add(M,ns(.12,1500,8000)*np.exp(-T(.12)*40),t,.06)
pad([57,60,64],23.95,30.15,.035,1400,.003,.4,.4);pad([53,57,60],30.15,36.1,.035,1000,.003,.4,.3)
# suspense ending: music stops dead, a low sting, then only a heartbeat, a trembling string and a riser until the click
for m in(34,41,46,47):add(M,tone(hz(m),2.2,1.6,(1,.7,.5,.4,.3)),37.38,.13)
add(X,thud(34,1.8),37.38,.9)
pad([33,34,39],38.6,44.0,.16,430,.007,.8,.02);pad([81,82],39.4,44.0,.020,5200,.003,1.6,.02,.9);pad([87,88],42.3,44.0,.020,6500,.003,1.2,.02,.9)
for t in np.r_[np.arange(38.9,42.3,.85),np.arange(42.4,43.9,.42)]:heart(t,.85)
# ---- voices, placed in the room they are spoken in
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
VD=np.zeros(N);VI=np.zeros(N);VO=np.zeros(N)
for f,a,b,o,_ in TL['lines']:
    x=load(f);act=np.abs(x)>.03;x=x*(.17/np.sqrt((x[act]**2).mean()));x=np.tanh(x*1.1)/1.1;s=x[int(a*SR):int(b*SR)].copy();n=int(.02*SR);s[:n]*=np.linspace(0,1,n);s[-n:]*=np.linspace(1,0,n)
    if f.startswith('operator'):s=np.tanh(bp(s,420,3000)*2.6)*.42
    if f=='mummy' and a>1.5:s*=.8
    if f=='papa2':s=bp(s,160,1500)*1.25          # shouted from outside, heard through the wall
    add(VD if f in('abhinav','operator','operator2') else VO if 26.6<a+o<38.6 else VI,s,a+o)
def rev(x,d,lo,hi,pre):
    n=int(d*SR);ir=ns(d,lo,hi)*np.exp(-T(d)*6.9/d);ir/=np.sqrt((ir**2).sum());L=N+n;y=np.fft.irfft(np.fft.rfft(np.r_[x,np.zeros(n)],L)*np.fft.rfft(np.r_[np.zeros(int(pre*SR)),ir],L+0) if 0 else np.fft.rfft(np.r_[x,np.zeros(n)],L)*np.fft.rfft(ir,L),L);y[:n]+=y[N:N+n];return np.roll(y[:N],int(pre*SR))
V=VD+VI+rev(VI,.42,200,5500,.012)*.20+VO+rev(VO,.7,300,3000,.06)*.05
S=F+rev(F,.45,200,6500,.010)*.34+O+rev(O,.6,300,3000,.05)*.07+bp(P,350,3200)
e=np.convolve(np.r_[V[-4000:],V,V[:4000]]**2,np.ones(8001)/8001,'same')[4000:-4000]**.5;du=np.clip(e/.08,0,1)
XX=X+rev(X,1.1,120,5000,.02)*.18
lift=np.interp(tt,[15.4,15.7,22.2,22.4,23.8,24.0,30.0,30.2,36.0,36.2],[1,2.0,2.0,1,1,1.25,1.25,1.6,1.6,1.0]);ol=np.interp(tt,[28.3,28.6,38.5,38.7],[1,1.7,1.7,1.15])
g=.8/np.abs(V).max();mu=M*.62*lift*(1-.55*du);fo=(S*ol*(1-.18*du)+XX*(1-.58*du))*.92;mix=V*g+mu+fo+A*ol
mix*=np.interp(tt,[0,.012,43.99,44.012],[0,1,1,0])                       # the click cuts everything
e2=np.zeros(N);add(e2,click(700,1.),43.965,.9);add(e2,click(1900,1.),43.97,.7);add(e2,thud(38,1.0)*env(1.0,.002,.4),44.28,.75);mix+=e2
mix=np.tanh(mix*1.2)/1.2
for n,y in(('V',V*g),('music',mu),('foley',fo)):print(n,'rms dB by 3 s:',[round(20*np.log10(y[int(i*SR):int((i+3)*SR)].std()+1e-6)) for i in range(0,45,3)])
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes());w.close()
