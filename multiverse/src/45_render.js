// =====================================================================
//  CÁMARA
// =====================================================================
const cam = { x:MUNDO.w/2, y:MUNDO.h/2, z:20, dist:760, pitch:0.74, yaw:0, fov:0.6, roll:0, modo:'pelea', cine:null };
let temblorF = 0, temblorT = 0, paron = 0, lentoT = 0, lentoK = 1, empX = 0, empY = 0, oscuro = 0, oscuroObj = 0, relampago = 0, relampagoT = 5, tFondo = 0;
function temblor(f, t){ if (AJ.temblor === 'no') return; temblorF = Math.max(temblorF, f); temblorT = Math.max(temblorT, t || 0.25); }
function hitStop(t){ paron = Math.max(paron, t); }
function camaraLenta(k, t){ if (lentoT <= 0 || k <= lentoK){ lentoK = k; lentoT = Math.max(lentoT, t); } }
function empujaCam(x, y, k){ if (AJ.temblor === 'no') return; empX += x*k; empY += y*k; }
function destello(c, k){ POST.flash = Math.max(POST.flash, k*(AJ.temblor === 'no' ? 0.35 : 0.8)); POST.flashC = col3(c).map((v)=> Math.sqrt(v)); }
let impT = 0;
function impactoFoto(c){ if (AJ.temblor === 'no') return; impT = 0.085; POST.flashC = col3(c).map((v)=> Math.sqrt(v)); }      // fotograma de impacto en blanco y negro
function focoDe(f){ if (f.est === 'meteoro' && f.fase2 !== 'cae') return [f.tx, f.ty, 0]; if (f.est === 'eclipse' && f.ecObj) return [f.ecObj.x, f.ecObj.y, f.ecObj.z]; return [f.x, f.y, Math.min(f.z, 260)]; }
const vertical = ()=> CH > CW;
let camLejos = 0;      // si se separan mucho, la cámara se queda con el jugador y una flecha señala al rival
function camaraPelea(dt, salto){
  const a = focoDe(P1), b = P2 ? focoDe(P2) : a;
  let sx = Math.abs(a[0] - b[0]), sy = Math.abs(a[1] - b[1]), sz = Math.abs(a[2] - b[2]);
  const asp = CW/CH, th = Math.tan(cam.fov/2), marg = vertical() ? 120 : 300;
  let d = Math.max((sx + marg)/(2*th*asp), (sy*0.72 + sz*0.6 + 250)/(2*th)*(vertical() ? 0.8 : 1));
  for (const f of luchadores){ if (f.est === 'canon' || f.est === 'choque') d = Math.max(d, 820); if (f.est === 'meteoro') d = Math.max(d, 900); if (f.est === 'rayo') d = Math.max(d, 640); if (f === P1 && f.apunta === 'c') d = Math.max(d, 700); }
  const dm = vertical() ? 1200 : 1450; camLejos = lerp(camLejos, d > dm && modoJuego !== 'duo' ? clamp((d - dm)/500, 0, 1) : 0, 1 - Math.exp(-4*dt)); d = clamp(d, vertical() ? 620 : 390, modoJuego === 'duo' ? 2100 : dm);
  if (fase === 'ko' && faseT < 1.6) d *= 0.72;
  const k = salto ? 1 : 1 - Math.exp(-(d > cam.dist ? 7 : 2.4)*dt), k2 = salto ? 1 : 1 - Math.exp(-7.5*dt);
  cam.dist = lerp(cam.dist, d, k);
  const mz = (a[2] + b[2])*0.42 + 22, cx = fase === 'ko' && ganador ? lerp((a[0] + b[0])/2, rival(ganador).x, 0.6) : lerp((a[0] + b[0])/2, a[0]*0.8 + b[0]*0.2, camLejos), cy = lerp((a[1] + b[1])/2, a[1]*0.8 + b[1]*0.2, camLejos) + (tactilVisible ? vertical() ? 46 : 14 : 0);
  cam.x = lerp(cam.x, cx, k2); cam.y = lerp(cam.y, cy, k2); cam.z = lerp(cam.z, mz, k2);
  cam.pitch = lerp(cam.pitch, clamp(0.47 + (cam.dist - 400)*0.00028, 0.45, 0.86), salto ? 1 : 1 - Math.exp(-3*dt));
  cam.yaw = lerp(cam.yaw, clamp((a[1] - b[1])*(a[0] > b[0] ? 1 : -1)*0.0003, -0.09, 0.09), salto ? 1 : 1 - Math.exp(-1.6*dt)); cam.fov = lerp(cam.fov, 0.6, salto ? 1 : 1 - Math.exp(-6*dt));
}
function camaraFondo(dt){                               // menús: vuelo lento a pie de calle
  tFondo += dt; const u = tFondo*0.03; if (es2D()){ cam.x = CENTRO.x + Math.sin(u*0.8)*420; cam.y = 60; cam.z = 40; cam.dist = 620; cam.fov = 0.6; return; }
  cam.x = BLOQUE*2 + 30 + Math.sin(u)*22; cam.y = BLOQUE*2 - 120 + Math.cos(u*0.7)*80; cam.z = 92; cam.dist = 560; cam.pitch = 0.15 + Math.sin(u*0.9)*0.035; cam.yaw = -0.16 + Math.sin(u*0.6)*0.14; cam.fov = 0.9;
}
function camaraCine(dt){
  const c = cam.cine; c.t += dt; const u = clamp(c.t/c.dur, 0, 1), e = c.lineal ? u : suave(0, 1, u), f = c.f, s = f.cara, L = (a, b)=> lerp(a, b, e);
  cam.x = f.x + L(c.a[0], c.b[0])*s; cam.y = f.y + L(c.a[1], c.b[1]); cam.z = f.z + L(c.a[2], c.b[2]); cam.dist = L(c.a[3], c.b[3])*(vertical() ? 1.45 : 1); cam.pitch = L(c.a[4], c.b[4]); cam.yaw = L(c.a[5], c.b[5])*s; cam.fov = 0.6;
  if (c.t >= c.dur){ const fin = c.fin; cam.cine = null; if (fin) fin(); }
}
function calculaCamara(){
  let tx = 0, ty = 0; if (temblorF > 0 && modo !== 'pausa'){ const k = temblorF*cam.dist*0.00055; tx = Math.sin(T_REAL*83)*k + Math.sin(T_REAL*47)*k*0.5; ty = Math.sin(T_REAL*71 + 2)*k + Math.sin(T_REAL*39)*k*0.5; }
  if (es2D()){ camara2D(tx, ty); return; }
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const obj = [cam.x + tx + empX, cam.y + empY, cam.z + ty], ojo = [obj[0] + sy*cp*cam.dist, obj[1] + cy*cp*cam.dist, Math.max(6, obj[2] + sp*cam.dist)];
  const V = M4.mira(ojo, obj, [Math.sin(cam.roll), 0, Math.cos(cam.roll)]), Pm = M4.persp(cam.fov*(vertical() ? 1.35 : 1), CW/CH, 8, 5200), VP = M4.mul(Pm, V);
  COM.VPa = COM.VP || VP; COM.VP = VP; COM.IV = M4.inv(VP); COM.cam = ojo; COM.der = [V[0], V[4], V[8]]; COM.arr = [V[1], V[5], V[9]]; COM.obj = obj;
}
function aPantalla(x, y, z){ if (!COM.VP) return [-999, -999]; const p = M4.ap(COM.VP, [x, y, z]); if (p[3] <= 0) return [-999, -999]; return [(p[0]/p[3]*0.5 + 0.5)*CW, (0.5 - p[1]/p[3]*0.5)*CH]; }
function pantallaAMundo(px, py, h){                       // corta el rayo del ratón con el suelo
  const nx = px/CW*2 - 1, ny = 1 - py/CH*2, a = M4.ap(COM.IV, [nx, ny, -1]), b = M4.ap(COM.IV, [nx, ny, 1]), A = a.map((v)=> v/a[3]), B = b.map((v)=> v/b[3]), t = ((h || 0) - A[2])/(B[2] - A[2]); return { x:A[0] + (B[0] - A[0])*t, y:A[1] + (B[1] - A[1])*t };
}

// =====================================================================
//  EL FOTOGRAMA
// =====================================================================
let mapasT = -1;
function pintaMapasPronto(){ mapasT = 0.25; }
function iniciaRender(){
  vaoVacio = gl.createVertexArray(); TX.ruido = creaRuido(); TX.atlas = creaAtlas(); TX.grietas = creaTexGrietas();
  creaModelos(); recompila(); creaFxGL(); creaSprites();
}
function recompila(){ creaPost(); creaProgMundo(); creaProg2D(); creaSombra(); RT.w = 0; creaObjetivos(); }
function cambiaCalidad(n){ nivelCalidad(n); recompila(); }
const esfera = (x, y, z, r)=>{ const m = COM.VP; for (let i = 0; i < 3; i++) for (const s of [1, -1]){ if (i === 2 && s === 1) continue; const a = m[3] + s*m[i], b = m[7] + s*m[i + 4], c = m[11] + s*m[i + 8], d = m[15] + s*m[i + 12]; if (a*x + b*y + c*z + d < -r*Math.hypot(a, b, c)) return false; } return true; };
function preparaInst(){
  for (const k in MOD) MOD[k].c = 0;
  const cx = COM.obj[0], cy = COM.obj[1], R = 1500 + cam.dist*0.6;
  for (const L of [arboles, farolas, cosas, coches]) for (const c of L){
    if (Math.abs(c.x - cx) > R || Math.abs(c.y - cy) > R || !esfera(c.x, c.y, c.z + 30, 80)) continue;
    pushInst(MOD[c.tipo], c.x, c.y, c.z, c.esc, c.rot, c.inc, c.tipo === 'coche' || c.tipo === 'furgon' ? c.rot + c.incA : c.incA, 0, c.col);
  }
  for (const e of escombrosFijos) if (esfera(e.x, e.y, e.z, 40)) pushInst(e.an > 2 ? MOD.cubo : MOD.roca, e.x, e.y, e.z, e.s, e.rot, e.inc, e.incA, 0, e.col, e.an);
  for (const p of proyJ) if (p.tipo === 'roca'){ pushInst(MOD.roca, p.x, p.y, Math.max(p.z, 3), p.s*2.7, p.rot, p.rot*1.3, 1, 0, hexRgb(p.col)); luzF(p.x, p.y, p.z, 70, [0.2, 1, 0.55], 1); }
  loteFx0 = LOTE.n; loteFx();
  for (const k in MOD){ const m = MOD[k]; if (!m.c) continue; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, m.d.subarray(0, m.c*12), gl.DYNAMIC_DRAW); }
}
let loteFx0 = 0;
function dibujaInst(){ for (const k in MOD){ const m = MOD[k]; if (!m.c) continue; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); } }
const AG = new Float32Array(40);
function uniEdif(P, b){
  const U = P.U; let h = 0, ix = 0, iy = 0, te = b.temb*0.9;
  if (b.cae){ const k = clamp(b.caeT/1.35, 0, 1); h = b.fh*1.04*k*k; ix = b.incX*k; iy = b.incY*k; te = 1.8; }
  gl.uniform4f(U.uCae, h, ix, iy, te); gl.uniform2f(U.uCen, b.cx, b.cy);
  if (U.uAg){ AG.fill(0); b.aguj.forEach((q, i)=> AG.set(q, i*4)); gl.uniform4fv(U.uAg, AG); gl.uniform1f(U.uFl, Math.max(0, b.flash)*0.8); gl.uniform1f(U.uDano, b.etapa ? 1 : clamp(1 - b.hp/b.hpMax, 0, 1)*0.6); }
}
function dibujaCiudad(P, somb){
  usaP(P); if (P.U.uTex){ ponTex(4, TX.atlas); } if (P.U.uEsCorte) gl.uniform1f(P.U.uEsCorte, 1);
  for (const b of edificios){ if (!b.m) continue; if (!somb && !esfera(b.cx, b.cy, b.fh/2, Math.hypot(b.w, b.h, b.fh)*0.56 + 30)) continue; if (somb && Math.hypot(b.cx - COM.obj[0], b.cy - COM.obj[1]) > SOM.r*1.5) continue; uniEdif(P, b); gl.bindVertexArray(b.m.vao); gl.drawArrays(gl.TRIANGLES, 0, b.m.n); }
  for (const e of edifVol){ gl.uniform4f(P.U.uCae, -e.z, e.rot*0.5, 0, e.fase === 'sube' ? 2 : 0.5); gl.uniform2f(P.U.uCen, e.x0, e.y0); const VPo = somb ? COM.ShVP : COM.VP, T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, e.x - e.x0, e.y - e.y0, 0, 1]); gl.uniformMatrix4fv(somb ? P.U.uShVP : P.U.uVP, false, M4.mul(VPo, T)); if (P.U.uEsCorte) gl.uniform1f(P.U.uEsCorte, 0); if (e.m){ gl.bindVertexArray(e.m.vao); gl.drawArrays(gl.TRIANGLES, 0, e.m.n); } gl.uniformMatrix4fv(somb ? P.U.uShVP : P.U.uVP, false, VPo); if (P.U.uEsCorte) gl.uniform1f(P.U.uEsCorte, 1); luzF(e.x, e.y, e.z + 20, 420, [0.25, 1, 0.55], 3); }
  if (!somb && P.U.uCae){ gl.uniform4f(P.U.uCae, 0, 0, 0, 0); gl.uniform2f(P.U.uCen, 0, 0); AG.fill(0); gl.uniform4fv(P.U.uAg, AG); gl.uniform1f(P.U.uFl, 0); gl.uniform1f(P.U.uDano, 0); gl.bindVertexArray(MUN.lejos.vao); gl.drawArrays(gl.TRIANGLES, 0, MUN.lejos.n); }
}
function luzCom(){
  const m = mapa, r = relampago; COM.fot = (COM.fot || 0) + 1; COM.t = T_JUEGO % 1000; COM.sol = V3.norm(m.sol); const o = 1 - oscuro*0.85;
  COM.solC = m.solC.map((v)=> (v + r*2.2)*o); COM.cie = m.cie.map((v)=> (v + r*0.7)*o); COM.sue = m.sue.map((v)=> v*o); COM.nie = m.nie.map((v)=> (v + r*0.16)*o); COM.nieD = m.nieD; COM.moj = m.moj; COM.noche = m.noche*o; COM.mapa = MUN.mapa; COM.tinte = m.tinte; COM.exp = m.exp;
  // luces puntuales: las seis más importantes
  const L = lucesD.map((l)=> ({ x:l.x, y:l.y, z:l.z, r:l.r, c:l.c, k:l.k*Math.pow(l.vida/l.v0, 1.3) })).concat(lucesF).sort((a, b)=> b.k*b.r - a.k*a.r).slice(0, 6);
  const pl = COM.pl || (COM.pl = new Float32Array(24)), pc = COM.pc || (COM.pc = new Float32Array(18)); pl.fill(0); pc.fill(0); L.forEach((l, i)=>{ pl.set([l.x, l.y, l.z, l.r], i*4); pc.set(l.c.map((v)=> v*l.k), i*3); }); lucesF = [];
  const c = COM.corte || (COM.corte = new Float32Array(8)); c.fill(0); if (luchadores.length && modo !== 'menu') luchadores.forEach((f, i)=>{ if (i < 2) c.set([f.x, f.y, f.z + 24, cam.cine ? 100 : 88], i*4); });
  // sombra del sol centrada en la acción
  const R = SOM.r = clamp(cam.dist*0.72, 380, 1100), s = COM.sol, px = R*2/CAL.sombra, cx = Math.round(COM.obj[0]/px/4)*px*4, cy = Math.round((COM.obj[1] - R*0.18)/px/4)*px*4;
  COM.ShVP = M4.mul(M4.orto(R, R, 10, 2600), M4.mira([cx + s[0]*1300, cy + s[1]*1300, s[2]*1300], [cx, cy, 0], Math.abs(s[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]));
}
function render(dt){
  creaObjetivos();
  if (mapasT > 0){ mapasT -= dt; if (mapasT <= 0) pintaMapas(); }
  calculaCamara();
  for (const f of luchadores) if (!f.oculto) pintaSprite(f);
  preparaHabil(); luzCom(); preparaInst();
  // --- sombras ---
  ponTex(0, null); gl.bindFramebuffer(gl.FRAMEBUFFER, SOM.f); gl.viewport(0, 0, SOM.n, SOM.n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
  if (!es2D()) dibujaCiudad(PR.edifS, true); usaP(PR.instS); dibujaInst();
  usaP(PR.sprS); gl.bindVertexArray(vaoVacio); gl.uniform2f(PR.sprS.U.uTam, SPR.U, SPR.U); for (const f of luchadores) if (f.spr && !f.oculto){ ponTex(4, f.spr.tex); gl.uniform3f(PR.sprS.U.uPos, f.x, f.y, f.z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  // --- escena ---
  ponTex(1, TX.luz); ponTex(2, TX.ao); ponTex(3, TX.ruido); const prev = RT.ant; ponTex(4, prev || TX.atlas);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SOM.t);
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms ? RT.ms.f : RT.col.f); gl.viewport(0, 0, RT.w, RT.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  if (es2D()) dibuja2D(); else dibujaCiudad(PR.edif, false); gl.enable(gl.CULL_FACE); usaP(PR.inst); gl.uniform1f(PR.inst.U.uEsCorte, 1); AG.fill(0); gl.uniform4fv(PR.inst.U.uAg, AG); dibujaInst();
  gl.disable(gl.CULL_FACE); gl.bindVertexArray(vaoVacio);
  if (!es2D()){ usaP(PR.suelo); { const U = PR.suelo.U; ponTex(4, RT.refl ? RT.refl.t : TX.atlas); ponTex(5, TX.manz); gl.uniform3fv(U.uCalle, mapa.calle); if (U.uVPa) gl.uniformMatrix4fv(U.uVPa, false, RT.reflVP || COM.VP); gl.uniform4f(U.uRect, -2600, -2600, MUNDO.w + 2600, MUNDO.h + 2600); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  usaP(PR.cielo); gl.uniformMatrix4fv(PR.cielo.U.uIV, false, COM.IV); gl.uniform3fv(PR.cielo.U.uCen, mapa.cen.map((v)=> v*(1 - oscuro*0.8) + relampago*0.3)); gl.uniform3fv(PR.cielo.U.uHor, mapa.hor.map((v)=> v*(1 - oscuro*0.8) + relampago*0.4)); gl.uniform1f(PR.cielo.U.uGr, mapa.ceniza ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  dibujaMarcasGL();
  const n = LOTE.n; loteSuelo(); if (LOTE.n > n){ const g = LOTE.d.slice(n*16, LOTE.n*16), m = LOTE.n - n, tmp = LOTE.d.slice(0, n*16); LOTE.d.set(g); LOTE.n = m; dibujaLote(); LOTE.d.set(tmp); LOTE.n = n; }
  for (const f of luchadores.slice().sort((a, b)=> a.y - b.y)) dibujaLuchadorGL(f);
  dibujaHacesGL(); dibujaLote();
  gl.depthMask(true);
  pasaPost();
  if (CAL.reflejos && mapa.moj > 0){                    // copia reducida para los reflejos del suelo mojado
    if (!RT.refl || RT.refl.w !== RT.w >> 1){ liberaObj(RT.refl); RT.refl = objetivo(RT.w >> 1, RT.h >> 1, true, false); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.col.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.refl.f); gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.refl.w, RT.refl.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); RT.reflVP = COM.VP;
  }
}
// sombras de contacto y puntería: van pegadas al suelo, debajo de los luchadores
function loteSuelo(){
  for (const f of luchadores){ if (f.oculto) continue; const h = alturaSuelo(f), k = clamp(1 - (f.z - h)/240, 0.25, 1), s = PJ[f.pj].esc; P_(f.x, f.y + 1, h + 0.8, 109, 0, 0, 0, 0, 24*s*(1.3 - k*0.3), 15*s*(1.3 - k*0.3), 0, 0, 0, 0, 0, k);
    if (f === P1 && fase === 'pelea' && modo === 'pelea'){ P_(f.x, f.y, h + 1, 103, 0, 0, 0, 0, 25, 25, 0.8, 0.14, 0.25, 0.6, 1, 0.38); } else if (fase === 'pelea' && modo === 'pelea') P_(f.x, f.y, h + 1, 103, 0, 0, 0, 0, 25, 25, 0.8, 0.14, 1, 0.16, 0.08, 0.38); }
  for (const f of luchadores) if (!f.cpu && f.apunta) apunteGL(f);
  for (const f of luchadores) if (f.est === 'meteoro' && f.fase2 !== 'cae') P_(f.tx, f.ty, 1.4, 111, 0, 0, 0, 0, 250, 250, 1, 0, 1, 0.2, 0.08, 0.9);
}
function apunteGL(f){
  const a = f.apA, c = col3(colDe(f)), franja = (L, an)=> P_(f.x + Math.cos(a)*L/2, f.y + Math.sin(a)*L/2, 1.4, 110, 0, 0, 0, a, L/2, an/2, 0.9, 0, c[0], c[1], c[2], 0.62);
  if (f.apunta === 'x'){ if (f.pj === 'regente') franja(f.forma ? 950 : 720, 50); else if (f.pj === 'tornado') franja(560, 92); else if (f.pj === 'ascua') franja(900, f.forma ? 150 : 84); else franja((f.forma ? RAYO_F : RAYO).largo, (f.forma ? RAYO_F : RAYO).ancho*1.5); return; }
  if (f.forma && f.pj === 'boros'){ franja(1300, CANON.ancho); return; }
  if (f.forma && f.pj === 'ascua'){ P_(f.x, f.y, 1.4, 111, 0, 0, 0, 0, 420, 420, 0.9, 0, c[0], c[1], c[2], 0.6); return; }
  const x = clamp(f.x + Math.cos(a)*f.apD, 10, MUNDO.w - 10), y = clamp(f.y + Math.sin(a)*f.apD, 10, MUNDO.h - 10), R = f.pj === 'regente' && f.forma ? 250 : f.pj === 'tornado' ? (f.forma ? 220 : 120) : 46;
  P_(x, y, 1.4, 111, 0, 0, 0, 0, R, R, 1, 0, c[0], c[1], c[2], 0.85); const L = Math.hypot(x - f.x, y - f.y); if (L > 40) P_((x + f.x)/2, (y + f.y)/2, 1.3, 108, 0, 0, 0, a, L/2, 3, 0.7, 0, c[0], c[1], c[2], 0.5);
}
// haces, escudos, tornados y energía cargada
let haces = [];
function preparaHabil(){
  haces = [];
  const d = (f)=> [Math.cos(f.dirA), Math.sin(f.dirA), 0];
  for (const f of luchadores){
    if (f.oculto) continue; const c = col3(colDe(f)), s = PJ[f.pj].esc;
    if (f.est === 'rayo'){ const R = f.forma ? RAYO_F : RAYO, p = articulacion(f, 'pecho');
      if (f.rayoOn){ const ini = clamp((f.estT - R.carga)/0.09, 0, 1), fin = clamp((R.carga + R.dura - f.estT)/0.12, 0, 1), L = R.largo*ini, e = d(f); haces.push([p, [p[0] + e[0]*L, p[1] + e[1]*L, Math.max(10, p[2] - 6)], R.ancho*0.72, c, [1, 1, 1], 0.25 + fin*0.75, 0.6]); for (const k of [0.02, 0.2, 0.45]) luzF(p[0] + e[0]*L*k, p[1] + e[1]*L*k, p[2], 230, c, 1.6*fin); }
      else { P_(p[0], p[1] + 2, p[2], 0, 0, 0, 0, 0, 30*f.cargaPecho, 30*f.cargaPecho, 2, 0, c[0], c[1], c[2], 1); P_(p[0], p[1] + 2, p[2], 4, 0, 0, 0, T_JUEGO*5, 34*f.cargaPecho, 34*f.cargaPecho, 2, 0.4, c[0], c[1], c[2], f.cargaPecho); luzF(p[0], p[1] + 10, p[2], 180, c, 3*f.cargaPecho); } }
    if (f.est === 'canon'){ const p = articulacion(f, 'mF'), e = d(f), k = f.cargaPecho;
      if (!f.rayoOn){ if (f.estT < CANON.carga){ const r = 14 + 62*k*k; P_(p[0] + e[0]*r*0.5, p[1] + e[1]*r*0.5 + 4, p[2], 0, 0, 0, 0, 0, r*1.7, r*1.7, 2.4, 0, c[0], c[1], c[2], 1); P_(p[0] + e[0]*r*0.5, p[1] + e[1]*r*0.5 + 4, p[2], 4, 0, 0, 0, T_JUEGO*7, r*1.9, r*1.9, 3, 0.2, 0.6, 0.3, 1, k); for (let i = 0; i < 4; i++){ const a = Math.random()*TAU; relampagoP(p[0], p[1] + 5, p[2], p[0] + Math.cos(a)*r*2.2, p[1] + 5, Math.max(3, p[2] + Math.sin(a)*r*2), 12, c, k, Math.random()*50); } luzF(p[0], p[1], p[2], 520*k + 60, c, 6*k); } }
      else { const u = (f.estT - CANON.carga)/CANON.dura, ini = clamp(u/0.06, 0, 1), fin = clamp((1 - u)/0.12, 0, 1), L = CANON.largo*ini, q = [p[0] + e[0]*L, p[1] + e[1]*L, 26]; haces.push([p, q, 74, [0.28, 0.08, 0.9], c, 0.2 + fin*0.8, 1]); haces.push([p, q, 40, c, [1, 1, 1], 0.2 + fin*0.8, 1]); for (const k2 of [0.03, 0.14, 0.3, 0.5]) luzF(p[0] + e[0]*L*k2, p[1] + e[1]*L*k2, 50, 420, c, 2.6*fin); } }
    if (f.est === 'choque' && choque){ const p = articulacion(f, f.chCanon ? 'mF' : 'pecho'); haces.push([p, [choque.x || (choque.a.x + choque.b.x)/2, choque.y || (choque.a.y + choque.b.y)/2, 34], f.chCanon ? 48 : 30, c, [1, 1, 1], 1, 1]); }
    if (f.est === 'bloquea'){ const fl = f.bloqFlash > 0 ? 1 : 0, nu = Math.max(fl, clamp(1 - f.bloqEst/0.16, 0, 1)); if (f.pj === 'tornado') P_(f.x, f.y + 6, f.z + 30*s, 12, 0, 0, 0, 0, 46*s, 48*s, 1.2 + nu*2, 0, c[0], c[1], c[2], 0.5 + nu*0.5); else P_(f.x + f.cara*4, f.y + 6, f.z + 30*s, 13, 0, 0, 0, f.cara > 0 ? 0 : Math.PI, 34*s, 42*s, 1.2 + nu*3, 0, c[0], c[1], c[2], 0.5 + nu*0.5); luzF(f.x + f.cara*20, f.y + 8, f.z + 30, 110, c, 0.8 + nu*3); }
    if (f.brilloPuno > 0.05){ const p = articulacion(f, 'mF'), r = (12 + 16*f.brilloPuno); P_(p[0], p[1] + 3, p[2], 0, 0, 0, 0, 0, r, r, 1.8, 0, c[0], c[1], c[2], f.brilloPuno); }
    if (f.forma && f.pj === 'boros' && Math.random() < 0.4 || f.forma && f.pj === 'ascua' && Math.random() < 0.3){ const a = Math.random()*TAU, r = rand(16, 40); relampagoP(f.x + Math.cos(a)*8, f.y + 4, f.z + rand(10, 50), f.x + Math.cos(a)*r, f.y + 4, f.z + rand(6, 66), 7, c, 0.9, Math.random()*50); }
    if (f.est === 'presa' && f.presas) for (const t of f.presas){ const p = articulacion(f, 'mF'), z = t.z + 28; for (let i = 0; i < 2; i++) relampagoP(p[0], p[1] + 3, p[2], t.x, t.y + 3, z, 26, c, 0.9, i*7 + 3); P_(t.x, t.y + 6, z, 12, 0, 0, 0, 0, 44, 46, 1.6, 0, c[0], c[1], c[2], 0.9); luzF(t.x, t.y + 8, z, 200, c, 3); }
    if (f.ko && f.est === 'ko' && fase !== 'fin') void 0;
  }
  for (const p of proyJ) if (p.tipo === 'luna'){ const c = col3(colDe(p.de)), r = p.r*1.25*Math.min(1, p.t*12 + 0.3); P_(p.x - Math.cos(p.a)*r*0.75, p.y - Math.sin(p.a)*r*0.75, 14 + p.z*0.45, 106, 0, 0, 0, p.a, r, r, 3.4, 0.35, c[0], c[1], c[2], 1); P_(p.x, p.y, p.z, 0, 0, 0, 0, 0, r*1.3, r*1.1, 1, 0, c[0], c[1], c[2], 0.55); }
  if (mapa.lluvia || mapa.ceniza) loteClima();
}
function dibujaHacesGL(){
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const h of haces){ dibujaHazGL(h[0], h[1], h[2]*(1 + Math.sin(T_JUEGO*61)*0.06), h[3], h[4], h[5], h[6]); for (const p of [h[0], h[1]]) P_(p[0], p[1] + 4, p[2], 4, 0, 0, 0, T_JUEGO*9, h[2]*2.3*h[5], h[2]*2.3*h[5], 3, 0.3, h[3][0], h[3][1], h[3][2], 0.9); }
  if (vortices.length){ usaP(PR.torn); const U = PR.torn.U; gl.bindVertexArray(vaoVacio); for (const v of vortices){ const k = clamp(Math.min(1, v.t/0.4)*Math.min(1, (v.dur - v.t)/0.4), 0.01, 1); for (const m of [1, 0.6]){ gl.uniform4f(U.uD, v.x, v.y, 0, v.r*m); gl.uniform1f(U.uH, 260*k*(v.r/120)*(m < 1 ? 1.12 : 1)); gl.uniform3f(U.uCa, 0.12, 0.85, 0.45); gl.uniform1f(U.uA, k); gl.drawArrays(gl.TRIANGLES, 0, 28*12*6); } } }
}
// lluvia y ceniza alrededor de la cámara
function loteClima(){
  const n = nfx(mapa.lluvia ? 340 : 120), c = COM.cam, o = COM.obj, R = Math.min(520, cam.dist*0.8);
  for (let i = 0; i < n; i++){ const a = i*12.9898, h = (k)=>{ const v = Math.sin(a*k)*43758.5; return v - Math.floor(v); };
    if (mapa.lluvia){ const v = 1500, H = 620, z = H - ((T_REAL*v + h(3.1)*H*3) % H), X = o[0] + (h(1.1) - 0.5)*2*R, Y = o[1] + (h(2.3) - 0.35)*2*R; if (Math.hypot(X + z*0.1 - c[0], Y - c[1], z - c[2]) > 190) P_(X + z*0.1, Y, z, 202, -0.1, 0, -1, 0, 15 + h(4)*9, 0.5, 0.6, 0, 0.35, 0.46, 0.62, 0.32); if (i % 5 === 0){ const u = (T_REAL*3 + h(7)*5) % 1; P_(X, Y, 1, 103, 0, 0, 0, 0, 7*u + 1, 7*u + 1, 0.4, 0.3, 0.3, 0.42, 0.55, (1 - u)*0.4); } }
    else { const H = 420, z = (T_REAL*(16 + h(5)*30) + h(3.1)*H) % H, X = o[0] + (h(1.1) - 0.5)*2.2*R + Math.sin(T_REAL*0.7 + i)*16, Y = o[1] + (h(2.3) - 0.4)*2.2*R; const b = h(6) < 0.4; P_(X, Y, z, 0, 0, 0, 0, 0, b ? 2.6 : 2, b ? 2.6 : 2, b ? 3 : 0, 0, b ? 1 : 0.2, b ? 0.25 : 0.17, b ? 0.06 : 0.16, Math.sin(z/H*Math.PI)*0.9); } }
  void c;
}
function actualizaTormenta(dt){
  relampago = Math.max(0, relampago - dt*2.6); if (!mapa.lluvia) return;
  relampagoT -= dt; if (relampagoT <= 0){ relampagoT = rand(7, 15); relampago = rand(0.5, 1); setTimeout(()=> sfx('trueno', rand(0.5, 1)), rand(300, 1100)); }
}
function actPost(dt){
  POST.flash = Math.max(0, POST.flash - dt*3.4); POST.ab = Math.max(0, POST.ab*Math.exp(-5*dt)); if (temblorF > 9) POST.ab = Math.max(POST.ab, Math.min(0.011, temblorF*0.0006));
  oscuro = lerp(oscuro, oscuroObj, 1 - Math.exp(-9*dt)); POST.osc = 0;
  if (impT > 0){ impT -= dt; POST.imp = impT > 0.045 ? 1 : 2; } else POST.imp = 0;
  const lin = cineT > 0 || luchadores.some((f)=> ['canon', 'embestida', 'persigue', 'choque'].includes(f.est) || (f.est === 'proy' && Math.hypot(f.vx, f.vy) > 700)); POST.lin = lerp(POST.lin, lin ? 0.55 : 0, 1 - Math.exp(-14*dt));
  POST.rad = lerp(POST.rad, luchadores.some((f)=> f.est === 'proy' || f.est === 'embestida') ? 0.026 : temblorF > 12 ? 0.045 : 0, 1 - Math.exp(-10*dt)); if (POST.rad > 0.004 && P2){ const v = luchadores.find((f)=> f.est === 'proy') || P2, p = aPantalla(v.x, v.y, v.z + 28); POST.radX = p[0]/CW; POST.radY = 1 - p[1]/CH; } else if (POST.rad < 0.004) POST.rad = 0;
  POST.des = lerp(POST.des, lentoT > 0 && lentoK < 0.4 ? 0.34 : 0, 1 - Math.exp(-9*dt)); POST.vin = lerp(POST.vin, 0.42 + oscuro*0.4 + (P1 && modo === 'pelea' && P1.hp < P1.hpMax*0.25 ? 0.16 + 0.06*Math.sin(T_REAL*5) : 0), 0.1);
  empX *= Math.exp(-11*dt); empY *= Math.exp(-11*dt); if (temblorT > 0){ temblorT -= dt; temblorF *= Math.exp(-4.5*dt); if (temblorT <= 0) temblorF = 0; }
  actOndas(dt);
}
// resolución dinámica: mantiene la fluidez sin que el jugador toque nada
function vigilaRitmo(ms){
  if (AJ.calidad !== 'auto' || document.hidden || window.__fijo) return; CAL.ms = lerp(CAL.ms, ms, 0.05); CAL.cont++;
  if (CAL.cont < 90) return;
  if (CAL.ms > 21.5){ CAL.cont = 0; if (CAL.esc > 0.62) CAL.esc = Math.max(0.6, CAL.esc - 0.1); else if (CAL.nivel > 0) cambiaCalidad(CAL.nivel - 1); }
  else if (CAL.ms < 17.4 && CAL.esc < CAL.escMax && CAL.cont > 420){ CAL.cont = 0; CAL.esc = Math.min(CAL.escMax, CAL.esc + 0.05); }
}
