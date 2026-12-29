import os,sys,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.chdir(sys.argv[1])
import subprocess;from scipy.io import wavfile;import music as m
sys.argv=['x','ref'];R=48000;F=1600
C={'ref':[0,46,71,86,101,116,132,149,165,181,196,211,226,242,258,274,290,304,320,370],'rap':[0,42]+[42+14*i for i in range(1,18)]+[336]}
for v,c in C.items():
    N=c[-1]*F
    if v=='ref':subprocess.run('ffmpeg -v error -y -i ref.wav -ar 48000 -ac 2 _r.wav',shell=True);_,s=wavfile.read('_r.wav');s=s/32768.;g=1.
    else:_,s=wavfile.read('../w/s2.wav');s=s[int((29*14/30-.012)*R):]/32768.;g=.95
    x=np.zeros((N+R*4,2));k=min(N,len(s));x[:k]+=s[:k]*g;fx=np.zeros_like(x);a=.10 if v=='ref' else .2
    for i,t in enumerate(c[1:-1]):m.add(fx,m.whoosh(.32),t*F-.2*R,a,(-1)**i*.4)
    m.add(fx,m.impact(),c[1]*F,a*1.6);m.add(fx,m.impact(),c[-2]*F,a*1.8)
    x=(x+fx)[:N];e=int((.45 if v=='ref' else .9)*R);x[-e:]*=np.linspace(1,0,e)[:,None]
    x=np.tanh(x)/1.0;x/=np.abs(x).max();wavfile.write(f'mix_{v}.wav',R,(x*.84*32767).astype('i2'));print(v,N/R)
