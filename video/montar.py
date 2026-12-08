#!/usr/bin/env python3
"""Assemble the Bola 8 video: drawn 2D scenes (blackout flicker, slow zoom) + real demo + end card + 4 voice parts."""
import subprocess, os, sys
W = "/mnt/wsl/trabajo/bola8-video"; D = f"{W}/dib"; P = f"{W}/piezas"; V = f"{W}/entrada"; T = f"{W}/tmp"; F = f"{W}/final"
os.makedirs(T, exist_ok=True); os.makedirs(F, exist_ok=True)
for f in os.listdir(T): os.remove(f"{T}/{f}")
def run(*a): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
ENC = ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", "30"]
def escena(partes, total, out, zoom=0.06):
    """partes: [(png, seconds)], the last one absorbs the rest; slow zoom-in over the whole piece."""
    lista = f"{out}.txt"; usado = sum(s for _, s in partes[:-1]); partes = partes[:-1] + [(partes[-1][0], max(0.5, total - usado))]
    with open(lista, "w") as fh:
        for png, s in partes: fh.write(f"file '{png}'\nduration {s:.3f}\n")
        fh.write(f"file '{partes[-1][0]}'\n")
    n = int(total * 30) + 1
    run("-f", "concat", "-safe", "0", "-i", lista, "-vf",
        f"fps=30,scale=3840:2160,zoompan=z='1+{zoom}*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,format=yuv420p",
        "-t", f"{total:.3f}", *ENC, out)
def voz(i, t, out):
    run("-i", f"{V}/voz{i}.mp3", "-af", "adelay=300|300,apad", "-t", f"{t:.3f}", "-ar", "44100", "-ac", "2", out)
t1 = dur(f"{V}/voz1.mp3") + 0.9; t2 = dur(f"{V}/voz2.mp3") + 0.8; t3 = dur(f"{V}/voz3.mp3") + 0.9; t4 = dur(f"{V}/voz4.mp3") + 0.6
t4a = round(t4 * 0.55, 2); t4b = round(t4 - t4a + 3.0, 2)
L1, O1, L2, O2, L3 = (f"{D}/{n}.png" for n in ["e1_luz", "e1_oscuro", "e2_luz", "e2_oscuro", "e3_luz"])
escena([(L1, 1.3), (O1, 0.12), (L1, 0.10), (O1, 0.10), (L1, 0.08), (O1, 1)], t1, f"{T}/v1.mp4")
f = min(max(t2 / dur(f"{P}/demo.mp4"), 0.7), 1.4)
run("-i", f"{P}/demo.mp4", "-vf", f"setpts={f:.4f}*PTS,fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=30", "-t", f"{t2:.3f}", "-an", *ENC, f"{T}/v2.mp4")
escena([(O2, 0.9), (L2, 0.10), (O2, 0.10), (L2, 1)], t3, f"{T}/v3.mp4")
escena([(L3, 1)], t4a, f"{T}/v4a.mp4", zoom=0.05)
run("-loop", "1", "-i", f"{P}/tarjeta.png", "-vf", "fps=30,format=yuv420p,fade=t=in:st=0:d=0.4", "-t", f"{t4b:.3f}", *ENC, f"{T}/v4b.mp4")
voz(1, t1, f"{T}/a1.wav"); voz(2, t2, f"{T}/a2.wav"); voz(3, t3, f"{T}/a3.wav"); voz(4, t4a + t4b, f"{T}/a4.wav")
with open(f"{T}/v.txt", "w") as fh: fh.writelines(f"file '{T}/{n}.mp4'\n" for n in ["v1", "v2", "v3", "v4a", "v4b"])
with open(f"{T}/a.txt", "w") as fh: fh.writelines(f"file '{T}/{n}.wav'\n" for n in ["a1", "a2", "a3", "a4"])
run("-f", "concat", "-safe", "0", "-i", f"{T}/v.txt", "-c", "copy", f"{T}/video.mp4")
run("-f", "concat", "-safe", "0", "-i", f"{T}/a.txt", "-c:a", "pcm_s16le", f"{T}/audio.wav")
run("-i", f"{T}/video.mp4", "-i", f"{T}/audio.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", f"{F}/bola8-video.mp4")
print(f"LISTO {F}/bola8-video.mp4 {dur(F + '/bola8-video.mp4'):.1f}s  (escena1 {t1:.1f}s, demo {t2:.1f}s x{f:.2f}, escena2 {t3:.1f}s, escena3 {t4a:.1f}s, tarjeta {t4b:.1f}s)")
