#!/usr/bin/env python3
"""Une src/ y recursos/ en un solo HTML jugable sin conexión: multiverse-battle.html"""
import base64, json, pathlib, re
D = pathlib.Path(__file__).resolve().parent
b64 = lambda p: base64.b64encode((D/'recursos'/p).read_bytes()).decode()
lee = lambda p: (D/'src'/p).read_text(encoding='utf-8')
css = re.sub(r'%(bc\w+)%', lambda m: 'data:font/woff2;base64,' + b64(m[1] + '.woff2'), lee('estilo.css'))
imgs = {p.stem: 'data:image/webp;base64,' + b64(p.name) for p in sorted((D/'recursos').glob('*.webp'))}
js = 'const IMG_SRC = ' + json.dumps(imgs) + ';\n' + '\n'.join(lee(p.name) for p in sorted((D/'src').glob('*.js')))
html = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Multiverse Battle</title>
<meta name="claude:search" content="Videojuego de lucha para navegador, en español, con escenarios 3D y 2D que se cambian con un botón. Cuatro luchadores pelean en una ciudad destruible, una calle en pixel art o una nave espacial, con combos, paradas, habilidades y transformaciones. Modos arcade, versus contra la CPU, dos jugadores y entrenamiento con tutorial. Se juega con teclado, mando o controles táctiles en el móvil.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#0b0b0f"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<style>
{css}</style></head><body>
{lee('cuerpo.html')}<script>
{js}</script></body></html>
'''
(D/'multiverse-battle.html').write_text(html, encoding='utf-8')
print(round(len(html)/1024), 'KB')
