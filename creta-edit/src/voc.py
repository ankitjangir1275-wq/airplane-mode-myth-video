import sherpa_onnx as s,numpy as np,soundfile as sf
c=s.OfflineSourceSeparationConfig(model=s.OfflineSourceSeparationModelConfig(uvr=s.OfflineSourceSeparationUvrModelConfig(model='asr/voc.onnx'),num_threads=4))
x,r=sf.read('song.wav',dtype='float32',always_2d=True)
o=s.OfflineSourceSeparation(c).process(sample_rate=r,samples=np.ascontiguousarray(x.T));v=o.stems[0].data.T
sf.write('voc.wav',v,o.sample_rate);print(o.sample_rate,v.shape)
