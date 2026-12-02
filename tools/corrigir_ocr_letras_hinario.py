# -*- coding: utf-8 -*-
"""
Corrige automaticamente erros de OCR vindos do repositorio original nas letras (<lyric>)
dos 480 hinos em xml/colecoes/hinario5-ccb/completo/*.musicxml.
"""
import glob
import os
import re

OUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "xml", "colecoes", "hinario5-ccb", "completo"
)

# Substituicoes seguras aplicadas apenas dentro das tags <text ...>...</text> de <lyric>
EXACT_MAP = {
    "to,~ar": "to,_ar",
    "na~_-ao": "na_ao",
    "bre~-a": "bre_a",
    "p~ro": "pro",
    "a~-he": "a_he",
    "do~o~a": "do_a",
    "mç_-e": "me_e",
    "Scus;": "Seus;",
    "Scus,": "Seus,",
    "Scus.": "Seus.",
}

REGEX_RULES = [
    # ãc -> ão (mãc -> mão, nãc -> não, çãc -> ção, Tãc -> Tão)
    (re.compile(r"ãc(?=[,.;:!?\s]|$)"), "ão"),
    # I maiusculo trocado por l minusculo em silabas tipicas do hinario
    (re.compile(r"\bIuz(?=[,.;:!?\s]|$)"), "luz"),
    (re.compile(r"\bIo(?=[,.;:!?\s]|$)"), "lo"),
    (re.compile(r"\bIe(?=[,.;:!?\s]|$)"), "le"),
    (re.compile(r"\bIou(?=[,.;:!?\s]|$)"), "lou"),
    (re.compile(r"\bIes(?=[,.;:!?\s]|$)"), "les"),
    (re.compile(r"\bIor(?=[,.;:!?\s]|$)"), "lor"),
    (re.compile(r"\bIen(?=[,.;:!?\s]|$)"), "len"),
    (re.compile(r"\bIhes(?=[,.;:!?\s]|$)"), "lhes"),
    (re.compile(r"\bIhe(?=[,.;:!?\s]|$)"), "lhe"),
    (re.compile(r"\bIhi(?=[,.;:!?\s]|$)"), "lhi"),
    (re.compile(r"\bIher(?=[,.;:!?\s]|$)"), "lher"),
    (re.compile(r"\bIan(?=[,.;:!?\s]|$)"), "lan"),
    # Glifos SMuFL de elisao -> _
    (re.compile(r"[\uE550-\uE552\u203F]"), "_"),
    # Qualquer til solto de elisao (ex: a~o -> a_o)
    (re.compile(r"~"), "_"),
]

LYRIC_BLOCK_RE = re.compile(r"(<lyric\b[^>]*>[\s\S]*?</lyric>)")
TEXT_TAG_RE = re.compile(r"(<text\b[^>]*>)([^<]*)(</text>)")


def fix_text(txt):
    new_t = txt
    for k, v in EXACT_MAP.items():
        if k in new_t:
            new_t = new_t.replace(k, v)
    for rx, rep in REGEX_RULES:
        new_t = rx.sub(rep, new_t)
    return new_t


def process_file(path):
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()

    changes = 0

    def repl_lyric(m):
        nonlocal changes
        block = m.group(1)

        def repl_text(tm):
            nonlocal changes
            orig = tm.group(2)
            fixed = fix_text(orig)
            if fixed != orig:
                changes += 1
            return tm.group(1) + fixed + tm.group(3)

        return TEXT_TAG_RE.sub(repl_text, block)

    updated = LYRIC_BLOCK_RE.sub(repl_lyric, raw)
    if changes > 0 and updated != raw:
        with open(path, "w", encoding="utf-8") as f:
            f.write(updated)
    return changes


def main():
    files = sorted(glob.glob(os.path.join(OUT_DIR, "*.musicxml")))
    total_files = 0
    total_changes = 0
    for f in files:
        c = process_file(f)
        if c > 0:
            total_files += 1
            total_changes += c
    print(f"OCR corrigido em {total_files} arquivos ({total_changes} silabas ajustadas).")


if __name__ == "__main__":
    main()
