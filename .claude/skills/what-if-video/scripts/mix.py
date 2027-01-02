"""Synthesise music + sound effects (no samples, so nothing to license), duck under the voice, and mux.
usage: mix.py OUTDIR cues.json   (needs OUTDIR/voice.wav, timing.json, picture.mp4) -> OUTDIR/final.mp4"""
import json, subprocess, sys
import numpy as np, soundfile as sf
out, cues, dur = sys.argv[1], json.load(open(sys.argv[2])), float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sys.argv[1] + '/picture.mp4'])); SR = 48000; R = np.random.default_rng(7); N = int(dur * SR)
T = {l['id']: l for l in json.load(open(out + '/timing.json'))['lines']}; when = lambda k, d: T[k.split('.')[0]][k.split('.')[1]] + d
t_ = lambda d: np.arange(int(d * SR)) / SR; sin = lambda f, t: np.sin(2 * np.pi * f * t); glide = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def noise(d, lo, hi): x = band(R.standard_normal(int(d * SR)), lo, hi); return x / np.abs(x).max()
def env(t, a, d): return np.clip(t / a, 0, 1) * np.exp(-np.maximum(t - a, 0) / d)
def fades(x, a=.01, b=.03): n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def hits(n, d, f):
    y = np.zeros(int(d * SR))
    for s, v in n: k = int(s * SR); w = f()[: len(y) - k]; y[k:k + len(w)] += v * w
    return y
def sfx(n):
    if n == 'pop': t = t_(.12); return glide(350 + 900 * t / .12) * env(t, .004, .035)
    if n == 'ding': t = t_(1.2); return sum(a * sin(f, t) for f, a in ((1568, 1), (3136, .4), (4710, .2))) * env(t, .003, .3) * .6
    if n == 'sweat': t = t_(.45); return glide(1500 - 900 * t / .45) * env(t, .05, .2) * .5
    if n == 'giggle': return sum(hits([(i * .13 + o, 1) for i in range(8)], 1.3, lambda: (lambda t: sum(sin(f * k, t) / k for k in range(1, 6)) * env(t, .02, .035))(t_(.12))) for o, f in ((0, 390), (.05, 470), (.02, 330))) * .25
    if n == 'scratch': return hits([(i * .075, .6 + .4 * R.random()) for i in range(5)], .5, lambda: noise(.07, 900, 5000) * env(t_(.07), .01, .025))
    if n == 'creak': t = t_(.8); f = 230 + 160 * t / .8 + 25 * np.sin(t * 31); return fades(band(np.sign(glide(f / 6)) * (.5 + .5 * np.abs(sin(17, t))), 300, 2400), .08, .2) * .9
    if n == 'pant': return hits([(i * .22, 1 if i % 2 else .7) for i in range(7)], 1.6, lambda: noise(.15, 700, 3200) * np.hanning(int(.15 * SR)))
    if n == 'boom': t = t_(2.2); return glide(75 * np.exp(-t * 1.4) + 32) * env(t, .005, .6) + .25 * noise(2.2, 30, 400) * env(t, .003, .18)
    if n == 'thud': t = t_(.6); return glide(120 * np.exp(-t * 9) + 42) * env(t, .003, .13) + .5 * noise(.6, 80, 1500) * env(t, .002, .05)
    if n in ('whoosh', 'whooshdown'): d = .55; t = t_(d); u = t / d; u = u if n == 'whoosh' else 1 - u; x = noise(d, 300, 1100) * (1 - u) + noise(d, 1200, 5500) * u; return x * np.sin(np.pi * t / d) ** 2
    if n == 'birds':
        return hits([(.1, 1), (.32, .8), (1.3, .9), (1.5, .7), (2.3, .8)], 3, lambda: (lambda t: glide(2900 + 700 * np.sin(t * 60)) * np.hanning(len(t)))(t_(.16)))
    if n == 'sparkle': y = np.zeros(int(1.7 * SR)); t = t_(.7); [y.__setitem__(slice(k := int(i * .085 * SR), k + len(t)), y[k:k + len(t)] + sin(1047 * 2 ** (s / 12), t) * env(t, .003, .16) * .5) for i, s in enumerate((0, 4, 7, 11, 12, 16, 19, 23))]; return y
    if n == 'wind': t = t_(3.6); return fades(noise(3.6, 250, 900) * (.6 + .4 * np.sin(t * 2.1)), .6, 1.2)
    if n == 'splash': t = t_(.9); return noise(.9, 500, 7000) * env(t, .01, .18) + .4 * noise(.9, 150, 700) * env(t, .02, .1)
    if n == 'vroom': t = t_(1.1); f = 55 + 95 * np.clip(t / .7, 0, 1) ** 1.5; return fades(band(sum(glide(f * k) / k ** .7 for k in range(1, 10)) * (.8 + .2 * glide(f / 2)), 60, 1500), .05, .3) * .35
    if n == 'bark': t = t_(.17); f = 420 + 330 * np.sin(np.pi * np.clip(t / .15, 0, 1)); return band(sum(glide(f * k) / k ** .6 for k in range(1, 9)) + 1.1 * noise(.17, 500, 3000), 400, 2200) * env(t, .008, .05) * .7
    if n == 'growl': t = t_(1.3); return fades(band(sum(glide(np.full_like(t, 78.) * k) / k ** .5 for k in range(1, 14)) * (.55 + .45 * sin(26, t)) + .7 * noise(1.3, 100, 900), 80, 800), .2, .4) * .3
    if n == 'clock': return hits([(i * .5, 1 if i % 2 else .7) for i in range(6)], 3.2, lambda: noise(.03, 1800, 6000) * env(t_(.03), .001, .006))
    if n == 'plate': t = t_(.5); return sum(sin(f, t) * a for f, a in ((2100, 1), (3370, .6), (5150, .35))) * env(t, .001, .06) * .5 + .4 * noise(.5, 200, 900) * env(t, .001, .02)
    if n == 'knock': t = t_(.3); return sin(165, t) * env(t, .001, .035) + .7 * sin(310, t) * env(t, .001, .02) + .6 * noise(.3, 200, 2500) * env(t, .0008, .012)
    if n == 'heart': return hits([(0, 1), (.2, .7)], .6, lambda: (lambda t: glide(70 * np.exp(-t * 7) + 38) * env(t, .008, .07))(t_(.35)))
    if n == 'latch': return hits([(0, .6), (.16, .5), (.5, 1)], .8, lambda: noise(.06, 900, 5200) * env(t_(.06), .001, .009) + .5 * sin(520, t_(.06)) * env(t_(.06), .001, .012))
    if n == 'toll': t = t_(5); return sum(a * sin(196 * f, t) * np.exp(-t / d) for f, a, d in ((.5, .6, 2.2), (1, 1, 1.5), (1.19, .6, 1.1), (1.5, .45, .9), (2, .5, .7), (2.74, .3, .4), (3.8, .2, .2))) * np.clip(t / .002, 0, 1)
    if n == 'strike': d = .75; t = t_(d); return noise(d, 1800, 8000) * (np.clip(t / .05, 0, 1) * (t < .2) * .6 + (t >= .2) * np.exp(-(t - .2) / .12)) + .5 * noise(d, 200, 900) * (t >= .2) * np.exp(-np.maximum(t - .2, 0) / .16)
    if n == 'scrape': d = .22; return noise(d, 2000, 7000) * np.hanning(int(d * SR))
    if n == 'flare': d = 1.1; t = t_(d); return noise(d, 120, 1400) * np.clip(t / .09, 0, 1) * np.exp(-t / .28)
    if n == 'fire': d = 3; t = t_(d); return fades(noise(d, 100, 500) * .3 + hits([(R.random() * 2.8, R.random()) for _ in range(34)], d, lambda: noise(.02, 1500, 7000) * env(t_(.02), .0005, .004)), .4, .8)
    if n == 'puff': d = .5; t = t_(d); return noise(d, 200, 1800) * env(t, .03, .09)
    if n == 'icecrack': return hits([(0, .7), (.07, .4), (.16, .8), (.42, 1), (.47, .6), (.55, .7)], 1.1, lambda: noise(.12, 700, 7000) * env(t_(.12), .0006, .014) + .7 * sin(190, t_(.12)) * env(t_(.12), .001, .03))
    if n == 'clang': t = t_(1.4); return sum(a * sin(f, t) * np.exp(-t / d) for f, a, d in ((523, 1, .35), (1247, .7, .25), (2210, .5, .14), (3390, .3, .08))) + .8 * noise(1.4, 80, 1800) * env(t, .001, .05)
    if n == 'steps': return hits([(i * .165, .7 + .3 * R.random()) for i in range(9)], 1.6, lambda: noise(.11, 350, 3000) * env(t_(.11), .012, .03))
    if n == 'crunch': return hits([(i * .55, 1) for i in range(4)], 2.3, lambda: noise(.2, 300, 2600) * env(t_(.2), .03, .05))
    if n == 'snore': d = 1.1; t = t_(d); return fades(band(np.sign(glide(np.full_like(t, 62.) + 14 * t)) + noise(d, 100, 900), 90, 750) * np.sin(np.pi * t / d), .1, .2)
    if n == 'gasp': d = .5; t = t_(d); return (noise(d, 900, 3800) + .6 * noise(d, 2400, 5200)) * np.sin(np.pi * np.clip(t / d, 0, 1) ** .6)
    if n == 'cheer': d = 2.6; t = t_(d); return fades(sum(band(sum(glide(f0 * (1 + .05 * np.sin(t * (4 + j)) + .1 * np.sin(np.pi * t / d)) * k) / k for k in range(1, 7)), 500, 2400) * np.clip((t - j * .05) / .3, 0, 1) for j, f0 in enumerate((262, 330, 392, 294, 440, 349, 523))) / 7 + .25 * noise(d, 700, 3000), .25, 1.1)
    raise KeyError(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=.5): t = t_(d); return sum(sin(hz(m) * k, t) * np.exp(-t * (6 + 3.5 * k)) / k ** 1.1 for k in range(1, 7)) * np.clip(t / .003, 0, 1)
def keys(m, d=2.4): t = t_(d); return fades(sum(sin(hz(m) * k * (1 + .0004 * k * k), t) * np.exp(-t * (1 + .8 * k)) / k ** 1.5 for k in range(1, 6)) * np.clip(t / .006, 0, 1), .002, .3)
def pad(m, d): t = t_(d); return fades(sum(sin(hz(m) * (1 + c), t + c) + .35 * sin(hz(m) * 2 * (1 + c), t) for c in (-.004, 0, .0035)) / 3, min(.6, d / 3), min(.8, d / 3))
LONG = ('sad', 'party', 'hearth', 'hope', 'march')
def music(n, d):
    y = np.zeros((int(d * SR) + SR * 4)); put = lambda s, w, v: y.__setitem__(slice(k := int(s * SR), k + len(w)), y[k:k + len(w)] + v * w) if 0 <= s < d else None
    if n == 'sneaky':
        b = 60 / 112 / 2; P = [45, None, 57, 60, None, 57, 52, None, 45, None, 57, 63, 62, None, 52, 56]
        for i in range(int(d / b) + 1):
            if (m := P[i % 16]) is not None: put(i * b, pluck(m), .6)
            if i % 4 == 2: put(i * b, noise(.04, 4000, 9000) * env(t_(.04), .001, .01), .12)
            if i % 8 == 0: put(i * b, pluck(33, .8), .7)
    if n == 'party':
        b = 60 / 124 / 2; C = [(48, 52, 55), (45, 48, 52), (41, 45, 48), (43, 47, 50)]; L = [72, None, 76, 79, None, 76, 74, None, 72, None, 69, 72, None, 74, 76, None]
        for i in range(int(d / b) + 1):
            c = C[i // 8 % 4]; kick = lambda: (lambda t: glide(130 * np.exp(-t * 22) + 46) * env(t, .002, .08))(t_(.3))
            if i % 4 == 0: put(i * b, kick(), .8)
            if i % 4 == 2: put(i * b, noise(.14, 900, 6000) * env(t_(.14), .001, .035), .3)
            put(i * b, noise(.04, 6000, 12000) * env(t_(.04), .001, .009), .1 if i % 2 else .05)
            if i % 2: [put(i * b, pluck(m + 12, .35), .22) for m in c]
            if i % 4 in (0, 3): put(i * b, pluck(c[0] - 12, .5), .75)
            if i >= 8 and (m := L[i % 16]) is not None: put(i * b, pluck(m, .5), .34)
    if n == 'sad':
        b = .42; C = [(45, 57, 60, 64), (41, 57, 60, 65), (48, 55, 60, 64), (43, 55, 59, 62)]
        for i in range(int(d / b) + 1): c = C[i // 8 % 4]; j = [0, 2, 3, 2, 1, 3, 2, 3][i % 8]; put(i * b, keys(c[j]), .34 if j else .5); i % 8 == 0 and [put(i * b, pad(m, 3.6), .1) for m in c[1:]]
        for i, m in enumerate((76, 74, 72, 71)): put(i * 8 * b + 4 * b, keys(m, 3), .3)
    if n in ('tense', 'dread'):
        t = t_(d); up = t / d; [put(0, fades(pad(m, d) * (.35 + .65 * up), .2, .1), .32) for m in ((33, 45, 46, 52) if n == 'dread' else (45, 46, 52))]
        if n == 'dread': put(0, fades(noise(d, 500, 3200) * up ** 3, .3, .02), .35); put(0, fades(glide(180 + 520 * up ** 2.2) * up ** 2, .3, .02), .14)
    if n == 'hunt':
        b = 60 / 138 / 2
        for i in range(int(d / b) + 1):
            up = i * b / d; put(i * b, pluck([33, 33, 45, 33, 34, 33, 46, 33][i % 8], .35), .55 + .3 * up)
            if i % 4 == 0: put(i * b, (lambda t: glide(95 * np.exp(-t * 14) + 40) * env(t, .003, .12))(t_(.4)), .9)
            if i % 4 == 3: put(i * b, noise(.05, 2500, 8000) * env(t_(.05), .001, .012), .2)
        put(0, pad(57, d), .09); put(0, pad(58, d), .07)
    if n == 'hearth':
        b = .36; C = [(48, 55, 64, 67), (45, 52, 60, 64), (41, 53, 60, 65), (43, 50, 59, 62)]
        for i in range(int(d / b) + 1): c = C[i // 8 % 4]; put(i * b, pluck(c[[0, 2, 3, 2, 1, 2, 3, 2][i % 8]] + 12, 1.1), .45); i % 8 == 0 and [put(i * b, pad(m, 3.2), .1) for m in c]
        for i, m in enumerate((79, 76, 77, 74, 76, 72, 74, 79)): put(i * 4 * b + 2 * b, pluck(m, 1.3), .3)
    if n == 'hope':                                                # starts as one note and keeps adding people
        b = .5; C = [(41, 53, 57, 60), (48, 52, 55, 60), (43, 50, 55, 59), (45, 52, 57, 60)]; seg = 4 * b
        for i in range(int(d / seg) + 1):
            c = C[i % 4]; up = min(1, i * seg / d); [put(i * seg, pad(m + 12, seg * 1.4), .08 + .13 * up) for m in c[1:]]; put(i * seg, pad(c[0], seg * 1.3), .1 + .2 * up)
            for j in range(8): put(i * seg + j * b / 2, keys(c[[0, 1, 2, 3, 2, 3, 1, 2][j]] + 12, 1.6), .16 + .2 * up)
            if up > .3: put(i * seg, keys([72, 76, 79, 81][i % 4], 2.4), .35); put(i * seg + b * 2, keys([69, 79, 83, 84][i % 4], 2), .3)
            if up > .5: [put(i * seg + q * b, (lambda t: glide(85 * np.exp(-t * 9) + 45) * env(t, .004, .16))(t_(.6)), .5 * up) for q in (0, 2, 3)]
    if n == 'march':
        b = 60 / 92 / 2
        for i in range(int(d / b) + 1):
            if i % 8 in (0, 3, 4, 6): put(i * b, (lambda t: glide(90 * np.exp(-t * 8) + 44) * env(t, .003, .2) + .25 * noise(.7, 60, 900) * env(t, .002, .04))(t_(.7)), 1 if i % 8 == 0 else .6)
            if i % 2 == 0 or i % 8 == 7: put(i * b, noise(.09, 900, 6000) * env(t_(.09), .001, .022), .16)
        for i in range(int(d / (8 * b)) + 1): [put(i * 8 * b, pad(m, 8 * b * 1.15), .17) for m in [(33, 45, 52, 57, 60), (41, 53, 57, 60, 65)][i % 2]]
    y = y[: int((d + (1.2 if n in LONG else .02)) * SR)]; k = min(len(y), int((1.1 if n in LONG else .05) * SR)); y[-k:] *= np.linspace(1, 0, k) ** 1.5; return y
bus = {'sfx': np.zeros(N), 'mus': np.zeros(N)}
def lay(b, s, w, v):
    k = max(0, int(s * SR)); w = w[: N - k]; bus[b][k:k + len(w)] += w * v
for n, k, d, v in cues['sfx']: w = sfx(n); lay('sfx', when(k, d), w / np.abs(w).max(), v)
for n, k, d, k2, d2, v in cues['music']: a = when(k, d); w = music(n, when(k2, d2) - a); lay('mus', a, w / np.abs(w).max(), v)
v, sr = sf.read(out + '/voice.wav'); v = np.interp(np.arange(int(len(v) * SR / sr)) * sr / SR, np.arange(len(v)), v); voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
def smooth(x, n): c = np.cumsum(np.pad(x, (n // 2 + 1, n - n // 2 - 1))); c = np.append(c, c[-1:]); return (c[n:n + len(x)] - c[:len(x)]) / n   # running mean; np.convolve took minutes here
n = int(.12 * SR); e = smooth(np.abs(voice), n); duck = 1 - .62 * np.clip(e / .05, 0, 1); duck = smooth(duck, n * 2)
def room(x, d=1.1):                          # cheap stereo reverb
    L = len(x) + int(d * SR); X = np.fft.rfft(x, L); o = []
    for _ in range(2): i = band(R.standard_normal(int(d * SR)), 250, 5000) * np.exp(-t_(d) / (d / 5)); o.append(np.fft.irfft(X * np.fft.rfft(i / np.sqrt((i ** 2).sum()), L), L)[: len(x)])
    return np.stack(o, 1)
dry = voice * 1.0 + bus['sfx'] * .5 + bus['mus'] * .42 * duck; mix = dry[:, None] + room(bus['sfx'] * .5 + bus['mus'] * .3 * duck) * .3 + room(voice, .5) * .05
mix = np.tanh(mix * 1.1) / 1.1; sf.write(out + '/mix.wav', mix / max(1, np.abs(mix).max()), SR)
for k, x in (('voice', voice), ('sfx', bus['sfx'] * .5), ('music', bus['mus'] * .42 * duck)): a = x[np.abs(x) > 1e-4]; print(k, 'rms dB', round(20 * np.log10(np.sqrt((a ** 2).mean())), 1))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out + '/picture.mp4', '-i', out + '/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out + '/final.mp4'], check=True)
