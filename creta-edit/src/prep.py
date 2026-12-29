import onnxruntime as o,cv2,numpy as np,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import edl,torch;from net import load
im=cv2.imread('car.jpg');net=load('.',.8)
with torch.inference_mode():
    rows=[];h=im.shape[0];st=418
    for y in range(0,h,st):
        a,b=max(0,y-16),min(h,y+st+16)
        z=net(torch.from_numpy(im[a:b,:,::-1].copy()).permute(2,0,1)[None].float()/255)[0].clamp(0,1)
        z=(z*255).byte().permute(1,2,0).numpy()[:,:,::-1];rows.append(z[(y-a)*4:(y-a+min(st,h-y))*4])
b=np.vstack(rows);cv2.imwrite('carhi.png',cv2.resize(b,(1620,2882),interpolation=cv2.INTER_AREA))
so=o.SessionOptions();so.intra_op_num_threads=1
s=o.InferenceSession('isnet.onnx',so);n=s.get_inputs()[0].name;c=cv2.VideoCapture('in.mp4');i=0;_,m=edl.need()
while i<=max(m):
    ok,f=c.read()
    if i in m:
        x=(cv2.resize(f,(1024,1024))[:,:,::-1].astype('f4')/255-.5).transpose(2,0,1)[None]
        r=s.run(None,{n:x})[0][0,0];r=(r-r.min())/(r.max()-r.min());cv2.imwrite(f'mk/{i}.png',(cv2.resize(r,(1272,720))*255).astype('u1'))
    i+=1
print('prep ok')
