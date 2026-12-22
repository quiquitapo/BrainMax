// =====================================================================
//  PIXEL ART: un lienzo pequeño donde cada pieza del cuerpo se modela
//  píxel a píxel con rampas de color, luz propia y contorno selectivo
// =====================================================================
const PIX_N = 288, PIX_D = 288/176;                 // lado del cuadro y píxeles por unidad del mundo
const ALFA = 0xE0, LUZ_A = 0xFF;                // el canal alfa distingue color normal y color que brilla
const abgr = (h, a)=>{ const n = parseInt(h.slice(1), 16); return (((a === undefined ? ALFA : a) << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const ramp = (...L)=> Uint32Array.from(L.map((h)=> abgr(h)));
const brillo = (h)=> abgr(h, LUZ_A);
function Pix(w, h){ this.w = w; this.h = h; this.c = new Uint32Array(w*h); this.g = new Uint8Array(w*h); this.x0 = w; this.x1 = 0; this.y0 = h; this.y1 = 0; this.n = 0; }
let PX = null, LXs = -0.5, LYs = -0.78, pasoTono = 0;                   // lienzo activo y dirección de la luz
const mundoPix = { ox:0, oy:0, k:1, cara:1 };
Pix.prototype.limpia = function(){ this.c.fill(0); this.g.fill(0); this.x0 = this.w; this.x1 = 0; this.y0 = this.h; this.y1 = 0; this.n = 0; return this; };
Pix.prototype.grupo = function(){ return ++this.n; };
Pix.prototype.caja = function(a, b, c, d){ a = Math.max(1, a | 0); b = Math.max(1, b | 0); c = Math.min(this.w - 2, Math.ceil(c)); d = Math.min(this.h - 2, Math.ceil(d)); if (a < this.x0) this.x0 = a; if (b < this.y0) this.y0 = b; if (c > this.x1) this.x1 = c; if (d > this.y1) this.y1 = d; return [a, b, c, d]; };
Pix.prototype.pon = function(x, y, col, solo){ x = Math.floor(x); y = Math.floor(y); if (x < 1 || y < 1 || x > this.w - 2 || y > this.h - 2) return; const i = y*this.w + x; if (solo && this.g[i] !== solo) return; this.c[i] = col; if (!solo) this.g[i] = this.n; if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; };
const tono = (R, n)=>{ n += pasoTono; const L = R.length; if (L === 5) return R[n < -0.38 ? 0 : n < 0.08 ? 1 : n < 0.56 ? 2 : n < 0.86 ? 3 : 4]; if (L === 4) return R[n < -0.2 ? 0 : n < 0.3 ? 1 : n < 0.8 ? 2 : 3]; return R[n < 0 ? 0 : n < 0.6 ? Math.min(1, L - 1) : L - 1]; };
// Tramo redondeado entre dos puntos. perf = [[t, radio lado A, radio lado B], ...]
Pix.prototype.tramo = function(a, b, perf, R, det, g){
  if (!g) g = this.grupo(); const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 0.01, ux = dx/L, uy = dy/L, vx = -uy, vy = ux, n = perf.length, r0 = perf[0], r1 = perf[n - 1]; let m = 0; for (const p of perf) m = Math.max(m, p[1], p[2]);
  const B = this.caja(Math.min(a[0], b[0]) - m - 1, Math.min(a[1], b[1]) - m - 1, Math.max(a[0], b[0]) + m + 1, Math.max(a[1], b[1]) + m + 1), W = this.w, C = this.c, G = this.g, c0 = Math.min(r0[1], r0[2]), c1 = Math.min(r1[1], r1[2]);
  for (let y = B[1]; y <= B[3]; y++) for (let x = B[0]; x <= B[2]; x++){
    const qx = x + 0.5 - a[0], qy = y + 0.5 - a[1]; let l = qx*ux + qy*uy, s = qx*vx + qy*vy, t = l/L, cap = 0, r;
    if (t < 0){ const e = -l/(c0 || 1); if (e > 1) continue; r = (s < 0 ? r0[1] : r0[2])*Math.sqrt(1 - e*e); cap = -e; } else if (t > 1){ const e = (l - L)/(c1 || 1); if (e > 1) continue; r = (s < 0 ? r1[1] : r1[2])*Math.sqrt(1 - e*e); cap = e; }
    else { let i = 0; while (i < n - 2 && t > perf[i + 1][0]) i++; const p = perf[i], q = perf[i + 1], k = (t - p[0])/((q[0] - p[0]) || 1), e = k*k*(3 - 2*k), z = s < 0 ? 1 : 2; r = p[z] + (q[z] - p[z])*e; }
    if (Math.abs(s) > r) continue; const nx = r > 0 ? s/r : 0, nz = Math.sqrt(Math.max(0, 1 - nx*nx - cap*cap*0.6));
    let v = ((vx*nx + ux*cap)*LXs + (vy*nx + uy*cap)*LYs)*0.95 + nz*0.42; const i = y*W + x;
    if (det){ const d = det(t, nx, v, l, s); if (d !== undefined){ if (d > 99){ C[i] = d; G[i] = g; continue; } v = d; } }
    C[i] = tono(R, v); G[i] = g;
  }
  return g;
};
// Elipse con volumen de esfera
Pix.prototype.bola = function(x0, y0, rx, ry, an, R, det, g){
  if (!g) g = this.grupo(); const m = Math.max(rx, ry) + 1, B = this.caja(x0 - m, y0 - m, x0 + m, y0 + m), c = Math.cos(an || 0), s = Math.sin(an || 0);
  for (let y = B[1]; y <= B[3]; y++) for (let x = B[0]; x <= B[2]; x++){ const qx = x + 0.5 - x0, qy = y + 0.5 - y0, u = (qx*c + qy*s)/rx, v = (-qx*s + qy*c)/ry, d = u*u + v*v; if (d > 1) continue; const nx = u*c - v*s, ny = u*s + v*c; let n = (nx*LXs + ny*LYs)*0.95 + Math.sqrt(1 - d)*0.42; const i = y*this.w + x; if (det){ const q = det(u, v, n); if (q !== undefined){ if (q > 99){ this.c[i] = q; this.g[i] = g; continue; } n = q; } } this.c[i] = tono(R, n); this.g[i] = g; }
  return g;
};
// Curva cerrada o abierta que pasa por los puntos; un tercer valor verdadero marca esquina viva
function curva(P, cerrada, paso){
  const n = P.length, o = [], q = paso || 5, at = (i)=> cerrada ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  for (let i = 0; i < (cerrada ? n : n - 1); i++){ const p1 = at(i), p2 = at(i + 1), p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2); for (let k = 0; k < q; k++){ const t = k/q, t2 = t*t, t3 = t2*t; o.push([0.5*(2*p1[0] + (p2[0] - p0[0])*t + (2*p0[0] - 5*p1[0] + 4*p2[0] - p3[0])*t2 + (3*p1[0] - p0[0] - 3*p2[0] + p3[0])*t3), 0.5*(2*p1[1] + (p2[1] - p0[1])*t + (2*p0[1] - 5*p1[1] + 4*p2[1] - p3[1])*t2 + (3*p1[1] - p0[1] - 3*p2[1] + p3[1])*t3)]); } }
  if (!cerrada) o.push(P[n - 1].slice(0, 2)); return o;
}
// Relleno de polígono por líneas. col: color o función(x, y) → color. solo: recorta a un grupo ya pintado
Pix.prototype.poli = function(P, col, solo, g){
  let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const p of P){ y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  if (!solo && !g) g = this.grupo(); const B = solo ? [Math.max(1, x0 | 0), Math.max(1, y0 | 0), Math.min(this.w - 2, Math.ceil(x1)), Math.min(this.h - 2, Math.ceil(y1))] : this.caja(x0, y0, x1, y1), fn = typeof col === 'function', X = [], n = P.length;
  for (let y = B[1]; y <= B[3]; y++){ const Y = y + 0.5; X.length = 0; for (let i = 0; i < n; i++){ const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= Y) !== (b[1] <= Y)) X.push(a[0] + (Y - a[1])/(b[1] - a[1])*(b[0] - a[0])); } X.sort((a, b)=> a - b);
    for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(B[0], Math.ceil(X[k] - 0.5)); x <= Math.min(B[2], Math.ceil(X[k + 1] - 0.5) - 1); x++){ const i = y*this.w + x; if (solo && (solo.has ? !solo.has(this.g[i]) : this.g[i] !== solo)) continue; const c = fn ? col(x, y) : col; if (!c) continue; this.c[i] = c; if (!solo) this.g[i] = g; } }
  return g;
};
Pix.prototype.forma = function(P, col, solo, g){ return this.poli(curva(P, true), col, solo, g); };
// Trazo de grosor variable (en píxeles) por una curva abierta
Pix.prototype.trazo = function(P, col, w0, w1, solo, recta){
  const Q = recta ? P : curva(P, false, 6); w0 = w0 || 1; w1 = w1 === undefined ? w0 : w1; const n = Q.length - 1;
  for (let i = 0; i < n; i++){ const a = Q[i], b = Q[i + 1], L = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))*1.6)); for (let k = 0; k <= L; k++){ const t = k/L, x = a[0] + (b[0] - a[0])*t, y = a[1] + (b[1] - a[1])*t, w = w0 + (w1 - w0)*(i + t)/n; if (w <= 1.3) this.pon(x, y, col, solo); else { const r = w/2; for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if ((xx + 0.5 - x)**2 + (yy + 0.5 - y)**2 <= r*r + 0.15) this.pon(xx, yy, col, solo); } } }
};
// Tela: malla paramétrica pos(u,v) con color(u,v) → tono
Pix.prototype.tela = function(nu, nv, pos, R, tn, g){
  if (!g) g = this.grupo(); const V = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ const p = pos(i/nu, j/nv); V.push(p); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const B = this.caja(x0, y0, x1, y1), W = this.w;
  const tri = (a, b, c, ua, va, ub, vb, uc, vc)=>{ const d = (b[0] - a[0])*(c[1] - a[1]) - (c[0] - a[0])*(b[1] - a[1]); if (Math.abs(d) < 1e-4) return; const ax = Math.max(B[0], Math.floor(Math.min(a[0], b[0], c[0]))), bx = Math.min(B[2], Math.ceil(Math.max(a[0], b[0], c[0]))), ay = Math.max(B[1], Math.floor(Math.min(a[1], b[1], c[1]))), by = Math.min(B[3], Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++){ const px = x + 0.5, py = y + 0.5, w1 = ((px - a[0])*(c[1] - a[1]) - (c[0] - a[0])*(py - a[1]))/d, w2 = ((b[0] - a[0])*(py - a[1]) - (px - a[0])*(b[1] - a[1]))/d; if (w1 < -0.004 || w2 < -0.004 || w1 + w2 > 1.004) continue; const u = ua + (ub - ua)*w1 + (uc - ua)*w2, v = va + (vb - va)*w1 + (vc - va)*w2, q = tn(u, v); if (q === null) continue; const i = y*W + x; this.c[i] = q > 99 ? q : tono(R, q); this.g[i] = g; } };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const k = j*(nu + 1) + i, a = V[k], b = V[k + 1], c = V[k + nu + 1], d = V[k + nu + 2], u0 = i/nu, u1 = (i + 1)/nu, v0 = j/nv, v1 = (j + 1)/nv; tri(a, b, c, u0, v0, u1, v0, u0, v1); tri(b, d, c, u1, v0, u1, v1, u0, v1); }
  return g;
};
// Mechón: cuerpo curvo que acaba en punta. an: dirección, L: largo, w: ancho, cu: curvatura
Pix.prototype.mechon = function(x, y, an, L, w, cu, R, g, tb){
  const A = [], Bb = []; for (let i = 0; i <= 7; i++){ const t = i/7, a = an + cu*t, px = x + Math.cos(an + cu*t*0.5)*L*t, py = y + Math.sin(an + cu*t*0.5)*L*t, r = w*0.5*(1 - t)**0.8*(0.82 + 0.5*t*(1 - t)*2); A.push([px + Math.cos(a - Math.PI/2)*r, py + Math.sin(a - Math.PI/2)*r]); Bb.push([px + Math.cos(a + Math.PI/2)*r, py + Math.sin(a + Math.PI/2)*r]); }
  if (!g) g = this.grupo(); const P = A.concat(Bb.reverse()), ca = Math.cos(an + cu*0.5), sa = Math.sin(an + cu*0.5), sg = (-sa*LXs + ca*LYs) > 0 ? 1 : -1; tb = tb || 0;
  this.poli(P, (px, py)=>{ const l = ((px + 0.5 - x)*ca + (py + 0.5 - y)*sa)/L, s = (-(px + 0.5 - x)*sa + (py + 0.5 - y)*ca)/(w*0.5*(1 - l*0.8) + 0.5) - cu*l*(1 - l)*0.6; return tono(R, 0.28 + s*sg*0.62 + (l - 0.45)*0.45 + tb); }, 0, g); return g;
};
// Contorno exterior y líneas interiores entre piezas de distinto grupo
Pix.prototype.contorno = function(col, k){
  const W = this.w, C = this.c, G = this.g, x0 = Math.max(1, this.x0 - 1), x1 = Math.min(W - 2, this.x1 + 1), y0 = Math.max(1, this.y0 - 1), y1 = Math.min(this.h - 2, this.y1 + 1), cam = []; k = k === undefined ? 0.5 : k;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++){ const i = y*W + x, g = G[i], a = G[i - 1], b = G[i + 1], c = G[i - W], d = G[i + W]; if (!g){ if (a || b || c || d) cam.push(i, col); } else if (a > g || b > g || c > g || d > g){ const v = C[i]; if ((v >>> 24) === LUZ_A) continue; cam.push(i, ((ALFA << 24) | (((v >> 16 & 255)*k + (col >> 16 & 255)*(1 - k)*0.8) << 16) | (((v >> 8 & 255)*k + (col >> 8 & 255)*(1 - k)*0.8) << 8) | ((v & 255)*k + (col & 255)*(1 - k)*0.8)) >>> 0); } }
  for (let i = 0; i < cam.length; i += 2) C[cam[i]] = cam[i + 1];
};
// Copia a un lienzo normal (retratos, menús)
Pix.prototype.aLienzo = function(c){ const [cc, g] = c ? [c, c.getContext('2d')] : lienzo(this.w, this.h); if (c && (c.width !== this.w || c.height !== this.h)){ c.width = this.w; c.height = this.h; } const d = g.createImageData(this.w, this.h), o = new Uint32Array(d.data.buffer); for (let i = 0; i < o.length; i++) o[i] = this.c[i] ? (this.c[i] | 0xff000000) >>> 0 : 0; g.putImageData(d, 0, 0); return cc; };
