import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import torch,cv2,numpy as np;from net import load;import edl
torch.set_num_threads(1);k=int(sys.argv[1]);net=load('.');u,m=edl.need()
def up(f):
    with torch.inference_mode():y=net(torch.from_numpy(f[:,:,::-1].copy()).permute(2,0,1)[None].float()/255)
    return (y[0].clamp(0,1)*255).byte().permute(1,2,0).numpy()[:,:,::-1]
sp=edl.spans();u.sort(key=lambda j:sp[j][1]-sp[j][0]);todo=set(u[k::4]);c=cv2.VideoCapture('in.mp4');i=0
if k==0:
    print(len(u),len(m),flush=True)
while todo:
    ok,f=c.read()
    if not ok:break
    if i in todo:
        if not os.path.exists(f'sr/{i}.jpg'):
            a,b=sp[i];g=cv2.resize(f,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC);g[:,a*4:b*4]=up(f[:,a:b]);cv2.imwrite(f'sr/{i}.jpg',g,[1,95])
        todo.discard(i)
    i+=1
print('done',k,todo)
