'use strict';
// =====================================================================
//  MULTIVERSE BATTLE — utilidades y ajustes
// =====================================================================
const clamp = (v, a, b)=> v < a ? a : v > b ? b : v;
const lerp = (a, b, t)=> a + (b - a)*t;
const rand = (a, b)=> a + Math.random()*(b - a);
const elige = (L)=> L[(Math.random()*L.length) | 0];
const suave = (a, b, x)=>{ const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
const TAU = Math.PI*2;
function mulberry32(a){
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function difAng(a, b){ let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function angLerp(a, b, t){ return a + difAng(a, b)*t; }
function distSeg(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L = dx*dx + dy*dy || 1;
  const t = clamp(((px - ax)*dx + (py - ay)*dy)/L, 0, 1);
  return Math.hypot(px - (ax + dx*t), py - (ay + dy*t));
}
function hexRgb(h){ const n = parseInt(h.slice(1), 16); return [(n >> 16)/255, (n >> 8 & 255)/255, (n & 255)/255]; }
function mezcla(hex, k){
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (k > 0){ r += (255 - r)*k; g += (255 - g)*k; b += (255 - b)*k; }
  else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
}
const $ = (id)=> document.getElementById(id);
const esMovil = matchMedia('(pointer: coarse)').matches;

// red de seguridad: un radio negativo no debe tirar el fotograma
(function(){
  const C = CanvasRenderingContext2D.prototype, arc = C.arc, ell = C.ellipse;
  C.arc = function(x, y, r, a, b, c){ return arc.call(this, x, y, r > 0 ? r : 0, a, b, c); };
  C.ellipse = function(x, y, rx, ry, rot, a, b, c){ return ell.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, rot, a, b, c); };
})();

// ---------- ajustes ----------
const AJ_DEF = { sfx:80, mus:55, voz:90, tactil:'auto', temblor:'si', numeros:'si', tiempo:'99', rondas:'3', calidad:'auto', vibra:'si', tamTactil:'m', vista:'3d' };
const AJ = Object.assign({}, AJ_DEF);
try { Object.assign(AJ, JSON.parse(localStorage.getItem('mb4_ajustes') || '{}')); } catch(e){}
function guardaAjustes(){ try { localStorage.setItem('mb4_ajustes', JSON.stringify(AJ)); } catch(e){} }
const PROG = { arcade:{}, victorias:0, tutorial:false };
try { Object.assign(PROG, JSON.parse(localStorage.getItem('mb4_progreso') || '{}')); } catch(e){}
function guardaProg(){ try { localStorage.setItem('mb4_progreso', JSON.stringify(PROG)); } catch(e){} }
function vibra(p){ if (AJ.vibra === 'si' && navigator.vibrate && tactilVisible){ try { navigator.vibrate(p); } catch(e){} } }

let CW = innerWidth, CH = innerHeight;
let T_JUEGO = 0;                 // reloj del mundo (se para con el parón de impacto)
let T_REAL = 0;                  // reloj de verdad
