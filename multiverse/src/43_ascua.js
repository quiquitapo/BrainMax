// =====================================================================
//  ASCUA (personaje original): forjadora con un brazo-horno descomunal
//  Esmalte turquesa, cobre, piel morena y trenza violeta de punta ardiente
// =====================================================================
const RAMPAS = {
  piel:ramp('#4a2420', '#7d4433', '#ad6a49', '#d3946a', '#f2c79c'), pelo:ramp('#1c1030', '#38205c', '#5b3790', '#8a5fc4', '#c9a4f0'), esmalte:ramp('#06282f', '#0c4d56', '#14808a', '#35b9b8', '#a8f2e4'),
  cobre:ramp('#3f1a10', '#7a351b', '#b8602c', '#e59a55', '#ffdca4'), cuero:ramp('#14101a', '#262030', '#3d3449', '#5d5069', '#8d7f9a'), crema:ramp('#5e4a44', '#94796a', '#cdb298', '#ecdabd', '#fffaea')
};
const COL = { borde:abgr('#0b0610'), blanco:abgr('#ffffff'), negro:abgr('#0c0710'), boca:abgr('#4c0f1c'), iris:abgr('#1fc7b4'), brasa:brillo('#ff5a1c'), fuego:brillo('#ff9a2a'), fuego2:brillo('#ffe39a') };
const POSX = PIX_N/2, POSY = Math.round(PIX_N*0.76), ANCHO_A = [4.0, 2.0];
// boca: 0 cerrada · 1 entreabierta · 2 abierta · 3 grito · 4 dientes · 5 sonrisa     ojos: 0 normal · 1 cerrados · 2 furia
function expresion(f){
  const t = T_JUEGO + (f.semilla || 0)*3, e = f.est; let boca = 0, ojos = 0;
  if (['dano', 'aire', 'proy'].includes(e)){ boca = e === 'proy' ? 3 : 4; ojos = 1; } else if (e === 'ko' || e === 'suelo'){ ojos = 1; boca = 1; }
  else if (['transforma', 'canon', 'estallido', 'choque', 'danzaFin'].includes(e) || (e === 'rayo' && f.rayoOn) || (e === 'cargado' && f.hecho)){ boca = 3; ojos = 2; }
  else if (['golpe', 'persigue', 'danza', 'cargado', 'rayo', 'bloquea', 'paso'].includes(e)){ boca = 4; ojos = 2; } else if (ganador === f) boca = 5;
  if (f.hablaT > 0) boca = f.hablaV || 0; if (!ojos && ((t*0.31) % 1) < 0.035) ojos = 1; return { boca, ojos };
}
function dibujaAscua(f, P, ox, oy, D){
  const s = PJ[f.pj].esc*(f.escExtra || 1), J = esqueleto(f.pose, s, ANCHO_A), c = f.cara || 1; f.J = J; D = D || PIX_D; ox = ox === undefined ? POSX : ox; oy = oy === undefined ? POSY : oy;
  const Q = {}; for (const n in J) if (n !== 'angCab') Q[n] = [ox + J[n][0]*c*D, oy + J[n][1]*D];
  const k = s*D, t = T_JUEGO + (f.semilla || 0), ex = expresion(f), F = !!f.forma, V = clamp((f.vx || 0)*c/420, -0.7, 1.25), on = F ? 1 : clamp(f.brilloPuno || 0, 0, 1), R = RAMPAS;
  const tr = (a, b, p, Rm, det, g)=> P.tramo(a, b, p.map((q)=> c > 0 ? [q[0], q[2]*k, q[1]*k] : [q[0], q[1]*k, q[2]*k]), Rm, det && ((u, n, v, l, z)=> det(u, -n*c, v, l, z)), g);
  const pt = (a, b, r, u, n)=>{ const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [a[0] + dx*u + dy/L*n*r*k*c, a[1] + dy*u - dx/L*n*r*k*c]; };
  const an = J.angCab, ca = Math.cos(an), sa = Math.sin(an), r = 6.0*k, h = (u, v)=> [Q.cab[0] + (u*ca - v*sa)*r*c, Q.cab[1] + (u*sa + v*ca)*r], H = (L)=> L.map((p)=>{ const q = h(p[0], p[1]); q.push(p[2]); return q; }), ang = (a)=> c > 0 ? a + an : Math.PI - (a + an);
  P.limpia();
  trenza(); pasoTono = -0.28; brazoFino(); pasoTono = -0.22; pierna('B'); pasoTono = 0; pierna('F'); torso(); cabezaA(); horno(); P.contorno(COL.borde); return J;

  // trenza larga: eslabones que siguen el movimiento y acaban en una llama
  function trenza(){ const o = h(-0.75, -0.1), n = 9; let x = o[0], y = o[1]; for (let i = 0; i < n; i++){ const u = i/n, a = Math.PI*0.5 + (0.35 + Math.max(0, V)*0.95 + Math.sin(t*3.4 - i*0.6)*0.16 + clamp(-(f.vz || 0)/700, -1, 1)*0.8)*1, L = 2.7*k; const nx = x - Math.sin(a - Math.PI/2)*L*c, ny = y + Math.cos(a - Math.PI/2)*L; P.bola((x + nx)/2, (y + ny)/2, (2.1 - u*0.8)*k, (1.55 - u*0.4)*k, Math.atan2(ny - y, nx - x) + (i % 2 ? 0.5 : -0.5), R.pelo, null, i % 2 ? P.grupo() : 0); x = nx; y = ny; }
    P.bola(x, y, 1.3*k, 1.1*k, 0, R.cobre); const g = P.grupo(); for (let i = 0; i < 3; i++) P.mechon(x, y, c > 0 ? 2.2 - i*0.45 : Math.PI - 2.2 + i*0.45, (3.4 + Math.sin(t*14 + i*2)*0.9)*k*(F ? 1.6 : 1), 2*k, 0.3, [COL.brasa, COL.fuego, COL.fuego2], g); }
  function mano(m, e, Rm, w){ const a = Math.atan2(m[1] - e[1], m[0] - e[0]), ux = Math.cos(a), uy = Math.sin(a), g = P.grupo(); P.bola(m[0] + ux*w*0.3*k, m[1] + uy*w*0.3*k, w*1.1*k, w*k, a, Rm, null, g); for (let i = -1; i <= 1; i++){ const q = i*0.5*w*k; P.trazo([[m[0] + ux*w*0.7*k - uy*q, m[1] + uy*w*0.7*k + ux*q], [m[0] + ux*w*1.25*k - uy*q, m[1] + uy*w*1.25*k + ux*q]], Rm[0], 1, 1, g, true); } }
  function brazoFino(){ const g = P.grupo(); tr(Q.hB, Q.cB, [[0, 1.9, 1.9], [0.4, 2.0, 1.9], [1, 1.45, 1.45]], R.piel, null, g); tr(Q.cB, Q.mB, [[0, 1.5, 1.5], [0.3, 1.8, 1.7], [1, 1.25, 1.25]], R.crema, (u, n, v)=> Math.sin(u*34 + n*2) > 0.6 ? v - 0.5 : v, g); mano(Q.mB, Q.cB, R.piel, 1.45); }
  function pierna(q){ const A = Q['i' + q], B = Q['r' + q], S = Q['p' + q], M = [lerp(B[0], S[0], 0.74), lerp(B[1], S[1], 0.74)], dx = S[0] - B[0], dy = S[1] - B[1], l = Math.hypot(dx, dy) || 1, ux = dx/l, uy = dy/l, fx = uy*c, fy = -ux*c, z = (a, b)=> [S[0] + fx*a*k + ux*b*k, S[1] + fy*a*k + uy*b*k];
    const gb = P.grupo(); P.forma([z(-2.2, -4), z(2.3, -4), z(3.4, -2.3), z(5.8, -1.3), z(6.2, 0.6, 1), z(-2.6, 0.6, 1), z(-2.8, -1.4)], (x, y)=>{ const w = ((x - S[0])*ux + (y - S[1])*uy)/k; return tono(R.cobre, 0.45 - w*0.18 - (w > -0.3 ? 0.8 : 0)); }, 0, gb);
    const g = P.grupo(); tr(A, B, [[0, 3.4, 3.5], [0.4, 3.5, 3.1], [1, 2.1, 2.1]], R.cuero, (u, n, v)=> Math.abs(n - 0.55 + u*0.3) < 0.09 ? v + 0.4 : v, g);
    tr(B, M, [[0, 2.2, 2.2], [0.25, 2.8, 2.8], [0.85, 2.2, 2.2], [1, 2.3, 2.3]], R.esmalte, (u, n, v)=> Math.abs(u - 0.2) < 0.045 || (u > 0.93 && u < 0.99) ? v - 0.9 : u >= 0.99 ? tono(R.cobre, v) : u < 0.16 ? tono(R.cobre, v + 0.1) : Math.abs(n - 0.25) < 0.08 ? v + 0.45 : v); }
  function torso(){ const a = Q.cue, b = Q.cad, g = tr(a, b, [[0, 2.4, 2.4], [0.16, 4.5, 4.4], [0.38, 4.5, 4.1], [0.72, 2.8, 2.8], [1, 3.6, 3.7]], R.esmalte, (u, n, v)=>{
      if (u > 0.86) return tono(R.cobre, v + (Math.abs(u - 0.93) < 0.02 ? -0.8 : 0.1)); if (u > 0.52) return tono(R.cuero, v - (Math.sin(u*62) > 0.6 ? 0.45 : 0)); if (u > 0.48) return tono(R.cobre, v + 0.15); if (Math.abs(n - 0.16 - (u - 0.1)*0.5) < 0.05) return v - 0.6; return v; });
    // válvula del pecho en forma de rombo
    const o = pt(a, b, 4.2, 0.3, 0.3), w = 1.7*k, q = 0.75 + 0.2*Math.sin(t*5); P.poli([[o[0], o[1] - w*1.25], [o[0] + w, o[1]], [o[0], o[1] + w*1.25], [o[0] - w, o[1]]], R.cobre[2], g); P.poli([[o[0], o[1] - w*q], [o[0] + w*0.7*q, o[1]], [o[0], o[1] + w*q], [o[0] - w*0.7*q, o[1]]], F ? COL.fuego2 : COL.fuego, g);
    // faldón de herrera, corto y con remaches
    const gf = P.grupo(); P.tela(6, 5, (u, v)=>{ const e = v*9.5*k, dr = [-Math.sin(J_rot())*c, Math.cos(J_rot())], x0 = lerp(-3.7, 3.7, u)*k*(1 + v*0.3); return [b[0] + x0*Math.abs(dr[1]) + dr[0]*e - V*v*4*k*c + Math.sin(t*4 - v*3 + u*4)*v*0.8*k, b[1] + dr[1]*e + x0*dr[0]*0.6]; }, R.cuero, (u, v)=> v > 0.9 ? tono(R.cobre, 0.4) : 0.25 + Math.sin(u*12)*0.4 + (Math.abs(v - 0.2) < 0.05 && Math.sin(u*30) > 0.4 ? 0.6 : 0), gf);
    tr([Q.cue[0], Q.cue[1] + k], [lerp(Q.cue[0], Q.cab[0], 0.6), lerp(Q.cue[1], Q.cab[1], 0.6)], [[0, 1.8, 1.8], [1, 1.5, 1.5]], R.piel); }
  function J_rot(){ return f.pose.rot || 0; }
  function cabezaA(){
    const o = h(0, 0), g = P.grupo(); P.forma(H([[-0.5, -0.5], [0.1, -0.85], [0.64, -0.62], [0.78, -0.15], [0.84, 0.22], [0.7, 0.5], [0.52, 0.86], [0.2, 0.96], [-0.3, 0.6], [-0.55, 0.1]]), (x, y)=> tono(R.piel, 0.42 + ((x - o[0])*LXs + (y - o[1])*LYs*0.6)/r*0.6), 0, g);
    for (const [u, w] of [[0.18, 0.21], [0.64, 0.14]]){ if (ex.ojos === 1){ P.trazo(H([[u - w, 0.06], [u, 0.13], [u + w, 0.06]]), COL.negro, 1, 1, g); continue; } P.forma(H([[u - w, -0.04], [u, -0.17], [u + w, -0.05], [u + w*0.7, 0.18], [u - w*0.7, 0.18]]), COL.blanco, g); const e = h(u + 0.05, 0.02); P.bola(e[0], e[1], Math.max(0.8, 0.1*r), 0.15*r, 0, [F ? COL.fuego : COL.iris], null, g); P.trazo(H([[u - w*1.2, -0.05], [u, -0.2], [u + w, -0.09]]), COL.negro, 1, 1, g); }
    const en = ex.ojos === 2 ? 0.1 : 0; P.trazo(H([[-0.06, -0.36], [0.34, -0.3 + en]]), R.pelo[0], 1.5, 1, g, true); P.trazo(H([[0.54, -0.3 + en], [0.78, -0.38]]), R.pelo[0], 1.2, 1, g, true);
    P.trazo(H([[-0.02, 0.36], [0.3, 0.34]]), R.cobre[3], 1, 1, g, true); const nz = h(0.74, 0.3); P.pon(nz[0], nz[1], R.piel[1], g); boca(g);
    // sien rapada, cresta ladeada y lupa de forja sobre la frente
    const gp = P.grupo(); P.forma(H([[-0.66, 0.3], [-0.92, -0.25], [-0.78, -0.86], [-0.1, -1.18], [0.56, -1.02], [0.82, -0.5], [0.42, -0.55], [-0.12, -0.42], [-0.34, 0.05]]), (x, y)=> tono(R.pelo, 0.2 + ((x - o[0])*LXs + (y - o[1])*LYs)/r*0.6 + (Math.sin((x - o[0])*0.8 + (y - o[1])*1.6) > 0.7 ? 0.3 : 0)), 0, gp);
    [[-0.3, -0.9, -2.3, 1.0], [0.05, -1.0, -1.75, 1.05], [0.4, -0.92, -1.1, 0.95], [0.62, -0.7, -0.3, 0.75]].forEach((m, i)=>{ const q = h(m[0], m[1]); P.mechon(q[0], q[1], ang(m[2] - V*0.2 + Math.sin(t*2.5 + i)*0.04), m[3]*r, 0.62*r, 0.55*c, R.pelo, i % 2 ? P.grupo() : gp, i*0.06); });
    P.trazo(H([[-0.72, -0.3], [-0.1, -0.62], [0.72, -0.58]]), R.cuero[2], 2, 2, P.grupo()); for (const u of [0.12, 0.6]){ const q = h(u, -0.62); P.bola(q[0], q[1], 0.23*r, 0.23*r, 0, R.cobre, (a, b, n)=> a*a + b*b < 0.4 ? (F ? COL.fuego2 : R.esmalte[a + b < 0 ? 4 : 3]) : n); } }
  function boca(g){ const b = ex.boca, u = 0.46, v = 0.6, w = 0.2; if (!b || b === 5){ P.trazo(H([[u - w, v + (b ? -0.08 : 0.02)], [u, v + (b ? 0.06 : 0)], [u + w, v - (b ? 0.12 : 0.02)]]), COL.negro, 1, 1, g); return; } const q = [0, 0.1, 0.2, 0.3, 0.13][b]; P.forma(H([[u - w, v - 0.05], [u, v - q*0.7], [u + w, v - 0.05], [u + w*0.6, v + q], [u - w*0.6, v + q]]), b === 4 ? COL.blanco : COL.boca, g); if (b === 3) P.trazo(H([[u - w*0.7, v - 0.1], [u + w*0.7, v - 0.1]]), COL.blanco, 1, 1, g, true); }
  // brazo-horno: hombro de caldera con chimenea, cilindro enorme con rejilla y puño de yunque
  function horno(){ const a = Q.hF, e = Q.cF, m = Q.mF, A = Math.atan2(m[1] - e[1], m[0] - e[0]);
    tr(a, e, [[0, 2.3, 2.3], [1, 2.2, 2.2]], R.cuero, (u, n, v)=> Math.sin(u*28) > 0.4 ? v - 0.5 : v); const gs = P.grupo(); P.tramo([a[0] - 1.6*k*c, a[1] - 2*k], [a[0] - 3.2*k*c, a[1] - 6*k], [[0, 1.0*k, 1.0*k], [0.75, 1.0*k, 1.0*k], [1, 1.4*k, 1.4*k]], R.cobre, null, gs);
    P.bola(a[0], a[1] - 0.3*k, 3.9*k, 3.4*k, 0, R.esmalte, (u, v, n)=> v > 0.45 ? tono(R.cobre, n + 0.2) : Math.abs(v - 0.38) < 0.08 ? n - 0.8 : n);
    const f1 = [m[0] + Math.cos(A)*0.6*k, m[1] + Math.sin(A)*0.6*k]; tr(e, f1, [[0, 2.6, 2.6], [0.2, 3.9, 3.7], [0.82, 4.4, 4.2], [1, 3.6, 3.6]], R.esmalte, (u, n, v)=>{ if (u < 0.16 || u > 0.86) return tono(R.cobre, v + 0.1); if (Math.abs(u - 0.19) < 0.025 || Math.abs(u - 0.83) < 0.025) return v - 1; if (u > 0.3 && u < 0.72 && Math.abs(n) < 0.46) return Math.sin(u*44) > 0 ? (on > 0.4 ? COL.fuego2 : Math.sin(t*4 + u*9) > 0.3 ? COL.fuego : COL.brasa) : R.cuero[0]; return v; });
    const g = P.grupo(), x = m[0] + Math.cos(A)*3.2*k, y = m[1] + Math.sin(A)*3.2*k; P.bola(x, y, 3.0*k, 3.3*k, A, R.cobre, (u, v, n)=> u > 0.1 && Math.abs(Math.sin(v*4.6 + 1.57)) < 0.2 ? n - 0.9 : u > 0.62 && on > 0.3 ? COL.fuego2 : n, g); }
}
