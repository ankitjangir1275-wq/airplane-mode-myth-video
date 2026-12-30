# Part 2 timeline -> story2.js + story2.json. Word times come with the recordings (voice2/words.json); the narrator's are aligned from pauses.
import json,subprocess,numpy as np
from align import align
SR=44100
A="""एक ड्राइवर, जिसने कभी सी पी आर नहीं दिया। एम्बुलेंस बारह मिनट दूर। और पापा की साँस बंद।
ध्यान दो! ऐसे हाँफना, साँस लेना नहीं है। इंसान बेहोश हो, और साँस नॉर्मल ना हो, तो तुरंत सी पी आर शुरू करो।
अब आप बताओ। सी पी आर कहाँ दोगे? सीट पर, या ज़मीन पर?
लोग रुके। पर मदद के लिए नहीं, वीडियो बनाने के लिए।
हाथ कहाँ रखोगे? पेट पर, बाईं तरफ़, या सीने के बीच में?
और कितनी तेज़? एक मिनट में साठ बार, या सौ से एक सौ बीस बार?
सही जवाब: सौ से एक सौ बीस बार। यानी एक सेकंड में लगभग दो बार। मेरे साथ ताली बजाओ!
दो मिनट बाद, रघु भैया के हाथ काँपने लगे।
उधर एम्बुलेंस जाम में फँसी थी। आप आगे वाली गाड़ी में होते, तो रास्ता देते?
एक गाड़ी हटी। फिर दूसरी। फिर पूरी सड़क खुल गई। याद रखो, एम्बुलेंस को रास्ता ना देने पर, दस हज़ार रुपये तक का जुर्माना हो सकता है।
पूरे बारह मिनट, दोनों के हाथ नहीं रुके। टीम ने मशीन लगाई। दिल को झटका दिया। और फिर...
धड़कन वापस आ गई!
याद है, वो बीस मिनट की झपकी? वो ना होती, तो शायद ये कहानी कुछ और होती।
अब चार बातें याद रखो। एक सौ आठ मिलाओ। ज़मीन पर लिटाओ। सीने के बीच में, ज़ोर से और तेज़ दबाओ। और मदद आने तक, रुको मत।
ये वीडियो अपने घर वालों को भेजो। क्या पता, कब किसकी जान बच जाए। और कमेंट में सच बताओ, आप सी पी आर दोगे, या डर जाओगे?""".split('\n')
J=json.load(open('voice2/words.json'))
N=dict(raghu=[9,9,8,8,9,4,5,10,9,10],operator=[8,9,11,11,15,9,10],sonu=[7,5],doctor=[28,17],chintu=[6,5,9],papa=[7],guddi=[4])
W=dict(abhinav=align('voice2/abhinav.mp3',A))
Q=[ # key, speaker, line, gap before, Roman caption
('r0','raghu',0,.5,'Madam! / Ye SAANS nahi le rahe! / Main kya karoon?!'),
('o0','operator',0,.25,'Ghabraiye mat. / Main batati hoon, aap karte jaiye.'),
('a0','abhinav',0,.4,'Ek driver, / jisne kabhi CPR|3 nahi diya. / Ambulance 12 minute door. / Aur Papa ki SAANS BAND.'),
('o1','operator',1,3.4,'Pehle dekhiye, wo hil rahe hain? / Saans normal hai?'),
('r1','raghu',1,.3,'Nahi! / Bas kabhi kabhi... / ajeeb sa haanf rahe hain.'),
('a1','abhinav',1,.4,'DHYAN DO! / Aise haanfna, / saans lena nahi hai. / Insaan behosh ho, / aur saans normal na ho, / toh turant CPR|3 shuru karo.'),
('a2','abhinav',2,.5,'Ab aap batao. / CPR|3 kahan doge? / Seat par, ya ZAMEEN par?'),
('o2','operator',2,3.1,'Unhe gaadi se bahar nikaliye. / Sakht aur seedhi zameen par litaiye.'),
('r2','raghu',2,.3,'Akele kaise uthaoon? / Are bhai! / KOI MADAD KARO!'),
('a3','abhinav',3,.5,'Log ruke. / Par madad ke liye nahi, / VIDEO banane ke liye.'),
('r3','raghu',3,.4,'Video baad mein bana lena! / Pehle HAATH LAGAO!'),
('s0','sonu',0,.35,'Sorry bhaiya! / Main pair pakadta hoon. Chalo!'),
('a4','abhinav',4,1.5,'Haath kahan rakhoge? / Pet par, baayin taraf, / ya SEENE KE BEECH mein?'),
('o3','operator',3,3.1,'Seene ke beechon-beech. / Ek hatheli rakhiye, / doosri uske upar. / Kohni seedhi.'),
('o4','operator',4,.4,'Ab ZOR SE dabaiye. / 5 centimetre gehra. / Har baar seene ko / wapas upar aane dijiye.'),
('r4','raghu',4,.4,'Ek, do, teen, chaar! / Madam, PASLI toot gayi toh?'),
('o5','operator',5,.25,'Pasli jud jayegi. / Ruka hua DIL nahi. / Dabate rahiye!'),
('a5','abhinav',5,.5,'Aur kitni tez? / 1 minute mein 60 baar, / ya 100 se 120|3 baar?'),
('a6','abhinav',6,3.1,'Sahi jawab: / 100 se 120|3 baar. / Yaani 1 second mein / lagbhag 2 baar. / Mere saath TAALI bajao!'),
('a7','abhinav',7,8.4,'2 minute baad, / Raghu bhaiya ke haath kaanpne lage.'),
('r5','raghu',5,.3,'Mujhse... / aur nahi hoga...'),
('o6','operator',6,.3,'RUKIYE MAT! / Paas wale se badaliye. / Har 2 minute mein.'),
('s1','sonu',1,.3,'Bhaiya, hato! / Ab MERI BAARI.'),
('a8','abhinav',8,1.6,'Udhar ambulance jam mein phasi thi. / Aap aage wali gaadi mein hote, / toh RAASTA dete?'),
('a9','abhinav',9,3.1,'Ek gaadi hati. / Phir doosri. / Phir poori sadak khul gayi. / Yaad rakho, / ambulance ko raasta na dene par, / 10,000|2 rupaye tak ka / JURMANA ho sakta hai.'),
('r6','raghu',6,1.2,'Aa gayi! / AMBULANCE aa gayi!'),
('a10','abhinav',10,.8,'Poore 12 minute, / dono ke haath nahi ruke. / Team ne machine lagayi. / Dil ko JHATKA diya. / Aur phir...'),
('a11','abhinav',11,3.2,'DHADKAN wapas aa gayi!'),
('c0','chintu',0,2.6,'Doctor aunty! / Mere Papa kaise hain?'),
('d0','doctor',0,.4,'Khatra tal gaya hai. / Heart attack ke baad, / inka dil ruk gaya tha. / Sadak par turant CPR|3 na milta, / toh shayad hum inhe / bacha nahi paate.'),
('d1','doctor',1,.4,'Turant CPR|3 mile, / toh bachne ka chance / 2 se 3 GUNA tak badh sakta hai.'),
('c1','chintu',1,.4,'CPR|3 kisne diya?'),
('p0','papa',0,.5,'Inhone, beta. / Main inki... / AAKHRI SAWARI tha.'),
('r7','raghu',7,.6,'Maine kaha tha na sahab, / bete se khud baat karna.'),
('c2','chintu',2,.5,'Thank you uncle! / Main bhi CPR|3 seekhunga.'),
('r8','raghu',8,.4,'Zaroor seekhna beta. / Kisi aur ke Papa ke liye.'),
('g0','guddi',0,2.0,'PAPA! / Aap aa gaye!'),
('r9','raghu',9,.4,'Haan beta. / Aur aaj se, / raat ki aakhri sawari BAND.'),
('a12','abhinav',12,1.0,'Yaad hai, / wo 20 minute ki jhapki? / Wo na hoti, / toh shayad ye kahani kuch aur hoti.'),
('a13','abhinav',13,.7,'Ab 4 baatein yaad rakho. / 108|3 milao. / ZAMEEN par litao. / Seene ke beech mein, / zor se aur tez dabao. / Aur madad aane tak, RUKO MAT.'),
('a14','abhinav',14,.6,'Ye video apne ghar walon ko bhejo. / Kya pata, kab kiski jaan bach jaye. / Aur comment mein sach batao, / aap CPR|3 doge, / ya darr jaoge?'),
]
for n,c in N.items():
    w=J[n];W[n]=[];k=0
    lines=[]
    for m in c:lines.append([tuple(x) for x in w[k:k+m]]);k+=m
    W[n]=lines;assert k==len(w),(n,k,len(w))
PCM={n:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'voice2/{n}.mp3','-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'<i2')/32768 for n in W}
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
    assert k==len(w),(key,k,len(w),[x[2] for x in w])
    x=PCM[spk][int(i0*SR):int(i1*SR)];h=SR//24;v=np.array([np.sqrt((x[j:j+h]**2).mean()) for j in range(0,len(x),h)]);v=np.clip(v/np.percentile(v,92),0,1.15)
    env.setdefault(spk,[]).append([round(i0+off,3),[round(float(q),2) for q in v]])
    clips.append(dict(k=key,n=spk,at=round(i0+off,3),a=i0,b=i1));C[key]=[round(t,2),round(b+off,2)];t=b+off
for p,q in zip(caps,caps[1:]+[None]):p['h']=round(min(p['e']+.45,q['w'][0][1] if q else 1e9),2)
D=dict(C=C,caps=caps,env=env,dur=round(t+5.0,2),clips=clips)
json.dump(D,open('story2.json','w'));open('story2.js','w').write('export default '+json.dumps({k:D[k] for k in('C','caps','env','dur')},ensure_ascii=False))
if __name__=='__main__':
    print(D['dur'],{k:v[0] for k,v in C.items()})
    for l in W['abhinav']:print(l[0][0],l[-1][1],' '.join(f'{x[2]}@{x[0]}' for x in l))
