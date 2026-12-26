# Plays the hymns of public/tunes.js slowly on recorded instruments, with a choir: public/music/<mission>.mp3
# python build/music.py <folder with the recordings> [folder for the music] [missions...]   Needs numpy, scipy, soundfile, node and ffmpeg.
# The folder has one folder per instrument, with .wav files that have the note in their name. Where they come from:
#   choir: Sonatina Symphonic Orchestra (CC Sampling Plus 1.0), github.com/peastman/sso, Samples/Chorus
#   cello, violins, violas, violin, flute, oboe, clarinet, horn: VSCO 2 Community Edition (CC0), github.com/sgossner/VSCO-2-CE
#   harp, folkharp, psaltery, recorder, piano: Versilian Community Sample Library (CC0), github.com/sgossner/VCSL
import glob, json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

ROOT, SAMPLES = os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1]
OUT, ONLY, SR = (sys.argv[2:3] or [f'{ROOT}/public/music'])[0], sys.argv[3:], 44100
# mission: beats a minute, steps up or down, first and second voice of the melody, what is plucked under it, who holds the chords
SOUND = {
    'lobby': (76, 0, 'folkharp', 'recorder', 'harp', 'choir'), 'ark': (84, 2, 'flute', 'clarinet', 'harp', 'choir'), 'babel': (76, -3, 'oboe', 'horn', 'folkharp', 'strings'),
    'well': (66, -2, 'recorder', 'violin', 'folkharp', 'strings'), 'grain': (74, 3, 'folkharp', 'cello', 'harp', 'strings'), 'sea': (62, -2, 'cello', 'men', 'harp', 'men'),
    'manna': (68, 4, 'flute', 'women', 'harp', 'choir'), 'hands': (64, -5, 'horn', 'cello', 'folkharp', 'choir'), 'jericho': (60, -3, 'clarinet', 'men', 'psaltery', 'men'),
    'gideon': (72, -4, 'psaltery', 'clarinet', 'folkharp', 'men'), 'giant': (74, -2, 'horn', 'oboe', 'folkharp', 'strings'), 'cord': (82, 5, 'violin', 'cello', 'folkharp', 'strings'),
    'carmel': (66, -2, 'women', 'horn', 'harp', 'choir'), 'naaman': (76, 1, 'piano', 'flute', 'piano', 'strings'), 'jonah': (72, -5, 'recorder', 'cello', 'piano', 'men'),
    'lions': (60, 3, 'choir', 'cello', 'harp', 'choir'), 'wall': (72, 0, 'clarinet', 'folkharp', 'folkharp', 'strings'), 'shepherds': (72, -2, 'recorder', 'women', 'harp', 'choir'),
    'roof': (66, -5, 'piano', 'clarinet', 'piano', 'strings'), 'feed': (74, 0, 'folkharp', 'flute', 'folkharp', 'choir'), 'sheep': (68, 2, 'recorder', 'violin', 'folkharp', 'strings'),
    'zacchaeus': (76, -3, 'flute', 'oboe', 'piano', 'strings'), 'palm': (78, 0, 'psaltery', 'women', 'folkharp', 'choir'), 'tomb': (74, 2, 'violin', 'horn', 'harp', 'strings'),
    'fish': (88, 1, 'oboe', 'flute', 'harp', 'choir'), 'malta': (64, -3, 'men', 'cello', 'harp', 'men'), 'end': (72, 0, 'violin', 'women', 'harp', 'choir'),
}
# loudness, how it starts and ends (seconds), left or right, the highest and lowest note that sounds well
PLAYER = {'choir': (.8, .25, .7, 0, 48, 84), 'women': (.95, .12, .5, .1, 68, 84), 'men': (.95, .14, .6, -.1, 43, 64), 'violins': (.6, .3, .8, -.4, 55, 86), 'violas': (.6, .3, .8, .3, 48, 77), 'cello': (.9, .1, .5, .25, 36, 65),
          'violin': (.7, .1, .4, -.2, 57, 88), 'flute': (.75, .05, .3, .15, 60, 89), 'oboe': (.55, .05, .3, -.15, 60, 84), 'clarinet': (.7, .05, .3, .1, 52, 82), 'horn': (.7, .08, .4, -.2, 43, 69), 'recorder': (.6, .04, .25, .1, 60, 79),
          'harp': (.8, 0, 1.6, -.25, 30, 96), 'folkharp': (.8, 0, 1.6, .2, 36, 88), 'psaltery': (.8, .06, .7, .2, 64, 88), 'piano': (.8, 0, .7, 0, 30, 96)}
STEP = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}

def pitch(x):   # the note that is heard, in half steps; the libraries count their octaves differently
    x = x[int(.35 * SR):int(.35 * SR) + 16384]; x = x - x.mean(); n = 1 << 16
    r = np.fft.irfft(np.abs(np.fft.rfft(x * np.hanning(len(x)), n)) ** 2)[:SR // 30]; w = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(len(x)), n)) ** 2)[:SR // 30]
    r = r / np.maximum(w, w[0] * .05); lo = SR // 2200; first = lo + int(np.argmax(r[lo:] < 0)); top = r[first:].max()
    k = first + int(np.argmax(r[first:] > .88 * top)); k += int(np.argmax(r[k:k + 12]))
    a, b, c = r[k - 1:k + 2]; return 69 + 12 * np.log2(SR / (k + (a - c) / (2 * (a - 2 * b + c) + 1e-12)) / 440)

kits = {}
def kit(name):
    if name in kits: return kits[name]
    folder = 'choir' if name in ('women', 'men') else name; kits[name] = {}
    for f in sorted(glob.glob(f'{SAMPLES}/{folder}/*.wav')):
        b = os.path.basename(f)[:-4].lower()
        if name == 'women' and 'female' not in b or name == 'men' and 'female' in b: continue
        m = re.search(r'(?:^|[_-])([a-g])(#?)(\d)(?:_|$)', b)
        x, rate = sf.read(f, always_2d=True); x = x if rate == SR else resample_poly(x, SR // 100, rate // 100, axis=0)
        mono = x.mean(1); loud = np.abs(mono) > .02 * np.abs(mono).max(); start = max(0, int(np.argmax(loud)) - 200); x, mono = x[start:], mono[start:]
        named = STEP[m[1]] + bool(m[2]) + 12 * (int(m[3]) + 1); heard = pitch(mono); note = min((named + 12 * k for k in (-1, 0, 1, 2)), key=lambda n: abs(n - heard))
        if name == 'piano': note = named + 12   # its highest notes are too short to be heard rightly
        off = heard - note if abs(heard - note) < .6 else 0   # a little out of tune: put right
        body = mono[int(.2 * SR):int(2.2 * SR)] if PLAYER[name][1] else mono[:int(.6 * SR)]; x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
        if note not in kits[name]: kits[name][note] = (x / (np.sqrt(np.mean(body ** 2)) + 1e-9) * .1, off, abs(heard - note))
    return kits[name]

def note(mix, name, midi, at, length, vol=1.0):
    gain, attack, release, pan, low, high = PLAYER[name]
    while midi < low: midi += 12
    while midi > high: midi -= 12
    k = kit(name); base = min(k, key=lambda n: abs(n - midi)); x, off, _ = k[base]; ratio = 2 ** ((midi - base - off) / 12)
    n = min(int((length + release) * SR), int((len(x) - 2) / ratio)); p = np.arange(n) * ratio; i = p.astype(int); w = (p - i)[:, None]; y = x[i] * (1 - w) + x[i + 1] * w
    env = np.ones(n); a, r = max(int(attack * SR), 40), min(int(release * SR), n)
    env[:a] = np.linspace(0, 1, a)[:n] ** 1.4 if a <= n else 1; env[n - r:] *= np.linspace(1, 0, r) ** 1.6
    s = int(at * SR); y = y * env[:, None] * gain * vol * np.array([1 - max(0, pan), 1 + min(0, pan)]); e = min(len(mix), s + n); mix[s:e] += y[:e - s]

def hall(seconds=3.4):
    g = np.random.default_rng(7); n = int(seconds * SR); t = np.arange(n) / SR; x = g.standard_normal((n, 2)) * np.exp(-t * 6.9 / seconds)[:, None]
    x = sosfilt(butter(2, [160, 4200], 'band', fs=SR, output='sos'), x, axis=0); x = np.vstack([np.zeros((int(.025 * SR), 2)), x]); return x / np.sqrt((x ** 2).sum(0))

def play(key, tune):
    bpm, up, first, second, pluck, chords = SOUND[key]; beat, bar, g = 60 / bpm, tune['bar'], np.random.default_rng(len(key) + up + 12)
    lead_in = bar * 2; verses = 2 if tune['beats'] * beat < 48 else 1; total = lead_in + verses * tune['beats']; mix = np.zeros((int((total * beat + 7) * SR), 2)); late = lambda: g.uniform(0, .018)
    root0 = tune['chords'][0 if tune['chords'][0]['len'] >= bar else 1]['root'] + up
    # the drone: the home note and its fifth, breathing under everything
    span, step = total * beat, 5.0; low = 36 + root0 % 12
    for i in range(int(np.ceil(span / step))):
        for n, who, v in ((low, 'cello', .5), (low + 7, 'cello', .28), (low + 12, 'men', .3)): note(mix, who, n, i * step + late(), min(step + .9, span - i * step + 1), v * (.75 if i % 2 else 1))
    voices = None
    for v in range(-1, verses):
        start = 0 if v < 0 else lead_in + v * tune['beats']
        for c in ([{'at': 0, 'len': lead_in, 'root': tune['chords'][0]['root'], 'third': tune['chords'][0]['third']}] if v < 0 else tune['chords']):
            r = (c['root'] + up) % 12; tones = [r, (r + c['third']) % 12, (r + 7) % 12]
            # every singer goes to the nearest note of the next chord
            want = voices or [55, 60, 64]; voices = [min((n for n in range(w - 7, w + 8) if n % 12 in tones and 50 <= n <= 72), key=lambda n: abs(n - w)) for w in want]
            if len(set(n % 12 for n in voices)) < 2: voices = [min((n for n in range(w - 9, w + 10) if n % 12 == q and 50 <= n <= 74), key=lambda n: abs(n - w)) for w, q in zip([55, 60, 64], tones)]
            who = {'strings': ['violas', 'violas', 'violins'], 'men': ['men'] * 3, 'choir': ['men', 'men', 'choir']}[chords]
            at, left = start + c['at'], c['len']
            while left > 0:   # long chords are breathed once a bar
                d = min(left, bar * (2 if beat * bar < 2.6 else 1))
                for n, w in zip(voices, who): note(mix, w, n, at * beat + late(), d * beat, .34 if v < 0 else .42)
                note(mix, 'cello', 36 + r + (12 if r < 4 else 0), at * beat + late(), d * beat, .4); at += d; left -= d
            pattern = ([0, 2, 3, 4] if bar == 4 else [0, 2, 4]); ladder = sorted(48 + r + o + q for o in (0, 12) for q in (0, c['third'], 7))
            for x in range(int(np.ceil(c['len']))):
                if v >= 0 or x % 2 == 0:
                    note(mix, pluck, ladder[pattern[int(c['at'] + x) % bar % len(pattern)]], (start + c['at'] + x) * beat + late(), beat * 2.2, .4 * g.uniform(.8, 1.05))
                if v > 0 and x + .5 < c['len']: note(mix, pluck, ladder[(pattern[int(c['at'] + x) % bar % len(pattern)] + 1) % 6], (start + c['at'] + x + .5) * beat + late(), beat * 2, .24)
        if v < 0: continue
        half = tune['beats'] / 2; octave = 0
        for n in tune['notes']:
            who = first if (n['at'] < half if verses == 1 else v == 0) else second; mid = np.median([m['midi'] for m in tune['notes']]) + up; gain, _, _, _, low_, high_ = PLAYER[who]
            octave = min((-24, -12, 0, 12), key=lambda o: abs(mid + o - {'women': 74, 'men': 57, 'cello': 55, 'horn': 57, 'choir': 70, 'clarinet': 66}.get(who, 72)))
            note(mix, who, n['midi'] + up + octave, (start + n['at']) * beat + late(), n['len'] * beat * .98, 1.0 * g.uniform(.92, 1.04))
    wet = np.stack([fftconvolve(mix[:, i], HALL[:, i])[:len(mix)] for i in (0, 1)], 1); y = mix * .8 + wet * .55
    y = sosfilt(butter(2, 38, 'high', fs=SR, output='sos'), y, axis=0); fade = int(5 * SR); y[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5; y[:SR] *= np.linspace(0, 1, SR)[:, None]
    y *= .085 / np.sqrt(np.mean(y ** 2)); peak = np.abs(y).max(); y = np.tanh(y / .8) * .8 if peak > .8 else y
    os.makedirs(OUT, exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '96k', f'{OUT}/{key}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
    print(key, round(len(y) / SR, 1), 's, peak', round(float(peak), 2), flush=True)

HALL = hall()
if __name__ == '__main__':
    js = "import { TUNES, read } from './public/tunes.js'; console.log(JSON.stringify(Object.fromEntries(Object.entries(TUNES).map(([k, t]) => [k, { ...read(t), bar: t.bar }]))))"
    tunes = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, check=True, text=True).stdout)
    assert set(tunes) == set(SOUND), set(tunes) ^ set(SOUND)
    for key in ONLY or tunes: play(key, tunes[key])
