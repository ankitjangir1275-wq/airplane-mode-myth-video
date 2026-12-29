"""Clean plates, darken surroundings, one show-room look, taller canvas. python3 prep.py"""
import numpy as np,cv2
from multiprocessing import Pool
PAD=1500
PL={37:[(446,2222),(1012,2316),(1018,2490),(452,2348)],70:[(1494,2010),(2352,2010),(2352,2218),(1494,2218)],73:[(1500,2084),(2340,2084),(2340,2326),(1500,2326)],77:[(860,1876),(1568,1900),(1568,2088),(858,2064)]}   # number plates become a black DEFENDER plate
BL={37:[(2080,500,2800,730)],70:[(3640,1330,3839,1540)],73:[(560,840,820,1000),(200,820,420,1000)],250:[(745,215,1500,80,3350,0,3470,820,2900,905,2300,860,1240,880),(0,350,1000,900)],348:[(0,0,1100,850),(1300,0,3400,760)],263:[(0,0,3839,720)]}
def plate(a,q):
    p=np.zeros((240,900,3),np.uint8)+14; cv2.rectangle(p,(8,8),(891,231),(70,70,70),3)
    from PIL import Image,ImageDraw,ImageFont
    i=Image.fromarray(p); d=ImageDraw.Draw(i); f=ImageFont.truetype('../car-edit/fonts/Anton-Regular.ttf',118); t='D E F E N D E R'; b=d.textbbox((0,0),t,font=f); d.text((450-(b[0]+b[2])/2,120-(b[1]+b[3])/2),t,font=f,fill=(205,205,205)); p=np.array(i)
    M=cv2.getPerspectiveTransform(np.float32([(0,0),(900,0),(900,240),(0,240)]),np.float32(q)); s=a.shape[1::-1]; w=cv2.warpPerspective(p,M,s,flags=3); m=cv2.GaussianBlur(cv2.warpPerspective(np.full(p.shape[:2],255,np.uint8),M,s),(0,0),1.2)[...,None]/255.; return (a*(1-m)+w*m).astype(np.uint8)
def look(k):
    cv2.setNumThreads(1); a=cv2.imread(f'photos/{k}.jpg')
    if k in PL: a=plate(a,PL[k])
    for q in BL.get(k,[]):
        m=np.zeros(a.shape[:2],np.float32); q=q if len(q)>4 else (q[0],q[1],q[2],q[1],q[2],q[3],q[0],q[3]); cv2.fillPoly(m,[np.int32(q).reshape(-1,2)],1); m=cv2.GaussianBlur(cv2.resize(m,(960,a.shape[0]//4)),(0,0),6); m=cv2.resize(m,a.shape[1::-1])[...,None]; b=cv2.resize(cv2.GaussianBlur(cv2.resize(a,None,fx=.125,fy=.125,interpolation=3),(0,0),5),a.shape[1::-1]); b=b.astype(np.float32); b=(b*.25+b.mean(2,keepdims=True)*.75)*(.55 if k in(250,348) else 1)*np.float32([1.06,1,.95]); a=(a*(1-m)+np.minimum(b,255)*m).astype(np.uint8)
    x=a.astype(np.float32)/255; l=(x@np.float32([.11,.59,.3]))[...,None]
    if k==5: x=np.clip((x-.10)*1.12,0,1)**1.25; l=(x@np.float32([.11,.59,.3]))[...,None]
    if k in(36,37,70,73,77,54):
        m=cv2.GaussianBlur(cv2.imread(f'cache/m{k}.png',0).astype(np.float32)/255,(0,0),2)[...,None]; b=l+(x-l)*.35; h=x.shape[0]
        if k in(36,54): b=(x**1.25)*.62
        else: b=np.minimum(b,.62)**1.5*.62*np.float32([1.10,1.0,.92]); g=np.clip((np.arange(h)/h-.78)/.22,0,1)[:,None,None]; b=b*(1-.35*g)
        x=x*m+b*(1-m); l=(x@np.float32([.11,.59,.3]))[...,None]
    if k==5: x=x*np.interp(np.arange(x.shape[0]),[0,420,640],[.30,.55,1]).astype(np.float32)[:,None,None]
    if k==54: x=np.clip(x*1.35,0,1)
    if k in(250,348,263,5): x=x*np.interp(l,[0,.5,.8,1],[1,1,.86,.76]).astype(np.float32); l=(x@np.float32([.11,.59,.3]))[...,None]
    if k==77: g=np.clip((x[...,1:2]-np.maximum(x[...,:1],x[...,2:]))*8,0,1); x=x*(1-.9*g)+l*.9*g                 # no green reflections
    if k==373: x=x**1.45*.72; l=l**1.45*.72
    x=l+(x-l)*(1.0 if k!=54 else .6); x=np.clip(x,0,1); x=x*.35+.65*x*x*(3-2*x); x=x+np.float32([.020,.008,-.008])*(1-l)**2
    lo=cv2.resize(cv2.GaussianBlur(cv2.resize(x,None,fx=.25,fy=.25,interpolation=3),(0,0),6),x.shape[1::-1]); x=np.clip(x+(x-lo)*.25,0,1); a=(x*255).astype(np.uint8)
    h=a.shape[0]; c=cv2.copyMakeBorder(a,PAD,PAD,0,0,cv2.BORDER_REFLECT_101); b=cv2.resize(cv2.GaussianBlur(cv2.resize(c,None,fx=1/16,fy=1/16,interpolation=3),(0,0),9),c.shape[1::-1]).astype(np.float32)   # canvas above and below fades to dark
    y=np.arange(c.shape[0]); d=np.maximum(PAD-y,y-(PAD+h-1)).astype(np.float32)[:,None,None]; q=np.clip((d+260)/300,0,1); b*=np.interp(d,[-260,0,900],[.95,.6,.10]).astype(np.float32); c=(c*(1-q)+b*q).astype(np.uint8); np.save(f'cache/{k}.npy',c)
    v=cv2.resize(a,(640,int(640*h/3840)),interpolation=3)[:520]; v=cv2.copyMakeBorder(v,0,520-v.shape[0],0,0,0); cv2.putText(v,str(k),(5,24),0,.8,(0,255,255),2); return v
if __name__=='__main__':
    K=[37,36,77,70,373,250,5,348,43,54,73]
    with Pool(4) as p: o=p.map(look,K,chunksize=1)
    cv2.imwrite('test.png',np.vstack([np.hstack(o[i:i+4]) for i in range(0,8,4)]))
