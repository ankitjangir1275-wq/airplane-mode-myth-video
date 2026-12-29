# Sculpts the people as signed distance fields and saves meshes with baked colour + occlusion.
# Local axes: x = the person's left, y = up, z = forward. Head half-height = 1 unit.
import numpy as np,sys,os
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates,gaussian_filter
from concurrent.futures import ProcessPoolExecutor
V=lambda *a:np.array(a,np.float32)
def ell(p,c,r):
    q=(p-V(*c))/V(*r);k=np.sqrt((q*q).sum(-1));return (k-1)*min(r)*(1+0*k) if max(r)/min(r)<1.3 else k*(k-1)/np.maximum(np.sqrt(((q/V(*r))**2).sum(-1)),1e-4)
def cap(p,a,b,r0,r1=None):
    a,b=V(*a),V(*b);r1=r0 if r1 is None else r1;d=b-a;h=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-h[...,None]*d,axis=-1)-(r0+(r1-r0)*h)
def chain(p,pts,k=.05):
    d=None
    for (a,ra),(b,rb) in zip(pts,pts[1:]):
        e=cap(p,a,b,ra,rb);d=e if d is None else U(d,e,k)
    return d
def U(a,b,k=.1):h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def SUB(a,b,k=.05):return -U(-a,b,k)
def INT(a,b,k=.05):return -U(-a,-b,k)
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
sym=lambda p:np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)
def mesh(f,lo,hi,h,color,name,smooth=0,jaw=None,ao=.35):
    n=[int(np.ceil((b-a)/h))+1 for a,b in zip(lo,hi)];ax=[np.arange(m,dtype=np.float32)*h+a for m,a in zip(n,lo)]
    F=np.empty(n,np.float32)
    for i in range(0,n[0],16):F[i:i+16]=f(np.stack(np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij'),-1))
    if smooth:F=gaussian_filter(F,smooth)
    v,t,_,_=marching_cubes(F,0);P=(v*h+V(*lo)).astype(np.float32)
    smp=lambda Q:map_coordinates(F,((Q-V(*lo))/h).T,order=1,mode='nearest')
    e=h*1.2;N=np.stack([smp(P+V(*(e*(j==i) for j in range(3))))-smp(P-V(*(e*(j==i) for j in range(3)))) for i in range(3)],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    occ=np.zeros(len(P))
    for s,w in((.05,.5),(.12,.3),(.26,.2)):occ+=w*np.clip(1-smp(P+N*s*ao/.35)/(s*ao/.35),0,1)
    C=np.clip(color(P,N),0,1)*(1-.72*np.clip(occ,0,1))[:,None]
    J=np.zeros(len(P)) if jaw is None else jaw(P)
    np.savez_compressed(f'models/{name}.npz',P=P,N=N,C=C,J=J,t=t)
    with open(f'models/{name}.bin','wb') as o:
        o.write(np.array([len(P),len(t)],np.uint32).tobytes());o.write(P.astype(np.float32).tobytes());o.write((N*127).astype(np.int8).tobytes());o.write((C*255).astype(np.uint8).tobytes());o.write((J*255).astype(np.uint8).tobytes());o.write(b'\0'*(-(len(P)*7)%4));o.write(t.astype(np.uint32).tobytes())
    print(name,len(P),len(t),flush=True)
def noise(P,f,seed=0):
    r=np.random.default_rng(seed);s=0
    for i in range(7):
        w=r.normal(size=3);w*=f/np.linalg.norm(w);s=s+np.sin(P@w.astype(np.float32)+r.uniform(0,6))
    return s/7
EY=(.285,.07,.63);ER=.172
def head(o):
    g=o.get
    def f(p):
        q=sym(p);d=ell(p,(0,.33,-.12),(.75,.76,.88))
        d=U(d,ell(p,(0,-.2,.14),(.60*g('jw',1),.72,.64)),.28)
        d=U(d,ell(p,(0,-.52,.2),(.5*g('jw',1),.42,.52)),.2)
        d=U(d,ell(p,(0,-.86,.50),(.2,.15,.18)),.22)
        d=U(d,ell(q,(.40,-.17,.47),(.23,.21,.2)),.2)
        if g('jowl'):d=U(d,ell(q,(.40,-.62,.2),(.26,.26,.34)),.18)
        d=U(d,cap(q,(.08,.27,.76),(.44,.30,.58),.075,.05),.14)
        d=SUB(d,ell(q,(EY[0],EY[1],.84),(.2,.135,.2)),.13)
        # eyelid rims around the ball
        ball=np.linalg.norm(q-V(*EY),axis=-1)-(ER+.022);open_=ell(q,(EY[0]+.005,EY[1]-.004,.86),(.158,.098,.3))
        d=U(d,SUB(ball,open_,.03),.05);d=SUB(d,np.linalg.norm(q-V(*EY),axis=-1)-(ER+.004),.008)
        n=cap(p,(0,.2,.74),(0,-.17,.93),.06,.085);n=U(n,ell(p,(0,-.235,.95),(.108,.098,.1)),.08);n=U(n,ell(q,(.105,-.275,.86),(.068,.068,.085)),.07);n=U(n,cap(p,(0,-.32,.84),(0,-.4,.76),.03),.06)
        if g('fem'):n=n+.022
        d=U(d,n,.11);d=SUB(d,ell(q,(.055,-.335,.90),(.032,.03,.05)),.03)
        w=q[...,0];cv=.05*(w/.2)**2
        up=ell(np.stack([w,p[...,1]-cv*.35+.012*np.cos(w*30)*(w<.1),p[...,2]+.55*w*w],-1),(0,-.525,.765),(.235,.042,.075))
        lw=ell(np.stack([w,p[...,1]-cv*.6,p[...,2]+.55*w*w],-1),(0,-.632,.745),(.195,.055,.08))
        d=U(d,U(up,lw,.02),.05)
        d=SUB(d,ell(np.stack([w,p[...,1]-cv*.5,p[...,2]],-1),(0,-.575,.72),(.2,.016,.3)),.012);d=SUB(d,ell(p,(0,-.57,.45),(.23,.15,.22)),.02)
        if g('old'):
            d=SUB(d,cap(q,(.17,-.26,.86),(.33,-.6,.68),.012),.06);d=SUB(d,cap(q,(.17,-.155,.86),(.42,-.135,.735),.004),.03)
            for y in(.47,.58,.69):d=SUB(d,cap(q,(0,y,.76-(y-.45)*.42),(.36,y+.02,.62-(y-.45)*.42),.004),.035)
        ear=ell(q@R(-.18,'x'),(.77,.03,-.1),(.075,.215,.135));ear=SUB(ear,ell(q@R(-.18,'x'),(.845,.05,-.06),(.055,.13,.075)),.04);ear=U(ear,ell(q@R(-.18,'x'),(.79,-.15,-.05),(.05,.07,.06)),.05);d=U(d,ear,.05)
        nk=cap(p,(0,-.6,-.18),(0,-1.75,-.34),.40*g('nk',1),.46*g('nk',1));d=U(d,nk,.2);d=U(d,ell(p,(0,-1.03,.13),(.09,.1,.07)),.12)
        return d
    sk=V(*o['skin'])
    def col(P,N):
        q=sym(P);c=np.tile(sk,(len(P),1));g=lambda c0,r:np.exp(-(((q-V(*c0))/r)**2).sum(1))[:,None]
        red=V(1.10,.80,.72);c=c*(1+(red-1)*(.75*g((.40,-.16,.62),.2)+.75*g((0,-.25,.98),.15)+.7*g((.8,0,-.1),.2)))
        c=c*(1-.24*g((EY[0],EY[1]-.12,.78),V(.2,.09,.2))-.16*g((EY[0],EY[1]+.12,.78),V(.2,.09,.2)))
        w=q[:,0];cv=.05*(w/.2)**2;y=P[:,1]
        lip=np.maximum(ss(-(((w/.235)**2+((y-cv*.35+.525)/.052)**2)),-1.15,-.7),ss(-(((w/.2)**2+((y-cv*.6+.632)/.062)**2)),-1.15,-.7))*(P[:,2]>.55);c=c*(1-lip[:,None])+V(*o['lip'])*lip[:,None]
        inside=(P[:,2]<.70)&(np.abs(y+.57)<.17)&(w<.25)&(P[:,2]>.2)&(np.linalg.norm(P-V(0,-.57,.45),axis=1)<.32);c[inside]=V(.16,.03,.035)
        if o.get('stub'):
            m=ss(-y,.12,.36)*ss(P[:,2],-.1,.12)*ss(y,-1.05,-.86)*(1-lip)*(1-np.exp(-((w/.12)**2+((y+.25)/.14)**2)));m*=.62+.38*(np.random.default_rng(3).random(len(P))>.5);c=c*(1-(m*o['stub'][3])[:,None])+V(*o['stub'][:3])*(m*o['stub'][3])[:,None]
        return c*(1+.035*noise(P,9,1)+.03*noise(P,46,2))[:,None]
    def jaw(P):
        cv=.05*(P[:,0]/.2)**2*.5;below=P[:,1]<(-.575+cv);y=-P[:,1]
        w=np.where(below,ss(y,.45,.60)*ss(P[:,2],-.15,.3)*ss(P[:,1],-1.35,-.95),0);near=np.exp(-((np.abs(P[:,0])-.2)/.05)**2*(np.abs(P[:,0])>.2));wide=np.where(np.abs(P[:,0])<.2,1,near);k=ss(y,.62,.85);return w*(wide*(1-k)+k)
    mesh(f,(-.98,-1.75,-1.1),(.98,1.18,1.12),.0145,col,o['name']+'_head',jaw=jaw,smooth=.55)
    # scalp hair
    def hf(p):
        q=sym(p);d=ell(p,(0,.36,-.14),(.80,.80,.93));d=U(d,ell(p,(0,-.05,-.3),(.74,.6,.68)),.2)
        z=p[...,2];x=q[...,0]
        line=np.interp(z,[-.9,-.35,-.12,.0,.16,.3,.45,.62,.8],[-.5,-.5,-.2,-.1,.12,.42,.56,.63,.70])+g('rec',0)*ss(z,-.2,.5)*ss(x,.1,.45)*1.0
        d=INT(d,-(p[...,1]-line)*.75,.06)
        if g('bald'):d=SUB(d,ell(p,(0,.86,.12),(.66,.62,1.02)),.05)
        a=np.arctan2(p[...,0]-g('part',0),p[...,1]-.1) if not g('bald') else p[...,1]*2.2+z*1.6
        d=d+.004*np.sin(a*46+4*np.sin(z*5+a*2))
        if g('back'):d=U(d,ell(p,(0,-.35,-.62),(.62,.8,.42)),.18)
        if g('bun'):d=U(d,ell(p,(0,.12,-1.18),(.34,.33,.3)),.05)
        if g('braid'):
            for sx in(-1,1):
                w=p*V(sx,1,1);d=U(d,chain(w,[((.62,-.45,-.35),.2),((.80,-1.0,-.1),.17),((.86,-1.6,.25),.15),((.82,-2.2,.42),.1)],.04)+.028*np.sin(p[...,1]*22),.06)
        if g('vol'):d=U(d,ell(p,(g('part',0)*-.4,.86,.42),(.52,.24,.42)),.14)+0
        return np.maximum(d,-(np.where(True,ell(q,(.78,.0,-.08),(.1,.2,.12)),0)))
    hc=V(*o['hair']);mesh(hf,(-1.1,-2.4 if g('braid') else -1.25,-1.55),(1.1,1.32,1.0),.0145,lambda P,N:hc*(1+.45*noise(P*V(1.6,.7,.35),26,5)+.12*noise(P,60,6))[:,None],o['name']+'_hair')
def facial(o):
    hc=V(*o.get('fur',o['hair']));old=o.get('old')
    def strands(p,d,k):return d+k*np.sin(p[...,0]*70+p[...,1]*38+3*np.sin(p[...,1]*21))+k*.6*np.sin(p[...,0]*131-p[...,1]*60)
    def br(p):
        pts=[((.10,.235,.80),.036),((.21,.285,.775),.05),((.34,.295,.70),.042),((.47,.235,.585),.016)]
        return strands(p,chain(p*V(1,1,1),pts,.04),.002)
    def mo(p):
        q=sym(p);b=1.15 if not old else 1
        pts=[((.0,-.415,.86),.05*b),((.1,-.43,.85),.066*b),((.22,-.485,.775),.056*b),((.34,-.575,.66),.022)]
        return strands(q,chain(q,pts,.05),.003)
    if o.get('fem'):
        br=lambda p:chain(p,[((.11,.235,.80),.016),((.23,.295,.775),.021),((.37,.285,.69),.015),((.48,.225,.585),.007)],.03)
    c=lambda P,N:hc*(1+.35*noise(P*V(1,.5,.5),60,4))[:,None]
    mesh(br,(-.02,.1,.48),(.56,.4,.92),.0085,c,o['name']+'_brow');
    if not o.get('fem'):mesh(mo,(-.46,-.68,.5),(.46,-.28,1.0),.0095,c,o['name']+'_stache')
def R(a,ax):
    c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax],np.float32)
def fold(p,s=1):return s*(.022*np.sin(p[...,1]*7+3*np.sin(p[...,0]*2.2)+p[...,2]*3)+.014*np.sin(p[...,1]*13-p[...,0]*9+2*np.sin(p[...,2]*5)))
# torso + posed arms. arms: list of (shoulder, elbow, wrist); hands are separate meshes
def body(o):
    A=o['arms'];g=o.get
    def torso(p):
        q=sym(p);d=ell(p,(0,-2.75,-.36),(1.18*g('w',1),1.25,.72*g('b',1)));d=U(d,ell(p,(0,-3.9,-.2),(1.12*g('w',1),1.2,.80*g('b',1))),.4);d=U(d,cap(q,(.25,-1.72,-.36),(1.12*g('w',1),-2.1,-.38),.33,.34),.3);return d
    def f(p):
        d=torso(p)
        for s,e,w in A:d=U(d,U(cap(p,s,e,.36,.285),cap(p,e,w,.285,.215),.08),.22)
        d=d+fold(p,1)*ss(-p[...,1],1.9,2.4)
        nk=ell(p,(0,-1.42,-.27),(.50,.36,.48));d=SUB(d,nk,.06)
        q=sym(p);c=np.abs(ell(p,(0,-1.62,-.27),(.60,.42,.60)))-.03;c=INT(c,np.maximum(p[...,1]+1.36+.5*(p[...,2]>9),-1.98-p[...,1]),.03);vee=q[...,0]*1.0-(p[...,2]+.02)*0-( -1.38-p[...,1])*.62-.02;c=np.where(p[...,2]>.0,np.maximum(c,-vee),c);d=U(d,c,.035)
        op=np.where(p[...,2]>.05,ell(np.stack([p[...,0],p[...,1],p[...,2]],-1),(0,-1.72,.35),(.17,.36,.42)),9);d=SUB(d,op,.03)
        pl=np.abs(p[...,0]-.02)-.075;fr=(p[...,2]>.1)&(p[...,1]<-2.0);d=np.where(fr,d-.014*ss(-pl,-.012,.012),d)
        pk=np.maximum(np.abs(p[...,0]-.55)-.24,np.abs(p[...,1]+2.62)-.27);d=np.where(p[...,2]>.05,d-.016*ss(-pk,-.012,.012),d)
        return d
    sc=V(*o['shirt'])
    def col(P,N):
        c=np.tile(sc,(len(P),1))
        if g('check'):
            for ax,fq in((0,8.5),(1,8.5)):
                m=ss(np.cos(P[:,ax]*fq),.72,.8)*.45;c=c*(1-m[:,None])+V(*o['check'])*m[:,None]
        return c*(1+.05*noise(P,5,8)+.035*np.sin(P[:,0]*150)*np.sin(P[:,1]*150))[:,None]
    mesh(f,(-1.95,-4.3,-1.35),(1.95,-1.2,2.1),.026,col,o['name']+'_body',ao=.6,smooth=.5)
    sk=V(*o['skin'])
    for i,(H,(s,e,w)) in enumerate(zip(o['hands'],A)):
        fz=H['f'];pal=H['palm']
        def hd(p):
            d=cap(p,e,w,.19,.135);a,b,wd,th=pal;m=(V(*a)+V(*b))/2
            d=U(d,chain(p,[(w,.13),(a,.13)],.05),.1)
            for k in(-1,-.33,.33,1):
                off=V(*wd)*k;d=U(d,cap(p,V(*a)+off*.75,V(*b)+off,.105,.095),.08)
            for pts in fz:d=U(d,chain(p,pts,.03),.045)
            return d
        pts=np.array([list(w)]+[list(x[0]) for F in fz for x in F]);lo=np.minimum(pts.min(0),V(*w))-.42;hi=np.maximum(pts.max(0),V(*w))+.42
        tip=np.array([F[-1][0] for F in fz])
        def hc(P,N):
            d=np.min(np.linalg.norm(P[:,None]-tip[None],axis=2),1);return sk*(1+.10*np.exp(-(d/.12)**2)[:,None]*V(1,.1,.1)+.04*noise(P,24,3)[:,None])
        mesh(hd,lo,hi,.018,hc,f"{o['name']}_hand{i}",ao=.3)
# finger helper: from knuckle, list of joint offsets
def fing(k,js,r=.082):
    out=[(tuple(k),r)];p=np.array(k,float)
    for i,j in enumerate(js):p=p+np.array(j);out.append((tuple(p),r*(.94-.1*i)))
    return out
def grip(c,side):   # hand holding the wheel rim at c, coming from below/behind
    x,y,z=c;a=(x+side*.06,y-.02,z-.36);b=(x+side*.03,y+.12,z-.10);wd=(0.17*1,.0,0.0)
    fs=[fing((b[0]+k*.17,b[1]+.02-abs(k)*.02,b[2]),[(0,.05,.17),(0,-.13,.13),(0,-.15,-.05)],.08) for k in(-1,-.33,.33,1)]
    fs.append(fing((x-side*.17,y-.02,z-.24),[(-side*.1,.03,.13),(-side*.04,.05,.16)],.088))
    return dict(palm=(a,b,wd,0),f=fs)
def onchest(c):    # flat right hand pressed to the chest, fingers towards the person's left
    x,y,z=c;a=(x-.30,y-.02,z+.02);b=(x+.02,y+.02,z);wd=(0,.17,0)
    fs=[fing((b[0],b[1]+k*.17,b[2]),[(.2,.02+k*.02,-.02),(.16,.0,-.06),(.12,-.01,-.07)],.08) for k in(-1,-.33,.33,1)]
    fs.append(fing((x-.24,y+.16,z+.02),[(.06,.17,.0),(.05,.16,-.03)],.088))
    return dict(palm=(a,b,wd,0),f=fs)
RG=dict(name='raghu',skin=(.47,.285,.18),lip=(.40,.17,.13),hair=(.50,.49,.50),old=1,bald=1,jw=.96,nk=.92,stub=(.62,.60,.60,.55),shirt=(.60,.44,.24),w=1,b=1,
 arms=[((1.13,-2.15,-.36),(1.28,-3.15,.25),(.80,-2.98,1.10)),((-1.13,-2.15,-.36),(-1.28,-3.15,.25),(-.80,-2.98,1.10))],hands=[grip((.72,-2.85,1.52),1),grip((-.72,-2.85,1.52),-1)])
PP=dict(name='papa',skin=(.50,.30,.19),lip=(.46,.20,.16),hair=(.028,.022,.022),part=.3,vol=1,jw=1.09,jowl=1,nk=1.12,stub=(.16,.11,.09,.26),shirt=(.13,.27,.50),check=(.62,.70,.80),w=1.07,b=1.2,
 arms=[((1.2,-2.15,-.36),(1.42,-3.25,.0),(.9,-3.75,.75)),((-1.2,-2.15,-.36),(-1.45,-3.1,.2),(-.45,-2.72,.72))],hands=[onchest((.75,-3.72,.98)),onchest((.12,-2.62,.66))])
def atear(c,side):   # hand holding a phone against the cheek
    x,y,z=c;a=(x+side*.05,y-.42,z);b=(x+side*.07,y-.12,z+.02);wd=(0,0,.16)
    fs=[fing((b[0],b[1],b[2]+k*.16),[(side*.02,.2,0),(-side*.05,.14,.0),(-side*.05,.09,.0)],.07) for k in(-1,-.33,.33,1)]
    fs.append(fing((x+side*.02,y-.28,z+.2),[(-side*.02,.16,.08),(-side*.02,.15,.02)],.075))
    return dict(palm=(a,b,wd,0),f=fs)
lap=lambda s:grip((s*.45,-3.75,1.0),s)
GU=dict(name='guddi',fem=1,skin=(.56,.345,.215),lip=(.58,.22,.19),hair=(.03,.02,.018),part=0,vol=1,braid=1,jw=.9,nk=.72,shirt=(.62,.16,.22),check=(.85,.62,.30),w=.80,b=.9,
 arms=[((.92,-2.1,-.36),(1.25,-3.0,.25),(.98,-.95,.10)),((-.92,-2.1,-.36),(-1.15,-3.2,.1),(-.45,-3.85,.65))],hands=[atear((.95,-.28,.08),1),lap(-1)])
OP=dict(name='operator',fem=1,skin=(.53,.32,.20),lip=(.56,.17,.17),hair=(.025,.018,.016),part=.2,vol=1,bun=1,jw=.93,nk=.76,shirt=(.10,.30,.36),w=.86,b=.95,
 arms=[((.98,-2.1,-.36),(1.25,-3.2,.1),(.75,-3.8,1.0)),((-.98,-2.1,-.36),(-1.25,-3.2,.1),(-.75,-3.8,1.0))],hands=[grip((.7,-3.75,1.4),1),grip((-.7,-3.75,1.4),-1)])
if __name__=='__main__':
    os.makedirs('models',exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in[ex.submit(f,o) for f in(head,body,facial) for o in(RG,PP,GU,OP)]:r.result()
