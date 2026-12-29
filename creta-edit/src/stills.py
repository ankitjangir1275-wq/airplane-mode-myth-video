import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import cv2,numpy as np,torch,onnxruntime as ort;from net import load
torch.set_num_threads(4);net=load('.',.75);c=cv2.VideoCapture('in.mp4')
so=ort.SessionOptions();so.intra_op_num_threads=4;se=ort.InferenceSession('isnet.onnx',so);nm=se.get_inputs()[0].name
def ell(x,y,a,b,r=0):return cv2.ellipse2Poly((int(x*10),int(y*10)),(int(a*10),int(b*10)),r,0,360,6)/10.
SH={3.0:{'wheel':ell(201,301,52,50)},10.5:{'wheel':ell(363,277,74,62,8)},
24.0:{'lamp':[(153,43),(389,22),(370,179),(300,181),(269,180),(231,159),(200,118)]},
19.7:{'logo':ell(331,122,43,21,-3)},41.5:{'wheel':ell(223,273,51,50)},
47.0:{'tail':[(424,127),(470,121),(524,112),(513,124),(508,146),(500,166),(474,208),(466,205),(454,177),(438,150)],'wheel':ell(296,285,46,50)},
51.5:{'tail':[(185,124),(232,129),(240,165),(216,202),(190,200),(186,165)],'plate':[(316,195),(431,198),(431,230),(317,228)]},
34.5:{'lamp':[(182,122),(354,122),(341,152),(322,193),(300,221),(275,231),(216,232),(204,190)]}}
o=[]
for t,sh in SH.items():
    c.set(1,int(round(t*29.928)));_,f=c.read()
    with torch.inference_mode():y=net(torch.from_numpy(f[:,:,::-1].copy()).permute(2,0,1)[None].float()/255)
    y=(y[0].clamp(0,1)*255).byte().permute(1,2,0).numpy()[:,:,::-1];cv2.imwrite(f'st/{t}.png',y)
    x=(cv2.resize(f,(1024,1024))[:,:,::-1].astype('f4')/255-.5).transpose(2,0,1)[None]
    r=se.run(None,{nm:x})[0][0,0];r=(r-r.min())/(r.max()-r.min());m=cv2.resize(r,(636,360))
    if t==41.5:
        P=np.array([(37,190),(36,150),(46,120),(62,92),(100,72),(180,64),(240,60),(300,26),(360,0),(636,0),(636,240),(540,247),(345,264),(300,266),(296,300),(270,330),(225,340),(180,334),(150,308),(142,270),(110,269),(70,250),(42,222)],'i4')
        g=np.full((360,636),0,'u1');cv2.fillPoly(g,[P],1);k=np.ones((9,9),'u1');G=np.where(cv2.erode(g,k)>0,1,np.where(cv2.dilate(g,k)>0,3,0)).astype('u1')
        G[0:4,360:]=1;cv2.grabCut(f,G,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);m=cv2.GaussianBlur(((G==1)|(G==3)).astype('f4'),(0,0),1.3)
    cv2.imwrite(f'st/{t}m.png',m*255)
    d=cv2.resize(f,None,fx=2,fy=2)
    for p in sh.values():cv2.polylines(d,[(np.array(p)*2).round().astype('i4')],True,(0,255,0),1,cv2.LINE_AA)
    o.append(np.vstack([d,(cv2.resize(f*np.clip((m[...,None]-.3)/.4,0,1),(1272,720))).astype('u1')]) if t in(3.0,41.5,47.0,51.5) else d)
np.save('st/shapes.npy',np.array([{str(k):{a:np.array(b,'f4') for a,b in v.items()} for k,v in SH.items()}],dtype=object),allow_pickle=True)
A=[x for x in o if len(x)>720];C=[x for x in o if len(x)==720]
cv2.imwrite('t/s1.jpg',cv2.resize(np.vstack([np.hstack(A[:2]),np.hstack(A[2:])]),None,fx=.75,fy=.75));cv2.imwrite('t/s2.jpg',cv2.resize(np.vstack([np.hstack(C[:2]),np.hstack(C[2:])]),None,fx=.75,fy=.75))
