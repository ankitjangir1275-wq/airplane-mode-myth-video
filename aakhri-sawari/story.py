# Lays the recorded lines on one timeline -> story.js (captions, lip levels, cues) + story.json (for audio.py)
import json,subprocess,numpy as np
from align import align,R,A,P_
SR=44100
GW="पापा, .16 .96 घर 1.2 1.44 कब 1.52 1.72 आओगे? 1.76 2.48 खाना 2.72 3.12 ठंडा 3.2 3.52 हो 3.56 3.68 गया। 3.76 4.2 | फ़ीस 4.48 4.8 बाद 4.88 5.12 में 5.2 5.28 भर 5.36 5.52 देंगे। 5.56 6.32 आप 6.4 6.72 आ 6.8 6.88 जाओ 6.96 7.2 ना। 7.28 7.84"
OW="एक .083 .163 सौ .243 .403 आठ .483 .643 ए 1.043 1.483 से 1.523 2.163 क्या 2.203 2.323 इ 2.363 2.883 है? 2.923 3.123 | गाड़ी 3.603 3.883 साइड 3.923 4.083 में 4.163 4.243 रो 4.283 4.91 उन्हें 4.936 5.203 आ 5.243 5.523 से 5.603 5.683 बि 5.723 6.243 च 6.323 6.563 मत 6.603 6.723 दी 6.763 7.403 ए 7.443 7.843 नि 7.923 8.123 र 8.163 8.403 है। 8.443 8.83 फ़ो 8.856 9.043 मत 9.083 9.203 का 9.283 10.083 | ध्यान 10.163 10.443 से 10.483 10.603 सु 10.643 11.403 अब 11.443 11.603 उन 11.643 11.923 जान 12.003 12.403 आप 12.483 12.803 हा 12.843 13.096 में 13.123 13.243 है। 13.283 13.763"
def ex(s):
    o=[]
    for l in s.split('|'):
        q=l.split();o.append([(float(q[i+1]),float(q[i+2]),q[i]) for i in range(0,len(q),3)])
    return o
W=dict(papa=align('voice/papa.mp3',P_),raghu=align('voice/raghu.mp3',R),abhinav=align('voice/abhinav.mp3',A),guddi=ex(GW),operator=ex(OW))
PCM={n:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'voice/{n}.mp3','-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'<i2')/32768 for n in W}
# key, speaker, line, gap before, Roman caption ('x|n' = n spoken words, '/' = new caption)
Q=[
('p0','papa',0,.3,'Bhaiya... seene mein... / bahut dard ho raha hai!'),
('r0','raghu',0,.3,'Kya?! / Gas hai... ya HEART ATTACK?'),
('a0','abhinav',0,.5,'Raat ke 1 bajkar 40 minute. / Hospital 6 kilometre door. / Aur is taxi mein sirf do log. / Aap driver hote, toh kya karte?'),
('a1','abhinav',1,3.1,'3 ghante pehle. / Ye hain Raghu bhaiya. / Subah 7 baje se taxi chala rahe hain.'),
('g0','guddi',0,1.7,'Papa, ghar kab aaoge? / Khana thanda ho gaya.'),
('r1','raghu',1,.35,'Bas beta, thodi der aur. / Kal teri fees bharni hai na?'),
('g1','guddi',1,.35,'Fees baad mein bhar denge. / Aap aa jao na.'),
('r2','raghu',2,.5,'Bas ek aakhri sawari. / Phir seedha ghar. Pakka!'),
('a2','abhinav',2,.6,'Yahi baat wo pichhle do ghante / se bol rahe the.'),
('r3','raghu',3,1.7,'Neend? / Nahi nahi... main theek hoon...'),
('a3','abhinav',3,1.0,'Sirf 3 second ke liye aankh lagi. / 60 ki speed par, / 3 second mein gaadi 50 metre / aage nikal jaati hai. / BINA DRIVER KE!'),
('r4','raghu',4,.12,'Hey Bhagwan! / TRUCK!'),
('r5','raghu',5,2.3,'Bach gaya... / aaj toh bach gaya.'),
('a4','abhinav',4,.7,'Ab aap batao. / Khidki khologe, gaana tez karoge, / ya gaadi rokoge?'),
('r6','raghu',6,3.1,'Khidki khol leta hoon. / Thandi hawa se neend bhaag jayegi.'),
('a5','abhinav',5,.4,'GALAT! / Khidki aur gaana neend nahi bhagate. / Sahi jawab: / gaadi side mein roko, / 15 se 20 minute ki jhapki lo, / aur chai ya coffee piyo.'),
('r7','raghu',7,.7,'Fees kal bhi bhar jayegi. / Pehle zinda toh rahoon.'),
('a6','abhinav',6,.7,'Raghu bhaiya ne gaadi roki. / Aur yahi 20 minute, / aage kisi ki jaan bachane wale the.'),
('p1','papa',1,2.2,'Bhaiya, Shanti Nagar chaloge?'),
('r8','raghu',8,.4,'Baitho sahab. / Aap meri aakhri sawari ho.'),
('p2','papa',2,2.6,'AC|2 chala do bhaiya, / bahut garmi hai.'),
('r9','raghu',9,.4,'Garmi? / Sahab, bahar toh baarish ho rahi hai.'),
('p3','papa',3,.4,'Pata nahi... / paseena ruk hi nahi raha. / Shaadi mein zyada kha liya, / gas hogi.'),
('r10','raghu',10,.5,'Aur ye haath kyun daba rahe ho?'),
('p4','papa',4,.5,'Baayein haath mein dard hai. / Jabde tak ja raha hai.'),
('p0b','papa',0,1.3,'Bhaiya... seene mein... / bahut dard ho raha hai!'),
('a7','abhinav',7,.5,'Gas ya HEART ATTACK? / Aapke paas 3 second hain.'),
('a8','abhinav',8,3.1,'Seene mein dabaav, / thanda paseena, / dard haath ya jabde tak jaaye, / saans phoole. / Ye heart attack ke sanket ho sakte hain. / Gas samajhkar intezaar mat karo.'),
('p5','papa',5,.6,'Ghar chhod do bhaiya. / Gas ki goli kha lunga, / theek ho jayega.'),
('r11','raghu',11,.35,'Nahi sahab. Ghar nahi. / Pehle 108!|3'),
('o0','operator',0,2.6,'108|3 ambulance seva. / Kya emergency hai?'),
('r12','raghu',12,.3,'Madam, meri taxi mein ek sahab hain. / Seene mein tez dard hai, / paseena aa raha hai!'),
('o1','operator',1,.3,'Gaadi side mein rokiye. / Unhe aaram se bithaiye, / chalne mat dijiye. / Ambulance nikal rahi hai. / Phone mat kaatiye.'),
('p6','papa',6,1.0,'Bhaiya... / mere bete Chintu ko phone kar dena...'),
('r13','raghu',13,.4,'Khud karna sahab. / Aapko kuch nahi hoga. / Meri taraf dekho!'),
('a9','abhinav',9,.7,'Tabhi saamne ki sadak par / lag gaya lamba jam. / Aur ambulance usi ke peeche phas gayi.'),
('r14','raghu',14,1.7,'Sahab? / SAHAB! / Aankhein kholo!'),
('r15','raghu',15,.8,'Madam! / Ye... ye SAANS nahi le rahe!'),
('o2','operator',2,.4,'Dhyan se suniye. / Ab unki jaan aapke haathon mein hai.'),
('a10','abhinav',10,.8,'Raghu bhaiya ne aaj tak / kisi ko CPR|3 nahi diya. / Aap hote, toh karte? / Ya darr jaate? / Jawab comment mein likho. / PART 2 mein dekhiye, / Papa bachenge ya nahi.'),
]
t=0;C={};caps=[];clips=[];env={}
for key,spk,li,gap,txt in Q:
    w=W[spk][li];a,b=w[0][0],w[-1][1];prev=W[spk][li-1][-1][1] if li else 0;nxt=W[spk][li+1][0][0] if li+1<len(W[spk]) else b+.3
    i0=max(a-.08,(a+prev)/2,0);i1=min(b+.16,(b+nxt)/2 if nxt-b>.06 else nxt)
    t+=gap;off=t-a;k=0
    for part in txt.split(' / '):
        ws=[]
        for tok in part.split():
            r,_,n=tok.partition('|');n=int(n or 1);assert k+n<=len(w),(key,tok);ws.append([r,round(w[k][0]+off,2)]);k+=n
        caps.append(dict(k=key,n=spk,w=ws,e=round(w[k-1][1]+off,2)))
    assert k==len(w),(key,k,len(w))
    x=PCM[spk][int(i0*SR):int(i1*SR)];h=SR//24;v=np.array([np.sqrt((x[j:j+h]**2).mean()) for j in range(0,len(x),h)]);v=np.clip(v/np.percentile(v,92),0,1.15)
    env.setdefault(spk,[]).append([round(i0+off,3),[round(float(q),2) for q in v]])
    clips.append(dict(k=key,n=spk,at=round(i0+off,3),a=i0,b=i1));C[key]=[round(t,2),round(b+off,2)];t=b+off
for p,q in zip(caps,caps[1:]+[None]):
    p['h']=round(min(p['e']+.45,q['w'][0][1] if q else 1e9),2)
D=dict(C=C,caps=caps,env=env,dur=round(t+5.2,2),clips=clips)
json.dump(D,open('story.json','w'));open('story.js','w').write('export default '+json.dumps({k:D[k] for k in('C','caps','env','dur')},ensure_ascii=False))
if __name__=='__main__':print(D['dur'],{k:v[0] for k,v in C.items()})
