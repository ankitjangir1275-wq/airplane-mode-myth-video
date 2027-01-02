# lip-sync envelopes + caption timings (from the word times that came with the voices) -> env.js
import json,subprocess,numpy as np
T=json.load(open('timeline.json'));W=json.load(open('voice/words.json'));D=T['D'];sr=44100;E={};CAP=[];N=int(D*30)
for f in W:
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'voice/{f.rstrip(chr(120))}.mp3','-ar',str(sr),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
    n=sr//30;r=np.sqrt(np.array([np.mean(x[max(0,i*n-n//2):i*n+n+n//2]**2) for i in range(len(x)//n)]));r=np.clip(r/np.percentile(r[r>.01],88),0,1.15);e=np.zeros(N+2)
    for g,a,b,o,v,_ in T['lines']:
        if g==f:
            for j in range(int(o*30),int((o+(b-a)/v)*30)):
                i=int((a+(j/30-o)*v)*30)
                if 0<=j<len(e) and i<len(r):e[j]=max(e[j],r[i])
    k=f.upper().rstrip('2');E[k]=[round(float(v),2) for v in np.convolve(e,[.2,.6,.2],'same')+np.array(E.get(k,np.zeros(N+2)))]
for f,a,b,o,v,s in T['lines']:
    if not s:continue
    w=[[q[0],o+(q[1]-a)/v,o+(q[2]-a)/v] for q in W[f] if a-.05<=q[1]<b];R=[g.split() for g in s.split('/')];n=sum(map(len,R));assert n==len(w),(s,n,len(w));i=0
    for g in R:CAP.append(dict(who=f.upper().rstrip('2'),end=round(w[i+len(g)-1][2],2),g=[[t,round(w[i+k][1],2)] for k,t in enumerate(g)]));i+=len(g)
CAP.sort(key=lambda c:c['g'][0][1])
open('env.js','w').write('const WARP='+open('warp.json').read()+';\n'+'const ENV='+json.dumps(E)+';\nconst CAPDATA='+json.dumps(CAP)+'.map(c=>Object.assign(c.g,{who:c.who,end:c.end}));')
for c in CAP:print(c['g'][0][1],c['end'],c['who'],' '.join(t for t,_ in c['g']))
