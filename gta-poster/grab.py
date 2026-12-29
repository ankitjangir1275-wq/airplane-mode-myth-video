"""Collect the stills and short live bits (12 drawings a second) used in the poster reel; plates are already hidden in the car reels."""
import cv2,subprocess,numpy as np
A='../ahmedabad-fun/clips/'; N='../night-cars/'
P={'side':A+'104290.jpg','end':A+'104159.jpg','boat':A+'104281.jpg','cruise':A+'104284.jpg','tower':A+'104317.jpg','food':A+'104299.jpg','mini':N+'clips/105022.jpg','build':A+'104293.jpg'}
# name: file, start, length, speed
V={'turn':(A+'turn60.mp4',.62,1.1,.55),'merc':(N+'red-mercedes.mp4',.36,.05,1),'mercs':(N+'red-mercedes.mp4',.85,.6,.6),'minih':(N+'green-mini.mp4',1.45,.4,.4),'fafda':(A+'104221.mp4',4.35,1.3,1),'cheers':(A+'104362.mp4',2.3,1.1,1)}
def fit(i):
    h,w=i.shape[:2]; s=max(1080/w,1920/h); return cv2.resize(i,(max(1080,round(w*s)),max(1920,round(h*s))),interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)
if __name__=='__main__':
    for k,f in P.items(): cv2.imwrite(f'work/{k}_00.png',fit(cv2.imread(f)))
    for k,(f,a,d,sp) in V.items():
        c=cv2.VideoCapture(f); w,h=int(c.get(3)),int(c.get(4)); r=12/sp
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-i',f,'-t',str(d),'-vf',f'fps={r}','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout,np.uint8).reshape(-1,h,w,3)
        if d<.1: x=x[:1]
        for n,i in enumerate(x): cv2.imwrite(f'work/{k}_{n:02d}.png',fit(i))
        print(k,len(x),x.shape)
