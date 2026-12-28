"""Steady each shot on the stadium, clean it, and find the sky so numbers can stand behind the stadium."""
import cv2,numpy as np,subprocess,json,sys
from multiprocessing import Pool
cv2.setNumThreads(1)
SH={'a':(51.9,3.2),'b':(30.2,2.2),'c':(37.1,1.3),'d':(38.4,3.2),'e':(16.0,2.2),'f':(20.0,3.4),'g':(42.0,2.6),'h':(52.4,3.0),'i':(46.0,3.0),'j':(54.6,2.3)}
def sky(f):
    g=cv2.GaussianBlur(f,(0,0),1).astype(np.float32); h=f.shape[0]; ref=cv2.GaussianBlur(f,(0,0),14).astype(np.float32)
    lab=cv2.cvtColor((g/255).astype(np.float32),cv2.COLOR_BGR2LAB); gr=cv2.magnitude(cv2.Sobel(lab[...,0],-1,1,0),cv2.Sobel(lab[...,0],-1,0,1))
    top=np.median(lab[20:120],(0,1)); base=lab-top; d=np.sqrt((base[...,0]*.5)**2+base[...,1]**2+base[...,2]**2); e=(gr>14)|(d>17); e[:90]=False
    return e.astype(np.uint8)
def one(k):
    t0,L=SH[k]; F=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(t0),'-i','clips/105451.mp4','-t',str(L),'-vf','fps=60,hqdn3d=2:1.5:5:5','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout,np.uint8).reshape(-1,832,464,3)
    G=[cv2.GaussianBlur(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(0,0),1.2)[150:520].astype(np.float32) for f in F]; P=[np.zeros(3)]
    for a,b in zip(G,G[1:]):                       # frame-to-frame shift + zoom of the stadium band
        p=cv2.goodFeaturesToTrack(a,200,.01,7); q,s,_=cv2.calcOpticalFlowPyrLK(a.astype(np.uint8),b.astype(np.uint8),p,None,winSize=(25,25)); s=s[:,0]>0; p,q=p[s,0],q[s,0]; far=p[:,1]<300
        m,_=cv2.estimateAffinePartial2D(p[far],q[far],ransacReprojThreshold=1.5) if far.sum()>8 else (None,0); m=np.float64([[1,0,0],[0,1,0]]) if m is None else m
        c=np.array([232.,115,1]); v=m@c-c[:2]; P.append(P[-1]+[v[0],v[1],np.log(max(np.hypot(m[0,0],m[1,0]),.5))])
    P=np.array(P); n=len(P); x=np.linspace(-1,1,n); T=np.stack([np.polyval(np.polyfit(x,P[:,j],2),x) for j in range(3)],1)
    out=[]
    for f,d in zip(F,T-P):
        z=np.exp(d[2]); out.append(cv2.warpAffine(f,np.float32([[z,0,232*(1-z)+d[0]],[0,z,265*(1-z)+d[1]]]),(464,832),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT))
    np.save(f'work/{k}.npy',np.array(out)); return k,n,np.abs(T-P).max(0).round(2).tolist()
if __name__=='__main__':
    import os; os.makedirs('work',exist_ok=True)
    with Pool(4) as p:
        for r in p.imap_unordered(one,SH): print(r)
    o=[]
    for k in SH: f=np.load(f'work/{k}.npy')[30]; o.append(np.vstack([f,cv2.merge([sky(f)*255]*3)]))
    cv2.imwrite('work/look.png',cv2.resize(np.hstack(o),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
