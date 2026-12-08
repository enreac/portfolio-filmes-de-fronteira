"""Gera index.html a partir de src/ e data/.

Uso (na raiz do repositório):  python3 build/build.py

- src/site.html   molde da página ({{FONTS}}, {{CSS}}, {{COVER}}, {{CONTACT}}, {{JS}})
- src/style.css   estilos
- src/cover.html  seção de capa
- src/contact.html seção de contato
- src/app.js      lógica do site (__FALLBACK__, __TERMS__, __ACCENT__)
- src/terms.json  tradução de termos técnicos (PT e ES)
- src/accent.json cor de destaque de cada filme
- data/*.csv      conteúdo editável (filmes, festivais, tags, textos)

O site lê data/*.csv ao vivo; a cópia embutida (FALLBACK) só entra se a leitura falhar.
"""
import csv
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def csv_rows(name):
    with open(os.path.join(ROOT, 'data', name + '.csv'), encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


FONTS = ''.join([
    "@font-face{font-family:'Liberation Sans';font-style:normal;font-weight:100 500;font-display:swap;src:url(fonts/liberation-0.woff2) format('woff2')}",
    "@font-face{font-family:'Liberation Sans';font-style:normal;font-weight:600 900;font-display:swap;src:url(fonts/liberation-1.woff2) format('woff2')}",
    "@font-face{font-family:'Liberation Sans';font-style:italic;font-weight:100 500;font-display:swap;src:url(fonts/liberation-2.woff2) format('woff2')}",
    "@font-face{font-family:'Liberation Sans';font-style:italic;font-weight:600 900;font-display:swap;src:url(fonts/liberation-3.woff2) format('woff2')}",
])

FALLBACK = {
    'filmes': csv_rows('filmes'),
    'festivais': csv_rows('festivais'),
    'tags': csv_rows('tags'),
    'textos': csv_rows('textos'),
}

JS = (read('src/app.js')
      .replace('__FALLBACK__', json.dumps(FALLBACK, ensure_ascii=False))
      .replace('__TERMS__', json.dumps(json.loads(read('src/terms.json')), ensure_ascii=False))
      .replace('__ACCENT__', json.dumps(json.loads(read('src/accent.json')), ensure_ascii=False)))

html = (read('src/site.html')
        .replace('{{FONTS}}', FONTS)
        .replace('{{CSS}}', read('src/style.css').rstrip('\n'))
        .replace('{{COVER}}', read('src/cover.html').rstrip('\n'))
        .replace('{{CONTACT}}', read('src/contact.html').rstrip('\n'))
        .replace('{{JS}}', JS))

assert '{{' not in html, 'placeholder não substituído'
with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(html)
print('ok', len(html))
