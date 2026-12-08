#!/usr/bin/env python3
"""Bola 8 video: owner's AI scenes (escena1-3.mp4 in Downloads; drawn PNGs as fallback) + real demo with punch-in
zooms + end card, over the 4 ElevenLabs voice parts. Scenes keep their natural speed (max 1.25x slower); the voice
carries over into the next shot instead of freezing a clip."""
import subprocess, os
W = "/mnt/wsl/trabajo/bola8-video"; DL = os.environ.get("DESC", "/mnt/c/Users/dulbi/Downloads")
D = f"{W}/dib"; P = f"{W}/piezas"; V = f"{W}/entrada"; T = f"{W}/tmp"; F = f"{W}/final"
os.makedirs(T, exist_ok=True); os.makedirs(F, exist_ok=True)
for f in os.listdir(T): os.remove(f"{T}/{f}")
def run(*a): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
ENC = ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", "30"]
FIT = "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,format=yuv420p"

def clip(src, maxlen, out):
    """AI clip at natural speed (slowed at most 1.25x to fill maxlen). Returns its length."""
    d = dur(src); f = min(max(maxlen / d, 1.0), 1.25); L = min(maxlen, d * f)
    run("-i", src, "-vf", f"setpts={f:.4f}*PTS,{FIT},fade=t=in:st=0:d=0.25", "-t", f"{L:.3f}", "-an", *ENC, out)
    return L
def fija(partes, total, out, zoom=0.05):
    lista = f"{out}.txt"; usado = sum(s for _, s in partes[:-1]); partes = partes[:-1] + [(partes[-1][0], max(0.5, total - usado))]
    with open(lista, "w") as fh:
        for png, s in partes: fh.write(f"file '{png}'\nduration {s:.3f}\n")
        fh.write(f"file '{partes[-1][0]}'\n")
    n = int(total * 30) + 1
    run("-f", "concat", "-safe", "0", "-i", lista, "-vf", f"fps=30,scale=3840:2160,zoompan=z='1+{zoom}*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,format=yuv420p", "-t", f"{total:.3f}", *ENC, out)
    return total
def escena(n, maxlen, out, respaldo):
    src = f"{DL}/escena{n}.mp4"
    return (clip(src, maxlen, out), f"escena{n}.mp4") if os.path.exists(src) else (fija(respaldo, maxlen, out), "dibujo")

t1 = dur(f"{V}/voz1.mp3") + 0.5; t2 = dur(f"{V}/voz2.mp3") + 0.6; t3 = dur(f"{V}/voz3.mp3") + 0.6; t4 = dur(f"{V}/voz4.mp3") + 0.4
FIN = 3.0  # end card hold after the last word
L1, O1, L2, O2, L3 = (f"{D}/{n}.png" for n in ["e1_luz", "e1_oscuro", "e2_luz", "e2_oscuro", "e3_luz"])
v1, s1 = escena(1, min(t1, 9.0), f"{T}/v1.mp4", [(L1, 1.3), (O1, 0.12), (L1, 0.10), (O1, 0.10), (L1, 0.08), (O1, 1)])
demo_len = t1 + t2 - v1   # the voice of part 1 carries over the start of the demo
v3, s3 = escena(2, t3 + 1.5, f"{T}/v3.mp4", [(O2, 0.9), (L2, 0.10), (O2, 0.10), (L2, 1)])
v4, s4 = escena(3, min(t4 * 0.6, 6.0), f"{T}/v4a.mp4", [(L3, 1)])
# keep audio aligned: part 3 starts when scene 2 starts; if scene 2 runs longer than t3 the extra is silence
# demo with punch-in zooms (time in the trimmed demo): map 6-9 s, buy box from 21 s to the end
dd = dur(f"{P}/demo.mp4"); f = min(max(demo_len / dd, 0.75), 1.4)
z = "if(lt(it,6),1,if(lt(it,7),1+0.18*(it-6),if(lt(it,8.6),1.18,if(lt(it,9.1),1.18-0.36*(it-8.6),if(lt(it,21),1,if(lt(it,22.5),1+0.3*(it-21)/1.5,1.3))))))"
xc = "if(lt(it,15),0.30,0.76)"; yc = "if(lt(it,15),0.62,0.58)"
run("-i", f"{P}/demo.mp4", "-vf",
    f"scale=3840:2160,zoompan=z='{z.replace('it','(in/30)')}':x='max(0,min(iw-iw/zoom,iw*{xc.replace('it','(in/30)')}-iw/zoom/2))':y='max(0,min(ih-ih/zoom,ih*{yc.replace('it','(in/30)')}-ih/zoom/2))':d=1:s=1920x1080:fps=30,setpts={f:.4f}*PTS,format=yuv420p,tpad=stop_mode=clone:stop_duration=30",
    "-t", f"{demo_len:.3f}", "-an", *ENC, f"{T}/v2.mp4")
card = t4 - v4 + FIN if t4 > v4 else FIN
run("-loop", "1", "-i", f"{P}/tarjeta.png", "-vf", "fps=30,format=yuv420p,fade=t=in:st=0:d=0.4", "-t", f"{card:.3f}", *ENC, f"{T}/v4b.mp4")
# audio: voz1 at 0, voz2 at t1, voz3 at start of scene 2, voz4 at start of scene 3
a3 = v1 + demo_len; a4 = a3 + v3; total = a4 + v4 + card
ms = lambda s: int(s * 1000)
run("-i", f"{V}/voz1.mp3", "-i", f"{V}/voz2.mp3", "-i", f"{V}/voz3.mp3", "-i", f"{V}/voz4.mp3", "-filter_complex",
    f"[0]adelay=300|300[a];[1]adelay={ms(t1)}|{ms(t1)}[b];[2]adelay={ms(a3+0.3)}|{ms(a3+0.3)}[c];[3]adelay={ms(a4+0.3)}|{ms(a4+0.3)}[d];[a][b][c][d]amix=inputs=4:normalize=0,apad,loudnorm=I=-16:TP=-1.5:LRA=11",
    "-t", f"{total:.3f}", "-ar", "44100", "-ac", "2", f"{T}/audio.wav")
with open(f"{T}/v.txt", "w") as fh: fh.writelines(f"file '{T}/{n}.mp4'\n" for n in ["v1", "v2", "v3", "v4a", "v4b"])
run("-f", "concat", "-safe", "0", "-i", f"{T}/v.txt", "-c", "copy", f"{T}/video.mp4")
run("-i", f"{T}/video.mp4", "-i", f"{T}/audio.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", f"{F}/bola8-video.mp4")
print(f"LISTO {dur(F + '/bola8-video.mp4'):.1f}s | escena1={s1} {v1:.1f}s | demo {demo_len:.1f}s x{f:.2f} | escena2={s3} {v3:.1f}s | escena3={s4} {v4:.1f}s | tarjeta {card:.1f}s")
