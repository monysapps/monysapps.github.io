"""Narrate story.json with Kokoro, with acted delivery. Writes voice.wav, timing.json and captions.srt.
usage: tts.py story.json OUTDIR --model kokoro.onnx --voices DIR_OF_BIN_FILES [--voice NAME] [--flat]

How the emotion works: the first 128 numbers of a Kokoro style vector are timbre (who speaks), the last 128 are
prosody (how it is said). Every mood keeps the narrator's timbre and borrows prosody from livelier voices, then
reshapes the melody (PSOLA), pace, loudness and breath. Line fields: text, mood, after, and optional overrides
of any mood field, e.g. {"mood": "sad", "speed": 0.8}."""
import argparse, json, os
import numpy as np, parselmouth, soundfile as sf
from parselmouth.praat import call
from kokoro_onnx import Kokoro
SR = 24000
# borrow: prosody donors; speed; hz: median pitch; range: melody size; arc: semitones at line start/end; gain dB; breath 0-1; drive: grit
MOODS = {
    'story':   dict(borrow={'am_fenrir': .45, 'af_heart': .15}, speed=1.0, hz=118, range=1.15, arc=(.6, -.6)),
    'warm':    dict(borrow={'af_heart': .5}, speed=.95, hz=122, range=1.15, arc=(.3, -.3), gain=-1, breath=.1),
    'playful': dict(borrow={'am_puck': .5, 'am_fenrir': .5}, speed=1.06, hz=130, range=1.35, arc=(-.4, .8)),
    'excited': dict(borrow={'am_fenrir': 1.}, speed=1.05, hz=138, range=1.4, arc=(0, 1), gain=1.5),
    'tense':   dict(borrow={'am_fenrir': .6, 'am_onyx': .2}, speed=1.04, hz=124, range=1.1, arc=(-.8, .8), breath=.12),
    'urgent':  dict(borrow={'am_fenrir': 1.}, speed=1.2, hz=142, range=1.3, arc=(-.5, 1.5), gain=2, drive=.25),
    'grave':   dict(borrow={'am_onyx': .6}, speed=.88, hz=102, range=1.0, arc=(.5, -1.6)),
    'cold':    dict(borrow={'am_onyx': 1.}, speed=.9, hz=98, range=.7, arc=(0, -.8), gain=1),
    'sad':     dict(borrow={'af_heart': .4, 'af_nicole': .25}, speed=.84, hz=112, range=.95, arc=(1, -1.8), gain=-1.5, breath=.22),
    'hush':    dict(borrow={'af_nicole': .6}, speed=.95, hz=106, range=.85, arc=(.2, -1), gain=-1.5, breath=.34),
    'whisper': dict(borrow={'af_nicole': .8}, speed=1.0, hz=108, range=.8, arc=(0, -.6), gain=-1, breath=.7),
    'awe':     dict(borrow={'af_sky': .5, 'af_heart': .3}, speed=.84, hz=126, range=1.35, arc=(-1, 1), breath=.2),
    'angry':   dict(borrow={'am_fenrir': .8}, speed=.95, hz=132, range=1.3, arc=(1, -1), gain=3, drive=.55),
    'hopeful': dict(borrow={'af_heart': .45, 'am_fenrir': .3}, speed=.92, hz=128, range=1.3, arc=(-1, 1.2), breath=.08),
}
def melody(w, hz, rng, arc):
    s = parselmouth.Sound(w.astype(np.float64), SR); m = call(s, 'To Manipulation', .01, 62, 420); t = call(m, 'Extract pitch tier'); n = call(t, 'Get number of points')
    if n < 4: return w
    T = np.array([call(t, 'Get time from index', i + 1) for i in range(n)]); F = np.array([call(t, 'Get value at index', i + 1) for i in range(n)]); med = np.median(F)
    st = 12 * np.log2(F / med); st = np.clip(st, *np.percentile(st, [2, 98]))            # drop octave errors before exaggerating
    f = hz * 2 ** ((np.clip(st * rng, -9, 11) + np.interp(T, [T[0], T[-1]], arc)) / 12); u = call('Create PitchTier', 'p', 0, s.duration)
    for a, b in zip(T, f): call(u, 'Add point', float(a), float(np.clip(b, 65, 330)))
    call([m, u], 'Replace pitch tier'); return call(m, 'Get resynthesis (overlap-add)').values[0][: len(w)].astype(np.float32)
def breathe(w, amt, rng):                                  # swap part of the voiced buzz for noise shaped like the same vowels
    N, H, O = 720, 180, 22; x = np.pad(w, (N, N)); out = np.zeros_like(x); win = np.hanning(N)
    for i in range(0, len(x) - N, H):
        f = x[i:i + N] * win; r = np.correlate(f, f, 'full')[N - 1:N + O]; 
        if r[0] < 1e-5: continue
        r[0] *= 1.0005; a = np.zeros(O + 1); a[0] = 1; e = r[0]                            # Levinson-Durbin LPC
        for j in range(1, O + 1): k = -(r[j] + a[1:j] @ r[j - 1:0:-1]) / e; a[1:j + 1] += k * a[j - 1::-1][:j]; e *= 1 - k * k
        nz = np.fft.rfft(rng.standard_normal(N) * win, 1440) / np.fft.rfft(a, 1440); y = np.fft.irfft(nz)[:N] * win; q = np.sqrt((f @ f) / max(y @ y, 1e-9)); out[i:i + N] += y * q * H / (N * .375)
    lo = np.fft.rfft(out); fr = np.fft.rfftfreq(len(out), 1 / SR); lo *= 1 / (1 + (350 / np.maximum(fr, 1)) ** 4); out = np.fft.irfft(lo, len(out))
    return (w * (1 - amt * .8) + out[N:N + len(w)] * amt * .75).astype(np.float32)
def act(k, style, text, m, rng, flat):
    S = style['self'].copy()
    if not flat: S[:, :, 128:] = (1 - sum(m['borrow'].values())) * S[:, :, 128:] + sum(v * style[n][:, :, 128:] for n, v in m['borrow'].items())
    w, _ = k.create(text, voice=S, speed=1. if flat else m['speed'], lang='en-us'); w = np.asarray(w, np.float32).squeeze()
    if flat: return w
    w = melody(w, m['hz'], m['range'], m['arc']); rms = np.sqrt((w[np.abs(w) > .02] ** 2).mean()); w = w * .11 / rms
    if m.get('breath'): w = breathe(w, m['breath'], rng)
    if m.get('drive'): d = 1 + 5 * m['drive']; w = np.tanh(w * d) / d * (1 + m['drive'] * .5)
    return w * 10 ** (m.get('gain', 0) / 20)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('story'); a.add_argument('out'); a.add_argument('--model', required=True); a.add_argument('--voices', required=True); a.add_argument('--voice'); a.add_argument('--flat', action='store_true'); a = a.parse_args()
    st = json.load(open(a.story)); v = a.voice or st['voice']; os.makedirs(a.out, exist_ok=True); rng = np.random.default_rng(3)
    load = lambda n: np.fromfile(os.path.join(a.voices, n + '.bin'), np.float32).reshape(-1, 1, 256); style = {n: load(n) for d in MOODS.values() for n in d['borrow']}; style['self'] = load(v)
    npz = os.path.join(a.out, '_voice.npz'); np.savez(npz, **{v: style['self']}); k = Kokoro(a.model, npz); os.remove(npz)
    t = st.get('lead', .35); buf = [np.zeros(int(t * SR), np.float32)]; T = []
    for l in st['lines']:
        m = {**MOODS[l.get('mood', 'story')], **{q: l[q] for q in ('speed', 'hz', 'range', 'arc', 'gain', 'breath', 'drive') if q in l}}; w = act(k, style, l['text'], m, rng, a.flat)
        nz = np.where(np.abs(w) > .012)[0]; w = w[max(0, nz[0] - 600): nz[-1] + 2000].copy(); w[:120] *= np.linspace(0, 1, 120); w[-900:] *= np.linspace(1, 0, 900); gap = l.get('after', .3); d = len(w) / SR
        T.append(dict(id=l['id'], text=l['text'], mood=l.get('mood', 'story'), start=round(t, 3), end=round(t + d, 3), next=round(t + d + gap, 3))); buf += [w, np.zeros(int(gap * SR), np.float32)]; t += d + gap
    y = np.concatenate(buf); y *= .85 / np.abs(y).max(); sf.write(os.path.join(a.out, 'voice.wav'), y, SR)
    json.dump(dict(title=st['title'], duration=round(len(y) / SR, 3), lines=T), open(os.path.join(a.out, 'timing.json'), 'w'), indent=1); f = lambda s: '%02d:%02d:%02d,%03d' % (s // 3600, s % 3600 // 60, s % 60, round(s % 1 * 1000) % 1000)
    open(os.path.join(a.out, 'captions.srt'), 'w').write('\n'.join(f"{i+1}\n{f(l['start'])} --> {f(l['end'])}\n{l['text']}\n" for i, l in enumerate(T))); print(v, 'flat' if a.flat else 'acted', round(len(y) / SR, 2), 's')
