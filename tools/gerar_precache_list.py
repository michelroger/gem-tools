"""Gera assets/js/precache-list.js com a lista de arquivos essenciais
que o service worker guarda na instalacao (uso offline).

Rodar sempre antes de publicar:  python tools/gerar_precache_list.py
"""
import fnmatch
import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'js', 'precache-list.js')

INCLUDE = [
    'index.html',
    'manifest.webmanifest',
    'site.webmanifest',
    'favicon.ico',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'apple-touch-icon.png',
    'android-chrome-192x192.png',
    'android-chrome-512x512.png',
    'icon-192.png',
    'icon-512.png',
    'hinario5-curriculum.json',
    'xml/catalog.json',
    'xml/colecoes/msa/catalogo-msa.json',
    'assets/css/app.css',
    'assets/css/tw-daisy.css',
    'assets/css/mobile-app-theme.css',
    'assets/js/*.js',
    'assets/js/modules/*.js',
    'assets/vendor/*',
    'assets/vendor/fonts/*',
    'imgs/*.png',
    'assets/audio/musikvereinsaal.wav',
    'assets/audio/fem/msa-ta-vocal.wav',
    'assets/audio/fem/msa-ta-vocal-curto.wav',
    'assets/audio/fem/msa-nota-*.wav',
    'assets/audio/masc/msa-ta-vocal.wav',
    'assets/audio/masc/msa-nota-*.wav',
]

EXCLUDE = [
    'assets/js/precache-list.js',
]


def publishable_files():
    out = subprocess.check_output(
        ['git', '-c', 'core.quotepath=off', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
        cwd=ROOT).decode('utf-8')
    files = set()
    for line in out.split('\0'):
        line = line.strip()
        if line and os.path.isfile(os.path.join(ROOT, line)):
            files.add(line.replace('\\', '/'))
    return files


def main():
    files = publishable_files()
    selected = []
    for f in sorted(files):
        if any(fnmatch.fnmatch(f, ex) for ex in EXCLUDE):
            continue
        for pat in INCLUDE:
            if fnmatch.fnmatch(f, pat) and ('/' in pat or '/' not in f):
                selected.append('./' + f)
                break
    total = sum(os.path.getsize(os.path.join(ROOT, p[2:])) for p in selected)
    body = (
        '/* Gerado por tools/gerar_precache_list.py - nao editar manualmente. */\n'
        'self.GEM_PRECACHE_URLS = ' + json.dumps(['./'] + selected, ensure_ascii=False, indent=2) + ';\n'
    )
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(body)
    print('%d arquivos, %.1f MB -> %s' % (len(selected) + 1, total / 1048576.0, os.path.relpath(OUT, ROOT)))


if __name__ == '__main__':
    main()
