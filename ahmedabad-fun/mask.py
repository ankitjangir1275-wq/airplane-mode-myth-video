"""Person cut-outs, so titles can sit behind him: python mask.py isnet.onnx"""
import sys,cv2,numpy as np,onnxruntime as ort,os
s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider']); os.makedirs('mask',exist_ok=True)
def m(im):
    x=cv2.resize(im,(1024,1024))[...,::-1].astype(np.float32)/255-.5; o=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]
    o=(o-o.min())/(np.ptp(o)+1e-6); return cv2.resize((o*255).astype(np.uint8),im.shape[1::-1])
for n in('104159','104347','104359'): cv2.imwrite(f'mask/{n}.png',m(cv2.imread(f'clips/{n}.jpg')))
c=cv2.VideoCapture('clips/turn60.mp4'); o=[]
while 1:
    ok,f=c.read()
    if not ok: break
    o.append(m(f) if len(o)%2==0 else None)
for i in range(1,len(o),2): o[i]=((o[i-1].astype(int)+(o[i+1] if i+1<len(o) else o[i-1]))//2).astype(np.uint8)
np.save('mask/turn.npy',np.array(o)); print(len(o),o[0].shape)
p=[cv2.resize(x,(200,356)) for x in o[::12]]+[cv2.resize(cv2.imread(f'mask/{n}.png',0),(200,356)) for n in('104159','104347','104359')]; cv2.imwrite('mask/look.png',np.hstack(p))
