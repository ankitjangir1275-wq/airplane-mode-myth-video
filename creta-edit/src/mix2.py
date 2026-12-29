import os,sys,subprocess,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scipy.io import wavfile
import music as m   # reuses the sound-design helpers
R=48000;F=R//30;N=930*F
subprocess.run('ffmpeg -v error -y -i song.wav -af rubberband=tempo=0.996678 -ar 48000 -ac 2 s2.wav || ffmpeg -v error -y -i song.wav -af atempo=0.996678 -ar 48000 -ac 2 s2.wav',shell=True,check=True)
_,s=wavfile.read('s2.wav');s=s/32768.;o=np.zeros((N+R*4,2));d=int(.012*R);e=len(s);s[-int(.5*R):]*=np.linspace(1,0,int(.5*R))[:,None];o[d:d+e]+=s
fx=np.zeros_like(o);bar=56*F
def whoosh(at,g,p):m.add(fx,m.whoosh(.42),at-.24*R,g,p)
for b in(0,1,2,3,5,6,9,14):
    whoosh(b*bar+42*F,.30,(-1)**b*.4);m.add(fx,m.flt(m.whoosh(.16),'highpass',1500),b*bar+13*F,.28)
for b in(4,10):whoosh(b*bar+17*F,.32,.3)
m.add(fx,m.riser(1.0),8*bar-1.05*R,.30);m.add(fx,m.impact(),8*bar,.55);m.add(fx,m.crash(),8*bar,.14)
m.add(fx,m.impact(),15*bar+28*F,.55)
x=(o+fx)[:N];x[-int(.3*R):]*=np.linspace(1,0,int(.3*R))[:,None]
x=np.tanh(x*.98/ .95)*.95;wavfile.write('mix2.wav',R,(x/np.abs(x).max()*.9*32767).astype('i2'))
