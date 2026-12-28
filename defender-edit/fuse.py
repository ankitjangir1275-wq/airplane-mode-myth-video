"""Clean every live frame with its neighbours (tracked + optical flow, no AI upscaling). Writes live.npy at 2.5x"""
import numpy as np, cv2
from multiprocessing import Pool
cv2.setNumThreads(1)
D=np.load('prep.npz'); F,T=D['F'],D['T']; h,w=F.shape[1:3]; U=2.5; HW=(int(w*U),int(h*U)); I3=lambda M:np.vstack([M,[0,0,1]])
yy,xx=np.mgrid[0:HW[1],0:HW[0]].astype(np.float32); X=(xx+.5)/U-.5; Y=(yy+.5)/U-.5
def fuse(i,R=4):
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); b=F[i]; g=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY)
    base=cv2.resize(b,HW,interpolation=cv2.INTER_CUBIC).astype(np.float32); acc=base.copy(); W=np.ones(base.shape[:2]+(1,),np.float32); lb=cv2.GaussianBlur(base,(0,0),4)
    for q in range(max(0,i-R),min(len(T),i+R+1)):
        if q==i: continue
        m=(I3(T[q])@np.linalg.inv(I3(T[i]))).astype(np.float32); wq=cv2.warpAffine(F[q],m[:2],(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        f=cv2.resize(cv2.GaussianBlur(dis.calc(g,cv2.cvtColor(wq,cv2.COLOR_BGR2GRAY),None),(0,0),2),HW); xq=X+f[...,0]; yq=Y+f[...,1]
        s=cv2.remap(F[q],m[0,0]*xq+m[0,1]*yq+m[0,2],m[1,0]*xq+m[1,1]*yq+m[1,2],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        e=np.abs(cv2.GaussianBlur(s,(0,0),4)-lb).max(2); wt=(np.exp(-(e/7)**2)*.85)[...,None]; acc+=s*wt; W+=wt     # only where they agree
    o=acc/W
    for sg,a in((2.7,.8),(1.2,.6)): d=o-cv2.GaussianBlur(o,(0,0),sg); o=o+a*np.sign(d)*np.maximum(np.abs(d)-.6,0)
    return np.clip(o,0,255).astype(np.uint8)
if __name__=='__main__':
    o=np.lib.format.open_memmap('live.npy','w+',np.uint8,(len(T),HW[1],HW[0],3))
    with Pool(4) as p:
        for i,f in enumerate(p.imap(fuse,range(len(T)))): o[i]=f
