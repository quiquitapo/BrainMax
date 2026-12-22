// =====================================================================
//  LUCHADORES: estados, físicas y golpes
// =====================================================================
const PJ = {
  boros:   { nombre:'BOROS', titulo:'Dominador del Universo', hp:1640, pot:1.1, esc:1.08, vel:215, vuela:false, bando:'villano', img:'boros', color:'#5fd8ff', estilo:'Energía y potencia', stats:[4, 3, 5],
             hab:{ z:['RÁFAGA', 'RÁFAGA+'], x:['RAYO', 'RAYO+'], c:['PATADA', 'CAÑÓN'], v:['DEFINITIVA', 'FORMA FINAL'] } },
  regente: { nombre:'EL REGENTE', titulo:'Viltrumita', hp:1600, pot:0.97, esc:1.06, vel:205, vuela:true, velVuelo:2.3, bando:'villano', img:'regente', color:'#ff6a3c', estilo:'Agarres y vuelo', stats:[5, 4, 2],
             hab:{ z:['PUÑOS', 'PUÑOS+'], x:['EMBESTIDA', 'EMBESTIDA+'], c:['AGARRE', 'METEORO'], v:['FURIA', 'FURIA'] } },
  tornado: { nombre:'HEROÍNA TORNADO', titulo:'Tornado del Terror', hp:1420, pot:1.1, esc:0.86, vel:225, vuela:true, velVuelo:2.05, bando:'heroe', img:'tornado', color:'#4fe39b', estilo:'Control a distancia', stats:[3, 4, 5],
             hab:{ z:['ESCOMBROS', 'ESCOMBROS+'], x:['PRESA', 'PRESA+'], c:['TORNADO', 'EDIFICIO'], v:['PODER MÁX.', 'PODER MÁX.'] } },
  ascua:   { nombre:'ASCUA', titulo:'La Forja Andante', hp:1300, pot:0.88, esc:1.0, vel:250, vuela:false, bando:'heroe', img:'ascua', color:'#ff8a2e', estilo:'Fuego y contragolpe', stats:[3, 5, 3],
             hab:{ z:['MARTILLEO', 'MARTILLEO+'], x:['COLADA', 'TRIPLE COLADA'], c:['VAPOR', 'FUNDICIÓN'], v:['FRAGUA', 'FRAGUA'] } }
};
const SLOTS = ['boros', 'regente', 'tornado', 'ascua'];
const ULTI_NOMBRE = { boros:'RÁFAGA METEÓRICA', regente:'FURIA VILTRUMITA', tornado:'PODER MÁXIMO', ascua:'FRAGUA TOTAL' };
const NIVELES = ['FÁCIL', 'NORMAL', 'DIFÍCIL', 'LEYENDA'];
const GRAV = 1700;
const LIBRES = ['quieto', 'anda', 'corre', 'vuela', 'bloquea'];
const libre = (f)=> LIBRES.includes(f.est);
let P1 = null, P2 = null, luchadores = [];
let ataqueId = 0;
const rival = (f)=> f === P1 ? P2 : P1;
const altPecho = (f)=> 30*PJ[f.pj].esc;
let modoJuego = 'versus';           // 'versus' | 'arcade' | 'entreno' | 'duo'
function objetivosDe(f){ const r = rival(f); return r ? [r] : []; }
function blanco(f, maxD){ const t = rival(f); return t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < (maxD || 1e9) ? t : null; }
const escDe = (t)=> PJ[t.pj].esc;
const impacta = (at, t, o)=> golpea(at, t, o);
const MODS0 = { dano:1, cd:1, vel:1, regen:1, ult:1 };
const modsDe = (f)=> f.mods || MODS0;

const HAB_PJ = {
  boros:   { z:{ coste:[25, 20], cd:[3.5, 3.0] }, x:{ coste:[35, 30], cd:[5.0, 4.0] }, c:{ coste:[30, 120], cd:[6.0, 12.0] } },
  regente: { z:{ coste:[25, 20], cd:[3.5, 3.0] }, x:{ coste:[30, 25], cd:[5.0, 4.0] }, c:{ coste:[35, 110], cd:[7.0, 11.0] } },
  tornado: { z:{ coste:[25, 20], cd:[4.0, 3.2] }, x:{ coste:[30, 25], cd:[5.0, 4.0] }, c:{ coste:[35, 110], cd:[7.0, 11.0] } },
  ascua:   { z:{ coste:[25, 20], cd:[3.6, 3.0] }, x:{ coste:[25, 25], cd:[3.8, 3.4] }, c:{ coste:[28, 110], cd:[5.0, 11.0] } }
};
const habDe = (f)=> HAB_PJ[f.pj];
// cadena de cuatro golpes: rápido, rápido, gancho y remate que lanza
const GOLPES_PJ = {
  boros: [
    { dur:0.23, imp:0.08, dmg:28, kb:130, alc:46 }, { dur:0.24, imp:0.09, dmg:30, kb:140, alc:46 },
    { dur:0.30, imp:0.12, dmg:38, kb:170, alc:50 }, { dur:0.46, imp:0.18, dmg:62, kb:760, kbz:330, alc:56 } ],
  regente: [
    { dur:0.25, imp:0.09, dmg:32, kb:150, alc:46 }, { dur:0.26, imp:0.10, dmg:34, kb:160, alc:46 },
    { dur:0.33, imp:0.14, dmg:44, kb:190, alc:50 }, { dur:0.50, imp:0.20, dmg:74, kb:900, kbz:360, alc:58 } ],
  tornado: [
    { dur:0.26, imp:0.11, dmg:23, kb:150, alc:100, psi:true }, { dur:0.26, imp:0.11, dmg:24, kb:160, alc:100, psi:true },
    { dur:0.32, imp:0.13, dmg:30, kb:190, alc:108, psi:true }, { dur:0.50, imp:0.21, dmg:54, kb:900, kbz:380, alc:125, psi:true } ],
  ascua: [
    { dur:0.20, imp:0.07, dmg:24, kb:120, alc:62, hoja:0.5 }, { dur:0.20, imp:0.07, dmg:25, kb:120, alc:62, hoja:-0.5 },
    { dur:0.26, imp:0.10, dmg:32, kb:150, alc:66, hoja:0.9 }, { dur:0.42, imp:0.15, dmg:58, kb:740, kbz:400, alc:74, hoja:1.4 } ]
};
const golpesDe = (f)=> GOLPES_PJ[f.pj];
const RAYO   = { carga:0.38, dura:0.62, largo:950,  ancho:26, dmg:170, col:['rgba(70,220,255,', '#5ff2ff', '#e8ffff'] };
const RAYO_F = { carga:0.30, dura:0.80, largo:1250, ancho:46, dmg:270, col:['rgba(255,90,215,', '#ff6ad8', '#fff0fc'] };
const CANON  = { carga:1.15, dura:1.6,  largo:2400, ancho:124, dmg:520 };
const C_MAX = 470, C_MIN = 110;
const FORMA_DUR = 24;
const colDe = (f)=> f.eco ? '#b9a6ff' : f.forma ? { boros:'#ff8ae0', regente:'#ff5a2c', tornado:'#7affc4', ascua:'#ffd76a' }[f.pj] : PJ[f.pj].color;

function nuevoLuchador(pj, x, y, cara, cpu){
  const D = PJ[pj];
  return {
    pj, cpu, x, y, z:0, vx:0, vy:0, vz:0, cara,
    hp:D.hp, hpMax:D.hp, hpRastro:D.hp, en:100, enMax:100, ult:0, forma:0, formaT:0,
    est:'quieto', estT:0, combo:0, comboVentana:0, colaGolpe:false, hecho:false,
    cd:{ z:0, x:0, c:0 }, dashCd:0, estallidoCd:0, inv:0, flash:0, armadura:false, ko:false,
    apunta:null, apA:0, apD:0, dirA: cara > 0 ? 0 : Math.PI, fase:0,
    pose:poseNueva(), J:null, cruzados:new Map(), rebotes:0, giro:0, mods:Object.assign({}, MODS0), presa:null,
    brilloPuno:0, cargaPecho:0, rastro:[], rastroT:0, semilla:Math.random()*100, pasoT:0,
    hits:0, hitsT:0, hitsMax:0, danoCombo:0, danoHecho:0, nivel:1, ataqueId:-1, bloqEst:9, persec:0, contra:0, carga:0,
    paradas:0, reflejos:0, ia:null, rondas:0
  };
}

function puedeUsar(f, k, avisar){
  const i = f.forma ? 1 : 0;
  if (k === 'v'){
    if (f.forma){ if (avisar) aviso('Ya has liberado tu poder'); return false; }
    if (f.ult < 100){ if (avisar){ aviso('La definitiva aún no está cargada'); sfx('uiNo'); } return false; }
    return true;
  }
  if (f.cd[k] > 0){ if (avisar){ sfx('uiNo'); } return false; }
  if (f.en < habDe(f)[k].coste[i]){ if (avisar){ aviso('Sin energía suficiente'); sfx('uiNo'); } return false; }
  return true;
}
function gasta(f, k){ usaHabilidad(f, k); const i = f.forma ? 1 : 0, H = habDe(f)[k]; if (modoJuego === 'entreno' && !f.cpu){ f.cd[k] = 0.4; return; } f.en -= H.coste[i]; f.cd[k] = H.cd[i]*modsDe(f).cd; }
function haciaRival(f){ const r = blanco(f); return r ? Math.atan2(r.y - f.y, r.x - f.x) : (f.cara > 0 ? 0 : Math.PI); }
function distRival(f){ const r = blanco(f); return r ? Math.hypot(r.x - f.x, r.y - f.y) : 1e9; }
function encara(f, a){ const c = Math.cos(a); if (Math.abs(c) > 0.12) f.cara = c > 0 ? 1 : -1; }
function ponEst(f, e){ f.est = e; f.estT = 0; f.hecho = false; }

// ---------------- golpes básicos ----------------
function iniciaGolpe(f, dirIn){
  if (dirIn === undefined) dirIn = null;
  const i = f.comboVentana > 0 ? (f.combo + 1) % 4 : 0;
  const G = golpesDe(f)[i];
  f.combo = i; ponEst(f, 'golpe'); f.colaGolpe = false;
  const aR = haciaRival(f), dR = distRival(f);
  if (dR < Math.max(240, G.alc + 160) && (dirIn === null || Math.abs(difAng(dirIn, aR)) < 1.3)) f.dirA = aR;
  else if (dirIn !== null) f.dirA = dirIn;
  encara(f, f.dirA);
  // imán suave: el golpe cierra la distancia justa para conectar
  const falta = dR < 240 && Math.abs(difAng(f.dirA, aR)) < 0.3 ? clamp(dR - G.alc*0.62, 0, 150) : (dirIn !== null ? 34 : 14);
  const v = clamp(falta*9.5, 60, i === 3 ? 900 : 760)*(G.psi ? 0.55 : 1);
  f.vx = Math.cos(f.dirA)*v; f.vy = Math.sin(f.dirA)*v;
  f.ataqueId = ++ataqueId; f.impT = G.imp;
  if (G.psi){ f.brilloPuno = 1; sfx(i === 3 ? 'psiFuerte' : 'psi', 0.7, f); }
  else sfx(G.hoja ? 'hoja' : i === 3 ? 'aireFuerte' : 'aire', 1, f);
}
// golpe cargado: se mantiene pulsado el botón; a tope rompe la guardia
function actCargado(f, dt){
  f.vx *= Math.exp(-9*dt); f.vy *= Math.exp(-9*dt);
  if (!f.hecho){
    f.carga = clamp(f.estT/0.7, 0, 1); f.brilloPuno = f.carga;
    if (blanco(f, 400)){ f.dirA = angLerp(f.dirA, haciaRival(f), 1 - Math.exp(-8*dt)); encara(f, f.dirA); }
    if (Math.random() < 0.5*dt*60) fxConverge(f.x + f.cara*10, f.y, f.z + 28, colDe(f), 1, 70);
    if (f.carga >= 1 && !f.tope){ f.tope = true; sfx('listo', 1, f); fxDestello(f.x + f.cara*12, f.y, f.z + 30, 16, colDe(f), 0.16); }
    if (!f.mantiene || f.estT > 1.5){
      f.hecho = true; f.estT = 0; f.ataqueId = ++ataqueId; const d = clamp(distRival(f) - 40, 0, 210)*f.carga;
      f.vx = Math.cos(f.dirA)*(260 + d*8); f.vy = Math.sin(f.dirA)*(260 + d*8); sfx('aireFuerte', 1, f); f.pega = false;
    }
    return;
  }
  if (!f.pega && f.estT > 0.07 && f.estT < 0.2){
    for (const t of objetivosDe(f)) if (alcanza(f, t, 62*escDe(f)*(f.pj === 'tornado' ? 1.7 : 1), 1.15, 80)){
      f.pega = true; const k = f.carga; f.vx *= 0.2; f.vy *= 0.2;
      golpea(f, t, { dmg:52 + 58*k, kb:620 + 620*k, kbz:200 + 240*k, proy:k > 0.95, fuerte:true, bloqueable:k < 0.95, rompe:k > 0.95, hs:0.09 + 0.08*k, tem:7 + 8*k });
      if (k > 0.6){ onda(t.x, t.y, t.z + 28, k); fxAnillo(t.x, t.y, 10, 60 + 90*k, 0.4, colDe(f), 5, 0); }
    }
    if (f.pega) fxTajo(f.x + Math.cos(f.dirA)*22, f.y + 4, f.z + 28, 44, f.cara > 0 ? 0 : Math.PI, 0.8, colDe(f), 0.2);
  }
  if (f.estT > 0.36){ ponEst(f, 'quieto'); f.carga = 0; f.tope = false; f.brilloPuno = 0; }
}
function alcanza(at, df, alc, abre, altoMax){
  const dx = df.x - at.x, dy = df.y - at.y, d = Math.hypot(dx, dy);
  if (d > alc + 12*escDe(df)) return false;
  if (Math.abs(df.z - at.z) > (altoMax || 62)) return false;
  if (d < 16) return true;
  return Math.abs(difAng(at.dirA, Math.atan2(dy, dx))) < (abre || 1.1);
}
function puntoImpacto(df){ return [df.x, df.y, df.z + 28*PJ[df.pj].esc]; }

// ---------------- esquiva, parada, estallido y persecución ----------------
function iniciaDash(f, a){
  if (f.dashCd > 0) return false;
  if (f.en < 10){ if (!f.cpu) aviso('Sin energía suficiente'); return false; }
  if (!(modoJuego === 'entreno' && !f.cpu)) f.en -= 10;
  f.dashA = a; f.dashCd = 0.38; f.apunta = null; ponEst(f, 'dash'); f.inv = 0.2; f.reflejado = false;
  if (Math.abs(Math.cos(a)) > 0.2 && !blanco(f, 300)) f.cara = Math.cos(a) > 0 ? 1 : -1;
  sfx('esquiva', 1, f); fxPolvo(f.x, f.y, 22); for (let i = 0; i < 4; i++) fxViento(f.x, f.y, f.z, a, 'rgba(255,255,255,');
  if (f === P1) vibra(12);
  return true;
}
function actDash(f, dt){
  const v = 880*Math.exp(-f.estT*5.2); f.vx = Math.cos(f.dashA)*v; f.vy = Math.sin(f.dashA)*v;
  if (f.estT > 0.21){ ponEst(f, 'quieto'); f.vx *= 0.4; f.vy *= 0.4; }
}
function reflejo(f, at){                                    // esquiva perfecta: el mundo se frena
  if (f.reflejado) return; f.reflejado = true; f.reflejos++;
  f.contra = 1.6; f.inv = 0.45; f.en = Math.min(f.enMax, f.en + 22); if (!f.forma) f.ult = Math.min(100, f.ult + 7);
  camaraLenta(0.25, 0.42); sfx('reflejo', 1, f); fxNumero(f.x, f.y, f.z + 62, 'REFLEJO', colDe(f), true); destello(colDe(f), 0.16); POST.ab = 0.02;
  if (f === P1) vibra([10, 30, 10]); evento('reflejo', f);
}
function parada(df, at, o){
  const [hx, hy, hz] = puntoImpacto(df); df.paradas++;
  df.en = Math.min(df.enMax, df.en + 16); if (!df.forma) df.ult = Math.min(100, df.ult + 6); df.contra = 1.2; df.inv = 0.3;
  const x = lerp(df.x, at.x, 0.4), y = lerp(df.y, at.y, 0.4);
  fxDestello(x, y, hz, 34, '#ffffff', 0.2); fxAnillo(x, y, 8, 110, 0.4, colDe(df), 5, hz); fxChispas(x, y, hz, 22, '#fff3c0', 620); onda(x, y, hz, 0.9);
  sfx('parada', 1, df); hitStop(0.13); camaraLenta(0.45, 0.25); temblor(6, 0.2); fxNumero(hx, hy, hz + 36, '¡PARADA!', '#ffffff', true);
  if (!o.lejos && Math.hypot(at.x - df.x, at.y - df.y) < 170 && !at.armadura){ at.presa = null; at.apunta = null; at.brilloPuno = 0; at.cargaPecho = 0; ponEst(at, 'dano'); at.aturdido = 0.62; const a = Math.atan2(at.y - df.y, at.x - df.x); at.vx = Math.cos(a)*260; at.vy = Math.sin(a)*260; }
  if (df === P1) vibra(35); evento('parada', df);
}
function estallido(f){                                     // rompe el combo del rival
  if (f.estallidoCd > 0 || f.en < 45 || f.agarradoPor) return false;
  f.en -= 45; f.estallidoCd = 9; ponEst(f, 'estallido'); f.inv = 0.6; f.vx = f.vy = 0; f.vz = 0; f.pose.rot = 0;
  fxAnillo(f.x, f.y, 12, 170, 0.45, colDe(f), 8); fxAnillo(f.x, f.y, 8, 90, 0.35, '#ffffff', 5, f.z + 28); fxDestello(f.x, f.y, f.z + 28, 54, colDe(f), 0.25); onda(f.x, f.y, f.z + 28, 1.3);
  sfx('estallido', 1, f); temblor(9, 0.3); hitStop(0.08); fxNumero(f.x, f.y, f.z + 64, 'RUPTURA', colDe(f), true);
  const t = rival(f); if (t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 190) golpea(f, t, { dmg:12, kb:640, kbz:220, bloqueable:false, hs:0.04 });
  evento('ruptura', f); return true;
}
function puedePerseguir(f){ const t = rival(f); return t && !t.ko && (t.est === 'aire' || t.est === 'proy') && t.persec < 3 && t.lanzadoPor === f && f.en >= 12 && Math.hypot(t.x - f.x, t.y - f.y) > 60 && (libre(f) || ((f.est === 'golpe' || f.est === 'cargado' || f.est === 'rafagaFin' || f.est === 'danzaFin') && f.hecho && f.estT > 0.12) || f.est === 'persigue' && f.hecho); }
function persigue(f){                                      // aparece en la trayectoria del rival y lo remata en el aire
  const t = rival(f); f.en -= 12; t.persec++; f.persN = t.persec;
  fxPolvo(f.x, f.y, 26); fxDestello(f.x, f.y, f.z + 28, 18, colDe(f), 0.14);
  for (let i = 0; i < 5; i++){ const k = i/5; f.rastro.push({ x:lerp(f.x, t.x, k), y:lerp(f.y, t.y, k), z:lerp(f.z, t.z, k), cara:f.cara, t:T_JUEGO + k*0.06, tex:null }); }
  const a = Math.atan2(t.vy, t.vx), v = Math.hypot(t.vx, t.vy), d = clamp(v*0.1, 30, 110);
  f.x = clamp(t.x + Math.cos(a)*d, 14, MUNDO.w - 14); f.y = clamp(t.y + Math.sin(a)*d, 14, MUNDO.h - 14); f.z = Math.max(0, t.z + t.vz*0.09);
  f.dirA = Math.atan2(t.y - f.y, t.x - f.x); encara(f, f.dirA); f.vx = f.vy = f.vz = 0; ponEst(f, 'persigue'); f.ataqueId = ++ataqueId; f.inv = 0.25;
  sfx('teleport', 1, f); camaraLenta(0.35, 0.12);
}
function actPersigue(f, dt){
  const t = rival(f);
  if (!f.hecho && f.estT > 0.1){
    f.hecho = true;
    if (t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 150){
      const n = f.persN, fin = n >= 3; t.x = f.x + Math.cos(f.dirA)*30; t.y = f.y + Math.sin(f.dirA)*30; t.z = Math.max(t.z, f.z);
      if (fin){ golpea(f, t, { dmg:78, kb:260, kbz:0, bloqueable:false, fuerte:true, hs:0.15, tem:14, forzar:true }); if (!t.ko){ ponEst(t, 'aire'); t.vz = -1500; t.giro = 10; t.clava = f; } }
      else golpea(f, t, { dmg:46, kb:n === 1 ? 1050 : 380, kbz:n === 1 ? 260 : 640, bloqueable:false, fuerte:true, hs:0.09, tem:8, ang:f.dirA + (n === 1 ? 0 : 0.5) });
      const [hx, hy, hz] = puntoImpacto(t); onda(hx, hy, hz, 0.8); fxTajo(hx, hy + 4, hz, 46, rand(-0.6, 0.6) + (f.cara > 0 ? 0 : Math.PI), 0.8, colDe(f), 0.2);
      evento('persecucion', f);
    }
  }
  if (f.estT > 0.42){ ponEst(f, 'quieto'); }
}

function golpea(at, df, o){
  if (df.ko || df.est === 'transforma' || df.est === 'choque') return 0;
  if (df.est === 'dash' && df.estT < 0.17 && !o.area){ reflejo(df, at); return 0; }
  if (df.inv > 0) return 0;
  const a = o.ang !== undefined ? o.ang : Math.atan2(df.y - at.y, df.x - at.x);
  const n = at.hitsT > 0 ? at.hits : 0, escala = o.sinEscala ? 1 : Math.max(0.42, 1 - 0.055*Math.max(0, n - 3));
  let mult = (at.forma ? 1.28 : 1)*PJ[at.pj].pot*at.mods.dano*escala, critico = false;
  if (at.contra > 0 && o.dmg > 15){ mult *= 1.45; at.contra = 0; critico = true; }
  else if ((df.est === 'golpe' || df.est === 'cargado') && !df.hecho && o.dmg > 15){ mult *= 1.25; critico = true; }     // contragolpe
  const dmg = (o.dmg || 0)*mult;
  const [hx, hy, hz] = puntoImpacto(df);
  const deFrente = Math.abs(at.x - df.x) < 14 || Math.sign(at.x - df.x) === df.cara || o.ang !== undefined;
  if (df.est === 'bloquea' && deFrente && df.en > 0){
    if (o.bloqueable !== false && df.bloqEst < 0.16){ parada(df, at, o); return 0; }
    if (o.bloqueable !== false){
      const chip = dmg*(o.chip || 0.12);
      df.hp = Math.max(1, df.hp - chip); df.en = Math.max(0, df.en - dmg*0.3);
      const kb = Math.min(o.kb || 0, 320)*0.7 + 50;
      df.vx += Math.cos(a)*kb; df.vy += Math.sin(a)*kb;
      fxChispas(hx - Math.cos(a)*12, hy - Math.sin(a)*8, hz, 9, '#9fe8ff', 340, a + Math.PI, 1.6); fxAnillo(hx - Math.cos(a)*14, hy, 6, 34, 0.22, '#8cdcff', 4, hz);
      sfx('bloqueo', 1, df); hitStop(0.035); df.bloqFlash = 0.15; at.hits = 0;
      if (df.en <= 0){ ponEst(df, 'dano'); df.aturdido = 1.1; fxNumero(hx, hy, hz + 40, 'GUARDIA ROTA', '#ff6a5a', true); sfx('rompe', 1, df); onda(hx, hy, hz, 1); temblor(8, 0.3); }
      return chip;
    }
    if (o.rompe){ fxNumero(hx, hy, hz + 44, 'GUARDIA ROTA', '#ff6a5a', true); sfx('rompe', 1, df); df.en = Math.max(0, df.en - 30); }
  }
  if (modoJuego === 'entreno' && df.cpu){ if (df.hp - dmg <= 0) df.hp = df.hpMax; }
  df.hp -= dmg; at.danoHecho += dmg;
  if (!at.forma) at.ult = Math.min(100, at.ult + dmg*0.145*at.mods.ult);
  if (!df.forma) df.ult = Math.min(100, df.ult + dmg*0.085*modsDe(df).ult);
  df.flash = 0.12;
  if (at.hitsT > 0){ at.hits++; at.danoCombo += dmg; } else { at.hits = 1; at.danoCombo = dmg; }
  at.hitsT = 1.5; at.hitsMax = Math.max(at.hitsMax, at.hits); df.hits = 0;
  const col = colDe(at), grande = o.fuerte || critico;
  fxDestello(hx, hy, hz, grande ? 30 : 15, col, grande ? 0.22 : 0.12);
  fxChispas(hx, hy, hz, grande ? 20 : 8, col, grande ? 700 : 400, a, 1.3);
  if (grande){ fxAnillo(hx, hy, 6, 62, 0.28, col, 4, hz); luz(hx, hy, hz, 260, col3(col), 6, 0.25); }
  const reg = at.pj === 'regente' ? 1.2 : 1;
  sfx(grande ? 'golpeFuerte' : 'golpe', (o.vol || 1)*reg, df);
  hitStop((o.hs || 0.045)*(critico ? 1.6 : 1)); temblor(o.tem || 2, grande ? 0.35 : 0.12); empujaCam(Math.cos(a), Math.sin(a), grande ? 9 : 2.5);
  if (grande && (o.hs || 0) >= 0.12) impactoFoto(col);
  if (critico){ fxNumero(hx, hy, hz + 46, 'CONTRA', '#ffffff'); sfx('critico', 1, df); }
  fxNumero(hx, hy, hz + 24, Math.max(1, Math.round(dmg)), grande ? '#ffd84a' : '#ffffff', grande);
  if (df === P1 || (at === P1 && grande)) vibra(grande ? 40 : 14);
  df.apunta = null; df.cargaPecho = 0; df.brilloPuno = 0; df.carga = 0; df.tope = false;
  if (grande && df.hp > 0 && Math.random() < 0.6) sfx('queja_' + df.pj, 0.9, df);
  if (df.hp <= 0){
    df.hp = 0; df.ko = true; df.armadura = false;
    lanzar(df, a, Math.max(o.kb || 0, 900), Math.max(o.kbz || 0, 460), o.proy); df.lanzadoPor = at;
    caeKO(df);
    return dmg;
  }
  if (df.armadura) return dmg;
  if (o.kbz || (o.kb || 0) >= 500){ lanzar(df, a, o.kb, o.kbz || 0, o.proy); if (df.lanzadoPor !== at || !o.sigue) df.lanzadoPor = at; }
  else {
    if (df.est !== 'aire' && df.est !== 'proy'){ ponEst(df, 'dano'); df.aturdido = o.stun || 0.28; df.golpeAlto = Math.random() < 0.5; }
    else df.vz = Math.max(df.vz, 190);
    df.vx = Math.cos(a)*(o.kb || 0); df.vy = Math.sin(a)*(o.kb || 0);
  }
  if (Math.abs(at.x - df.x) > 4) df.cara = at.x > df.x ? 1 : -1;
  return dmg;
}
function lanzar(df, a, v, vz, proy){
  if (df.est !== 'aire' && df.est !== 'proy') df.persec = 0;
  ponEst(df, proy ? 'proy' : 'aire');
  df.vx = Math.cos(a)*v; df.vy = Math.sin(a)*v;
  df.vz = proy ? 0 : Math.max(vz, 120);
  if (proy) df.z = Math.max(df.z, 16);
  df.rebotes = 0; df.cruzados.clear(); df.clava = null;
  df.giro = proy ? 0 : (Math.random() < 0.5 ? -1 : 1)*rand(7, 11);
  df.cara = Math.cos(a) > 0 ? -1 : 1;
}

// ---------------- Z: ráfaga de golpes ----------------
function usaZ(f){
  if (!puedeUsar(f, 'z', !f.cpu)) return;
  gasta(f, 'z');
  ponEst(f, 'rafaga');
  f.dirA = distRival(f) < 320 ? haciaRival(f) : (f.cara > 0 ? 0 : Math.PI);
  encara(f, f.dirA);
  f.rafN = f.forma ? 16 : 11; f.rafDados = 0; f.rafT = 0;
  f.ataqueId = ++ataqueId;
  sfx('aire');
}
function actRafaga(f, dt){
  const s = PJ[f.pj].esc, rv = blanco(f, 260);
  const dR = rv ? Math.hypot(rv.x - f.x, rv.y - f.y) : 1e9, cerca = !!rv && dR < 220;
  if (cerca) f.dirA = Math.atan2(rv.y - f.y, rv.x - f.x);   // persigue al más cercano mientras golpea
  const v = cerca && dR > 48*s ? 300 : 70;
  f.vx = Math.cos(f.dirA)*v; f.vy = Math.sin(f.dirA)*v;
  f.rafT -= dt;
  while (f.rafT <= 0 && f.rafDados < f.rafN){
    f.rafT += 0.062; f.rafDados++;
    const off = rand(-8, 8), dist = rand(26, 40)*s;
    const px = f.x + Math.cos(f.dirA)*dist - Math.sin(f.dirA)*off, py = f.y + Math.sin(f.dirA)*dist*0.9 + Math.cos(f.dirA)*off*0.3;
    fxPuno(px, py, f.z + rand(20, 34)*s, f.dirA, f.pj === 'regente' ? '#eab48e' : f.forma ? '#f1ecf8' : '#25338a');
    let dio = false;
    for (const t of objetivosDe(f)){
      if (t.ko || !alcanza(f, t, 64*s, 0.95)) continue;
      dio = true;
      impacta(f, t, { dmg: (f.forma ? 10 : 8)*(f.pj === 'regente' ? 1.2 : 1), kb:50, stun:0.4, hs:0.012, tem:1.5, vol:0.55, chip:0.1 });
      if (!t.ko && t.est !== 'aire' && t.est !== 'proy' && !t.aire && !(t.masa > 4)){   // lo mantiene delante
        t.x = lerp(t.x, f.x + Math.cos(f.dirA)*36*s, 0.25); t.y = lerp(t.y, f.y + Math.sin(f.dirA)*36*s, 0.25);
      }
    }
    if (!dio) sfx('aire');
  }
  if (f.rafDados >= f.rafN && f.rafT <= 0.0){ ponEst(f, 'rafagaFin'); sfx('carga', 0.5); f.vx = f.vy = 0; }
}
function actRafagaFin(f, dt){
  const s = PJ[f.pj].esc;
  const WIND = 0.24;
  if (f.pj === 'regente') return actMartillo(f, dt);
  f.vx *= Math.exp(-10*dt); f.vy *= Math.exp(-10*dt);
  if (f.estT < WIND){
    f.brilloPuno = f.estT/WIND;
    if (Math.random() < 0.6) fxConverge(f.x - Math.cos(f.dirA)*10, f.y, f.z + 26*s, f.forma ? '#ffb0f0' : '#8af2ff', 2, 60);
  } else if (!f.hecho){
    f.hecho = true; f.brilloPuno = 1;
    const ax = f.x + Math.cos(f.dirA)*40*s, ay = f.y + Math.sin(f.dirA)*40*s;
    f.vx = Math.cos(f.dirA)*260; f.vy = Math.sin(f.dirA)*260;
    fxAnillo(ax, ay, 10, f.forma ? 150 : 90, 0.4, f.forma ? 'rgba(255,150,235,0.9)' : 'rgba(150,240,255,0.9)', 6);
    fxDestello(ax, ay, f.z + 26*s, f.forma ? 46 : 32, f.forma ? '#ffc0f4' : '#c8faff', 0.2);
    temblor(f.forma ? 12 : 8, 0.3);
    let golpeo = false;
    for (const t of objetivosDe(f)){
      if (t.ko) continue;
      if (alcanza(f, t, 72*s, 1.05)){
        if (impacta(f, t, { dmg: f.forma ? 104 : 90, kb: f.forma ? 1250 : 1020, kbz: f.forma ? 660 : 560, bloqueable:false, fuerte:true, hs:0.12, tem:10 }) > 0) golpeo = true;
      } else if (f.forma && alcanza(f, t, 170, 0.6)){                         // la onda de choque de la forma final
        impacta(f, t, { dmg:55, kb:900, kbz:420, bloqueable:false, fuerte:true, hs:0.08, tem:8 });
      }
    }
    if (!golpeo) sfx('golpeFuerte', 0.6);
    marca('grieta', { x:ax, y:ay, r: f.forma ? 70 : 46, n:7 });
  }
  if (f.estT > WIND + 0.36){ ponEst(f, 'quieto'); f.brilloPuno = 0; }
}

// ---------------- X: rayo del pecho ----------------
function lanzaRayo(f, a){
  if (!puedeUsar(f, 'x', !f.cpu)) return;
  gasta(f, 'x');
  ponEst(f, 'rayo'); f.dirA = a; encara(f, a);
  f.rayoOn = false; f.rayoTick = 0; f.rayoN = 0; f.rayoEdif = new Set();
  f.vx = f.vy = 0;
  sfx('carga', 0.8);
}
function rayoGeom(f){
  const R = f.forma ? RAYO_F : RAYO, a = f.dirA;
  const h = f.z + altPecho(f) + (f.J ? 0 : 0);
  const x0 = f.x + Math.cos(a)*8, y0 = f.y + Math.sin(a)*8;
  return { x0, y0, x1: x0 + Math.cos(a)*R.largo, y1: y0 + Math.sin(a)*R.largo, h, ancho:R.ancho, R };
}
function actRayo(f, dt){
  const R = f.forma ? RAYO_F : RAYO;
  if (f.estT < R.carga){
    f.cargaPecho = f.estT/R.carga;
    if (Math.random() < 0.8) fxConverge(f.x + f.cara*2, f.y, f.z + altPecho(f), R.col[1], 2, 70);
    return;
  }
  if (f.estT < R.carga + R.dura){
    f.cargaPecho = 1;
    if (!f.rayoOn){
      f.rayoOn = true; f.ataqueId = ++ataqueId;
      sfx('rayo', R.dura/0.62); temblor(f.forma ? 6 : 4, R.dura);
      const g = rayoGeom(f);
      marca('quemado', { x:g.x0, y:g.y0, x2:g.x1, y2:g.y1, ancho:g.ancho*0.45, col:R.col[1], vida:12 });
    }
    f.x -= Math.cos(f.dirA)*24*dt; f.y -= Math.sin(f.dirA)*24*dt;     // retroceso
    f.rayoTick -= dt;
    if (f.rayoTick <= 0){ f.rayoTick += 0.1; danoHaz(f, rayoGeom(f), R.dmg/Math.round(R.dura/0.1), f.forma ? 34 : 22, true, ++f.rayoN >= Math.round(R.dura/0.1)); }
    return;
  }
  f.cargaPecho = Math.max(0, f.cargaPecho - dt*4); f.rayoOn = false;
  if (f.estT > R.carga + R.dura + 0.22){ ponEst(f, 'quieto'); f.cargaPecho = 0; }
}
// daño de un haz (rayo o cañón) en un tic
function danoHaz(f, g, dmg, dmgEdif, bloqueable, ultimo, kbFin){
  for (const rv of objetivosDe(f)){
    if (!rv.ko && !choque && (rv.est === 'rayo' || rv.est === 'canon') && rv.rayoOn && Math.abs(difAng(f.dirA, rv.dirA)) > 2.45 && distSeg(rv.x, rv.y, g.x0, g.y0, g.x1, g.y1) < g.ancho/2 + 46){ iniciaChoque(f, rv); return; }
    if (rv.ko || distSeg(rv.x, rv.y, g.x0, g.y0, g.x1, g.y1) > g.ancho/2 + 12 || rv.z > g.h + 50) continue;
    impacta(f, rv, { lejos:true, dmg, kb: ultimo ? (kbFin || 760) : 220, kbz: ultimo ? 240 : 0, stun:0.3, bloqueable, chip:0.35, ang:f.dirA, hs:0.008, tem:2, vol:0.6 });
  }
  // edificios, árboles y farolas en el camino
  const L = Math.hypot(g.x1 - g.x0, g.y1 - g.y0), paso = 22, vistos = new Set();
  const nx = -(g.y1 - g.y0)/L, ny = (g.x1 - g.x0)/L, lado = g.ancho*0.35;
  for (let d = 0; d < L; d += paso){
    const u = d/L, px = lerp(g.x0, g.x1, u), py = lerp(g.y0, g.y1, u);
    for (const o of (g.ancho > 60 ? [-lado, 0, lado] : [0])){
      const qx = px + nx*o, qy = py + ny*o;
      const b = edifEn(qx, qy, 0);
      if (b && !vistos.has(b) && b.fh > g.h*0.6){
        vistos.add(b);
        if (!f.rayoEdif.has(b)){ f.rayoEdif.add(b); agujero(b, qx, qy, g.h, 12 + g.ancho*0.45); sfx('choque'); }
        danaEdificio(b, dmgEdif, qx, qy - g.h);
      }
    }
    tumbaCosas(px, py, g.ancho/2 + 6, Math.atan2(g.y1 - g.y0, g.x1 - g.x0), f);
  }
}

// ---------------- C: patada voladora (o el cañón en la forma final) ----------------
function lanzaPatada(f, a, d){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c');
  // ayuda de puntería: si el destino cae cerca del rival, la patada va a por él
  const tx = f.x + Math.cos(a)*d, ty = f.y + Math.sin(a)*d, rv = blanco(f, C_MAX + 40);
  if (rv && Math.hypot(rv.x - tx, rv.y - ty) < 110){ a = Math.atan2(rv.y - f.y, rv.x - f.x); d = Math.hypot(rv.x - f.x, rv.y - f.y) + 30; }
  d = clamp(d, C_MIN, C_MAX);
  ponEst(f, 'salto');
  f.sx = f.x; f.sy = f.y;
  f.tx = clamp(f.x + Math.cos(a)*d, 10, MUNDO.w - 10); f.ty = clamp(f.y + Math.sin(a)*d, 10, MUNDO.h - 10);
  f.saltoD = Math.hypot(f.tx - f.x, f.ty - f.y);
  f.saltoDur = clamp(f.saltoD/1150, 0.17, 0.42);
  f.dirA = a; encara(f, a); f.cruzados.clear();
  f.ataqueId = ++ataqueId;
  sfx('salto'); fxPolvo(f.x, f.y, 30); fxAnillo(f.x, f.y, 6, 40, 0.3, 'rgba(200,200,200,0.7)', 3);
  marca('grieta', { x:f.x, y:f.y, r:30, n:5 });
}
function actSalto(f, dt){
  const s = PJ[f.pj].esc;
  const u = clamp(f.estT/f.saltoDur, 0, 1);
  f.x = lerp(f.sx, f.tx, u); f.y = lerp(f.sy, f.ty, u);
  f.z = Math.sin(u*Math.PI)*Math.min(55, f.saltoD*0.12);
  f.vx = Math.cos(f.dirA)*1100; f.vy = Math.sin(f.dirA)*1100;
  // atraviesa lo que pille por el camino
  const b = edifEn(f.x, f.y, 4);
  if (b && f.z < b.fh && !f.cruzados.has(b)){
    f.cruzados.set(b, 1);
    agujero(b, f.x, f.y, f.z + 20, 13);
    danaEdificio(b, 60, f.x, f.y - 20); sfx('choque'); temblor(4, 0.15);
  }
  tumbaCosas(f.x, f.y, 14, f.dirA, f);
  for (const rv of objetivosDe(f)){
    if (rv.ko || rv.inv > 0 || Math.hypot(rv.x - f.x, rv.y - f.y) > 36*s + 12*escDe(rv) || Math.abs(rv.z - f.z) > 55) continue;
    impacta(f, rv, { dmg:60, kb:0, stun:0.75, bloqueable:false, hs:0.07, tem:6, ang:f.dirA });
    if (!rv.ko){
      rv.vx = rv.vy = 0;
      if (rv.est === 'aire' || rv.est === 'proy'){ ponEst(rv, 'dano'); rv.aturdido = 0.75; }
      f.x = rv.x - Math.cos(f.dirA)*28*s; f.y = rv.y - Math.sin(f.dirA)*28*s;
      f.presa = rv;
      ponEst(f, 'patada2'); f.vx = f.vy = 0;
      return;
    }
  }
  if (u >= 1){
    f.z = 0; f.vx = f.vy = 0;
    ponEst(f, 'aterriza');
    fxAnillo(f.x, f.y, 10, 80, 0.35, 'rgba(220,210,190,0.8)', 5);
    for (let i = 0; i < 5; i++) fxPolvo(f.x + rand(-30, 30), f.y + rand(-12, 12), 34);
    marca('grieta', { x:f.x, y:f.y, r:54, n:8 });
    sfx('caida'); temblor(5, 0.2);
    for (const rv of objetivosDe(f)) if (!rv.ko && Math.hypot(rv.x - f.x, rv.y - f.y) < 80 && rv.z < 30) impacta(f, rv, { dmg:30, kb:320, stun:0.35, bloqueable:true });
    salirDeEdificios(f, f.dirA);
  }
}
function actPatada2(f, dt){
  const rv = f.presa;
  f.z = Math.max(0, f.z - 120*dt);
  if (f.estT >= 0.16 && !f.hecho){
    f.hecho = true;
    if (!rv){ ponEst(f, 'quieto'); return; }
    const [hx, hy, hz] = puntoImpacto(rv);
    impacta(f, rv, { dmg:115, kb:1600, proy:true, bloqueable:false, fuerte:true, hs:0.16, tem:14, ang:f.dirA }); onda(hx, hy, hz, 1.3);
    for (const t of objetivosDe(f)) if (t !== rv && !t.ko && Math.hypot(t.x - hx, t.y - hy) < 90) impacta(f, t, { dmg:50, kb:700, kbz:200, bloqueable:false, ang:f.dirA });
    f.presa = null;
    camaraLenta(0.35, 0.32);
    fxAnillo(hx, hy, 10, 120, 0.45, 'rgba(255,255,255,0.9)', 7);
    fxDestello(hx, hy, hz, 44, '#ffffff', 0.24);
    fxChispas(hx, hy, hz, 20, '#8af2ff', 700, f.dirA, 0.9);
  }
  if (f.estT > 0.5){ ponEst(f, 'quieto'); f.z = 0; salirDeEdificios(f, f.dirA); }
}

// ---------------- V: la forma final ----------------
function transforma(f){
  if (!puedeUsar(f, 'v', !f.cpu)) return;
  ponEst(f, 'transforma'); f.inv = 1.6; f.vx = f.vy = 0;
  sfx('transforma');
  const B = { ascua:['¡FRAGUA TOTAL!', 'ASCUA ABRE TODAS LAS VÁLVULAS'], boros:['¡RÁFAGA METEÓRICA!', 'BOROS LIBERA SU FORMA FINAL'], regente:['¡FURIA VILTRUMITA!', 'EL REGENTE DESATA TODA SU FUERZA'], tornado:['¡PODER MÁXIMO!', 'TORNADO LIBERA TODO SU PODER PSÍQUICO'] }[f.pj];
  cinematica(f, B[0], B[1]);
}
function actTransforma(f, dt){
  const k = f.estT;
  const cU = COL_ULT[f.pj];
  if (k < 0.95){
    temblor(2 + k*7, 0.1);
    if (Math.random() < 0.9){ fxSube(f.x, f.y, Math.random() < 0.5 ? cU[0] : '#ffffff', 2); fxConverge(f.x, f.y, f.z + 28, cU[1], 2, 150); }
    if (f.pj === 'boros'){                                   // el fuego de la ráfaga meteórica empieza a prender
      for (let i = 0; i < 3; i++) fxFuego(f.x + rand(-26, 26)*k, f.y + rand(-8, 8), rand(0, 10), rand(-20, 20), rand(-10, 10), rand(80, 220), rand(5, 10)*(0.6 + k));
    }
    if (Math.random() < 0.15) fxEscombro(f.x + rand(-50, 50), f.y + rand(-20, 20), 0, '#7a776f', 0.6);
  } else if (!f.hecho){
    f.hecho = true;
    f.forma = 1; f.formaT = FORMA_DUR; destello(colDe(f), 0.9); onda(f.x, f.y, f.z + 28, 2); f.enMax = 200; f.en = 200; f.hp = Math.min(f.hpMax, f.hp + 120); f.ult = 100;
    f.cd.z = f.cd.x = f.cd.c = 0;
    sfx('explosion');
    temblor(16, 0.5);
    fxAnillo(f.x, f.y, 20, 260, 0.6, cU[2], 10);
    if (f.pj === 'boros') estallidoFuego(f.x, f.y);
    f.fuegoT = f.pj === 'boros' ? 2.2 : 0; f.fuegoX = f.x; f.fuegoY = f.y;
    fxAnillo(f.x, f.y, 10, 160, 0.45, 'rgba(255,255,255,0.95)', 6);
    marca('crater', { x:f.x, y:f.y, r:70, vida:30 }); marca('grieta', { x:f.x, y:f.y, r:120, n:10, vida:30 });
    for (let i = 0; i < 18; i++) fxEscombro(f.x + rand(-40, 40), f.y + rand(-20, 20), 0, '#8a867c', 1.4);
    for (const t of objetivosDe(f)) if (!t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 240) impacta(f, t, { dmg:25, kb:780, kbz:260, bloqueable:false, fuerte:true });
    for (const b of edificios) if (b.etapa < 2 && Math.hypot(b.x + b.w/2 - f.x, b.y + b.h/2 - f.y) < 260) danaEdificio(b, 60, b.x + b.w/2, b.y + b.h/2);
  }
  if (f.estT > 1.3) ponEst(f, 'quieto');
}

// ---------------- C en la forma final: el cañón ----------------
function lanzaCanon(f, a){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c');
  ponEst(f, 'canon'); f.dirA = a; encara(f, a); f.armadura = true;
  f.vx = f.vy = 0; f.rayoOn = false; f.rayoTick = 0; f.rayoN = 0; f.rayoEdif = new Set();
  tecnica('¡RUGIENTE CAÑÓN DE ESTRELLA COLAPSANTE!', null, 1.6); decir(f, 'canon');
  sfx('carga', 2.6); sfx('gong');
}
function canonGeom(f){
  const a = f.dirA, s = PJ[f.pj].esc;
  const x0 = f.x + Math.cos(a)*22*s, y0 = f.y + Math.sin(a)*22*s;
  return { x0, y0, x1: x0 + Math.cos(a)*CANON.largo, y1: y0 + Math.sin(a)*CANON.largo, h: f.z + 28*s, ancho: CANON.ancho };
}
function actCanon(f, dt){
  const k = f.estT;
  oscuroObj = 0.6;
  if (k < CANON.carga){
    f.cargaPecho = k/CANON.carga;
    temblor(2 + 5*f.cargaPecho, 0.1);
    const g = canonGeom(f);
    fxConverge(g.x0, g.y0, g.h, Math.random() < 0.5 ? '#ff8ae0' : '#ffffff', 3, 280);
    return;
  }
  if (k < CANON.carga + CANON.dura){
    if (!f.rayoOn){
      f.rayoOn = true; f.ataqueId = ++ataqueId;
      sfx('rayo', 2.6); sfx('explosion'); temblor(18, CANON.dura);
      destello('#ffffff', 0.7);
      const g = canonGeom(f);
      marca('quemado', { x:g.x0, y:g.y0, x2:g.x1, y2:g.y1, ancho:g.ancho*0.7, col:'#ff6ad8', vida:25 });
    }
    f.x -= Math.cos(f.dirA)*40*dt; f.y -= Math.sin(f.dirA)*40*dt;
    f.rayoTick -= dt;
    const n = Math.round(CANON.dura/0.1);
    if (f.rayoTick <= 0){ f.rayoTick += 0.1; danoHaz(f, canonGeom(f), CANON.dmg/n, 95, false, ++f.rayoN >= n, 1300); }
    return;
  }
  f.cargaPecho = Math.max(0, f.cargaPecho - dt*2); f.rayoOn = false;
  if (k > CANON.carga + CANON.dura + 0.45){ ponEst(f, 'quieto'); f.armadura = false; f.cargaPecho = 0; }
}

// ---------------- la ciudad se rompe ----------------
function palEsc(b){ if (b.pal) return b.pal; const h = (c)=> '#' + c.map((v)=> ('0' + Math.round(clamp(v, 0, 1)*255).toString(16)).slice(-2)).join(''); return (b.pal = [h(b.col), h(b.col.map((v)=> v*0.6)), '#6a6660', '#8b857b']); }
function edifEn(x, y, r){ for (const b of edificios) if (b.etapa < 2 && x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return b; return null; }
// boquete en la pared más cercana al punto (coordenadas del mundo)
function agujero(b, x, y, z, r){
  if (b.etapa >= 2) return;
  const L = [Math.abs(x - b.x), Math.abs(b.x + b.w - x), Math.abs(y - b.y), Math.abs(b.y + b.h - y)], m = L.indexOf(Math.min(...L));
  let px = clamp(x, b.x, b.x + b.w), py = clamp(y, b.y, b.y + b.h); if (m === 0) px = b.x; else if (m === 1) px = b.x + b.w; else if (m === 2) py = b.y; else py = b.y + b.h;
  const pz = clamp(z, 14, b.fh - 8), R = r*1.55;
  for (const q of b.aguj) if (Math.hypot(q[0] - px, q[1] - py, q[2] - pz) < 18){ q[3] = Math.min(46, q[3] + R*0.25); return; }
  if (b.aguj.length >= 10) b.aguj.shift(); b.aguj.push([px, py, pz, R]);
}
function danaEdificio(b, dmg, wx, wy){
  if (!b || b.etapa >= 2) return;
  b.hp -= dmg; b.flash = 0.12; b.temb = Math.min(1.6, 0.3 + dmg*0.01); b.dmgT = T_JUEGO;
  const P = palEsc(b), n = nfx(dmg > 30 ? 9 : 4);
  for (let i = 0; i < n; i++) fxEscombro(wx, wy, rand(12, 52), P[(Math.random()*4) | 0], 1);
  if (dmg > 30) for (let i = 0; i < nfx(8); i++) fxPush({ t:'chispa', x:wx, y:wy, z:rand(20, 60), vx:rand(-220, 220), vy:rand(-220, 220), vz:rand(0, 240), vida:0.5, v0:0.5, c:[0.7, 0.85, 1], s:1.3 });   // cristales
  if (b.hp <= 0) derrumba(b); else if (b.etapa === 0 && b.hp < b.hpMax*0.5) b.etapa = 1;
}
function derrumba(b){
  b.etapa = 2; b.caeT = 0; b.cae = true; b.incX = rand(-0.12, 0.12); b.incY = rand(-0.12, 0.12); b.temb = 0;
  sfx('derrumbe', 1, { x:b.cx, y:b.cy }); temblor(13, 1.1); evento('derrumbe', null);
}
function escombra(b){                                       // montón de escombros permanente
  const R = mulberry32(b.R + 5), P = palEsc(b).map(hexRgb), n = Math.min(130, 26 + (b.w*b.h/420) | 0)*(CAL.nivel ? 1 : 0.6);
  for (let i = 0; i < n; i++){ const u = R(), v = R(), k = 1 - Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5))*1.7, s = 6 + R()*R()*30; escombrosFijos.push({ x:b.x + 8 + u*(b.w - 16), y:b.y + 8 + v*(b.h - 16), z:Math.max(0, k*17*R()) + s*0.14, s, rot:R()*TAU, inc:R()*1.4, incA:R()*TAU, col:P[(R()*4) | 0].map((c, q_, A)=> lerp((A[0] + A[1] + A[2])/3, c, 0.45)*(0.6 + R()*0.35)), an:R() < 0.3 ? 2.4 : 1, b }); }
}
function actCiudad(dt){
  for (const b of edificios){
    if (b.flash > 0) b.flash -= dt; if (b.temb > 0) b.temb = Math.max(0, b.temb - dt*4);
    if (!b.cae) continue;
    b.caeT += dt; const k = b.caeT/1.35;
    if (Math.random() < 0.95) for (let i = 0; i < nfx(3); i++){ const l = Math.random()*4 | 0, u = Math.random(), x = l < 2 ? b.x + u*b.w : l === 2 ? b.x : b.x + b.w, y = l < 2 ? (l ? b.y : b.y + b.h) : b.y + u*b.h; fxPolvo(x, y, rand(40, 78), null, rand(1.2, 2.2)); fxEscombro(x, y, rand(10, b.fh*(1 - k*0.8)), palEsc(b)[(Math.random()*4) | 0], 1.3); }
    if (k >= 1){ b.cae = false; liberaMalla(b.m); b.m = null; escombra(b); pintaMapasPronto(); for (let i = 0; i < nfx(12); i++) fxPolvo(b.x + Math.random()*b.w, b.y + Math.random()*b.h, rand(60, 110), null, rand(1.6, 3)); }
  }
  // objetos sueltos y coches por los aires
  for (const L of [cosas, coches, farolas, arboles]) for (const c of L){
    if (!c.suelto) continue;
    c.x += c.vx*dt; c.y += c.vy*dt; c.z += c.vz*dt; c.vz -= 1100*dt; c.rot += c.vr*dt; c.inc += c.vi*dt;
    if (c.pesada && c.de && !c.dio && Math.hypot(c.vx, c.vy) > 160){ const t = rival(c.de); if (t && !t.ko && Math.hypot(t.x - c.x, t.y - c.y) < 40 && Math.abs(t.z - c.z) < 50){ c.dio = true; golpea(c.de, t, { dmg:48, kb:600, kbz:220, fuerte:true, lejos:true, ang:Math.atan2(c.vy, c.vx) }); revienta(c); } }
    if (c.pesada && Math.hypot(c.vx, c.vy) > 260){ const b = edifEn(c.x, c.y, 8); if (b && c.z < b.fh){ agujero(b, c.x, c.y, c.z + 14, 17); danaEdificio(b, 70, c.x, c.y); sfx('choque', 1, c); revienta(c); } }
    if (c.z < 0){ c.z = 0; if (c.vz < -200){ c.vz *= -0.3; c.vx *= 0.6; c.vy *= 0.6; c.vr *= 0.5; c.vi *= 0.5; if (c.pesada){ sfx('metal', 1, c); fxChispas(c.x, c.y, 4, 10, '#ffd890', 340); c.golpes = (c.golpes || 0) + 1; if (c.golpes > 1) revienta(c); } } else { c.suelto = false; c.inc = Math.round(c.inc/(Math.PI/2))*Math.PI/2; if (c.pesada && Math.abs(Math.sin(c.inc)) > 0.5) c.z = 12; } }
  }
  for (const c of coches) if (c.arde > 0){ c.arde -= dt; if (Math.random() < 0.5*CAL.fx){ fxFuego(c.x + rand(-16, 16), c.y + rand(-9, 9), c.z + 10, 0, 0, rand(40, 110), rand(6, 11)); if (Math.random() < 0.3) fxHumo(c.x, c.y, c.z + 26, 20, null, 1.8, 70); } if (Math.random() < 0.3) luzF(c.x, c.y, c.z + 20, 190, [1, 0.42, 0.12], 2.2); }
}
function revienta(c){
  if (c.reventado) return; c.reventado = true; c.col = [0.06, 0.055, 0.05]; c.arde = 14; c.vx *= 0.2; c.vy *= 0.2;
  estallidoFuego(c.x, c.y, 0.45, c.z); fxDestello(c.x, c.y, c.z + 14, 60, '#ffc070', 0.25); fxAnillo(c.x, c.y, 10, 130, 0.4, '#ffb060', 7); onda(c.x, c.y, c.z + 10, 1); luz(c.x, c.y, 40, 420, [1, 0.5, 0.18], 8, 0.5);
  for (let i = 0; i < 6; i++) fxHumo(c.x + rand(-14, 14), c.y + rand(-14, 14), c.z + 12, 34, null, 1.7, 60); marca('quemado', { x:c.x - 26, y:c.y, x2:c.x + 26, y2:c.y, ancho:34, col:'#ff7a2a', vida:20 });
  sfx('explosion', 0.9, c); temblor(10, 0.35); evento('coche', c.de);
}
function suelta_(c, ang, v, de){ c.suelto = true; c.vx = Math.cos(ang)*v; c.vy = Math.sin(ang)*v; c.vz = rand(180, 380); c.vr = rand(-5, 5); c.vi = rand(4, 9)*(Math.random() < 0.5 ? -1 : 1); c.incA = Math.random() < 0.5 ? 0 : Math.PI/2; c.de = de; c.dio = false; }
function tumbaCosas(x, y, r, ang, de){
  const cerca = (c, m)=> Math.abs(c.x - x) < r + m && Math.abs(c.y - y) < r + m && Math.hypot(c.x - x, c.y - y) < r + m - 2;
  for (const t of arboles) if (t.vivo && cerca(t, 12)){ t.vivo = false; t.inc = 0.01; t.incA = r > 60 ? Math.atan2(t.y - y, t.x - x) : ang; t.caeT = 0; sfx('arbol', 1, t); for (let i = 0; i < 10; i++) fxHoja(t.x, t.y, 34); }
  for (const l of farolas) if (l.vivo && cerca(l, 10)){ l.vivo = false; l.incA = r > 60 ? Math.atan2(l.y - y, l.x - x) : ang; l.caeT = 0; sfx('metal', 0.7, l); fxChispas(l.x, l.y, 40, 12, '#ffe08a', 300); if (mapa.noche > 0.1) pintaMapasPronto(); }
  for (const c of cosas) if (!c.suelto && !c.inmovil && cerca(c, 14)){ if (c.tipo === 'boca' && c.vivo){ c.vivo = false; c.agua = 16; c.ax = c.x; c.ay = c.y; } suelta_(c, r > 60 ? Math.atan2(c.y - y, c.x - x) : ang, rand(220, 420), de); sfx('metal', 0.5, c); }
  for (const c of coches) if (!c.suelto && !c.fijo && cerca(c, 28)){ suelta_(c, r > 60 ? Math.atan2(c.y - y, c.x - x) : ang, rand(380, 620)*(c.reventado ? 0.6 : 1), de); sfx('metal', 1.1, c); fxChispas(c.x, c.y, 14, 12, '#ffe0a0', 420); temblor(5, 0.15); if (r > 100) c.golpes = 1; }
}
function actCaidas(dt){ for (const L of [arboles, farolas]) for (const t of L) if (t.caeT !== undefined && t.caeT < 1){ t.caeT = Math.min(1, t.caeT + dt*2.4); t.inc = 1.42*t.caeT*t.caeT; } for (const c of cosas) if (c.agua > 0){ c.agua -= dt; for (let i = 0; i < 2; i++) fxPush({ t:'chispa', x:c.ax + rand(-2, 2), y:c.ay + rand(-2, 2), z:4, vx:rand(-46, 46), vy:rand(-46, 46), vz:rand(320, 480)*Math.min(1, c.agua/3), vida:0.8, v0:0.8, c:[0.35, 0.5, 0.6], s:1.6 }); } }

// ---------------- choques con edificios ----------------
function choqueEdificio(f, b, sp){
  agujero(b, f.x, f.y, f.z + 18, 14);
  danaEdificio(b, 90 + sp*0.15, f.x, f.y - f.z - 20);
  f.vx *= 0.72; f.vy *= 0.72;
  if (!f.ko) f.hp = Math.max(1, f.hp - 15);
  sfx('choque'); temblor(7, 0.25); hitStop(0.035);
  for (let i = 0; i < 3; i++) fxPolvo(f.x + rand(-14, 14), f.y + rand(-8, 8), 36);
}
const ATRAVIESA = ['embestida', 'agarre'];
function entraEdificio(f, b){
  agujero(b, f.x, f.y, Math.min(f.z, b.fh - 10) + 18, 17);
  danaEdificio(b, f.est === 'vuela' ? 25 : 40, f.x, f.y - Math.min(f.z, 60) - 20);
  sfx('choque', 0.8); temblor(f.est === 'vuela' ? 3 : 5, 0.15);
  for (let i = 0; i < 2; i++) fxPolvo(f.x + rand(-12, 12), f.y + rand(-6, 6), 28);
}
// Altura del suelo bajo el luchador: la azotea si está encima de un edificio en pie.
function alturaSuelo(f){
  let h = 0;
  for (const b of edificios){
    if (b.etapa >= 2 || b.fh <= h || f.z < b.fh - 8) continue;
    if (f.x > b.x && f.x < b.x + b.w && f.y > b.y && f.y < b.y + b.h) h = b.fh;
  }
  return h;
}
// Volando va bien alto (se nota la altura) y atraviesa los edificios que se crucen.
const ALTURA_VUELO = 92;
function alturaVuelo(f){ return f.pj === 'regente' ? 9 + Math.sin(T_JUEGO*3 + f.semilla)*2 : ALTURA_VUELO + Math.sin(T_JUEGO*3 + f.semilla)*4; }     // el Regente vuela a ras de suelo
function libreEn(x, y, r){
  for (const b of edificios) if (b.etapa < 2 && x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return false;
  return true;
}
// Si ha quedado dentro de un edificio (aterrizar sobre él, solares pegados), lo saca
// primero hacia atrás por donde vino y si no, al hueco libre más cercano.
function salirDeEdificios(f, ang){
  const r = 11*PJ[f.pj].esc;
  if (libreEn(f.x, f.y, r)) return;
  const dentro = (x, y)=> x < 10 || x > MUNDO.w - 10 || y < 10 || y > MUNDO.h - 10;
  if (ang !== undefined){
    for (let d = 6; d < 700; d += 6){
      const x = f.x - Math.cos(ang)*d, y = f.y - Math.sin(ang)*d;
      if (!dentro(x, y) && libreEn(x, y, r)){ f.x = x; f.y = y; return; }
    }
  }
  for (let d = 6; d < 600; d += 6){
    for (let k = 0; k < 16; k++){
      const a = k/16*TAU, x = f.x + Math.cos(a)*d, y = f.y + Math.sin(a)*d;
      if (!dentro(x, y) && libreEn(x, y, r)){ f.x = x; f.y = y; return; }
    }
  }
}
function colisiones(f){
  const r = 11*PJ[f.pj].esc;
  const sp = Math.hypot(f.vx, f.vy);
  const lanzado = f.est === 'aire' || f.est === 'proy' || (f.est === 'dano' && sp > 450);
  if (f.est === 'salto') return;
  // corriendo rápido, volando o en una embestida se abre paso a través de los edificios
  const atraviesa = (f.est === 'corre' || f.est === 'vuela' || ATRAVIESA.includes(f.est)) && sp > 150;
  for (const b of edificios){
    if (b.etapa >= 2){ f.cruzados.delete(b); continue; }
    const dentro = !(f.x < b.x - r || f.x > b.x + b.w + r || f.y < b.y - r || f.y > b.y + b.h + r);
    if (!dentro){
      if (f.cruzados.has(b)){                         // sale por el otro lado: otro boquete
        agujero(b, f.x, f.y, f.z + 18, 13);
        f.cruzados.delete(b);
        for (let i = 0; i < 6; i++) fxEscombro(f.x, f.y, f.z + 20, palEsc(b)[0], 1);
      }
      continue;
    }
    if (f.z >= b.fh) continue;                          // pasa por encima
    if (atraviesa){
      if (!f.cruzados.has(b)){ entraEdificio(f, b); f.cruzados.set(b, { x:f.x, y:f.y }); }
      else {
        const c = f.cruzados.get(b);
        if (Math.hypot(f.x - c.x, f.y - c.y) > 40){
          agujero(b, f.x, f.y, Math.min(f.z, b.fh - 10) + 18, 15);
          danaEdificio(b, f.est === 'vuela' ? 8 : 14, f.x, f.y - 20); c.x = f.x; c.y = f.y;
          if (Math.random() < 0.5) sfx('choque', 0.5);
        }
      }
      if (f.est === 'corre'){ f.vx *= 0.985; f.vy *= 0.985; }
      continue;
    }
    if (lanzado && (sp > 420 || f.cruzados.has(b))){
      if (!f.cruzados.has(b)){ choqueEdificio(f, b, sp); f.cruzados.set(b, { x:f.x, y:f.y }); }
      else {
        const c = f.cruzados.get(b);
        if (c.x !== undefined && Math.hypot(f.x - c.x, f.y - c.y) > 48){
          agujero(b, f.x, f.y, f.z + 18, 12);
          danaEdificio(b, 22, f.x, f.y - 20); c.x = f.x; c.y = f.y;
        }
      }
      if (sp > 140 && b.etapa < 2) continue;
    }
    f.cruzados.delete(b);
    const pl = f.x - (b.x - r), pr = (b.x + b.w + r) - f.x, pt = f.y - (b.y - r), pb = (b.y + b.h + r) - f.y;
    const m = Math.min(pl, pr, pt, pb);
    if (m === pl){ f.x = b.x - r; f.vx = Math.min(0, f.vx); }
    else if (m === pr){ f.x = b.x + b.w + r; f.vx = Math.max(0, f.vx); }
    else if (m === pt){ f.y = b.y - r; f.vy = Math.min(0, f.vy); }
    else { f.y = b.y + b.h + r; f.vy = Math.max(0, f.vy); }
  }
  if (!lanzado && !f.cruzados.size && f.z < 8) salirDeEdificios(f);
  if (lanzado && sp > 300) tumbaCosas(f.x, f.y, 10, Math.atan2(f.vy, f.vx), rival(f));
  // límites de la arena: rebota
  if (f.x < 10){ f.x = 10; f.vx = Math.abs(f.vx)*(lanzado ? 0.35 : 0); }
  if (f.x > MUNDO.w - 10){ f.x = MUNDO.w - 10; f.vx = -Math.abs(f.vx)*(lanzado ? 0.35 : 0); }
  if (f.y < 10){ f.y = 10; f.vy = Math.abs(f.vy)*(lanzado ? 0.35 : 0); }
  if (f.y > MUNDO.h - 10){ f.y = MUNDO.h - 10; f.vy = -Math.abs(f.vy)*(lanzado ? 0.35 : 0); }
}

// ---------------- control (lo usan igual el jugador y la IA) ----------------
function controla(f, inp, dt){
  f.inMx = inp.mx; f.inMy = inp.my; f.mantiene = !!inp.golpeMant;
  const m0 = Math.hypot(inp.mx, inp.my), dir = m0 > 0.15 ? Math.atan2(inp.my, inp.mx) : null;
  if (choque && (choque.a === f || choque.b === f)){ if (inp.golpe || inp.dash || inp.z) choque.pulsa(f); return; }
  if (inp.dash){
    if ((f.est === 'dano' && !f.agarradoPor) || f.est === 'aire' || f.est === 'proy'){ if (!estallido(f) && !f.cpu && f.estallidoCd > 0) aviso('Ruptura lista en ' + Math.ceil(f.estallidoCd) + ' s'); }
    else if (libre(f) || ((f.est === 'golpe' || f.est === 'persigue' || f.est === 'cargado') && (f.hecho || f.est === 'cargado')) || f.est === 'aterriza') iniciaDash(f, dir !== null ? dir : haciaRival(f) + Math.PI);
  }
  if (inp.golpe && puedePerseguir(f)){ persigue(f); return; }
  if (libre(f)){
    let mx = inp.mx, my = inp.my;
    if (m0 > 1){ mx /= m0; my /= m0; }
    const bloq = inp.bloq && f.en > 0 && !f.apunta, antes = f.est, D = PJ[f.pj];
    if (bloq && antes !== 'bloquea') f.bloqEst = 0;
    f.est = bloq ? 'bloquea' : m0 > 0.15 ? (inp.corre ? (D.vuela ? 'vuela' : 'corre') : 'anda') : 'quieto';
    if (f.est === 'vuela' && antes !== 'vuela'){ sfx('despegue', 1, f); fxAnillo(f.x, f.y, 6, 60, 0.35, '#d8d8d8', 4); fxPolvo(f.x, f.y, 26); }
    const vel = D.vel*f.mods.vel*(f.est === 'corre' ? 1.95 : f.est === 'vuela' ? D.velVuelo : 1)*(f.forma ? 1.2 : 1)*(bloq ? 0.3 : 1)*(f.apunta ? 0.55 : 1);
    const k = 1 - Math.exp(-15*dt);
    f.vx = lerp(f.vx, mx*vel, k); f.vy = lerp(f.vy, my*vel, k);
    f.dirIn = dir; if (dir !== null) f.dirA = dir;
    const rapido = f.est === 'corre' || f.est === 'vuela', rv = blanco(f, 460);
    if (f.apunta) encara(f, f.apA);
    else if (rv && !rapido && Math.abs(rv.x - f.x) > 6) f.cara = rv.x > f.x ? 1 : -1;
    else if (Math.abs(mx) > 0.2) f.cara = mx > 0 ? 1 : -1;
    if (inp.golpe) iniciaGolpe(f, dir);
    else if (inp.z) lanzaZ(f);
    else if (inp.v) transforma(f);
    else if (inp.xIni){ if (puedeUsar(f, 'x', !f.cpu)){ f.apunta = 'x'; f.apuntaT = 0; } }
    else if (inp.cIni){ if (puedeUsar(f, 'c', !f.cpu)){ f.apunta = 'c'; f.apuntaT = 0; } }
  } else if (f.est === 'golpe'){
    if (inp.golpe) f.colaGolpe = true;
    f.dirIn = dir;
    if (f.hecho && f.estT > 0.13){                         // tras impactar, el golpe se puede enlazar con una habilidad
      if (inp.z && puedeUsar(f, 'z', !f.cpu)){ f.est = 'quieto'; lanzaZ(f); }
      else if (inp.xIni && puedeUsar(f, 'x', !f.cpu)){ f.est = 'quieto'; f.apunta = 'x'; f.apuntaT = 0; }
      else if (inp.cIni && puedeUsar(f, 'c', !f.cpu)){ f.est = 'quieto'; f.apunta = 'c'; f.apuntaT = 0; }
      else if (inp.v && f.ult >= 100 && !f.forma){ f.est = 'quieto'; transforma(f); }
    }
  }
  if (f.apunta){
    if (!libre(f)){ f.apunta = null; return; }
    f.apuntaT += dt;
    const AC_ = alcanceC(f);
    if (inp.apA !== null && inp.apA !== undefined){
      f.apA = inp.apA;
      f.apD = inp.apMag !== null && inp.apMag !== undefined ? C_MIN + (AC_ - C_MIN)*inp.apMag : (inp.apD === null || inp.apD === undefined ? AC_ : Math.min(AC_, inp.apD));
      const rv = blanco(f, 1200);                            // ligera ayuda de puntería
      if (rv && !f.cpu && f.apunta === 'x'){ const d = difAng(f.apA, haciaRival(f)); if (Math.abs(d) < 0.13) f.apA += d*0.85; }
    }
    else { f.apA = haciaRival(f); f.apD = Math.min(AC_, Math.max(C_MIN, distRival(f) + 10)); }
    if (f.apunta === 'x' && inp.xSuelta){ f.apunta = null; lanzaX(f, f.apA); }
    else if (f.apunta === 'c' && inp.cSuelta){ f.apunta = null; lanzaC(f, f.apA, f.apD); }
  }
}

// ---------------- actualización de cada luchador ----------------
function actualizaLuchador(f, dt, inp){
  const D = PJ[f.pj];
  f.estT += dt; f.bloqEst += dt;
  f.flash = Math.max(0, f.flash - dt); f.inv = Math.max(0, f.inv - dt); f.bloqFlash = Math.max(0, (f.bloqFlash || 0) - dt);
  f.dashCd = Math.max(0, f.dashCd - dt); f.estallidoCd = Math.max(0, f.estallidoCd - dt); f.contra = Math.max(0, f.contra - dt);
  f.comboVentana = Math.max(0, f.comboVentana - dt);
  f.hitsT = Math.max(0, f.hitsT - dt);
  if (f.hitsT <= 0 && f.hits){ if (f.hits >= 4) finCombo(f); f.hits = 0; f.danoCombo = 0; }
  for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
  if (!f.ko){
    const regen = (f.forma ? 20 : (f.est === 'bloquea' ? 3 : 10))*f.mods.regen;
    f.en = Math.min(f.enMax, f.en + regen*dt);
    if (modoJuego === 'entreno' && !f.cpu){ f.en = f.enMax; if (!f.forma) f.ult = 100; }
    if (f.forma && !['canon', 'transforma', 'meteoro', 'arranca', 'eclipse', 'choque'].includes(f.est)){
      f.formaT -= dt; f.ult = clamp(f.formaT/FORMA_DUR*100, 0, 100);
      f.hp = Math.min(f.hpMax, f.hp + 4*dt);
      if (Math.random() < 0.25) fxSube(f.x, f.y, Math.random() < 0.6 ? COL_ULT[f.pj][0] : '#ffffff', 1, f.z);
      if (f.fuegoT > 0){
        f.fuegoT -= dt;
        for (let i = 0; i < 2; i++){ const a = Math.random()*TAU, r = rand(30, 120); fxFuego(f.fuegoX + Math.cos(a)*r, f.fuegoY + Math.sin(a)*r, 0, 0, 0, rand(60, 160), rand(6, 12)*f.fuegoT/2.2); }
      }
      if (f.formaT <= 0){
        f.forma = 0; f.enMax = 100; f.en = Math.min(f.en, 100); f.ult = 0;
        fxAnillo(f.x, f.y, 10, 90, 0.4, COL_ULT[f.pj][0], 4); for (let i = 0; i < 6; i++) fxPolvo(f.x + rand(-20, 20), f.y, 30);
        sfx('apaga', 1, f); if (!f.cpu) aviso('Tu poder se ha agotado');
      }
    }
  }
  if (f.hpRastro > f.hp){ if (f.flash <= 0 && !(rival(f) && rival(f).hitsT > 1)) f.hpRastro = Math.max(f.hp, f.hpRastro - f.hpMax*0.4*dt); } else f.hpRastro = f.hp;

  if (!f.ko && fase === 'pelea' && inp) controla(f, inp, dt);
  else if (libre(f)){
    f.vx *= Math.exp(-10*dt); f.vy *= Math.exp(-10*dt); f.apunta = null;
    f.est = 'quieto';
  }

  switch (f.est){
    case 'golpe': {
      const G = golpesDe(f)[f.combo];
      if (f.estT >= G.imp*0.8){ f.vx *= Math.exp(-13*dt); f.vy *= Math.exp(-13*dt); }
      if (f.estT >= G.imp && !f.hecho){
        f.hecho = true; const fin = f.combo === 3;
        if (G.psi){ const d = G.alc*0.75*D.esc; fxAnillo(f.x + Math.cos(f.dirA)*d, f.y + Math.sin(f.dirA)*d, 4, fin ? 52 : 28, 0.22, '#6effc3', 4, f.z + 26*D.esc); }
        else if (G.hoja) fxTajo(f.x + Math.cos(f.dirA)*26, f.y + Math.sin(f.dirA)*26 + 3, f.z + 28, fin ? 66 : 50, f.cara > 0 ? G.hoja*0.5 : Math.PI - G.hoja*0.5, fin ? 0.95 : 0.62, colDe(f), 0.19, G.hoja < 0);
        else if (f.combo >= 2) fxTajo(f.x + Math.cos(f.dirA)*20, f.y + Math.sin(f.dirA)*20 + 3, f.z + 28, fin ? 46 : 36, f.cara > 0 ? -0.2 : Math.PI + 0.2, 0.7, colDe(f), 0.16);
        const alc = G.alc*D.esc*(f.forma && (G.psi || G.hoja) ? 1.3 : 1);
        for (const t of objetivosDe(f)){
          if (t.ko || !alcanza(f, t, alc, G.psi ? 0.75 : 1.2, G.psi ? 105 : 64)) continue;
          impacta(f, t, { dmg:G.dmg, kb:G.kb, kbz:G.kbz, stun:0.36, fuerte:fin, tem:fin ? 8 : 2 + f.combo, hs:[0.045, 0.05, 0.065, 0.11][f.combo] });
          if (fin) onda(t.x, t.y, t.z + 28, 0.7);
        }
      }
      if (f.estT >= G.dur){
        const era = f.combo;
        f.est = 'quieto'; f.comboVentana = era < 3 ? 0.34 : 0;
        if (f.colaGolpe && era < 3) iniciaGolpe(f, f.dirIn === undefined ? null : f.dirIn);
        else if (f.mantiene && inp && fase === 'pelea'){ ponEst(f, 'cargado'); f.carga = 0; f.tope = false; f.pega = false; sfx('carga', 0.6, f); }
      }
      break;
    }
    case 'cargado': actCargado(f, dt); break;
    case 'dash': actDash(f, dt); break;
    case 'persigue': actPersigue(f, dt); break;
    case 'estallido': f.z = Math.max(0, f.z - 160*dt); if (f.estT > 0.34) ponEst(f, 'quieto'); break;
    case 'choque': f.vx = f.vy = 0; break;
    case 'rafaga': actRafaga(f, dt); break;
    case 'rafagaFin': actRafagaFin(f, dt); break;
    case 'rayo': actRayo(f, dt); break;
    case 'salto': actSalto(f, dt); break;
    case 'patada2': actPatada2(f, dt); break;
    case 'aterriza': f.vx *= Math.exp(-12*dt); f.vy *= Math.exp(-12*dt); if (f.estT > 0.2) ponEst(f, 'quieto'); break;
    case 'transforma': actTransforma(f, dt); break;
    case 'canon': actCanon(f, dt); break;
    default: if (ACT_EXTRA[f.est]) ACT_EXTRA[f.est](f, dt); break;
    case 'dano':
      f.vx *= Math.exp(-7*dt); f.vy *= Math.exp(-7*dt); if (f.z > 0 && !f.agarradoPor) f.z = Math.max(0, f.z - 260*dt);
      if (f.estT > (f.aturdido || 0.3) && !f.agarradoPor) ponEst(f, 'quieto');
      break;
    case 'aire': {
      f.vz -= GRAV*(f.vz > 0 ? 0.86 : 1)*dt; f.z += f.vz*dt;
      f.vx *= Math.exp(-0.5*dt); f.vy *= Math.exp(-0.5*dt);
      f.pose.rot += f.giro*dt;
      const baseA = alturaSuelo(f);
      if (f.z <= baseA && f.vz < 0){
        f.z = baseA;
        if (f.clava){                                      // rematado contra el asfalto
          const at = f.clava; f.clava = null; f.vz = 260; f.vx *= 0.3; f.vy *= 0.3; f.rebotes = 1;
          fxAnillo(f.x, f.y, 14, 190, 0.5, '#ffe6c8', 9); marca('crater', { x:f.x, y:f.y, r:58, vida:28 }); marca('grieta', { x:f.x, y:f.y, r:125, vida:28, calor:0.3 });
          for (let i = 0; i < 18; i++) fxEscombro(f.x + rand(-26, 26), f.y + rand(-26, 26), 2, '#77726a', 1.5); for (let i = 0; i < 8; i++) fxPolvo(f.x + rand(-44, 44), f.y + rand(-44, 44), 44);
          sfx('explosion', 0.8, f); temblor(18, 0.45); hitStop(0.09); onda(f.x, f.y, 6, 1.4); tumbaCosas(f.x, f.y, 90, 0, at);
          f.hp = Math.max(f.ko ? 0 : 1, f.hp - 30*at.mods.dano);
        } else if (f.vz < -420 && f.rebotes < 1){
          f.vz = -f.vz*0.32; f.rebotes++; f.vx *= 0.6; f.vy *= 0.6;
          fxAnillo(f.x, f.y, 8, 64, 0.3, '#d2c8b9', 5); for (let i = 0; i < 4; i++) fxPolvo(f.x + rand(-14, 14), f.y + rand(-14, 14), 34); marca('grieta', { x:f.x, y:f.y, r:46 });
          sfx('caida', 1, f); temblor(5, 0.18);
        } else {
          f.vz = 0; ponEst(f, f.ko ? 'ko' : 'suelo'); f.persec = 9;
          f.pose.rot = Math.atan2(Math.sin(f.pose.rot), Math.cos(f.pose.rot));
          fxPolvo(f.x, f.y, 30); sfx('caida', 0.8, f);
        }
      }
      break;
    }
    case 'proy': {
      const k = Math.exp(-1.2*dt); f.vx *= k; f.vy *= k;
      f.z = lerp(f.z, 16, 1 - Math.exp(-4*dt));
      f.rastroPolvo = (f.rastroPolvo || 0) - dt;
      if (f.rastroPolvo <= 0){ f.rastroPolvo = 0.035; fxPolvo(f.x, f.y, 24, null, 0.7); if (Math.random() < 0.5) fxEscombro(f.x, f.y, 2, '#6f6a63', 0.7); }
      if (Math.hypot(f.vx, f.vy) < 300){ ponEst(f, 'aire'); f.vz = 140; f.giro = (Math.random() < 0.5 ? -1 : 1)*7; }
      break;
    }
    case 'suelo':
      f.vx *= Math.exp(-7*dt); f.vy *= Math.exp(-7*dt);
      if (f.estT > 0.55 || (f.estT > 0.22 && inp && (inp.dash || Math.hypot(inp.mx, inp.my) > 0.6) && fase === 'pelea')){ ponEst(f, 'levanta'); f.inv = 0.5; }
      break;
    case 'ko': f.vx *= Math.exp(-7*dt); f.vy *= Math.exp(-7*dt); break;
    case 'levanta': if (f.estT > 0.3){ ponEst(f, 'quieto'); f.persec = 0; } break;
  }

  liberaPresas(f);
  // movimiento
  if (f.agarradoPor){ actualizaPose(f, dt); return; }      // lo lleva otro (presa, embestida)
  if (f.est !== 'salto' && !SIN_GRAVEDAD.includes(f.est)){
    f.x += f.vx*dt; f.y += f.vy*dt;
    if (f.est !== 'aire' && f.est !== 'proy' && f.est !== 'patada2'){
      const base = alturaSuelo(f);
      const flota = f.pj === 'tornado' && !f.ko && f.est !== 'suelo' && f.est !== 'levanta' ? 14 + Math.sin(T_JUEGO*2.2)*4 : f.pj === 'regente' && ['quieto', 'intro', 'anda', 'vuela'].includes(f.est) ? 5 + Math.sin(T_JUEGO*2)*1.5 : 0;
      const obj = base + flota;
      if (f.est === 'vuela') f.z = lerp(f.z, Math.max(obj, alturaVuelo(f)), 1 - Math.exp(-6*dt));
      else if (f.z > obj + 6){
        f.z = Math.max(obj, f.z - (f.est === 'golpe' ? 380 : 320)*dt);
        if (f.z <= obj + 0.5 && PJ[f.pj].vuela){ sfx('aterrizaje'); fxPolvo(f.x, f.y - base, 22); }
      }
      else f.z = lerp(f.z, obj, 1 - Math.exp(-6*dt));
    }
  }
  colisiones(f);

  // viento al volar
  if (f.est === 'vuela'){
    f.pasoT -= dt;
    if (f.pasoT <= 0){ f.pasoT = 0.32; sfx('viento'); }
    if (Math.random() < 0.7) fxViento(f.x, f.y, f.z, Math.atan2(f.vy, f.vx), f.pj === 'tornado' ? 'rgba(140,255,200,' : 'rgba(255,255,255,');
  }
  // pasos y polvo al correr
  if (f.est === 'corre' || f.est === 'anda'){
    f.pasoT -= dt*(f.est === 'corre' ? 1.8 : 1);
    if (f.pasoT <= 0){
      f.pasoT = 0.3;
      if (f.pj === 'boros'){ sfx('paso'); if (f.est === 'corre') fxPolvo(f.x - Math.cos(f.dirA)*8, f.y, 16, 'rgba(190,180,165,', 0.6); }
    }
  }
  // estela de imágenes
  const estela = f.est === 'salto' || f.est === 'patada2' || f.est === 'embestida' || (f.est === 'agarre' && f.fase2 === 'va') || (f.est === 'corre' && f.forma) || f.est === 'rafaga' || f.est === 'proy' || (f.est === 'vuela' && f.pj === 'tornado');
  f.rastroT -= dt;
  if (estela && f.rastroT <= 0){
    f.rastroT = 0.035;
    f.rastro.push({ x:f.x, y:f.y, z:f.z, pose:Object.assign({}, f.pose), cara:f.cara, t:T_JUEGO });
    if (f.rastro.length > 8) f.rastro.shift();
  }
  while (f.rastro.length && T_JUEGO - f.rastro[0].t > 0.25) f.rastro.shift();
  if (f.est !== 'rafagaFin') f.brilloPuno = Math.max(0, f.brilloPuno - dt*3);
  if (f.est !== 'rayo' && f.est !== 'canon') f.cargaPecho = Math.max(0, f.cargaPecho - dt*3);

  actualizaPose(f, dt);
}

// =====================================================================
//  HABILIDADES DEL REGENTE Y DE TORNADO (y el despacho de X y C)
// =====================================================================
const COL_ULT = {
  boros:   ['#ff9ae8', '#ffb8f2', 'rgba(255,170,240,0.95)'],
  regente: ['#ff7a4a', '#ffb08a', 'rgba(255,120,60,0.95)'],
  tornado: ['#7affc4', '#b8ffe6', 'rgba(120,255,200,0.95)'],
  ascua:   ['#ffc24a', '#ffe9b0', 'rgba(255,205,110,0.95)']
};
// estados que mueven al luchador por su cuenta (sin la física normal)
const SIN_GRAVEDAD = ['embestida', 'agarre', 'meteoro', 'danza', 'eclipse', 'persigue', 'choque'];
let proyJ = [], vortices = [], edifVol = [];

function lanzaZ(f){ if (f.pj === 'tornado') lanzaEscombros(f); else if (f.pj === 'ascua') lanzaDanza(f); else usaZ(f); }
function lanzaX(f, a){
  if (f.pj === 'regente') lanzaEmbestida(f, a);
  else if (f.pj === 'tornado') lanzaPresa(f, a);
  else if (f.pj === 'ascua') lanzaLuna(f, a);
  else lanzaRayo(f, a);
}
function lanzaC(f, a, d){
  if (f.pj === 'regente'){ if (f.forma) lanzaMeteoro(f, a, d); else lanzaAgarre(f, a, d); }
  else if (f.pj === 'ascua'){ if (f.forma) lanzaEclipse(f); else lanzaPaso(f, a, d); }
  else if (f.pj === 'tornado'){ if (f.forma) lanzaArranca(f, a, d); else lanzaTornado(f, a, d); }
  else { if (f.forma) lanzaCanon(f, a); else lanzaPatada(f, a, d); }
}
// alcance de la puntería de C según la habilidad
function alcanceC(f){
  if (f.pj === 'regente') return f.forma ? 650 : 480;
  if (f.pj === 'tornado') return f.forma ? 720 : 540;
  if (f.pj === 'ascua') return f.forma ? 420 : 430;
  return C_MAX;
}

// sujetar y soltar a alguien (luchador o unidad del ejército)
function sujeta(f, t, x, y, z){
  t.x = x; t.y = y; t.z = Math.max(0, z); t.vx = t.vy = 0;
  { t.agarradoPor = f; if (t.est !== 'dano') ponEst(t, 'dano'); t.aturdido = 9; }
}
function suelta(t){
  if (!t) return;
  if (t.agarradoPor){ t.agarradoPor = null; t.aturdido = 0.3; }
}
function liberaPresas(f){
  if (f.presa && !['agarre', 'embestida', 'patada2'].includes(f.est)){ suelta(f.presa); f.presa = null; }
  if (f.presas && f.est !== 'presa'){ f.presas.forEach(suelta); f.presas = null; }
}
// impacto en área (golpes que caen del cielo, edificios lanzados...)
function impactoArea(f, x, y, r, o, dmgEdif){
  for (const t of objetivosDe(f)){
    if (t.ko) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < r) impacta(f, t, Object.assign({}, o, { area:true, ang: Math.atan2(t.y - y, t.x - x), dmg: o.dmg*(1 - 0.4*d/r) }));
  }
  for (const b of edificios){
    if (b.etapa >= 2) continue;
    const cx = clamp(x, b.x, b.x + b.w), cy = clamp(y, b.y, b.y + b.h);
    if (Math.hypot(cx - x, cy - y) < r) danaEdificio(b, dmgEdif, cx, cy - 30);
  }
  tumbaCosas(x, y, r*0.8, 0, f); onda(x, y, 10, r/130); luz(x, y, 50, r*3, col3(colDe(f)), 6, 0.45);
}

// ---------------- Regente · Z: puños viltrumitas y martillazo ----------------
function actMartillo(f, dt){
  const s = PJ[f.pj].esc, WIND = 0.26;
  f.vx *= Math.exp(-10*dt); f.vy *= Math.exp(-10*dt);
  if (f.estT < WIND){
    f.brilloPuno = f.estT/WIND;
    if (Math.random() < 0.5) fxConverge(f.x, f.y, f.z + 46*s, f.forma ? '#ffb08a' : '#ffe0c0', 2, 60);
  } else if (!f.hecho){
    f.hecho = true;
    const ax = f.x + Math.cos(f.dirA)*34*s, ay = f.y + Math.sin(f.dirA)*34*s;
    let dio = false;
    for (const t of objetivosDe(f)){
      if (t.ko) continue;
      const d = Math.hypot(t.x - ax, t.y - ay);
      if (d < 60*s || alcanza(f, t, 70*s, 1.1)){
        dio = true;
        impacta(f, t, { dmg: f.forma ? 115 : 92, kb:260, stun:0.9, bloqueable:false, fuerte:true, hs:0.13, tem:12 });
        if (!t.ko){                     // lo clava contra el suelo
          if (t.est !== 'aire'){ ponEst(t, 'suelo'); t.z = 0; }
        }
      } else if (d < (f.forma ? 150 : 110)) impacta(f, t, { dmg:30, kb:500, kbz:200, bloqueable:false });
    }
    fxAnillo(ax, ay, 10, f.forma ? 170 : 120, 0.45, f.forma ? 'rgba(255,120,60,0.9)' : 'rgba(255,230,200,0.9)', 7);
    fxDestello(ax, ay, 8, 40, '#fff0d8', 0.2);
    for (let i = 0; i < 10; i++) fxEscombro(ax + rand(-20, 20), ay + rand(-10, 10), 0, '#6a6660', 1.2);
    marca('crater', { x:ax, y:ay, r: f.forma ? 52 : 38, vida:25 }); marca('grieta', { x:ax, y:ay, r: f.forma ? 110 : 80, n:9 });
    temblor(f.forma ? 14 : 10, 0.35); sfx(dio ? 'golpeFuerte' : 'caida'); sfx('explosion', 0.6);
  }
  if (f.estT > WIND + 0.4){ ponEst(f, 'quieto'); f.brilloPuno = 0; }
}

// ---------------- Regente · X: embestida supersónica ----------------
function lanzaEmbestida(f, a){
  if (!puedeUsar(f, 'x', !f.cpu)) return;
  gasta(f, 'x');
  ponEst(f, 'embestida'); f.dirA = a; encara(f, a);
  f.sx = f.x; f.sy = f.y; f.embD = f.forma ? 950 : 720; f.presa = null; f.tocados = new Set(); f.cruzados.clear();
  f.ataqueId = ++ataqueId;
  sfx('despegue'); sfx('golpeFuerte', 0.5);
  fxAnillo(f.x, f.y, 10, 110, 0.35, 'rgba(255,255,255,0.9)', 6, 24);       // estampido sónico
  fxDestello(f.x, f.y, 26, 34, '#ffffff', 0.18);
  temblor(5, 0.2);
}
function actEmbestida(f, dt){
  const s = PJ[f.pj].esc, v = f.forma ? 1800 : 1500;
  f.vx = Math.cos(f.dirA)*v; f.vy = Math.sin(f.dirA)*v;
  f.x += f.vx*dt; f.y += f.vy*dt;
  f.z = lerp(f.z, 30, 1 - Math.exp(-10*dt));
  if (Math.random() < 0.9) fxViento(f.x, f.y, f.z, f.dirA, 'rgba(255,255,255,');
  tumbaCosas(f.x, f.y, 16, f.dirA, f);
  for (const t of objetivosDe(f)){
    if (t.ko || f.tocados.has(t) || t === f.presa) continue;
    if (Math.hypot(t.x - f.x, t.y - f.y) > 34*s + 12*escDe(t) || Math.abs(t.z - f.z) > 70) continue;
    f.tocados.add(t);
    if (!f.presa && !(t.masa > 6)){
      impacta(f, t, { dmg:70, kb:0, stun:1, bloqueable:false, hs:0.05, tem:6, ang:f.dirA });
      if (!t.ko) f.presa = t;
    } else {
      const lado = Math.sign(Math.sin(Math.atan2(t.y - f.y, t.x - f.x) - f.dirA)) || 1;
      impacta(f, t, { dmg:60, kb:900, kbz:260, bloqueable:false, ang: f.dirA + lado*1.2, fuerte:true, hs:0.04 });
    }
  }
  if (f.presa) sujeta(f, f.presa, f.x + Math.cos(f.dirA)*30*s, f.y + Math.sin(f.dirA)*30*s, f.z - 4);
  const recorrido = Math.hypot(f.x - f.sx, f.y - f.sy);
  const borde = f.x < 20 || f.x > MUNDO.w - 20 || f.y < 20 || f.y > MUNDO.h - 20;
  if (recorrido >= f.embD || borde || f.estT > 1.6){
    if (f.presa){
      const t = f.presa; f.presa = null; suelta(t);
      impacta(f, t, { dmg:45, kb:1150, proy:true, bloqueable:false, fuerte:true, ang:f.dirA, hs:0.1, tem:10 });
    }
    f.vx = Math.cos(f.dirA)*200; f.vy = Math.sin(f.dirA)*200;
    ponEst(f, 'aterriza');
    fxAnillo(f.x, f.y, 8, 70, 0.3, 'rgba(255,255,255,0.8)', 4);
    salirDeEdificios(f, f.dirA);
  }
}

// ---------------- Regente · C: agarre y caída desde el cielo ----------------
function lanzaAgarre(f, a, d){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c');
  const tx0 = f.x + Math.cos(a)*d, ty0 = f.y + Math.sin(a)*d, rv = blanco(f, 520);
  if (rv && Math.hypot(rv.x - tx0, rv.y - ty0) < 120){ a = Math.atan2(rv.y - f.y, rv.x - f.x); d = Math.hypot(rv.x - f.x, rv.y - f.y) + 30; }
  d = clamp(d, 110, 480);
  ponEst(f, 'agarre'); f.fase2 = 'va';
  f.sx = f.x; f.sy = f.y;
  f.tx = clamp(f.x + Math.cos(a)*d, 10, MUNDO.w - 10); f.ty = clamp(f.y + Math.sin(a)*d, 10, MUNDO.h - 10);
  f.agDur = Math.max(0.16, Math.hypot(f.tx - f.x, f.ty - f.y)/1300);
  f.dirA = a; encara(f, a); f.presa = null; f.cruzados.clear();
  f.ataqueId = ++ataqueId;
  sfx('despegue');
}
function actAgarre(f, dt){
  const s = PJ[f.pj].esc;
  if (f.fase2 === 'va'){
    const u = clamp(f.estT/f.agDur, 0, 1);
    f.x = lerp(f.sx, f.tx, u); f.y = lerp(f.sy, f.ty, u); f.z = 20 + Math.sin(u*Math.PI)*24;
    f.vx = Math.cos(f.dirA)*1300; f.vy = Math.sin(f.dirA)*1300;
    if (Math.random() < 0.8) fxViento(f.x, f.y, f.z, f.dirA, 'rgba(255,255,255,');
    for (const t of objetivosDe(f)){
      if (t.ko || t.inv > 0 || t.masa > 6) continue;
      if (Math.hypot(t.x - f.x, t.y - f.y) < 34*s + 12*escDe(t) && Math.abs(t.z - f.z) < 70){
        impacta(f, t, { dmg:30, kb:0, stun:2, bloqueable:false, hs:0.06, tem:5, ang:f.dirA });
        if (!t.ko){ f.presa = t; f.fase2 = 'sube'; f.t2 = f.estT; f.vx = f.vy = 0; sfx('despegue'); return; }
      }
    }
    if (u >= 1){
      f.z = 0; f.vx = f.vy = 0; ponEst(f, 'aterriza');
      fxAnillo(f.x, f.y, 10, 80, 0.35, 'rgba(220,210,190,0.8)', 5); marca('grieta', { x:f.x, y:f.y, r:50, n:7 }); sfx('caida');
      for (const t of objetivosDe(f)) if (!t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 80) impacta(f, t, { dmg:30, kb:320, stun:0.35 });
      salirDeEdificios(f, f.dirA);
    }
    return;
  }
  const k = f.estT - f.t2;
  f.vx = f.vy = 0;
  if (f.fase2 === 'sube'){
    const u = clamp(k/0.5, 0, 1);
    f.z = lerp(20, 250, 1 - (1 - u)*(1 - u));
    if (Math.random() < 0.8) fxViento(f.x, f.y, f.z - 20, -Math.PI/2, 'rgba(255,255,255,');
    if (u >= 1){ f.fase2 = 'cae'; f.t2 = f.estT; sfx('aire'); }
  } else if (f.fase2 === 'cae'){
    const u = clamp(k/0.22, 0, 1);
    f.z = lerp(250, 0, u*u);
    fxFuego(f.x + rand(-6, 6), f.y, f.z + 10, 0, 0, 260, rand(4, 7));
    if (u >= 1){
      f.z = 0;
      const t = f.presa; f.presa = null;
      if (t){ suelta(t); t.z = 0; impacta(f, t, { dmg: f.forma ? 190 : 150, kb:200, kbz:320, bloqueable:false, fuerte:true, hs:0.16, tem:18 }); }
      impactoArea(f, f.x, f.y, 130, { dmg:55, kb:650, kbz:300, bloqueable:false }, 90);
      fxAnillo(f.x, f.y, 14, 190, 0.5, 'rgba(255,220,190,0.95)', 9);
      fxDestello(f.x, f.y, 10, 60, '#fff2e0', 0.25);
      for (let i = 0; i < 18; i++) fxEscombro(f.x + rand(-40, 40), f.y + rand(-20, 20), 0, '#6a6660', 1.6);
      for (let i = 0; i < 8; i++) fxPolvo(f.x + rand(-60, 60), f.y + rand(-30, 30), 50);
      marca('crater', { x:f.x, y:f.y, r:80, vida:30 }); marca('grieta', { x:f.x, y:f.y, r:150, n:11, vida:30 });
      sfx('explosion'); temblor(18, 0.45); camaraLenta(0.4, 0.3);
      ponEst(f, 'aterriza'); salirDeEdificios(f);
      return;
    }
  }
  if (f.presa){
    if (f.presa.ko){ suelta(f.presa); f.presa = null; }
    else sujeta(f, f.presa, f.x + f.cara*10*s, f.y + 2, f.z + (f.fase2 === 'cae' ? -26 : 42)*s);
  }
}

// ---------------- Regente · C (furia): meteoro viltrumita ----------------
function lanzaMeteoro(f, a, d){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c');
  d = clamp(d, 0, 650);
  ponEst(f, 'meteoro'); f.fase2 = 'sube'; f.armadura = true; f.inv = 3.2;
  f.tx = clamp(f.x + Math.cos(a)*d, 20, MUNDO.w - 20); f.ty = clamp(f.y + Math.sin(a)*d, 20, MUNDO.h - 20);
  f.ataqueId = ++ataqueId;
  tecnica('¡METEORO VILTRUMITA!', null, 1.3); decir(f, 'canon');
  sfx('despegue'); sfx('golpeFuerte', 0.6);
  fxAnillo(f.x, f.y, 10, 120, 0.4, 'rgba(255,140,80,0.9)', 6);
}
function actMeteoro(f, dt){
  f.vx = f.vy = 0;
  if (f.fase2 === 'sube'){
    const u = clamp(f.estT/0.6, 0, 1);
    f.z = 1000*u*u;
    fxViento(f.x, f.y, Math.min(f.z, 200), -Math.PI/2, 'rgba(255,200,170,');
    if (u >= 1){ f.fase2 = 'apunta'; f.t2 = f.estT; }
  } else if (f.fase2 === 'apunta'){
    // desde el cielo se corrige el punto de caída con el movimiento
    f.tx = clamp(f.tx + (f.inMx || 0)*520*dt, 20, MUNDO.w - 20);
    f.ty = clamp(f.ty + (f.inMy || 0)*520*dt, 20, MUNDO.h - 20);
    f.x = lerp(f.x, f.tx, 1 - Math.exp(-8*dt)); f.y = lerp(f.y, f.ty, 1 - Math.exp(-8*dt));
    if (f.estT - f.t2 > 0.95){ f.fase2 = 'cae'; f.t2 = f.estT; sfx('rayo', 0.6); }
  } else if (f.fase2 === 'cae'){
    const u = clamp((f.estT - f.t2)/0.3, 0, 1);
    f.x = f.tx; f.y = f.ty; f.z = 1000*(1 - u)*(1 - u);
    for (let i = 0; i < 4; i++) fxFuego(f.x + rand(-14, 14), f.y + rand(-4, 4), f.z + rand(0, 60), rand(-30, 30), 0, 220, rand(8, 14));
    if (u >= 1){
      f.z = 0;
      impactoArea(f, f.x, f.y, 250, { dmg:320, kb:1100, kbz:520, bloqueable:false, fuerte:true, hs:0.05 }, 520);
      estallidoFuego(f.x, f.y);
      fxAnillo(f.x, f.y, 20, 320, 0.7, 'rgba(255,150,80,0.95)', 12);
      fxAnillo(f.x, f.y, 10, 200, 0.5, 'rgba(255,255,255,0.95)', 8);
      for (let i = 0; i < 28; i++) fxEscombro(f.x + rand(-80, 80), f.y + rand(-40, 40), 0, '#5a5650', 2);
      for (let i = 0; i < 14; i++) fxPolvo(f.x + rand(-140, 140), f.y + rand(-70, 70), 70);
      marca('crater', { x:f.x, y:f.y, r:140, vida:40 }); marca('grieta', { x:f.x, y:f.y, r:260, n:14, vida:40 });
      destello('#ffffff', 0.9); sfx('explosion'); sfx('derrumbe'); temblor(24, 0.7); camaraLenta(0.3, 0.45);
      ponEst(f, 'aterriza'); f.armadura = false; f.estT = -0.3;
      salirDeEdificios(f);
    }
  }
}

// ---------------- Tornado · Z: escombros psíquicos ----------------
function lanzaEscombros(f){
  if (!puedeUsar(f, 'z', !f.cpu)) return;
  gasta(f, 'z');
  ponEst(f, 'psiLevanta'); f.vx = f.vy = 0;
  const n = f.forma ? 10 : 6, cols = ['#7a776f', '#8a6a4a', '#5a5e64', '#9a8a70', '#6a4a3a'];
  for (let i = 0; i < n; i++){
    proyJ.push({ tipo:'roca', de:f, ang:i/n*TAU, r:38 + (i % 2)*10, t:0, fase:'orbita', retraso:0.42 + i*0.07,
                 col:cols[i % cols.length], s:rand(5, 8), x:f.x, y:f.y, z:0, vx:0, vy:0, vida:2.2, pts:formaRoca(), giro:rand(-6, 6), rot:0 });
  }
  f.ataqueId = ++ataqueId;
  sfx('psiFuerte');
  for (let i = 0; i < 8; i++) fxEscombro(f.x + rand(-40, 40), f.y + rand(-20, 20), 0, '#7a776f', 0.5);
}
function formaRoca(){ const p = []; for (let i = 0; i < 7; i++){ const a = i/7*TAU, r = rand(0.65, 1); p.push([Math.cos(a)*r, Math.sin(a)*r]); } return p; }

// ---------------- Tornado · X: presa psíquica ----------------
function lanzaPresa(f, a){
  if (!puedeUsar(f, 'x', !f.cpu)) return;
  gasta(f, 'x');
  ponEst(f, 'presa'); f.dirA = a; encara(f, a); f.vx = f.vy = 0;
  const L = 560, x1 = f.x + Math.cos(a)*L, y1 = f.y + Math.sin(a)*L;
  const cand = [];
  for (const t of objetivosDe(f)){
    if (t.ko) continue;
    const pr = (t.x - f.x)*Math.cos(a) + (t.y - f.y)*Math.sin(a);
    if (pr < 0) continue;
    if (distSeg(t.x, t.y, f.x, f.y, x1, y1) < 46 + 10*escDe(t)) cand.push([pr, t]);
  }
  cand.sort((p, q)=> p[0] - q[0]);
  f.presas = cand.slice(0, f.forma ? 8 : 5).map((c)=> c[1]);
  f.fase2 = f.presas.length ? 'sostiene' : 'onda'; f.t2 = 0; f.presaTick = 0;
  f.ataqueId = ++ataqueId;
  sfx('psiFuerte');
  if (!f.presas.length){
    for (let i = 1; i <= 6; i++) fxAnillo(f.x + Math.cos(a)*i*80, f.y + Math.sin(a)*i*80, 6, 30 + i*4, 0.3 + i*0.04, 'rgba(110,255,195,0.8)', 3, 26);
  }
}
function actPresa(f, dt){
  const s = PJ[f.pj].esc;
  if (f.fase2 === 'onda'){ if (f.estT > 0.35) ponEst(f, 'quieto'); return; }
  f.presas = f.presas.filter((t)=> !t.ko);
  if (f.fase2 === 'sostiene'){
    f.presaTick -= dt;
    const tic = f.presaTick <= 0; if (tic) f.presaTick = 0.15;
    f.presas.forEach((t, i)=>{
      const d = 80 + i*16, o = (i % 2 ? 1 : -1)*Math.ceil(i/2)*22;
      const px = f.x + Math.cos(f.dirA)*d - Math.sin(f.dirA)*o, py = f.y + Math.sin(f.dirA)*d + Math.cos(f.dirA)*o;
      const z = lerp(t.z, 70 + Math.sin(T_JUEGO*9 + i)*5, 0.2);
      sujeta(f, t, lerp(t.x, px, 0.2) + rand(-1.5, 1.5), lerp(t.y, py, 0.2), z);
      if (tic) impacta(f, t, { dmg:6, kb:0, stun:1, hs:0.002, tem:0.5, vol:0.3, bloqueable:false });
      if (Math.random() < 0.3) fxSube(t.x, t.y, '#7affc4', 1);
    });
    if (f.estT > 0.75){
      f.fase2 = 'lanza'; f.t2 = f.estT;
      sfx('psiFuerte'); fxAnillo(f.x, f.y, 8, 90, 0.35, 'rgba(110,255,195,0.9)', 5, 26);
      for (const t of f.presas){ suelta(t); impacta(f, t, { dmg: f.forma ? 85 : 60, kb:1500, proy:true, bloqueable:false, fuerte:true, ang:f.dirA, tem:10, hs:0.06 }); }
      f.presas = [];
    }
  } else if (f.estT - f.t2 > 0.28) ponEst(f, 'quieto');
}

// ---------------- Tornado · C: tornado ----------------
function lanzaTornado(f, a, d, grande){
  if (!grande){ if (!puedeUsar(f, 'c', !f.cpu)) return; gasta(f, 'c'); }
  d = clamp(d, 120, 540);
  ponEst(f, 'invoca'); f.vx = f.vy = 0; f.dirA = a; encara(f, a);
  vortices.push({ x: clamp(f.x + Math.cos(a)*d, 20, MUNDO.w - 20), y: clamp(f.y + Math.sin(a)*d, 20, MUNDO.h - 20), de:f, t:0,
                  dur: grande ? 6 : 4.5, r: grande ? 170 : 120, tick:0, giro: Math.random()*TAU, vientoT:0 });
  f.ataqueId = ++ataqueId;
  sfx('psiFuerte'); sfx('despegue');
}
function actualizaVortices(dt){
  for (let i = vortices.length - 1; i >= 0; i--){
    const v = vortices[i];
    v.t += dt; v.giro += dt*9;
    const obj = blanco(v.de, 520);
    if (obj){ const a = Math.atan2(obj.y - v.y, obj.x - v.x); v.x += Math.cos(a)*75*dt; v.y += Math.sin(a)*75*dt; }
    const k = clamp(Math.min(1, v.t/0.4)*Math.min(1, (v.dur - v.t)/0.4), 0, 1);
    v.tick -= dt;
    const tic = v.tick <= 0; if (tic) v.tick = 0.2;
    for (const t of objetivosDe(v.de)){
      if (t.ko) continue;
      const dx = v.x - t.x, dy = v.y - t.y, d = Math.hypot(dx, dy);
      if (d > v.r*k) continue;
      const f = 1 - d/v.r;
      if (t.est !== 'bloquea'){
        // arrastra hacia el centro y lo hace girar
        const tx = -dy/(d || 1), ty = dx/(d || 1);
        t.x += (dx/(d || 1)*170*f + tx*140*f)*dt; t.y += (dy/(d || 1)*170*f + ty*140*f)*dt;
      }
      if (tic) impacta(v.de, t, { dmg:9, kb:0, stun:0.3, hs:0.002, tem:0.6, vol:0.3, chip:0.4 });
    }
    if (tic){
      for (const b of edificios){
        if (b.etapa >= 2) continue;
        const cx = clamp(v.x, b.x, b.x + b.w), cy = clamp(v.y, b.y, b.y + b.h);
        if (Math.hypot(cx - v.x, cy - v.y) < v.r*0.5){ danaEdificio(b, 6, cx, cy - 20); if (Math.random() < 0.2) agujero(b, cx, cy, rand(20, 70), 12); }
      }
      tumbaCosas(v.x, v.y, v.r*0.6, v.giro, v.de);
    }
    v.vientoT -= dt;
    if (v.vientoT <= 0){ v.vientoT = 0.35; sfx('viento', 0.8); }
    if (Math.random() < 0.6) fxEscombro(v.x + rand(-v.r, v.r)*0.5, v.y + rand(-v.r, v.r)*0.3, 0, Math.random() < 0.5 ? '#6a6660' : '#3e7a32', 0.4);
    if (v.t >= v.dur){
      fxAnillo(v.x, v.y, 10, v.r, 0.4, 'rgba(110,255,195,0.8)', 4);
      vortices.splice(i, 1);
    }
  }
}

// ---------------- Tornado · C (poder máximo): arrancar un edificio ----------------
function lanzaArranca(f, a, d){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  let mejor = null, md = 760;
  for (const b of edificios){
    if (b.etapa >= 2) continue;
    const dd = Math.hypot(b.x + b.w/2 - f.x, b.y + b.h/2 - f.y);
    if (dd < md){ md = dd; mejor = b; }
  }
  if (!mejor){ gasta(f, 'c'); lanzaTornado(f, a, d, true); return; }
  gasta(f, 'c');
  const b = mejor;
  d = clamp(d, 160, 720);
  edifVol.push({ m:b.m, b, w:b.w, h:b.h, alto:b.fh, x:b.cx, y:b.cy, z:0, x0:b.cx, y0:b.cy, rot:0, fase:'sube', t:0, de:f,
                 tx: clamp(f.x + Math.cos(a)*d, 20, MUNDO.w - 20), ty: clamp(f.y + Math.sin(a)*d, 20, MUNDO.h - 20), col:palEsc(b) });
  b.m = null; b.etapa = 2; b.hp = 0; escombra(b); MUN.sucio = true;
  for (let i = 0; i < 12; i++) fxPolvo(b.x + Math.random()*b.w, b.y + Math.random()*b.h, rand(30, 60), 'rgba(185,175,160,', rand(1.2, 2));
  ponEst(f, 'arranca'); f.vx = f.vy = 0; f.armadura = true; f.dirA = a; encara(f, a);
  f.ataqueId = ++ataqueId;
  tecnica('¡FUERA DE AQUÍ!', 'TORNADO ARRANCA UN EDIFICIO', 1.3); decir(f, 'canon');
  sfx('derrumbe'); sfx('psiFuerte'); temblor(10, 0.6);
}
function actArranca(f, dt){
  if (f.estT > 1.25){ ponEst(f, 'quieto'); f.armadura = false; }
}
function actualizaEdifVol(dt){
  for (let i = edifVol.length - 1; i >= 0; i--){
    const e = edifVol[i];
    e.t += dt;
    if (e.fase === 'sube'){
      const u = clamp(e.t/0.95, 0, 1), s = u*u*(3 - 2*u);
      e.x = lerp(e.x0, e.de.x, s); e.y = lerp(e.y0, e.de.y - 30, s); e.z = 230*s;
      if (Math.random() < 0.8) fxEscombro(e.x + rand(-e.w/2, e.w/2), e.y, e.z, e.col[0], 0.4);
      if (u >= 1){ e.fase = 'vuela'; e.t = 0; e.sx = e.x; e.sy = e.y; sfx('aire'); sfx('psiFuerte'); }
    } else {
      const u = clamp(e.t/0.55, 0, 1);
      e.x = lerp(e.sx, e.tx, u); e.y = lerp(e.sy, e.ty, u); e.z = lerp(230, 0, u) + Math.sin(u*Math.PI)*80; e.rot = u*0.9;
      if (u >= 1){
        impactoArea(e.de, e.tx, e.ty, 220, { dmg:280, kb:950, kbz:420, bloqueable:false, fuerte:true, hs:0.05 }, 280);
        for (let k = 0; k < 40; k++) fxEscombro(e.tx + rand(-e.w/2, e.w/2), e.ty + rand(-40, 20), rand(0, 40), e.col[k % 4], 2);
        for (let k = 0; k < 16; k++) fxPolvo(e.tx + rand(-150, 150), e.ty + rand(-70, 70), rand(50, 90), 'rgba(185,175,160,', rand(1.4, 2.6));
        fxAnillo(e.tx, e.ty, 20, 280, 0.6, 'rgba(120,255,200,0.9)', 10);
        marca('crater', { x:e.tx, y:e.ty, r:120, vida:40 }); marca('grieta', { x:e.tx, y:e.ty, r:240, n:13, vida:40 });
        destello('#ffffff', 0.5); sfx('explosion'); sfx('derrumbe'); temblor(22, 0.6); camaraLenta(0.35, 0.4);
        liberaMalla(e.m); edifVol.splice(i, 1); onda(e.tx, e.ty, 20, 2.4); luz(e.tx, e.ty, 60, 520, [0.4, 1, 0.7], 7, 0.6);
      }
    }
  }
}

// ---------------- proyectiles del jugador (rocas de Tornado) ----------------
function actualizaProyJ(dt){
  for (let i = proyJ.length - 1; i >= 0; i--){
    const p = proyJ[i], f = p.de;
    if (p.tipo === 'luna'){ if (actProyLuna(p, dt)) proyJ.splice(i, 1); continue; }
    p.t += dt; p.vida -= dt; p.rot += p.giro*dt;
    if (p.fase === 'orbita'){
      p.ang += 4.2*dt;
      p.x = f.x + Math.cos(p.ang)*p.r; p.y = f.y + Math.sin(p.ang)*p.r*0.6;
      p.z = lerp(0, 46 + Math.sin(p.t*6 + p.ang)*6, Math.min(1, p.t*3));
      if (p.t >= p.retraso){
        p.fase = 'vuela'; p.obj = blanco(f, 900);
        const a = p.obj ? Math.atan2(p.obj.y - p.y, p.obj.x - p.x) : f.dirA;
        p.vx = Math.cos(a)*950; p.vy = Math.sin(a)*950;
        sfx('psi', 0.5);
      }
      continue;
    }
    if (p.obj && !p.obj.ko){                // guiado suave
      const a0 = Math.atan2(p.vy, p.vx), a1 = Math.atan2(p.obj.y - p.y, p.obj.x - p.x);
      const a = a0 + clamp(difAng(a0, a1), -3*dt, 3*dt);
      p.vx = Math.cos(a)*950; p.vy = Math.sin(a)*950;
      p.z = lerp(p.z, p.obj.z + 20, 1 - Math.exp(-6*dt));
    }
    p.x += p.vx*dt; p.y += p.vy*dt;
    let fin = p.vida <= 0;
    for (const t of objetivosDe(f)){
      if (fin || t.ko) continue;
      if (Math.hypot(t.x - p.x, t.y - p.y) < 12 + 10*escDe(t) && Math.abs(p.z - (t.z + 20)) < 46){
        impacta(f, t, { lejos:true, dmg: f.forma ? 30 : 22, kb:300, stun:0.3, ang:Math.atan2(p.vy, p.vx), vol:0.6, hs:0.02 });
        fin = true;
      }
    }
    const b = !fin && edifEn(p.x, p.y, 0);
    if (b && p.z < b.fh){ agujero(b, p.x, p.y, p.z + 6, 8); danaEdificio(b, 18, p.x, p.y - p.z); fin = true; }
    if (fin){
      for (let k = 0; k < 5; k++) fxEscombro(p.x, p.y, p.z, p.col, 0.8);
      fxPolvo(p.x, p.y, 20); sfx('golpe', 0.5);
      proyJ.splice(i, 1);
    }
  }
}

// ---------------- fuego (la ráfaga meteórica de Boros, el meteoro) ----------------
function estallidoFuego(x, y, k, z){
  k = k || 1; const n = nfx(80*k);
  for (let i = 0; i < n; i++){ const a = Math.random()*TAU, v = rand(120, 520)*Math.sqrt(k); fxFuego(x + Math.cos(a)*10, y + Math.sin(a)*10, (z || 0) + rand(0, 20), Math.cos(a)*v, Math.sin(a)*v, rand(60, 320), rand(9, 20)*Math.sqrt(k)); }
  for (let i = 0; i < n/2; i++) fxFuego(x + rand(-16, 16), y + rand(-16, 16), (z || 0) + rand(0, 30), rand(-30, 30), rand(-30, 30), rand(300, 620)*Math.sqrt(k), rand(10, 22)*Math.sqrt(k));
  luz(x, y, 50, 620*Math.sqrt(k), [1, 0.45, 0.14], 9, 0.8);
  if (k >= 1) marca('crater', { x, y, r:60, vida:24, calor:1 });
}

const ACT_EXTRA = {
  embestida: actEmbestida, agarre: actAgarre, meteoro: actMeteoro,
  psiLevanta: (f)=>{ if (f.estT > 0.5) ponEst(f, 'quieto'); },
  presa: actPresa,
  invoca: (f)=>{ if (f.estT > 0.4) ponEst(f, 'quieto'); },
  arranca: actArranca,
  danza: actDanza, danzaFin: actDanzaFin, luna: actLuna, paso: actPaso, eclipse: actEclipse
};
// =====================================================================
//  ASCUA · la forja andante
// =====================================================================
// Z: danza de cortes alrededor del rival
function lanzaDanza(f){
  if (!puedeUsar(f, 'z', !f.cpu)) return;
  gasta(f, 'z'); ponEst(f, 'danza'); f.dzN = f.forma ? 7 : 5; f.dzI = 0; f.dzT = 0; f.dzObj = blanco(f, 330);
  f.dirA = f.dzObj ? haciaRival(f) : (f.cara > 0 ? 0 : Math.PI); f.dzD = false; f.ataqueId = ++ataqueId; f.inv = 0.12; sfx('esquiva', 1, f);
}
function actDanza(f, dt){
  const t = f.dzObj; f.dzT -= dt; f.vx = f.vy = 0;
  if (f.dzT <= 0){
    if (f.dzI >= f.dzN){ ponEst(f, 'danzaFin'); return; }
    const i = f.dzI++; f.dzT = 0.085; f.dzX = f.x; f.dzY = f.y; f.dzZ = f.z;
    if (t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 360){ const a = Math.atan2(f.y - t.y, f.x - t.x) + Math.PI*(0.78 + 0.2*Math.sin(i*2.1)); f.dzTx = t.x + Math.cos(a)*50; f.dzTy = t.y + Math.sin(a)*50; f.dzTz = t.z; }
    else { f.dzTx = f.x + Math.cos(f.dirA)*64; f.dzTy = f.y + Math.sin(f.dirA)*64; f.dzTz = 0; }
    f.dzTx = clamp(f.dzTx, 12, MUNDO.w - 12); f.dzTy = clamp(f.dzTy, 12, MUNDO.h - 12);
    const a = Math.atan2(f.dzTy - f.y, f.dzTx - f.x); encara(f, a); f.dirA = a; sfx('hoja', 0.9, f);
    if (t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 130 && (f.dzD || i === 0 || t.est !== 'bloquea')){ const h = golpea(f, t, { dmg:15, kb:20, stun:0.5, hs:0.03, tem:2, vol:0.7, chip:0.14, ang:a }); if (h > 0) f.dzD = true;
      const [x, y, z] = puntoImpacto(t); fxTajo(x, y + 4, z, 48, a + rand(-0.5, 0.5), 0.35, colDe(f), 0.18, i % 2); }
  }
  const k = clamp(1 - f.dzT/0.085, 0, 1), e = 1 - (1 - k)*(1 - k); f.x = lerp(f.dzX, f.dzTx, e); f.y = lerp(f.dzY, f.dzTy, e); f.z = lerp(f.dzZ, f.dzTz, e);
}
function actDanzaFin(f, dt){
  f.vx *= Math.exp(-9*dt); f.vy *= Math.exp(-9*dt); const t = f.dzObj;
  if (f.estT < 0.13){ f.brilloPuno = f.estT/0.13; if (t && !t.ko){ f.dirA = Math.atan2(t.y - f.y, t.x - f.x); encara(f, f.dirA); } }
  else if (!f.hecho){
    f.hecho = true; sfx('corteFuerte', 1, f); fxTajo(f.x + Math.cos(f.dirA)*32, f.y + Math.sin(f.dirA)*32 + 4, f.z + 30, 84, f.cara > 0 ? 0.6 : Math.PI - 0.6, 0.9, colDe(f), 0.26);
    for (const q of objetivosDe(f)) if (alcanza(f, q, 86, 1.3, 90)){ golpea(f, q, { dmg:f.forma ? 84 : 70, kb:f.forma ? 980 : 800, kbz:480, fuerte:true, bloqueable:!f.dzD, hs:0.12, tem:9 }); onda(q.x, q.y, q.z + 28, 1); }
    f.vx = Math.cos(f.dirA)*300; f.vy = Math.sin(f.dirA)*300;
  }
  if (f.estT > 0.42){ ponEst(f, 'quieto'); f.brilloPuno = 0; f.z = Math.max(0, f.z); }
}
// X: medialuna que atraviesa todo
function lanzaLuna(f, a){
  if (!puedeUsar(f, 'x', !f.cpu)) return;
  gasta(f, 'x'); ponEst(f, 'luna'); f.dirA = a; encara(f, a); f.vx = f.vy = 0; f.ataqueId = ++ataqueId; sfx('carga', 0.5, f);
}
function actLuna(f, dt){
  f.vx *= Math.exp(-9*dt); f.vy *= Math.exp(-9*dt);
  if (f.estT < 0.2){ f.brilloPuno = f.estT/0.2; return; }
  if (!f.hecho){
    f.hecho = true; const n = f.forma ? 3 : 1; f.vx = -Math.cos(f.dirA)*160; f.vy = -Math.sin(f.dirA)*160;
    for (let i = 0; i < n; i++){ const a = f.dirA + (i - (n - 1)/2)*0.24; proyJ.push({ tipo:'luna', de:f, x:f.x + Math.cos(a)*26, y:f.y + Math.sin(a)*26, z:f.z + 28, vx:Math.cos(a)*1050, vy:Math.sin(a)*1050, a, vida:0.95, t:0, r:f.forma ? 46 : 40, dado:false, edif:new Set() }); }
    sfx('luna', 1, f); fxTajo(f.x + Math.cos(f.dirA)*24, f.y + Math.sin(f.dirA)*24, f.z + 28, 66, f.dirA, 0.9, colDe(f), 0.22); temblor(4, 0.15);
  }
  if (f.estT > 0.46) ponEst(f, 'quieto');
}
function actProyLuna(p, dt){
  const f = p.de; p.t += dt; p.vida -= dt; p.x += p.vx*dt; p.y += p.vy*dt; luzF(p.x, p.y, p.z, 170, col3(colDe(f)), 2.4);
  if (Math.random() < 0.8) fxPush({ t:'chispa', x:p.x + rand(-14, 14), y:p.y + rand(-14, 14), z:p.z + rand(-10, 10), vx:-p.vx*0.1, vy:-p.vy*0.1, vz:rand(-40, 60), vida:0.3, v0:0.3, c:col3(colDe(f)), s:1.6 });
  for (const t of objetivosDe(f)) if (!p.dado && !t.ko && Math.hypot(t.x - p.x, t.y - p.y) < p.r + 10 && Math.abs(t.z + 26 - p.z) < 66){
    if (t.est === 'bloquea' && t.bloqEst < 0.16){ parada(t, f, { lejos:true }); p.de = t; p.vx *= -1.15; p.vy *= -1.15; p.a += Math.PI; p.vida = 1; return false; }     // la parada la devuelve
    p.dado = true; golpea(f, t, { dmg:f.forma ? 70 : 118, kb:620, kbz:250, fuerte:true, lejos:true, ang:p.a, chip:0.25, hs:0.08, tem:7 }); onda(t.x, t.y, t.z + 28, 0.8); }
  const b = edifEn(p.x, p.y, 0); if (b && p.z < b.fh && !p.edif.has(b)){ p.edif.add(b); agujero(b, p.x, p.y, p.z, 17); danaEdificio(b, 75, p.x, p.y); sfx('choque', 0.8, p); }
  tumbaCosas(p.x, p.y, 18, p.a, f);
  return p.vida <= 0 || p.x < -60 || p.y < -60 || p.x > MUNDO.w + 60 || p.y > MUNDO.h + 60;
}
// C: paso cero, reaparece detrás
function lanzaPaso(f, a, d){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c'); const x0 = f.x, y0 = f.y, z0 = f.z, t = blanco(f, 560); let tx = f.x + Math.cos(a)*d, ty = f.y + Math.sin(a)*d; f.paObj = null;
  if (t && Math.hypot(t.x - tx, t.y - ty) < 130){ const b = Math.atan2(t.y - f.y, t.x - f.x); tx = t.x + Math.cos(b)*40; ty = t.y + Math.sin(b)*40; f.paObj = t; }
  f.x = clamp(tx, 12, MUNDO.w - 12); f.y = clamp(ty, 12, MUNDO.h - 12); f.z = f.paObj ? f.paObj.z : 0; if (!f.paObj) salirDeEdificios(f, a);
  ponEst(f, 'paso'); f.dirA = f.paObj ? Math.atan2(f.paObj.y - f.y, f.paObj.x - f.x) : a; encara(f, f.dirA); f.vx = f.vy = 0; f.inv = 0.3; f.ataqueId = ++ataqueId;
  for (let i = 0; i < 7; i++) f.rastro.push({ x:lerp(x0, f.x, i/7), y:lerp(y0, f.y, i/7), z:lerp(z0, f.z, i/7), cara:f.cara, t:T_JUEGO + i*0.03, tex:null });
  fxDestello(x0, y0, z0 + 28, 26, '#ffffff', 0.16); fxConverge(f.x, f.y, f.z + 28, colDe(f), 10, 60); sfx('teleport', 1, f); fxPolvo(x0, y0, 24);
}
function actPaso(f, dt){
  if (f.estT > 0.1 && !f.hecho){
    f.hecho = true; const t = f.paObj; sfx('corteFuerte', 0.9, f); fxTajo(f.x + Math.cos(f.dirA)*28, f.y + 4, f.z + 30, 74, f.cara > 0 ? -0.7 : Math.PI + 0.7, 0.95, colDe(f), 0.24);
    if (t && !t.ko && Math.hypot(t.x - f.x, t.y - f.y) < 100){ golpea(f, t, { dmg:104, kb:640, kbz:560, fuerte:true, bloqueable:false, hs:0.13, tem:9 }); onda(t.x, t.y, t.z + 28, 1); }
    else for (const q of objetivosDe(f)) if (alcanza(f, q, 74, 1.4, 80)) golpea(f, q, { dmg:60, kb:420, fuerte:true });
  }
  if (f.estT > 0.36) ponEst(f, 'quieto');
}
// C en Corona: eclipse total, un instante de oscuridad y mil cortes
function lanzaEclipse(f){
  if (!puedeUsar(f, 'c', !f.cpu)) return;
  gasta(f, 'c'); ponEst(f, 'eclipse'); f.armadura = true; f.inv = 2.6; f.vx = f.vy = 0; f.ecObj = blanco(f, 470); f.ecN = 0; f.ecT = 0; f.ecX = f.x; f.ecY = f.y; f.ataqueId = ++ataqueId;
  tecnica('FUNDICIÓN', null, 1.4); decir(f, 'canon'); sfx('gong', 1, f); sfx('carga', 1.2, f);
}
function actEclipse(f, dt){
  const t = f.ecObj, k = f.estT; oscuroObj = 0.78; f.vx = f.vy = 0;
  if (k < 0.55){ f.brilloPuno = k/0.55; fxConverge(f.x, f.y, f.z + 28, '#ffd76a', 3, 220); if (t && !t.ko && k > 0.3 && t.est !== 'dash' && t.inv <= 0){ t.agarradoPor = f; if (t.est !== 'dano') ponEst(t, 'dano'); t.aturdido = 9; t.vx = t.vy = 0; f.ecAt = true; } return; }
  if (!f.ecAt){ if (k < 0.7) return; ponEst(f, 'quieto'); f.armadura = false; f.inv = 0; return; }
  if (k < 1.65){
    f.ecT -= dt;
    if (f.ecT <= 0){ f.ecT = 0.05; f.ecN++; const a = Math.random()*TAU, R = 150; f.x = clamp(t.x + Math.cos(a)*60, 12, MUNDO.w - 12); f.y = clamp(t.y + Math.sin(a)*60, 12, MUNDO.h - 12); encara(f, a + Math.PI); f.dirA = a + Math.PI; f.z = t.z + rand(0, 26);
      const b = Math.random()*TAU, h = rand(-34, 34); fxRayito(t.x - Math.cos(b)*R, t.y - Math.sin(b)*R*0.7, Math.max(4, t.z + 28 - h), t.x + Math.cos(b)*R, t.y + Math.sin(b)*R*0.7, Math.max(4, t.z + 28 + h), '#ffe6a0', 1.3); fxTajo(t.x, t.y + 5, t.z + 28, rand(44, 78), Math.random()*TAU, 0.24, '#ffd76a', 0.2);
      if (f.ecN % 2) golpea(f, t, { dmg:17, kb:0, stun:9, bloqueable:false, hs:0.012, tem:3, vol:0.7, sinEscala:true }); t.vx = t.vy = 0; t.z = lerp(t.z, 34, 0.2); }
  } else if (!f.hecho){
    f.hecho = true; f.x = clamp(t.x - Math.cos(f.dirA)*90, 12, MUNDO.w - 12); f.y = clamp(t.y + 6, 12, MUNDO.h - 12); f.z = 0; salirDeEdificios(f); encara(f, t.x > f.x ? Math.PI : 0); f.ecFin = k;
  } else if (k > f.ecFin + 0.42 && t.agarradoPor === f){
    t.agarradoPor = null; impactoFoto('#ffd76a'); destello('#ffd76a', 0.7); golpea(f, t, { dmg:250, kb:900, kbz:620, bloqueable:false, fuerte:true, hs:0.2, tem:22, sinEscala:true });
    impactoArea(f, t.x, t.y, 150, { dmg:0.01, kb:0, bloqueable:false }, 240); onda(t.x, t.y, t.z + 20, 2.4); fxAnillo(t.x, t.y, 20, 300, 0.6, '#ffd76a', 12); marca('grieta', { x:t.x, y:t.y, r:190, vida:36, calor:1, col:'#ffb52e' }); sfx('explosion', 1, t);
  }
  if (k > 2.4){ ponEst(f, 'quieto'); f.armadura = false; f.ecAt = false; if (t && t.agarradoPor === f) t.agarradoPor = null; }
}

// =====================================================================
//  CHOQUE DE RAYOS: gana quien pulse más rápido
// =====================================================================
let choque = null;
function iniciaChoque(a, b){
  choque = { a, b, k:0.5, t:0, ea:[a.est, a.estT], ang:Math.atan2(b.y - a.y, b.x - a.x), fz:{ [a === P1 ? 1 : 2]:0 },
    pulsa(f){ this.k += (f === this.a ? 1 : -1)*0.034; sfx('pulso', 0.6); if (f === P1) vibra(8); } };
  for (const f of [a, b]){ f.chCanon = f.est === 'canon'; f.est = 'choque'; f.estT = 0; f.rayoOn = false; f.cargaPecho = 1; f.vx = f.vy = 0; }
  a.dirA = choque.ang; b.dirA = choque.ang + Math.PI; encara(a, a.dirA); encara(b, b.dirA);
  sfx('choqueRayo'); sfx('rayo', 4); destello('#ffffff', 0.7); temblor(12, 0.5); hitStop(0.12); $('choque').classList.add('ver'); evento('choque', null);
}
function actChoque(dt){
  if (!choque) return; const c = choque; c.t += dt;
  for (const f of [c.a, c.b]) if (f.cpu){ f.chT = (f.chT || 0) - dt; if (f.chT <= 0){ c.pulsa(f); f.chT = rand(0.8, 1.25)/[3.6, 5, 6.6, 8.2][f.nivel]; } }
  c.k += (c.k - 0.5)*0.05*dt; temblor(5 + Math.abs(c.k - 0.5)*12, 0.1); oscuroObj = 0.45;
  const k = clamp(c.k, 0.04, 0.96), x = lerp(c.a.x, c.b.x, k), y = lerp(c.a.y, c.b.y, k); c.x = x; c.y = y;
  fxChispas(x, y, 32, 5, Math.random() < 0.5 ? colDe(c.a) : colDe(c.b), 680); if (Math.random() < 0.2) fxAnillo(x, y, 10, 90, 0.3, '#ffffff', 4, 32); luzF(x, y, 40, 420, [1, 0.9, 1], 5); if (Math.random() < 0.12) onda(x, y, 32, 0.5);
  $('choqueBarra').style.transform = 'scaleX(' + clamp((c.a === P1 ? c.k : 1 - c.k), 0, 1).toFixed(3) + ')';
  if (c.k <= 0.05 || c.k >= 0.95 || c.t > 5){
    const g = c.k >= 0.5 ? c.a : c.b, p = g === c.a ? c.b : c.a; choque = null; $('choque').classList.remove('ver');
    for (const f of [c.a, c.b]){ f.est = 'quieto'; f.estT = 0; f.cargaPecho = 0; f.armadura = false; }
    ponEst(g, 'aterriza'); destello(colDe(g), 0.8); impactoFoto(colDe(g)); fxAnillo(p.x, p.y, 20, 260, 0.6, colDe(g), 12); fxAnillo(p.x, p.y, 10, 150, 0.4, '#ffffff', 8, 30); onda(p.x, p.y, 30, 2.2);
    g.mods.dano *= 1; golpea(g, p, { dmg:g.chCanon ? 460 : 260, kb:1500, proy:true, bloqueable:false, fuerte:true, hs:0.18, tem:20, ang:Math.atan2(p.y - g.y, p.x - g.x), lejos:true }); sfx('explosion');
  }
}
