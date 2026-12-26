# Speaks the story films: public/voice/<language>-<mission>.mp3 and public/voice.js, from the captions in public/text.js.
# Run after a caption changes: python build/narrate.py <folder with the voices>
# English: Kokoro, voice am_michael (Apache 2.0): kokoro-v1.0.onnx, voices-v1.0.bin.
# Hungarian: Supertonic 3, voice M2 (OpenRAIL-M: always say that it is a computer voice): in the folder supertonic, all files of its onnx folder and voice_styles/M2.json.
# Needs ffmpeg, node, and: pip install kokoro-onnx espeakng-loader
import json, os, subprocess, sys, unicodedata
import espeakng_loader, numpy as np, onnxruntime
from kokoro_onnx import EspeakConfig, Kokoro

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

load = lambda f: json.load(open(f'{VOICES}/supertonic/{f}.json'))
about, letters, m2 = load('tts'), load('unicode_indexer'), load('M2')
timbre, pace = (np.array(m2[k]['data'], np.float32).reshape(m2[k]['dims']) for k in ('style_ttl', 'style_dp'))
model = {f: onnxruntime.InferenceSession(f'{VOICES}/supertonic/{f}.onnx', providers=['CPUExecutionProvider']) for f in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')}
STEPS = 16
def hu(s):
    for a, b in SAY_HU.items(): s = s.replace(a, b)
    ids = np.array([[letters[ord(c)] for c in unicodedata.normalize('NFKD', f'<hu>{s}</hu>')]], np.int64)
    assert (ids >= 0).all(), s   # a letter the voice does not know
    text = {'text_ids': ids, 'text_mask': np.ones((1, 1, ids.size), np.float32)}
    long = float(model['duration_predictor'].run(None, {**text, 'style_dp': pace})[0].item())
    rate, chunk = about['ae']['sample_rate'], about['ae']['base_chunk_size'] * about['ttl']['chunk_compress_factor']
    n = int(np.ceil(long * rate / chunk))
    x = np.random.default_rng(3).standard_normal((1, about['ttl']['latent_dim'] * about['ttl']['chunk_compress_factor'], n)).astype(np.float32)   # the same words always sound the same
    known = {'text_emb': model['text_encoder'].run(None, {**text, 'style_ttl': timbre})[0], 'style_ttl': timbre, 'text_mask': text['text_mask'], 'latent_mask': np.ones((1, 1, n), np.float32), 'total_step': np.array([STEPS], np.float32)}
    for i in range(STEPS): x = model['vector_estimator'].run(None, {**known, 'noisy_latent': x, 'current_step': np.array([i], np.float32)})[0]
    return model['vocoder'].run(None, {'latent': x})[0].squeeze()[:int(long * rate)], rate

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
