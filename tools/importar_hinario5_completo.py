# -*- coding: utf-8 -*-
"""
Importa hinos do Hinario 5 CCB (4 vozes S/C/T/B em Do) a partir do repositorio
aberto eneiasramos/ccb-hinario-5-do, converte .mscx -> .musicxml via MuseScore 4
e registra 'arquivoCompleto' no xml/catalog.json preservando todos os arquivos
manuais existentes em arquivosPorInstrumento.

Uso:
  python tools/importar_hinario5_completo.py --hinos 10 119
  python tools/importar_hinario5_completo.py --todos
"""
import argparse
import concurrent.futures
import json
import os
import subprocess
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MSCX_DIR = os.path.join(ROOT, "scratch", "hinario5_mscx")
OUT_DIR = os.path.join(ROOT, "xml", "colecoes", "hinario5-ccb", "completo")
CATALOG_PATH = os.path.join(ROOT, "xml", "catalog.json")
MSCORE_EXE = r"C:\Program Files\MuseScore 4\bin\MuseScore4.exe"
BASE_RAW_URL = "https://raw.githubusercontent.com/eneiasramos/ccb-hinario-5-do/master/do/musescore/xml/hino-{num}.mscx"


def _baixar_um(num):
    dest = os.path.join(MSCX_DIR, f"hino-{num}.mscx")
    if os.path.exists(dest) and os.path.getsize(dest) > 1000:
        return (num, True, "cache")
    url = BASE_RAW_URL.format(num=num)
    for tentativa in range(3):
        try:
            urllib.request.urlretrieve(url, dest)
            if os.path.exists(dest) and os.path.getsize(dest) > 1000:
                return (num, True, "ok")
        except Exception as e:
            if tentativa == 2:
                return (num, False, str(e))
            time.sleep(0.5)
    return (num, False, "tamanho invalido")


def baixar_mscx(numeros):
    os.makedirs(MSCX_DIR, exist_ok=True)
    baixados = []
    falhas = []
    print(f"Baixando {len(numeros)} arquivos .mscx em paralelo...", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        for num, ok, status in ex.map(_baixar_um, numeros):
            if ok:
                baixados.append(num)
            else:
                falhas.append((num, status))
                print(f"[ERRO] hino-{num}.mscx: {status}", flush=True)
    print(f"Download concluido: {len(baixados)} OK, {len(falhas)} falhas.", flush=True)
    return sorted(baixados)


def converter_lote(numeros, batch_size=40):
    os.makedirs(OUT_DIR, exist_ok=True)
    pendentes = []
    for num in numeros:
        src = os.path.join(MSCX_DIR, f"hino-{num}.mscx")
        dst = os.path.join(OUT_DIR, f"{num}.musicxml")
        if not os.path.exists(src):
            continue
        if os.path.exists(dst) and os.path.getsize(dst) > 1000:
            continue
        pendentes.append({"in": src, "out": dst})

    if not pendentes:
        print("Nenhum arquivo pendente de conversao.")
        return

    if not os.path.exists(MSCORE_EXE):
        raise FileNotFoundError(f"MuseScore 4 nao encontrado em {MSCORE_EXE}")

    for i in range(0, len(pendentes), batch_size):
        chunk = pendentes[i:i + batch_size]
        job_path = os.path.join(ROOT, "scratch", "mscore_batch_job.json")
        with open(job_path, "w", encoding="utf-8") as f:
            json.dump(chunk, f, ensure_ascii=False, indent=2)
        print(f"Convertendo lote {i + 1}..{i + len(chunk)} de {len(pendentes)} via MuseScore 4...", flush=True)
        subprocess.run([MSCORE_EXE, "-j", job_path], check=True)


def atualizar_catalogo():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    h5 = next((c for c in catalog.get("colecoes", []) if c.get("id") == "hinario5-ccb"), None)
    if not h5:
        raise RuntimeError("Colecao hinario5-ccb nao encontrada no catalog.json")

    atualizados = 0
    for item in h5.get("items", []):
        num = item.get("numero")
        if not num:
            continue
        rel_path = f"xml/colecoes/hinario5-ccb/completo/{num}.musicxml"
        abs_path = os.path.join(ROOT, rel_path)
        if os.path.exists(abs_path) and os.path.getsize(abs_path) > 1000:
            item["arquivoCompleto"] = rel_path
            atualizados += 1

    with open(CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)

    print(f"Catalogo atualizado com sucesso: {atualizados} hinos com arquivoCompleto.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--hinos", nargs="+", type=int, help="Lista de numeros de hinos (ex: 10 119)")
    parser.add_argument("--todos", action="store_true", help="Importa todos os 480 hinos")
    args = parser.parse_args()

    if args.todos:
        numeros = list(range(1, 481))
    elif args.hinos:
        numeros = args.hinos
    else:
        numeros = [10, 119]

    baixados = baixar_mscx(numeros)
    converter_lote(baixados)
    atualizar_catalogo()


if __name__ == "__main__":
    main()
