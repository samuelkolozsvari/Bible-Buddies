# Gets the music and the nature sounds ready: cut to length, equally loud, with an end that fades into the next round.
# python build/music.py <folder with the downloads> [folder for the result]   Needs numpy and ffmpeg.
# Every piece and who made it is listed in the README ("Credits"). The files keep the names they have on the pages of their makers.
import os, subprocess, sys
import numpy as np

ROOT, SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1]
OUT, LONG, RING, SR = (sys.argv[2:3] or [f'{ROOT}/public'])[0], 120, 7, 44100   # RING: the same as in public/sound.js
MUSIC = {
    'lobby': 'WalkInTheParkFull', 'ark': 'PennyWhistle', 'babel': 'GreekDance', 'well': 'Roe', 'grain': 'FolkBed', 'sea': 'LordoftheLand', 'manna': 'Crow', 'hands': 'Minstrel',
    'jericho': 'HappyStrummin', 'gideon': 'Bindweed', 'giant': 'PippintheHunchback', 'cord': 'OpenRoad', 'carmel': 'Thorn', 'naaman': 'RunningWatersFull', 'jonah': 'SailorsLament',
    'lions': 'Snail', 'wall': 'MasteroftheFeast', 'shepherds': 'Noel', 'roof': 'RedwoodTrail', 'feed': 'TravelLight', 'sheep': 'Lullaby', 'zacchaeus': 'AcousticShuffle',
    'palm': 'ThatchedVillagers', 'tomb': 'RiverMeditation', 'fish': 'Mist', 'malta': 'ColdMorning', 'end': 'AmazingGrace',
}

def ffmpeg(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def seconds(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], check=True, capture_output=True, text=True).stdout)
def song(key, name):
    f = f'{SRC}/{name}.mp3'; end = min(LONG, seconds(f))
    # the quiet passages come up a little, or nobody hears them in a room full of players
    ffmpeg('-i', f, '-t', str(end), '-af', f'dynaudnorm=f=700:g=31:m=5:p=.7,loudnorm=I=-19:TP=-2:LRA=9,afade=t=out:st={end - RING}:d={RING}', '-ar', str(SR), '-b:a', '112k', '-map_metadata', '-1', '-map', 'a', f'{OUT}/music/{key}.mp3')

def save(y, *how): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *how], input=(y / np.abs(y).max() * .8).astype(np.float32).tobytes(), check=True)
def load(name, rate=1):   # mono, any length; a rate below 1 is slower and deeper
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{name}', '-ac', '1', '-ar', str(int(SR / rate)), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); return x / np.sqrt(np.mean(x ** 2))
def low(x, hz): f = np.fft.rfft(x); return np.fft.irfft(f / (1 + (np.fft.rfftfreq(len(x), 1 / SR) / hz) ** 4), len(x))
def bed(x, n):   # as long as it takes, one round melting into the next
    k = min(2 * SR, len(x) // 4); ramp = np.linspace(0, 1, k); y = np.zeros(n + len(x)); at = 0
    while at < n: z = x.copy(); z[:k] *= np.sqrt(ramp); z[-k:] *= np.sqrt(ramp[::-1]); y[at:at + len(z)] += z; at += len(x) - k
    return y[:n]
def now(y, x, at, vol): a = int(at * SR); x = x[:len(y) - a]; y[a:a + len(x)] += x * vol
def nature():
    n = 60 * SR; wind, crickets, birds, baa, breath = load('park_ambience_wind.wav'), load('crickets_1.mp3'), load('birds-isaiah658_0.ogg'), load('sheep_baa.flac'), low(load('breathing_tired.wav', .45), 700)
    den = low(bed(wind, n), 260); den *= .35 / np.sqrt(np.mean(den ** 2))
    for i in range(9): now(den, breath, 1 + i * 6.4, 1.1)
    hills = low(bed(wind, n), 900) * .7 + bed(crickets, n) * .22
    for at, vol in [(9, .3), (10.3, .2), (27, .24), (44, .32), (45.6, .18)]: now(hills, low(baa, 2500), at, vol)
    for key, y in {'quietday': bed(wind, n) * .7 + bed(birds, n) * .6, 'quietnight': bed(crickets, n) + low(bed(wind, n), 500) * .4, 'quiethills': hills, 'quietden': den}.items():
        save(y, '-af', f'loudnorm=I=-26:TP=-3:LRA=9,afade=t=in:d=3,afade=t=out:st={60 - RING}:d={RING}', '-ar', str(SR), '-b:a', '96k', f'{OUT}/music/{key}.mp3')

def horn():   # a ram's horn has two notes, a fifth apart, and a rough edge: tekiah, one long call
    x, i = load('horn.wav'), 0; out = []
    for k in range(int(2.3 * SR)):   # the pitch slides up from the first note to the second
        t = k / SR; i += 1 if t < .32 else 1 + .5 * min(1, (t - .32) / .09); j = int(i); out.append(x[j] + (x[j + 1] - x[j]) * (i - j))
    y = np.tanh(np.array(out) * .9); y *= np.minimum(1, np.arange(len(y)) / (.03 * SR)) * np.minimum(1, np.arange(len(y))[::-1] / (.35 * SR))
    save(y, '-af', 'highpass=f=220,equalizer=f=1500:t=q:w=1:g=5', '-b:a', '112k', f'{OUT}/sfx/horn.mp3')

if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(5) as pool: list(pool.map(lambda m: song(*m), MUSIC.items()))
    nature(); horn()
    ffmpeg('-i', f'{SRC}/sheep_baa.flac', '-b:a', '112k', f'{OUT}/sfx/baa.mp3')
