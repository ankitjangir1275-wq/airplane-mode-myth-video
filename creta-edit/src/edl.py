# 128.57 BPM => 14 frames per beat, 56 per bar at 30 fps
import numpy as np
FPS=30;B=14;BAR=56;N=784;SF=29.928
def ease(p,a=.32,b=.68,slow=.12):
    # velocity ramp: slow - fast - slow
    x=[0,a,b,1];y=[0,slow,1-slow,1]
    t=np.interp(p,x,y); return .75*t+.25*p*p*(3-2*p)
# (start, end, kind, src_t0, src_t1, crop-x keys, zoom, ramp)
S=[]
def full(a,b,t0,t1,cx,z=1.0,ramp=False,cy=.5): S.append(dict(a=a,b=b,k='full',t0=t0,t1=t1,cx=cx,z=z,ramp=ramp,cy=cy))
# build
full(112,126,10.0,10.5,.58,1.05); full(126,140,22.9,23.4,.46,1.0)
full(140,154,30.7,31.2,.50,1.0);  full(154,168,46.0,46.5,.80,1.1)
for i,(t,cx,z) in enumerate([(19.6,.52,1),(8.3,.80,1.05),(27.6,.55,1.05),(35.2,.55,1),(24.5,.45,1.1),(11.5,.60,1.25)]):
    full(168+7*i,175+7*i,t,t+.3,cx,z)
S.append(dict(a=336,b=392,k='tri'))
full(392,448,14.0,22.6,[(14,.55),(15,.45),(16,.42),(17,.38),(18,.52),(19,.52),(20,.42),(21,.36),(22.6,.45)],1.0,True)
S.append(dict(a=448,b=504,k='sq',t0=35.6,t1=43.2,cx=[(35.6,.5),(37,.45),(38,.5),(39,.45),(40,.42),(43.2,.5)],ramp=True))
S.append(dict(a=504,b=560,k='sq',t0=43.2,t1=50.4,cx=[(43.2,.5),(45,.62),(47,.62),(48.5,.62),(49.5,.62),(50.4,.58)],ramp=True))
S.append(dict(a=560,b=616,k='rear',t0=50.4,t1=51.9))
for i,(t,cx,z) in enumerate([(23.2,.47,1.1),(39.6,.52,1.0),(20.2,.40,1.0),(12.4,.55,1.1),(47.0,.78,1.0),(31.3,.45,1.0),(34.0,.45,1.0),(26.0,.62,1.15)]):
    full(616+7*i,623+7*i,t,t+.3,cx,z)
TRI=[(1.0,3.2),(18.9,20.6),(49.3,51.3)]
def src(s,f):
    """source frame indices (list, averaged for motion blur) at output frame f"""
    p0=(f-s['a'])/(s['b']-s['a']);p1=(f+1-s['a'])/(s['b']-s['a'])
    if s.get('ramp'):p0,p1=ease(p0),ease(p1)
    a=s['t0']+(s['t1']-s['t0'])*p0;b=s['t0']+(s['t1']-s['t0'])*p1
    i,j=int(round(a*SF)),int(round(b*SF)); n=j-i
    return ([i] if n<3 else [i,i+max(1,n//3)] if n<6 else [i,i+n//4,i+n//2]),a
def tri(k,f):
    t0,t1=TRI[k];return int(round((t0+(t1-t0)*(f-336)/56)*SF))
def need():
    u=set();m=set()
    for s in S:
        for f in range(s['a'],s['b']):
            if s['k']=='tri':u|={tri(k,f) for k in range(3)}
            else:
                i,_=src(s,f);u|=set(i)
                if s['k']=='rear':m|=set(i)
    return sorted(u),sorted(m)
def cxat(s,t):
    c=s['cx'];return c if isinstance(c,float) else float(np.interp(t,[x for x,_ in c],[y for _,y in c]))
def spans():
    r={}
    for s in S:
        for f in range(s['a'],s['b']):
            if s['k']=='tri':L=[(tri(k,f),0,636) for k in range(3)]
            else:
                i,t=src(s,f)
                w={'full':230,'sq':385,'rear':636}[s['k']];c=min(max(cxat(s,t)*636,w/2),636-w/2) if s['k']!='rear' else 318
                L=[(j,int(c-w/2),int(c+w/2)+1) for j in i]
            for j,a,b in L:
                a=max(0,a);b=min(636,b);q=r.get(j);r[j]=(a,b) if q is None else (min(a,q[0]),max(b,q[1]))
    return r
