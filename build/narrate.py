# Speaks the story films in English: public/voice/<mission>.mp3 and public/voice.js, from the captions in public/text.js.
# In every other language the same voice is heard, and the captions are the subtitles.
# Run after a caption changes: python build/narrate.py <folder with the voices> [voice] [folder for the sound, to only try a voice] [missions...]
# Kokoro (Apache 2.0): kokoro-v1.0.onnx, voices-v1.0.bin. Needs ffmpeg, node, and: pip install kokoro-onnx espeakng-loader
import json, os, subprocess, sys
import espeakng_loader, numpy as np
from kokoro_onnx import EspeakConfig, Kokoro

ROOT, VOICES = os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1]
VOICE, OUT, ONLY = (sys.argv[2:3] or ['am_puck'])[0], (sys.argv[3:4] or [f'{ROOT}/public/voice'])[0], sys.argv[4:]
LEAD, PAUSE, TAIL = .5, .5, .9     # silence before the first words of a picture, between two captions, and after the last words
READ = 17                          # letters a second: every caption stays long enough to be read, also in Hungarian
# How a name is said where the voice gets it wrong. Never what is said: the words are the captions.
SAY = {'ɹˈæhæb': 'ɹˈeɪhæb', 'nˌɛhɪmˈaɪə': 'nˌiːəmˈaɪə', 'nˈɑːmən': 'nˈeɪəmən', 'lˈæbən': 'lˈeɪbən', 'zˈækiːəs': 'zækˈiːəs', 'ɐmˈeɪlək': 'ˈæməlɛk',
       'kˈæpɚnˌaʊm': 'kəpˈɜːniəm', 'həsˈænə': 'hoʊzˈænə', 'dʒˈoʊnɚ ɹ': 'dʒˈoʊnə ɹ'}

kokoro = Kokoro(f'{VOICES}/kokoro-v1.0.onnx', f'{VOICES}/voices-v1.0.bin', espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=espeakng_loader.get_data_path()))
def speak(s):
    p = kokoro.tokenizer.phonemize(s, 'en-gb' if VOICE[0] == 'b' else 'en-us')
    for a, b in SAY.items(): p = p.replace(a, b)
    return kokoro.create(p, voice=VOICE, speed=1, is_phonemes=True)

js = "import { T } from './public/text.js'; console.log(JSON.stringify(Object.fromEntries(Object.entries(T.en.m).map(([k, m]) => [k, m.film.map((p, i) => p.map((s, j) => [s, Math.max(...Object.values(T).map(t => t.m[k].film[i][j].length))]))]))))"
films = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, check=True, text=True).stdout)
os.makedirs(OUT, exist_ok=True); shots = {}
for key, pictures in films.items():
    if ONLY and key not in ONLY: continue
    track, shots[key] = [], []
    for picture in pictures:
        shots[key].append([])
        for i, (s, letters) in enumerate(picture):
            x, rate = speak(s); loud = np.where(np.abs(x) > .01)[0]; x = x[max(0, loud[0] - int(.03 * rate)):loud[-1] + int(.12 * rate)]
            x = x * .1 / np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)); x *= min(1, .9 / np.abs(x).max())   # every line equally loud
            lead = LEAD if i == 0 else .1; long = round(max(lead + len(x) / rate + (TAIL if i == len(picture) - 1 else PAUSE), letters / READ + .8), 1); shots[key][-1].append(long)
            part = np.zeros(int(long * rate), np.float32); part[int(lead * rate):int(lead * rate) + len(x)] = x; track.append(part)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-b:a', '56k', f'{OUT}/{key}.mp3'], input=np.concatenate(track).tobytes(), check=True)
    print(key, json.dumps(shots[key]), flush=True)
if OUT == f'{ROOT}/public/voice' and not ONLY:
    with open(f'{ROOT}/public/voice.js', 'w') as f:
        f.write('// Made by build/narrate.py: for every picture of a story film, how many seconds each of its captions lasts, so that the narrator can finish.\nexport const SHOTS = {\n')
        for k, v in shots.items(): f.write(f'  {k}: {json.dumps(v)},\n')
        f.write('};\nexport const filmTime = key => SHOTS[key].flat().reduce((a, b) => a + b);\n')
