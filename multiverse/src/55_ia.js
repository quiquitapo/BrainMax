// =====================================================================
//  LA CPU: percibe, tarda en reaccionar según el nivel y decide
// =====================================================================
const IA_N = [
  { reac:0.46, cubre:0.16, para:0.0,  esq:0.10, ataca:0.42, cadena:[1, 2], hab:0.30, persigue:0.15, rompe:0.0,  err:0.26, pausa:[0.55, 1.2] },
  { reac:0.30, cubre:0.34, para:0.08, esq:0.24, ataca:0.66, cadena:[2, 4], hab:0.55, persigue:0.45, rompe:0.25, err:0.13, pausa:[0.25, 0.7] },
  { reac:0.19, cubre:0.46, para:0.22, esq:0.38, ataca:0.84, cadena:[3, 4], hab:0.75, persigue:0.75, rompe:0.6,  err:0.07, pausa:[0.1, 0.4] },
  { reac:0.12, cubre:0.5,  para:0.40, esq:0.46, ataca:0.95, cadena:[4, 4], hab:0.9,  persigue:0.95, rompe:0.9,  err:0.03, pausa:[0.04, 0.2] }
];
const IA_DIST = { boros:120, regente:52, tornado:250, ascua:84 };
const INP0 = ()=> ({ mx:0, my:0, corre:false, bloq:false, golpe:false, golpeMant:false, dash:false, z:false, v:false, xIni:false, xSuelta:false, cIni:false, cSuelta:false, apA:null, apD:null, apMag:null });
function iaNueva(){ return { t:0, modo:'acerca', lado:1, cola:[], golpes:0, gT:0, bloqT:0, cubreA:false, vio:'', resp:null, respT:0, ap:null, apT:0, carga:0, px:0, py:0, atasco:0, persT:0, romT:0, descanso:0 }; }
// ¿qué me está haciendo el rival ahora mismo?
function iaAmenaza(f, r){
  const d = Math.hypot(r.x - f.x, r.y - f.y), mira = Math.abs(difAng(r.dirA, Math.atan2(f.y - r.y, f.x - r.x)));
  if (r.est === 'golpe' && !r.hecho && d < 150 && mira < 1.2) return { k:'g' + r.ataqueId, tipo:'cuerpo', t:0.1 };
  if (r.est === 'cargado' && d < 260 && r.carga > 0.55) return { k:'c' + Math.round((T_JUEGO - r.estT)*10), tipo:'rompe', t:0.2 };
  if ((r.est === 'rafaga' || r.est === 'danza') && d < 230) return { k:'r' + r.ataqueId, tipo:'multi', t:0.15 };
  if ((r.est === 'rayo' || r.est === 'luna') && mira < 0.3) return { k:'x' + r.est + Math.round((T_JUEGO - r.estT)*5), tipo:'lineal', t:0.25 };
  if (r.est === 'canon' && mira < 0.4) return { k:'k' + Math.round((T_JUEGO - r.estT)*3), tipo:'enorme', t:0.8 };
  if (['embestida', 'agarre', 'salto', 'presa'].includes(r.est) && mira < 0.6 && d < 520) return { k:'e' + r.ataqueId + r.est, tipo:'rompe', t:0.12 };
  if (r.est === 'meteoro' && r.fase2 !== 'sube') return { k:'m' + Math.round((T_JUEGO - r.estT)*2), tipo:'zona', t:0.6 };
  for (const p of proyJ) if (p.de === r && Math.hypot(p.x - f.x, p.y - f.y) < 260) return { k:'p' + (p.id || (p.id = ++ataqueId)), tipo:'lineal', t:0.15 };
  for (const e of edifVol) if (e.de === r || e.f === r) return { k:'v' + (e.id || (e.id = ++ataqueId)), tipo:'zona', t:0.5 };
  for (const v of vortices) if (Math.hypot(v.x - f.x, v.y - f.y) < v.r + 60) return { k:'t' + (v.id || (v.id = ++ataqueId)), tipo:'zona', t:0.2 };
  return null;
}
function iaPiensa(f, dt){
  const I = INP0(), r = rival(f); if (!r || fase !== 'pelea') return I;
  const m = f.ia || (f.ia = iaNueva()), N = IA_N[f.nivel], d = Math.hypot(r.x - f.x, r.y - f.y), a = Math.atan2(r.y - f.y, r.x - f.x), D = PJ[f.pj], rd = Math.random;
  const corto = (f.pj === 'tornado' ? 92 : f.pj === 'ascua' ? 66 : 54)*D.esc*(f.forma && f.pj !== 'boros' ? 1.2 : 1);
  m.t -= dt; m.gT -= dt; m.bloqT -= dt; m.persT -= dt; m.romT -= dt; m.descanso -= dt;
  if (f.enMax > 100) m.descanso = 0;
  // entrenamiento: muñeco configurable
  if (modoJuego === 'entreno' && entreno.cpu !== 'pelea'){ if (entreno.cpu === 'bloquea') I.bloq = true; else if (entreno.cpu === 'ataca'){ if (d > corto + 6){ if (!r.ko && libre(f)){ I.mx = Math.cos(a)*0.8; I.my = Math.sin(a)*0.8; } } else if (m.t <= 0 && libre(f) && libre(r)){ m.t = 1.7; I.golpe = true; } } return I; }
  if (choque) return I;
  // --- recibiendo un combo: ruptura ---
  if (f.est === 'dano' || f.est === 'aire' || f.est === 'proy'){ if (m.romT <= 0 && r.hits >= 4){ m.romT = 0.7; if (rd() < N.rompe*0.5) I.dash = true; } m.golpes = 0; m.ap = null; f.apunta = null; m.cargando = false; return I; }
  if (f.est === 'suelo'){ if (f.nivel > 1) I.dash = true; return I; }
  // --- defensa: reacciona a lo que ve, con retraso ---
  const am = iaAmenaza(f, r);
  if (am && am.k !== m.vio){ m.vio = am.k; const q = rd(); let x = null;
    if (am.tipo === 'cuerpo') x = q < N.para ? 'para' : q < N.para + N.cubre ? 'cubre' : q < N.para + N.cubre + N.esq*0.45 ? 'esquiva' : null;
    else if (am.tipo === 'multi') x = q < N.para ? 'para' : q < N.cubre + 0.2 ? 'cubre' : q < N.cubre + 0.2 + N.esq*0.5 ? 'esquiva' : null;
    else if (am.tipo === 'lineal') x = q < N.esq + 0.12 ? 'esquiva' : q < N.esq + 0.12 + N.cubre*0.7 ? 'cubre' : null;
    else x = q < N.esq + 0.2 ? 'esquiva' : null;
    m.resp = x; m.respT = N.reac*rand(0.7, 1.25)*(am.tipo === 'cuerpo' ? 0.42 : 1); m.respTipo = am.tipo;
  }
  if (m.resp){ m.respT -= dt; if (m.respT <= 0){
    if (m.resp === 'esquiva'){ I.dash = true; const s = rd() < 0.5 ? 1 : -1, w = m.respTipo === 'zona' || m.respTipo === 'enorme' ? a + s*1.7 : rd() < 0.25 && d < 160 ? a + s*0.5 : a + s*(1.5 + rd()*0.7); I.mx = Math.cos(w); I.my = Math.sin(w); m.huye = { a:w, t:m.respTipo === 'zona' || m.respTipo === 'enorme' ? 0.7 : 0 }; m.contra = 0.5; }
    else { m.bloqT = m.resp === 'para' ? 0.2 : rand(0.3, 0.7); m.contra = 0.4; }
    m.resp = null; return I; } }
  if (m.huye && m.huye.t > 0){ m.huye.t -= dt; I.mx = Math.cos(m.huye.a); I.my = Math.sin(m.huye.a); I.corre = true; return I; }
  if (m.bloqT > 0 && f.en > 12){ I.bloq = true; m.golpes = 0; return I; }
  // --- persecución en el aire ---
  if (puedePerseguir(f)){ if (m.persK !== r.persec + '|' + f.ataqueId){ m.persK = r.persec + '|' + f.ataqueId; m.persOK = rd() < N.persigue; m.persT = rand(0.05, 0.16) + N.reac*0.4; } if (m.persOK && m.persT <= 0){ I.golpe = true; m.persOK = false; } return I; }
  // --- puntería en marcha ---
  if (m.ap){
    m.apT -= dt; const v = r.est === 'dano' ? 0 : 0.16; I.apA = Math.atan2(r.y + r.vy*v - f.y, r.x + r.vx*v - f.x) + m.err; I.apD = d + 8;
    if (!f.apunta && m.apI){ m.ap = null; return I; }
    if (!m.apI){ I[m.ap + 'Ini'] = true; m.apI = true; }
    else if (m.apT <= 0){ I[m.ap + 'Suelta'] = true; m.ap = null; m.t = rand(...N.pausa); }
    return I;
  }
  if (m.cargando){ I.golpeMant = true; m.carT -= dt; if (m.carT <= 0) m.cargando = false; if (f.est !== 'golpe' && f.est !== 'cargado') m.cargando = false; return I; }
  // --- encadenar golpes ---
  if (f.est === 'golpe'){
    if (m.golpes > 0 && f.estT > 0.05 && !f.colaGolpe){ if (f.combo < 3){ I.golpe = true; m.golpes--; } }
    if (f.hecho && f.combo >= 2 && f.hits >= 2 && m.gT <= 0){ m.gT = 0.3; if (rd() < N.hab*0.55) iaHabilidad(f, r, d, m, I, N); else if (r.est === 'bloquea' && rd() < 0.5){ m.cargando = true; m.carT = 0.95; m.golpes = 0; } }
    return I;
  }
  if (!libre(f)) return I;
  // --- decisiones ---
  if (f.ult >= 100 && !f.forma && (d > 170 || r.est === 'suelo' || r.est === 'aire') && rd() < 0.03 + f.nivel*0.02){ I.v = true; return I; }
  const vulnerable = r.est === 'dano' || r.est === 'aterriza' || r.est === 'canon' || r.est === 'rayo' || (m.contra = (m.contra || 0) - dt) > 0;
  const acosa = r.ko || r.est === 'suelo' || r.est === 'levanta' || r.est === 'transforma';
  if (d < corto + 26 && !acosa && Math.abs(r.z - f.z) < 60 && (m.t <= 0 || vulnerable)){
    if (rd() < N.ataca){ m.golpes = N.cadena[0] + (rd()*(N.cadena[1] - N.cadena[0] + 1) | 0) - 1; I.golpe = true; I.mx = Math.cos(a)*0.4; I.my = Math.sin(a)*0.4; if (r.est === 'bloquea' && rd() < 0.25 + f.nivel*0.15){ m.cargando = true; m.carT = 0.9; m.golpes = 0; I.golpeMant = true; } m.t = rand(...N.pausa); return I; }
    m.t = rand(...N.pausa); m.modo = rd() < 0.5 ? 'orbita' : 'aleja'; m.mT = rand(0.3, 0.8);
  }
  if (m.t <= 0 && !acosa){ m.t = rand(...N.pausa)*0.8; if (rd() < N.hab && iaHabilidad(f, r, d, m, I, N)) return I; }
  // --- movimiento ---
  m.mT = (m.mT || 0) - dt;
  const pref = f.en < 26 && f.pj !== 'regente' ? IA_DIST[f.pj] + 130 : IA_DIST[f.pj];
  if (m.mT <= 0){ m.mT = rand(0.35, 1.1); m.lado = rd() < 0.5 ? 1 : -1; const q = rd(); m.modo = acosa ? (q < 0.6 ? 'orbita' : 'aleja') : d > pref + 60 ? 'acerca' : d < pref - 70 ? (q < 0.55 ? 'aleja' : 'acerca') : q < N.ataca*0.75 ? 'acerca' : q < 0.9 ? 'orbita' : 'aleja'; }
  let w = a; if (m.modo === 'orbita') w = a + m.lado*1.45; else if (m.modo === 'aleja') w = a + Math.PI - m.lado*0.6; else w = a + m.lado*0.22*clamp(d/300, 0, 1);
  if (m.modo === 'acerca' && d < corto*0.8) return I;
  I.mx = Math.cos(w); I.my = Math.sin(w); I.corre = m.modo === 'acerca' ? d > 210 : false; if (m.modo === 'orbita' && f.nivel < 2){ I.mx *= 0.7; I.my *= 0.7; }
  // no se queda pegada a una pared
  m.atasco += (Math.hypot(f.x - m.px, f.y - m.py) < 0.6 ? dt : -dt*3); m.px = f.x; m.py = f.y; m.atasco = clamp(m.atasco, 0, 1.2); if (m.atasco > 0.25){ I.corre = true; if (m.atasco > 0.9){ m.lado *= -1; m.modo = 'orbita'; m.mT = 0.6; m.atasco = 0; } }
  if (I.corre && f.nivel > 0 && f.dashCd <= 0 && f.en > 50 && rd() < dt*0.7){ I.dash = true; }
  return I;
}
function iaHabilidad(f, r, d, m, I, N){
  const o = [], F = f.forma, ok = (k)=> puedeUsar(f, k, false), guarda = r.est === 'bloquea', n = (k, w)=>{ if (ok(k)) o.push([k, w]); };
  if (f.pj === 'boros'){ if (d < 170) n('z', 3); if (d > 90 && d < (F ? 1100 : 850)) n('x', 3); if (F){ if (d > 140) n('c', 4); } else if (d > 90 && d < 460) n('c', guarda ? 5 : 2.4); }
  else if (f.pj === 'regente'){ if (d < 170) n('z', 3); if (d > 110 && d < 680) n('x', guarda ? 5 : 3); if (d > 60 && d < (F ? 640 : 470)) n('c', guarda ? 5 : 2.6); }
  else if (f.pj === 'tornado'){ if (d < 620) n('z', 3); if (d < 520) n('x', guarda ? 5 : 2.6); if (d > 80 && d < 600) n('c', 2.6); }
  else { if (d < 300) n('z', 3); if (d > 110 && d < 850) n('x', 3); if (F){ if (d < 400) n('c', 5); } else if (d < 420) n('c', guarda ? 5 : 2.4); }
  if (!o.length) return false; let s = o.reduce((q, x)=> q + x[1], 0)*Math.random(), k = o[0][0]; for (const x of o){ s -= x[1]; if (s <= 0){ k = x[0]; break; } }
  if (k === 'z'){ I.z = true; m.t = rand(...N.pausa); return true; }
  m.ap = k; m.apI = true; I[k + 'Ini'] = true; m.apT = rand(0.06, 0.16) + N.reac*0.5; m.err = rand(-1, 1)*N.err; return true;
}
