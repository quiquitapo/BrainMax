// =====================================================================
//  INTERFAZ: pantallas, navegación, HUD y anuncios
// =====================================================================
let modo = 'carga', fase = 'fin', faseT = 0, ganador = null, cineT = 0;
const PANT = ['carga', 'titulo', 'menu', 'sel', 'vs', 'hist', 'pausa', 'ajustes', 'ayuda', 'fin'];
let focos = {}, volverA = 'menu';
function ponModo(m){
  modo = m; document.body.dataset.m = m; for (const p of PANT) $('p_' + p).classList.toggle('oculto', p !== m && !(p === 'pausa' && false));
  document.body.classList.toggle('enPelea', !!P1 && ['pausa', 'ajustes', 'ayuda'].includes(m) && volverA === 'pausa' || m === 'pausa');
  $('hud').classList.toggle('oculto', !(m === 'pelea' || m === 'pausa' || (volverA === 'pausa' && ['ajustes', 'ayuda'].includes(m)))); actualizaTactil(); if (m !== 'pelea') sueltaTodo(); enfoca(focos[m] && focos[m].isConnected ? focos[m] : null);
}
const pantAct = ()=> $('p_' + modo);
const enfocables = ()=> pantAct() ? [...pantAct().querySelectorAll('.b,.ficho,.mapa,.aj')].filter((e)=> !e.disabled && e.offsetParent !== null && !e.classList.contains('volver')) : [];
function enfoca(e, son){ const p = pantAct(); if (!p) return; p.querySelectorAll('.foco').forEach((x)=> x.classList.remove('foco')); if (!e) e = p.querySelector('[data-f]:not([disabled])') || enfocables()[0]; if (!e) return; focos[modo] = e; e.classList.add('foco'); if (e.scrollIntoView && e.closest('.lista')) e.scrollIntoView({ block:'nearest' }); if (e.onfoco) e.onfoco(); if (son) sfx('hover'); }
function nav(a){
  conTeclado(true); if (modo === 'vs'){ if (a === 'ok') vsSalta = true; return; } const L = enfocables(), f = focos[modo] && L.includes(focos[modo]) ? focos[modo] : null;
  if (a === 'atras'){ const v = { menu:null, sel:selAtras, ajustes:()=> ponModo(volverA), ayuda:()=> ponModo(volverA), pausa:reanuda, hist:()=> $('btHist').click(), fin:null }[modo]; if (v){ sfx('ui'); v(); } return; }
  if (!f){ enfoca(null, true); return; } if (a === 'ok'){ f.click(); return; }
  if (f.classList.contains('aj') && (a === 'izq' || a === 'der')){ f.cambia(a === 'der' ? 1 : -1); return; }
  const r = f.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2; let m = null, md = 1e9;
  for (const e of L){ if (e === f) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width/2 - x, dy = q.top + q.height/2 - y, h = a === 'izq' || a === 'der', p = h ? dx*(a === 'der' ? 1 : -1) : dy*(a === 'abajo' ? 1 : -1), l = Math.abs(h ? dy : dx); if (p < 6 || (h && l > r.height*0.9)) continue; const d = p + l*(h ? 3 : 0.7); if (d < md){ md = d; m = e; } }
  if (m) enfoca(m, true);
}
document.addEventListener('mouseover', (e)=>{ if (deToque()) return; const b = e.target.closest && e.target.closest('.b,.ficho,.mapa,.aj'); if (b && pantAct() && pantAct().contains(b) && focos[modo] !== b && !b.disabled && !b.classList.contains('volver')){ conTeclado(true); enfoca(b, true); } });
document.querySelectorAll('[data-atras]').forEach((b)=> b.addEventListener('click', ()=> nav('atras')));
function boton(txt, fn, desc, extra){ const b = document.createElement('button'); b.className = 'b'; b.innerHTML = txt + (extra ? '<small>' + extra + '</small>' : ''); b.onclick = ()=>{ sfx('uiOk'); vibra(10); fn(); }; if (desc !== undefined) b.onfoco = ()=>{ $('menuDesc').textContent = desc; }; return b; }
let telonOn = false;
function telon(fn){ if (telonOn) return; telonOn = true; const t = $('telon'); t.classList.remove('va'); void t.offsetWidth; t.classList.add('va'); sfx('modo'); setTimeout(()=>{ fn(); }, 330); setTimeout(()=>{ t.classList.remove('va'); telonOn = false; }, 740); }

// ---------- retratos ----------
const CARAS = { boros:['215%', '50% 1%'], boros2:['270%', '56% 6%'], regente:['330%', '71% 1%'], tornado:['215%', '66% 30%'], ascua:['150%', '45% 28%'] };
const CARAS_T = { boros:['190%', '50% 2%'], boros2:['240%', '58% 3%'], regente:['300%', '76% 0%'], tornado:['330%', '84% 32%'], ascua:['125%', '45% 20%'] };
const imgDe = (pj, forma)=> pj === 'boros' && forma ? 'boros2' : pj;
function ponCara(el, pj, forma, eco, T){ const k = imgDe(pj, forma), c = (T || CARAS)[k]; el.style.backgroundImage = 'url(' + IMG_SRC[k] + ')'; el.style.backgroundSize = c[0] + ' auto'; el.style.backgroundPosition = c[1]; el.classList.toggle('eco', !!eco); }
function ponArte(el, pj, forma, eco){ el.style.backgroundImage = 'url(' + IMG_SRC[imgDe(pj, forma)] + ')'; el.dataset.pj = pj; el.classList.add('arte'); el.classList.toggle('eco', !!eco); }

// ---------- título y menú ----------
function btEmpieza(){ if (modo !== 'titulo' || telonOn) return; iniciaAudio(); sfx('gong'); sfx('uiOk'); if (tactilVisible && esMovil && !document.fullscreenElement) pantallaCompleta(); telon(()=> aMenu()); }
$('p_titulo').addEventListener('click', btEmpieza);
function aMenu(){ callaVoz(); limpiaPelea(); volverA = 'menu'; ponMusica('menu'); const pj = elige(SLOTS); ponArte($('menuArte'), pj); $('menuFant').textContent = PJ[pj].nombre.split(' ').pop(); $('menuArte').parentNode.classList.remove('entra'); void $('menuArte').offsetWidth; $('menuArte').parentNode.classList.add('entra'); focos.menu = null; ponModo('menu'); }
{ const L = $('menuL'), hechos = ()=> SLOTS.filter((k)=> PROG.arcade[k]).length;
  L.append(boton('Arcade', ()=> aSel('arcade'), 'Elige luchador, cruza la Grieta y enfréntate a tu propio Eco.'),
    boton('Versus', ()=> aSel('versus'), 'Un combate contra la CPU en el escenario y la dificultad que quieras.'),
    boton('Dos jugadores', ()=> aSel('duo'), 'En el mismo equipo: teclado contra mando, o los dos al teclado.'),
    boton('Entrenamiento', ()=> aSel('entreno'), 'Aprende los movimientos paso a paso y practica con energía infinita.'),
    boton('Cómo se pelea', ()=>{ volverA = 'menu'; ponModo('ayuda'); }, 'Controles y habilidades de cada luchador.'),
    boton('Ajustes', ()=>{ volverA = 'menu'; ponModo('ajustes'); }, 'Sonido, voces, calidad gráfica y controles táctiles.')); L.children[0].dataset.f = 1; L.children[2].id = 'mDuo'; void hechos; }

// ---------- selección ----------
const SEL = { modo:'versus', paso:'p1', p1:0, p2:1, mapa:AJ.vista === '2d' ? 4 : 0, nivel:1 };
const T_SEL = { arcade:'Arcade', versus:'Versus', duo:'Dos jugadores', entreno:'Entrenamiento' };
SLOTS.concat('azar').forEach((k, i)=>{ const d = document.createElement('button'); d.className = 'ficho'; d.dataset.i = i; d.innerHTML = '<i></i><em class="uno">1P</em><em class="dos"></em><span>' + (k === 'azar' ? 'AL AZAR' : PJ[k].nombre.replace('HEROÍNA ', '').replace('EL ', '')) + '</span>'; if (k !== 'azar') ponCara(d.firstChild, k, 0, 0, CARAS_T); else d.firstChild.innerHTML = '<b style="position:absolute;inset:0;display:grid;place-items:center;font-size:5rem;padding-bottom:1rem">?</b>';
  d.onfoco = ()=> miraSel(i); d.onclick = ()=> confirmaSel(i); $('roster').appendChild(d); });
MAPAS.forEach((m, i)=>{ const d = document.createElement('button'); d.className = 'mapa'; d.innerHTML = '<i></i><span>' + m.nombre + '</span>'; if (IMG_SRC['mapa_' + m.id]) d.firstChild.style.backgroundImage = 'url(' + IMG_SRC['mapa_' + m.id] + ')'; d.onclick = ()=>{ SEL.mapa = i; sfx('ui'); pintaSel(); }; $('selMapas').appendChild(d); });
{ const s = $('selNivel'); s.innerHTML = '<div></div><u style="text-decoration:none"></u>'; NIVELES.forEach((n, i)=>{ const b = document.createElement('button'); b.className = 'b'; b.innerHTML = '<span>' + n + '</span>'; b.onclick = ()=>{ SEL.nivel = i; sfx('ui'); pintaSel(); }; s.firstChild.appendChild(b); }); }
function aSel(m){ SEL.modo = m; SEL.paso = 'p1'; telon(()=>{ focos.sel = $('roster').children[SEL.p1]; ponModo('sel'); pintaSel(true); }); }
const dosPasos = ()=> SEL.modo !== 'arcade';
function selAtras(){ if (SEL.paso === 'listo' && dosPasos()) SEL.paso = 'p2'; else if (SEL.paso !== 'p1') SEL.paso = 'p1'; else { telon(aMenu); return; } pintaSel(); enfoca($('roster').children[SEL.paso === 'p1' ? SEL.p1 : SEL.p2]); }
function miraSel(i){ if (i >= SLOTS.length || SEL.paso === 'listo') return; const k = SEL.paso; if (SEL[k] !== i){ SEL[k] = i; pintaSel(); } }
function confirmaSel(i){ if (i >= SLOTS.length) i = (Math.random()*SLOTS.length) | 0; if (SEL.paso === 'listo') SEL.paso = dosPasos() ? 'p2' : 'p1';
  SEL[SEL.paso] = i; sfx('elige_' + SLOTS[i]); vibra(16); const era = SEL.paso; SEL.paso = era === 'p1' && dosPasos() ? 'p2' : 'listo'; if (era === 'p1' && dosPasos() && SEL.p2 === i && SEL.modo !== 'duo') SEL.p2 = (i + 1) % SLOTS.length; pintaSel(); if (SEL.paso === 'p2') enfoca($('roster').children[SEL.p2]); if (SEL.paso === 'listo' && document.body.classList.contains('kb')) enfoca($('btLucha')); }
function pintaGran(el, pj, vis, eti){ const cambio = el.dataset.pj !== pj; el.style.visibility = vis ? '' : 'hidden'; el.dataset.pj = pj; const D = PJ[pj]; el.style.setProperty('--c', D.color); ponArte(el.querySelector('.arte'), pj); el.querySelector('small').textContent = eti; el.querySelector('b').textContent = D.nombre; el.querySelector('.ficha>span').textContent = D.titulo + ' · ' + D.estilo;
  el.querySelector('.stats').innerHTML = ['Fuerza', 'Aguante', 'Alcance'].map((n, i)=> '<u>' + n + '</u><div><i style="width:' + D.stats[i]*20 + '%"></i></div>').join(''); if (cambio){ el.classList.remove('cambia'); void el.offsetWidth; el.classList.add('cambia'); } }
function pintaSel(){
  const m = SEL.modo; $('selT').textContent = SEL.paso === 'p1' ? 'Elige luchador' : SEL.paso === 'p2' ? (m === 'duo' ? 'Jugador 2' : 'Elige rival') : T_SEL[m];
  pintaGran($('gran1'), SLOTS[SEL.p1], true, 'JUGADOR 1'); pintaGran($('gran2'), SLOTS[SEL.p2], dosPasos() && SEL.paso !== 'p1', m === 'duo' ? 'JUGADOR 2' : 'CPU');
  [...$('roster').children].forEach((d, i)=>{ d.classList.toggle('p1', i === SEL.p1); d.classList.toggle('p2', dosPasos() && SEL.paso !== 'p1' && i === SEL.p2); d.querySelector('.dos').textContent = m === 'duo' ? '2P' : 'CPU'; });
  $('selMapas').style.display = m === 'arcade' ? 'none' : ''; [...$('selMapas').children].forEach((d, i)=>{ d.classList.toggle('on', i === SEL.mapa); d.style.display = !!MAPAS[i].d2 === (AJ.vista === '2d') ? '' : 'none'; }); $('btVista').dataset.v = AJ.vista;
  $('selNivel').style.display = m === 'duo' || m === 'entreno' ? 'none' : ''; [...$('selNivel').firstChild.children].forEach((d, i)=> d.classList.toggle('on', i === SEL.nivel)); $('selNivel').lastChild.textContent = ''; $('btLucha').disabled = SEL.paso !== 'listo'; $('btLucha').textContent = m === 'entreno' ? 'ENTRENAR' : m === 'arcade' ? 'EMPEZAR' : 'LUCHAR';
}
$('btVista').onclick = ()=>{ AJ.vista = AJ.vista === '2d' ? '3d' : '2d'; SEL.mapa = MAPA_PAR[SEL.mapa]; guardaAjustes(); sfx('uiOk'); vibra(12); pintaSel(); };
$('btLucha').onclick = ()=>{ sfx('uiOk'); vibra(20); if (SEL.modo === 'arcade') iniciaArcade(); else empiezaPelea({ modo:SEL.modo, a:SLOTS[SEL.p1], b:SLOTS[SEL.p2], mapa:SEL.mapa, nivel:SEL.nivel }); };

// ---------- ajustes ----------
const AJ_L = [
  ['sfx', 'Efectos', null, 'v'], ['mus', 'Música', null, 'v'], ['voz', 'Voces', 'Usa las voces en español de tu dispositivo', 'v'],
  ['calidad', 'Calidad gráfica', 'En automático se adapta sola para ir fluido', ['auto', 'alta', 'media', 'baja'], ['Automática', 'Alta', 'Media', 'Baja']],
  ['rondas', 'Victorias por combate', null, ['1', '2', '3'], ['1 ronda', '2 rondas', '3 rondas']], ['tiempo', 'Tiempo por ronda', null, ['60', '99', 'inf'], ['60 s', '99 s', 'Sin límite']],
  ['temblor', 'Sacudidas y destellos', 'Desactívalo si te molestan los fogonazos', ['si', 'no'], ['Sí', 'Suaves']], ['numeros', 'Números de daño', null, ['si', 'no'], ['Sí', 'No']],
  ['tactil', 'Controles táctiles', null, ['auto', 'si', 'no'], ['Automático', 'Siempre', 'Nunca']], ['tamTactil', 'Tamaño de los botones', null, ['s', 'm', 'l'], ['Pequeño', 'Normal', 'Grande']], ['vibra', 'Vibración', null, ['si', 'no'], ['Sí', 'No']]
];
if (AJ.rondas === '3' && AJ_DEF.rondas === '3'){ AJ.rondas = AJ_DEF.rondas = '2'; }
for (const [k, n, d, vals, nom] of AJ_L){
  const f = document.createElement('div'); f.className = 'aj'; f.innerHTML = '<div>' + n + (d ? '<small>' + d + '</small>' : '') + '</div><div class="val"><button>◄</button>' + (vals === 'v' ? '<div class="barV"><i></i></div>' : '<span></span>') + '<button>►</button></div>';
  const pinta = ()=>{ if (vals === 'v') f.querySelector('i').style.width = AJ[k] + '%'; else f.querySelector('span').textContent = nom[Math.max(0, vals.indexOf(AJ[k]))]; };
  f.cambia = (s)=>{ if (vals === 'v') AJ[k] = clamp(+AJ[k] + s*10, 0, 100); else AJ[k] = vals[(vals.indexOf(AJ[k]) + s + vals.length) % vals.length]; pinta(); guardaAjustes(); volumenes(); if (k === 'calidad') cambiaCalidad({ alta:2, media:1, baja:0, auto:esMovil ? 1 : 2 }[AJ[k]]); if (k === 'tactil'){ tactilVisible = false; } if (k === 'tactil' || k === 'tamTactil') actualizaTactil(); if (k === 'voz' && AJ.voz > 0) habla('ascua', 'Te escucho.', true); else sfx(k === 'sfx' ? 'golpeFuerte' : 'ui'); };
  const [a, b] = f.querySelectorAll('button'); a.onclick = (e)=>{ e.stopPropagation(); f.cambia(-1); }; b.onclick = (e)=>{ e.stopPropagation(); f.cambia(1); }; f.onclick = ()=>{ if (vals !== 'v') f.cambia(1); }; pinta(); $('ajL').appendChild(f);
}

// ---------- ayuda ----------
const TXT_HAB = {
  boros:{ z:'Ráfaga de puñetazos que empuja y termina en un golpe con onda de choque.', x:'Rayo del pecho. Mantén para apuntar y suelta. Atraviesa edificios.', c:'Salto con patada: rompe la guardia y manda al rival por los aires.', c2:'El gran cañón. Tarda en cargar, pero arrasa toda la calle.', v:'Forma final durante 24 s: el doble de energía, más daño y el cañón.' },
  regente:{ z:'Lluvia de puños y martillazo que clava al rival en el asfalto.', x:'Embestida supersónica: agarra al rival y lo arrastra por la ciudad.', c:'Agarre que sube al cielo y cae en picado. No se puede bloquear.', c2:'Meteoro: elige dónde caer desde las nubes.', v:'Furia durante 24 s: pega más, corre más y desbloquea el meteoro.' },
  tornado:{ z:'Arranca trozos de calle, los hace girar y los lanza.', x:'Presa psíquica: inmoviliza al rival y lo estrella.', c:'Invoca un tornado que persigue y absorbe.', c2:'Arranca un edificio entero y lo deja caer.', v:'Poder máximo durante 24 s: más alcance y edificios por los aires.' },
  ascua:{ z:'Puñetazos de yunque a toda velocidad alrededor del rival.', x:'Lanza metal fundido que lo atraviesa todo. Con la Fragua, tres a la vez.', c:'Desaparece en una nube de vapor y golpea por la espalda.', c2:'Fundición: decenas de golpes a oscuras y un martillazo final.', v:'Fragua total durante 24 s: más alcance y triple colada.' }
};
const TECLA_T = ()=> tactilVisible ? { mov:'JOYSTICK', corre:'JOYSTICK AL BORDE', golpe:'GOLPE', dash:'ESQUIVA', bloq:'GUARDIA', z:'BOTÓN 1', x:'BOTÓN 2', c:'BOTÓN 3', v:'RAYO' } : hayMando ? { mov:'STICK', corre:'STICK A FONDO', golpe:'A / ✕', dash:'RB / R1', bloq:'LB / L1', z:'X / □', x:'Y / △', c:'B / ○', v:'R3' } : { mov:'W A S D', corre:'DOBLE TOQUE', golpe:'J o CLIC', dash:'ESPACIO', bloq:'K o CLIC DER.', z:'Z', x:'X', c:'C', v:'V' };
let ayTab = 'base';
function pintaAyuda(){
  const T = $('ayTabs'), L = $('ayL'), K = TECLA_T(); T.innerHTML = ''; [['base', 'Básico']].concat(SLOTS.map((k)=> [k, PJ[k].nombre])).forEach(([k, n])=>{ const b = document.createElement('button'); b.className = 'b' + (ayTab === k ? ' on' : ''); b.textContent = n.toUpperCase(); b.onclick = ()=>{ ayTab = k; sfx('ui'); pintaAyuda(); enfoca([...$('ayTabs').children].find((x)=> x.classList.contains('on'))); }; if (ayTab === k) b.dataset.f = 1; T.appendChild(b); });
  const M = ayTab === 'base' ? [
    ['Moverse', K.mov, 'Correr o volar: ' + K.corre.toLowerCase() + '. A toda velocidad atraviesas los edificios.'], ['Combo', K.golpe, 'Cuatro golpes seguidos. El último lanza al rival por los aires.'], ['Golpe cargado', K.golpe + ' (mantener)', 'A tope, rompe cualquier guardia.'],
    ['Persecución', K.golpe, 'Con el rival en el aire, vuelve a golpear: apareces a su lado y lo rematas. Hasta tres veces.'], ['Guardia y parada', K.bloq, 'Bloquea casi todo a cambio de energía. Si la levantas justo antes del impacto, haces una parada y el rival queda vendido.'],
    ['Esquiva', K.dash, 'Un paso invulnerable. Si pasas rozando un ataque entras en reflejo: todo va más lento y tu siguiente golpe pega un 45 % más.'], ['Ruptura', K.dash + ' (recibiendo)', 'Gasta 45 de energía para salir de un combo.'], ['Enlazar', K.z + ' · ' + K.x + ' · ' + K.c, 'Tras conectar un golpe, lanza una habilidad para continuar el combo.'],
    ['Choque de poder', K.golpe, 'Si dos rayos chocan, machaca golpe para ganar el pulso.'], ['Definitiva', K.v, 'Se llena pegando y recibiendo. Te transforma durante 24 segundos.']
  ].concat(tactilVisible ? [] : [['Dos jugadores', 'FLECHAS + TECL. NUMÉRICO', 'El jugador 2 usa un mando, o las flechas con 1 golpe, 2 guardia, 3 esquiva, 4-5-6 habilidades y 0 definitiva.']])
    : ['z', 'x', 'c', 'c2', 'v'].map((k)=> [k === 'c2' ? PJ[ayTab].hab.c[1] : k === 'v' ? ULTI_NOMBRE[ayTab] : PJ[ayTab].hab[k][0], k === 'c2' ? K.c + ' (transformado)' : K[k], TXT_HAB[ayTab][k]]);
  L.innerHTML = M.map(([a, b, c])=> '<div class="mov"><div><b>' + a + '</b><br><kbd>' + b + '</kbd></div><p>' + c + '</p></div>').join(''); L.scrollTop = 0;
}
new MutationObserver(()=>{ if (!$('p_ayuda').classList.contains('oculto')) pintaAyuda(); }).observe($('p_ayuda'), { attributes:true, attributeFilter:['class'] });

// ---------- anuncios ----------
function banner(t, s, d, ko){ const a = $('anuncio'); a.className = (t.length > 14 ? 'largo ' : '') + (ko ? 'ko' : ''); a.style.setProperty('--d', (d || 1.4) + 's'); a.children[1].textContent = t; a.children[2].textContent = s || ''; void a.offsetWidth; a.classList.add('ver'); }
function tecnica(t, s, d){ banner(t.replace(/[¡!]/g, ''), null, d); $('anuncio').classList.add('tec'); }
let avisoT = 0; function aviso(t){ $('aviso').textContent = t; $('aviso').classList.add('ver'); avisoT = 1.5; }
function cinematica(f, t1, t2){
  cineT = 1.25; const c = $('cine'); c.classList.remove('ver'); c.style.setProperty('--c', PJ[f.pj].color); c.style.setProperty('--d', '1.25s'); const a = c.querySelector('.arte'); ponArte(a, f.pj, f.pj === 'boros', f.eco); a.style.backgroundPosition = '50% 0'; a.style.scale = f === P1 ? '1 1' : '1 1'; c.querySelector('small').textContent = f.eco ? 'EL ECO COPIA TU PODER' : t2; c.querySelector('b').textContent = t1.replace(/[¡!]/g, ''); void c.offsetWidth; c.classList.add('ver');
  cam.cine = { f, t:0, dur:1.3, a:[0, 0, 34, 300, 0.42, -0.25], b:[0, 0, 40, 190, 0.24, 0.28] }; oscuroObj = 0.6; decir(f, 'v'); sfx('grito_' + f.pj, 1.2, f);
}
let comboM = [0, 0];
function finCombo(f){ const i = f === P1 ? 0 : 1, e = $('combo' + (i + 1)), n = f.hits; e.lastChild.textContent = Math.round(f.danoCombo) + ' de daño' + (n >= 20 ? ' · BRUTAL' : n >= 12 ? ' · IMPARABLE' : n >= 8 ? ' · GENIAL' : ''); comboM[i] = 1.1; if (n >= 8) decir(f, 'combo'); }

// ---------- HUD ----------
const HUDc = [{}, {}];
function iniciaHUD(){
  [P1, P2].forEach((f, i)=>{ const h = $('hud' + (i + 1)), C = HUDc[i] = { h, hp:h.querySelector('.hp'), ra:h.querySelector('.rastro'), en:h.querySelector('.ener i'), ul:h.querySelector('.ulti i'), c:$('combo' + (i + 1)), v:{} }; h.style.setProperty('--c', PJ[f.pj].color); C.c.style.setProperty('--c', PJ[f.pj].color); ponCara(h.querySelector('.cara i'), f.pj, 0, f.eco, CARAS); h.querySelector('.nom').textContent = nombreDe(f); h.querySelector('.tag').textContent = f.cpu ? 'CPU' : i ? '2P' : '1P'; });
  document.body.style.setProperty('--c1', PJ[P1.pj].color); document.body.style.setProperty('--c2', PJ[P2.pj].color === PJ[P1.pj].color ? '#ff4320' : PJ[P2.pj].color);
  $('habs').innerHTML = modoJuego === 'duo' ? '' : ['z', 'x', 'c', 'v'].map((k)=> '<div class="hb" data-k="' + k + '" style="--c:' + PJ[P1.pj].color + '"><i class="cd"></i><kbd>' + k.toUpperCase() + '</kbd><span></span><b></b></div>').join(''); $('tactil').style.setProperty('--c1', PJ[P1.pj].color); pintaPips(); HUDc.hab = [...$('habs').children].map((e)=> ({ e, k:e.dataset.k, cd:e.children[0], co:e.children[2], n:e.children[3], v:{} })); HUDc.tb = ['z', 'x', 'c', 'v'].map((k)=> ({ e:$('tb' + k.toUpperCase()), k, v:{} }));
}
function pintaPips(){ const n = +AJ.rondas; [P1, P2].forEach((f, i)=>{ $('pip' + (i + 1)).innerHTML = modoJuego === 'entreno' ? '' : Array.from({ length:n }, (_, q)=> '<i class="' + ((i ? q < f.rondas : n - 1 - q < f.rondas) ? 'on' : '') + '"></i>').join(''); }); }
const pon = (C, k, v, fn)=>{ if (C.v[k] !== v){ C.v[k] = v; fn(v); } };
function flechaRival(){
  const e = $('flecha'); let ver = false;
  if (modo === 'pelea' && fase === 'pelea' && P2 && !cam.cine && modoJuego !== 'duo' && !P2.ko){
    const p = aPantalla(P2.x, P2.y, P2.z + 25), a = aPantalla(P1.x, P1.y, P1.z + 25);
    if (p[0] < 6 || p[0] > CW - 6 || p[1] < 6 || p[1] > CH - 6){
      ver = true; const an = p[0] === -999 ? Math.PI/2 : Math.atan2(p[1] - a[1], p[0] - a[0]), mx = CW/2 - 38, my = CH/2 - (vertical() ? 150 : 90), k = Math.min(mx/Math.max(0.001, Math.abs(Math.cos(an))), my/Math.max(0.001, Math.abs(Math.sin(an))));
      e.style.transform = 'translate(' + (CW/2 + Math.cos(an)*k).toFixed(0) + 'px,' + (CH/2 + Math.sin(an)*k).toFixed(0) + 'px) rotate(' + an.toFixed(2) + 'rad)'; e.style.color = PJ[P2.pj].color;
    }
  }
  if (e.ver !== ver){ e.ver = ver; e.classList.toggle('ver', ver); }
}
function actHUD(dt){
  if (avisoT > 0){ avisoT -= dt; if (avisoT <= 0) $('aviso').classList.remove('ver'); } if (!P1) return;
  flechaRival();
  [P1, P2].forEach((f, i)=>{ const C = HUDc[i]; if (!C.hp) return;
    pon(C, 'hp', (f.hp/f.hpMax).toFixed(4), (v)=>{ C.hp.style.transform = 'scaleX(' + v + ')'; }); pon(C, 'ra', (f.hpRastro/f.hpMax).toFixed(3), (v)=>{ C.ra.style.transform = 'scaleX(' + v + ')'; }); pon(C, 'en', clamp(f.en/f.enMax, 0, 1).toFixed(3), (v)=>{ C.en.style.transform = 'scaleX(' + v + ')'; }); pon(C, 'ul', clamp(f.ult/100, 0, 1).toFixed(3), (v)=>{ C.ul.style.transform = 'scaleX(' + v + ')'; });
    pon(C, 'li', f.ult >= 100 && !f.forma, (v)=> C.h.classList.toggle('lista', v)); pon(C, 'ba', f.hp < f.hpMax*0.25, (v)=> C.h.classList.toggle('baja', v)); pon(C, 'fo', f.forma, (v)=> ponCara(C.h.querySelector('.cara i'), f.pj, v, f.eco, CARAS)); if (f.flash > 0.1 && !C.sac){ C.sac = 0.22; C.h.classList.add('golpe'); } if (C.sac > 0){ C.sac -= dt; if (C.sac <= 0){ C.h.classList.remove('golpe'); C.sac = 0; } }
    comboM[i] = Math.max(0, comboM[i] - dt); const n = f.hits >= 2 ? f.hits : 0; pon(C, 'cv', n > 0 || comboM[i] > 0, (v)=> C.c.classList.toggle('ver', v)); if (n) pon(C, 'cn', n, (v)=>{ C.c.firstChild.textContent = v; C.c.lastChild.textContent = ''; C.c.classList.remove('pum'); void C.c.offsetWidth; C.c.classList.add('pum'); }); });
  const s = reloj === Infinity ? '∞' : Math.max(0, Math.ceil(reloj)); pon(HUDc[0], 'rel', s, (v)=>{ $('reloj').textContent = v; $('reloj').classList.toggle('poco', v !== '∞' && v <= 10); if (v !== '∞' && v <= 10 && v > 0 && fase === 'pelea') sfx('alerta', 0.5); });
  const F = P1.forma ? 1 : 0; for (const L of [tactilVisible ? HUDc.tb : HUDc.hab]) for (const B of L){ const H = habDe(P1)[B.k], ult = B.k === 'v', cd = ult ? (P1.forma ? 0 : 1 - P1.ult/100) : P1.cd[B.k]/H.cd[F], no = ult ? P1.ult < 100 || !!P1.forma : P1.en < H.coste[F]; const nom = PJ[P1.pj].hab[B.k][F];
    pon(B, 'cd', clamp(cd, 0, 1).toFixed(2), (v)=>{ if (B.cd) B.cd.style.transform = 'scaleY(' + v + ')'; else B.e.style.setProperty('--p', v); }); pon(B, 'no', no, (v)=> B.e.classList.toggle('no', v && !ult)); pon(B, 'li', ult && !no, (v)=> B.e.classList.toggle('lista', v)); pon(B, 'n', nom, (v)=>{ (B.n || B.e.lastElementChild).textContent = v; if (B.co) B.co.textContent = ult ? 'DEFINITIVA' : H.coste[F]; }); }
  if (tactilVisible) pon(HUDc[0], 'sig', !!(fase === 'pelea' && puedePerseguir(P1)), (v)=>{ $('tbGolpe').classList.toggle('sigue', v); $('tbGolpe').lastElementChild.textContent = v ? '¡PERSIGUE!' : 'GOLPE'; });
}
