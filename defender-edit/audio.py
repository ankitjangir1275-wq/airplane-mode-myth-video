"""music.mp3 (120 BPM) cut to 12.2 s, with soft movement sounds under the cuts. Writes mix.wav"""
import subprocess, wave, numpy as np
SR=48000; N=int(12.2*SR); rng=np.random.default_rng(5)
def rd(p,c=2): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(c),'-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,c).astype(float)
def filt(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/np.sqrt(1+(f/hi)**4)*(1-1/np.sqrt(1+(f/lo)**4)),len(x))
m=rd('music.mp3'); x=np.zeros((N,2)); i=lambda t:int(round(t*SR)); f=i(.012)
a=m[i(2):i(12)+f].copy(); a[-f:]*=np.linspace(1,0,f)[:,None]; b=m[i(18)-f:i(20.2)].copy(); b[:f]*=np.linspace(0,1,f)[:,None]   # joined on a bar line
x[:len(a)]+=a; x[i(10)-f:i(10)-f+len(b)]+=b
def add(s,t,g):
    k=max(i(t),0); s=s[:N-k]; x[k:k+len(s)]+=s[:,None]*g
def swoosh(d,lo,hi,pk=.7): u=np.linspace(0,1,i(d)); n=rng.normal(size=len(u)); return (filt(n,lo,hi)*u+filt(n,lo/3,hi/4)*(1-u))*np.exp(-((u-pk)/.17)**2)
for c in(1,3,3.5,4,5,7,7.5,9,9.5): add(swoosh(.34,600,5000),c-.24,.10)
add(swoosh(.62,200,3500,.88),1.42,.30); add(swoosh(.55,300,4000,.8),5.05,.16); add(swoosh(.6,250,3500,.85),8.0,.16)
r=filt(rd('clips/defender.mp4',1)[:i(2),0],70,900); r/=r.std(); add(r*np.interp(np.arange(len(r))/SR,[0,.4,1.5,1.95,2],[0,.03,.05,.09,0]),0,1)
e=np.ones(N); k=i(.4); e[-k:]=np.linspace(1,0,k); x*=e[:,None]; x*=.94/np.abs(x).max()
with wave.open('mix.wav','wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x*32767).astype('<i2').tobytes())
