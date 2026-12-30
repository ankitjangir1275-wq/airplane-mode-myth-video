# 1) the sculpted close-up hand  2) mouth opening per speaker from the voice files (env.js)
# 3) the word timings for the captions, taken from the 2D version
import sys,re,json,subprocess,numpy as np
sys.path.insert(0,'../aakhri-sawari')
from model import *
F=[((.52,.06,-.40),(1.05,.10,-.58),(1.42,.02,-.68),.135),((.60,.08,-.13),(1.22,.13,-.18),(1.66,.03,-.20),.142),((.58,.07,.14),(1.18,.12,.20),(1.58,.02,.25),.137),((.46,.04,.38),(.92,.07,.54),(1.24,.0,.64),.118)]
TH=((-.28,-.04,.42),(.08,-.02,.86),(.40,-.04,1.10),.145)
def hand(p):
    d=ell(p,(.02,-.02,.0),(.72,.21,.56));d=U(d,ell(p,(-.35,-.02,.02),(.55,.22,.43)),.2)
    d=U(d,cap(p,(-.6,-.02,0),(-2.6,-.02,0),.33,.36)+0*p[...,0],.3)
    for a,b,c,r in F:
        k=chain(p,[(a,r*1.12),(b,r),(c,r*.86)],.06);d=U(d,k,.10);d=U(d,ell(p,(a[0],a[1]+.09,a[2]),(.13,.09,.11)),.12);d=SUB(d,cap(p,(b[0]-.02,b[1]+r+.012,b[2]-.08),(b[0]-.02,b[1]+r+.012,b[2]+.08),.012),.03)
        d=U(d,cap(p,(-.35,.14,a[2]*.45),(a[0],a[1]+.12,a[2]),.03),.13)
    a,b,c,r=TH;d=U(d,chain(p,[(a,r*1.3),(b,r*1.05),(c,r*.88)],.08),.2)
    return d
def nails(P):
    m=np.zeros(len(P))
    for a,b,c,r in F+[TH]:
        b,c=V(*b),V(*c);u=(c-b)/np.linalg.norm(c-b);s=np.cross(u,V(0,1,0));q=P-(c+u*r*.18);m=np.maximum(m,ss(1-np.sqrt(((q@u)/(r*.72))**2+((q@s)/(r*.62))**4),0,.12)*(P[:,1]>c[1]+r*.35))
    return m
def hcol(P,N):
    c=np.tile(V(.54,.25,.115),(len(P),1));tip=np.min([np.linalg.norm(P-V(*f[2]),axis=1) for f in F+[TH]],0)
    c=c*(1+V(.22,-.02,-.02)*np.exp(-(tip/.22)**2)[:,None]);kn=np.min([np.linalg.norm(P-V(f[0][0],f[0][1]+.15,f[0][2]),axis=1) for f in F],0);c=c*(1+V(.10,-.06,-.06)*np.exp(-(kn/.12)**2)[:,None])
    n=nails(P)[:,None];c=c*(1-n)+V(.80,.50,.38)*n;return c*(1+.05*noise(P,7,2)+.02*noise(P,40,3))[:,None]
def burn(P):
    r=np.sqrt(((P[:,0]+.05)/.46)**2+(P[:,2]/.36)**2)+.10*noise(P,9,5);return ss(-r,-1,-.45)*(P[:,1]>0)
mesh(hand,(-2.4,-.5,-.95),(1.95,.5,1.4),.019,hcol,'hand',jaw=burn,ao=.3,smooth=.5)
sr=44100;src=open('audio.py').read();L=eval('['+re.search(r"for f,a,b,o in\[(.*?)\]:\n",src,re.S).group(1)+']');D=36;E={}
for f in sorted({l[0] for l in L}):
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f}.mp3','-ar',str(sr),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
    e=np.zeros(D*30+2);n=sr//30;r=np.sqrt(np.array([np.mean(x[max(0,i*n-n//2):i*n+n+n//2]**2) for i in range(len(x)//n)]));r=np.clip(r/np.percentile(r[r>.01],88),0,1.15)
    for l in L:
        if l[0]==f:
            for i in range(int(l[1]*30),min(len(r),int(l[2]*30))):
                j=int(i+l[3]*30)
                if j<len(e):e[j]=max(e[j],r[i])
    E[f.upper()]=[round(float(v),2) for v in np.convolve(e,[.2,.6,.2],'same')]
open('env.js','w').write('const ENV='+json.dumps(E)+';')
s=open('../burn-first-aid/scene.html').read()          # same word timings as the 2D version
a=s[s.index('const VO='):s.index('const COL=')]
open('env.js','a').write('\n'+a+"const CAPDATA=VO.flatMap(([who,o,s,e])=>s.split('/').map(g=>Object.assign(g.split('|').map(w=>{let i=w.lastIndexOf(' ');return[w.slice(0,i),+w.slice(i+1)+o]}),{who,end:e})));")
