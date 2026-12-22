// =====================================================================
//  BUSTO de Ascua: retrato grande en pixel art con boca, ojos y gestos
// =====================================================================
const BUSTO_W = 176, BUSTO_H = 190;
// g: { boca:0..5, ojos:0..2, enfado:0..1, cab:inclinación }
function dibujaBusto(P, t, g, forma){
  const R = RAMPAS, S = R.piel, O = COL.borde, W = P.w, res = Math.sin(t*1.9)*1.2, dx = (g.cab || 0)*5, dy = res*0.6 + (g.boca === 3 ? -2 : 0), mv = (L, k)=> L.map((p)=> [p[0] + dx*(k === undefined ? 1 : k), p[1] + dy*(k === undefined ? 1 : k), p[2]]), luz = (x0, y0, w, h, b)=> (x, y)=> b - (x - x0)/w*0.42 - (y - y0)/h*0.5;
  P.limpia();
  // trenza por detrás del hombro
  { let x = 44 + dx, y = 92 + dy; for (let i = 0; i < 9; i++){ const nx = x - 3.2 + Math.sin(t*2 - i*0.55)*1.4 - (i < 3 ? 2.5 : 0), ny = y + 11; P.bola((x + nx)/2, (y + ny)/2, 9.5 - i*0.3, 7.4 - i*0.2, i % 2 ? 0.5 : -0.5, R.pelo, (u, v, n)=> Math.abs(Math.sin(u*5 + v*3)) < 0.22 ? n - 0.35 : n); x = nx; y = ny; } }
  // hombros, peto esmaltado y cuello
  P.forma([[30, 190, 1], [34, 160], [58, 146], [88, 142], [118, 147], [142, 162], [148, 190, 1]].map((p)=> [p[0], p[1] + res, p[2]]), (x, y)=> tono(R.esmalte, 0.55 - (x - 60)/90*0.55 - (y - 146)/60*0.4));
  P.poli([[62, 146 + res], [116, 148 + res], [98, 172 + res], [82, 172 + res]], (x, y)=> tono(S, 0.3 - (x - 80)/60*0.4)); P.trazo([[58, 146 + res], [80, 174 + res], [100, 174 + res], [120, 148 + res]], R.cobre[3], 3, 3, 0, true); P.trazo([[58, 149 + res], [80, 177 + res], [100, 177 + res], [120, 151 + res]], R.cobre[1], 1, 1, 0, true);
  P.poli(mv([[70, 112], [104, 118], [106, 152], [70, 152]], 0.4), (x, y)=> tono(S, 0.22 - (x - 72)/40*0.5 - (y < 130 + dy ? 0.55 : 0)));
  // hombro-caldera a la izquierda, con chimenea y remaches
  P.tramo([22, 150 + res], [10, 118 + res], [[0, 7, 7], [0.8, 7, 7], [0.82, 9, 9], [1, 9, 9]], R.cobre); P.bola(30, 172 + res, 32, 29, 0, R.esmalte, (u, v, n)=> Math.abs(v - 0.3) < 0.05 ? n - 0.9 : v > 0.3 ? tono(R.cobre, n + 0.15 - (Math.abs(Math.sin(u*9)) < 0.18 && Math.abs(v - 0.45) < 0.06 ? 0.9 : 0)) : n + (Math.abs(u + 0.3) < 0.08 && v < -0.3 ? 0.4 : 0));
  { const q = 0.8 + 0.2*Math.sin(t*5), x = 91, y = 184 + res; P.poli([[x, y - 9], [x + 8, y], [x, y + 9], [x - 8, y]], R.cobre[3]); P.poli([[x, y - 6*q], [x + 5*q, y], [x, y + 6*q], [x - 5*q, y]], forma ? COL.fuego2 : COL.fuego); }
  // oreja con aro
  P.bola(53 + dx, 88 + dy, 6.5, 10, -0.15, S, (u, v, n)=> u*u + v*v < 0.35 ? n - 0.55 : n); P.trazo(mv([[50, 98], [47, 103], [51, 107], [55, 103], [53, 98]]), R.cobre[3], 1.6, 1.6);
  // cara a tres cuartos; la mandíbula baja al abrir la boca
  const ap = [0, 2, 5, 9, 2, 0][g.boca], cara = P.forma(mv([[54, 58], [80, 44], [108, 50], [119, 66], [119, 82], [121, 94], [116, 108], [108, 121 + ap*0.7], [96, 128 + ap], [84, 125 + ap*0.8], [66, 112], [56, 94]]), (x, y)=>{ let n = 0.62 - (x - dx - 62)/62*0.32 - (y - dy - 60)/80*0.3; const px = x - dx, py = y - dy; if (px < 64 && py > 78) n -= 0.45*(64 - px)/10; if (py > 108 + (px - 60)*0.2) n -= 0.28; if (Math.hypot((px - 78)/10, (py - 96)/6) < 1 || Math.hypot((px - 113)/6, (py - 95)/6) < 1) n += 0.12; return tono(S, n); });
  // sombra que echa el flequillo
  P.forma(mv([[56, 56], [88, 50], [118, 58], [118, 68], [98, 65], [74, 69], [58, 78]]), (x, y)=> S[1], cara);
  // nariz
  P.trazo(mv([[105, 76], [109, 88], [112, 95], [106, 98]]), S[1], 1.4, 1.4, cara); P.trazo(mv([[106, 80], [109, 91]]), S[4], 1, 1, cara); P.trazo(mv([[102, 98], [105, 99]]), S[0], 1.4, 1, cara);
  // ojos: párpado, iris con brillo y ceja muy expresiva
  const ab = g.ojos === 1 ? 0 : g.ojos === 2 ? 0.72 : 1, en = g.enfado || (g.ojos === 2 ? 1 : 0);
  for (const [x, w] of [[82, 11], [111, 7]]){
    if (!ab){ P.trazo(mv([[x - w, 81], [x, 85], [x + w, 81]]), COL.negro, 2, 1.4, cara); P.trazo(mv([[x - w, 81], [x - w - 2, 79]]), COL.negro, 1.4, 1, cara); }
    else { P.forma(mv([[x - w, 81], [x - w*0.3, 81 - 8*ab], [x + w*0.6, 81 - 7*ab], [x + w, 82], [x + w*0.4, 87], [x - w*0.5, 87]]), COL.blanco, cara); P.trazo(mv([[x - w*0.6, 81 - 5*ab], [x + w*0.6, 81 - 5*ab]]), abgr('#b9b4cc'), 2, 2, cara, true); const m = g.mira || 0, ix = x + 1.5 + m*2 + dx, iy = 80.5 + dy; P.bola(ix, iy, w*0.44, 6.2*Math.max(0.75, ab), 0, forma ? ramp('#a83408', '#ff7a1e', '#ffc24a', '#ffe39a') : ramp('#064a48', '#0f8f86', '#25cdb8', '#a0ffe8'), (u, v)=> v < -0.3 ? -0.5 : v < 0.25 ? 0.2 : 0.95, cara); P.bola(ix, iy, w*0.18, 3, 0, [COL.negro], null, cara); P.pon(ix - 2, iy - 3, COL.blanco, cara); P.pon(ix - 1, iy - 3, COL.blanco, cara); P.pon(ix - 2, iy - 2, COL.blanco, cara);
      P.trazo(mv([[x - w - 3, 79], [x - w, 80.5], [x - w*0.3, 80 - 8*ab], [x + w*0.6, 80 - 7*ab], [x + w + 0.5, 81]]), COL.negro, 2.4, 1.6, cara); P.trazo(mv([[x - w*0.6, 88], [x + w*0.5, 88]]), S[0], 1, 1, cara, true); }
    const izq = x < 100; P.trazo(mv(izq ? [[70, 68 - en*2], [82, 63 + en*3], [96, 67 + en*6]] : [[106, 67 + en*6], [112, 63 + en*3], [119, 66 - en]]), R.pelo[0], izq ? 3.6 : 3.2, 2, cara); }
  // cicatriz de soldadura en la mejilla y pecas
  P.trazo(mv([[64, 94], [78, 99]]), R.cobre[3], 2, 2, cara, true); for (const x of [67, 71, 75]) P.trazo(mv([[x, 92 + (x - 64)*0.35], [x - 1, 98 + (x - 64)*0.35]]), R.cobre[4], 1, 1, cara, true); for (const [x, y] of [[90, 94], [94, 96], [88, 97], [115, 94]]) P.pon(x + dx, y + dy, S[1], cara);
  // boca
  const b = g.boca, bx = 101, by = 110;
  if (b === 0 || b === 5){ P.trazo(mv(b ? [[88, 107], [95, 112], [104, 112], [114, 105]] : [[91, 111], [101, 110], [110, 110]]), S[0], 2, 1.4, cara); if (b) P.trazo(mv([[86, 105], [88, 107]]), S[0], 1.4, 1, cara); P.trazo(mv([[96, 116], [105, 116]]), S[1], 1.4, 1.4, cara, true); }
  else { const w = b === 3 ? 13 : b === 4 ? 12 : b === 2 ? 10 : 8, hh = b === 4 ? 5 : [0, 4, 9, 14][b]; const L = mv([[bx - w, by - 1], [bx - 2, by - 3], [bx + w - 2, by - 1], [bx + w*0.6, by + hh*0.8], [bx, by + hh], [bx - w*0.6, by + hh*0.8]]); P.forma(L, b === 4 ? COL.blanco : COL.boca, cara); if (b === 4){ P.trazo(mv([[bx - w, by + 1], [bx + w - 2, by + 1]]), S[1], 1, 1, cara, true); for (let i = -2; i <= 2; i++) P.trazo(mv([[bx + i*4, by - 2], [bx + i*4, by + 4]]), S[1], 1, 1, cara, true); } else { P.trazo(mv([[bx - w*0.7, by - 1], [bx + w*0.65, by - 1]]), COL.blanco, b > 1 ? 3 : 2, b > 1 ? 3 : 2, cara, true); if (b > 1) P.bola(bx + dx, by + hh - 2.5 + dy, w*0.5, 3, 0, [abgr('#c4505a')], null, cara); } P.trazo(curva(L, true).concat([L[0]]), S[0], 1.4, 1.4, cara, true); }
  // pelo: casquete, sien rapada, cresta de mechones y cinta con lentes
  const gp = P.forma(mv([[50, 84], [44, 66], [48, 42], [68, 28], [96, 28], [116, 42], [121, 60], [104, 54], [82, 55], [64, 64], [56, 86]]), (x, y)=> { const px = x - dx, py = y - dy; if (px < 62 && py > 54) return tono(R.pelo, 0.05 + ((px + py) % 3 === 0 ? 0.35 : -0.1)); return tono(R.pelo, 0.7 - (px - 50)/70*0.5 - (py - 28)/50*0.5 + (Math.sin(px*0.55 + py*0.35) > 0.8 ? 0.3 : 0)); });
  const vi = Math.sin(t*2.2)*0.05, mech = [[56, 40, -2.45, 32, 17, 0.5], [68, 34, -2.05, 38, 18, 0.45], [82, 30, -1.65, 40, 18, 0.45], [97, 31, -1.2, 36, 17, 0.5], [109, 38, -0.75, 30, 15, 0.5], [115, 49, -0.2, 24, 13, 0.6]]; mech.forEach((m, i)=> P.mechon(m[0] + dx, m[1] + dy, m[2] + vi*(1 + i*0.3), m[3], m[4], m[5], R.pelo, i % 2 ? P.grupo() : gp, (i % 3 - 1)*0.12)); void gp;
  P.trazo(mv([[46, 62], [64, 50], [92, 45], [120, 53]]), R.cuero[2], 6, 6, P.grupo()); P.trazo(mv([[46, 60], [64, 48], [92, 43], [120, 51]]), R.cuero[3], 1, 1);
  for (const [x, r] of [[84, 11], [110, 9]]){ P.bola(x + dx, 45 + dy, r, 10.5, 0, R.cobre, (u, v, n)=>{ const d = u*u + v*v; if (d > 0.5) return n; if (d > 0.42) return R.cobre[0]; const k = u + v; return forma ? (k < -0.35 ? COL.fuego2 : k < 0.2 ? COL.fuego : COL.brasa) : R.esmalte[Math.abs(k + 0.35) < 0.14 ? 4 : k < 0 ? 3 : k < 0.5 ? 2 : 1]; }); }
  P.contorno(O, 0.45); void W; return P;
}
