import json, sys
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
import subprocess, numpy as np
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout, np.int16).astype(np.float32)/32768
segs, _ = m.transcribe(x, word_timestamps=True, beam_size=5, initial_prompt=open(sys.argv[3]).read())
ws = [[round(w.start, 3), round(w.end, 3), w.word.strip()] for s in segs for w in s.words]
json.dump(ws, open(sys.argv[2], "w")); print(len(ws), " ".join(w[2] for w in ws))
