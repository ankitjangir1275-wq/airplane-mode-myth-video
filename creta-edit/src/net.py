import torch,torch.nn as nn,torch.nn.functional as F
class SR(nn.Module):
    def __init__(s,nf=64,nc=32,up=4):
        super().__init__()
        b=[nn.Conv2d(3,nf,3,1,1),nn.PReLU(nf)]
        for _ in range(nc): b+=[nn.Conv2d(nf,nf,3,1,1),nn.PReLU(nf)]
        b+=[nn.Conv2d(nf,3*up*up,3,1,1)]
        s.body=nn.ModuleList(b); s.up=up
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return F.pixel_shuffle(o,s.up)+F.interpolate(x,scale_factor=s.up,mode='nearest')
def load(d,dn=0.6):
    a=torch.load(d+'/sr.pth',map_location='cpu',weights_only=True)['params']
    b=torch.load(d+'/srdn.pth',map_location='cpu',weights_only=True)['params']
    m=SR(); m.load_state_dict({k:a[k]*dn+b[k]*(1-dn) for k in a}); return m.eval()
