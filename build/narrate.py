# Speaks the story films: public/voice/<language>-<mission>.mp3 and public/voice.js, from the captions in public/text.js.
# Run after a caption changes: python build/narrate.py <folder with the voices>
# English: Kokoro, voice am_michael (Apache 2.0): kokoro-v1.0.onnx, voices-v1.0.bin. Hungarian: Piper, voice imre (CC0): hu_HU-imre-medium.onnx and .onnx.json.
# Needs ffmpeg, node, and: pip install kokoro-onnx phonemizer espeakng-loader soundfile
import json, os, subprocess, sys, unicodedata
import espeakng_loader, numpy as np, onnxruntime
from kokoro_onnx import EspeakConfig, Kokoro
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

ROOT, VOICES = os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1]
SHOT, LEAD, TAIL = 6.5, .4, .9   # a shot lasts at least SHOT seconds; silence before and after the words
# How a name is said where the voice gets it wrong. Never what is said: the words are the captions.
SAY_EN = {'ɹˈæhæb': 'ɹˈeɪhæb', 'nˌɛhɪmˈaɪə': 'nˌiːəmˈaɪə', 'nˈɑːmən': 'nˈeɪəmən', 'lˈæbən': 'lˈeɪbən', 'zˈækiːəs': 'zækˈiːəs', 'ɐmˈeɪlək': 'ˈæməlɛk',
          'kˈæpɚnˌaʊm': 'kəpˈɜːniəm', 'həsˈænə': 'hoʊzˈænə', 'dʒˈoʊnɚ ɹ': 'dʒˈoʊnə ɹ'}
SAY_HU = {'Baal': 'Baál'}

kokoro = Kokoro(f'{VOICES}/kokoro-v1.0.onnx', f'{VOICES}/voices-v1.0.bin', espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=espeakng_loader.get_data_path()))
def en(s):
    p = kokoro.tokenizer.phonemize(s, 'en-us')
    for a, b in SAY_EN.items(): p = p.replace(a, b)
    return kokoro.create(p, voice='am_michael', speed=1, is_phonemes=True)

EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
imre, espeak = onnxruntime.InferenceSession(f'{VOICES}/hu_HU-imre-medium.onnx', providers=['CPUExecutionProvider']), EspeakBackend('hu', preserve_punctuation=True, with_stress=True)
about = json.load(open(f'{VOICES}/hu_HU-imre-medium.onnx.json')); ids = about['phoneme_id_map']
def hu(s):
    for a, b in SAY_HU.items(): s = s.replace(a, b)
    q = [*ids['^'], *ids['_']]
    for c in unicodedata.normalize('NFD', espeak.phonemize([s], strip=True)[0]): q += [*ids[c], *ids['_']]
    q += ids['$']
    return imre.run(None, {'input': np.array([q], np.int64), 'input_lengths': np.array([len(q)], np.int64), 'scales': np.array([.5, 1, .333], np.float32)})[0].squeeze(), about['audio']['sample_rate']

js = "import { T } from './public/text.js'; console.log(JSON.stringify(Object.fromEntries(['en', 'hu'].map(l => [l, Object.fromEntries(Object.entries(T[l].m).map(([k, m]) => [k, m.film]))]))))"
films = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, check=True, text=True).stdout)
os.makedirs(f'{ROOT}/public/voice', exist_ok=True); shots = {}
for lang, speak in (('en', en), ('hu', hu)):
    shots[lang] = {}
    for key, lines in films[lang].items():
        track, shots[lang][key] = [], []
        for s in lines:
            x, rate = speak(s); loud = np.where(np.abs(x) > .01)[0]; x = x[max(0, loud[0] - int(.03 * rate)):loud[-1] + int(.12 * rate)]
            x = x * .1 / np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)); x *= min(1, .9 / np.abs(x).max())   # every line equally loud
            long = round(max(SHOT, LEAD + len(x) / rate + TAIL), 1); shots[lang][key].append(long)
            part = np.zeros(int(long * rate), np.float32); part[int(LEAD * rate):int(LEAD * rate) + len(x)] = x; track.append(part)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-b:a', '56k', f'{ROOT}/public/voice/{lang}-{key}.mp3'], input=np.concatenate(track).tobytes(), check=True)
        print(lang, key, shots[lang][key], flush=True)
with open(f'{ROOT}/public/voice.js', 'w') as f:
    f.write('// Made by build/narrate.py: how many seconds each shot of a story film lasts, so that the narrator can finish.\nexport const SHOTS = {\n')
    for lang in shots: f.write(f'  {lang}: {{ ' + ', '.join(f'{k}: {json.dumps(v)}' for k, v in shots[lang].items()) + ' },\n')
    f.write('};\nexport const filmTime = (key, lang) => SHOTS[lang][key].reduce((a, b) => a + b);\n')
