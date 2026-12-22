// =====================================================================
//  MODO 2D: escenarios laterales en pixel art con paralaje
//  Mismas reglas que en 3D, pero en una franja de suelo y con cámara plana
// =====================================================================
const TX2 = 1.6, SENO2 = Math.sin(0.4), FILA2 = TX2/SENO2;      // unidades por píxel (pared) y por fila de suelo
const es2D = ()=> !!(mapa && mapa.d2);
const luz2D = { moj:0, lluvia:0, nieD:[1e6, 0.0001], calle:[0.1, 0.1, 0.1], cen:[0, 0, 0], hor:[0, 0, 0], luzF:[0, 0, 0], semilla:1, d2:true };
MAPAS.push(
  Object.assign({}, luz2D, { id:'ciudad2d', nombre:'CALLE MAYOR', sub:'Barrio tranquilo, por ahora', noche:0, sol:[0.4, 0.5, 0.78], solC:[2.5, 2.3, 1.95], cie:[0.66, 0.76, 0.95], sue:[0.46, 0.42, 0.38], nie:[0.6, 0.75, 0.92], tinte:[1.02, 1, 0.98], exp:0.86, brillo:1.15, em:0 }),
  Object.assign({}, luz2D, { id:'nave2d', nombre:'NAVE ERRANTE', sub:'Cubierta de una nave sin estrella', noche:0.7, sol:[-0.35, 0.55, 0.76], solC:[1.15, 1.35, 1.7], cie:[0.42, 0.6, 0.72], sue:[0.5, 0.33, 0.2], nie:[0.1, 0.2, 0.25], tinte:[0.98, 1, 1.05], exp:1.02, brillo:1.05, em:1.5 }));
const MAPA_PAR = { 0:4, 1:5, 2:4, 3:5, 4:2, 5:3 };              // equivalencia al cambiar de vista
const mapasVista = ()=> MAPAS.map((m, i)=> i).filter((i)=> !!MAPAS[i].d2 === (AJ.vista === '2d'));

// ---------- pinceles ----------
function pincel(w, h, sem){
  const [c, g] = lienzo(w, h), R = mulberry32(sem || 7), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const o = { c, g, w, h, R, r(x, y, a, b, col){ g.fillStyle = col; x = Math.round(x); g.fillRect(x, Math.round(y), Math.round(a), Math.round(b)); if (x + a > w) g.fillRect(x - w, Math.round(y), Math.round(a), Math.round(b)); if (x < 0) g.fillRect(x + w, Math.round(y), Math.round(a), Math.round(b)); return o; },
    // degradado vertical tramado entre varios colores
    grad(x, y, a, b, L){ for (let j = 0; j < b; j++){ const u = j/b*(L.length - 1), k = Math.min(L.length - 2, u | 0), f = u - k; for (let i = 0; i < a; i++){ g.fillStyle = f*16 > B[(j & 3)*4 + (i & 3)] + 0.5 ? L[k + 1] : L[k]; g.fillRect(x + i, y + j, 1, 1); } } return o; },
    disco(x, y, r, col, ry){ ry = ry || r; for (let j = -Math.round(ry); j <= ry; j++){ const a = Math.round(r*Math.sqrt(Math.max(0, 1 - (j/ry)**2))); if (a > 0) o.r(x - a, y + j, a*2, 1, col); } return o; },
    trama(x, y, a, b, col, k){ for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (B[(j & 3)*4 + (i & 3)] < k*16) o.r(x + i, y + j, 1, 1, col); return o; },
    linea(x0, y0, x1, y1, col, gr){ const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) o.r(x0 + (x1 - x0)*i/n, y0 + (y1 - y0)*i/n, gr || 1, gr || 1, col); return o; } };
  return o;
}
// ---------- CIUDAD ----------
function capasCiudad(){
  const cielo = pincel(480, 330, 3); cielo.grad(0, 0, 480, 330, ['#2f7fd0', '#4b9be2', '#79bdf0', '#aeddf8', '#dff3fb', '#fdf6e0']);
  cielo.disco(372, 74, 19, '#fff3b8').disco(372, 74, 15, '#fffdf0');
  const nube = (x, y, s)=>{ for (const [dx, dy, r] of [[0, 0, 13], [16, -7, 16], [36, -3, 14], [54, 2, 10], [-15, 4, 9]]) cielo.disco(x + dx*s, y + dy*s + 2, r*s, '#bcd9ee', r*s*0.72); for (const [dx, dy, r] of [[0, -1, 12], [16, -9, 15], [36, -5, 13], [54, 0, 9], [-15, 2, 8]]) cielo.disco(x + dx*s, y + dy*s, r*s, '#ffffff', r*s*0.66); cielo.r(x - 22*s, y + 7*s, 88*s, 2, '#a5c8e4'); };
  nube(60, 90, 1.1); nube(210, 52, 0.8); nube(290, 148, 1.25); nube(430, 176, 0.9); nube(130, 190, 0.8);
  const torres = (w, h, sem, C, n, a, b, vent)=>{ const q = pincel(w, h, sem), R = q.R; let x = 0; for (let i = 0; i < n; i++){ const an = i === n - 1 ? w - x : Math.round(w/n*(0.75 + R()*0.5)), al = Math.round(a + R()*b), y = h - al, t = C[(R()*C.length) | 0]; q.r(x, y, an, al, t[0]).r(x, y, 3, al, t[1]).r(x + an - 5, y, 5, al, t[2]).r(x, y, an, 2, t[1]); const e = R(); if (e < 0.35) q.r(x + an/2 - 1, y - 18, 2, 18, t[2]).r(x + an/2 - 1, y - 19, 2, 2, '#e8553a'); else if (e < 0.65) q.r(x + 6, y - 7, an - 14, 7, t[0]).r(x + 6, y - 7, 2, 7, t[1]); else if (e < 0.8) q.r(x + 5, y - 5, 10, 5, t[2]).r(x + 20, y - 8, 8, 8, t[0]);
      for (let j = y + 7; j < h - 4; j += vent[1]) for (let k = x + 7; k < x + an - 9; k += vent[0]) q.r(k, j, vent[2], vent[3], R() < 0.16 ? t[4] : t[3]); x += an; } return q; };
  const lejos = torres(480, 210, 11, [['#8fb7d8', '#a6cbe6', '#7da7cb', '#7ba3c6', '#c4e2f4'], ['#9cc0dc', '#b2d3ea', '#89b0cf', '#86acca', '#cfe8f6']], 13, 80, 110, [6, 8, 3, 4]);
  const medio = torres(640, 230, 23, [['#5f86ab', '#7ba2c4', '#4c7095', '#45688c', '#a8cfe6'], ['#7a7f9e', '#979cb8', '#636887', '#5b6080', '#c9d3ea'], ['#5d9097', '#7bafb3', '#497980', '#426f76', '#aadfe0']], 11, 100, 100, [9, 12, 5, 7]);
  // hilera de tiendas en primer plano de la pared
  const f = pincel(960, 250, 5), R = f.R, H = 250;
  const casas = [[0, 150, 178, '#b5553f', '#cf7356', '#8c3b2e', 'ladrillo', '#2f8f7a', 'PAN'], [150, 172, 150, '#e6c48a', '#f6dcaa', '#c49b60', 'liso', '#c7443a', 'CAFE'], [322, 140, 214, '#6f8fae', '#90b0cc', '#54718f', 'vidrio', '#3b5b86', 'BANCO'], [462, 168, 164, '#a9c7a0', '#c6dfbb', '#83a47c', 'liso', '#d98a2c', 'FRUTA'], [630, 150, 196, '#93566a', '#b17387', '#713e50', 'ladrillo', '#4a4fa0', 'CINE'], [780, 180, 142, '#dfe0dc', '#f6f6f0', '#b7bab8', 'liso', '#2c7fb0', 'LIBROS']];
  const letra = { A:'757', B:'656', C:'747', D:'656' }; void letra;
  const rotulo = (t, x, y, col)=>{ const F = { A:[2, 5, 7, 5, 5], B:[6, 5, 6, 5, 6], C:[7, 4, 4, 4, 7], E:[7, 4, 6, 4, 7], F:[7, 4, 6, 4, 4], I:[7, 2, 2, 2, 7], L:[4, 4, 4, 4, 7], N:[7, 5, 5, 5, 5], O:[7, 5, 5, 5, 7], P:[7, 5, 7, 4, 4], R:[6, 5, 6, 5, 5], S:[7, 4, 7, 1, 7], T:[7, 2, 2, 2, 2], U:[5, 5, 5, 5, 7] }; [...t].forEach((c, i)=> (F[c] || []).forEach((b, j)=>{ for (let k = 0; k < 3; k++) if (b & 4 >> k) f.r(x + i*8 + k*2, y + j*2, 2, 2, col); })); };
  for (const [x, w, h, c, cl, os, tipo, tol, txt] of casas){ const y = H - h; f.r(x, y, w, h, c); if (tipo === 'ladrillo') for (let j = y + 8; j < H - 58; j += 4) for (let i = (j >> 2) % 2*4; i < w; i += 8) if (R() < 0.75) f.r(x + i, j, 7, 3, R() < 0.2 ? os : R() < 0.35 ? cl : c).r(x + i, j + 3, 8, 1, os);
    f.r(x, y, 3, h, cl).r(x + w - 4, y, 4, h, os).r(x - 1, y - 5, w + 2, 6, cl).r(x - 1, y + 1, w + 2, 2, os).r(x - 1, y - 6, w + 2, 1, '#fffbe8');
    for (let j = y + 14; j < H - 84; j += 36){ const n = Math.floor((w - 14)/30), p = (w - n*30)/2; for (let k = 0; k < n; k++){ const a = Math.round(x + p + k*30 + 6), an = tipo === 'vidrio' ? 24 : 17, b = 23; f.r(a - 2, j - 2, an + 4, b + 4, os).r(a - 2, j + b, an + 4, 3, cl).grad(a, j, an, b, ['#335a86', '#5f97bf', '#9fd0e4']); f.r(a + an/2 - 1, j, 1, b, cl).r(a, j + 10, an, 1, cl).linea(a + 2, j + 8, a + 7, j + 3, '#d9f2fa'); if (R() < 0.45 && tipo !== 'vidrio') f.r(a, j, an, 6 + R()*7, R() < 0.5 ? '#f3e7cc' : '#d7715a'); if (R() < 0.3 && tipo !== 'vidrio') for (let q = 0; q < an; q += 3) f.r(a + q, j + b - 3 - (q % 2), 3, 4, q % 6 ? '#3f8f4a' : '#e85d6a'); } }
    // planta baja: escaparate, puerta, toldo y rótulo
    const b0 = H - 62; f.r(x, b0, w, 62, os).r(x, b0 - 14, w, 15, tol).r(x, b0 - 14, w, 1, '#ffffff'); rotulo(txt, Math.round(x + w/2 - txt.length*4), b0 - 12, '#fff6d8');
    const pu = x + (R() < 0.5 ? 12 : w - 42); f.r(pu, H - 48, 30, 48, '#3a2a28').grad(pu + 3, H - 45, 24, 36, ['#4d7ea0', '#a9d6e2']).r(pu + 14, H - 45, 2, 45, '#3a2a28').r(pu + 11, H - 22, 2, 6, '#f2c84a');
    const vx = pu < x + w/2 ? pu + 38 : x + 10, vw = w - 58; f.r(vx, H - 46, vw, 36, '#2a2226').grad(vx + 2, H - 44, vw - 4, 32, ['#ffe9b0', '#ffd98a', '#d99b58']); for (let q = vx + 6; q < vx + vw - 10; q += 11){ const al = 6 + R()*9; f.r(q, H - 12 - al, 8, al, ['#c7443a', '#3b7fb0', '#4f9a57', '#e9b23c', '#7d4f94'][(R()*5) | 0]).r(q, H - 12 - al, 8, 2, '#fff1cf'); } f.r(vx, H - 12, vw, 3, '#4a3834').linea(vx + 6, H - 20, vx + 26, H - 40, 'rgba(255,255,255,.5)', 2);
    for (let q = 0; q < w; q += 8) f.r(x + q, b0 + 1, 8, 9, (q >> 3) % 2 ? '#fbf3df' : tol).r(x + q + 1, b0 + 10, 6, 2, (q >> 3) % 2 ? '#d8ccb4' : os); f.r(x, H - 3, w, 3, '#5b5a63'); }
  // farolas y árboles delante de las fachadas
  for (const x of [146, 456, 776]){ f.r(x, H - 96, 3, 96, '#2c3440').r(x, H - 96, 1, 96, '#56647a').r(x - 3, H - 6, 9, 6, '#2c3440').r(x - 9, H - 98, 20, 3, '#2c3440').disco(x - 9, H - 91, 4, '#fff2b0').disco(x + 11, H - 91, 4, '#fff2b0'); }
  for (const x of [300, 612, 924]){ f.r(x - 3, H - 46, 6, 46, '#6b4630').r(x - 3, H - 46, 2, 46, '#8d6143'); for (const [a, b, r, col] of [[0, -60, 24, '#2f7a3e'], [-14, -50, 16, '#2f7a3e'], [15, -52, 17, '#2f7a3e'], [-3, -65, 20, '#45993f'], [-14, -56, 11, '#45993f'], [12, -60, 12, '#45993f'], [-8, -72, 11, '#7cc455'], [8, -67, 7, '#7cc455']]) f.disco(x + a, H + b, r, col); f.r(x - 10, H - 5, 20, 5, '#8a8d94').r(x - 10, H - 5, 20, 1, '#b9bdc4'); }
  // suelo: acera, bordillo, calzada, acera de este lado
  const s = pincel(480, 190, 9), Y = (u)=> Math.round(u/FILA2), a1 = Y(40), c1 = Y(214); s.r(0, 0, 480, a1, '#b9b6ae'); for (let j = 0; j < a1; j += 5) for (let i = (j/5 % 2)*12; i < 480; i += 24) s.r(i, j, 24, 5, s.R() < 0.3 ? '#c4c1b8' : '#b5b2aa').r(i, j, 1, 5, '#97948e').r(i, j + 4, 24, 1, '#97948e'); s.r(0, 0, 480, 1, '#77757a').r(0, a1 - 1, 480, 2, '#dcdad2').r(0, a1 + 1, 480, 2, '#6d6c72');
  s.r(0, a1 + 3, 480, c1 - a1 - 3, '#5a5c66'); for (let i = 0; i < 1300; i++) s.r(s.R()*480, a1 + 4 + s.R()*(c1 - a1 - 6), 1 + s.R()*3, 1, s.R() < 0.5 ? '#646772' : '#51535c'); const md = Y(122); for (let i = 0; i < 480; i += 60) s.r(i + 10, md, 34, 2, '#f1e7c4').r(i + 10, md + 2, 34, 1, '#45474f'); for (const [x, y] of [[80, 24], [260, 38], [400, 20]]) s.linea(x, y, x + 14, y + 4, '#43454e').linea(x + 14, y + 4, x + 23, y + 2, '#43454e'); s.disco(196, a1 + 13, 9, '#42444c', 3).disco(196, a1 + 13, 7, '#6b6e78', 2);
  for (let j = a1 + 5; j < c1 - 3; j += 7) s.r(330, j, 44, 4, '#e9e6da'); s.r(0, c1 - 1, 480, 2, '#6d6c72').r(0, c1 + 1, 480, 2, '#dcdad2').r(0, c1 + 3, 480, 190, '#a9a69f'); for (let j = c1 + 3; j < 190; j += 6) for (let i = (j % 4)*8; i < 480; i += 30) s.r(i, j, 1, 6, '#8f8c87').r(i, j + 5, 30, 1, '#8f8c87');
  return { capas:[[cielo, 0.06, -20, 1], [lejos, 0.22, -14, 0], [medio, 0.45, -10, 0], [f, 1, 0, 0]], suelo:s };
}
// ---------- NAVE (diseño propio: casco de concha, costillas verdes y savia ámbar) ----------
function capasNave(){
  const e = pincel(480, 330, 17), R = e.R; e.grad(0, 0, 480, 330, ['#070a1c', '#0b1230', '#141a46', '#2a1f5a', '#4a2a68', '#2a1f5a']); for (let i = 0; i < 260; i++){ const x = R()*480, y = R()*320, k = R(); e.r(x, y, 1, 1, k < 0.6 ? '#6f7fb8' : k < 0.9 ? '#cfdcff' : '#fff3cf'); if (k > 0.96) e.r(x - 1, y, 3, 1, '#cfdcff').r(x, y - 1, 1, 3, '#cfdcff'); }
  for (let i = 0; i < 26; i++) e.trama(R()*440, 90 + R()*130, 40 + R()*50, 6 + R()*8, i % 2 ? '#7b3f8c' : '#2f5c8f', 0.25);
  e.disco(330, 190, 56, '#1f5c66').disco(324, 184, 51, '#2f8a86').disco(315, 175, 41, '#5cc0a4').disco(306, 166, 24, '#a8ecc4'); for (const [y, l] of [[170, 80], [186, 100], [204, 92], [221, 60]]) e.trama(330 - l/2, y, l, 5, '#1f5c66', 0.45); for (let a = 0; a < 720; a++){ const t = a/720*TAU, x = 330 + Math.cos(t)*94, y = 192 + Math.sin(t)*17 - Math.cos(t)*14; if (Math.sin(t) > -0.12 || Math.abs(Math.cos(t)) > 0.62) e.r(x, y, 2, 1, '#ffd9a0').r(x, y + 2, 2, 1, '#c98a5a'); }
  // agujas de la propia nave al otro lado de los ventanales
  const m = pincel(560, 210, 29); for (let i = 0; i < 9; i++){ const x = i*62 + 10, al = 60 + m.R()*110, an = 17 + m.R()*13; for (let j = 0; j < al; j++){ const u = j/al, w = an*Math.sqrt(u)*(1 + 0.12*Math.sin(u*22)); m.r(x + 20 - w, 210 - al + j, w*2, 1, '#16323f').r(x + 20 - w, 210 - al + j, Math.max(1, w*0.35), 1, '#28586a').r(x + 20 + w*0.6, 210 - al + j, w*0.4, 1, '#0d222d'); } for (let j = 210 - al + 26; j < 200; j += 13) m.r(x + 18, j, 4, 5, '#ffb347').r(x + 18, j, 4, 2, '#ffe6a6'); }
  // pared: ventanales ovalados entre costillas, conductos ámbar y vainas luminosas
  const f = pincel(800, 330, 31), H = 330, q = f.R; f.grad(0, 0, 800, H, ['#0a1a20', '#0f2a32', '#174049', '#1c4c54', '#16383f']);
  for (let i = 0; i < 520; i++){ const x = q()*800, y = q()*300, r = 5 + q()*8; f.linea(x - r, y, x, y - r*0.5, '#235c63').linea(x, y - r*0.5, x + r, y, '#0f2b33'); }
  for (let k = 0; k < 4; k++){ const x = k*200 + 100; for (const [r, ry, col] of [[74, 98, '#0a171c'], [70, 94, '#3c8a86'], [67, 91, '#6fc7b2'], [64, 88, '#1c4c54'], [60, 84, '#0a171c']]) f.disco(x, 176, r, col, ry);
    const g = f.g; g.globalCompositeOperation = 'destination-out'; f.disco(x, 176, 57, '#000', 81); g.globalCompositeOperation = 'source-over'; for (const d of [-1, 1]) for (let j = -80; j <= 80; j++){ const u = j/81, a = 57*Math.sqrt(1 - u*u)*0.42; f.r(x + d*a - 1, 176 + j, 3, 1, '#0f2b33').r(x + d*a - 1, 176 + j, 1, 1, '#4fa59a'); } f.r(x - 57, 174, 114, 4, '#0f2b33').r(x - 57, 174, 114, 1, '#4fa59a'); f.disco(x, 78, 9, '#7a4418').disco(x, 78, 7, '#ff9d2e').disco(x - 1, 77, 4, '#ffe29a'); }
  for (let k = 0; k < 4; k++){ const x = k*200; for (let j = 0; j < H; j++){ const u = j/H, w = 15 + 11*Math.abs(u - 0.45)*2.2 + (j % 26 < 3 ? 3 : 0); f.r(x - w, j, w*2, 1, j % 26 < 3 ? '#0c2229' : '#2c6b6c').r(x - w, j, w*0.5, 1, j % 26 < 3 ? '#174049' : '#66b5a4').r(x + w*0.45, j, w*0.55, 1, '#143a41'); f.r(x - 3 + Math.sin(j*0.09)*2, j, 6, 1, '#7a3a10').r(x - 2 + Math.sin(j*0.09)*2, j, 3, 1, (j >> 3) % 3 ? '#ff9d2e' : '#ffdf8e'); } for (const d of [-1, 1]) for (let j = 0; j < 3; j++) f.disco(x + d*36, H - 40 - j*17, 7, '#0c2229', 8).disco(x + d*36, H - 40 - j*17, 5, '#2fd0b0', 6).disco(x + d*36 - 1, H - 42 - j*17, 2, '#d6fff0'); }
  f.r(0, H - 22, 800, 22, '#0f2b33').r(0, H - 22, 800, 2, '#5cb0a0').r(0, H - 20, 800, 1, '#2c6b6c'); for (let x = 0; x < 800; x += 20) f.r(x + 2, H - 15, 15, 9, '#174049').r(x + 2, H - 15, 15, 1, '#2c6b6c').r(x + 7, H - 12, 5, 3, x % 60 ? '#ff9d2e' : '#ffe29a'); for (let i = 0; i < 26; i++){ const x = q()*800, l = 14 + q()*40; f.r(x, 0, 2, l, '#0a171c').disco(x + 1, l, 3, i % 3 ? '#7a3a10' : '#ff9d2e'); }
  // suelo de placas hexagonales con savia entre las juntas
  const s = pincel(480, 190, 37); s.r(0, 0, 480, 190, '#1d444c'); const ax = 32, by = 9; for (let j = 0; j < 23; j++) for (let i = 0; i < 15; i++){ const x = i*ax + (j % 2)*ax/2, y = j*by, k = s.R(), col = k < 0.15 ? '#2f6e70' : k < 0.5 ? '#265b60' : '#21515a'; for (let r = 0; r < 11; r++){ const w = r < 3 ? 8 + r*3 : r > 7 ? 8 + (10 - r)*3 : 15; s.r(x + ax/2 - w, y + r, w*2, 1, col); } s.r(x + ax/2 - 8, y, 16, 1, '#4c9a90').r(x + ax/2 - 15, y + 3, 1, 5, '#3b827e').r(x + ax/2 - 8, y + 10, 16, 1, '#123039'); if (k > 0.9) s.r(x + ax/2 - 4, y + 4, 8, 3, '#7a3a10').r(x + ax/2 - 3, y + 4, 6, 2, '#ff9d2e'); }
  s.r(0, 0, 480, 2, '#0a171c'); for (const y of [Y2(16), Y2(210)]){ s.r(0, y, 480, 4, '#0c2229').r(0, y + 1, 480, 2, '#b85c18'); for (let x = 0; x < 480; x += 14) s.r(x, y + 1, 8, 1, '#ffd27a'); }
  return { capas:[[e, 0.03, -10, 1], [m, 0.3, 0, 0], [f, 1, 0, 0]], suelo:s };
}
const Y2 = (u)=> Math.round(u/FILA2);
const HECHO2 = {};
function arte2D(id){ return HECHO2[id] || (HECHO2[id] = id === 'nave2d' ? capasNave() : capasCiudad()); }
// miniatura para la pantalla de selección, hecha con las mismas capas
for (const m of MAPAS) if (m.d2){ const [c, g] = lienzo(384, 216), A = arte2D(m.id); g.imageSmoothingEnabled = false; for (const [p] of A.capas) for (let x = 0; x < 384; x += p.w) g.drawImage(p.c, x, 178 - p.h); g.drawImage(A.suelo.c, 0, 178); IMG_SRC['mapa_' + m.id] = c.toDataURL('image/png'); }

// ---------- motor ----------
const M3 = { w:MUNDO.w, h:MUNDO.h, x:BLOQUE*2.5, y:BLOQUE*2 };
function prepara2D(){
  MUNDO.w = 1700; MUNDO.h = 184; CENTRO.x = 850; CENTRO.y = 104; MUN.lejos = null; MUN.nx = 9; MUN.ny = 8; pintaMapas();
  for (const k in TX) if (k.startsWith('d2_') && !k.startsWith('d2_' + mapa.id)){ gl.deleteTexture(TX[k]); delete TX[k]; }
  const A = arte2D(mapa.id); A.capas.concat([[A.suelo]]).forEach((q, i)=>{ const k = 'd2_' + mapa.id + i; if (!TX[k]) TX[k] = textura({ lienzo:q[0].c, min:gl.NEAREST, mag:gl.NEAREST }); });
}
function salde2D(){ MUNDO.w = M3.w; MUNDO.h = M3.h; CENTRO.x = M3.x; CENTRO.y = M3.y; }
// píxel nítido con el borde suavizado, repitiendo en horizontal
const NITIDO2 = `ivec2 tm; vec4 tx2(ivec2 p){ p.x = ((p.x % tm.x) + tm.x) % tm.x; p.y = clamp(p.y, 0, tm.y - 1); return texelFetch(uTex, p, 0); }
  vec4 lee(vec2 q){ vec2 w = clamp(fwidth(q), 1e-4, 1.0), f = floor(q - 0.5), r = clamp((q - 0.5 - f - 0.5)/w + 0.5, 0.0, 1.0); ivec2 i = ivec2(f); vec4 a = tx2(i), b = tx2(i + ivec2(1, 0)), c = tx2(i + ivec2(0, 1)), d = tx2(i + 1); a.rgb *= a.a; b.rgb *= b.a; c.rgb *= c.a; d.rgb *= d.a; vec4 o = mix(mix(a, b, r.x), mix(c, d, r.x), r.y); o.rgb /= max(o.a, 1e-3); return o; }`;
function creaProg2D(){
  PR.fondo2 = programa(VS_PANT, G_COMUN + `in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec4 uVis; uniform vec4 uCapa; uniform float uK; uniform float uEm; ` + NITIDO2 + `
    void main(){ tm = textureSize(uTex, 0); vec2 w = mix(uVis.xy, uVis.zw, v); vec2 q = vec2((w.x + uCapa.x)/uCapa.y, float(tm.y) - (w.y - uCapa.z)/uCapa.y); vec4 t = lee(q); if (q.y < 0.0 && uCapa.w < 0.5) t.a = 0.0; vec3 c = lin(t.rgb); float s = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b)); c *= uK*(1.0 + uEm*smoothstep(0.45, 0.75, s)*smoothstep(0.75, 1.0, max(t.r, t.g))); o = vec4(c*t.a, t.a); }`);
  PR.suelo2 = programa(G_COMUN + `out vec3 vP; uniform vec4 uVis; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = vec3(mix(uVis.x, uVis.z, q.x), q.y*2400.0, 0.0); gl_Position = uVP*vec4(vP, 1.0); }`,
    G_COMUN + `in vec3 vP; out vec4 o; uniform sampler2D uTex; uniform vec4 uCapa; uniform float uK; uniform float uEm; ` + NITIDO2 + `
    void main(){ tm = textureSize(uTex, 0); vec4 t = lee(vec2(vP.x/uCapa.y, vP.y/uCapa.z)); vec3 c = lin(t.rgb); float sh = sombra(vP, vec3(0, 0, 1)), s = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b)); float em = uEm*smoothstep(0.45, 0.75, s)*smoothstep(0.75, 1.0, max(t.r, t.g)); o = vec4(c*(uK*mix(0.52, 1.0, sh) + puntos(vP, vec3(0, 0, 1))*0.8 + em), 1.0); }`);
}
function camara2D(tx, ty){                                 // casi ortográfica: lejísimos y con muy poco ángulo
  const fv = cam.fov*(vertical() ? 1.35 : 1), alto = cam.dist*Math.tan(fv/2), ph = 0.4, cp = Math.cos(ph), sp = Math.sin(ph), D = alto/Math.tan(0.03);
  const obj = [cam.x + tx + empX, cam.y + empY, cam.z + ty + alto*(cam.cine ? 0.08 : vertical() ? 0.3 : 0.4)], ojo = [obj[0], obj[1] + cp*D, obj[2] + sp*D], V = M4.mira(ojo, obj, [Math.sin(cam.roll), 0, Math.cos(cam.roll)]);
  const VP = M4.mul(M4.persp(0.06, CW/CH, Math.max(60, D - 2600), D + 3200), V); COM.VPa = COM.VP || VP; COM.VP = VP; COM.IV = M4.inv(VP); COM.cam = [obj[0], obj[1] + cp*cam.dist, obj[2] + sp*cam.dist]; COM.der = [V[0], V[4], V[8]]; COM.arr = [V[1], V[5], V[9]]; COM.obj = obj;
}
function dibuja2D(){
  const corte = (nx, ny)=>{ const a = M4.ap(COM.IV, [nx, ny, -1]).map((v, i, A)=> v/A[3]), b = M4.ap(COM.IV, [nx, ny, 1]).map((v, i, A)=> v/A[3]), t = a[1]/(a[1] - b[1]); return [a[0] + (b[0] - a[0])*t, a[2] + (b[2] - a[2])*t]; }, p = corte(-1, -1), q = corte(1, 1), A = arte2D(mapa.id), k = mapa.brillo*(1 - oscuro*0.8);
  gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vaoVacio);
  usaP(PR.fondo2); const U = PR.fondo2.U; gl.uniform4f(U.uVis, p[0], p[1], q[0], q[1]); gl.uniform1f(U.uK, k); gl.uniform1f(U.uEm, mapa.em);
  A.capas.forEach((c, i)=>{ ponTex(4, TX['d2_' + mapa.id + i]); gl.uniform4f(U.uCapa, cam.x*(c[1] - 1), TX2, c[2], c[3]); gl.drawArrays(gl.TRIANGLES, 0, 3); });
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); usaP(PR.suelo2); const S = PR.suelo2.U; ponTex(4, TX['d2_' + mapa.id + A.capas.length]); gl.uniform4f(S.uVis, p[0] - 300, 0, q[0] + 300, 0); gl.uniform4f(S.uCapa, 0, TX2, FILA2, 0); gl.uniform1f(S.uK, k); gl.uniform1f(S.uEm, mapa.em*0.6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// cambia de 3D a 2D (o al revés) en plena pelea, sin perder la vida ni la energía
function cambiaVistaPelea(){
  telon(()=>{ AJ.vista = es2D() ? '3d' : '2d'; guardaAjustes(); const c0 = [CENTRO.x, CENTRO.y], i = MAPA_PAR[PEL.mapa]; PEL.mapa = SEL.mapa = i; PROG.ultMapa = i; mapa = MAPAS[i]; generaCiudad(); fx = []; proyJ = []; vortices = []; edifVol = []; ondas.length = 0; cam.cine = null; if (choque){ choque = null; $('choque').classList.remove('ver'); }
    const sep = clamp(P2.x - P1.x, -260, 260); [P1, P2].forEach((f, k)=>{ f.x = CENTRO.x + (k ? sep/2 : -sep/2); f.y = CENTRO.y + clamp(f.y - c0[1], -60, 60); f.z = 0; f.vx = f.vy = f.vz = 0; f.agarradoPor = null; f.rastro = []; f.oculto = false; f.armadura = false; f.apunta = null; f.cruzados.clear(); if (!f.ko) ponEst(f, 'quieto'); }); camaraPelea(0, true); reanuda(); });
}
