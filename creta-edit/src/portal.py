import sys,os,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import cv2,numpy as np,render as R
from render import blur,bigblur,put,text,hero,T_CR,WHT,GR,VIG,W,H,multi
N=930;B=14;BAR=56
SHP=np.load('st/shapes.npy',allow_pickle=True)[0]
SHP['47.0']['tail']=np.array([(424,127),(470,121),(516,113),(509,146),(500,166),(474,208),(466,205),(454,177),(438,150)],'f4')
def natural(x):
    # cinematic grade that keeps the real colours: soft highlights, cool shadows
    x=np.clip(x,0,1);l=x.mean(2,keepdims=True);x=l+(x-l)*1.18
    x=np.clip((x-.05)*1.06,0,1);x=x**1.12;x=x*x*(3-2*x)*.45+x*.55
    x=x*np.array([1.03,1.0,.985],'f4')*(.93-.05*l);return x+(1-l)**2*np.array([.030,.018,.006],'f4')
def I(p,f=1):return cv2.imread(p,f).astype('f4')/255
# ---------- showroom ----------
SW,SHH=1620,2880
def room(fy):
    Y,X=np.mgrid[0:SHH,0:SW].astype('f4');b=np.zeros((SHH,SW,3),'f4')
    b+=np.exp(-((Y-fy+250)/520)**2)[...,None]*np.array([.23,.185,.165],'f4')+.022
    q=np.zeros((SHH,SW),'f4');vx,vy=SW/2,fy-420
    for i in range(5):                                   # ceiling light bars toward the vanishing point
        y=vy-150*1.62**i;w=170*1.62**i;h=5*1.6**i
        for s in(-1,1):
            x0,x1=vx+s*w*.35,vx+s*w*1.25;y1=y-10*1.6**i*2
            cv2.fillConvexPoly(q,np.array([(x0,y),(x1,y1),(x1,y1+h*1.5),(x0,y+h)]).astype('i4'),1,cv2.LINE_AA)
    glow=q+bigblur(q,16,4)*.9+bigblur(q,90,8)*1.5+bigblur(q,260,16)*1.6
    b+=glow[...,None]*np.array([1.,.93,.86],'f4')*.8
    fl=b[::-1].copy();sh=int(2*(fy+0)-SHH);fl=np.roll(fl,sh,0);fl=cv2.GaussianBlur(fl,(0,0),sigmaX=10,sigmaY=60)
    m=1/(1+np.exp(np.clip(-(Y-fy+40)/14,-50,50)));fall=np.exp(-np.clip(Y-fy,0,None)/900)
    b=b*(1-m[...,None])+(fl*.62*fall[...,None]+.028)*m[...,None]
    return b
def studio(t,x0,w,cy,fade=0):
    """car cut-out from second t placed in the showroom. x0,w: source span shown across the canvas"""
    im=I(f'st/{t}.png');m=I(f'st/{t}m.png',0);s=SW/w
    ys=np.where(m>.5)[0];yb=np.percentile(ys,99.7);fy=cy+(yb)*s*.5
    T=np.float32([[s,0,-x0*s],[0,s,fy-yb*s]]);T4=T.copy();T4[:,:2]/=4
    car=natural(cv2.warpAffine(im,T4,(SW,SHH),flags=cv2.INTER_AREA));cm=np.clip((cv2.warpAffine(blur(m,.8),T,(SW,SHH),flags=cv2.INTER_CUBIC)-.42)/.4,0,1)
    Y,X=np.mgrid[0:SHH,0:SW].astype('f4');top=T[1,2]
    raw=cm.copy()
    if fade:cm*=np.clip((Y-top-20)/fade,0,1)**1.3
    v=np.clip((Y-top)/(fy-top),0,1)[...,None];car=np.clip(car,0,1)**.80;car=car*(1.02-.20*v**1.5)
    b=room(int(fy));f2=2*int(fy)-10
    rc=np.zeros_like(car);rm=np.zeros_like(cm);n=min(SHH-int(fy),int(fy)-10);a=int(fy)
    rc[a:a+n]=(car*cm[...,None])[a-n:a][::-1];rm[a:a+n]=cm[a-n:a][::-1]
    rc=cv2.GaussianBlur(rc,(0,0),sigmaX=7,sigmaY=22);rm=blur(rm,12);fall=np.exp(-np.clip(Y-fy,0,None)/330)[...,None]
    b=b*(1-rm[...,None]*.6)+rc*.42*fall
    con=bigblur(np.roll(cm,40,0),26,4)*np.exp(-((Y-fy)/70)**2);b*=(1-.9*np.clip(con,0,1))[...,None]
    b=b*(1-.93*raw[...,None]);im=b*(1-cm[...,None])+car*cm[...,None]
    im+=bigblur(np.clip(im-.72,0,1),40)*.35
    k=1080/SW*np.eye(3,dtype='f4');k[2,2]=1
    return im,k,{a:p@T[:,:2].T+T[:,2] for a,p in SHP[str(t)].items()}
def crop(t,cx,cy,hh):
    """full-bleed natural close-up: hh source pixels of height fill the frame"""
    im=natural(np.clip(I(f'st/{t}.png')*1.12,0,1)**.84);s=H/(hh*4);k=np.float32([[s,0,W/2-cx*4*s],[0,s,H/2-cy*4*s],[0,0,1]])
    return im,k,{a:p*4 for a,p in SHP[str(t)].items()}
LAMP=np.array([(72,776),(182,826),(150,900),(112,942),(62,938)],'f4')
GRL=np.array([(250,806),(700,803),(735,850),(697,988),(245,1001),(240,950),(194,866)],'f4')
RL=np.array([(738,822),(812,764),(836,912),(796,920),(768,880)],'f4')
def heroS(*a,zoom=1.0,cy=.47,cx=.5,**k):
    im=hero(*a,zoom=zoom,cy=cy,cx=cx,**k);s=H/R.PH*zoom;c=R.k;ty=H/2-(cy*R.PH)*s-0;ty=H/2-(cy*R.PH)*s-(0.5-cy)*H
    ty=min(0,max(H-R.PH*s,ty));f=lambda p:p*c*s+np.array([W/2-R.PW*s*cx,ty])
    return im,np.eye(3,dtype='f4'),{'lamp':f(LAMP),'grille':f(GRL),'rlamp':f(RL)}
_c={}
def photoq():
    k=R.k;s=W/(560*k);T=np.float32([[s,0,W/2-292*k*s],[0,s,H*.5-880*k*s],[0,0,1]])
    im=natural(np.clip(R.P,0,1))*.93;return im,T,{'lamp':LAMP*k,'grille':GRL*k}
def shot(n,f=0):
    if n=='heroN':return heroS(.34,.95,0,.10,zoom=1.06,f=f,floor=1.2)
    if n=='heroD':return heroS(.66,1.0,.6,.55,[(T_NO,470,385,WHT,1)],zoom=1.0,cy=.42,f=f)
    if n not in _c:
        _c[n]={'side':lambda:studio(3.0,22,614,1440),'rear':lambda:studio(51.5,140,410,1500),'front34':lambda:studio(41.5,20,600,1440,150),
          'tail':lambda:studio(47.0,120,460,1440,170),'pq':photoq,'wheelC':lambda:crop(10.5,363,240,235),
          'logo':lambda:crop(19.7,331,150,290),'pr':lambda:heroS(.50,1.0,.9,.12,zoom=1.62,cy=.515,cx=.68,f=0)}[n]()
    return _c[n]
def rs(z,a,c,to=None):
    """rotate/zoom about screen point c, moving it to `to`"""
    c=np.asarray(c,'f4');to=c if to is None else np.asarray(to,'f4');q=np.radians(a);r=z*np.array([[np.cos(q),-np.sin(q)],[np.sin(q),np.cos(q)]])
    M=np.eye(3,dtype='f4');M[:2,:2]=r;M[:2,2]=to-r@c;return M
def draw(S,M):
    im,T,_=S;A=M@T;s=np.sqrt(abs(np.linalg.det(A[:2,:2])))
    return cv2.warpAffine(im,A[:2],(W,H),flags=cv2.INTER_AREA if s<.8 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def pts(S,k,M):A=M@S[1];return S[2][k]@A[:2,:2].T+A[:2,2]
def smooth(p,n=4):
    for _ in range(3 if len(p)<20 else 0):
        q=np.roll(p,-1,0);p=np.stack([p*.86+q*.14,p*.14+q*.86],1).reshape(-1,2)
    return p
def mask(p):
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.clip(p*16,-9e6,9e6).round().astype('i4')],255,cv2.LINE_AA,4);return m.astype('f4')/255
def scl(p,s,c):return (p-c)*s+c
def comp(A,Bi,MA,k,h,ob):
    """A with a hole (its shape k, enlarged h) showing image Bi; ob: matrix for the floating part or None"""
    a=draw(A,MA);p0=smooth(pts(A,k,MA));c=(p0.min(0)+p0.max(0))/2;p=scl(p0,h,c);m=mask(p)
    o=a
    if m.max()>0:
        th=min(16.,4+6*h);shd=bigblur(1-m,26,4);b=Bi*(1-.72*np.clip(shd*1.5,0,1))[...,None]        # depth shadow inside the cut
        rim=np.clip(mask(scl(p0,h+2*th/np.ptp(p0,0).max(),c))-m,0,1);d=np.array([-.5,-.85]);
        lit=np.clip(m-np.roll(m,(-5,-3),(0,1)),0,1)
        a=a*(1-.55*rim[...,None])+(blur(rim,1.2)*np.clip(np.roll(m,(4,3),(0,1))-m+.15,0,1))[...,None]*.6
        o=a*(1-m[...,None])+b*m[...,None]
    if ob is not None:
        pm=mask(smooth(pts(A,k,ob)));sd=np.roll(bigblur(pm,22,4),(20,10),(0,1));o=o*(1-.6*sd*(1-pm)*min(1,(h-1)*3))[...,None]
        o=o*(1-pm[...,None])+draw(A,ob)*pm[...,None]
    return o
def snap(x,k=5.):x=np.clip(x,0,1);return (1-np.exp(-k*x))/(1-np.exp(-k))
def io(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def lerp(a,b,t):return a+(b-a)*t
def centre(A,k):p=pts(A,k,np.eye(3,dtype='f4'));return (p.min(0)+p.max(0))/2,np.ptp(p,0).max()
def settle(n,f):  # camera on an incoming shot: overshoot, then a slow push
    return 1.0+.045*n/56
def forward(A,Bf,k,n,sgn=1):
    """n: 0..41 from ring opening. ring | hold | fly through"""
    c,sz=centre(A,k);big=min(700/sz,3.2)   # hole width to aim for at hold
    mid=np.array([W/2,H*.47])
    if n<14:u=snap(n/9);h=lerp(1,1.24,u);z=lerp(1.0,1.10,u);a=lerp(0,2*sgn,u);to=lerp(c,mid,.12*u);oz=1+.05*u;bz=1.45;ba=-12*sgn
    elif n<28:u=snap((n-14)/8);d=(n-14)/14;h=lerp(1.24,max(1.9,big/1.45*1.15),u)+.06*d;z=lerp(1.10,1.5,u)+.05*d;a=lerp(2,9,u)*sgn+1.5*d*sgn;to=lerp(c,mid,.12+.6*u);oz=lerp(1.05,1.0,u);bz=lerp(1.45,1.26,u)-.03*d;ba=(lerp(-12,-7,u)+1.5*d)*sgn
    else:
        u=((n-27)/11.);v=np.clip(u,0,1)**2.0;h=max(1.9,big/1.45*1.15)+.06;h=h*(1+1.2*v);z=1.55*(1+5.5*v);a=(10.5+14*v)*sgn;to=lerp(c,mid,.72+.28*min(1,u))
        oz=max(.0,1-1.15*max(0,u-.05)**1.2);w=snap((n-28)/13,4);bz=lerp(1.23,1.0,w);ba=lerp(-5.5,0,w)*sgn
    M=rs(z,a,c,to);Bi=draw(Bf,rs(bz,ba,mid))
    ob=rs(oz,a*.35 if n<28 else a*2.2,c,to) if oz>.03 else None
    if n>=39:return Bi
    return comp(A,Bi,M,k,h,ob)
def reverse(A,Bf,k,n,sgn=1):
    """B's body flies in around A and its own hole closes; then the part drops in"""
    c,sz=centre(Bf,k);big=max(1.9,min(700/sz,3.2)/1.45*1.15);mid=np.array([W/2,H*.47])
    if n<14:u=np.clip(n/10,0,1);v=(1-u)**2.2;h=big*(1+1.2*v);z=1.5*(1+5.5*v);a=(-9-12*v)*sgn;q=.7;az=lerp(1,1.12,snap(n/10));ob=None
    elif n<28:u=snap((n-14)/9);h=lerp(big,1.22,u);z=lerp(1.5,1.08,u);a=lerp(-9,-1.5,u)*sgn;q=lerp(.7,.1,u);az=lerp(1.12,1.0,u)
    else:u=snap((n-28)/6);h=lerp(1.22,1.0,u);z=lerp(1.08,1.0,u);a=-1.5*(1-u)*sgn;q=.1*(1-u);az=1.0
    to=lerp(c,mid,q);M=rs(z,a,c,to);Ai=draw(A,rs(az*1.02,a*-.6 if n<28 else 0,mid));ob=None
    if n>=22:u=snap((n-22)/6);ob=rs(z*lerp(1.7,1.0,u),a+lerp(-25,0,u)*sgn,c,to)
    if n>=34:return draw(Bf,np.eye(3,dtype='f4'))
    return comp(Bf,Ai,M,k,max(h,1.0),ob)
# bar -> (outgoing shot, incoming shot, shape, kind, turn)
TR={0:('heroN','side','lamp','F',1),1:('side','pq','wheel','F',-1),2:('pq','rear','lamp','F',1),3:('rear','front34','tail','F',1),
    4:('front34','pr','rlamp','R',1),5:('pr','tail','rlamp','F',-1),6:('tail','heroDay','tail','F',1),
    9:('heroD','side','grille','F',1),10:('side','pq','lamp','R',-1),13:('logoX','rear','x','C',0),14:('rear','heroN','plate','F',-1)}
def day(f):return heroS(.0,0,0,0,zoom=1.0,cy=.47,f=f,reveal=1)
def fcrop(ix,cx,z):return natural(np.clip(multi(ix,cx,.5,z,W,H)*1.08,0,1)**.80)
CUT=[(39.6,.52,1.0),(23.2,.47,1.1),(12.4,.55,1.1),(20.2,.40,1.0),(47.0,.78,1.0),(34.0,.45,1.0),(31.3,.45,1.0),(26.0,.62,1.15)]
from PIL import Image,ImageDraw,ImageFont
def plate(w=700):
    h=int(w*.225);k=3;im=Image.new('RGB',(w*k,h*k),(0,0,0));d=ImageDraw.Draw(im);q=lambda *a:[int(x*k) for x in a]
    d.rounded_rectangle(q(0,0,w-1,h-1),18*k,fill=(18,18,18));d.rounded_rectangle(q(8,8,w-9,h-9),12*k,fill=(244,244,240))
    f=ImageFont.truetype('anton.ttf',int(h*.70*k));b=d.textbbox((0,0),PLATE,font=f);t=Image.new('L',(b[2]-b[0],b[3]-b[1]));ImageDraw.Draw(t).text((-b[0],-b[1]),PLATE,font=f,fill=255)
    t=t.resize(q(w*.80,h*.60));im.paste((16,16,16),tuple(q(w*.155,h*.20)),t)
    g=ImageFont.truetype('anton.ttf',int(h*.17*k));d.text(q(w*.045,h*.58),'IND',font=g,fill=(30,70,170));d.rounded_rectangle(q(w*.055,h*.25,w*.10,h*.47),4*k,fill=(150,160,170))
    a=Image.new('L',im.size);ImageDraw.Draw(a).rounded_rectangle(q(0,0,w-1,h-1),18*k,fill=255);z=lambda i:np.asarray(i.resize((w,h),Image.LANCZOS)).astype('f4')/255
    return z(im)[:,:,::-1],z(a)
def paste(im,c,a,cx,cy,o,s=1.0):
    if s!=1:c=cv2.resize(c,None,fx=s,fy=s);a=cv2.resize(a,(c.shape[1],c.shape[0]))
    h,w=a.shape;x,y=int(cx-w/2),int(cy-h/2);m=(a*o)[...,None];im[y:y+h,x:x+w]=im[y:y+h,x:x+w]*(1-m)+c*m
PLATE=os.environ.get('PLATE','GJ 12');PLC,PLA=plate();T_NO=text(PLATE,w=int(820*R.k),h=int(300*R.k))
T_END=text('CRETA',h=150);T_E2=text('GJ 12',h=52)
import edl
def cam(im,z):return cv2.warpAffine(im,cv2.getRotationMatrix2D((W/2,H/2),0,z),(W,H),borderMode=cv2.BORDER_REPLICATE)
def frame(f):
    b,n=divmod(f,BAR);p=float(np.exp(-(f%B)/3.5));sh=0;ca=1.5;fl=0;zz=1+.018*p;rb=0
    if b in TR and TR[b][3]!='C':
        a,nx,k,kind,sg=TR[b];A=shot(a,f);C=(day(f) if nx=='heroDay' else shot(nx,f))
        if n<14:
            im=draw(A,np.eye(3,dtype='f4'));q=n
            if b==0:   # lights come on
                l=[0,.9,.1,.8,.2,1][min(n//1,5)] if n<6 else 1.;im=heroS(.03+.31*min(1,n/13),l*.95,1.0 if n in range(7,14) else 0,.10*n/13,zoom=1.06,f=f,floor=1.2)[0]
            if b==9:im=heroS(.66,1.0,.6*(1-n/14),.55,[(T_NO,470,385,WHT,1)],zoom=1.0,cy=.42,f=f)[0]
        else:im=(forward if kind=='F' else reverse)(A,C,k,n-14,sg)
        if 14<=n<17:ca=5
        if kind=='F' and 41<=n<=52:sh=9*np.exp(-(n-42)/4);ca=9
        if kind=='R' and 14<=n<26:ca=8
        if kind=='R' and n>=42:sh=8*np.exp(-(n-42)/3)
    elif b==7:     # breakdown: daylight photo sinks into darkness, lights stutter
        u=np.clip(n/26,0,1);D=day(f)[0];on=1.0 if n<34 else [0,1,0,0,.8,0,0,0,1,1,0,.5,0,0][min(n-34,13)]*.8
        im=D*(1-io(u))+heroS(.10,on,1.0 if (n//B)%2==0 and n<42 else 0,0,zoom=1.0,f=f)[0]*io(u);zz=1+.0012*n
        if n>=50:im=im*0
    elif b==8:     # second drop
        im=heroS(.66+.15*p,.9+.4*p,1.0 if (n//B)%2==0 else 0,.55+.35*p,[(T_CR,470,345,WHT,min(1,n/2+.4)) if n<28 else (T_NO,470,385,WHT,1)],zoom=1.0+.45*np.exp(-n/2.4)+(.22*np.exp(-(n-28)/2.4) if n>=28 else 0),cy=.42,f=f)[0]
        sh=26*np.exp(-n/6)+5*p;ca=3+30*np.exp(-n/5)+5*p;fl=.9*np.exp(-n/2)+(.35*np.exp(-(n-28)/1.8) if n>=28 else 0);sh+=14*np.exp(-(n-28)/4) if n>=28 else 0
    elif b==11:
        j,q=divmod(n,7);t,cx,z=CUT[j];i=int(round((t+.3*q/7)*edl.SF));im=fcrop([i],cx,z*(1.05+.12*np.exp(-q/2)+.01*q));fl=.12*np.exp(-q/1.2);ca=2+8*np.exp(-q/2);sh=5*np.exp(-q/2)
    elif b in(12,13):
        s=[x for x in edl.S if x['a']==(392 if b==12 else 504)][0];g=s['a']+n;ix,t=edl.src(s,g);cx=edl.cxat(s,t)
        im=fcrop(ix,cx,1.05);sh=3*p;ca=3+2*len(ix)
        if b==13 and n>=46:
            C=draw(shot('rear'),rs(1+.3*(1-snap((n-46)/10)),0,(W/2,H/2)));im=C;fl=.45*np.exp(-(n-46)/1.6);ca=8
    elif b>=15:
        g=f-15*BAR;dim=1-io((g-26)/16);A=heroS(.16+.40*min(1,g/12)*dim,(.95+.2*p)*(1 if g<28 else [.2,.9,.1,.5,.1,0][min(g-28,5)]),1.0 if (g//B)%2==0 and g<28 else 0,.15*dim,zoom=1.06-.03*g/90,f=f)[0]
        im=A*(1-.35*io((g-30)/14));w=io((g-34)/12)*(1-io((f-(N-14))/12))
        if w>0:put(im,T_END,WHT,W/2,H*.47,w);paste(im,PLC,PLA,W/2,H*.47+190,w,1+.25*(1-snap((g-34)/12)))
        if f>N-10:im=im*max(0,(N-1-f)/9)
    im=np.asarray(im,'f4').copy()
    r=np.random.default_rng(f);dx,dy=r.uniform(-1,1,2)*sh;M=cv2.getRotationMatrix2D((W/2,H/2),r.uniform(-1,1)*sh*.03,zz*(1+sh*2.4/W));M[:,2]+=(dx,dy)
    im=cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REPLICATE)
    if ca>2:
        for ch,s in((0,-1),(2,1)):
            M=cv2.getRotationMatrix2D((W/2,H/2),0,1+ca/W*.7);M[0,2]+=s*ca*.3;im[...,ch]=cv2.warpAffine(im[...,ch],M,(W,H),borderMode=cv2.BORDER_REPLICATE)
    im=im+bigblur(np.clip(im-.80,0,1),34)*.35;im=im*(1-(1-VIG)*.8)[...,None]+fl+GR[f%6][...,None]*.011
    return (np.clip(im,0,1)*255).astype('u1')
if __name__=='__main__':
    if sys.argv[1]=='t':
        o=[]
        for f in map(int,sys.argv[3].split(',')):x=cv2.resize(frame(f),(360,640),interpolation=cv2.INTER_AREA);cv2.putText(x,str(f),(5,20),0,.6,(0,255,255),2);o.append(x)
        c=7;o+=[o[0]*0]*(-len(o)%c);cv2.imwrite(sys.argv[2],np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]),[1,88])
    else:
        a,b=int(sys.argv[1]),int(sys.argv[2]);p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -c:v libx264 -preset veryfast -crf 9 -pix_fmt yuv420p -threads 1 {sys.argv[3]}'.split(),stdin=subprocess.PIPE)
        for f in range(a,b):p.stdin.write(frame(f).tobytes())
        p.stdin.close();p.wait()
