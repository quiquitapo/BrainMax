// =====================================================================
//  LA CIUDAD EN 3D: manzanas, edificios destruibles, calles y objetos
// =====================================================================
const BLOQUE = 480, CALLE = 124, PAD_LOTE = 24;
const MUNDO = { w: BLOQUE*5, h: BLOQUE*4 };
const EXTRA = 2;                                  // manzanas de decorado alrededor
let edificios = [], arboles = [], farolas = [], coches = [], cosas = [], marcas = [], escombrosFijos = [];
let mapa = null;

// Cada escenario: semilla, sol, cielo, niebla y tono.
const MAPAS = [
  { id:'ocaso', nombre:'AVENIDA DEL OCASO', sub:'Última luz sobre el centro', semilla:1337, moj:0, noche:0.35, lluvia:0,
    sol:[-0.62, 0.34, 0.5], solC:[3.3, 1.75, 0.95], cie:[0.42, 0.47, 0.72], sue:[0.34, 0.24, 0.22], nie:[0.86, 0.47, 0.33], nieD:[900, 0.00052], cen:[0.1, 0.15, 0.36], hor:[1.25, 0.6, 0.32], tinte:[1.05, 0.95, 1.0], exp:0.92, luzF:[255, 178, 92], calle:[0.125, 0.12, 0.135] },
  { id:'neon', nombre:'DISTRITO NEÓN', sub:'Lluvia de medianoche', semilla:4242, moj:1, noche:1, lluvia:1,
    sol:[0.45, 0.3, 0.74], solC:[0.34, 0.46, 0.78], cie:[0.13, 0.19, 0.33], sue:[0.1, 0.09, 0.14], nie:[0.07, 0.12, 0.2], nieD:[800, 0.0006], cen:[0.012, 0.02, 0.05], hor:[0.13, 0.2, 0.31], tinte:[0.9, 1.0, 1.1], exp:1.2, luzF:[255, 196, 130], calle:[0.075, 0.08, 0.095] },
  { id:'dia', nombre:'CENTRO FINANCIERO', sub:'Mediodía despejado', semilla:90210, moj:0, noche:0, lluvia:0,
    sol:[0.42, 0.36, 0.82], solC:[2.9, 2.65, 2.2], cie:[0.62, 0.78, 1.05], sue:[0.42, 0.38, 0.33], nie:[0.6, 0.75, 0.92], nieD:[1100, 0.00042], cen:[0.14, 0.34, 0.75], hor:[0.72, 0.86, 1.0], tinte:[1.02, 1.0, 0.97], exp:0.74, luzF:[0, 0, 0], calle:[0.095, 0.098, 0.105] },
  { id:'grieta', nombre:'ZONA CERO', sub:'El cielo se ha roto', semilla:666, moj:0.35, noche:0.8, lluvia:0, ceniza:1,
    sol:[0.5, -0.42, 0.5], solC:[2.5, 0.72, 0.42], cie:[0.36, 0.17, 0.3], sue:[0.26, 0.12, 0.1], nie:[0.36, 0.1, 0.09], nieD:[700, 0.00072], cen:[0.09, 0.02, 0.07], hor:[0.95, 0.24, 0.12], tinte:[1.1, 0.93, 0.95], exp:1.02, luzF:[255, 120, 70], calle:[0.1, 0.09, 0.095], ruina:0.22 }
];
mapa = MAPAS[0];
const esLluvia = ()=> !!mapa.lluvia;

const TIPOS = {
  ladrillo:{ est:0, cols:[[0.46, 0.2, 0.15], [0.54, 0.28, 0.19], [0.38, 0.19, 0.17], [0.6, 0.38, 0.27]] },
  hormigon:{ est:1, cols:[[0.52, 0.52, 0.53], [0.6, 0.57, 0.52], [0.42, 0.45, 0.49], [0.66, 0.63, 0.58]] },
  cristal: { est:2, cols:[[0.2, 0.36, 0.46], [0.16, 0.26, 0.4], [0.26, 0.4, 0.42], [0.3, 0.32, 0.38]] },
  estuco:  { est:3, cols:[[0.82, 0.68, 0.48], [0.74, 0.5, 0.38], [0.86, 0.8, 0.68], [0.52, 0.62, 0.6], [0.8, 0.58, 0.5]] },
  oficina: { est:4, cols:[[0.72, 0.74, 0.77], [0.34, 0.37, 0.42], [0.62, 0.55, 0.47]] }
};
const PISO = 40, BAJO = 46;
const LETREROS = ['CAFÉ LUNA', 'RAMEN 24H', 'HOTEL ORBE', 'CINE ATLAS', 'BANCO', 'FARMACIA', 'PIZZA', 'ARCADE', 'LIBROS', 'TALLER', 'METRO', 'NOODLES', 'JAZZ', 'VINILOS', 'GIMNASIO', 'FLORES'];
const COL_NEON = ['#ff5a3c', '#38d6ff', '#ffc93c', '#ff4f9a', '#6dff9c', '#ffffff', '#ff8a2a', '#7fb2ff'];

// ---------- constructor de mallas: pos3 uv2 | nrm4 col4 mat4  (32 bytes) ----------
function Malla(){ this.n = 0; this.cap = 1024; this.b = new ArrayBuffer(this.cap*32); this.f = new Float32Array(this.b); this.u = new Uint8Array(this.b); this.i8 = new Int8Array(this.b); }
Malla.prototype.v = function(p, n, u, v, c, m){
  if (this.n >= this.cap){ this.cap *= 2; const b = new ArrayBuffer(this.cap*32); new Uint8Array(b).set(this.u); this.b = b; this.f = new Float32Array(b); this.u = new Uint8Array(b); this.i8 = new Int8Array(b); }
  const i = this.n++, f = i*8, o = i*32;
  this.f[f] = p[0]; this.f[f + 1] = p[1]; this.f[f + 2] = p[2]; this.f[f + 3] = u; this.f[f + 4] = v;
  this.i8[o + 20] = n[0]*127; this.i8[o + 21] = n[1]*127; this.i8[o + 22] = n[2]*127;
  this.u[o + 24] = clamp(c[0], 0, 1)*255; this.u[o + 25] = clamp(c[1], 0, 1)*255; this.u[o + 26] = clamp(c[2], 0, 1)*255; this.u[o + 27] = (c[3] === undefined ? 1 : c[3])*255;
  this.u[o + 28] = m[0]; this.u[o + 29] = m[1] || 0; this.u[o + 30] = m[2] || 0; this.u[o + 31] = m[3] || 0;
};
Malla.prototype.cara = function(a, b, c, d, n, uv, col, m){   // a b c d en sentido antihorario visto desde fuera
  const [u0, v0, u1, v1] = uv;
  this.v(a, n, u0, v0, col, m); this.v(b, n, u1, v0, col, m); this.v(c, n, u1, v1, col, m);
  this.v(a, n, u0, v0, col, m); this.v(c, n, u1, v1, col, m); this.v(d, n, u0, v1, col, m);
};
// caja; caras: cadena con S N E O T(techo) B
Malla.prototype.caja = function(x0, y0, z0, x1, y1, z1, col, m, caras, mT){
  caras = caras || 'SNEOT'; m = m || [5]; const w = x1 - x0, h = y1 - y0;
  if (caras.includes('S')) this.cara([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], [0, z0, w, z1], col, m);
  if (caras.includes('N')) this.cara([x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [0, -1, 0], [0, z0, w, z1], col, m);
  if (caras.includes('E')) this.cara([x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [1, 0, 0], [0, z0, h, z1], col, m);
  if (caras.includes('O')) this.cara([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], [0, z0, h, z1], col, m);
  if (caras.includes('T')) this.cara([x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], [0, 0, 1], [x0, y1, x1, y0], col, mT || m);
  if (caras.includes('B')) this.cara([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], [x0, y0, x1, y1], col, m);
};
Malla.prototype.cil = function(x, y, z0, z1, r0, r1, n, col, m, tapa){
  for (let i = 0; i < n; i++){
    const a = i/n*TAU, b = (i + 1)/n*TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const A = [x + ca*r0, y + sa*r0, z0], B = [x + cb*r0, y + sb*r0, z0], C = [x + cb*r1, y + sb*r1, z1], D = [x + ca*r1, y + sa*r1, z1];
    this.v(A, [ca, sa, 0], 0, z0, col, m); this.v(C, [cb, sb, 0], 1, z1, col, m); this.v(B, [cb, sb, 0], 1, z0, col, m);
    this.v(A, [ca, sa, 0], 0, z0, col, m); this.v(D, [ca, sa, 0], 0, z1, col, m); this.v(C, [cb, sb, 0], 1, z1, col, m);
    if (tapa){ this.v([x, y, z1], [0, 0, 1], 0, 0, col, m); this.v(C, [0, 0, 1], 0, 0, col, m); this.v(D, [0, 0, 1], 0, 0, col, m); }
  }
};
Malla.prototype.bola = function(x, y, z, r, sem, col, m, ach){
  const N = 7, H = 5, R = mulberry32(sem), off = []; for (let i = 0; i < 64; i++) off.push(0.84 + R()*0.3);
  const P = (i, j)=>{ const a = i/N*TAU, b = -Math.PI/2 + j/H*Math.PI, k = r*(j === 0 || j === H ? 1 : off[(i % N) + j*N]); const n = [Math.cos(a)*Math.cos(b), Math.sin(a)*Math.cos(b), Math.sin(b)]; return [[x + n[0]*k, y + n[1]*k, z + n[2]*k*(ach || 0.85)], n]; };
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++){
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    for (const q of [a, c, b, a, d, c]) this.v(q[0], V3.norm(q[1]), 0, q[0][2], col, m);
  }
};
Malla.prototype.sube = function(){
  const vao = gl.createVertexArray(), vb = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(this.b, 0, this.n*32), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 32, 20);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 32, 24);
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, false, 32, 28);
  gl.bindVertexArray(null);
  return { vao, vb, n:this.n };
};
function liberaMalla(m){ if (m){ gl.deleteBuffer(m.vb); gl.deleteVertexArray(m.vao); } }

// materiales: 1 fachada · 2 azotea · 3 escaparate · 4 emisivo · 5 liso · 6 toldo · 7 letrero (atlas) · 8 hojas · 9 cristal de coche
const ATLAS = { c:null, w:1024, fila:64 };
function creaAtlas(){
  const [c, g] = lienzo(1024, 1024); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  LETREROS.forEach((t, i)=>{
    const col = i % 2, fil = i >> 1, x = col*512, y = fil*128;
    g.font = "900 italic 84px 'Barlow Condensed', Impact, sans-serif"; g.fillStyle = '#fff';
    const w = g.measureText(t).width; g.save(); g.translate(x + 256, y + 68); g.scale(Math.min(1.25, 440/w), 1); g.fillText(t, 0, 0); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(x + 12, y + 10, 488, 108);
  });
  return textura({ lienzo:c, mip:true, min:gl.LINEAR_MIPMAP_LINEAR });
}

// ---------- generación ----------
function creaCosa(tipo, x, y, rot, o){ return Object.assign({ tipo, x, y, z:0, rot:rot || 0, inc:0, incA:0, esc:1, col:[1, 1, 1], vivo:true, vx:0, vy:0, vz:0, vr:0 }, o || {}); }
let tiposManzana = [];
function generaCiudad(){
  edificios.forEach((b)=> liberaMalla(b.m)); liberaMalla(MUN.lejos);
  edificios = []; arboles = []; farolas = []; coches = []; cosas = []; marcas = []; escombrosFijos = []; tiposManzana = [];
  if (mapa.d2){ prepara2D(); return; } salde2D();
  const R = mulberry32(mapa.semilla), nx = 5 + EXTRA*2, ny = 4 + EXTRA*2;
  const lejos = new Malla();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
    const bx = (i - EXTRA)*BLOQUE, by = (j - EXTRA)*BLOQUE, dentro = i >= EXTRA && i < nx - EXTRA && j >= EXTRA && j < ny - EXTRA;
    const w = BLOQUE - CALLE - PAD_LOTE*2, h = w, x = bx + CALLE/2 + PAD_LOTE, y = by + CALLE/2 + PAD_LOTE;
    const L = [], t = dentro ? R() : 0.1 + R()*0.9;
    let tipo = 0;
    const centro = i === EXTRA + 2 && j === EXTRA + 1;
    if (centro || t < 0.1){ tipo = 1; parque(x, y, w, h, R); }
    else if (t < 0.3) L.push({ x, y, w, h, cat:'torre' });
    else if (t < 0.46){ const k = Math.round(w/2); L.push({ x, y, w:k - 4, h, cat:'local' }, { x:x + k + 4, y, w:w - k - 4, h, cat:'medio' }); }
    else if (t < 0.68){ const k = Math.round(h*(0.42 + R()*0.14)), g = 26; L.push({ x, y, w, h:k - g/2, cat:'medio' }, { x, y:y + k + g/2, w, h:h - k - g/2, cat:'local' }); }
    else if (t < 0.84){ const k = Math.round(h*0.52), n = 3, cw = Math.round(w/n); L.push({ x, y, w, h:k - 8, cat:'torre' }); for (let q = 0; q < n; q++) L.push({ x:x + q*cw + 3, y:y + k + 8, w:cw - 6, h:h - k - 8, cat:'casa' }); }
    else { const a = Math.round(w*(0.42 + R()*0.16)), b = Math.round(h*(0.42 + R()*0.16)); L.push({ x, y, w:a - 8, h:b - 8, cat:'medio' }, { x:x + a + 8, y, w:w - a - 8, h:b - 8, cat:'medio' }, { x, y:y + b + 8, w:a - 8, h:h - b - 8, cat:'local' }, { x:x + a + 8, y:y + b + 8, w:w - a - 8, h:h - b - 8, cat:'medio' }); }
    tiposManzana.push(tipo);
    for (const l of L){
      const b = nuevoEdificio(l, R, dentro);
      if (dentro){ if (mapa.ruina && R() < mapa.ruina){ b.etapa = 2; b.nace = true; } edificios.push(b); if (b.etapa < 2){ const m = new Malla(); construye(m, b, true); b.m = m.sube(); } else escombra(b); }
      else construye(lejos, b, false);
    }
    // acera: árboles, farolas, bancos, bocas de riego
    const aL = BLOQUE - CALLE, ax = bx + CALLE/2, ay = by + CALLE/2;
    const ceniza = mapa.ceniza;
    for (let k = 0; k < 4; k++){
      const u = (k + 0.5)/4*aL;
      const P = [[ax + u, ay + 11], [ax + u, ay + aL - 11], [ax + 11, ay + u], [ax + aL - 11, ay + u]];
      for (let q = 0; q < 4; q++){
        const r = R(), [px, py] = P[q];
        if (r < 0.36 && dentro) arboles.push(creaCosa(ceniza ? 'seco' : 'arbol', px, py, R()*TAU, { esc:0.8 + R()*0.5, col: mapa.id === 'ocaso' && R() < 0.4 ? [0.72, 0.3, 0.12] : [0.36 + R()*0.14, 0.58 + R()*0.14, 0.26], fase:R()*9 }));
        else if (r < 0.52 && dentro) cosas.push(creaCosa(['banco', 'boca', 'papelera', 'buzon'][(R()*4) | 0], px, py, q < 2 ? 0 : Math.PI/2, { ligera:true }));
      }
    }
    for (const [fx, fy, r] of [[ax + 6, ay + 6, -0.75], [ax + aL - 6, ay + aL - 6, 2.35], [ax + aL/2, ay + 5, -Math.PI/2], [ax + aL/2, ay + aL - 5, Math.PI/2]]) if (i > 0 && j > 0 && i < nx - 1 && j < ny - 1) farolas.push(creaCosa('farola', fx, fy, r, { lejos:!dentro }));
    if (dentro && R() < 0.7) cosas.push(creaCosa('semaforo', ax + aL - 5, ay + 5, Math.PI/2, {}));
    // coches aparcados en los bordillos
    const COLS = [[0.75, 0.12, 0.1], [0.85, 0.85, 0.87], [0.1, 0.11, 0.13], [0.14, 0.28, 0.5], [0.9, 0.6, 0.12], [0.3, 0.4, 0.36], [0.55, 0.57, 0.6]];
    for (let k = 0; k < 3; k++){
      if (R() < (dentro ? 0.5 : 0.3)){ const u = ax + 50 + k*100 + R()*30; coches.push(creaCosa(R() < 0.18 ? 'furgon' : 'coche', u, ay - 15, R() < 0.5 ? 0 : Math.PI, { col:elige2(COLS, R), pesada:true, fijo:!dentro })); }
      if (R() < (dentro ? 0.4 : 0.3)){ const u = ay + 50 + k*100 + R()*30; coches.push(creaCosa(R() < 0.12 ? 'furgon' : 'coche', ax - 15, u, R() < 0.5 ? Math.PI/2 : -Math.PI/2, { col:elige2(COLS, R), pesada:true, fijo:!dentro })); }
    }
  }
  MUN.lejos = lejos.sube();
  MUN.sucio = true; MUN.nx = nx; MUN.ny = ny;
  // el centro del duelo queda despejado
  const cx = BLOQUE*2.5, cy = BLOQUE*2;
  coches = coches.filter((c)=> Math.hypot(c.x - cx, c.y - cy) > 190); cosas = cosas.filter((c)=> Math.hypot(c.x - cx, (c.y - cy)*1.4) > 90);
  pintaMapas();
}
const elige2 = (L, R)=> L[(R()*L.length) | 0];
function parque(x, y, w, h, R){
  for (let k = 0; k < 13; k++){ const a = k/13*TAU + R()*0.3, r = w*(0.34 + R()*0.13); arboles.push(creaCosa(mapa.ceniza ? 'seco' : 'arbol', x + w/2 + Math.cos(a)*r*1.25, y + h/2 + Math.sin(a)*r*1.25, R()*TAU, { esc:1 + R()*0.6, col: mapa.id === 'ocaso' ? [0.66, 0.26 + R()*0.16, 0.1] : [0.32 + R()*0.14, 0.56 + R()*0.14, 0.25], fase:R()*9 })); }
  cosas.push(creaCosa('fuente', x + w/2, y + h/2, 0, { pesada:true, inmovil:true }));
  for (let k = 0; k < 4; k++){ const a = k*Math.PI/2 + 0.4; cosas.push(creaCosa('banco', x + w/2 + Math.cos(a)*82, y + h/2 + Math.sin(a)*82, a + Math.PI/2, { ligera:true })); }
}
function nuevoEdificio(l, R, dentro){
  const s = R(), cat = l.cat;
  const tipo = cat === 'torre' ? (s < 0.5 ? 'cristal' : s < 0.8 ? 'oficina' : 'hormigon') : cat === 'casa' ? (s < 0.6 ? 'estuco' : 'ladrillo') : cat === 'local' ? (s < 0.45 ? 'ladrillo' : s < 0.85 ? 'estuco' : 'hormigon') : (s < 0.45 ? 'ladrillo' : s < 0.7 ? 'hormigon' : s < 0.85 ? 'oficina' : 'estuco');
  let p = cat === 'torre' ? 4 + ((R()*4) | 0) : cat === 'medio' ? 3 + ((R()*2) | 0) : cat === 'local' ? 2 + ((R()*2) | 0) : 1 + ((R()*2) | 0);
  if (!dentro) p += cat === 'torre' ? 5 + ((R()*8) | 0) : 1;
  const T = TIPOS[tipo], b = Object.assign({}, l);
  b.tipo = tipo; b.est = T.est; b.col = elige2(T.cols, R); b.pisos = p; b.alto = BAJO + (p - 1)*PISO + 6; b.fh = b.alto;
  b.sem = (R()*250) | 0; b.hpMax = b.hp = 240 + p*70 + l.w*l.h*0.0024; b.etapa = 0; b.aguj = []; b.caeT = -99; b.flash = 0; b.temb = 0; b.tienda = cat !== 'torre' || R() < 0.4; b.R = (R()*1e6) | 0;
  b.cx = b.x + b.w/2; b.cy = b.y + b.h/2;
  return b;
}
function construye(M, b, det){
  const R = mulberry32(b.R), x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h, H = b.alto, c = b.col, s = b.sem;
  const osc = c.map((v)=> v*0.62), cla = c.map((v)=> Math.min(1, v*1.18 + 0.05));
  // planta baja y cuerpo
  const mB = b.tienda ? [3, s, b.est, 0] : [1, s, b.est, 1], colB = b.tienda ? osc : c;
  M.caja(x0, y0, 0, x1, y1, BAJO, colB, mB, 'SNEO');
  const ret = b.cat === 'torre' && b.pisos > 5 ? 10 : 0, zr = BAJO + Math.floor((b.pisos - 1)*0.6)*PISO;
  if (ret){ M.caja(x0, y0, BAJO, x1, y1, zr, c, [1, s, b.est, 0], 'SNEOT', [2, s, 0, 0]); M.caja(x0 + ret, y0 + ret, zr, x1 - ret, y1 - ret, H, c, [1, s, b.est, 0], 'SNEO'); }
  else M.caja(x0, y0, BAJO, x1, y1, H, c, [1, s, b.est, 0], 'SNEO');
  const tx0 = x0 + ret, ty0 = y0 + ret, tx1 = x1 - ret, ty1 = y1 - ret;
  // cornisas
  const cor = (z, g, h2, col, a0, b0, a1, b1)=> M.caja(a0 - g, b0 - g, z, a1 + g, b1 + g, z + h2, col, [5, s], 'SNEOTB');
  cor(BAJO - 3, 2.5, 4, cla, x0, y0, x1, y1);
  if (b.est === 0 || b.est === 3) cor(H - 7, 3.5, 7, cla, tx0, ty0, tx1, ty1);
  if (ret) cor(zr - 3, 2, 4, cla, x0, y0, x1, y1);
  if (b.est === 0 && b.pisos > 3) cor(BAJO + PISO*2 - 2, 1.6, 2.5, cla, x0, y0, x1, y1);
  // azotea con pretil
  if (b.cat === 'casa'){                             // tejado a cuatro aguas
    const hx = (x0 + x1)/2, tc = R() < 0.5 ? [0.45, 0.17, 0.12] : [0.26, 0.24, 0.28], z = H, zt = H + 26, g = 5;
    const A = [x0 - g, y1 + g, z], B = [x1 + g, y1 + g, z], C = [x1 + g, y0 - g, z], D = [x0 - g, y0 - g, z], E = [hx, y1 - 28, zt], F = [hx, y0 + 28, zt];
    const tri = (a, q, d)=>{ const n = V3.norm(V3.cruz(V3.res(q, a), V3.res(d, a))); for (const p of [a, q, d]) M.v(p, n, p[0], p[1], tc, [2, s, 1, 0]); };
    tri(A, B, E); tri(B, C, F); tri(B, F, E); tri(C, D, F); tri(D, A, E); tri(D, E, F);
  } else {
    const p = 3.5, hp = 9;
    M.caja(tx0, ty0, H - 1, tx1, ty1, H, [0.3, 0.29, 0.28], [2, s, 0, 0], 'T');
    M.caja(tx0, ty1 - p, H, tx1, ty1, H + hp, cla, [5, s]); M.caja(tx0, ty0, H, tx1, ty0 + p, H + hp, cla, [5, s]);
    M.caja(tx0, ty0, H, tx0 + p, ty1, H + hp, cla, [5, s]); M.caja(tx1 - p, ty0, H, tx1, ty1, H + hp, cla, [5, s]);
    const w = tx1 - tx0, h = ty1 - ty0, px = (m)=> tx0 + 12 + R()*Math.max(1, w - 24 - m), py = (m)=> ty0 + 12 + R()*Math.max(1, h - 24 - m);
    const casX = px(34), casY = py(26); M.caja(casX, casY, H, casX + 34, casY + 26, H + 24, cla, [5, s]);
    M.caja(casX + 10, casY + 26, H, casX + 24, casY + 26.5, H + 18, [0.2, 0.2, 0.22], [5, s], 'S');
    for (let i = 0; i < 2 + (w > 150 ? 3 : 0); i++){ const ax = px(18), ay = py(14); M.caja(ax, ay, H + 2, ax + 18, ay + 14, H + 13, [0.62, 0.64, 0.66], [5, s]); M.cil(ax + 9, ay + 7, H + 13, H + 14, 5.5, 5.5, 8, [0.22, 0.23, 0.25], [5, s], true); }
    if (R() < 0.5 && b.est !== 2){ const ax = px(26) + 13, ay = py(26) + 13; for (const [qx, qy] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) M.caja(ax + qx - 1, ay + qy - 1, H, ax + qx + 1, ay + qy + 1, H + 16, [0.2, 0.18, 0.17], [5, s]); M.cil(ax, ay, H + 16, H + 38, 13, 13, 10, [0.42, 0.28, 0.19], [5, s]); M.cil(ax, ay, H + 38, H + 47, 14, 1, 10, [0.25, 0.2, 0.18], [5, s]); }
    if (b.cat === 'torre'){ const ax = px(4), ay = py(4); M.cil(ax, ay, H, H + 70, 1.6, 0.5, 5, [0.5, 0.5, 0.52], [5, s]); M.caja(ax - 1.8, ay - 1.8, H + 68, ax + 1.8, ay + 1.8, H + 72, [1, 0.12, 0.08], [4, s, 1, 0]); }
    if (det && b.cat !== 'torre' && R() < 0.34 || !det && R() < 0.2){                      // valla luminosa en la azotea
      const q = (R()*16) | 0, n = hexRgb(elige2(COL_NEON, R)), bw = Math.min(110, w*0.7), bx = tx0 + w/2 - bw/2, by = ty1 - 12, u0 = (q % 2)*0.5, v0 = (q >> 1)*0.125;
      for (const k of [0.15, 0.85]) M.caja(bx + bw*k - 1.5, by - 3, H, bx + bw*k + 1.5, by, H + 16, [0.15, 0.15, 0.17], [5, s]);
      M.caja(bx, by - 3, H + 14, bx + bw, by, H + 16 + bw*0.27, [0.05, 0.05, 0.07], [5, s], 'NEOT');
      M.cara([bx, by, H + 14], [bx + bw, by, H + 14], [bx + bw, by, H + 16 + bw*0.27], [bx, by, H + 16 + bw*0.27], [0, 1, 0], [u0, v0 + 0.125, u0 + 0.5, v0], n, [7, s]);
    }
  }
  // toldos, letreros de tienda y banderola vertical
  if (b.tienda){
    const n = Math.max(1, Math.round(b.w/95));
    for (let i = 0; i < n; i++){
      const a = x0 + (i + 0.08)*b.w/n, z = x0 + (i + 0.92)*b.w/n, t = hexRgb(elige2(['#b8322a', '#1f6f5c', '#d9902f', '#2f4f8f', '#7a2f5a', '#d8d2c0'], R));
      const q = (R()*16) | 0, u0 = (q % 2)*0.5, v0 = (q >> 1)*0.125, ne = hexRgb(elige2(COL_NEON, R));
      if (R() < 0.6){ const A = [a, y1 + 17, 27], B = [z, y1 + 17, 27], C = [z, y1, 36], D = [a, y1, 36]; M.cara(A, B, C, D, V3.norm([0, 0.45, 0.9]), [0, 0, z - a, 1], t, [6, s]); M.cara([a, y1 + 17, 23], [z, y1 + 17, 23], B, A, [0, 1, 0], [0, 0, z - a, 1], t, [6, s]); }
      const sw = Math.min(z - a, 62), sx = (a + z)/2 - sw/2, sh = sw*0.235; M.caja(sx, y1, BAJO - 11, sx + sw, y1 + 3, BAJO - 11 + sh, [0.05, 0.05, 0.07], [5, s], 'NEOTB');
      M.cara([sx, y1 + 3, BAJO - 11], [sx + sw, y1 + 3, BAJO - 11], [sx + sw, y1 + 3, BAJO - 11 + sh], [sx, y1 + 3, BAJO - 11 + sh], [0, 1, 0], [u0, v0 + 0.125, u0 + 0.5, v0], ne, [7, s]);
      (b.neones || (b.neones = [])).push([sx + sw/2, y1 + 14, ne]);
    }
    if (b.pisos > 2 && R() < 0.6){ const q = (R()*16) | 0, u0 = (q % 2)*0.5, v0 = (q >> 1)*0.125, ne = hexRgb(elige2(COL_NEON, R)), L = Math.min(H - BAJO - 12, 86), z0 = BAJO + 8, ex = x1 - 8;   // banderola perpendicular
      M.caja(ex, y1, z0, ex + 4, y1 + 21, z0 + L, [0.05, 0.05, 0.07], [5, s], 'STB');
      const cara = (X, nx)=>{ const A = [X, y1 + (nx > 0 ? 21 : 0), z0], B = [X, y1 + (nx > 0 ? 0 : 21), z0], C = [B[0], B[1], z0 + L], D = [A[0], A[1], z0 + L], n = [nx, 0, 0], cc = ne, m = [7, s], U = [u0, v0, u0 + 0.5, v0 + 0.125];
        const vs = [[A, U[0], U[1]], [B, U[0], U[3]], [C, U[2], U[3]], [D, U[2], U[1]]]; for (const k of [0, 1, 2, 0, 2, 3]) M.v(vs[k][0], n, vs[k][1], vs[k][2], cc, m); };
      cara(ex + 4.1, 1); cara(ex - 0.1, -1); (b.neones || (b.neones = [])).push([ex, y1 + 24, ne]); }
  }
  // escalera de incendios en los de ladrillo, aires en ventanas
  if (b.est === 0 && b.pisos > 2 && b.w > 70){
    const fx = x0 + b.w*(0.2 + R()*0.5), k = [0.13, 0.12, 0.13];
    for (let p = 1; p < b.pisos; p++){ const z = BAJO + (p - 1)*PISO + 4; M.caja(fx, y1, z, fx + 36, y1 + 11, z + 1.6, k, [5, s], 'SEOTB'); M.caja(fx, y1 + 10, z + 11, fx + 36, y1 + 11, z + 12.4, k, [5, s], 'SEOT'); for (let q = 0; q <= 6; q++) M.caja(fx + q*6 - 0.5, y1 + 10, z, fx + q*6 + 0.5, y1 + 11, z + 12, k, [5, s], 'SEO');
      if (p < b.pisos - 1){ const a = [fx + 4, y1 + 7, z], e = [fx + 32, y1 + 7, z + PISO]; M.cara([a[0], a[1], a[2]], [a[0] + 4, a[1], a[2]], [e[0], e[1], e[2]], [e[0] - 4, e[1], e[2]], [0, 1, 0], [0, 0, 1, 1], k, [5, s]); } }
  }
  if (b.est !== 2 && det) for (let i = 0; i < 5; i++){ const p = 1 + ((R()*(b.pisos - 1)) | 0), ax = x0 + 8 + R()*(b.w - 26), z = BAJO + (p - 1)*PISO + 6; if (p < b.pisos) M.caja(ax, y1, z, ax + 11, y1 + 6, z + 8, [0.7, 0.71, 0.7], [5, s], 'SEOTB'); }
}

// ---------- mapas de luz y de oclusión (vistos desde arriba) ----------
const MUN = { sucio:true, lejos:null };
const MAPA_N = 1024;
function pintaMapas(){
  const x0 = -EXTRA*BLOQUE, y0 = -EXTRA*BLOQUE, W = (5 + EXTRA*2)*BLOQUE, H = (4 + EXTRA*2)*BLOQUE;
  MUN.mapa = [x0, y0, 1/W, 1/H];
  const k = MAPA_N/W, ky = MAPA_N/H;
  if (!MUN.cA){ MUN.cA = lienzo(MAPA_N, MAPA_N); MUN.cL = lienzo(MAPA_N, MAPA_N); MUN.cM = lienzo(5 + EXTRA*2, 4 + EXTRA*2); }
  const g = MUN.cA[1]; g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.fillStyle = '#fff'; g.fillRect(0, 0, MAPA_N, MAPA_N);
  g.setTransform(k, 0, 0, ky, -x0*k, -y0*ky);
  for (const e of [[16, 0.18], [9, 0.24], [3, 0.34]]){ g.fillStyle = 'rgba(0,0,0,' + e[1] + ')'; for (const b of edificios) if (b.etapa < 2) g.fillRect(b.x - e[0], b.y - e[0], b.w + e[0]*2, b.h + e[0]*2); }
  for (const b of edificios) if (b.etapa < 2){ g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(b.x, b.y, b.w, b.h); }
  for (const t of arboles) if (t.vivo){ g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(t.x, t.y, 9, 0, TAU); g.fill(); }
  const l = MUN.cL[1]; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = '#000'; l.fillRect(0, 0, MAPA_N, MAPA_N);
  l.setTransform(k, 0, 0, ky, -x0*k, -y0*ky); l.globalCompositeOperation = 'lighter';
  const foco = (x, y, r, c, a)=>{ const q = l.createRadialGradient(x, y, 0, x, y, r), s = Math.sqrt(a); q.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${s})`); q.addColorStop(0.35, `rgba(${c[0]},${c[1]},${c[2]},${s*0.55})`); q.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); l.fillStyle = q; l.fillRect(x - r, y - r, r*2, r*2); };
  if (mapa.noche > 0.1){
    for (const f of farolas) if (f.vivo) foco(f.x + Math.cos(f.rot)*26, f.y + Math.sin(f.rot)*26, 150, mapa.luzF, 0.42*Math.min(1, mapa.noche + 0.15));
    for (const b of edificios) if (b.etapa < 2 && b.neones) for (const n of b.neones) foco(n[0], n[1], 78, n[2].map((v)=> v*255 | 0), 0.4*mapa.noche);
  }
  const m = MUN.cM[1], im = m.createImageData(MUN.nx, MUN.ny); tiposManzana.forEach((t, i)=>{ im.data[i*4] = t*255; im.data[i*4 + 3] = 255; }); m.putImageData(im, 0, 0);
  for (const [n, c, o] of [['ao', MUN.cA[0], {}], ['luz', MUN.cL[0], {}], ['manz', MUN.cM[0], { min:gl.NEAREST, mag:gl.NEAREST }]]){ if (TX[n]) gl.deleteTexture(TX[n]); TX[n] = textura(Object.assign({ lienzo:c }, o)); }
}

// ---------- modelos de objetos (instanciados) ----------
const MOD = {};
function creaModelos(){
  const hace = (n, f)=>{ const m = new Malla(); f(m); MOD[n] = creaInst(m.sube()); };
  const L = [5], G = [0.16, 0.17, 0.19];
  hace('arbol', (m)=>{ m.cil(0, 0, 0, 26, 3.4, 2.2, 6, [0.3, 0.2, 0.13, 0], L); for (const [x, y, z, r, s] of [[0, 0, 40, 17, 1], [-10, 4, 34, 12, 2], [11, 2, 35, 12.5, 3], [2, -9, 36, 12, 4], [-3, 6, 50, 11.5, 5]]) m.bola(x, y, z, r, s, [1, 1, 1], [8]); });
  hace('seco', (m)=>{ const k = [0.1, 0.08, 0.08, 0]; m.cil(0, 0, 0, 30, 3.2, 1.8, 6, k, L); for (const [a, z, l] of [[0.4, 20, 18], [2.4, 24, 20], [4.3, 28, 16], [5.6, 17, 14]]) { const b = new Malla(); void b; for (let i = 0; i < 3; i++){ const r = i*l/3, r2 = (i + 1)*l/3, X = [Math.cos(a)*r, Math.cos(a)*r2], Y = [Math.sin(a)*r, Math.sin(a)*r2], g = 1.1 - i*0.25; m.caja(Math.min(...X) - g, Math.min(...Y) - g, z + i*5, Math.max(...X) + g, Math.max(...Y) + g, z + i*5 + 6, k, L, 'SNEOTB'); } } });
  hace('farola', (m)=>{ m.cil(0, 0, 0, 5, 3, 2.4, 8, G, L); m.cil(0, 0, 5, 74, 1.4, 1, 6, G, L); m.caja(0, -0.9, 73, 27, 0.9, 75, G, L, 'SNEOTB'); m.caja(17, -2.6, 71.4, 29, 2.6, 73.4, G, L, 'SNEOT'); m.caja(18, -2, 70.9, 28, 2, 71.4, [1, 0.78, 0.45], [4, 0, 2], 'SNEOB'); });
  hace('semaforo', (m)=>{ m.cil(0, 0, 0, 60, 1.5, 1.1, 6, G, L); m.caja(-3, -3, 44, 3, 3, 62, [0.1, 0.1, 0.1], L, 'SNEOTB'); [[1, 0.1, 0.08], [0.4, 0.28, 0.05], [0.06, 0.3, 0.12]].forEach((c, i)=> m.caja(-1.8, 3, 57 - i*5.4, 1.8, 3.6, 60.4 - i*5.4, c, i ? L : [4, 0, 1], 'S')); });
  hace('banco', (m)=>{ const w = [0.45, 0.28, 0.16]; m.caja(-15, -4, 8, 15, 4, 9.6, w, L, 'SNEOTB'); m.caja(-15, -5.4, 11, 15, -4.2, 18, w, L, 'SNEOTB'); for (const x of [-12, 12]) m.caja(x - 1, -4, 0, x + 1, 4, 8, G, L); });
  hace('boca', (m)=>{ const r = [0.75, 0.13, 0.08]; m.cil(0, 0, 0, 13, 3.4, 3, 8, r, L); m.cil(0, 0, 13, 17, 3.4, 1.2, 8, r, L); m.caja(-5.4, -1.4, 7, 5.4, 1.4, 10, r, L, 'SNEOTB'); });
  hace('papelera', (m)=>{ m.cil(0, 0, 0, 18, 5, 5.6, 9, [0.12, 0.27, 0.22], L, false); m.cil(0, 0, 18, 20, 6.2, 5.8, 9, G, L, true); });
  hace('buzon', (m)=>{ m.caja(-5, -4, 3, 5, 4, 24, [0.72, 0.5, 0.08], L); m.caja(-6, -5, 24, 6, 5, 26.5, [0.78, 0.56, 0.1], L, 'SNEOTB'); m.caja(-3.5, 4, 18, 3.5, 4.3, 19.6, [0.05, 0.05, 0.05], L, 'S'); });
  hace('fuente', (m)=>{ const s = [0.62, 0.6, 0.56]; m.cil(0, 0, 0, 12, 46, 46, 22, s, L); m.cil(0, 0, 12, 12.1, 46, 46, 22, s, L, true); m.cil(0, 0, 12.2, 12.4, 41, 41, 22, [0.1, 0.3, 0.42], [9], true); m.cil(0, 0, 0, 34, 6, 4, 10, s, L); m.cil(0, 0, 34, 39, 7, 18, 12, s, L, true); m.cil(0, 0, 39.1, 39.4, 16, 16, 12, [0.12, 0.34, 0.46], [9], true); });
  const coche = (m, L_, A, h1, h2, cab)=>{
    const C = [1, 1, 1], g = [0.05, 0.06, 0.08], x = L_/2, y = A/2;
    m.caja(-x, -y, 5, x, y, h1, C, [10], 'SNEOTB'); m.caja(-x + 2, -y - 0.4, 4, x - 2, y + 0.4, 7, [0.06, 0.06, 0.07], L, 'SN');
    const a = cab[0]*L_, b = cab[1]*L_, i = 3.2, q = cab[2]*L_, P = (X, Y, Z)=> [X, Y, Z];
    const A0 = [P(a, y - 1, h1), P(b, y - 1, h1), P(b, -y + 1, h1), P(a, -y + 1, h1)], B0 = [P(a + q, y - i, h2), P(b - q*0.7, y - i, h2), P(b - q*0.7, -y + i, h2), P(a + q, -y + i, h2)];
    for (let k = 0; k < 4; k++){ const n = (k + 1) % 4, p0 = A0[k], p1 = A0[n], p2 = B0[n], p3 = B0[k]; m.cara(p0, p1, p2, p3, V3.norm(V3.cruz(V3.res(p3, p0), V3.res(p1, p0))), [0, 0, 1, 1], g, [9]); }
    m.caja(B0[3][0] - 0.6, -y + i - 0.6, h2 - 0.4, B0[1][0] + 0.6, y - i + 0.6, h2 + 1.1, C, [10], 'SNEOT');
    for (const wx of [-x*0.62, x*0.62]) for (const wy of [-y, y]){ const s = wy > 0 ? 1 : -1; for (let k = 0; k < 10; k++){ const a1 = k/10*TAU, a2 = (k + 1)/10*TAU, r = 5.2, Y = wy + s*0.7; const T = [[wx, Y, 5.2], [wx + Math.cos(a1)*r, Y, 5.2 + Math.sin(a1)*r], [wx + Math.cos(a2)*r, Y, 5.2 + Math.sin(a2)*r]]; if (s < 0) T.reverse(); for (const p of T) m.v(p, [0, s, 0], 0, 0, k % 2 ? [0.07, 0.07, 0.08] : [0.1, 0.1, 0.11], L); } }
    m.caja(x, -y + 2, 9.5, x + 0.5, -y + 7, 12.5, [1, 0.95, 0.8], [4, 0, 3], 'E'); m.caja(x, y - 7, 9.5, x + 0.5, y - 2, 12.5, [1, 0.95, 0.8], [4, 0, 3], 'E');
    m.caja(-x - 0.5, -y + 2, 9.5, -x, -y + 6, 12.5, [1, 0.06, 0.04], [4, 0, 3], 'O'); m.caja(-x - 0.5, y - 6, 9.5, -x, y - 2, 12.5, [1, 0.06, 0.04], [4, 0, 3], 'O');
  };
  hace('coche', (m)=> coche(m, 58, 25, 15.5, 27, [-0.34, 0.24, 0.13]));
  hace('furgon', (m)=> coche(m, 68, 28, 22, 40, [-0.49, 0.4, 0.05]));
  hace('cubo', (m)=> m.caja(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, [1, 1, 1], [5], 'SNEOTB'));
  hace('roca', (m)=>{ const R = mulberry32(5), v = []; for (let i = 0; i < 8; i++) v.push([(i & 1 ? 0.5 : -0.5)*(0.7 + R()*0.6), (i & 2 ? 0.5 : -0.5)*(0.7 + R()*0.6), (i & 4 ? 0.5 : -0.5)*(0.7 + R()*0.6)]);
    for (const q of [[2, 3, 7, 6], [1, 0, 4, 5], [3, 1, 5, 7], [0, 2, 6, 4], [6, 7, 5, 4], [0, 1, 3, 2]]){ const [a, b, c, d] = q.map((k)=> v[k]); m.cara(a, b, c, d, V3.norm(V3.cruz(V3.res(c, a), V3.res(b, a))), [0, 0, 1, 1], [1, 1, 1], [5]); } });
}
// instancias: pos3 esc | rot inc incA tinte-emis | col3
function creaInst(m){
  const ib = gl.createBuffer(); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
  for (const [i, n, o] of [[5, 4, 0], [6, 4, 16], [7, 4, 32]]){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  return { vao:m.vao, n:m.n, ib, d:new Float32Array(12*256), c:0 };
}
function pushInst(M, x, y, z, e, rot, inc, incA, em, c, ancho){
  if ((M.c + 1)*12 > M.d.length){ const d = new Float32Array(M.d.length*2); d.set(M.d); M.d = d; }
  const o = M.c++*12, d = M.d; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = e; d[o + 4] = rot; d[o + 5] = inc; d[o + 6] = incA; d[o + 7] = em; d[o + 8] = c[0]; d[o + 9] = c[1]; d[o + 10] = c[2]; d[o + 11] = ancho || 1;
}

// ---------- programas del mundo ----------
const AT_MALLA = ['aP', 'aUV', 'aN', 'aC', 'aM', 'iA', 'iB', 'iC'];
const G_FACH = `
vec3 cuarto(vec2 f, vec2 cel, vec3 V, float r, out float luz){     // interior falso detrás de la ventana
  vec3 d = vec3(-V.x, -V.y, -V.z); float prof = 26.0; vec3 o = vec3(f*cel, 0.0);
  vec3 iv = 1.0/(d + vec3(1e-5)); vec2 tb = (step(0.0, d.xy)*cel - o.xy)*iv.xy; float tz = (-prof)*iv.z; float t = min(min(tb.x, tb.y), tz); vec3 h = o + d*t; h.z = -h.z/prof;
  vec3 par = 0.5 + 0.4*cos(vec3(0.0, 1.0, 2.0) + r*40.0); par = mix(vec3(0.62, 0.55, 0.45), par, 0.35); vec3 c = par;
  if (t == tz){ c *= 0.85; vec2 q = h.xy/cel; float m = step(abs(q.x - 0.3 - r*0.4), 0.13)*step(q.y, 0.55); c = mix(c, vec3(0.12, 0.1, 0.1) + par*0.25, m); float k = step(abs(q.x - 0.75 + r*0.3), 0.1)*step(abs(q.y - 0.62), 0.12); c = mix(c, vec3(0.7, 0.35, 0.2), k*0.7); }
  else if (t == tb.y) c = d.y > 0.0 ? vec3(0.95) : vec3(0.3, 0.2, 0.14);
  luz = 1.0 - h.z*0.55; return c*luz; }
`;
function creaProgMundo(){
  const VS_M = G_COMUN + `
    in vec3 aP; in vec2 aUV; in vec3 aN; in vec4 aC; in vec4 aM;
    uniform vec4 uCae;   // hundimiento, inclinación x, y, temblor
    uniform vec2 uCen;
    out vec3 vP; out vec3 vN; out vec2 vUV; out vec4 vC; flat out vec4 vM; out float vZ0; flat out float vIns;
    void main(){ vec3 p = aP; vZ0 = p.z; vIns = 0.0; vec2 r = p.xy - uCen; p.xy += uCae.yz*p.z; p.z -= dot(uCae.yz, r)*0.8; p.z -= uCae.x; p.xy += uCae.w*vec2(sin(uT*71.0), cos(uT*63.0));
      vP = p; vN = aN; vUV = aUV; vC = aC; vM = aM; gl_Position = uVP*vec4(p, 1.0); }`;
  const VS_I = G_COMUN + `
    in vec3 aP; in vec2 aUV; in vec3 aN; in vec4 aC; in vec4 aM; in vec4 iA; in vec4 iB; in vec4 iC;
    out vec3 vP; out vec3 vN; out vec2 vUV; out vec4 vC; flat out vec4 vM; out float vZ0; flat out float vIns; uniform float uEsCorte; 
    vec3 gira(vec3 p){ float c = cos(iB.x), s = sin(iB.x); p.xy = vec2(p.x*c - p.y*s, p.x*s + p.y*c); if (iB.y != 0.0){ float a = cos(iB.z), b = sin(iB.z), k = cos(iB.y), q = sin(iB.y); float u = p.x*a + p.y*b, v = -p.x*b + p.y*a; vec2 w = vec2(u*k + p.z*q, -u*q + p.z*k); p = vec3(w.x*a - v*b, w.x*b + v*a, w.y); } return p; }
    void main(){ vec3 p = aP; p.x *= iC.w; vZ0 = p.z; vIns = 1.0; if (uEsCorte > 0.5) vIns = min(min(corte(iA.xyz + vec3(0,0,14)), corte(iA.xyz + vec3(0,0,46))), corte(iA.xyz + vec3(0,0,74))) + 1.0; if (int(aM.x + .5) == 8){ float w = sin(uT*1.6 + iA.x*0.05 + p.z*0.08)*0.9 + sin(uT*3.7 + iA.y*0.1 + p.x*0.3)*0.45; p.x += w*p.z*0.035; }
      p = gira(p*iA.w); vP = p + iA.xyz; vN = gira(aN); vUV = aUV; vC = vec4(aC.rgb*(aC.a > 0.5 ? iC.rgb : vec3(1.0)), 1.0); vM = vec4(aM.x, iB.w*255.0, aM.z, aM.w); gl_Position = uVP*vec4(vP, 1.0); }`;
  const FS = G_COMUN + `
    in vec3 vP; in vec3 vN; in vec2 vUV; in vec4 vC; flat in vec4 vM; in float vZ0; flat in float vIns; out vec4 o;
    uniform vec4 uAg[10]; uniform float uFl; uniform float uDano; uniform sampler2D uTex; uniform float uEsCorte;
    ` + G_FACH + `
    vec4 rui(vec2 p){ return texture(uRui, p); }
    void main(){
      if (uEsCorte > 0.5){ float k = vIns < 0.5 ? min(corte(vP), corteCalle(vP)) : vIns - 1.0; if ((vZ0 > 7.0 || vIns > 0.5) && k < trama()*0.98 + 0.01) discard; }
      vec3 N = normalize(vN), V = normalize(uCam - vP); int m = int(vM.x + 0.5); float s = vM.y;
      vec3 a = lin(vC.rgb), em = vec3(0.0); float esp = 0.04, bri = 18.0, sh = sombra(vP, N);
      vec2 w = abs(N.z) > 0.5 ? vP.xy : vec2(vP.x + vP.y, vP.z);
      float g = rui(w*0.0021).r, gf = rui(w*0.017).r;
      if (m == 1){
        int e = int(vM.z + 0.5); vec2 cel = e == 2 ? vec2(17.0, 40.0) : e == 4 ? vec2(34.0, 40.0) : vec2(24.0, 40.0);
        vec2 uv = vUV - vec2(0.0, 46.0); vec2 id = floor(uv/cel), f = fract(uv/cel); float r = h2(id + s*1.7), r2 = h2(id*1.3 + s + 9.0);
        vec4 q = e == 2 ? vec4(0.04, 0.05, 0.96, 0.93) : e == 4 ? vec4(0.05, 0.24, 0.95, 0.84) : e == 1 ? vec4(0.16, 0.2, 0.84, 0.84) : vec4(0.25, 0.2, 0.75, 0.86);
        vec2 aa = fwidth(uv/cel)*0.8 + 0.002; vec2 e0 = smoothstep(q.xy - aa, q.xy + aa, f)*(1.0 - smoothstep(q.zw - aa, q.zw + aa, f)); float win = e0.x*e0.y; float lod = clamp(1.0 - max(aa.x, aa.y)*2.2, 0.0, 1.0);
        vec3 T = normalize(cross(vec3(0,0,1), N)); vec3 vt = vec3(dot(V, T), V.z, max(dot(V, N), 0.02));
        // muro
        if (e == 0){ vec2 b = uv/vec2(5.2, 2.5); b.x += mod(floor(b.y), 2.0)*0.5; vec2 bf = fract(b), ba = fwidth(b); float ju = max(step(bf.x, 0.1), step(bf.y, 0.18)); float k = clamp(1.0 - max(ba.x, ba.y)*1.6, 0.0, 1.0); a *= 1.0 + (h2(floor(b)) - 0.5)*0.42*k; a = mix(a, a*0.5 + 0.03, ju*k*0.75); }
        else if (e == 1){ vec2 b = uv/vec2(24.0, 20.0), bf = abs(fract(b) - 0.5); a *= 1.0 - 0.2*smoothstep(0.47, 0.5, max(bf.x, bf.y)); }
        else if (e == 4){ a *= f.y < 0.22 ? 0.78 : 1.0; }
        // marco y alféizar
        vec2 mr = smoothstep(q.xy - 0.05, q.xy - 0.05 + aa, f)*(1.0 - smoothstep(q.zw + 0.05 - aa, q.zw + 0.05, f)); float marco = mr.x*mr.y; if (e != 2) a = mix(a, a*1.35 + 0.05, marco*(1.0 - win)*0.8); else a = mix(a*0.5, vec3(0.03, 0.04, 0.05), 0.4);
        a *= 0.72 + 0.5*g; a *= mix(1.0, 0.72, smoothstep(0.55, 0.8, gf)*0.5); a *= 1.0 - 0.25*smoothstep(0.3, 0.0, abs(f.y - q.y + 0.1))*(1.0 - win)*step(f.y, q.y);
        // cristal
        float enc = step(1.0 - uNoche*(e == 2 ? 0.5 : 0.46), r)*(1.0 - uDano*0.7); float luz; vec3 cu = e == 2 ? lin(cuarto(vec2((mod(id.x, 3.0) + f.x)/3.0, f.y), vec2(51.0, 40.0), vt, h2(vec2(floor(id.x/3.0), id.y) + s), luz)) : lin(cuarto(f, cel, vt, r2, luz));
        vec3 R = reflect(-V, N); vec3 ci = mix(uNie*0.85, uCie*0.8, clamp(R.z*1.4 + 0.25, 0.0, 1.0)); float ref = rui(vec2(R.x + R.y, R.z)*0.35 + vP.xy*0.0006).g; ci *= 0.55 + ref*0.75;
        float fr = 0.12 + 0.75*pow(1.0 - max(dot(V, N), 0.0), 3.0); if (e == 2) fr = max(fr, 0.36);
        vec3 dentro = cu*(enc > 0.5 ? vec3(0.0) : (uCie*0.28 + 0.02)); if (e == 2) dentro *= 0.35; vec3 vid = dentro + ci*fr*(e == 2 ? lin(vC.rgb)*2.2 + 0.35 : vec3(0.75));
        vec3 tl = r2 < 0.75 ? vec3(1.0, 0.66, 0.34) : r2 < 0.9 ? vec3(0.7, 0.86, 1.0) : vec3(1.0, 0.45, 0.6);
        vec3 eLuz = enc*tl*mix(vec3(0.7), cu*1.7, e == 2 ? 0.3 : lod)*(0.75 + r*0.9);
        float cor = step(0.62, h2(id + 31.0 + s))*step(f.y, q.w)*step(q.w - 0.28*h2(id + 5.0), f.y); if (e != 2){ eLuz *= 1.0 - cor*0.65; vid = mix(vid, vec3(0.3, 0.28, 0.25)*uCie, cor*0.5*(1.0 - enc)); }
        if (e != 2){ float cr = max(1.0 - smoothstep(0.012, 0.03, abs(f.x - 0.5)), 1.0 - smoothstep(0.01, 0.022, abs(f.y - 0.55))); win *= 1.0 - cr*0.85*lod; }
        float somV = mix(0.55, 1.0, smoothstep(q.w, q.w - 0.1, f.y)); vid *= somV;
        if (uDano > 0.0 && h2(id + 77.0) < uDano*0.7){ vid = vec3(0.012) + vid*0.12; eLuz = vec3(0.0); }
        vec3 L = luces(vP, N, sh); vec3 sR = uSolC*pow(max(0.0, dot(R, uSol)), 90.0)*sh*1.6;
        vec3 c = mix(a*L, vid + sR, win) + eLuz*win*(0.55 + uNoche*0.8);
        o = vec4(c, 1.0);
      } else {
        if (m == 3){                                       // escaparate
          float cw = 30.0; vec2 f = vec2(fract(vUV.x/cw), vUV.y/46.0); float r = h1(floor(vUV.x/cw) + s*3.1); float win = step(0.07, f.x)*step(f.x, 0.93)*step(0.13, f.y)*step(f.y, 0.7); bool pta = r > 0.72; if (pta) win = step(0.22, f.x)*step(f.x, 0.78)*step(0.02, f.y)*step(f.y, 0.7);
          vec3 T = normalize(cross(vec3(0,0,1), N)); vec3 vt = vec3(dot(V, T), V.z, max(dot(V, N), 0.02)); float luz; vec3 cu = lin(cuarto(vec2(f.x, f.y/0.72), vec2(cw, 34.0), vt, r, luz));
          a *= 0.7 + 0.5*g; vec3 L = luces(vP, N, sh); vec3 R = reflect(-V, N); float fr = 0.1 + 0.7*pow(1.0 - max(dot(V, N), 0.0), 3.0); vec3 ci = mix(uNie, uCie, 0.5)*(0.4 + 0.8*rui(vP.xy*0.004).g);
          vec3 vid = cu*(uCie*0.35 + vec3(1.0, 0.76, 0.5)*(0.25 + uNoche*1.15)*(uDano > 0.5 ? 0.1 : 1.0)) + ci*fr*0.7; o = vec4(mix(a*L, vid, win), 1.0);
        } else {
          if (m == 2){ if (vM.z > 0.5){ float t = fract(vP.z/3.2); a *= 0.7 + 0.5*t; a *= 0.85 + 0.3*h2(floor(vec2((vP.x + vP.y)/5.0, vP.z/3.2))); } else { a *= 0.7 + 0.7*g; a = mix(a, a*0.55, smoothstep(0.52, 0.62, gf)); vec2 b = abs(fract(vP.xy/60.0) - 0.5); a *= 1.0 - 0.3*step(0.488, max(b.x, b.y)); } }
          else if (m == 4){ float k = vM.z > 2.5 ? uNoche*2.6 : vM.z > 1.5 ? uNoche*5.0 : 1.4 + 1.4*step(0.5, fract(uT*0.6 + s*0.13)); em = a*k; a *= 0.5; }
          else if (m == 6){ a = mix(a, vec3(0.75, 0.72, 0.66), step(0.5, fract(vUV.x/11.0))); a *= 0.8 + 0.4*gf; }
          else if (m == 7){ float t = texture(uTex, vUV).r; float par = step(0.04, h1(floor(uT*9.0) + s))*0.75 + 0.25; if (h1(s*7.7) > 0.25) par = 1.0; em = a*t*mix(0.75, 4.4, uNoche)*par*(1.0 - uDano*0.8) + a*0.05*uNoche; a = vec3(0.02) + a*t*0.4; }
          else if (m == 8){ a *= 0.55 + 0.6*smoothstep(20.0, 62.0, vZ0) + 0.35*(gf - 0.5); float tr = pow(max(0.0, dot(-V, uSol)), 2.0); em = a*uSolC*0.1*sh*(0.2 + tr); }
          else if (m == 9){ esp = 0.9; bri = 60.0; vec3 R = reflect(-V, N); a = a*0.4; em = mix(uNie, uCie, clamp(R.z, 0.0, 1.0))*(0.1 + 0.5*pow(1.0 - max(dot(V, N), 0.0), 3.0)); }
          else if (m == 10){ esp = 0.7; bri = 40.0; vec3 R = reflect(-V, N); em = mix(uNie, uCie, clamp(R.z, 0.0, 1.0))*(0.05 + 0.3*pow(1.0 - max(dot(V, N), 0.0), 4.0)); a *= 0.85 + 0.2*g; }
          else a *= 0.74 + 0.52*g;
          if (uMoj > 0.0 && m != 7){ a *= 1.0 - uMoj*0.28; esp += uMoj*0.18*max(0.0, N.z); }
          vec3 L = luces(vP, N, sh); vec3 H = normalize(V + uSol); em += uSolC*pow(max(0.0, dot(N, H)), bri)*esp*sh; o = vec4(a*L + em, 1.0);
        }
      }
      // boquetes: interior oscuro, borde quemado y varillas
      for (int i = 0; i < 10; i++){ if (uAg[i].w <= 0.0) continue; vec3 d = vP - uAg[i].xyz; float l = length(d); if (l > uAg[i].w*1.9) continue;
        float n = rui(w*0.012 + float(i)*0.37).r*0.75 + rui(w*0.045).r*0.35; float q = l/uAg[i].w + (n - 0.55)*1.0;
        float br = smoothstep(1.35, 0.95, q); o.rgb = mix(o.rgb, vec3(0.045, 0.036, 0.032)*(0.4 + uCie), br*0.85);
        if (q < 0.92){ vec3 T = normalize(cross(vec3(0,0,1), N)); float px = dot(V, T); vec2 z = w + vec2(px, V.z)*-14.0; float ba = step(0.9, fract(z.x/7.0)) + step(0.93, fract(z.y/9.0)); vec3 dn = vec3(0.012, 0.011, 0.013) + vec3(0.06, 0.045, 0.035)*ba*0.6*(0.3 + uCie); float bor = smoothstep(0.92, 0.72, q); o.rgb = mix(vec3(0.11, 0.095, 0.085)*(uCie + uSolC*sh*0.3), dn, bor); }
      }
      o.rgb += uFl*vec3(1.0, 0.85, 0.7)*0.5;
      o.rgb = sano(niebla(o.rgb, vP));
    }`;
  PR.edif = programa(VS_M, FS, AT_MALLA); PR.inst = programa(VS_I, FS, AT_MALLA);
  const FSs = `void main(){}`;
  PR.edifS = programa(VS_M.replace('gl_Position = uVP*vec4(p, 1.0)', 'gl_Position = uShVP*vec4(p, 1.0)'), FSs, AT_MALLA);
  PR.instS = programa(VS_I.replace('gl_Position = uVP*vec4(vP, 1.0)', 'gl_Position = uShVP*vec4(vP, 1.0)'), FSs, AT_MALLA);
  // ---- suelo ----
  PR.suelo = programa(G_COMUN + `out vec3 vP; uniform vec4 uRect; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = vec3(mix(uRect.xy, uRect.zw, q), 0.0); gl_Position = uVP*vec4(vP, 1.0); }`, `
    in vec3 vP; out vec4 o; uniform sampler2D uTex; uniform sampler2D uTex2; uniform vec3 uCalle; uniform mat4 uVPa; uniform float uRef;
    ` + G_COMUN.replace(/^/, '') + `
    float caja(vec2 p, vec2 b){ vec2 d = abs(p) - b; return max(d.x, d.y); }
    void main(){
      vec2 p = vP.xy; vec2 q = mod(p + 240.0, 480.0) - 240.0; vec2 a = abs(q); vec2 aq = fwidth(p); float px = max(aq.x, aq.y);
      vec4 r1 = texture(uRui, p*0.0011), r2 = texture(uRui, p*0.0074), r3 = texture(uRui, p*0.031);
      float mn = min(a.x, a.y); vec2 man = floor(p/480.0); float parque = step(0.5, texture(uTex2, (man + 2.0 + 0.5)/vec2(9.0, 8.0)).r);
      vec3 N = vec3(0, 0, 1); vec3 c; float rug = 0.9, moj = uMoj;
      if (mn < 62.0){                                                   // calzada
        c = uCalle*(0.72 + 0.4*r2.r + 0.34*r1.r)*(0.86 + 0.3*r3.b);
        c *= 1.0 - 0.28*smoothstep(0.56, 0.62, r1.g)*smoothstep(0.7, 0.5, r2.g);
        float gr = abs(texture(uRui, p*0.0042 + 0.3).r - 0.5); c *= 1.0 - 0.3*(1.0 - smoothstep(0.002, 0.008 + px*0.003, gr))*smoothstep(0.45, 0.6, r1.b*0.2 + r1.r);
        bool cruz = a.x < 62.0 && a.y < 62.0; vec2 d = a.x < 62.0 ? vec2(q.x, p.y) : vec2(q.y, p.x); float l = a.x < 62.0 ? a.y : a.x; float pin = 0.0;
        if (!cruz){ float dA = abs(d.x); if (l > 100.0) pin = smoothstep(1.5 + px, 1.5, dA)*smoothstep(0.52, 0.48, abs(fract(d.y/46.0) - 0.5)*1.7);
          if (l > 68.0 && l < 90.0) pin = smoothstep(0.5, 0.42, abs(fract(d.x/15.5) - 0.5)*1.55)*step(dA, 56.0); if (l > 95.0 && l < 99.0) pin = step(dA, 56.0)*0.9;
          if (dA > 57.5 && dA < 59.0) pin = 0.5; }
        pin *= smoothstep(0.3, 0.52, r2.r + r3.b*0.25); vec3 cp = l > 100.0 && a.x < 62.0 ? vec3(0.62, 0.42, 0.1) : vec3(0.52); c = mix(c, cp, pin*0.8);
        c *= mix(0.62, 1.0, smoothstep(62.0, 55.0, mn)); vec2 al = p - (floor(p/240.0)*240.0 + 120.0); if (length(al) < 9.0 && mn < 40.0){ c *= length(al) > 7.6 ? 0.4 : 0.72 + 0.3*step(0.5, fract(al.x*0.3))*step(0.5, fract(al.y*0.3)); }
      } else if (mn < 66.0){ c = vec3(0.4, 0.39, 0.37)*(0.72 + 0.5*r2.r); c *= mn < 63.0 ? 0.5 : 1.0; }
      else {                                                            // acera y solares
        vec2 t = p/22.0, f = abs(fract(t) - 0.5); float j = smoothstep(0.47 - px*0.02, 0.5, max(f.x, f.y)); c = vec3(0.34, 0.33, 0.325)*(0.7 + 0.42*r2.r)*(0.9 + 0.2*h2(floor(t))); c = mix(c, c*0.5, j*clamp(1.4 - px*0.5, 0.0, 1.0)); c *= 1.0 - 0.25*smoothstep(0.55, 0.65, r1.g);
        vec2 m = abs(mod(p, 480.0) - 240.0); float bor = max(m.x, m.y);
        if (parque > 0.5 && bor < 152.0){ vec2 k = mod(p, 480.0) - 240.0; float R = length(k); float cam = min(abs(k.x), abs(k.y)); float se = min(smoothstep(20.0, 22.0, cam), smoothstep(98.0, 100.0, R)); vec3 hi = mix(vec3(0.07, 0.15, 0.035), vec3(0.15, 0.22, 0.06), r2.r)*(0.6 + 0.8*r3.r); hi = mix(hi, vec3(0.17, 0.12, 0.07), smoothstep(0.6, 0.68, r1.r)); vec3 ar = vec3(0.42, 0.34, 0.25)*(0.75 + 0.4*r3.r); c = mix(ar, hi, se); moj *= 0.35; }
        else if (bor < 152.0){ vec2 b = p/15.0; float ch = mod(floor(b.x) + floor(b.y), 2.0); float t2 = h2(man + 3.0); c = t2 < 0.4 ? mix(vec3(0.28, 0.17, 0.1), vec3(0.34, 0.21, 0.12), step(0.5, fract(p.y/7.0)))*(0.7 + 0.5*r3.r) : mix(vec3(0.3), vec3(0.42, 0.41, 0.39), ch)*(0.7 + 0.4*r2.r); moj *= 0.2; }
      }
      float ch = 0.0, bri = 0.0; vec3 V = normalize(uCam - vP);
      if (moj > 0.0){ float h = r1.r*0.62 + r2.g*0.3; ch = smoothstep(0.47, 0.4, h)*moj*step(mn, 200.0); if (mn > 62.0 && mn < 66.0) ch = 0.0; c *= mix(1.0, 0.52, moj); c = mix(c, c*0.62, ch);
        vec2 o1 = texture(uRui, p*0.03 + uT*vec2(0.02, 0.03)).rg - 0.5; N = normalize(vec3((r3.rg - 0.5)*mix(0.32, 0.02, ch) + o1*mix(0.05, 0.05, ch), 1.0));
        vec2 g = p/19.0, gi = floor(g), gf = fract(g) - 0.5; float tt = fract(uT*1.7 + h2(gi)*7.0); float rd = length(gf - (vec2(h2(gi + 3.1), h2(gi + 7.7)) - 0.5)*0.5); float an = (1.0 - tt)*smoothstep(0.05, 0.0, abs(rd - tt*0.42))*uMoj*step(0.6, uMoj); N.xy += gf*an*1.5; N = normalize(N); bri = mix(0.3, 1.0, ch); }
      float sh = sombra(vP, vec3(0, 0, 1)); vec3 L = luces(vP, vec3(0, 0, 1), sh); vec3 col = c*L;
      if (bri > 0.0){ vec3 R = reflect(-V, N); float F = 0.05 + 0.95*pow(1.0 - max(0.0, dot(V, N)), 4.0); vec3 rc = mix(uNie*0.8, uCie*0.6, clamp(R.z, 0.0, 1.0));
        #ifdef REFL
        { vec3 s = vP; float hit = 0.0; float pa = 7.0 + 5.0*fract(r3.b + uT*7.0); for (int i = 0; i < 9; i++){ s += R*pa; pa *= 1.32; vec4 k = uVPa*vec4(s, 1.0); if (k.w < 1.0) break; vec2 u = k.xy/k.w*0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y > 1.0 || u.y < 0.0) break; vec3 t = min(texture(uTex, u).rgb, vec3(6.0)); float w = (1.0 - hit)*0.34; rc = mix(rc, t, w); hit += w; } }
        #endif
        col = mix(col, rc, clamp(F*bri*1.9 + ch*0.16, 0.0, 0.85)); col += uSolC*pow(max(0.0, dot(R, uSol)), mix(24.0, 220.0, ch))*sh*bri; vec2 mu = mapaUV(p + R.xy*20.0/max(R.z, 0.3)); vec3 f = texture(uLuz, mu).rgb; col += f*f*bri*0.5; }
      o = vec4(sano(niebla(col, vP)), 1.0);
    }`.replace('#ifdef REFL', CAL.reflejos ? '#define REFL\n#ifdef REFL' : '#ifdef REFL'));
  // ---- cielo ----
  PR.cielo = programa(`out vec3 vD; uniform mat4 uIV; void main(){ vec2 q = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2)*2.0 - 1.0; vec4 a = uIV*vec4(q, 1.0, 1.0); vec4 b = uIV*vec4(q, -1.0, 1.0); vD = a.xyz/a.w - b.xyz/b.w; gl_Position = vec4(q, 0.99999, 1.0); }`, `
    in vec3 vD; out vec4 o; uniform vec3 uCen; uniform vec3 uHor; uniform float uGr; ` + G_COMUN + `
    void main(){ vec3 d = normalize(vD); float h = max(d.z, 0.0); vec3 c = mix(uHor, uCen, pow(clamp(h*1.7, 0.0, 1.0), 0.55)); c = mix(uNie, c, smoothstep(-0.02, 0.16, d.z));
      vec2 u = d.xy/(d.z + 0.16); float n = texture(uRui, u*0.055 + uT*0.0012).r*0.6 + texture(uRui, u*0.16 - uT*0.002).r*0.3 + texture(uRui, u*0.5).a*0.12; float nu = smoothstep(0.46, 0.72, n)*smoothstep(0.02, 0.2, d.z); float s = max(0.0, dot(d, uSol));
      vec3 cn = mix(uCie*0.7, uSolC*0.55 + uCie*0.2, pow(s*0.5 + 0.5, 3.0)); c = mix(c, cn, nu*0.75); c += uSolC*(pow(s, 500.0)*9.0 + pow(s, 12.0)*0.14);
      if (uNoche > 0.5 && uGr < 0.5){ vec2 k = floor(u*90.0); c += step(0.985, h2(k))*(1.0 - nu)*0.5*smoothstep(0.2, 0.5, d.z); }
      if (uGr > 0.5){ float g = abs(d.x*0.7 + d.y*0.25 + (texture(uRui, d.xz*0.35).r - 0.5)*0.55); float k = smoothstep(0.11, 0.0, g)*smoothstep(0.05, 0.4, d.z); c += vec3(1.0, 0.2, 0.55)*k*2.2 + vec3(1.0, 0.8, 0.9)*pow(k, 5.0)*5.0; }
      o = vec4(c, 1.0); }`);
}
