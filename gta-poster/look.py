"""Turn a frame into a hand-inked game-poster drawing: flat paint, black ink lines, pink and orange night. python3 look.py (needs work/*.png and work/m_*.png)"""
import cv2,numpy as np,glob,os,sys
from multiprocessing import Pool
cv2.setNumThreads(1)
WHO={'smile','side','turn','fafda','back','end'}      # pictures of people: keep the face and the dark hair
def lerp(x,xs,cs): return np.stack([np.interp(x,xs,[c[i] for c in cs]) for i in range(3)],-1).astype(np.float32)
# night colours, dark to light (BGR)
NIGHT=[(58,14,28),(120,24,92),(150,48,214),(92,104,255),(96,190,255),(205,238,255)]; XS=[0,.2,.42,.62,.82,1]
def paint(k,m,img):
    h,w=img.shape[:2]; s=cv2.resize(img,(w//2,h//2),interpolation=cv2.INTER_AREA)
    if k in('turn','fafda','cheers','mercs','minih'): s=cv2.fastNlMeansDenoisingColored(s,None,4,6,5,11)
    for _ in range(3 if k in WHO else 5): s=cv2.bilateralFilter(s,9,26,6)
    lab=cv2.cvtColor(s.astype(np.float32)/255,cv2.COLOR_BGR2LAB); L=lab[...,0]/100
    lo,hi=np.percentile(L,2),np.percentile(L,98.5); L=np.clip((L-lo)/(hi-lo+1e-6),0,1); mm=cv2.resize(m,(w//2,h//2))
    if (mm>.5).mean()>.02: a=L[mm>.5]; l2,h2=np.percentile(a,3),np.percentile(a,98); F=np.clip((np.clip(cv2.resize(L,None,fx=1,fy=1),0,1)-l2)/(h2-l2+1e-6),0,1)*.6+np.clip(L/max(h2,.35),0,1)*.4
    else: F=L
    if k in WHO: F=F*.45+np.clip(L/max(h2,.35),0,1)*.55; ch=np.hypot(lab[...,1],lab[...,2]); F=F*(1-.8*np.clip(1.25-ch/16,0,1)*np.clip((.68-F)/.25,0,1)); F=F**1.12
    c8=cv2.createCLAHE(1.6,(4,6)); q=lambda x,n:(lambda y:(np.floor(y)+.5+.5*np.tanh(7*(y-np.floor(y)-.5)))/n)(x*n)
    Lb=q(cv2.GaussianBlur(c8.apply((L*255).astype(np.uint8)),(0,0),1.2).astype(np.float32)/255,6); Lf=q(cv2.GaussianBlur(F.astype(np.float32),(0,0),1.1),6)
    bgc=lerp(np.clip(Lb,0,1),XS,NIGHT); own=lab.copy(); own[...,0]=Lb*92+4; own[...,1:]*=1.7; own=np.clip(cv2.cvtColor(own,cv2.COLOR_LAB2BGR),0,1)*255; z=.62 if k in('cheers','minih') else .28; bgc=bgc*(1-z)+own*z
    fg=lab.copy(); fg[...,0]=10+Lf*84; fg[...,1:]=np.clip(fg[...,1:]*(2.0 if k=='mini' else 1.6 if k in WHO else 1.45),-85,85); fg=np.clip(cv2.cvtColor(fg,cv2.COLOR_LAB2BGR),0,1)*255
    warm=lerp(np.clip(Lf,0,1),[0,.35,1],[(70,14,44),(150,120,205),(225,248,255)]); fg=fg*.88+warm*.12                                  # plum shadows, warm light
    m3=mm[...,None]; x=fg*m3+bgc*(1-m3); x=cv2.resize(x,(w,h),interpolation=cv2.INTER_CUBIC)
    g=cv2.cvtColor(cv2.resize(s,(w,h),interpolation=cv2.INTER_CUBIC),cv2.COLOR_BGR2GRAY).astype(np.float32); g=np.log1p(g/255*6)/np.log(7)
    ink=np.zeros((h,w),np.float32)
    for sg,t,wt in((1.8,.010,1.),(3.6,.017,.9)): d=cv2.GaussianBlur(g,(0,0),sg*1.6)-cv2.GaussianBlur(g,(0,0),sg); ink=np.maximum(ink,wt*np.clip((d-t)/.012,0,1))
    b=(ink>.4).astype(np.uint8); n,lb,st,_=cv2.connectedComponentsWithStats(b,connectivity=8); keep=st[:,4]>150; keep[0]=False; ink*=cv2.dilate(keep[lb].astype(np.uint8),np.ones((3,3)))
    ink*=(.55+.45*m); x=x*(1-.93*ink[...,None])+np.float32([26,6,18])*.93*ink[...,None]
    return x
def outline(m,r):
    k=cv2.getStructuringElement(2,(2*r+1,2*r+1)); return cv2.GaussianBlur(cv2.dilate(m,k),(0,0),1)
def one(f):
    n=os.path.basename(f)[:-4]; k=n.split('_')[0]; img=cv2.imread(f); mf=f'work/m_{n}.png'; m=np.zeros(img.shape[:2],np.float32)
    if os.path.exists(mf) and k!='cheers':
        m=np.clip((cv2.imread(mf,0).astype(np.float32)-110)/60,0,1)
        if k=='turn':                                                                       # the white chairs beside him are not part of him
            l=cv2.cvtColor(cv2.GaussianBlur(img,(0,0),4).astype(np.float32)/255,cv2.COLOR_BGR2LAB); w=((np.hypot(l[...,1],l[...,2])<15)&(l[...,0]>38)&(m>.3)).astype(np.uint8); w=cv2.morphologyEx(w,cv2.MORPH_OPEN,np.ones((9,9))); _,lb,st,_=cv2.connectedComponentsWithStats(w); big=[i for i in range(1,len(st)) if st[i,4]>11000]
            y=int(.89*len(m)); m[y:]*=1-cv2.dilate((l[y:,:,2]>1.5).astype(np.uint8),np.ones((9,9)))      # deck and dark bag near the feet
            if big: m=m*(1-cv2.dilate(np.isin(lb,big).astype(np.uint8),cv2.getStructuringElement(2,(35,35)))); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(41,41)))
        q,lb,st,_=cv2.connectedComponentsWithStats((m>.5).astype(np.uint8)); m*=cv2.dilate(np.isin(lb,[i for i in range(1,q) if st[i,4]>(.012*m.size if k!='turn' else st[1:,4].max()-1)]).astype(np.uint8),np.ones((5,5))); m=cv2.GaussianBlur(m,(0,0),1.5); m=np.clip((m-.35)/.3,0,1)
    x=paint(k,m,img); o=outline(m,7)[...,None]; mm=m[...,None]; x=np.where(o>mm,x*(1-(o-mm))+np.float32([22,4,14])*(o-mm),x)          # thick ink around the subject
    np.save(f'work/c_{n}.npy',np.dstack([np.clip(x,0,255),np.maximum(m,o[...,0])*255]).astype(np.uint8)); return n
if __name__=='__main__':
    F=[f for f in sorted(glob.glob('work/*.png')) if not os.path.basename(f).startswith('m_')]
    if len(sys.argv)>1: F=[f for f in F if '_00' in f]
    with Pool(4) as p: r=p.map(one,F,chunksize=1)
    f=sorted(glob.glob('work/c_*_00.npy')); T=[cv2.resize(np.load(a)[...,:3],(330,500),interpolation=3) for a in f]; T+=[T[0]*0]*(-len(T)%6); cv2.imwrite('test.png',np.vstack([np.hstack(T[i:i+6]) for i in range(0,len(T),6)]))
