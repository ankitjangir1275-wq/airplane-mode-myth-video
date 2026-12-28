"""Blur the plates, cut out the car, apply the night grade. Writes src.npy (graded frames) and mask.npz"""
import cv2, numpy as np
from multiprocessing import Pool
cv2.setNumThreads(1); w,h=720,1280
SH=[0,49,81,114,147,180,213,246,278,311,344,386]                 # source shots
HZ=[640,540,790,0,560,190,570,0,0,0,500]                         # horizon, 0 = none
PL={0:(25,[(396,620),(431,612),(432,634),(397,641)]),1:(65,[(402,574),(450,558),(450,591),(402,607)]),4:(163,[(56,617),(113,626),(112,653),(56,643)]),10:(358,[(174,579),(284,579),(284,610),(174,610)])}
c=cv2.VideoCapture('clips/porsche.mp4'); F=[]
while 1:
    ok,f=c.read()
    if not ok: break
    F.append(f)
F=np.array(F)
def curve(p): x,y=zip(*p); return np.interp(np.arange(256),x,y).astype(np.float32)
L=curve([(0,2),(20,14),(45,42),(80,74),(120,118),(160,166),(200,212),(255,248)])
def work(k):
    a,b=SH[k],SH[k+1]; o=[]
    if k in PL:
        r,q=PL[k]; q=np.float32(q)*1.44; g=lambda i:cv2.cvtColor(F[i],cv2.COLOR_BGR2GRAY); x0,y0=np.maximum(q.min(0)-110,0).astype(int); x1,y1=(q.max(0)+110).astype(int); ref=g(r)[y0:y1,x0:x1]; W={}
        for rng in(range(r,b),range(r-1,a-1,-1)):
            M=np.eye(2,3,dtype=np.float32)
            for i in rng:
                try: _,M=cv2.findTransformECC(ref,g(i)[y0:y1,x0:x1],M,cv2.MOTION_AFFINE,(3,60,1e-5),None,5)
                except cv2.error: pass
                W[i]=(q-(x0,y0))@M[:,:2].T+M[:,2]+(x0,y0)
    yy=np.arange(h,dtype=np.float32)[:,None]; sky=1-.62*np.clip((HZ[k]+30-yy)/(HZ[k]*.55),0,1)**.8 if HZ[k] else np.ones((h,1),np.float32)
    for i in range(a,b):
        f=F[i].copy()
        if k in PL:
            m=np.zeros((h,w),np.uint8); cv2.fillConvexPoly(m,np.round(W[i]).astype(np.int32),255); m=cv2.dilate(m,np.ones((5,5))); s=float(np.ptp(q[:,0]))/3
            f=f.astype(np.float32); u=m[...,None]/255.; bl=cv2.GaussianBlur(f*u,(0,0),s)/(cv2.GaussianBlur(u.astype(np.float32),(0,0),s)[...,None]+1e-4); e=cv2.GaussianBlur(m,(0,0),1.5)[...,None]/255.; f=f*(1-e)+bl*e
        f=f.astype(np.float32); l=f@np.float32([.11,.59,.3]); red=np.clip((f[...,2]-np.maximum(f[...,0],f[...,1])-45)/45,0,1)*(f[...,1]<95)
        l1=l+.35*(l-cv2.GaussianBlur(l,(0,0),14)); n=L[np.clip(l1,0,255).astype(np.uint8)]*sky; t=(n/255)[...,None]
        c=(f-l[...,None])*(n/(l+6))[...,None]*(.38+1.25*red[...,None])
        o_=n[...,None]+c+np.float32([15,7,-9])*(1-t)**2*np.clip(t*6,0,1)+np.float32([-22,2,9])*t*(1-.3*t)          # teal shadows, cream lights
        o_+=.32*(o_-cv2.GaussianBlur(o_,(0,0),1.3)); o.append(np.clip(o_,0,255).astype(np.uint8))
    return o
def cut(i,box):
    s=F[i]; m=np.zeros((h,w),np.uint8); cv2.grabCut(s,m,box,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_RECT); m=((m==1)|(m==3)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+st[1:,4].argmax()).astype(np.uint8)*255; m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15))); return cv2.GaussianBlur(cv2.erode(m,np.ones((3,3))),(0,0),1)
if __name__=='__main__':
    with Pool(4) as p: G=np.array([f for s in p.map(work,range(11),chunksize=1) for f in s])
    np.save('src.npy',G); B=cut(147,(40,680,650,325))
    l=cv2.GaussianBlur(F[147],(0,0),3).max(2); yy=np.arange(h)[:,None]; B[(l>78)&(yy>905)]=0; B=cv2.morphologyEx(B,cv2.MORPH_CLOSE,np.ones((25,25))); B=cv2.morphologyEx(B,cv2.MORPH_OPEN,np.ones((9,9)))
    lg=cv2.imread('clips/logo.png'); m=np.zeros((1102,1102),np.uint8); cv2.floodFill(lg,m,(0,0),(0,0,0),(12,)*3,(12,)*3); a=cv2.erode(255-m[1:-1,1:-1]*255,np.ones((3,3))); ys,xs=np.nonzero(a>0); q=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]
    np.savez('mask.npz',car=B,logo=np.dstack([lg,a])[q])
