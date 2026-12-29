"""Clean each frame of a clip with its neighbours (optical flow, no AI) and blur the Mercedes plate. Writes 2.5x frames.
python3 fuse_live.py [clip out.npy last_frame], default: the Mercedes clip to live.npy"""
import sys,numpy as np,cv2
from multiprocessing import Pool
cv2.setNumThreads(1); U=2.5
CL,OUT,LAST=(sys.argv[1:]+['104947','live.npy','999'][len(sys.argv)-1:]); c=cv2.VideoCapture(f'clips/{CL}.mp4'); F=[]
while 1:
    ok,f=c.read()
    if not ok or len(F)>int(LAST): break
    F.append(f)
h,w=F[0].shape[:2]; HW=(int(w*U),int(h*U)); yy,xx=np.mgrid[0:HW[1],0:HW[0]].astype(np.float32); X=(xx+.5)/U-.5; Y=(yy+.5)/U-.5
def fuse(i,R=3):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); g=cv2.cvtColor(F[i],6); b=cv2.resize(F[i],HW,interpolation=cv2.INTER_CUBIC).astype(np.float32); acc=b.copy(); W=np.ones(b.shape[:2]+(1,),np.float32); lb=cv2.GaussianBlur(b,(0,0),4)
    for q in range(max(0,i-R),min(len(F),i+R+1)):
        if q==i: continue
        f=cv2.resize(cv2.GaussianBlur(d.calc(g,cv2.cvtColor(F[q],6),None),(0,0),1.5),HW); s=cv2.remap(F[q],X+f[...,0],Y+f[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        a=(np.exp(-(np.abs(cv2.GaussianBlur(s,(0,0),4)-lb).max(2)/7)**2)*.85)[...,None]; acc+=s*a; W+=a
    o=acc/W
    for sg,k in((2.7,.8),(1.2,.6)): e=o-cv2.GaussianBlur(o,(0,0),sg); o=o+k*np.sign(e)*np.maximum(np.abs(e)-.8,0)
    if i<40 and CL=='104947':                                            # rear plate leaves the frame on the left
        cx,cy=np.array([49-1.64*i,384+.32*i])*U; m=np.zeros(HW[::-1],np.float32); cv2.rectangle(m,(int(cx-19*U),int(cy-17*U)),(int(cx+19*U),int(cy+17*U)),1,-1); m=cv2.GaussianBlur(m,(0,0),5)[...,None]; o=o*(1-m)+cv2.GaussianBlur(cv2.GaussianBlur(o,(0,0),16),(0,0),10)*m
    return np.clip(o,0,255).astype(np.uint8)
if __name__=='__main__':
    o=np.lib.format.open_memmap(OUT,'w+',np.uint8,(len(F),HW[1],HW[0],3))
    with Pool(4) as p:
        for i,f in enumerate(p.imap(fuse,range(len(F)))): o[i]=f
