"""Narrate story.json with Kokoro. Writes one wav per line, voice.wav, timing.json and captions.srt.
usage: tts.py story.json OUTDIR --model kokoro.onnx --voices DIR_OF_BIN_FILES [--voice NAME]"""
import argparse, json, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
a = argparse.ArgumentParser(); a.add_argument('story'); a.add_argument('out'); a.add_argument('--model', required=True)
a.add_argument('--voices', required=True); a.add_argument('--voice'); a = a.parse_args()
st = json.load(open(a.story)); v = a.voice or st['voice']; os.makedirs(a.out, exist_ok=True)
npz = os.path.join(a.out, '_voice.npz')
np.savez(npz, **{v: np.fromfile(os.path.join(a.voices, v + '.bin'), np.float32).reshape(-1, 1, 256)})
k = Kokoro(a.model, npz); SR = 24000; t = st.get('lead', 0.35); buf = [np.zeros(int(t * SR), np.float32)]; T = []
for l in st['lines']:
    w, sr = k.create(l['text'], voice=v, speed=l.get('speed', st.get('speed', 1.0)), lang='en-us'); assert sr == SR
    w = np.asarray(w, np.float32).squeeze(); nz = np.where(np.abs(w) > 0.01)[0]
    w = w[max(0, nz[0] - 600): nz[-1] + 1800]; gap = l.get('after', 0.3); d = len(w) / SR
    T.append(dict(id=l['id'], text=l['text'], start=round(t, 3), end=round(t + d, 3), next=round(t + d + gap, 3)))
    buf += [w, np.zeros(int(gap * SR), np.float32)]; t += d + gap
y = np.concatenate(buf); y *= 0.85 / np.abs(y).max(); sf.write(os.path.join(a.out, 'voice.wav'), y, SR)
json.dump(dict(title=st['title'], duration=round(len(y) / SR, 3), lines=T), open(os.path.join(a.out, 'timing.json'), 'w'), indent=1)
f = lambda s: '%02d:%02d:%02d,%03d' % (s // 3600, s % 3600 // 60, s % 60, round(s % 1 * 1000) % 1000)
open(os.path.join(a.out, 'captions.srt'), 'w').write('\n'.join(f"{i+1}\n{f(l['start'])} --> {f(l['end'])}\n{l['text']}\n" for i, l in enumerate(T)))
print(v, round(len(y) / SR, 2), 's')
