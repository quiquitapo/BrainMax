// =====================================================================
//  EL COMBATE: rondas, arcade, tutorial y bucle principal
// =====================================================================
let reloj = 99, PEL = null, ARC = null, vsSalta = false, introP = null, rondaN = 1, finPed = false;
const entreno = { cpu:'quieto', paso:-1 };
const CENTRO = { x:BLOQUE*2.5, y:BLOQUE*2 };
const espera = (ms)=> new Promise((r)=> setTimeout(r, ms));
function limpiaPelea(){ P1 = P2 = null; luchadores.forEach(liberaSprite); luchadores = []; fx = []; proyJ = []; vortices = []; edifVol = []; choque = null; $('choque').classList.remove('ver'); cam.cine = null; oscuroObj = 0; lentoT = paron = 0; $('tuto').classList.add('oculto'); $('salta').classList.add('oculto'); document.body.classList.remove('cineM'); $('sub').classList.remove('ver'); $('cine').classList.remove('ver'); for (const n of numeros){ n.t = 0; n.d.classList.remove('ver'); } if (MUN.vista !== 'fondo'){ MUN.vista = 'fondo'; mapa = MAPAS[PROG.ultMapa !== undefined ? PROG.ultMapa : 0]; generaCiudad(); } }

async function empiezaPelea(o){
  if (telonOn) return; PEL = o; const D = [PJ[o.a], PJ[o.b]], vs = $('p_vs'), M = vs.querySelectorAll('.mitad'); vsSalta = false;
  telon(()=>{
    M.forEach((m, i)=>{ m.style.setProperty('--c', D[i].color); ponArte(m.querySelector('.arte'), i ? o.b : o.a, 0, i && o.eco); m.querySelector('b').textContent = i && o.eco ? 'ECO' : D[i].nombre; m.querySelector('span').textContent = i && o.eco ? 'Tu reflejo al otro lado' : D[i].titulo; m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; });
    vs.querySelector('.lugar b').textContent = MAPAS[o.mapa].nombre; vs.querySelector('.lugar span').textContent = MAPAS[o.mapa].sub; ponModo('vs'); ponMusica(null); setTimeout(()=> sfx('golpeFuerte'), 330); setTimeout(()=> sfx('gong', 0.8), 380);
  });
  await espera(900); limpiaPelea(); modoJuego = o.modo; mapa = MAPAS[o.mapa]; PROG.ultMapa = o.mapa; MUN.vista = 'pelea'; generaCiudad(); T_JUEGO = 0; ondas.length = 0;
  for (let t = 0; t < 1500 && !vsSalta; t += 100) await espera(100);
  telon(()=> arranca(o));
}
$('p_vs').addEventListener('click', ()=>{ vsSalta = true; });
function nuevosLuchadores(o, r1, r2){
  luchadores.forEach(liberaSprite); P1 = nuevoLuchador(o.a, CENTRO.x - (vertical() ? 64 : 95), CENTRO.y, 1, !!o.demo); P2 = nuevoLuchador(o.b, CENTRO.x + (vertical() ? 64 : 95), CENTRO.y, -1, o.modo !== 'duo'); P1.rondas = r1 || 0; P2.rondas = r2 || 0; P2.nivel = o.nivel === undefined ? 1 : o.nivel; P1.nivel = o.nivelA === undefined ? 2 : o.nivelA; if (o.eco){ P2.eco = true; P2.hp = P2.hpMax = P2.hpRastro = Math.round(P2.hpMax*1.15); } luchadores = [P1, P2]; choque = null; proyJ = []; vortices = []; edifVol = [];
}
function arranca(o){
  nuevosLuchadores(o); rondaN = 1; PEL.t0 = 0; PEL.est = { dano:0, max:0, paradas:0, reflejos:0, limpias:0 }; iniciaHUD(); reloj = relojIni(); volverA = 'pausa'; ponModo('pelea'); $('telon'); camaraPelea(0, true); ponMusica('pelea'); entreno.paso = -1;
  if (o.modo === 'entreno'){ entreno.cpu = 'quieto'; fase = 'listo'; faseT = 0; $('hud').classList.remove('fuera'); banner('Entrenamiento', 'Energía infinita', 1.3); if (!PROG.tutorial || o.tuto) iniciaTutorial(); }
  else if (o.rapido) iniciaRonda(); else presentacion();
}
const relojIni = ()=> AJ.tiempo === 'inf' || modoJuego === 'entreno' ? Infinity : +AJ.tiempo;
function presentacion(){
  fase = 'intro'; faseT = 0; $('hud').classList.add('fuera'); document.body.classList.add('cineM'); $('salta').classList.remove('oculto'); $('salta').textContent = tactilVisible ? 'TOCA PARA SALTAR' : 'PULSA PARA SALTAR';
  const k = [P1.pj, P2.pj].sort((a, b)=> SLOTS_AB.indexOf(a) - SLOTS_AB.indexOf(b)).join('|'); let L;
  if (P2.eco) L = [[P2, INTRO_ECO[P1.pj][0]], [P1, INTRO_ECO[P1.pj][1]]]; else { const V = INTROS[k] || INTROS[P1.pj + '|' + P2.pj] || INTROS[P2.pj + '|' + P1.pj]; const G = elige(V); L = G.map(([q, t], i)=> [P1.pj === P2.pj ? (i ? P2 : P1) : (q === P1.pj ? P1 : P2), t]); }
  introP = { L, i:-1, t:0 }; sigueIntro();
}
const SLOTS_AB = ['ascua', 'boros', 'regente', 'tornado'];
function sigueIntro(){
  const I = introP; if (!I) return; I.i++; if (I.i >= I.L.length){ finIntro(); return; } const [f, t] = I.L[I.i], par = I.i % 2; I.t = Math.max(2.3, 1 + t.length*0.066); decir(f, 'intro', t);
  cam.cine = { f, t:0, dur:I.t + 0.4, lineal:true, a:par ? [22, 0, 40, 170, 0.13, -0.34] : [16, 0, 38, 250, 0.2, 0.4], b:par ? [14, 0, 44, 140, 0.09, -0.2] : [10, 0, 42, 155, 0.11, 0.24] };
}
function finIntro(){ introP = null; cam.cine = null; callaVoz(); $('sub').classList.remove('ver'); $('salta').classList.add('oculto'); document.body.classList.remove('cineM'); camaraPelea(0, true); cam.dist *= 0.8; iniciaRonda(); }
function saltaIntro(){ if (fase === 'intro' && introP && faseT > 0.35){ if (introP.i < introP.L.length - 1){ callaVoz(); decirT = 0; sigueIntro(); faseT = 0.1; } else finIntro(); return true; } if (fase === 'fin' && faseT > 0.8 && !finPed){ finPed = true; aResultado(); return true; } return false; }
function iniciaRonda(){
  fase = 'listo'; faseT = 0; $('hud').classList.remove('fuera'); reloj = relojIni(); const n = +AJ.rondas, ult = n > 1 && P1.rondas === n - 1 && P2.rondas === n - 1; const t = ult ? 'Ronda final' : n === 1 ? 'Combate único' : 'Ronda ' + rondaN; banner(t, MAPAS[PEL.mapa].nombre, 1.25); habla('narra', t, true); sfx('gong', 0.7); actualizaTactil();
}
function caeKO(df){
  if (fase !== 'pelea') return; ganador = rival(df); fase = 'ko'; faseT = 0; sfx('ko'); sfx('caer_' + df.pj, 1, df); paron = 0.24; lentoK = 0.16; lentoT = 1.35; temblor(20, 0.7); impT = 0.13; POST.flashC = col3(colDe(ganador)).map(Math.sqrt); POST.ab = 0.03; onda(df.x, df.y, df.z + 28, 2); fxAnillo(df.x, df.y, 14, 260, 0.6, '#ffffff', 10); vibra([60, 40, 120]);
  for (const f of luchadores){ f.apunta = null; } $('tactil').classList.add('oculto'); oscuroObj = 0; vortices = []; if (choque){ choque = null; $('choque').classList.remove('ver'); }
}
function finRonda(motivo){
  const g = ganador, n = +AJ.rondas; if (g){ g.rondas++; if (g === P1 && P1.hp >= P1.hpMax){ PEL.est.limpias++; setTimeout(()=>{ if (modo === 'pelea') banner('Perfecto', null, 1.2); }, 500); } } pintaPips(); for (const [k, v] of [['dano', P1.danoHecho], ['paradas', P1.paradas], ['reflejos', P1.reflejos]]) PEL.est[k] += v; PEL.est.max = Math.max(PEL.est.max, P1.hitsMax); void motivo;
  if (g && g.rondas >= n) finCombate(); else { telon(()=>{ rondaN++; const a = P1.rondas, b = P2.rondas; nuevosLuchadores(PEL, a, b); iniciaHUD(); camaraPelea(0, true); lentoT = 0; ganador = null; iniciaRonda(); }); fase = 'cambio'; faseT = 0; }
}
function finCombate(){
  const g = ganador; fase = 'fin'; faseT = 0; finPed = false; $('hud').classList.add('fuera'); document.body.classList.add('cineM'); lentoT = 0; g.vx = g.vy = 0; if (!['quieto', 'aterriza'].includes(g.est)) ponEst(g, 'quieto'); g.z = Math.min(g.z, 16); salirDeEdificios(g); encara(g, Math.random() < 0.5 ? 0 : Math.PI);
  cam.cine = { f:g, t:0, dur:5, lineal:true, a:[4, 0, 26, 330, 0.3, -0.5], b:[8, 0, 42, 150, 0.1, 0.22] }; sfx(g === P1 || modoJuego === 'duo' ? 'victoria' : 'derrota'); decir(g, 'gana'); banner(nombreDe(g) + ' gana', null, 2.2); if (g === P1){ PROG.victorias++; guardaProg(); }
}
function aResultado(){ telon(()=>{ callaVoz(); $('sub').classList.remove('ver'); document.body.classList.remove('cineM'); if (PEL.modo === 'arcade' && ganador === P1){ sigueArcade(); return; } pintaFin(); }); }
function pintaFin(){
  const g = ganador, E = PEL.est, gano = g === P1, duo = PEL.modo === 'duo', L = $('finL'), ns = (gano ? 40 : 0) + Math.min(20, E.max*1.4) + Math.min(14, E.paradas*4) + Math.min(10, E.reflejos*3.4) + E.limpias*14 + (P2.rondas === 0 && gano ? 14 : 0); const nota = gano || duo ? (ns > 88 ? 'S' : ns > 70 ? 'A' : ns > 54 ? 'B' : 'C') : 'D';
  ponArte($('p_fin').firstElementChild, g.pj, g.forma, g.eco); $('finFant').textContent = nombreDe(g).split(' ').pop(); $('finS').textContent = duo ? (gano ? 'JUGADOR 1' : 'JUGADOR 2') : gano ? 'VICTORIA' : 'DERROTA'; $('finT').textContent = nombreDe(g); $('finN').textContent = duo ? '' : nota;
  const seg = Math.round(PEL.t0); $('finD').innerHTML = [['Rondas', P1.rondas + ' - ' + P2.rondas], ['Daño causado', Math.round(E.dano)], ['Combo más largo', E.max + (E.max === 1 ? ' golpe' : ' golpes')], ['Paradas y reflejos', E.paradas + E.reflejos], ['Duración', (seg/60 | 0) + ':' + ('0' + seg % 60).slice(-2)]].map(([a, b])=> '<dt>' + a + '</dt><dd>' + b + '</dd>').join('');
  L.innerHTML = ''; const o = PEL; L.append(boton(PEL.modo === 'arcade' ? 'Reintentar' : 'Revancha', ()=>{ limpiaPelea(); empiezaPelea(Object.assign({}, o, { rapido:true })); }), boton('Cambiar luchador', ()=> aSelTras(o.modo)), boton('Menú principal', ()=> telon(aMenu))); L.firstChild.dataset.f = 1; ponMusica('menu'); focos.fin = null; volverA = 'menu'; ponModo('fin'); P1 && (fase = 'fuera');
}
function aSelTras(m){ limpiaPelea(); ponMusica('menu'); volverA = 'menu'; aSel(m); }

// ---------- arcade ----------
function iniciaArcade(){
  const pj = SLOTS[SEL.p1], R = SLOTS.filter((k)=> k !== pj).sort(()=> Math.random() - 0.5); ARC = { pj, i:0, L:R.map((k, i)=> ({ b:k, mapa:(AJ.vista === '2d' ? [4, 5, 4] : [0, 1, 2])[i], nivel:clamp(SEL.nivel + (i === 2 ? 0.5 : i ? 0 : -0.5) | 0, 0, 3) })) }; ARC.L.push({ b:pj, eco:true, mapa:AJ.vista === '2d' ? 5 : 3, nivel:clamp(SEL.nivel + 1, 1, 3) }); ARC.nivel = SEL.nivel;
  historia(pj, 'La Grieta', HISTORIA[pj].ini, ()=> combateArc());
}
function combateArc(){ const c = ARC.L[ARC.i]; empiezaPelea({ modo:'arcade', a:ARC.pj, b:c.b, mapa:c.mapa, nivel:c.nivel, eco:c.eco }); }
function sigueArcade(){ ARC.i++; const pj = ARC.pj; if (ARC.i < ARC.L.length){ limpiaPelea(); const c = ARC.L[ARC.i]; historia(c.eco ? pj : c.b, c.eco ? 'Combate final' : 'Combate ' + (ARC.i + 1) + ' de ' + ARC.L.length, c.eco ? ['El cielo se rompe del todo. De la Grieta sale alguien con tu cara.', 'El Eco no habla por hablar: ha visto todos tus combates.'] : ['Siguiente rival: ' + PJ[c.b].nombre + ', ' + PJ[c.b].titulo + '.', { boros:'Aguanta mucho y castiga de lejos. No le regales distancia.', regente:'Sus agarres no se bloquean: esquívalos.', tornado:'Débil de cerca, letal de lejos. Pégate a ella.', ascua:'Rápida y agresiva. Espera su golpe y haz una parada.' }[c.b]], combateArc, c.eco); return; }
  PROG.arcade[pj] = Math.max(PROG.arcade[pj] || 0, ARC.nivel + 1); guardaProg(); limpiaPelea(); sfx('victoria'); historia(pj, 'Epílogo', HISTORIA[pj].fin, ()=> telon(aMenu)); }
function historia(pj, t, P, fn, eco){ const h = $('p_hist'); telonOn ? pinta() : telon(pinta); function pinta(){ $('anuncio').classList.remove('ver'); $('sub').classList.remove('ver'); if (P1) limpiaPelea(); ponMusica('menu'); ponArte(h.querySelector('.arte'), pj, 0, eco); const a = h.querySelector('.arte'); a.style.animation = 'none'; void a.offsetWidth; a.style.animation = ''; h.querySelector('small').textContent = t; h.querySelectorAll('p').forEach((p, i)=>{ p.textContent = P[i]; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }); volverA = 'menu'; focos.hist = null; ponModo('hist'); $('btHist').onclick = ()=>{ if (telonOn) return; callaVoz(); sfx('uiOk'); fn(); }; setTimeout(()=>{ if (modo === 'hist') habla('narra', P.join(' '), true); }, 500); } }

// ---------- pausa ----------
function pausa(){ if (modo !== 'pelea' || fase === 'intro' || fase === 'fin' || fase === 'fuera' || telonOn) return; sfx('ui'); callaVoz(); $('sub').classList.remove('ver'); impT = 0; POST.imp = 0; POST.flash = 0; volverA = 'pausa'; const L = $('pausaL'); L.innerHTML = ''; const b = [boton('Continuar', reanuda), boton(es2D() ? 'Cambiar a 3D' : 'Cambiar a 2D', cambiaVistaPelea)];
  if (modoJuego === 'entreno'){ const N = { quieto:'quieto', bloquea:'bloquea', ataca:'ataca', pelea:'pelea' }, b2 = boton('Rival: ' + N[entreno.cpu], ()=>{ const K = Object.keys(N); entreno.cpu = K[(K.indexOf(entreno.cpu) + 1) % K.length]; b2.firstChild.textContent = 'Rival: ' + N[entreno.cpu]; }); b.push(b2, boton('Tutorial', ()=>{ reanuda(); iniciaTutorial(); })); }
  b.push(boton('Movimientos', ()=>{ ayTab = P1.pj; ponModo('ayuda'); }), boton('Ajustes', ()=> ponModo('ajustes')), boton('Reiniciar', ()=>{ const o = PEL; limpiaPelea(); empiezaPelea(Object.assign({}, o, { rapido:true })); }), boton('Salir', ()=> telon(aMenu))); L.append(...b); b[0].dataset.f = 1; focos.pausa = null; ponModo('pausa'); }
function reanuda(){ if (modo !== 'pausa') return; ponModo('pelea'); }
$('btPausa').addEventListener('click', pausa); $('btPausa').addEventListener('pointerdown', (e)=> e.stopPropagation());

// ---------- tutorial ----------
const TUTO = [
  { t:'Muévete', d:(K)=> 'Desplázate con ' + K.mov + '.', n:1, f:(d, q)=>{ q.k += Math.hypot(P1.vx, P1.vy)*d/260; return q.k; } },
  { t:'Corre o vuela', d:(K)=> K.corre + ' para ir a toda velocidad. Puedes atravesar edificios.', f:(d, q)=>{ if (P1.est === 'corre' || P1.est === 'vuela') q.k += d/0.8; return q.k; } },
  { t:'Combo de cuatro', d:(K)=> 'Acércate y pulsa ' + K.golpe + ' cuatro veces seguidas.', f:(d, q)=>{ if (P1.est === 'golpe' && P1.hecho && P1.hits > 0) q.k = Math.max(q.k, (P1.combo + 1)/4*(P1.combo === 3 && P1.hits < 4 ? 0.7 : 1)); return q.k; } },
  { t:'Persecución', d:(K)=> 'Lánzalo con el cuarto golpe y pulsa ' + K.golpe + ' otra vez mientras está en el aire.', ev:'persecucion' },
  { t:'Golpe cargado', d:(K)=> 'Mantén ' + K.golpe + ' hasta el destello y suelta. Rompe la guardia.', cpu:'bloquea', f:(d, q)=>{ if (P1.est === 'cargado' && P1.pega && P1.carga > 0.95) q.k = 1; else if (P1.est === 'cargado') q.k = Math.max(q.k, P1.carga*0.7); return q.k; } },
  { t:'Parada', d:(K)=> 'El rival te va a atacar. Levanta la guardia (' + K.bloq + ') justo antes del golpe.', cpu:'ataca', ev:'parada' },
  { t:'Reflejo', d:(K)=> 'Ahora esquiva con ' + K.dash + ' en el último instante. El mundo se frena.', cpu:'ataca', ev:'reflejo' },
  { t:'Habilidades', d:(K)=> 'Lanza las tres: ' + K.z + ', ' + K.x + ' y ' + K.c + '. Las dos últimas se pueden apuntar manteniendo pulsado.', ini:(q)=>{ q.s = new Set(); }, hab:(q, k)=>{ q.s.add(k); q.k = q.s.size/3; } },
  { t:'Definitiva', d:(K)=> 'Barra llena: pulsa ' + K.v + ' y transfórmate.', f:(d, q)=>{ if (P1.forma) q.k = 1; return q.k; } }
];
let TQ = null;
function iniciaTutorial(){ entreno.paso = 0; pasoTuto(); }
function pasoTuto(){ const T = TUTO[entreno.paso]; if (!T){ $('tuto').classList.add('oculto'); entreno.paso = -1; entreno.cpu = 'pelea'; P2.nivel = 0; PROG.tutorial = true; guardaProg(); banner('Listo para pelear', 'La CPU ya se defiende', 1.8); sfx('victoria', 0.6); return; } TQ = { k:0, ok:0 }; if (T.ini) T.ini(TQ); entreno.cpu = T.cpu || 'quieto'; const e = $('tuto'); e.classList.remove('oculto', 'bien'); e.children[0].textContent = 'Paso ' + (entreno.paso + 1) + ' de ' + TUTO.length; e.children[1].textContent = T.t; e.children[2].textContent = T.d(TECLA_T()); e.children[3].innerHTML = TUTO.map((_, i)=> '<i class="' + (i < entreno.paso ? 'on' : '') + '"></i>').join(''); }
function actTuto(dt){ if (entreno.paso < 0 || modoJuego !== 'entreno' || !TQ) return; const T = TUTO[entreno.paso]; if (TQ.ok > 0){ TQ.ok -= dt; if (TQ.ok <= 0){ entreno.paso++; pasoTuto(); } return; } if (T.f && fase === 'pelea') T.f(dt, TQ); if (TQ.k >= 1){ TQ.ok = 0.9; $('tuto').classList.add('bien'); $('tuto').children[3].children[entreno.paso].classList.add('on'); sfx('listo'); vibra(25); } }
function tutEvento(n, f){ if (entreno.paso < 0 || f !== P1 || !TQ) return; const T = TUTO[entreno.paso]; if (T && T.ev === n) TQ.k = 1; }
function usaHabilidad(f, k){ if (fase !== 'pelea') return; if (f === P1 && TQ && entreno.paso >= 0 && TUTO[entreno.paso].hab) TUTO[entreno.paso].hab(TQ, k); if (Math.random() < 0.75) sfx('grito_' + f.pj, 0.9, f); if (Math.random() < 0.34) decir(f, k); }
$('tutoSalta').onclick = ()=>{ if (TQ && !(TQ.ok > 0)){ entreno.paso++; pasoTuto(); } };

// ---------- actualización ----------
function actCpu(f, dt){ return iaPiensa(f, dt); }
let comentT = 9;
function comentarios(dt){ comentT -= dt; if (comentT > 0 || fase !== 'pelea') return; comentT = rand(8, 14); const f = Math.random() < 0.5 ? P1 : P2, r = rival(f), d = f.hp/f.hpMax - r.hp/r.hpMax; if (d > 0.28) decir(f, 'ventaja'); else if (f.hp < f.hpMax*0.35 && d < -0.05) decir(f, 'apuro'); }
function actJuego(dr){
  faseT += dr; let k = 1; if (paron > 0){ paron -= dr; k = 0.02; } else if (lentoT > 0){ lentoT -= dr; k = lentoK; if (lentoT <= 0) lentoK = 1; }
  if (cineT > 0){ cineT -= dr; if (cineT <= 0) $('cine').classList.remove('ver'); }
  const dt = Math.min(1/30, dr)*k; T_JUEGO += dt; oscuroObj = cineT > 0 ? 0.6 : 0;
  const quien = fase === 'pelea', ent = [null, null];
  if (quien || fase === 'listo'){ luchadores.forEach((f, i)=>{ ent[i] = f.cpu ? (k > 0.05 ? actCpu(f, dt) : null) : leeEntrada(i, f, dt); }); }
  // durante la transformación de uno, el otro se queda mirando
  const tr = cineT > 0 ? luchadores.find((f)=> f.est === 'transforma') : null;
  const pasos = dt > 1/55 ? 2 : 1; for (let s = 0; s < pasos; s++){ const h = dt/pasos; luchadores.forEach((f, i)=>{ if (tr && f !== tr && f.est !== 'transforma'){ actualizaPose(f, h*0.2); return; } let e = ent[i]; if (s && e){ e = Object.assign({}, e, { golpe:false, dash:false, z:false, v:false, xIni:false, xSuelta:false, cIni:false, cSuelta:false }); } actualizaLuchador(f, h, e); }); if (!tr){ actualizaProyJ(h); actualizaVortices(h); actualizaEdifVol(h); actChoque(h); } separa(); }
  actCiudad(dt); actCaidas(dt); actualizaFx(dt); actTuto(dr);
  if (quien){ PEL.t0 += dt; comentarios(dt); if (reloj !== Infinity && !tr && !choque){ reloj -= dt; if (reloj <= 0){ reloj = 0; const a = P1.hp/P1.hpMax, b = P2.hp/P2.hpMax; ganador = a === b ? null : a > b ? P1 : P2; fase = 'tiempo'; faseT = 0; banner('Tiempo', a === b ? 'Empate' : null, 1.6); sfx('campana'); habla('narra', 'Tiempo', true); choque = null; } } }
  if (fase === 'intro' && introP){ introP.t -= dr; if (introP.t <= 0) sigueIntro(); }
  else if (fase === 'listo' && faseT > (modoJuego === 'entreno' ? 1.1 : 1.35)){ fase = 'pelea'; faseT = 0; if (modoJuego !== 'entreno'){ banner('¡A luchar!', null, 0.85); sfx('campana'); habla('narra', '¡A luchar!', true); } actualizaTactil(); sueltaTodo(); }
  else if (fase === 'ko'){ if (!PEL.koT && faseT > 0.36){ PEL.koT = 1; banner('K.O.', null, 1.7, true); habla('narra', '¡Ka o!', true); } if (faseT > 2.7){ PEL.koT = 0; const p = rival(ganador); if (p.est === 'ko' || faseT > 4) finRonda('ko'); } }
  else if (fase === 'tiempo' && faseT > 1.9) finRonda('tiempo');
  else if (fase === 'cambio' && faseT > 1.4 && !telonOn) iniciaRonda();
  else if (fase === 'fin' && faseT > 4.6 && !finPed){ finPed = true; aResultado(); }
}
// los cuerpos no se atraviesan estando de pie
function separa(){ if (!P1 || !P2 || P1.ko || P2.ko || P1.agarradoPor || P2.agarradoPor || SIN_GRAVEDAD.includes(P1.est) || SIN_GRAVEDAD.includes(P2.est) || P1.est === 'dash' || P2.est === 'dash' || P1.est === 'salto' || P2.est === 'salto' || Math.abs(P1.z - P2.z) > 40) return; const dx = P2.x - P1.x, dy = P2.y - P1.y, d = Math.hypot(dx, dy) || 1, m = 25; if (d < m){ const q = (m - d)/2; P1.x -= dx/d*q; P1.y -= dy/d*q; P2.x += dx/d*q; P2.y += dy/d*q; } }
let ult = 0, errN = 0;
function cuadro(t){
  requestAnimationFrame(cuadro); const ms = Math.min(100, t - ult); ult = t; const dr = ms/1000; if (dr <= 0 || document.hidden) return; T_REAL += dr;
  try {
    leeMandos(dr); if (modo === 'pelea' && P1) actJuego(dr); else if (modo !== 'pausa' && modo !== 'vs' && !P1){ T_JUEGO += dr; actualizaFx(dr); actCiudad(dr); }
    if (modo === 'pelea' || modo === 'menu' || modo === 'titulo' || modo === 'sel' || modo === 'fin') actualizaTormenta(dr); actDialogo(dr); actMusica(dr);
    if (['carga', 'vs', 'vs2'].includes(modo)) return;
    if (modo !== 'pausa'){ if (cam.cine && P1) camaraCine(dr*(paron > 0 ? 0.1 : 1)); else if (P1 && modo !== 'fin') camaraPelea(dr*(lentoT > 0 ? 0.6 : 1)); else if (!P1) camaraFondo(dr); actPost(dr); }
    if (P1) actHUD(dr); render(dr); actNumeros(modo === 'pausa' ? 0 : dr*(paron > 0 ? 0.3 : 1)); vigilaRitmo(ms);
  } catch(e){ if (errN++ < 5) console.error(e.stack || e); }
}
function redimensiona(){ CW = innerWidth; CH = innerHeight; actualizaTactil(); }
addEventListener('resize', redimensiona); addEventListener('orientationchange', ()=> setTimeout(redimensiona, 200));
cv.addEventListener('webglcontextlost', (e)=>{ e.preventDefault(); location.reload(); });

(async function(){
  if (!gl) return; const av = (k, t)=>{ $('cargaB').style.transform = 'scaleX(' + k + ')'; if (t) $('cargaT').textContent = t; return espera(16); };
  document.body.dataset.m = 'carga'; document.body.classList.toggle('kb', !esMovil); actualizaTactil(); await av(0.05);
  try { await Promise.all(["900 italic 40px 'Barlow Condensed'", "700 italic 20px 'Barlow Condensed'", "600 20px 'Barlow Condensed'"].map((f)=> document.fonts.load(f))); } catch(e){}
  await av(0.15, 'Encendiendo las luces'); iniciaRender(); await av(0.4, 'Levantando la ciudad'); mapa = MAPAS[PROG.ultMapa || 0]; MUN.vista = 'fondo'; generaCiudad(); await av(0.55, 'Afinando los golpes'); camaraFondo(0.01); render(0.016);
  if (window.__sinSonido) await av(1); else await preparaSonidos((k)=> av(0.55 + k*0.43)); await av(1, 'Listo');
  $('p_carga').style.opacity = 0; await espera(window.__fijo ? 10 : 350); ponModo('titulo'); if (!window.__sinSonido) preparaMusica();
})();
requestAnimationFrame(cuadro);
