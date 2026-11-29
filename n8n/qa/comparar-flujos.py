#!/usr/bin/env python3
"""Compara dos versiones de un flujo n8n por contenido (no por formato).
Uso: python3 n8n/qa/comparar-flujos.py viejo.json nuevo.json   (o --git <ruta> para comparar con HEAD)
Dice, por nodo (por nombre), qué campos cambiaron: id, credenciales, dataTableId, parámetros, posición.
"""
import json, subprocess, sys

def carga(arg, git=False):
    if git:
        return json.loads(subprocess.run(['git', 'show', 'HEAD:' + arg], capture_output=True, text=True, check=True).stdout)
    return json.load(open(arg, encoding='utf-8'))

def plano(x, pre=''):
    if isinstance(x, dict):
        for k, v in x.items(): yield from plano(v, pre + '.' + k if pre else k)
    elif isinstance(x, list):
        for i, v in enumerate(x): yield from plano(v, f'{pre}[{i}]')
    else: yield pre, x

def compara(a, b):
    sal = []
    na = {n['name']: n for n in a.get('nodes', [])}; nb = {n['name']: n for n in b.get('nodes', [])}
    for k in sorted(set(na) - set(nb)): sal.append(f'− nodo {k}')
    for k in sorted(set(nb) - set(na)): sal.append(f'+ nodo {k}')
    for k in sorted(set(na) & set(nb)):
        pa, pb = dict(plano(na[k])), dict(plano(nb[k]))
        for c in sorted(set(pa) | set(pb)):
            if pa.get(c, '∅') != pb.get(c, '∅'):
                va, vb = str(pa.get(c, '∅')), str(pb.get(c, '∅'))
                if len(va) > 60 or len(vb) > 60: va, vb = f'({len(va)} car.)', f'({len(vb)} car.)'
                sal.append(f'~ {k} · {c}: {va} → {vb}')
    for c in ('connections', 'settings', 'id', 'name', 'pinData', 'meta', 'active', 'tags'):
        if json.dumps(a.get(c), sort_keys=True) != json.dumps(b.get(c), sort_keys=True): sal.append(f'~ raíz · {c}')
    return sal

if __name__ == '__main__':
    if sys.argv[1] == '--git':
        rutas = sys.argv[2:]; total = 0
        for r in rutas:
            d = compara(carga(r, True), carga(r)); total += len(d)
            print(f'== {r}: ' + ('igual por contenido' if not d else f'{len(d)} diferencias'))
            for l in d: print('  ' + l)
        sys.exit(1 if total else 0)
    d = compara(carga(sys.argv[1]), carga(sys.argv[2]))
    print('\n'.join(d) or 'igual por contenido'); sys.exit(1 if d else 0)
