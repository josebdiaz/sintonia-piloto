#!/usr/bin/env python3
"""Revisa que ESTADO.md siga liviano (forma de trabajo 3.0, 30/11).

  python3 tools/revisar-estado.py          # ✓ o ✗ por regla; código 1 si algo falla

Reglas: el §0 «En corto» cabe en 250 palabras y 10 viñetas; «Ahora» del §4 tiene
como mucho 10 filas; los punteros a estado/ existen. Avisa (sin fallar) de filas
del §4 con más de 60 palabras: el detalle va en su documento dueño.
"""
import os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOPE_PALABRAS, TOPE_VINETAS, TOPE_AHORA, AVISO_FILA = 250, 10, 10, 60


def main():
    es = open(os.path.join(RAIZ, 'ESTADO.md'), encoding='utf-8').read()
    mal, avisos = [], []
    s0 = re.search(r'^## 0\..*?\n(.*?)(?=^## 1\.)', es, re.M | re.S)
    if not s0:
        mal.append('No encuentro el §0 «En corto»')
    else:
        vin = [l for l in s0.group(1).splitlines() if l.startswith('- ')]
        pal = sum(len(l.split()) for l in vin)
        if pal > TOPE_PALABRAS:
            mal.append('§0 tiene %d palabras (tope %d): mueve el detalle a estado/' % (pal, TOPE_PALABRAS))
        if len(vin) > TOPE_VINETAS:
            mal.append('§0 tiene %d viñetas (tope %d)' % (len(vin), TOPE_VINETAS))
    ahora = re.search(r'^### Ahora.*?\n(.*?)(?=^##)', es, re.M | re.S)
    if not ahora:
        mal.append('El §4 no tiene el tramo «### Ahora»')
    else:
        n = sum(1 for l in ahora.group(1).splitlines() if re.match(r'\|\s*\d+\s*\|', l))
        if n > TOPE_AHORA:
            mal.append('«Ahora» tiene %d filas (tope %d): pasa lo que no es de esta semana a «Siguiente»' % (n, TOPE_AHORA))
    s4 = re.search(r'^## 4\. Pendientes.*?\n(.*?)(?=^## )', es, re.M | re.S)
    for l in (s4.group(1).splitlines() if s4 else []):
        c = [x.strip() for x in l.strip().strip('|').split('|')]
        if len(c) >= 4 and c[0].isdigit() and len(c[1].split()) > AVISO_FILA:
            avisos.append(c[0])
    for ruta in sorted(set(re.findall(r'`(estado/[\w./-]+\.md)', es))):
        if not os.path.exists(os.path.join(RAIZ, ruta)):
            mal.append('Puntero roto en ESTADO.md: ' + ruta)
    for x in mal:
        print('✗', x)
    if avisos:
        print('⚠ Filas del §4 con más de %d palabras (acórtalas cuando las toques): %s' % (AVISO_FILA, ', '.join(avisos)))
    print('✓ Estado liviano' if not mal else '%d problema(s) en ESTADO.md' % len(mal))
    sys.exit(1 if mal else 0)


if __name__ == '__main__':
    main()
