"""Baixa bibliotecas, fontes e soundfonts para rodar o GEM Tools 100% offline.

Uso: python tools/baixar_vendor_offline.py
"""
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VENDOR = os.path.join(ROOT, 'assets', 'vendor')
FONTS = os.path.join(VENDOR, 'fonts')
SOUNDFONTS = os.path.join(ROOT, 'assets', 'soundfonts', 'MusyngKite')

UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/124.0 Safari/537.36')

LIBS = {
    'opensheetmusicdisplay.min.js': 'https://cdn.jsdelivr.net/npm/opensheetmusicdisplay@1.9.6/build/opensheetmusicdisplay.min.js',
    'soundfont-player.min.js': 'https://cdn.jsdelivr.net/npm/soundfont-player@0.12.0/dist/soundfont-player.min.js',
    'lucide.min.js': 'https://cdn.jsdelivr.net/npm/lucide@1.8.0/dist/umd/lucide.min.js',
    'firebase-app-compat.js': 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js',
    'firebase-firestore-compat.js': 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js',
}

FONT_CSS = [
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
    'https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800&family=Noto+Music&display=swap',
]

SOUNDFONT_NAMES = [
    'violin', 'viola', 'cello', 'flute', 'clarinet', 'alto_sax', 'oboe', 'bassoon',
    'trumpet', 'french_horn', 'trombone', 'tuba', 'church_organ', 'voice_oohs',
]
SOUNDFONT_BASE = 'https://gleitz.github.io/midi-js-soundfonts/MusyngKite/'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(data)
    print('  ok', os.path.relpath(path, ROOT), len(data) // 1024, 'KB')


def main():
    print('Bibliotecas:')
    for name, url in LIBS.items():
        save(os.path.join(VENDOR, name), get(url))

    print('Fontes:')
    css_out = []
    counter = 0
    for css_url in FONT_CSS:
        css = get(css_url).decode('utf-8')
        # Mantem apenas os blocos latin e latin-ext (portugues)
        blocks = re.split(r'(?=/\*)', css)
        for block in blocks:
            if not block.strip():
                continue
            header = re.match(r'/\*\s*([\w-]+)\s*\*/', block)
            subset = header.group(1) if header else 'latin'
            if subset not in ('latin', 'latin-ext', 'music', 'symbols'):
                continue
            for font_url in re.findall(r'url\((https://[^)]+)\)', block):
                counter += 1
                fam = re.search(r"font-family:\s*'([^']+)'", block)
                fam_slug = (fam.group(1) if fam else 'font').lower().replace(' ', '-')
                local_name = '%s-%s-%d.woff2' % (fam_slug, subset, counter)
                save(os.path.join(FONTS, local_name), get(font_url))
                block = block.replace(font_url, './fonts/' + local_name)
            css_out.append(block)
    save(os.path.join(VENDOR, 'fonts.css'), ''.join(css_out).encode('utf-8'))

    print('Soundfonts:')
    for name in SOUNDFONT_NAMES:
        fname = name + '-mp3.js'
        save(os.path.join(SOUNDFONTS, fname), get(SOUNDFONT_BASE + fname))


if __name__ == '__main__':
    main()
