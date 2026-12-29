import numpy as np,librosa
y,r=librosa.load('song.wav',sr=22050);h=128
S=np.abs(librosa.stft(y,n_fft=1024,hop_length=h));f=librosa.fft_frequencies(sr=r,n_fft=1024)
L=np.log1p(20*S);d=np.maximum(0,np.diff(L,axis=1));lo=d[(f>30)&(f<150)].sum(0);al=d.sum(0)
o=lo/lo.std()+al/al.std();t=np.arange(len(o))*h/r
best=[]
for b in np.arange(120,138,.05):
    p=60/b
    for ph in np.arange(0,p,.01):
        k=np.arange(ph,t[-1],p);best.append((np.interp(k,t,o).mean(),b,ph))
best.sort(reverse=True);print([tuple(np.round(x,3)) for x in best[:8]]);_,b,ph=best[0]
p=60/b;n=np.arange(ph,t[-1]-.1,p)
for nm,q in(('low',lo/lo.std()),('all',al/al.std())):
    v=np.array([np.interp(np.arange(x-.04,x+.05,.006),t,q).max() for x in n]);print(nm,[round(float(v[i::4].mean()),2) for i in range(4)]);
rm=librosa.feature.rms(y=y,hop_length=int(r*p))[0];print('rms/beat',np.round(20*np.log10(rm+1e-6)).astype(int).tolist())
