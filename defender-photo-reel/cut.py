"""Car cut-outs. python cut.py isnet.onnx"""
import sys,numpy as np,cv2,onnxruntime as ort
s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider'])
for k in [36,37,70,73,77,54]:
    a=cv2.imread(f'photos/{k}.jpg'); x=cv2.resize(a,(1024,1024),interpolation=3)[...,::-1].astype(np.float32)/255-.5
    o=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]; o=(o-o.min())/(np.ptp(o)+1e-6); cv2.imwrite(f'cache/m{k}.png',(np.clip(cv2.resize(o,a.shape[1::-1],interpolation=2),0,1)*255).astype(np.uint8))
