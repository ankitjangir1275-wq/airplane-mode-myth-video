# 4x-upscale listed frames: sr2.py K LIST   (LIST: a:0-512:2,b:0-95,p)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import torch,cv2;from net import load
torch.set_num_threads(1);k=int(sys.argv[1]);net=load('../w',.7);L=[]
for q in sys.argv[2].split(','):
    v=q.split(':')
    if v[0]=='p':L.append(('p.jpg','hi/p.jpg'));continue
    r=v[1].split('-');R=range(int(r[0]),int(r[1]),int(v[2]) if len(v)>2 else 1) if len(r)>1 else [int(r[0])]
    L+=[(f'f{v[0]}/{i:04d}.png',f'hi/{v[0]}{i:04d}.jpg') for i in R]
L=[x for x in L if not os.path.exists(x[1])]
for s,d in L[k::4]:
    f=cv2.imread(s);o=0
    if s[1]=='a' or s[1]=='b':f=f[300:860] if 0 else f
    with torch.inference_mode():y=net(torch.from_numpy(f[:,:,::-1].copy()).permute(2,0,1)[None].float()/255)
    cv2.imwrite(d,(y[0].clamp(0,1)*255).byte().permute(1,2,0).numpy()[:,:,::-1],[1,94])
