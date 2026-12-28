"""End title: PORSCHE rises from behind the car. Re-renders only the last shot (frames 766-791) and joins it to porsche-edit.mp4"""
import sys, subprocess, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
import prep
g=np.array(prep.work(0)); full=np.lib.format.open_memmap('src.npy','w+',np.uint8,(386,1280,720,3)); full[:49]=g; full.flush(); del full
if not os.path.exists('mask.npz'): np.savez('mask.npz',car=np.zeros((1280,720),np.uint8),logo=np.zeros((9,9,4),np.uint8))
out=sys.argv[1]; sys.argv=['edit.py','none']
src=open('edit.py').read(); exec(src[:src.index("if sys.argv[1]=='test'")])
# car mask from the raw frame, carried to the neighbours
A=15; m=np.zeros((1280,720),np.uint8); cv2.grabCut(prep.F[A],m,(70,680,590,310),np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_RECT); m=((m==1)|(m==3)).astype(np.uint8)
_,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+st[1:,4].argmax()).astype(np.uint8)*255; m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((21,21))); m=cv2.GaussianBlur(m,(0,0),.9)
gr=lambda i:cv2.cvtColor(prep.F[i],cv2.COLOR_BGR2GRAY)[600:1000]; M=np.eye(2,3,dtype=np.float32); MS={}
for r in(range(A,29),range(A,1,-1)):
    M=np.eye(2,3,dtype=np.float32)
    for i in r: _,M=cv2.findTransformECC(gr(A),gr(i),M,cv2.MOTION_AFFINE,(3,40,1e-4),None,5); Q=np.vstack([M,[0,0,1]]); Q[:2,2]+=[0,600]-Q[:2,:2]@[0,600]; MS[i]=cv2.warpAffine(m,Q[:2],(720,1280))
ft=ImageFont.truetype('../car-edit/fonts/Anton-Regular.ttf',300); im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); x0,y0,x1,y1=d.textbbox((0,0),'PORSCHE',font=ft); BASE=985
d.text(((W-x1-x0)/2,BASE-y1),'PORSCHE',font=ft,fill=255); TH=int((y1-y0)*1.25); TX=cv2.warpAffine(np.array(im),np.float32([[1,0,0],[0,1.25,BASE*-.25]]),(W,H)); print('text',x1-x0,TH)
COL=np.interp(np.arange(H),[BASE-TH,BASE],[1.0,.72])[:,None,None]*np.float32([205,226,238])
def title(n):
    x=frame(n).astype(np.float32); j=n-766; X,Y,_=grid(len(S)-2,n); car=cv2.remap(MS[tex(len(S)-2,n)],up(X),up(Y),cv2.INTER_LINEAR)/255.; a=0
    for q in range(8):
        u=np.clip((j+q*.07-1)/9,0,1); e=1-(1-u)**3*(1-2.0*u); a=a+cv2.warpAffine(TX,np.float32([[1,0,0],[0,1,(1-e)*(TH+25)]]),(W,H)).astype(np.float32)/8     # up, small overshoot, settle
    a[BASE:]=0; a=a/255*(1-car); hl=halo(a*255,[(5,.16),(16,.14)])*(1-car*.75); a=a[...,None]*.97
    return np.clip(x*(1-a)+COL*a+hl[...,None]*np.float32([.8,.92,1]),0,255).astype(np.uint8)
src_n=N; N=10**6                                        # no fade out, the name stays to the last frame
from multiprocessing import Pool
with Pool(4) as p: fs=p.map(title,range(766,792))
cv2.imwrite('test.png',np.hstack([cv2.resize(fs[i],(330,587),interpolation=cv2.INTER_AREA) for i in(0,2,4,6,9,25)]))
p=subprocess.Popen(['ffmpeg','-v','error','-y','-i','porsche-edit.mp4','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-filter_complex','[0:v]trim=end_frame=766,setpts=PTS-STARTPTS[a];[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v]','-map','[v]','-map','0:a','-c:v','libx264','-crf','17','-preset','veryfast','-maxrate','25M','-bufsize','50M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','copy','-movflags','+faststart',out],stdin=subprocess.PIPE)
for f in fs: p.stdin.write(f.tobytes())
p.stdin.close(); sys.exit(p.wait())
