"""Track the car, blur its plate and stack real frames into a cleaner still for the close-ups. Writes prep.npz"""
import subprocess, numpy as np, cv2
w,h=478,850
raw=subprocess.run(['ffmpeg','-v','error','-i','clips/defender.mp4','-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True,check=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,h,w,3).copy(); G=[cv2.cvtColor(f,cv2.COLOR_BGR2GRAY) for f in F]
I3=lambda M:np.vstack([M,[0,0,1]]); CR=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,80,1e-5)
def ecc(tpl,img,box,M,mode=cv2.MOTION_AFFINE):
    x0,y0,x1,y1=[int(v) for v in box]; x0,y0,x1,y1=max(0,x0),max(0,y0),min(w,x1),min(h,y1)
    S=np.float64([[1,0,x0],[0,1,y0],[0,0,1]]); m=(I3(M)@S)[:2].astype(np.float32)
    c,m=cv2.findTransformECC(tpl[y0:y1,x0:x1],img,m,mode,CR,None,3); return c,(I3(m)@np.linalg.inv(S))[:2]
# T[i]: frame-0 pixel -> frame-i pixel, following the rear of the car; re-keyed so the template never gets much bigger than the car
box0=np.float64([[8,190],[290,480]]); T=[np.eye(3)[:2]]; k=0; Mk=np.eye(3)[:2]
for i in range(1,110):
    p=(np.c_[box0,[1,1]]@Mk.T).ravel()
    c,m=ecc(G[k],G[i],p,(I3(T[-1])@np.linalg.inv(I3(Mk)))[:2]); T.append((I3(m)@I3(Mk))[:2])
    if c<.8: print('weak',i,round(c,3))
    if i-k>=8: k,Mk=i,T[-1]
T=np.array(T)
# sharper still: average several aligned real frames per region, 4x
U=4; hi=cv2.resize(F[0],None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC).astype(np.float32); raw0=hi.copy()
for x0,y0,x1,y1 in [(12,232,196,412),(170,250,300,400),(0,370,300,490),(180,185,300,300),(235,380,315,490)]:
    acc=np.zeros(((y1-y0)*U,(x1-x0)*U,3),np.float32); W=0
    for i in range(0,14):
        try: c,m=ecc(G[0],G[i],(x0,y0,x1,y1),T[i])
        except cv2.error: continue
        if c<.93: continue
        A=(I3(m)@np.float64([[1/U,0,x0],[0,1/U,y0],[0,0,1]]))[:2]; sc=np.sqrt(abs(np.linalg.det(m[:,:2]))); wt=sc**4*(c-.9)
        acc+=wt*cv2.warpAffine(F[i],A,(acc.shape[1],acc.shape[0]),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(np.float32); W+=wt
    acc/=W; m=np.zeros(acc.shape[:2],np.float32); m[24:-24,24 if x0 else 0:-24]=1; m=cv2.GaussianBlur(m,(0,0),12)[...,None]
    s=hi[y0*U:y1*U,x0*U:x1*U]; s[:]=s*(1-m)+acc*m
for sg,am in((5,.9),(2.2,.6)): hi+=am*(hi-cv2.GaussianBlur(hi,(0,0),sg))
hi=np.clip(hi,0,255).astype(np.uint8)
# plate
P=np.float32([[80,406],[178,398],[180,428],[82,442]])
def plate(im,M,s):
    q=cv2.transform(P[None],np.float32(M))[0]*s; c=q.mean(0); q=(q-c)*1.12+c; hgt=np.linalg.norm(q[3]-q[0])
    if hgt<4: return im
    m=np.zeros(im.shape[:2],np.float32); cv2.fillConvexPoly(m,q.astype(np.int32),1.); m=cv2.GaussianBlur(m,(0,0),max(.8,hgt*.05))[...,None]
    return (im*(1-m)+cv2.GaussianBlur(im,(0,0),hgt*.42)*m).astype(np.uint8)
hi=plate(hi,np.eye(3)[:2],U)
for i in range(len(T)): F[i]=plate(F[i],T[i],1)
np.savez('prep.npz',F=F,T=T,hi=hi)
if __name__=='__main__':
    cv2.imwrite('prep.png',np.hstack([cv2.resize(x[185*U:490*U,:310*U],(930,915),interpolation=cv2.INTER_AREA) for x in(raw0.astype(np.uint8),hi)]))
    o=[]
    for i in(0,10,20,30,45,60,75,90): o.append(cv2.warpAffine(F[i],T[i],(310,320),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP) if 0 else cv2.warpAffine(F[i],(I3(T[i])@np.float64([[1,0,0],[0,1,180],[0,0,1]]))[:2],(310,320),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP))
    cv2.imwrite('trk.png',np.vstack([np.hstack(o[:4]),np.hstack(o[4:])]))
