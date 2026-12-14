# Records Joshage's voice clips — run it through scripts/joshage-voice.mjs.
# Kokoro-82M (Apache 2.0) via kokoro-onnx, voice bm_fable, British English.
import json, os, sys, subprocess, urllib.request, glob
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE = 'bm_fable'
SPEED = 1.05
CACHE = os.path.expanduser('~/.cache/joshage-voice')
HF = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main'

def fetch(url, path):
    if not os.path.exists(path):
        print('downloading', url)
        urllib.request.urlretrieve(url, path + '.part')
        os.rename(path + '.part', path)

os.makedirs(CACHE, exist_ok=True)
fetch(f'{HF}/onnx/model.onnx', f'{CACHE}/model.onnx')
fetch(f'{HF}/voices/{VOICE}.bin', f'{CACHE}/{VOICE}.bin')
if not os.path.exists(f'{CACHE}/voices-{VOICE}.npz'):
    np.savez(f'{CACHE}/voices-{VOICE}.npz', **{VOICE: np.fromfile(f'{CACHE}/{VOICE}.bin', dtype=np.float32).reshape(-1, 1, 256)})
kokoro = Kokoro(f'{CACHE}/model.onnx', f'{CACHE}/voices-{VOICE}.npz')

todo = json.load(open(sys.argv[1]))
def record(i_item):
    i, item = i_item
    audio, rate = kokoro.create(item['text'], voice=VOICE, speed=SPEED, lang='en-gb')
    wav = item['file'][:-4] + '.wav'
    sf.write(wav, audio, rate)
    # mono 24kHz MP3 at 40kbps: plenty for a voice, ~5KB a second
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                    '-ac', '1', '-ar', '24000', '-b:a', '40k', item['file']], check=True)
    os.remove(wav)
    print(f'{i + 1}/{len(todo)}  {item["text"]}', flush=True)

with ThreadPoolExecutor(2) as pool:
    list(pool.map(record, enumerate(todo)))
