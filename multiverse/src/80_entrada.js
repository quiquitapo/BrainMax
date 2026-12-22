// =====================================================================
//  ENTRADA: teclado, ratón, táctil y mandos (dos jugadores)
// =====================================================================
const nuevoCtl = ()=> ({ man:{}, borde:new Set(), suelta:new Set(), buf:{}, corre:false, ax:0, ay:0, mx:0, my:0, padCorre:false, pend:null });
const CTL = [nuevoCtl(), nuevoCtl()];
const TECLAS = { KeyW:'arr', KeyS:'aba', KeyA:'izq', KeyD:'der', ArrowUp:'arr', ArrowDown:'aba', ArrowLeft:'izq', ArrowRight:'der', KeyJ:'golpe', M0:'golpe', KeyK:'bloq', ShiftLeft:'bloq', M2:'bloq', Space:'dash', KeyZ:'z', KeyU:'z', Digit1:'z', KeyX:'x', KeyI:'x', Digit2:'x', KeyC:'c', KeyO:'c', Digit3:'c', KeyV:'v', KeyL:'v', Digit4:'v' };
const TECLAS2 = { ArrowUp:'arr', ArrowDown:'aba', ArrowLeft:'izq', ArrowRight:'der', Numpad1:'golpe', Numpad2:'bloq', Numpad3:'dash', Numpad4:'z', Numpad5:'x', Numpad6:'c', Numpad0:'v' };
const raton = { x:0, y:0, activo:false }; let ultimoToque = -1e9, tactilVisible = false;
const deQuien = (c)=> modoJuego === 'duo' && TECLAS2[c] ? [1, TECLAS2[c]] : TECLAS[c] ? [0, TECLAS[c]] : null;
function pulsa(p, a){ const C = CTL[p]; if (!C.man[a]) C.borde.add(a); C.man[a] = true; }
function solta(p, a){ const C = CTL[p]; if (C.man[a]) C.suelta.add(a); C.man[a] = false; }
const ultDir = {};
function conTeclado(si){ document.body.classList.toggle('kb', si); }
addEventListener('keydown', (e)=>{
  iniciaAudio(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyF' && !e.repeat){ pantallaCompleta(); return; }
  if (modo === 'titulo' && !e.repeat){ conTeclado(true); btEmpieza(); return; }
  if (modo !== 'pelea'){
    const m = { ArrowUp:'arriba', KeyW:'arriba', ArrowDown:'abajo', KeyS:'abajo', ArrowLeft:'izq', KeyA:'izq', ArrowRight:'der', KeyD:'der', Enter:'ok', Space:'ok', NumpadEnter:'ok', KeyJ:'ok', Escape:'atras', Backspace:'atras' }[e.code];
    if (e.repeat && (m === 'ok' || m === 'atras')) return; if (m){ e.preventDefault(); nav(m); } return;
  }
  if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP'){ pausa(); return; }
  if (saltaIntro()) return;
  const q = deQuien(e.code); if (!q) return; pulsa(q[0], q[1]);
  if (['arr', 'aba', 'izq', 'der'].includes(q[1])){ const n = performance.now(), k = q.join(); if (ultDir[k] && n - ultDir[k] < 290) CTL[q[0]].corre = true; ultDir[k] = n; }
});
addEventListener('keyup', (e)=>{ const q = deQuien(e.code); if (q) solta(q[0], q[1]); });
function sueltaTodo(){ for (const C of CTL){ C.man = {}; C.borde.clear(); C.suelta.clear(); C.buf = {}; C.corre = false; C.pend = null; } }
addEventListener('blur', ()=>{ sueltaTodo(); if (modo === 'pelea' && !window.__fijo) pausa(); });
document.addEventListener('visibilitychange', ()=>{ if (document.hidden){ callaVoz(); if (modo === 'pelea') pausa(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });
const deToque = ()=> performance.now() - ultimoToque < 900;
cv.addEventListener('mousedown', (e)=>{ iniciaAudio(); if (deToque() || modo !== 'pelea') return; if (saltaIntro()) return; if (e.button === 0) pulsa(0, 'golpe'); if (e.button === 2) pulsa(0, 'bloq'); if (e.button === 1){ e.preventDefault(); pulsa(0, 'dash'); } });
addEventListener('mouseup', (e)=>{ if (e.button === 0) solta(0, 'golpe'); if (e.button === 2) solta(0, 'bloq'); if (e.button === 1) solta(0, 'dash'); });
addEventListener('contextmenu', (e)=> e.preventDefault());
addEventListener('mousemove', (e)=>{ if (deToque()) return; if (Math.hypot(e.clientX - raton.x, e.clientY - raton.y) > 3){ raton.activo = true; raton.t = performance.now(); } raton.x = e.clientX; raton.y = e.clientY; });
addEventListener('pointerdown', (e)=>{ iniciaAudio(); if (e.pointerType === 'touch'){ ultimoToque = performance.now(); raton.activo = false; conTeclado(false); if (AJ.tactil === 'auto') actualizaTactil(true); } if (modo === 'pelea' && e.pointerType === 'touch') saltaIntro(); }, true);
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e)=> e.preventDefault());
document.addEventListener('touchmove', (e)=>{ if (!e.target.closest || !e.target.closest('.lista')) e.preventDefault(); }, { passive:false });

// ---------- táctil ----------
const tactil = { joy:null, bx:0, by:0, dx:0, dy:0, borde:false, ap:null, apFinal:null }; const JOY_R = 52;
const ponJoy = (el, x, y)=>{ el.style.left = x + 'px'; el.style.top = y + 'px'; }, pomo = (el, x, y)=>{ el.firstElementChild.style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
function reposoJoy(){ const j = $('joyMov'); ponJoy(j, vertical() ? 86 : 118, CH - (vertical() ? 108 : 112)); pomo(j, 0, 0); j.classList.add('reposo'); j.classList.remove('ver', 'corre'); }
{ const z = $('zonaJoy'), j = $('joyMov');
  z.addEventListener('pointerdown', (e)=>{ if (tactil.joy !== null) return; e.preventDefault(); tactil.joy = e.pointerId; tactil.bx = e.clientX; tactil.by = e.clientY; tactil.dx = tactil.dy = 0; tactil.borde = false; try { z.setPointerCapture(e.pointerId); } catch(x){} ponJoy(j, e.clientX, e.clientY); j.classList.add('ver'); j.classList.remove('reposo'); });
  z.addEventListener('pointermove', (e)=>{ if (e.pointerId !== tactil.joy) return; let x = e.clientX - tactil.bx, y = e.clientY - tactil.by; const m = Math.hypot(x, y);
    if (m > JOY_R*1.5){ const k = (m - JOY_R*1.5)/m; tactil.bx += x*k; tactil.by += y*k; ponJoy(j, tactil.bx, tactil.by); x *= 1 - k; y *= 1 - k; }      // la base sigue al pulgar
    const n = Math.max(1, Math.hypot(x, y)/JOY_R); x /= n; y /= n; tactil.dx = x/JOY_R; tactil.dy = y/JOY_R; if (m > JOY_R*1.12) tactil.borde = true; else if (m < JOY_R*0.85) tactil.borde = false; pomo(j, x, y); j.classList.toggle('corre', tactil.borde); });
  const f = (e)=>{ if (e.pointerId !== tactil.joy) return; tactil.joy = null; tactil.dx = tactil.dy = 0; tactil.borde = false; reposoJoy(); }; z.addEventListener('pointerup', f); z.addEventListener('pointercancel', f); z.addEventListener('lostpointercapture', f); }
for (const [id, acc, ap] of [['tbGolpe', 'golpe'], ['tbDash', 'dash'], ['tbBloq', 'bloq'], ['tbZ', 'z'], ['tbX', 'x', 1], ['tbC', 'c', 1], ['tbV', 'v']]){
  const el = $(id), j = $('joyAp');
  el.addEventListener('pointerdown', (e)=>{ e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch(x){} el.classList.add('on'); pulsa(0, acc); if (ap) tactil.ap = { id:e.pointerId, sx:e.clientX, sy:e.clientY, dx:0, dy:0 }; });
  if (ap) el.addEventListener('pointermove', (e)=>{ const t = tactil.ap; if (!t || t.id !== e.pointerId) return; let x = (e.clientX - t.sx)/48, y = (e.clientY - t.sy)/48; const m = Math.hypot(x, y); if (m > 1){ x /= m; y /= m; } t.dx = x; t.dy = y; if (m > 0.25){ ponJoy(j, t.sx, t.sy); j.classList.add('ver'); pomo(j, x*40, y*40); } });
  const f = (e)=>{ el.classList.remove('on'); solta(0, acc); if (ap && tactil.ap && tactil.ap.id === e.pointerId){ tactil.apFinal = tactil.ap; tactil.ap = null; j.classList.remove('ver'); } }; el.addEventListener('pointerup', f); el.addEventListener('pointercancel', f);
}
function actualizaTactil(forzar){
  const u = AJ.tactil === 'si' || (AJ.tactil === 'auto' && (forzar || tactilVisible || esMovil)); tactilVisible = u && modoJuego !== 'duo'; document.body.classList.toggle('tac', tactilVisible);
  $('tactil').classList.toggle('oculto', !(tactilVisible && modo === 'pelea' && (fase === 'pelea' || fase === 'listo'))); document.documentElement.style.setProperty('--tt', ({ s:0.86, m:1, l:1.15 }[AJ.tamTactil] || 1)*(vertical() ? 0.86 : CH < 350 ? 0.88 : 1)); if (tactilVisible && tactil.joy === null) reposoJoy();
}

// ---------- mandos ----------
const PADS = [{ prev:[] }, { prev:[] }]; let padNavT = 0, hayMando = false;
const PAD_ACC = { 0:'golpe', 2:'z', 3:'x', 1:'c', 5:'dash', 7:'dash', 4:'bloq', 6:'bloq', 11:'v', 10:'corre' };
function leeMandos(dt){
  const g = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter((x)=> x && x.connected); hayMando = g.length > 0; padNavT -= dt;
  CTL[0].mx = CTL[0].my = CTL[0].ax = CTL[0].ay = CTL[1].mx = CTL[1].my = CTL[1].ax = CTL[1].ay = 0;
  g.slice(0, 2).forEach((gp, i)=>{
    const p = modoJuego === 'duo' && modo === 'pelea' && g.length === 1 ? 1 : modo === 'pelea' && modoJuego === 'duo' ? i : 0, S = PADS[i], C = CTL[p], b = (k)=> !!(gp.buttons[k] && gp.buttons[k].pressed), ed = (k)=> b(k) && !S.prev[k], dz = (v)=> Math.abs(v || 0) < 0.2 ? 0 : v;
    if (gp.buttons.some((x)=> x.pressed)) iniciaAudio();
    if (modo === 'pelea'){
      if (gp.buttons.some((x, k)=> ed(k)) && saltaIntro()){ S.prev = gp.buttons.map((x)=> x.pressed); return; } if (ed(9)) pausa();
      C.mx = clamp(dz(gp.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), -1, 1); C.my = clamp(dz(gp.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), -1, 1); C.ax = dz(gp.axes[2]); C.ay = dz(gp.axes[3]);
      for (const k in PAD_ACC){ if (ed(k)){ if (PAD_ACC[k] === 'corre') C.padCorre = true; else pulsa(p, PAD_ACC[k]); } else if (!b(k) && S.prev[k]) solta(p, PAD_ACC[k]); } if (Math.hypot(C.mx, C.my) < 0.25) C.padCorre = false;
    } else {
      const x = gp.axes[0] || 0, y = gp.axes[1] || 0, d = b(12) || y < -0.6 ? 'arriba' : b(13) || y > 0.6 ? 'abajo' : b(14) || x < -0.6 ? 'izq' : b(15) || x > 0.6 ? 'der' : null;
      if (gp.buttons.some((q, k)=> ed(k)) || d) conTeclado(true); if (modo === 'titulo' && gp.buttons.some((q, k)=> ed(k))) btEmpieza(); else if (d && padNavT <= 0){ nav(d); padNavT = 0.2; } else if (ed(0) || ed(9)) nav('ok'); else if (ed(1)) nav('atras'); if (!d) padNavT = Math.min(padNavT, 0);
    }
    S.prev = gp.buttons.map((q)=> q.pressed);
  });
}
// traduce lo pulsado a la entrada que entiende controla(); guarda un instante lo que se pulsa antes de tiempo
function leeEntrada(p, f, dt){
  const C = CTL[p], I = INP0(), M = C.man, B = C.borde, S = C.suelta; I.mx = (M.der ? 1 : 0) - (M.izq ? 1 : 0) + C.mx; I.my = (M.aba ? 1 : 0) - (M.arr ? 1 : 0) + C.my;
  if (!I.mx && !I.my) C.corre = false; I.corre = C.corre || C.padCorre || Math.hypot(C.mx, C.my) > 0.97 && !(blanco(f, 230));
  if (p === 0 && tactil.joy !== null){ I.mx += tactil.dx; I.my += tactil.dy; if (tactil.borde && !blanco(f, 150)) I.corre = true; }
  I.bloq = !!M.bloq; I.golpeMant = !!M.golpe;
  const listo = libre(f) || f.est === 'golpe' || (choque && (choque.a === f || choque.b === f));
  for (const a of ['golpe', 'dash', 'z', 'v', 'x', 'c']){
    if (B.has(a)) C.buf[a] = a === 'golpe' ? 0.2 : 0.24; else if (C.buf[a] > 0) C.buf[a] -= dt;
    if (!(C.buf[a] > 0)) continue; const ya = B.has(a), puede = a === 'dash' ? true : listo || (a === 'golpe' && puedePerseguir(f)); if (!ya && !puede) continue; if (ya && !puede) continue;
    C.buf[a] = 0; if (a === 'x' || a === 'c'){ I[a + 'Ini'] = true; C.pend = a; } else I[a] = true;
  }
  for (const a of ['x', 'c']) if (C.pend === a && !M[a] && !I[a + 'Ini']){ I[a + 'Suelta'] = true; C.pend = null; } if (S.has('x') || S.has('c')) void 0;
  const t = p === 0 ? tactil.ap || (!M.x && !M.c ? tactil.apFinal : null) : null;
  if (t && Math.hypot(t.dx, t.dy) > 0.25){ const m = Math.hypot(t.dx, t.dy); I.apA = Math.atan2(t.dy, t.dx); I.apMag = clamp((m - 0.25)/0.75, 0, 1); }
  else if (Math.hypot(C.ax, C.ay) > 0.3){ I.apA = Math.atan2(C.ay, C.ax); I.apMag = clamp((Math.hypot(C.ax, C.ay) - 0.3)/0.7, 0, 1); }
  else if (p === 0 && raton.activo && !tactilVisible && performance.now() - raton.t < 4000){ const w = pantallaAMundo(raton.x, raton.y); I.apA = Math.atan2(w.y - f.y, w.x - f.x); I.apD = Math.hypot(w.x - f.x, w.y - f.y); }
  if (I.xSuelta || I.cSuelta) tactil.apFinal = null; B.clear(); S.clear(); return I;
}
function pantallaCompleta(){ const d = document, e = d.documentElement; try { if (d.fullscreenElement) d.exitFullscreen(); else if (e.requestFullscreen) e.requestFullscreen({ navigationUI:'hide' }).then(()=>{ try { screen.orientation.lock('landscape').catch(()=>{}); } catch(x){} }).catch(()=>{}); } catch(x){} }
