"""Pick stills, clean them with neighbouring frames, cut out the cars: python select_shots.py isnet.onnx"""
import cv2,numpy as np,sys,os
from multiprocessing import Pool
V=dict(rapidw=('105104',157),glew=('105064',434),mg1=('105101',75),mg2=('105101',139),gle=('105064',61),cday=('105089',208),ciaz=('105098',20),defe=('110145',199),redn=('105261',215),ecls=('105050',216),xuv=('105050',483),slv=('105064',719),taj=('105446',169),city=('105416',159),cretan=('112452',63),ecls2=('105050',179),rapid=('105104',188),cab1=('110144',21),cab2=('110144',77),redw=('104947',43),xuv2=('105050',472),cday2=('105089',326),red=('104947',0))
P=dict(mini='105022',badge='104980',merc='104935',creta1='112416',creta2='112415',creta3='112414')
def grab(a):
    n,(k,j)=a; c=cv2.VideoCapture(f'clips/{k}.mp4'); F={}
    for i in range(j+3):
        ok,f=c.read()
        if ok and i>=j-2: F[i]=f
    r=F[j]; g=cv2.cvtColor(r,6); acc=r.astype(np.float32); w=np.ones(g.shape,np.float32); h,W=g.shape; yy,xx=np.mgrid[0:h,0:W].astype(np.float32)
    for i,f in F.items():                                   # average neighbours only where they line up
        if i==j: continue
        fl=cv2.calcOpticalFlowFarneback(g,cv2.cvtColor(f,6),None,.5,4,21,4,7,1.5,0); q=cv2.remap(f,xx+fl[...,0],yy+fl[...,1],1,borderMode=1); e=cv2.GaussianBlur(np.abs(q.astype(np.float32)-r).mean(2),(0,0),1.5); a=np.exp(-(e/7)**2); acc+=q*a[...,None]; w+=a
    r=np.clip(acc/w[...,None],0,255).astype(np.uint8); s=max(1,1080/W)
    if s>1: r=cv2.resize(r,None,fx=s,fy=s,interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(f'sel/{n}.png',r)
if __name__=='__main__':
    import onnxruntime as ort
    with Pool(4) as p: p.map(grab,V.items(),chunksize=1)
    for n,k in P.items(): cv2.imwrite(f'sel/{n}.png',cv2.imread(f'clips/{k}.jpg'))
    s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider']); T=[]
    for n in [*V,*P]:
        im=cv2.imread(f'sel/{n}.png'); x=cv2.resize(im,(1024,1024),interpolation=3)[...,::-1].astype(np.float32); x=np.clip(x*(110/max(x.mean(),20)),0,255) if x.mean()<80 else x; o=s.run(None,{s.get_inputs()[0].name:(x/255-.5).transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
        o=(o-o.min())/(np.ptp(o)+1e-6); m=cv2.resize((o*255).astype(np.uint8),im.shape[1::-1]); cv2.imwrite(f'mask/{n}.png',m)
        k=460/im.shape[0]; a=cv2.resize(im,None,fx=k,fy=k,interpolation=3); b=cv2.resize(m,a.shape[1::-1]); h,w=a.shape[:2]
        for i in range(1,10): cv2.line(a,(0,h*i//10),(w,h*i//10),(255,255,0),1); cv2.line(a,(w*i//10,0),(w*i//10,h),(255,255,0),1)
        c=np.hstack([a,cv2.merge([b]*3)]); T.append(cv2.putText(c,n,(4,18),0,.65,(0,255,255),2))
    for i in range(0,len(T),10):
        g=T[i:i+10]; R=[np.hstack(g[j:j+3]) for j in range(0,len(g),3)]; W=max(r.shape[1] for r in R); cv2.imwrite(f'mask/_look{i//10}.png',np.vstack([np.pad(r,((0,0),(0,W-r.shape[1]),(0,0))) for r in R]))
