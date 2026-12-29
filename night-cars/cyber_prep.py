"""Black convertible clip (black and white): plate blur, car cut-out, filled background, frame-to-frame motion. Run 'fuse_live.py 110144 live_cyber.npy 98' first. python cyber_prep.py isnet.onnx, then python3 cyber_prep.py"""
import sys,numpy as np,cv2
cv2.setNumThreads(1)
from multiprocessing import Pool
U=2.5; X=750; L=np.load('live_cyber.npy',mmap_mode='r'); n,h,w=L.shape[:3]
PK=np.float32([(0,254,356),(10,271,361),(20,351,355),(30,486,305),(40,496,320),(50,415,333),(60,450,396),(70,535,461),(76,600,490),(98,900,600)])
def plates():                                           # follow the plate from hand-set points, snapped to the image
    P=[]
    for i in range(n):
        g=L[i][...,0]; cx,cy=[np.interp(i,PK[:,0],PK[:,c])*U for c in(1,2)]
        if cx<560*U:
            x0,y0=int(max(cx-170,0)),int(max(cy-110,0)); r=g[y0:int(cy+110),x0:min(int(cx+170),w)]; b=cv2.morphologyEx((r>max(135,np.percentile(r,88))).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,25))); k,_,st,_=cv2.connectedComponentsWithStats(b)
            c=[s for s in st[1:] if 45<s[3]<115 and s[2]>40 and s[4]>2200]
            if c: s=min(c,key=lambda s:abs(x0+s[0]+s[2]/2-cx)+abs(y0+s[1]+s[3]/2-cy)); X0,Y0,X1,Y1=x0+s[0],y0+s[1],x0+s[0]+s[2],y0+s[1]+s[3]; P.append((min(X0,cx-125),min(Y0,cy-50),max(X1,cx+125),max(Y1,cy+50))); continue
        P.append((cx-125,cy-55,cx+125,cy+55))
    return np.array(P)
def one(a):
    i,p,A=a; cv2.setNumThreads(1); I=L[i][...,0].astype(np.float32)
    x0,y0,x1,y1=[int(v) for v in p]; m=np.zeros((h,w),np.float32); cv2.rectangle(m,(x0-45,y0-14),(x1+30,y1+14),1,-1); m=cv2.GaussianBlur(m,(0,0),6); I=I*(1-m)+cv2.GaussianBlur(I,(0,0),34)*.62*m
    I=np.clip(I+.45*(I-cv2.GaussianBlur(I,(0,0),2.4))+.35*(I-cv2.GaussianBlur(cv2.resize(I,(w//8,h//8),interpolation=3),(0,0),5).repeat(8,0).repeat(8,1)[:h,:w]),0,255); I=np.clip((I-22)*1.16,0,255)
    s=(w//8,h//8); k=(cv2.dilate(cv2.resize(A,s,interpolation=3),np.ones((7,7)))>20).astype(np.uint8); f=cv2.resize(cv2.GaussianBlur(cv2.inpaint(cv2.resize(I,s,interpolation=3).astype(np.uint8),k,5,cv2.INPAINT_TELEA),(0,0),1.2),(w,h),interpolation=cv2.INTER_CUBIC); q=cv2.resize(cv2.GaussianBlur(k.astype(np.float32),(0,0),1.2),(w,h)); B=I*(1-q)+f*q
    y=np.arange(-X,h,dtype=np.float32)[:,None]; sky=np.interp(y,[-X,-200,250,620],[.22,.42,.72,1.])                       # hazy white sky brought down like a graduated filter
    def grow(Z):
        Z=cv2.copyMakeBorder(Z,X,0,0,0,cv2.BORDER_REFLECT_101); b=cv2.resize(cv2.GaussianBlur(cv2.resize(Z,None,fx=1/16,fy=1/16,interpolation=3),(0,0),6),Z.shape[1::-1]); k=np.clip(-y/90,0,1); return Z*(1-k)+b*k
    a=cv2.copyMakeBorder(A,X,0,0,0,cv2.BORDER_CONSTANT); al=a/255.; I2=grow(I); return i,np.clip(I2*(sky*(1-al)+al),0,255).astype(np.uint8),a,np.clip(grow(B)*sky,0,255).astype(np.uint8)
def flow(i):
    cv2.setNumThreads(1); g=[cv2.resize(L[j][...,0],(w//2,h//2),interpolation=3) for j in(i,min(i+1,n-1))]; return i,(cv2.GaussianBlur(cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(g[0],g[1],None),(0,0),2)[::4,::4]*2).astype(np.float32)
if __name__=='__main__':
  if len(sys.argv)>1:
    import onnxruntime as ort; s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider']); A=[]
    for i in range(n):
        x=np.clip(cv2.resize(np.asarray(L[i][:1700]),(1024,1024),interpolation=3)[...,::-1].astype(np.float32)*1.15,0,255); o=s.run(None,{s.get_inputs()[0].name:(x/255-.5).transpose(2,0,1)[None].astype(np.float32)})[0][0,0]; o=(o-o.min())/(np.ptp(o)+1e-6); m=np.zeros((h,w),np.float32); m[:1700]=cv2.resize(np.clip((o-.25)*2.2,0,1),(w,1700)); A.append((m*255).astype(np.uint8))
    A=np.array(A); A=np.array([np.median(A[max(0,i-1):i+2],0) if 0<i<n-1 else A[i] for i in range(n)]).astype(np.uint8); np.save('cy_mask.npy',A)
  else:                                                 # own process: forking after onnxruntime hangs
    A=np.load('cy_mask.npy'); P=plates(); print(P[::7].round().astype(int).tolist())
    O=[np.lib.format.open_memmap(f'cy_{c}.npy','w+',np.uint8,(n,h+X,w)) for c in 'IAB']
    with Pool(4) as p:
        for i,*r in p.imap(one,[(i,P[i],A[i]) for i in range(n)]):
            for o,v in zip(O,r): o[i]=v
        np.save('cy_flow.npy',np.array([f for _,f in p.imap(flow,range(n))]))
    t=[np.hstack([cv2.resize(O[c][i],(204,472)) for i in range(0,n,8)]) for c in(0,1,2)]; cv2.imwrite('test.png',np.vstack(t))
    cv2.imwrite('test2.png',np.vstack([np.hstack([cv2.putText(cv2.resize(O[0][i][X:X+1400],(340,350),interpolation=3),str(i),(5,25),0,.8,255,2) for i in r]) for r in(range(0,40,6),range(40,80,6))]))
