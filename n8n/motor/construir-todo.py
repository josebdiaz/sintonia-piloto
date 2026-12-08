#!/usr/bin/env python3
"""Regenera todos los JSON del motor E1.5 en el orden correcto (algunos generadores parchan lo que hizo otro).
Uso: python3 n8n/motor/construir-todo.py   ·   Correrlo dos veces seguidas no cambia nada (se revisa con --revisar).
Banco P2 y P3: antes, node n8n/motor/banco-redactar.js y node n8n/motor/prueba-interprete.js (escriben n8n/qa/*.json).
"""
import pathlib, subprocess, sys, hashlib
raiz = pathlib.Path(__file__).resolve().parent
ORDEN = ["construir-interprete.py", "construir.py",                       # SW · Intérprete y E15-00 (que lo llama)
         "construir-w1.py", "construir-w3.py", "construir-agenda.py", "construir-redactar.py",
         "construir-continuidad.py", "construir-pulso.py", "construir-retro.py",   # W2, W4, W5 → rama del pulso → /retro personal
         "construir-pausa.py", "construir-registro.py", "construir-salida-relay.py",  # SW · Enviar: pausa → registro → relay
         "construir-entregado.py",                                       # relay.D4: SW · Entregado (aviso de entrega del relay)
         "construir-reloj.py", "construir-aceptacion.py",                 # SW · Reloj → paso de la aceptación
         "construir-crear-grupo.py",                                     # grp.G1 = B: SW · Crear grupo y su paso en SW · Reloj
         "construir-reloj-auto.py",                                      # opción A (8/12): el reloj se prende y se apaga solo
         "construir-persona.py",
         "construir-evento.py",
         "construir-w0.py"]                                              # pendiente 69 y 49: req_id de /ingreso y plan 1 por el motor (3/12)                                          # /evento y /asistencia: SW · Enviar evento y SW · Respuestas al evento
def huella():
    return {str(p): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((raiz.parent / 'flujos').glob('*.json'))} | \
           {str(raiz.parent / 'E15-00-entrada.json'): hashlib.sha256((raiz.parent / 'E15-00-entrada.json').read_bytes()).hexdigest()}
def correr():
    for g in ORDEN:
        r = subprocess.run([sys.executable, str(raiz / g)], capture_output=True, text=True)
        if r.returncode: print('✗', g, r.stderr[-400:]); sys.exit(1)
if __name__ == '__main__':
    correr(); a = huella()
    if '--revisar' in sys.argv:
        correr(); b = huella()
        cambian = [k for k in a if a[k] != b.get(k)]
        print('✓ dos corridas seguidas dan lo mismo' if not cambian else '✗ cambian al repetir: ' + ', '.join(cambian)); sys.exit(1 if cambian else 0)
    print('✓ %d generadores en orden' % len(ORDEN))
