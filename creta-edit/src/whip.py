# Whip-pan / spin / zoom-blur beat edit.  whip.py VER t out.jpg f1,f2..  |  whip.py VER A B out.mp4
import sys,os,cv2,numpy as np,subprocess,functools
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1);W,H=1080,1920;VER=sys.argv[1]
if VER=='ref':CUT=[0,46,71,86,101,116,132,149,165,181,196,211,226,242,258,274,290,304,320,370]
else:CUT=[0,42]+[42+14*i for i in range(1,18)]+[336]
N=CUT[-1];rng=lambda k,a,b,s:[f'{k}{i:04d}' for i in range(a,b,s)]
# src(list=moving), start(cx,cy,w,rot), end, in-kick(dx,dy,zoom,rot), out-kick, extras
S=[
 dict(s='a0162',a=(1642,2360,360,-28),b=(1100,2130,2050,0),ez='out',i=(0,0,0,0),o=(.9,0,0,-8),fl=(1218,2430)),
 dict(s='a0114',a=(1620,2440,900,-9),b=(1650,2420,820,-6),i=(-.9,0,0,-8),o=(.8,.2,0,0),fl=(1650,2420)),
 dict(s='a0114',a=(1290,2690,900,6),b=(1282,2700,800,3),i=(-.8,-.2,0,0),o=(0,0,.9,25),wh=(1279,2700,84,147)),
 dict(s=rng('a',57,121,3),a=(1080,2150,2080,-5),b=(1080,2150,1960,-1),i=(0,0,-.5,-25),o=(0,.6,0,0)),
 dict(s='p',a=(1960,3030,1060,4),b=(2040,3010,940,2),i=(0,-.6,0,0),o=(.8,0,0,0)),
 dict(s=rng('a',255,298,3),a=(1080,1920,2150,0),b=(1080,1920,2150,0),i=(-1,0,0,0),o=(-1,0,0,0)),
 dict(s=rng('a',150,214,3),a=(1000,2150,1900,4),b=(1050,2180,1700,0),i=(1,0,0,0),o=(0,0,.8,-20)),
 dict(s='a0162',a=(880,2680,820,-7),b=(870,2684,740,-3),i=(0,0,-.5,20),o=(0,-.7,0,0),wh=(858,2684,84,147)),
 dict(s=rng('b',0,95,5),a=(1100,2050,2060,-6),b=(1100,2080,1900,-2),i=(0,.7,0,0),o=(-.9,0,0,6)),
 dict(s='b0090',a=(1420,2650,1180,8),b=(1440,2640,1040,5),i=(.9,0,0,6),o=(-.9,0,0,6)),
 dict(s='a0210',a=(760,2420,1280,-8),b=(720,2430,1120,-4),i=(.9,0,0,6),o=(0,0,.9,0),fl=(543,2466)),
 dict(s='p',a=(1731,3344,1050,0),b=(1731,3344,900,0),i=(0,0,-.5,0),o=(0,0,.8,40),wh=(1731,3344,132,153),big=1),
 dict(s=rng('a',330,373,3),a=(1080,1950,2100,3),b=(1080,1950,1900,0),i=(0,0,-.4,-40),o=(.9,0,0,0)),
 dict(s=rng('a',57,121,3)[::-1],a=(1150,2250,1700,-8),b=(1100,2200,1900,-3),i=(-.9,0,0,0),o=(0,.7,0,0)),
 dict(s='a0114',a=(400,2560,860,8),b=(420,2570,780,4),i=(0,-.7,0,0),o=(-.9,0,0,0),wh=(344,2596,72,125)),
 dict(s='p',a=(1330,2740,1750,-9),b=(1380,2760,1600,-5),i=(.9,0,0,0),o=(0,0,.9,-15)),
 dict(s='a0162',a=(1600,2420,820,-12),b=(1600,2400,960,-7),i=(0,0,-.5,-15),o=(-1,0,0,0)),
 dict(s=rng('a',330,373,3)[::-1],a=(1080,1950,1900,0),b=(1080,1950,2050,0),i=(1,0,0,0),o=(-1,0,0,0)),
 dict(s='p',a=(1335,2430,2400,0),b=(1345,2480,2230,0),i=(1,0,0,0),o=(0,0,0,0),end=1),
]
@functools.lru_cache(4)
def pic(n):
    im=cv2.imread(f'hi/{n}.jpg') if os.path.exists(f'hi/{n}.jpg') else None
    if im is None:
        assert os.environ.get('PREV'),n
        im=cv2.resize(cv2.imread(f'f{n[0]}/{n[1:]}.png'),(2160,3840),interpolation=3)
    if n=='p':
        # the crop never needs the passer-by at the far left edge: fill that strip from the road/sea beside it
        m=np.zeros((1136,640),'u1');m[596:832,0:28]=1;s=cv2.inpaint(cv2.resize(im,(640,1136),interpolation=3),m,5,cv2.INPAINT_TELEA)
        a=cv2.GaussianBlur(cv2.resize(m.astype('f4'),(2560,4544)),(0,0),8)[...,None][2300:3400,:200];q=cv2.resize(s,(2560,4544))[2300:3400,:200];im[2300:3400,:200]=im[2300:3400,:200]*(1-a)+q*a
    return im
def spin(im,wh,ang,blur):
    cx,cy,a,b=wh;r=160;A=np.float32([[a/r,0,cx-a],[0,b/r,cy-b]]);d=cv2.warpAffine(im,A,(2*r,2*r),flags=1|cv2.WARP_INVERSE_MAP).astype('f4')
    acc=sum(cv2.warpAffine(d,cv2.getRotationMatrix2D((r,r),ang+blur*k/12,1),(2*r,2*r),borderMode=cv2.BORDER_REFLECT) for k in range(12))/12
    y,x=np.mgrid[0:2*r,0:2*r]-r+.5;m=np.clip((r*.985-np.hypot(x,y))/7,0,1).astype('f4')
    x0,y0=int(cx-a)-2,int(cy-b)-2;w,h=2*a+4,2*b+4;B=np.float32([[a/r,0,cx-a-x0],[0,b/r,cy-b-y0]])
    q=cv2.warpAffine(acc,B,(w,h));mm=cv2.warpAffine(m,B,(w,h))[...,None];o=im.copy();o[y0:y0+h,x0:x0+w]=o[y0:y0+h,x0:x0+w]*(1-mm)+q*mm;return o
def shot(f):
    for i in range(len(S)):
        if f<CUT[i+1]:return i,f-CUT[i],CUT[i+1]-CUT[i]
def cam(c,t,L):
    u=np.clip(t/L,0,1);e=1-(1-u)**4 if c.get('ez') else u;a,b=c['a'],c['b']
    x,y,r=[a[k]+(b[k]-a[k])*e for k in(0,1,3)];w=a[2]*(b[2]/a[2])**(e if c.get('ez') else 1-(1-u)**2)
    k=np.exp(-t/2.3) if t>=0 else 1;j=max(0,(t-(L-4.5))/4.5)**2.2
    if c.get('end'):j=0
    I,O=c['i'],c['o'];x+=(I[0]*k-O[0]*j)*w*.55;y+=(I[1]*k-O[1]*j)*w*.9;w*=np.exp(-I[2]*k*.9)*np.exp(-O[2]*j*.9);r+=I[3]*k+O[3]*j
    # whip shots punch in while panning, and the window never leaves the picture (no mirrored car)
    SW,SH=(2560,4544) if c['s']=='p' else (2160,3840);w*=1-.36*min(1,k*np.hypot(I[0],I[1])+j*np.hypot(O[0],O[1]))
    q=np.radians(abs(r));ex=.5*np.cos(q)+.889*np.sin(q);ey=.889*np.cos(q)+.5*np.sin(q);w=min(w,SW/2/ex-2,SH/2/ey-2)
    x=np.clip(x,w*ex,SW-w*ex);y=np.clip(y,w*ey,SH-w*ey)
    return x,y,w,r
def mat(p):
    x,y,w,r=p;s=W/w;M=cv2.getRotationMatrix2D((x,y),r,s);M[0,2]+=W/2-x;M[1,2]+=H/2-y;return M
yy,xx=np.mgrid[0:H,0:W].astype('f4');VIG=(1-.55*np.clip(np.hypot((xx-W/2)/(W*.75),(yy-H*.52)/(H*.62))-.35,0,1)**1.4)[...,None]
GR=[np.random.default_rng(i).normal(0,.016,(H,W,1)).astype('f4') for i in range(3)]
def grade(im,day,ph=0):
    if ph:im=np.clip(im,0,1)**.80*np.float32([.92,1,1.05])
    l=im.mean(2,keepdims=True)
    if day:im=l+(im-l)*.55;im=im*np.float32([.94,.97,1.04]);l=im.mean(2,keepdims=True)
    im=np.clip(im,0,1);im=im+.05*np.sqrt(im)*(1-im)**3           # open the black paint a little
    im=im*im*(3-2*im)*.45+im*.55;sh=(1-np.clip(l*2.2,0,1))
    return im+sh*np.float32([.014,.004,-.004])
def text(t,w):
    f=ImageFont.truetype('anton.ttf',600);b=ImageDraw.Draw(Image.new('L',(9,9))).textbbox((0,0),t,font=f);g=Image.new('L',(b[2]-b[0],b[3]-b[1]));ImageDraw.Draw(g).text((-b[0],-b[1]),t,font=f,fill=255)
    return cv2.resize(np.asarray(g),(w,int(w*g.size[1]/g.size[0])),interpolation=3).astype('f4')/255
def frame(f):
    i,n,L=shot(f);c=S[i];mv=isinstance(c['s'],list)
    nm=c['s'][min(len(c['s'])-1,int(n/L*len(c['s'])))] if mv else c['s'];im=pic(nm)
    if c.get('wh'):
        v=lambda t:26*t+420*(1-np.exp(-t/5));im=spin(im,c['wh'],-v(n),-(v(n+.8)-v(n)))
    P=[cam(c,n+q,L) for q in(0,.6)];M0,M1=mat(P[0]),mat(P[1]);C=np.float32([[0,0,1],[2160,3840,1],[1080,2200,1]]).T
    qx=np.float32([[W/2,H/2,1],[0,0,1],[W,H,1]]).T;inv=cv2.invertAffineTransform(M0);s=np.vstack([inv@qx,np.ones(3)]);d=np.abs(M1@s-qx[:2]).max();K=int(np.clip(d/7,1,28))
    if c.get('end'):
        big=im.astype('f4')/255;m=MASK();big*=1-.42*min(1,n/8)*(1-m[...,None]);tx=text('CRETA',1900);h,w=tx.shape;o=np.clip((n-3)/7,0,1);y1=2560;x0=1345-w//2
        z=tx*o*(1-m[y1-h:y1,x0:x0+w]);R=big[y1-h:y1,x0:x0+w];R[:]=R*(1-z[...,None])+z[...,None]*np.float32([.93,.97,1]);im=(np.clip(big,0,1)*255).astype('u1')
    acc=np.zeros((H,W,3),'f4')
    for k in range(K):
        M=mat(cam(c,n+.6*k/K,L));z=M[0,0]**2+M[0,1]**2
        acc+=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_AREA if 0 else (cv2.INTER_LINEAR if K>2 else cv2.INTER_CUBIC),borderMode=cv2.BORDER_REFLECT_101)
    o=grade(acc/K/255,nm[0]=='b',nm=='p')
    if c.get('fl'):
        x,y=(M0@np.float32([*c['fl'],1]));t=n if i else n-(CUT[1]-30);am=.55*np.exp(-t/4) if t>=0 else 0
        am+=.12;br=np.clip(cv2.resize(o,(270,480),interpolation=3).min(2)-.62,0,1)*2.2;yq,xq=np.mgrid[0:480,0:270];rad=W/P[0][2]*330/4
        br=(br*(np.hypot(xq-x/4,yq-y/4)<rad)).astype('f4');g=cv2.GaussianBlur(br,(0,0),5)*1.6+cv2.GaussianBlur(br,(0,0),20)*2.2+cv2.GaussianBlur(br,(0,0),45,sigmaY=1.3)*2.4
        o+=cv2.resize(g,(W,H))[...,None]*am*np.float32([1,.97,.92])
    fl=.16*np.exp(-n/1.5) if i else 0
    if VER!='ref' and i==1:fl=.5*np.exp(-n/2)
    o=o*VIG+fl
    if c.get('end'):o*=1-np.clip((n-(L-9))/8,0,1)
    if f<5:o*=(f+1)/6
    return (np.clip(o+GR[f%3],0,1)*255).astype('u1')
@functools.lru_cache(1)
def MASK():return cv2.resize(cv2.imread('pm.png',0),(2560,4544),interpolation=3).astype('f4')/255
if __name__=='__main__':
    if sys.argv[2]=='t':
        o=[]
        for f in map(int,sys.argv[4].split(',')):
            q=cv2.resize(frame(f),(300,533),interpolation=3);cv2.putText(q,str(f),(5,20),0,.6,(0,255,255),2);o.append(q)
        while len(o)%8:o.append(o[0]*0)
        cv2.imwrite(sys.argv[3],np.vstack([np.hstack(o[k:k+8]) for k in range(0,len(o),8)]))
    else:
        a,b=int(sys.argv[2]),min(int(sys.argv[3]),N);p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p {sys.argv[4]}'.split(),stdin=-1)
        for f in range(a,b):p.stdin.write(frame(f).tobytes())
        p.stdin.close();p.wait()
