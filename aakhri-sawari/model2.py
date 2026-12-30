# Extra people and poses for Part 2 (same sculpting code as model.py).
import os
from concurrent.futures import ProcessPoolExecutor
from model import *
import numpy as np
def flat(w,fwd,side,r=.08,sp=.17,thumb=1):   # open hand: palm from the wrist along fwd, fingers spread along side
    w,f,s=np.array(w,float),np.array(fwd,float),np.array(side,float);f/=np.linalg.norm(f);s/=np.linalg.norm(s)
    a=w+f*.16;b=w+f*.52;fs=[fing(b+s*k*sp,[f*.2,f*.16,f*.12],r) for k in(-1,-.33,.33,1)]
    fs.append(fing(a+s*thumb*.17,[f*.14+s*thumb*.14,f*.16+s*thumb*.05],r*1.08));return dict(palm=(tuple(a),tuple(b),tuple(s*sp),0),f=fs)
# leaning over a chest: torso pitched forward by TH, straight arms hanging to stacked hands
TH=.80;dn=np.array([0,-np.cos(TH),np.sin(TH)]);fw=np.array([0,np.sin(TH),np.cos(TH)])
def press(w=1.13):
    P=[];top=np.array([0,-2.15,-.36]);c=top+dn*2.12+fw*.12
    for s in(1,-1):
        sh=np.array([s*w,-2.15,-.36]);wr=c+np.array([s*.13,0,0])-dn*(.0 if s>0 else .20)-fw*.22;P.append((tuple(sh),tuple((sh+wr)/2+np.array([s*.05,0,0])),tuple(wr)))
    h=[flat(P[0][2],fw+np.array([-.35,0,0]),(1,0,.35*0),thumb=1),flat(P[1][2],fw+np.array([.35,0,0]),(1,0,0),thumb=-1)]
    return P,h
def sides(w,z=-.3):
    P=[((s*w,-2.15,-.36),(s*(w+.42),-3.15,z),(s*(w+.62),-4.12,z+.05)) for s in(1,-1)];return P,[flat(p[2],(0,-1,.05),(0,0,1),thumb=1) for p in P]
def film():   # right... both hands up holding a phone in front of the face
    P=[((.98,-2.15,-.36),(1.30,-3.05,.45),(.34,-1.55,1.45)),((-.98,-2.15,-.36),(-1.30,-3.15,.35),(-.85,-3.95,.9))]
    return P,[grip((.22,-1.25,1.85),1),lap(-1)]
def V2(base,name,pose,**k):o=dict(base,name=name,**k);o['arms'],o['hands']=pose;return o
SN=dict(name='sonu',skin=(.44,.265,.165),lip=(.42,.18,.14),hair=(.022,.017,.016),part=-.3,vol=1,jw=.94,nk=.86,stub=(.10,.07,.06,.20),shirt=(.72,.30,.08),w=.95,b=.92)
MD=dict(name='medic',skin=(.42,.25,.155),lip=(.40,.17,.13),hair=(.02,.017,.018),part=.25,jw=1.03,nk=1.02,stub=(.14,.10,.08,.3),shirt=(.05,.11,.26),w=1.02,b=1.0)
DR=dict(name='doctor',fem=1,skin=(.55,.34,.215),lip=(.55,.19,.18),hair=(.03,.02,.018),part=-.15,vol=1,bun=1,jw=.94,nk=.76,shirt=(.80,.82,.84),w=.87,b=.95)
CH=dict(name='chintu',fem=1,skin=(.52,.315,.195),lip=(.52,.21,.18),hair=(.022,.017,.016),part=.2,vol=1,jw=.95,nk=.66,shirt=(.10,.36,.55),check=(.80,.80,.62),w=.74,b=.86)
DR['arms'],DR['hands']=OP['arms'],OP['hands'];SN['arms'],SN['hands']=film();MD['arms'],MD['hands']=press(1.15)
CH['arms']=[((.86,-2.1,-.36),(1.2,-3.2,.1),(.55,-3.8,.9)),((-.86,-2.1,-.36),(-1.2,-3.2,.1),(-.55,-3.8,.9))];CH['hands']=[grip((.5,-3.75,1.3),1),grip((-.5,-3.75,1.3),-1)]
B1=dict(name='byone',skin=(.40,.24,.15),lip=(.38,.16,.13),hair=(.02,.017,.016),part=.1,jw=1.05,nk=1.0,stub=(.10,.07,.06,.35),shirt=(.10,.34,.20),w=1.0,b=1.05)
B2=dict(name='bytwo',fem=1,skin=(.52,.32,.20),lip=(.55,.18,.18),hair=(.025,.018,.016),part=0,vol=1,braid=1,jw=.93,nk=.76,shirt=(.48,.12,.36),w=.86,b=.95)
for o in(B1,B2):o['arms'],o['hands']=film()
POSES=[V2(SN,'sonu_std',sides(1.05,-.1)),V2(MD,'medic_std',sides(1.13,-.1)),V2(GU,'guddi_std',sides(.88,-.1)),V2(RG,'raghu_cpr',press()),V2(SN,'sonu_cpr',press(1.07)),V2(PP,'papa_lie',sides(1.2)),V2(RG,'raghu_std',sides(1.13,-.15))]
if __name__=='__main__':
    os.makedirs('models',exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in[ex.submit(f,o) for f in(head,body,facial) for o in(SN,MD,DR,CH,B1,B2)]+[ex.submit(body,o) for o in POSES]:r.result()
