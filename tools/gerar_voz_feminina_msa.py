# -*- coding: utf-8 -*-
"""
Gera 2 bancos naturais de Voz Feminina (pt-BR-FranciscaNeural) em assets/audio/fem/:
  1) Curto/Agil (msa-nota-*-curto.wav, msa-ta-vocal-curto.wav):
     rate="+40%" — ataque ultra-rapido (~45ms) e diccao limpa para semicolcheias,
     colcheias e tercinas rapidas (sem cortar antes da vogal nem pipocar).
  2) Longo/Continuo (msa-nota-*.wav, msa-ta-vocal.wav):
     rate="+0%" — ataque natural agil + vogal pura sustentada continuamente (~5.5s)
     via WSOLA (ffmpeg atempo) para seminimas, minimas, semibreves e fermatas.

Nao altera nada em assets/audio/masc/ (mantida como referencia).
"""
import asyncio
import math
import os
import struct
import subprocess
import wave
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEM_DIR = os.path.join(ROOT, "assets", "audio", "fem")
WORK_DIR = os.path.join(ROOT, "scratch", "tts_fem_v2")
FFMPEG = r"C:\ffmpeg\bin\ffmpeg.exe"
VOICE = "pt-BR-FranciscaNeural"
SR = 44100

ITEMS = [
    ("msa-nota-do",  "Dó.",  "Dóó"),
    ("msa-nota-re",  "Ré.",  "Réé"),
    ("msa-nota-mi",  "Mi.",  "Mii"),
    ("msa-nota-fa",  "Fá.",  "Fáá"),
    ("msa-nota-sol", "Sol.", "Sól"),
    ("msa-nota-la",  "Lá.",  "Láá"),
    ("msa-nota-si",  "Si.",  "Si."),
    ("msa-ta-vocal", "Tá.",  "Tá."),
]


async def gerar_mp3(texto, mp3_path, rate):
    for tent in range(3):
        try:
            comm = edge_tts.Communicate(texto, VOICE, rate=rate, pitch="+0Hz")
            await comm.save(mp3_path)
            if os.path.exists(mp3_path) and os.path.getsize(mp3_path) > 400:
                return
        except Exception:
            if tent == 2:
                raise
            await asyncio.sleep(0.7)


def ler_wav_mono(path):
    with wave.open(path, "rb") as w:
        n = w.getnframes()
        raw = w.readframes(n)
        samples = struct.unpack(f"<{n}h", raw)
        return [s / 32768.0 for s in samples]


def salvar_wav_mono(path, samples):
    clipped = [max(-32767, min(32767, int(round(s * 32767.0)))) for s in samples]
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(struct.pack(f"<{len(clipped)}h", *clipped))


def trim_silencio(samples, thresh=0.018, pre_ms=0.005, post_ms=0.010):
    n = len(samples)
    start = 0
    for i in range(n):
        if abs(samples[i]) >= thresh:
            start = max(0, i - int(pre_ms * SR))
            break
    end = n
    for i in range(n - 1, start, -1):
        if abs(samples[i]) >= thresh * 0.65:
            end = min(n, i + int(post_ms * SR))
            break
    return samples[start:end]


def encontrar_pico_rms(samples):
    win = int(0.022 * SR)
    step = int(0.004 * SR)
    n = len(samples)
    if n <= win:
        return n // 2
    best_idx = n // 2
    best_rms = -1.0
    lo = int(n * 0.22)
    hi = max(lo + 1, int(n * 0.80) - win)
    for i in range(lo, hi, step):
        s2 = 0.0
        for j in range(i, i + win, 2):
            v = samples[j]
            s2 += v * v
        if s2 > best_rms:
            best_rms = s2
            best_idx = i + win // 2
    return best_idx


def polir_ffmpeg(in_wav, out_wav):
    subprocess.run([
        FFMPEG, "-y", "-loglevel", "error",
        "-i", in_wav,
        "-af", "highpass=f=85,lowpass=f=7500,equalizer=f=3000:t=q:w=1.2:g=1.2,loudnorm=I=-16:TP=-1.5:LRA=7",
        "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16",
        out_wav
    ], check=True)


def gerar_curto(raw_wav, base, final_wav):
    samples = trim_silencio(ler_wav_mono(raw_wav), thresh=0.020, pre_ms=0.004, post_ms=0.008)
    # Limita a no maximo 0.25s para manter agilidade em colcheias/semicolcheias
    max_len = int(0.25 * SR)
    if len(samples) > max_len:
        samples = samples[:max_len]
    fi = int(0.003 * SR)
    for i in range(min(fi, len(samples))):
        samples[i] *= (i / fi)
    fo = int(0.018 * SR)
    for i in range(min(fo, len(samples))):
        samples[len(samples) - 1 - i] *= (i / fo)

    tmp_wav = os.path.join(WORK_DIR, base + "_curto_tmp.wav")
    salvar_wav_mono(tmp_wav, samples)
    polir_ffmpeg(tmp_wav, final_wav)


def gerar_longo_continuo(raw_wav, base, final_wav, duracao_alvo_s=5.5):
    samples = trim_silencio(ler_wav_mono(raw_wav), thresh=0.016, pre_ms=0.005, post_ms=0.012)
    n = len(samples)
    pk = encontrar_pico_rms(samples)

    attack_end = min(n, pk + int(0.022 * SR))
    attack = samples[:attack_end]

    if "sol" in base:
        v_start = max(int(n * 0.35), pk - int(0.022 * SR))
        v_end = min(int(n * 0.72), pk + int(0.050 * SR))
    else:
        v_start = max(int(n * 0.28), pk - int(0.015 * SR))
        v_end = min(int(n * 0.88), pk + int(0.090 * SR))

    if v_end - v_start < int(0.042 * SR):
        v_start = max(0, pk - int(0.022 * SR))
        v_end = min(n, pk + int(0.042 * SR))

    vowel_core = list(samples[v_start:v_end])
    edge = min(int(0.008 * SR), len(vowel_core) // 4)
    for i in range(edge):
        g = 0.5 * (1.0 - math.cos(math.pi * i / edge))
        vowel_core[i] *= g
        vowel_core[-1 - i] *= g

    vowel_wav = os.path.join(WORK_DIR, base + "_vowel.wav")
    stretched_wav = os.path.join(WORK_DIR, base + "_stretched.wav")
    merged_wav = os.path.join(WORK_DIR, base + "_merged.wav")
    salvar_wav_mono(vowel_wav, vowel_core)

    subprocess.run([
        FFMPEG, "-y", "-loglevel", "error",
        "-i", vowel_wav,
        "-af", "atempo=0.5,atempo=0.5,atempo=0.5,atempo=0.5,atempo=0.5,atempo=0.5",
        "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16",
        stretched_wav
    ], check=True)

    stretched = ler_wav_mono(stretched_wav)
    skip_s = min(int(0.08 * SR), len(stretched) // 4)
    tail = stretched[skip_s:]

    xfade = min(int(0.040 * SR), len(attack) // 2, len(tail) // 2)
    rms_att = math.sqrt(sum(x * x for x in attack[-xfade:]) / max(1, xfade))
    rms_tail = math.sqrt(sum(x * x for x in tail[:xfade * 2]) / max(1, xfade * 2))
    if rms_tail > 1e-5 and rms_att > 1e-5:
        gain_match = max(0.5, min(1.8, rms_att / rms_tail))
        tail = [x * gain_match for x in tail]

    out = list(attack)
    base_idx = len(out) - xfade
    for i in range(xfade):
        w_in = 0.5 * (1.0 - math.cos(math.pi * i / xfade))
        w_out = 1.0 - w_in
        out[base_idx + i] = out[base_idx + i] * w_out + tail[i] * w_in
    out.extend(tail[xfade:])

    alvo = int(duracao_alvo_s * SR)
    if len(out) > alvo:
        out = out[:alvo]

    fi = int(0.003 * SR)
    for i in range(min(fi, len(out))):
        out[i] *= (i / fi)
    fo = int(0.080 * SR)
    for i in range(min(fo, len(out))):
        out[len(out) - 1 - i] *= (i / fo)

    salvar_wav_mono(merged_wav, out)
    polir_ffmpeg(merged_wav, final_wav)


async def main():
    os.makedirs(WORK_DIR, exist_ok=True)
    for base, txt_curto, txt_longo in ITEMS:
        # 1. Curto (+40%)
        mp3_c = os.path.join(WORK_DIR, base + "_curto.mp3")
        raw_c = os.path.join(WORK_DIR, base + "_curto_raw.wav")
        out_c = os.path.join(FEM_DIR, base + "-curto.wav")
        await gerar_mp3(txt_curto, mp3_c, rate="+40%")
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", mp3_c, "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", raw_c], check=True)
        gerar_curto(raw_c, base, out_c)

        # 2. Longo (ataque agil 0% + vogal continua 5.5s)
        mp3_l = os.path.join(WORK_DIR, base + "_longo.mp3")
        raw_l = os.path.join(WORK_DIR, base + "_longo_raw.wav")
        out_l = os.path.join(FEM_DIR, base + ".wav")
        await gerar_mp3(txt_longo, mp3_l, rate="+0%")
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", mp3_l, "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", raw_l], check=True)
        gerar_longo_continuo(raw_l, base, out_l, duracao_alvo_s=5.5)

        with wave.open(out_c, "rb") as wc, wave.open(out_l, "rb") as wl:
            print(f"[OK] {base}: curto={wc.getnframes()/SR:.2f}s | longo={wl.getnframes()/SR:.2f}s", flush=True)

    print("Concluido! Voz masculina intacta.", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
