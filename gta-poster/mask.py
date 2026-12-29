"""Cut-outs. python mask.py isnet.onnx"""
import sys,glob,os,numpy as np,cv2,onnxruntime as ort
s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider'])
TM=np.load('../ahmedabad-fun/mask/turn.npy')      # the turn was already cut out for the Ahmedabad reel
for f in sorted(glob.glob('work/*.png')):
    n=os.path.basename(f); k=n.split('_')[0]
    if k in('m','tower','build','cruise','boat','minih'): continue
    if k=='turn': cv2.imwrite('work/m_'+n,cv2.resize(TM[min(round((.62+int(n[5:7])*.55/12)*60),len(TM)-1)],(1080,1920),interpolation=2)); continue
    a=cv2.imread(f); x=cv2.resize(a,(1024,1024),interpolation=3)[...,::-1].astype(np.float32)/255-.5
    o=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]; o=(o-o.min())/(np.ptp(o)+1e-6); cv2.imwrite('work/m_'+n,(np.clip(cv2.resize(o,a.shape[1::-1],interpolation=2),0,1)*255).astype(np.uint8))
