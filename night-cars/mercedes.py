"""Red Mercedes reel from one photo and one clip. select_shots.py and fuse_live.py first. python3 mercedes.py out.mp4 | test 0,10,... (frame numbers)"""
import sys,subprocess,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
import edit as E
W,H=E.W,E.H; N=352; Z=['live',0]; L=np.load('live.npy',mmap_mode='r')
# photo shots: start, 'merc', key point, width shown, key height on screen, whip direction
# live shots:  start, 'live', first clip frame, width shown, key height, whip direction, frames per frame, key point path (clip frame -> x,y)
RW=[(0,.50,.537),(25,.442,.543),(50,.237,.549),(65,.14,.555)]; FW=[(65,.836,.454),(80,.873,.448),(92,.873,.451),(112,.92,.450)]; TL=[(0,.235,.482),(25,.16,.482),(35,.09,.482)]; SIDE=[(0,.46,.45),(50,.45,.44),(80,.55,.46),(112,.6,.42)]
S=[(0,'merc',(.47,.52),.75,.50,1),(21,'live',0,.56,.50,1,1,TL),(52,'live',36,.58,.52,-1,1,RW),(67,'merc',(.29,.585),.50,.50,1),(82,'live',26,1.,.47,-1,1.45,SIDE),(113,'merc',(.605,.655),.52,.50,1),(143,'merc',(.40,.45),.62,.48,-1),
(157,'live',88,.62,.475,1,1,FW),(165,'merc',(.605,.65),.45,.475,1),(168,'live',4,.60,.475,1,1,TL),(172,'merc',(.27,.585),.42,.475,1),(176,'merc',(.60,.545),.38,.475,1),(179,'live',98,.80,.475,1,1,[(98,.72,.32),(112,.62,.30)]),(187,'live',40,1.,.475,1,1,SIDE),
(201,'merc',(.47,.50),.75,.53,1),(263,'live',0,1.,.47,-1,1.75,SIDE),(294,'live',78,.58,.52,1,1,FW),(306,'live',40,.56,.52,1,1,RW),(322,'merc',(.47,.52),.70,.50,1),(N,)]
E.S=S; E.R={}; E.PL['merc']=[(.445,.665,.70,.745)]
ft=ImageFont.truetype('../car-edit/fonts/Anton-Regular.ttf',290); fs=ImageFont.truetype('../car-edit/fonts/Anton-Regular.ttf',58)
def words():
    im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); a=d.textbbox((0,0),'C-CLASS',font=ft); d.text(((W-a[2]-a[0])/2,BASE-a[3]),'C-CLASS',font=ft,fill=255); t='MERCEDES-BENZ'; w=sum(d.textlength(c,font=fs)+16 for c in t)-16; x=(W-w)/2
    for c in t: d.text((x,BASE-(a[3]-a[1])-95),c,font=fs,fill=255); x+=d.textlength(c,font=fs)+16
    return np.array(im,np.float32)/255
BASE=496; TX=words(); TOP=np.where(TX.max(1)>.1)[0][0]
def title(x,n):                                          # the name rises from behind the roof on the beat
    if n<216: return x
    a=0
    for j in range(6):
        u=np.clip((n+(j-2.5)/6*.7-216)/11,0,1); e=1-(1-u)**3*(1-1.6*u); z=1+.0006*(n-216); a=a+cv2.warpAffine(TX,np.float32([[z,0,W/2*(1-z)],[0,z,BASE*(1-z)+(1-e)*560]]),(W,H))/6
    a=a[...,None]*.96; return x*(1-a)+np.float32([214,228,236])*a
def live(k,n):
    s=S[k]; i0,wf,py,sp,path=s[2],s[3],s[4],s[6],s[7]; j=n-s[0]; Ln=S[k+1][0]-s[0]
    f=i0+sp*j if sp<=1 else i0+(Ln-1)*sp*(lambda u:u+.10*np.sin(2*np.pi*u))(j/(Ln-1)); i=int(np.clip(round(f),0,len(L)-1)); P=np.array(path); kx,ky=np.interp(f,P[:,0],P[:,1]),np.interp(f,P[:,0],P[:,2]); im=np.asarray(L[i]).astype(np.float32); h,w=im.shape[:2]
    sc=W/(wf*w); q=260; ox=np.clip(W/2-kx*w*sc,W-w*sc,0); oy=np.clip(py*H-ky*h*sc,min(H-h*sc,0),0); I=cv2.warpAffine(im,np.float32([[sc,0,ox+q],[0,sc,oy+q]]),(W+2*q,H+2*q),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT_101)
    I=np.clip(I+.45*(I-cv2.GaussianBlur(I,(0,0),2.6))+.20*(I-cv2.GaussianBlur(cv2.resize(I,None,fx=.25,fy=.25),(0,0),7).repeat(4,0).repeat(4,1)[:I.shape[0],:I.shape[1]]),0,255); I=255*(I/255)**.84; I=np.clip((I-9)*1.07,0,255)
    return I,np.zeros(I.shape[:2]+(1,),np.float32),I,py*H+250.
def frame(n):
    k=max(i for i in range(len(S)-1) if S[i][0]<=n)
    if S[k][1]=='live': E.R[k]=live(k,n)
    elif k not in E.R:
        for o in list(E.R): del E.R[o]
        E.R[k]=E.prep(k)
    x=E.render(k,n,(lambda x:title(x,n)) if S[k][0]==201 else None)
    if S[k][1]=='live': del E.R[k]
    x=E.grade(x,n).astype(np.float32)
    return np.clip(x,0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        v=sys.argv[2].split(',')
        with Pool(4) as p: g=p.map(frame,[int(a) for a in v],chunksize=3)
        g=[cv2.putText(cv2.resize(f,(216,384),interpolation=3),a,(4,16),0,.5,(0,255,255),1) for f,a in zip(g,v)]
        while len(g)%9: g.append(g[0]*0)
        cv2.imwrite('test.png',np.vstack([np.hstack(g[i:i+9]) for i in range(0,len(g),9)]))
    else:
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','clips/ref.mp4','-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-af',f'afade=t=out:st={N/30-.45:.2f}:d=0.45','-t',str(N/30),'-c:v','libx264','-crf','18','-preset','fast','-maxrate','24M','-bufsize','48M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for f in pool.imap(frame,range(N),chunksize=8): p.stdin.write(f.tobytes())
        p.stdin.close(); sys.exit(p.wait())
