import sys,os,subprocess;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import cv2,numpy as np,edl
from edl import S,N,B,BAR
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1);W,H=1080,1920
blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
def bigblur(x,s,k=8):
    y=cv2.resize(x,(x.shape[1]//k,x.shape[0]//k),interpolation=cv2.INTER_AREA);return cv2.resize(blur(y,s/k),(x.shape[1],x.shape[0]))
def text(s,w=None,h=None,outline=0,track=0):
    f=ImageFont.truetype('anton.ttf',500);d=ImageDraw.Draw(Image.new('L',(1,1)));b=d.textbbox((0,0),s,font=f,stroke_width=outline)
    im=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20));q=ImageDraw.Draw(im)
    if outline:
        q.text((10-b[0],10-b[1]),s,font=f,fill=255,stroke_width=outline,stroke_fill=255);z=Image.new('L',im.size);ImageDraw.Draw(z).text((10-b[0],10-b[1]),s,font=f,fill=255)
        im=Image.fromarray(np.asarray(im)-np.asarray(z))
    else:q.text((10-b[0],10-b[1]),s,font=f,fill=255)
    a=np.asarray(im);w=w or int(a.shape[1]*h/a.shape[0]);h=h or int(a.shape[0]*w/a.shape[1])
    return cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA).astype('f4')/255
def put(im,a,col,cx,cy,g=1,add=False):
    h,w=a.shape;x=int(cx-w/2);y=int(cy-h/2);x0,y0,x1,y1=max(0,x),max(0,y),min(im.shape[1],x+w),min(im.shape[0],y+h)
    if x1<=x0 or y1<=y0:return
    m=a[y0-y:y1-y,x0-x:x1-x,None]*g;r=im[y0:y1,x0:x1];c=np.array(col,'f4')
    im[y0:y1,x0:x1]=r+m*c if add else r*(1-m)+c*m
rngn=np.random.default_rng(3)
GR=[rngn.normal(0,1,(H//2,W//2)).astype('f4') for _ in range(6)];GR=[cv2.resize(g,(W,H)) for g in GR]
def fog(seed):
    r=np.random.default_rng(seed);o=0
    for k,a in ((4,1),(9,.6),(20,.35),(45,.18)):o=o+a*cv2.resize(r.random((k,k*2)).astype('f4'),(2400,1920),interpolation=cv2.INTER_CUBIC)
    o=(o-o.min())/(o.max()-o.min());return np.clip((o-.35)*1.8,0,1)
FOG=[fog(1),fog(2)]
yy,xx=np.mgrid[0:H,0:W].astype('f4');VIG=1-.55*np.clip(((xx/W-.5)**2*2.2+(yy/H-.5)**2*2)-.12,0,1)
# ---------- hero photo ----------
P=cv2.imread('carhi.png').astype('f4')/255;PH,PW=P.shape[:2];k=PW/940
CM=cv2.imread('carmask.png',0).astype('f4')/255;CM=cv2.resize(CM,(PW,PH),interpolation=cv2.INTER_CUBIC);CM=np.clip((blur(CM,1.2)-.35)/.45,0,1)
hsv=cv2.cvtColor(P,cv2.COLOR_BGR2HSV)
def poly(pts):
    m=np.zeros((PH,PW),'f4');cv2.fillPoly(m,[(np.array(p)*k).astype(int) for p in pts],1);return m
DRL=poly([[(72,776),(182,826),(150,900),(112,942),(62,938)],[(738,822),(812,764),(836,912),(796,920),(768,880)]])*np.clip((P.min(2)-.62)/.22,0,1)*np.clip((.22-hsv[...,1])/.1,0,1)
DRL=blur(DRL,1)
LAMP=poly([[(72,776),(182,826),(150,900),(112,942),(62,938)],[(738,822),(812,764),(836,912),(796,920),(768,880)]])
AMB=poly([[(76,1008),(186,1025),(150,1062),(80,1050)],[(748,1004),(824,986),(830,1016),(790,1036)]])*np.clip((hsv[...,1]-.55)/.2,0,1)*np.clip((hsv[...,2]-.5)/.2,0,1)
PRJ=np.zeros((PH,PW),'f4')
for x,y,r in ((89,858,11),(96,895,9),(786,828,10),(800,850,9)):cv2.circle(PRJ,(int(x*k),int(y*k)),int(r*k),1,-1)
PRJ=blur(PRJ,5)
def glow(m):return bigblur(m,14,4)*1.2+bigblur(m,60)*1.6+bigblur(m,190,16)*1.8
GD,GA=glow(DRL),glow(AMB*.8);GP=glow(PRJ)
st=np.zeros((PH,PW),'f4')
for x,y in ((92,870),(792,840)):st+=np.exp(-((np.arange(PH)[:,None]/k-y)/3.2)**2)*np.exp(-np.abs(np.arange(PW)[None]/k-x)/150)
STREAK=st.astype('f4')
py,px=np.mgrid[0:PH,0:PW].astype('f4')/k
FLOOR=np.exp(-((px-470)/420)**2)*np.clip((py-1090)/90,0,1)*np.exp(-np.clip(py-1100,0,None)/330)
lum=P.mean(2,keepdims=True)
BGN=(lum*.75+P*.25)
edge=np.clip(CM-np.roll(bigblur(CM,22,4),26,0),0,1);edge*=(1-np.clip((py-1000)/80,0,1))
CARBW=np.clip(P*1.0,0,1)
def hero(amb,lamp,am,red,txt=None,tp=1.0,floor=1,zoom=1.0,cy=.47,f=0,par=0,reveal=0,cx=.5):
    """relit photo. amb: ambient on car, lamp: headlight power, am: amber power, red: back glow"""
    bl,rd=np.array([1.15,.95,.8],'f4'),np.array([.10,.06,1.],'f4')
    bg=BGN*(.05+.10*amb)*bl
    sky=np.clip(1.15-py/900,0,1)[...,None]
    fg=np.roll(FOG[0],f*5,1)[:, :1080]*.6+np.roll(FOG[1],-f*7,1)[:, :1080]*.6
    fg=cv2.resize(fg,(PW,PH))[...,None]
    halo=np.exp(-(((px-470)/430)**2+((py-560)/330)**2))[...,None]
    bg=bg+BGN*rd*red*(.35*sky+.8*halo)+rd*red*(halo*.55*(.35+fg)+.12*sky*fg)
    if par:bg=cv2.warpAffine(bg,cv2.getRotationMatrix2D((PW/2,PH*.5),0,1+par),(PW,PH))
    bg=bg+BGN*FLOOR[...,None]*np.array([1.,.96,.9],'f4')*lamp*1.0*floor+BGN*rd*red*FLOOR[...,None]*.5
    if txt is not None:
        g=np.zeros((PH,PW,1),'f4')
        for a,tx,cyy,col,o in txt:
            put(bg,a,col,tx*k,cyy*k,o);
            put(g,a,(1,),tx*k,cyy*k,o,True)
        bg+=bigblur(g[...,0],45)[...,None]*rd*.9
    car=CARBW*(amb*np.array([1.06,1.,.97],'f4'))+edge[...,None]*rd*red*.9+CARBW*rd*red*.10
    car=car*(1-LAMP[...,None]*(1-min(1,.25+lamp))*.6)
    im=bg*(1-CM[...,None])+car*CM[...,None]
    im=im+((DRL*1.0+GD*.62)[...,None]*np.array([1.,.96,.92],'f4')+STREAK[...,None]*np.array([1.,.7,.55],'f4')*.55+(PRJ*.9+GP*.35)[...,None]*np.array([.95,1.,1.],'f4'))*lamp
    im=im+(AMB*.8+GA*.55)[...,None]*np.array([.05,.45,1.],'f4')*am
    if reveal>0:im=im*(1-reveal)+P*reveal
    s=H/PH*zoom;M=np.float32([[s,0,W/2-PW*s*cx],[0,s,H/2-(cy*PH)*s-(0.5-cy)*H*1.0]])
    M[1,2]=min(0,max(H-PH*s,M[1,2]));return cv2.warpAffine(im.astype('f4'),M,(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR)
# ---------- footage ----------
from functools import lru_cache
@lru_cache(12)
def fr(i):return cv2.imread(f'sr/{i}.jpg')
def grade(x,red=.0):
    x=np.clip(x,0,1);l=x.mean(2,keepdims=True);sat=x.max(2,keepdims=True)-x.min(2,keepdims=True)
    isred=np.clip((x[...,2:]-np.maximum(x[...,:1],x[...,1:2])-.10)*6,0,1)
    y=l*.72+x*.28;y=y*(1-isred)+np.clip(l+(x-l)*1.7,0,1)*isred
    y=np.clip((y-.045)*1.08,0,1);y=y**(.62+.38*np.clip(y*2.2,0,1));y=y*y*(3-2*y)*.45+y*.55
    y=y*np.array([1.05,.99,.965],'f4')
    return (y+(1-l)*np.array([.022,.006,.012],'f4'))*(1-red)+red*(l**1.5*np.array([.16,.10,1.25],'f4')+np.clip(l-.8,0,1)*.8)
def crop(i,cx,cy,z,ow,oh):
    a=fr(i);s=max(oh/1440*z,ow/2544*z);w,h=ow/s,oh/s
    x=min(max(cx*2544-w/2,0),2544-w);y=min(max(cy*1440-h/2,0),1440-h)
    M=np.float32([[s,0,-x*s],[0,s,-y*s]]);return cv2.warpAffine(a,M,(ow,oh),flags=cv2.INTER_AREA).astype('f4')/255
DIS=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def multi(ix,*a):
    A=crop(ix[0],*a)
    if len(ix)<2:return A
    C=crop(ix[-1],*a);h,w=A.shape[:2];q=lambda x:cv2.cvtColor((cv2.resize(x,(w//4,h//4),interpolation=cv2.INTER_AREA)*255).astype('u1'),cv2.COLOR_BGR2GRAY)
    fl=cv2.resize(bigblur(DIS.calc(q(A),q(C),None),16,4),(w,h))*4
    gx,gy=np.meshgrid(np.arange(w,dtype='f4'),np.arange(h,dtype='f4'));o=0
    for t in np.linspace(0,1,12).tolist():o=o+cv2.remap(A,gx-fl[...,0]*t,gy-fl[...,1]*t,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return o/12
T_CR=text('CRETA',w=int(800*k),h=int(400*k));T_KH=text('KHATARNAK',w=int(810*k),h=int(330*k))
T_SM=text('CRETA',h=250);T_OL=text('CRETA',h=250,outline=7);T_GJ=text('GJ 12',w=920,h=560)
RED=(.10,.07,.95);WHT=(.97,.97,.97)
def pulse(f,p=B,d=4.):return float(np.exp(-(f%p)/d))
def frame(f):
    sh=0;ca=0;fl=0;zm=1.;rd=0
    if f<112:
        on=0
        if f>=4:on=[1,.15,.9,.1,.3,1,1][min(f-4,6)]
        if f>=28:on=1
        lamp=on*(.55+.45*min(1,max(0,f-4)/50));blink=1.0 if f>=28 and ((f-28)//B)%2==0 else 0
        bb=blink*min(1,((f-28)%B+1)/2) if f>=28 else 0
        im=hero(.03+.12*min(1,f/112)*(f>=4)+.02*lamp,lamp,bb,max(0,(f-56)/56)*.55,zoom=1.20-.13*(f/112)**.8,cy=.50,f=f)
        if f==4:fl=.03
        zm=1+.02*pulse(f);ca=2
        if f>=106:zm*=1+.05*(f-105)
    elif f<224:
        if f>=210:
            # breath: only the lights, pulsing out of black
            p=(f-210)/14;im=hero(.0,.35*(1-p)**1.5,0,.0,zoom=1.08+.08*p,cy=.50,f=f);ca=3
        else:
            s=next(s for s in S if s['a']<=f<s['b']);ix,t=edl.src(s,f);p=(f-s['a'])/(s['b']-s['a']);n=f-s['a']
            z=s['z']*(1.04+.10*p+.16*np.exp(-n/1.8))
            im=grade(multi(ix,edl.cxat(s,t),s['cy'],z,W,H),.9*(f>=168)*((f-168)//7%2));fl=.45*np.exp(-n/1.3);ca=3+14*np.exp(-n/2);sh=6*(f>=168)
    elif f<336:
        n=f-224;b=pulse(n);app=min(1,n/3)
        if n<56:tx=[(T_CR,470,345,WHT if (n//B)%2==0 else RED,app)]
        else:
            tx=[(T_CR,470,345,RED if (n//B)%2==0 else WHT,1)]
        blink=1.0 if (n//B)%2==0 else .0
        im=hero(.62+.18*b,.75+.45*b,blink,(.75+.6*b)*(1 if tx[0][3]==WHT else .30),tx,zoom=1.0+.10*(n/112)+.5*np.exp(-n/2.2),cy=.42,f=f,par=.05*n/112)
        sh=26*np.exp(-n/7)+7*b;ca=5+34*np.exp(-n/5)+8*b;fl=1.0*np.exp(-n/2.2)+.10*b;zm=1+.035*b
        if n in(98,99,100):im=im[...,::-1]*0+(1-np.clip(im,0,1).mean(2,keepdims=True))*np.array([.3,.25,1.],'f4')
    elif f<392:
        n=f-336;im=np.zeros((H,W,3),'f4');b=pulse(n)
        for j in range(3):
            m=n-j*B
            if m<0:continue
            e=1-np.exp(-m/2.2);act=1 if n>=42 else (1 if m<B else .38)
            q=grade(crop(edl.tri(j,f),.5,.5,1.06+.06*m/56,1080,630))*act
            q=q+.5*np.exp(-m/1.5);y=5+640*j;off=int((1-e)*1080)*(-1)**j
            q=np.roll(q,off,1)
            if off>0:q[:,:off]=0
            elif off<0:q[:,off:]=0
            im[y:y+630]=q
        fl=.5*np.exp(-(n-42)/2) if n>=42 else 0;sh=6*b;ca=3+8*b;zm=1+.02*b+(.06*np.exp(-(n-42)/3) if n>=42 else 0)
    elif 560<=f<616:
        s=next(s for s in S if s['a']<=f<s['b']);ix,t=edl.src(s,f);n=f-560;b=pulse(n)
        i=ix[0];a=crop(i,.5,.5,1,1272,720);m=cv2.imread(f'mk/{i}.png',0).astype('f4')/255;m=np.clip((blur(m,1)-.3)/.45,0,1)
        # follow the car: centre crop on its mask
        ys,xs=np.where(m>.5);cx=(np.percentile(xs,2)+np.percentile(xs,98))/2;wd=np.percentile(xs,98)-np.percentile(xs,2)
        z=850/wd*(1+.05*n/56);M=np.float32([[z,0,540-cx*z],[0,z,1130-np.percentile(ys,60)*z]])
        src=fr(i);M2=M.copy();M2[:,:2]*=.5
        car=grade(cv2.warpAffine(src,M2,(W,H),flags=cv2.INTER_AREA).astype('f4')/255);cm=cv2.warpAffine(m,M,(W,H))
        bg=np.zeros((H,W,3),'f4');halo=np.exp(-(((xx-540)/560)**2+((yy-820)/520)**2))
        fg=np.roll(FOG[0],f*6,1)[:,:W]*.6+np.roll(FOG[1],-f*8,1)[:,:W]*.6
        rc=np.array([.10,.06,1.],'f4');bg+=(halo*(.35+.8*fg)*(.75+.35*b))[...,None]*rc
        put(bg,T_GJ,WHT if (n//B)%2==0 else (.03,.02,.04),540,500)
        # soft floor
        sy=np.percentile(ys,98)*z+M[1,2];bg*=(1-.85*np.exp(-((yy-sy)/60)**2)*np.exp(-((xx-540)/420)**2))[...,None]
        im=bg*(1-cm[...,None])+car*cm[...,None]
        gl=np.clip((car[...,2]-np.maximum(car[...,0],car[...,1])-.18)*4,0,1)*cm;im+=(bigblur(gl,40)*(.6+1.2*b))[...,None]*rc
        sh=16*np.exp(-n/5)+5*b;ca=5+20*np.exp(-n/4)+6*b;fl=.8*np.exp(-n/2);zm=1+.03*b+.25*np.exp(-n/2.2)
    elif f<672:
        s=next(s for s in S if s['a']<=f<s['b']);ix,t=edl.src(s,f);n=f-s['a'];p=n/(s['b']-s['a']);b=pulse(f);c=edl.cxat(s,t)
        if s['k']=='full':
            fast=s['b']-s['a']<20
            q=(f-616)//7 if fast else 0
            im=grade(multi(ix,c,s['cy'],s['z']*(1.05+.07*p+.12*np.exp(-n/2)),W,H),.9*(fast and q%2))
            if fast:fl=.2*np.exp(-n/1.2)
        else:
            g=multi(ix,c,.5,1.04+.06*b,1080,1080);bk=cv2.resize(blur(cv2.resize(g,(135,240)),7),(W,H));im=grade(bk)*.28
            tx=-((f*9)%1440)
            for r,(y,sg) in enumerate(((210,1),(1710,-1))):
                for j in range(-1,5):
                    put(im,T_OL if (j+r)%2 else T_SM,WHT if (j+r)%2 else RED,(tx if sg>0 else -tx-1440)+j*720+360,y,.95) if ((j+r)%2 or True) else 0
            im[420:1500]=grade(g);im[414:420]=RED;im[1500:1506]=RED
        sh=5*b+(18*np.exp(-n/5) if n<20 else 0);ca=3+9*b+3*(len(ix)-1);fl=fl or .55*np.exp(-n/2);zm=1+.03*b
    else:
        n=f-672;b=pulse(n) if n<56 else 0;u=min(1,n/112)
        dim=1 if n<56 else max(0,1-(n-56)/40)
        off=n>=92
        lam=(.8+.4*b)*(1 if not off else [.2,.9,.1,.5,.05,0][min(n-92,5)])
        bl=1.0 if (n//B)%2==0 and not off else 0
        col=WHT if (n//B)%2==0 or n>=56 else RED
        im=hero(.60*dim+.05*b+.01,lam,bl,(.8+.5*b)*(1 if col==WHT else .30)*(dim if n>=56 else 1),[(T_KH,470,370,col,min(1,n/2)*(1 if not off else max(0,1-(n-92)/6)))],zoom=1.12-.10*u+.4*np.exp(-n/2.2),cy=.44,f=f)
        sh=22*np.exp(-n/6)+5*b;ca=4+26*np.exp(-n/5)+6*b;fl=.9*np.exp(-n/2.2);zm=1+.03*b
        if n>100:im*=max(0,1-(n-100)/11)
    # ---- post ----
    r=np.random.default_rng(f);dx,dy=r.uniform(-1,1,2)*sh;an=r.uniform(-1,1)*sh*.03
    z=zm*(1+sh*2.4/W);M=cv2.getRotationMatrix2D((W/2,H/2),an,z);M[:,2]+=(dx,dy)
    im=cv2.warpAffine(im.astype('f4'),M,(W,H),borderMode=cv2.BORDER_REPLICATE)
    if ca>1:
        for ch,sg in ((0,-1),(2,1)):
            M=cv2.getRotationMatrix2D((W/2,H/2),0,1+ca/W*.9);M[0,2]+=sg*ca*.45;im[...,ch]=cv2.warpAffine(im[...,ch],M,(W,H),borderMode=cv2.BORDER_REPLICATE)
    hi=np.clip(im-.78,0,1);im=im+bigblur(hi,34)*.5
    im=im*VIG[...,None]+fl
    im=im+GR[f%6][:,:,None]*.016
    return (np.clip(im,0,1)*255).astype('u1')
if __name__=='__main__':
    if sys.argv[1]=='t':
        fs=[int(x) for x in sys.argv[3].split(',')];o=[]
        for f in fs:
            x=cv2.resize(frame(f),(360,640),interpolation=cv2.INTER_AREA);cv2.putText(x,str(f),(5,20),0,.6,(0,255,255),2);o.append(x)
        c=6;o+=[o[0]*0]*(-len(o)%c);cv2.imwrite(sys.argv[2],np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]),[1,90])
    else:
        a,b=int(sys.argv[1]),int(sys.argv[2]);p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p -threads 1 {sys.argv[3]}'.split(),stdin=subprocess.PIPE)
        for f in range(a,b):p.stdin.write(frame(f).tobytes())
        p.stdin.close();p.wait()
