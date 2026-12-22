// =====================================================================
//  AUDIO: efectos por capas prerrenderizados, música original y voces
// =====================================================================
let AC = null, BUS = null, sonLista = {}, sonUlt = {}, vocesVivas = 0, audioListo = false;
const FREC = esMovil ? 32000 : 44100;
const OFF = window.OfflineAudioContext || window.webkitOfflineAudioContext;
let ruidoB = null;
function bufRuido(c){ if (ruidoB && ruidoB.sampleRate === c.sampleRate) return ruidoB; const b = c.createBuffer(1, c.sampleRate*2, c.sampleRate), d = b.getChannelData(0), R = mulberry32(9); for (let i = 0; i < d.length; i++) d[i] = R()*2 - 1; return (ruidoB = b); }
const curvas = {};
function satura(c, k){ const w = c.createWaveShaper(); if (!curvas[k]){ const n = 1024, v = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i/(n - 1)*2 - 1; v[i] = Math.tanh(x*k)/Math.tanh(k); } curvas[k] = v; } w.curve = curvas[k]; return w; }
// capas básicas: ruido filtrado y tono, ambos con envolvente
function capaR(c, dst, t, dur, o){
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = bufRuido(c); s.loop = true; s.playbackRate.value = o.v || 1;
  f.type = o.t || 'bandpass'; f.Q.value = o.q === undefined ? 0.8 : o.q; f.frequency.setValueAtTime(o.f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1 || o.f0), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.5, t + (o.a || 0.002)); if (o.s) g.gain.setValueAtTime(o.g, t + dur*o.s); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dst); s.start(t, (t*7.31 + (o.sem || 0)) % 1.7); s.stop(t + dur + 0.02); return g;
}
function capaT(c, dst, t, dur, o){
  const s = c.createOscillator(), g = c.createGain(); s.type = o.t || 'sine'; s.frequency.setValueAtTime(o.f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(15, o.f1 || o.f0), t + dur*(o.k || 1)); if (o.det) s.detune.value = o.det;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.5, t + (o.a || 0.003)); if (o.s) g.gain.setValueAtTime(o.g, t + dur*o.s); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (o.vib){ const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur); }
  let n = s; if (o.lp){ const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.lq || 0.7; f.frequency.setValueAtTime(o.lp, t); f.frequency.exponentialRampToValueAtTime(o.lp1 || o.lp, t + dur); n.connect(f); n = f; }
  n.connect(g); g.connect(dst); s.start(t); s.stop(t + dur + 0.02); return g;
}
const campanaS = (c, d, t, dur, f, g, L)=> (L || [1, 2.76, 5.4, 8.93]).forEach((k, i)=> capaT(c, d, t, dur/(1 + i*0.6), { f0:f*k, f1:f*k*0.998, g:g/(1 + i*0.9) }));
const bajoS = (c, d, t, dur, f0, f1, g)=> capaT(c, d, t, dur, { f0, f1, g, k:0.45 });
function escombrosS(c, d, t, dur, n, g){ for (let i = 0; i < n; i++){ const u = Math.pow(Math.random(), 1.4); capaR(c, d, t + u*dur, rand(0.03, 0.11), { f0:rand(500, 3400), f1:rand(200, 900), q:3, g:g*rand(0.3, 1)*(1 - u*0.7), sem:i }); } }
// receta de cada efecto: [duración, variantes, volumen, saturación, función]
const SON = {
  ui:      [0.09, 1, 0.3, 0, (c, d)=>{ capaT(c, d, 0, 0.07, { f0:1500, f1:1250, g:0.3, t:'triangle' }); capaR(c, d, 0, 0.02, { f0:5200, g:0.35 }); }],
  hover:   [0.05, 1, 0.16, 0, (c, d)=>{ capaR(c, d, 0, 0.03, { f0:3800, f1:2600, q:2, g:0.6 }); }],
  uiOk:    [0.5, 1, 0.5, 1.5, (c, d)=>{ bajoS(c, d, 0, 0.22, 170, 48, 0.8); capaR(c, d, 0, 0.16, { f0:2600, f1:500, g:0.6 }); campanaS(c, d, 0.01, 0.42, 880, 0.12); capaR(c, d, 0, 0.3, { t:'highpass', f0:5000, f1:9000, g:0.12 }); }],
  uiNo:    [0.2, 1, 0.34, 1.5, (c, d)=>{ for (const t of [0, 0.08]) capaT(c, d, t, 0.07, { t:'square', f0:150, f1:120, g:0.3, lp:900 }); }],
  clic:    [0.05, 1, 0.3, 0, (c, d)=> capaR(c, d, 0, 0.03, { f0:2400, g:0.7 })],
  modo:    [0.7, 1, 0.5, 1.5, (c, d)=>{ capaR(c, d, 0, 0.5, { f0:300, f1:5200, a:0.2, g:0.5 }); bajoS(c, d, 0.22, 0.4, 120, 40, 0.9); campanaS(c, d, 0.22, 0.45, 587, 0.13); }],
  aire:    [0.22, 4, 0.5, 0, (c, d)=>{ const k = rand(0.85, 1.2); capaR(c, d, 0, 0.17, { f0:700*k, f1:2300*k, a:0.06, q:1.3, g:0.75 }); capaR(c, d, 0.02, 0.13, { f0:3200*k, f1:5200, a:0.05, q:0.8, g:0.2 }); }],
  aireFuerte: [0.36, 3, 0.62, 1.5, (c, d)=>{ capaR(c, d, 0, 0.3, { f0:260, f1:1500, a:0.1, q:1, g:1 }); capaR(c, d, 0.03, 0.24, { f0:1500, f1:4600, a:0.08, g:0.36 }); capaT(c, d, 0, 0.28, { f0:70, f1:150, a:0.1, g:0.4 }); }],
  golpe:   [0.3, 5, 0.85, 2.6, (c, d)=>{ const k = rand(0.88, 1.14); capaR(c, d, 0, 0.012, { t:'highpass', f0:3000, g:0.9 }); bajoS(c, d, 0, 0.16, 230*k, 62*k, 1); capaR(c, d, 0, 0.09, { f0:1250*k, f1:360, q:0.9, g:0.95 }); capaR(c, d, 0.004, 0.045, { f0:3300*k, f1:1700, q:1.4, g:0.5 }); capaR(c, d, 0.02, 0.2, { t:'lowpass', f0:800, f1:160, g:0.28 }); }],
  golpeFuerte: [0.85, 4, 1, 3.4, (c, d)=>{ const k = rand(0.9, 1.1); capaR(c, d, 0, 0.016, { t:'highpass', f0:2200, g:1 }); bajoS(c, d, 0, 0.42, 200*k, 34, 1.25); bajoS(c, d, 0.012, 0.2, 330*k, 90, 0.5); capaR(c, d, 0, 0.17, { f0:1500*k, f1:260, q:0.7, g:1.1 }); capaR(c, d, 0.006, 0.07, { f0:3900, f1:1600, q:1.1, g:0.6 }); capaR(c, d, 0.03, 0.7, { t:'lowpass', f0:1500, f1:90, g:0.42 }); escombrosS(c, d, 0.09, 0.5, 9, 0.18); }],
  critico: [0.9, 1, 0.6, 2, (c, d)=>{ capaR(c, d, 0, 0.05, { t:'highpass', f0:4200, g:0.8 }); campanaS(c, d, 0, 0.8, 1244, 0.2, [1, 1.5, 2.67, 4.1]); bajoS(c, d, 0, 0.3, 260, 40, 0.8); }],
  bloqueo: [0.35, 3, 0.62, 2, (c, d)=>{ const k = rand(0.92, 1.1); capaR(c, d, 0, 0.05, { f0:2100, f1:900, q:1.2, g:0.8 }); bajoS(c, d, 0, 0.12, 190, 80, 0.7); campanaS(c, d, 0, 0.26, 420*k, 0.22, [1, 1.51, 2.32, 3.7]); }],
  rompe:   [1, 1, 0.85, 2.4, (c, d)=>{ bajoS(c, d, 0, 0.4, 170, 34, 1.1); capaR(c, d, 0, 0.3, { f0:3000, f1:500, g:0.9 }); for (let i = 0; i < 22; i++) capaT(c, d, Math.pow(Math.random(), 1.6)*0.6, rand(0.05, 0.25), { f0:rand(2200, 7600), g:rand(0.03, 0.12) }); }],
  parada:  [1.1, 1, 0.95, 2, (c, d)=>{ capaR(c, d, 0, 0.02, { t:'highpass', f0:3500, g:1 }); campanaS(c, d, 0, 1, 1760, 0.3, [1, 1.342, 2.71, 3.96]); campanaS(c, d, 0.002, 0.7, 1320, 0.2, [1, 2.4, 4.2]); bajoS(c, d, 0, 0.3, 300, 50, 0.9); capaR(c, d, 0.02, 0.5, { f0:6500, f1:2500, g:0.2 }); }],
  reflejo: [1.2, 1, 0.8, 1.2, (c, d)=>{ capaR(c, d, 0, 0.5, { f0:4800, f1:240, a:0.02, q:1.6, g:0.8 }); capaT(c, d, 0, 0.9, { f0:300, f1:48, g:0.7 }); campanaS(c, d, 0.03, 1, 988, 0.1, [1, 1.5, 2, 3]); }],
  esquiva: [0.3, 3, 0.55, 0, (c, d)=>{ capaR(c, d, 0, 0.24, { f0:3400, f1:560, a:0.012, q:1.2, g:0.9 }); capaR(c, d, 0, 0.1, { t:'lowpass', f0:500, f1:120, g:0.5 }); }],
  estallido: [1.3, 1, 0.95, 2.6, (c, d)=>{ capaR(c, d, 0, 0.1, { f0:400, f1:4500, a:0.08, g:0.6 }); bajoS(c, d, 0.05, 0.8, 190, 28, 1.3); capaR(c, d, 0.05, 0.9, { t:'lowpass', f0:6500, f1:120, g:0.9 }); capaT(c, d, 0.05, 0.7, { t:'sawtooth', f0:440, f1:60, g:0.25, lp:2600, lp1:200 }); }],
  teleport: [0.4, 2, 0.62, 1.2, (c, d)=>{ capaR(c, d, 0, 0.09, { f0:900, f1:7200, a:0.05, q:2.4, g:0.9 }); capaR(c, d, 0.09, 0.22, { f0:5200, f1:700, q:1.6, g:0.7 }); capaT(c, d, 0, 0.16, { f0:220, f1:1500, g:0.16 }); bajoS(c, d, 0.09, 0.14, 160, 60, 0.6); }],
  listo:   [0.6, 1, 0.5, 0, (c, d)=>{ campanaS(c, d, 0, 0.55, 1568, 0.25, [1, 2, 3.01]); capaR(c, d, 0, 0.12, { t:'highpass', f0:6000, g:0.3 }); }],
  carga:   [1.1, 1, 0.55, 2, (c, d)=>{ for (const q of [0, 8, -9]) capaT(c, d, 0, 1.05, { t:'sawtooth', f0:58, f1:330, det:q*2, a:0.4, s:0.9, g:0.24, lp:260, lp1:4200, lq:5, k:1 }); capaR(c, d, 0, 1.05, { f0:300, f1:5200, a:0.6, s:0.93, q:2.2, g:0.4 }); }],
  rayo:    [1.6, 1, 0.8, 3, (c, d)=>{ for (const [f, g] of [[55, 0.5], [110.6, 0.4], [166, 0.24], [221, 0.2]]) for (const q of [-9, 9]) capaT(c, d, 0, 1.6, { t:'sawtooth', f0:f, f1:f, det:q, g, a:0.01, s:0.99, lp:2200, vib:[31, f*0.03] }); capaR(c, d, 0, 1.6, { f0:1300, f1:1300, q:0.5, g:0.75, a:0.01, s:0.99 }); capaR(c, d, 0, 1.6, { t:'highpass', f0:5200, f1:5200, g:0.18, a:0.01, s:0.99 }); capaT(c, d, 0, 1.6, { f0:44, f1:44, g:0.8, a:0.01, s:0.99, vib:[17, 4] }); }],
  choque:  [0.9, 3, 0.9, 2.8, (c, d)=>{ bajoS(c, d, 0, 0.32, 150, 38, 1.1); capaR(c, d, 0, 0.28, { f0:900, f1:190, q:0.6, g:1.1 }); capaR(c, d, 0.02, 0.5, { t:'lowpass', f0:2300, f1:140, g:0.5 }); escombrosS(c, d, 0.04, 0.72, 20, 0.42); for (let i = 0; i < 9; i++) capaT(c, d, 0.03 + Math.random()*0.4, 0.09, { f0:rand(2600, 6800), g:0.05 }); }],
  choqueRayo: [2, 1, 0.7, 3, (c, d)=>{ for (const f of [73, 110, 147.5]) for (const q of [-14, 0, 14]) capaT(c, d, 0, 2, { t:'sawtooth', f0:f, f1:f, det:q, g:0.22, a:0.01, s:0.99, lp:3200, vib:[23, f*0.05] }); capaR(c, d, 0, 2, { f0:2100, f1:2100, q:0.4, g:0.7, a:0.01, s:0.99 }); }],
  pulso:   [0.5, 1, 0.7, 2, (c, d)=>{ bajoS(c, d, 0, 0.3, 280, 50, 0.9); capaR(c, d, 0, 0.3, { f0:2600, f1:380, g:0.6 }); }],
  derrumbe: [3.4, 1, 1, 2.4, (c, d)=>{ capaR(c, d, 0, 3.2, { t:'lowpass', f0:700, f1:110, a:0.25, g:1.1 }); capaR(c, d, 0.1, 2.8, { f0:420, f1:150, a:0.4, q:0.5, g:0.7 }); for (const t of [0, 0.35, 0.8, 1.25, 1.4]) bajoS(c, d, t, 0.6, rand(80, 130), 27, 0.9); escombrosS(c, d, 0.1, 2.9, 80, 0.36); }],
  explosion: [2.2, 2, 1, 3.4, (c, d)=>{ capaR(c, d, 0, 0.03, { t:'highpass', f0:1500, g:1 }); bajoS(c, d, 0, 1.1, 150, 24, 1.5); capaR(c, d, 0, 0.5, { t:'lowpass', f0:7000, f1:300, g:1.2 }); capaR(c, d, 0.05, 2, { t:'lowpass', f0:1100, f1:60, g:0.75 }); escombrosS(c, d, 0.18, 1.3, 26, 0.24); }],
  metal:   [0.8, 3, 0.6, 2, (c, d)=>{ const k = rand(0.8, 1.2); bajoS(c, d, 0, 0.14, 180, 60, 0.6); capaR(c, d, 0, 0.1, { f0:1900, f1:700, g:0.7 }); campanaS(c, d, 0, 0.6, 310*k, 0.2, [1, 1.47, 2.09, 2.56, 3.9, 5.2]); }],
  caida:   [0.6, 3, 0.8, 2.4, (c, d)=>{ bajoS(c, d, 0, 0.26, 130, 36, 1.2); capaR(c, d, 0, 0.16, { t:'lowpass', f0:1400, f1:180, g:0.9 }); escombrosS(c, d, 0.05, 0.4, 9, 0.2); }],
  salto:   [0.35, 1, 0.65, 2, (c, d)=>{ bajoS(c, d, 0, 0.16, 120, 48, 0.9); capaR(c, d, 0.02, 0.28, { f0:350, f1:2400, a:0.07, g:0.7 }); }],
  transforma: [1.6, 1, 0.95, 2.6, (c, d)=>{ for (const q of [-12, 0, 12]) capaT(c, d, 0, 1.2, { t:'sawtooth', f0:46, f1:392, det:q, a:0.3, s:0.85, g:0.24, lp:200, lp1:6200, lq:4 }); capaR(c, d, 0, 1.15, { f0:160, f1:6500, a:0.7, s:0.9, q:1.2, g:0.7 }); for (let i = 0; i < 10; i++) bajoS(c, d, i*0.1*(1 - i*0.018), 0.14, 100 + i*9, 40, 0.28 + i*0.05); }],
  apaga:   [0.8, 1, 0.5, 1.4, (c, d)=>{ capaT(c, d, 0, 0.7, { t:'sawtooth', f0:420, f1:46, g:0.3, lp:2600, lp1:120 }); capaR(c, d, 0, 0.6, { f0:3500, f1:200, g:0.35 }); }],
  trueno:  [3.4, 2, 0.8, 2, (c, d)=>{ capaR(c, d, 0, 0.35, { t:'lowpass', f0:4200, f1:400, g:0.7 }); capaR(c, d, 0.08, 3.2, { t:'lowpass', f0:420, f1:60, a:0.1, g:1.1 }); for (let i = 0; i < 5; i++) bajoS(c, d, 0.1 + i*rand(0.2, 0.4), 0.7, rand(60, 95), 26, 0.6); }],
  ko:      [2.8, 1, 1, 3, (c, d)=>{ capaR(c, d, 0, 0.03, { t:'highpass', f0:1800, g:1 }); bajoS(c, d, 0, 1.9, 190, 22, 1.7); capaR(c, d, 0, 0.7, { t:'lowpass', f0:7500, f1:220, g:1.2 }); capaR(c, d, 0.1, 2.5, { t:'lowpass', f0:600, f1:50, g:0.7 }); campanaS(c, d, 0, 2.2, 146.8, 0.24, [1, 1.5, 2.01, 3.02, 4.1]); }],
  paso:    [0.12, 4, 0.2, 0, (c, d)=>{ const k = rand(0.85, 1.2); capaR(c, d, 0, 0.05, { f0:420*k, f1:180, g:0.8 }); capaR(c, d, 0.01, 0.05, { f0:2600*k, q:2, g:0.18 }); }],
  arbol:   [0.9, 1, 0.6, 1.4, (c, d)=>{ for (let i = 0; i < 8; i++) capaR(c, d, i*0.035 + Math.random()*0.03, 0.03, { f0:rand(900, 2600), q:3, g:0.6 }); capaR(c, d, 0.2, 0.65, { f0:2600, f1:900, a:0.12, q:0.5, g:0.5 }); bajoS(c, d, 0.52, 0.22, 110, 45, 0.7); }],
  gong:    [3, 1, 0.7, 1.4, (c, d)=>{ campanaS(c, d, 0, 2.9, 73.4, 0.5, [1, 1.49, 2.02, 2.74, 3.76, 5.1]); bajoS(c, d, 0, 0.8, 110, 34, 0.9); capaR(c, d, 0, 1.4, { f0:900, f1:260, g:0.3 }); }],
  psi:     [0.36, 3, 0.55, 1.4, (c, d)=>{ const k = rand(0.9, 1.15); capaT(c, d, 0, 0.32, { f0:520*k, f1:170, g:0.34, t:'triangle', vib:[38, 60] }); capaR(c, d, 0, 0.26, { f0:1500*k, f1:480, q:4, g:0.8 }); }],
  psiFuerte: [0.7, 2, 0.75, 2, (c, d)=>{ capaT(c, d, 0, 0.6, { f0:680, f1:90, g:0.4, t:'triangle', vib:[29, 90] }); capaR(c, d, 0, 0.5, { f0:2300, f1:260, q:2.5, g:1 }); bajoS(c, d, 0, 0.4, 170, 40, 0.9); }],
  despegue: [0.9, 1, 0.8, 2.4, (c, d)=>{ bajoS(c, d, 0, 0.4, 170, 34, 1.2); capaR(c, d, 0, 0.8, { f0:380, f1:2700, a:0.05, q:0.7, g:0.9 }); capaR(c, d, 0, 0.12, { t:'highpass', f0:2600, g:0.5 }); }],
  viento:  [0.5, 2, 0.24, 0, (c, d)=> capaR(c, d, 0, 0.48, { f0:620, f1:900, a:0.18, q:1.4, g:0.8 })],
  aterrizaje: [0.45, 1, 0.6, 2, (c, d)=>{ bajoS(c, d, 0, 0.2, 120, 40, 1); capaR(c, d, 0, 0.3, { t:'lowpass', f0:1200, f1:160, g:0.7 }); }],
  campana: [1.8, 1, 0.8, 1.5, (c, d)=>{ campanaS(c, d, 0, 1.7, 392, 0.4, [1, 1.5, 2.4, 3.2]); bajoS(c, d, 0, 0.5, 140, 40, 1); capaR(c, d, 0, 0.12, { f0:3000, g:0.5 }); }],
  alerta:  [0.5, 1, 0.4, 0, (c, d)=>{ for (const t of [0, 0.16]) capaT(c, d, t, 0.12, { t:'square', f0:740, f1:740, g:0.16, lp:2600 }); }],
  victoria: [3.4, 1, 0.8, 1.6, (c, d)=>{ const N = [[0, 293.7, 0.2], [0.18, 293.7, 0.12], [0.3, 293.7, 0.12], [0.42, 349.2, 0.34], [0.78, 392, 0.3], [1.1, 440, 0.34], [1.48, 587.3, 1.8]]; for (const [t, f, l] of N) for (const k of [0.5, 1, 1.5]) for (const q of [-7, 7]) capaT(c, d, t, l + 0.1, { t:'sawtooth', f0:f*k, f1:f*k, det:q, g:0.13, a:0.02, s:0.7, lp:3600, lp1:1400 }); for (const t of [0, 0.42, 0.78, 1.1, 1.48]) bajoS(c, d, t, 0.4, 120, 40, 0.8); capaR(c, d, 1.48, 1.8, { t:'highpass', f0:5200, f1:7000, g:0.3 }); }],
  derrota: [3, 1, 0.7, 1.4, (c, d)=>{ for (const [t, f, l] of [[0, 293.7, 0.6], [0.6, 277.2, 0.6], [1.2, 220, 1.7]]) for (const k of [0.5, 1, 1.19]) for (const q of [-8, 8]) capaT(c, d, t, l, { t:'sawtooth', f0:f*k, f1:f*k, det:q, g:0.12, a:0.05, s:0.6, lp:1500, lp1:500 }); bajoS(c, d, 1.2, 1.4, 90, 26, 1); }],
  rugido:  [1.4, 1, 0.7, 4, (c, d)=>{ for (const f of [62, 78, 93]) capaT(c, d, 0, 1.3, { t:'sawtooth', f0:f*1.4, f1:f*0.7, a:0.12, s:0.5, g:0.3, lp:900, vib:[27, 22] }); capaR(c, d, 0, 1.3, { f0:700, f1:300, a:0.12, q:1.5, g:0.6 }); }],
  hoja:    [0.3, 4, 0.5, 0, (c, d)=>{ const k = rand(0.9, 1.15); capaR(c, d, 0, 0.18, { f0:1700*k, f1:6200*k, a:0.045, q:2.2, g:0.9 }); capaT(c, d, 0.02, 0.24, { f0:2900*k, f1:2500*k, g:0.06 }); }],
  corte:   [0.36, 4, 0.8, 2, (c, d)=>{ const k = rand(0.9, 1.14); capaR(c, d, 0, 0.1, { f0:5200*k, f1:1500, q:1, g:0.95 }); bajoS(c, d, 0, 0.11, 260, 90, 0.7); capaR(c, d, 0.01, 0.13, { f0:900, f1:320, g:0.6 }); capaT(c, d, 0, 0.32, { f0:3100*k, f1:2950*k, g:0.09 }); }],
  corteFuerte: [0.95, 3, 0.95, 2.6, (c, d)=>{ capaR(c, d, 0, 0.17, { f0:7000, f1:900, q:0.8, g:1.1 }); bajoS(c, d, 0, 0.4, 210, 36, 1.1); capaR(c, d, 0.015, 0.3, { f0:1200, f1:220, g:0.7 }); campanaS(c, d, 0, 0.9, 2093, 0.13, [1, 1.41, 2.2]); }],
  luna:    [0.7, 1, 0.8, 1.6, (c, d)=>{ capaR(c, d, 0, 0.5, { f0:900, f1:5600, a:0.03, q:1.4, g:1 }); capaT(c, d, 0, 0.6, { t:'sawtooth', f0:880, f1:220, g:0.2, lp:4200, lp1:600 }); bajoS(c, d, 0, 0.3, 200, 48, 0.9); }],
  elige_boros:   [0.9, 1, 0.7, 2.4, (c, d)=>{ capaT(c, d, 0, 0.8, { t:'sawtooth', f0:110, f1:440, g:0.3, lp:600, lp1:5200, lq:5, a:0.05 }); bajoS(c, d, 0, 0.5, 150, 36, 1); capaR(c, d, 0, 0.7, { f0:700, f1:4200, g:0.5 }); }],
  elige_regente: [0.9, 1, 0.8, 3, (c, d)=>{ bajoS(c, d, 0, 0.7, 180, 28, 1.4); capaR(c, d, 0, 0.6, { f0:500, f1:2600, g:0.7 }); capaR(c, d, 0, 0.1, { f0:2200, g:0.8 }); }],
  elige_tornado: [0.9, 1, 0.65, 1.4, (c, d)=>{ capaT(c, d, 0, 0.8, { t:'triangle', f0:330, f1:660, vib:[7, 40], g:0.35, a:0.05 }); capaR(c, d, 0, 0.8, { f0:800, f1:2600, q:4, a:0.2, g:0.9 }); bajoS(c, d, 0, 0.3, 140, 40, 0.7); }],
  elige_ascua:   [0.9, 1, 0.7, 1.8, (c, d)=>{ capaR(c, d, 0, 0.24, { f0:1500, f1:7500, a:0.05, q:2, g:1 }); campanaS(c, d, 0.14, 0.7, 1760, 0.18, [1, 1.5, 2.7]); bajoS(c, d, 0.13, 0.3, 200, 44, 0.9); }]
};
SON.explota = SON.explosion;
// esfuerzo vocal: pulso glotal con formantes
function capaVoz(c, d, t, dur, f0, f1, F, g){ const o = c.createOscillator(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0*0.92, t); o.frequency.linearRampToValueAtTime(f0, t + 0.03); o.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.025); e.gain.setValueAtTime(g, t + dur*0.35); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const n = c.createBufferSource(), ng = c.createGain(); n.buffer = bufRuido(c); n.loop = true; ng.gain.value = 0.35; n.connect(ng); const j = c.createGain(); o.connect(j); ng.connect(j); F.forEach(([f, q, a], i)=>{ const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = a; j.connect(b); b.connect(bg); bg.connect(e); void i; }); e.connect(d); o.start(t); n.start(t); o.stop(t + dur + 0.02); n.stop(t + dur + 0.02); }
const VOZ_F = { boros:[118, 1], regente:[104, 0.95], tornado:[265, 1.22], ascua:[205, 1.12] };
for (const k in VOZ_F){ const [b, s] = VOZ_F[k], A = [[760*s, 7, 3], [1240*s, 9, 1.8], [2650*s, 10, 0.8], [3500*s, 10, 0.4]], U = [[480*s, 7, 3], [1050*s, 9, 1.4], [2500*s, 10, 0.5]];
  SON['grito_' + k] = [0.42, 3, 0.4, 2, (c, d)=> capaVoz(c, d, 0, rand(0.2, 0.34), b*rand(1.5, 1.9), b*1.15, A, 0.9)];
  SON['queja_' + k] = [0.34, 3, 0.36, 2, (c, d)=> capaVoz(c, d, 0, rand(0.15, 0.24), b*rand(1.3, 1.6), b*0.9, U, 0.9)];
  SON['caer_' + k] = [1.2, 1, 0.5, 2.2, (c, d)=> capaVoz(c, d, 0, 1.05, b*2.05, b*0.95, A, 0.95)]; }

async function preparaSonidos(av){
  if (!OFF) return; const L = Object.keys(SON); let i = 0;
  for (const n of L){ const [dur, vs, , sat, fn] = SON[n]; sonLista[n] = [];
    for (let v = 0; v < vs; v++){ try { const c = new OFF(1, Math.ceil(dur*FREC), FREC), g = c.createGain(); g.gain.value = 0.8; let s = g; if (sat){ const w = satura(c, sat); g.connect(w); s = w; } s.connect(c.destination); fn(c, g); const b = await c.startRendering(); normaliza(b, 0.9); sonLista[n].push(b); } catch(e){ console.warn('son', n, e); } }
    if (av && ++i % 4 === 0) av(i/L.length); }
}
function normaliza(b, m){ let p = 0; for (let k = 0; k < b.numberOfChannels; k++){ const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); } if (p > 0.001) for (let k = 0; k < b.numberOfChannels; k++){ const d = b.getChannelData(k), g = m/p; for (let i = 0; i < d.length; i++) d[i] *= g; } }

// ---------- mezcla ----------
function iniciaAudio(){
  if (AC){ if (AC.state !== 'running') AC.resume().catch(()=>{}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  AC = new A({ latencyHint:'interactive' }); const c = AC; BUS = {};
  BUS.comp = c.createDynamicsCompressor(); BUS.comp.threshold.value = -14; BUS.comp.ratio.value = 5; BUS.comp.attack.value = 0.004; BUS.comp.release.value = 0.18; BUS.comp.connect(c.destination);
  BUS.sfx = c.createGain(); BUS.sfx.connect(BUS.comp);
  BUS.mus = c.createGain(); BUS.musF = c.createBiquadFilter(); BUS.musF.type = 'lowpass'; BUS.musF.frequency.value = 20000; BUS.duck = c.createGain(); BUS.mus.connect(BUS.musF); BUS.musF.connect(BUS.duck); BUS.duck.connect(BUS.comp);
  const rv = c.createConvolver(), n = (c.sampleRate*1.9) | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++){ const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++){ const u = i/n; lp = lerp(lp, Math.random()*2 - 1, 0.55 - u*0.4); d[i] = lp*Math.pow(1 - u, 3.2)*(i < 500 ? i/500 : 1); } } rv.buffer = ir;
  BUS.eco = c.createGain(); BUS.eco.gain.value = 0.2; BUS.eco.connect(rv); rv.connect(BUS.sfx); BUS.eco2 = rv;
  volumenes(); audioListo = true; ponMusica(musQuiere);
  if (window.speechSynthesis){ try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch(e){} }
}
function volumenes(){ if (!AC) return; const t = AC.currentTime; BUS.sfx.gain.setTargetAtTime(Math.pow(AJ.sfx/100, 1.5)*0.95, t, 0.05); BUS.mus.gain.setTargetAtTime(Math.pow(AJ.mus/100, 1.5)*0.75, t, 0.05); }
const EN_BUCLE = { rayo:0.62, choqueRayo:1 };
function sfx(n, k, pos){
  const S = SON[n], B = sonLista[n]; if (!AC || !S || !B || !B.length || AC.state !== 'running' || AJ.sfx <= 0) return null;
  const t = AC.currentTime; if (sonUlt[n] && t - sonUlt[n] < (n === 'aire' ? 0.05 : 0.03)) return null; if (vocesVivas > 30 && S[2] < 0.7) return null; sonUlt[n] = t;
  k = k === undefined ? 1 : k; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = elige(B); let vol = S[2], dur = s.buffer.duration, r = B.length > 1 ? rand(0.95, 1.06) : 1;
  if (EN_BUCLE[n]){ s.loop = true; dur = EN_BUCLE[n]*k + 0.1; }
  else if (n === 'carga'){ r = 1/Math.max(0.35, k); dur /= r; vol *= 0.55 + 0.45*Math.min(1, k); } else vol *= Math.min(1.25, k);
  if (lentoT > 0 && !n.startsWith('ui')) r *= 0.82; s.playbackRate.value = r;
  g.gain.setValueAtTime(EN_BUCLE[n] ? 0.0001 : vol, t); if (EN_BUCLE[n]){ g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + Math.max(0.05, dur - 0.16)); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
  s.connect(g); let fin = g;
  if (pos && pos.x !== undefined && AC.createStereoPanner){ const p = AC.createStereoPanner(); p.pan.value = clamp((pos.x - cam.x)/420, -0.75, 0.75); g.connect(p); fin = p; }
  fin.connect(BUS.sfx); if (!n.startsWith('ui') && n !== 'hover' && n !== 'paso') fin.connect(BUS.eco); vocesVivas++; s.onended = ()=>{ vocesVivas--; g.disconnect(); }; s.start(t); s.stop(t + dur + 0.05); return s;
}

// =====================================================================
//  MÚSICA ORIGINAL (se compone y renderiza en el propio dispositivo)
// =====================================================================
const NOTA = (s)=>{ const m = /^([A-G])(#|b)?(\d)$/.exec(s), n = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1)*12; return 440*Math.pow(2, (n - 69)/12); };
const TEMA_A = ['D5:4 A5:4 G5:2 F5:2 E5:2 F5:2', 'D5:8 r:2 C5:2 D5:2 E5:2', 'F5:4 Bb5:4 A5:2 G5:2 F5:4', 'E5:4 G5:4 C6:4 G5:4', 'A5:6 F5:2 D5:4 F5:4', 'A5:4 D6:4 C6:2 Bb5:2 A5:4', 'C6:6 A5:2 F5:4 A5:4', 'C#6:4 E6:4 A5:8',
  'D6:6 Bb5:2 G5:4 Bb5:4', 'D6:4 F6:4 D6:4 Bb5:4', 'A5:6 D6:2 F6:4 E6:4', 'E6:4 D6:2 C6:2 G5:8', 'F6:6 D6:2 Bb5:4 D6:4', 'G6:6 E6:2 C6:4 E6:4', 'E6:4 C#6:4 A5:4 C#6:4', 'E6:12 r:4'];
const ACORDES = { Dm:['D', 'F', 'A'], Bb:['Bb', 'D', 'F'], C:['C', 'E', 'G'], F:['F', 'A', 'C'], A:['A', 'C#', 'E'], Gm:['G', 'Bb', 'D'] };
const PROG_A = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'F', 'A', 'Gm', 'Bb', 'Dm', 'C', 'Bb', 'C', 'A', 'A'];
const PROG_M = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'];
const TEMA_M = ['D5:12 E5:4', 'F5:8 D5:8', 'C5:8 F5:4 A5:4', 'G5:12 E5:4', 'A5:12 G5:4', 'F5:8 Bb5:8', 'A5:4 G5:4 F5:4 D5:4', 'E5:16'];
function instrumentos(c, sal, eco){
  const I = {}, pan = (v)=>{ const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = v; return p; };
  const bus = (g, rev, p)=>{ const b = c.createGain(); b.gain.value = g; const q = pan(p || 0); b.connect(q); q.connect(sal); if (rev){ const r = c.createGain(); r.gain.value = rev; q.connect(r); r.connect(eco); } return b; };
  const bB = bus(1, 0.02), bC = bus(0.8, 0.14), bH = bus(0.34, 0.03, 0.25), bT = bus(0.9, 0.35, -0.1);
  I.bombo = (t, g)=>{ bajoS(c, bB, t, 0.26, 165, 42, 1.05*(g || 1)); capaR(c, bB, t, 0.02, { f0:3200, g:0.35*(g || 1) }); };
  I.caja = (t, g)=>{ g = g || 1; capaR(c, bC, t, 0.19, { f0:2100, f1:1300, q:0.5, g:0.85*g }); capaR(c, bC, t, 0.1, { t:'highpass', f0:5000, g:0.4*g }); capaT(c, bC, t, 0.12, { f0:230, f1:150, g:0.6*g }); };
  I.plato = (t, g, l)=> capaR(c, bH, t, l || 0.05, { t:'highpass', f0:7600, g:g || 0.5 });
  I.crash = (t)=>{ capaR(c, bH, t, 1.7, { t:'highpass', f0:4300, f1:7000, g:1.1 }); };
  I.taiko = (t, g, f)=>{ g = g || 1; bajoS(c, bT, t, 0.6, (f || 1)*130, (f || 1)*46, 1.1*g); capaR(c, bT, t, 0.09, { f0:620, f1:200, g:0.7*g }); };
  const dB = satura(c, 3), gB = c.createGain(), fB = c.createBiquadFilter(); gB.gain.value = 0.5; fB.type = 'lowpass'; fB.frequency.value = 1500; dB.connect(fB); fB.connect(gB); gB.connect(sal);
  I.bajo = (t, l, f, g)=>{ for (const q of [-6, 6]) capaT(c, dB, t, l, { t:'sawtooth', f0:f, f1:f, det:q, g:0.34*(g || 1), a:0.004, s:0.6, lp:1300, lp1:260, lq:2.5 }); capaT(c, dB, t, l, { f0:f, f1:f, g:0.5*(g || 1), s:0.7 }); };
  for (const [n, p] of [['gI', -0.65], ['gD', 0.65]]){ const w = satura(c, 9), h = c.createBiquadFilter(), l = c.createBiquadFilter(), m = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 95; l.type = 'lowpass'; l.frequency.value = 3700; l.Q.value = 1; m.type = 'peaking'; m.frequency.value = 850; m.gain.value = -5; w.connect(h); h.connect(m); m.connect(l); l.connect(bus(0.19, 0.05, p)); I[n] = w; }
  I.guit = (t, l, f, corto)=>{ for (const [d, q] of [[I.gI, -7], [I.gD, 8]]) for (const k of [1, 1.498, 2]) capaT(c, d, t + (q > 0 ? 0.006 : 0), l, { t:'sawtooth', f0:f*k, f1:f*k, det:q + k*2, g:0.2, a:0.004, s:corto ? 0.25 : 0.85, lp:corto ? 1500 : 5200, lp1:corto ? 420 : 4200 }); };
  const bS = bus(0.17, 0.5);
  I.cuerda = (t, l, f, g, br)=>{ for (const q of [-11, -4, 5, 12]) capaT(c, bS, t, l, { t:'sawtooth', f0:f, f1:f, det:q, g:0.24*(g || 1), a:Math.min(0.3, l*0.2), s:0.75, lp:br || 1700, lp1:(br || 1700)*0.7 }); };
  const bM = bus(0.2, 0.3, 0.12);
  I.metal = (t, l, f, g)=>{ for (const q of [-8, 0, 8]) capaT(c, bM, t, l, { t:'sawtooth', f0:f, f1:f, det:q, g:0.33*(g || 1), a:0.018, s:0.6, lp:3600, lp1:900, lq:1.3 }); };
  const bL = bus(0.23, 0.32), dl = c.createDelay(1), dg = c.createGain(); dl.delayTime.value = 0.3; dg.gain.value = 0.26; bL.connect(dl); dl.connect(dg); dg.connect(sal);
  I.solo = (t, l, f, g)=>{ for (const [q, k, ty] of [[-6, 1, 'sawtooth'], [6, 1, 'sawtooth'], [0, 0.5, 'square']]) capaT(c, bL, t, l*1.04, { t:ty, f0:f*k, f1:f*k, det:q, g:0.3*(g || 1)*(k < 1 ? 0.5 : 1), a:0.012, s:0.75, lp:4400, lp1:2100, lq:1.6, vib:l > 0.4 ? [5.6, f*0.007] : null }); };
  const bR = bus(0.26, 0.55, -0.2);
  I.pua = (t, f, g, l)=>{ capaT(c, bR, t, l || 0.7, { t:'triangle', f0:f, f1:f, g:0.5*(g || 1), a:0.004 }); capaT(c, bR, t, (l || 0.7)*0.5, { f0:f*2, f1:f*2, g:0.2*(g || 1) }); capaR(c, bR, t, 0.02, { f0:3400, g:0.12*(g || 1) }); };
  const bCo = bus(0.5, 0.7);
  I.coro = (t, l, f, g)=>{ const e = c.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.35*(g || 1), t + 0.18); e.gain.setValueAtTime(0.35*(g || 1), t + l*0.75); e.gain.linearRampToValueAtTime(0.0001, t + l + 0.2); const F = [[620, 6, 1], [1080, 8, 0.6], [2700, 9, 0.2]].map(([q, Q, a])=>{ const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = Q; k.gain.value = a; b.connect(k); k.connect(e); return b; }); e.connect(bCo); for (const q of [-13, -5, 6, 14]){ const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = q; F.forEach((b)=> o.connect(b)); o.start(t); o.stop(t + l + 0.25); } };
  return I;
}
// La partitura se apunta entera y se toca por trozos solapados: muchísimo más rápido que un solo pase con miles de notas vivas
async function compon(nombre, bpm, compases, fn){
  const s16 = 60/bpm/4, L = compases*16*s16, N = Math.round(L*FREC), notas = [], apunta = new Proxy({}, { get:(_, k)=> (t, ...a)=> notas.push([t, k, a]) }); fn(apunta, s16);
  const n = (FREC*2.1) | 0, R = mulberry32(3), ir = [0, 1].map(()=>{ const d = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++){ const u = i/n; lp = lerp(lp, R()*2 - 1, 0.5 - u*0.35); d[i] = lp*Math.pow(1 - u, 2.8)*0.5; } return d; });
  const o = (AC || new OFF(2, 1, FREC)).createBuffer(2, N, FREC), mez = [o.getChannelData(0), o.getChannelData(1)], paso = 16*s16, dur = Math.ceil((paso*2.1 + 2.6)*FREC), T = []; for (let b = 0; b < compases; b++) T.push(b);
  const trozo = async (b)=>{
    const t0 = b*paso, mias = notas.filter((q)=> q[0] >= t0 - 1e-4 && q[0] < t0 + paso - 1e-4); if (!mias.length) return;
    const c = new OFF(2, dur, FREC), sal = c.createGain(), rv = c.createConvolver(), ib = c.createBuffer(2, n, FREC); ir.forEach((d, k)=> ib.getChannelData(k).set(d)); rv.buffer = ib; rv.connect(sal); sal.gain.value = 0.62; sal.connect(c.destination);
    const I = instrumentos(c, sal, rv); for (const [t, k, a] of mias) I[k](Math.max(0, t - t0) + 0.002, ...a); const r = await c.startRendering(), ini = Math.round(t0*FREC);
    for (let k = 0; k < 2; k++){ const a = r.getChannelData(k), d = mez[k]; for (let i = 0, p = ini % N; i < a.length; i++){ d[p] += a[i]; if (++p === N) p = 0; } }        // la cola del final cae al principio: bucle sin costuras
  };
  await Promise.all([0, 1].map(async ()=>{ while (T.length) await trozo(T.shift()); }));
  let e = 0; for (const d of mez) for (let i = 0; i < N; i++) e += d[i]*d[i]; const q = Math.min(4, ({ menu:0.13, p0:0.2, p1:0.15 }[nombre] || 0.15)/Math.max(1e-4, Math.sqrt(e/(2*N))));
  for (const d of mez) for (let i = 0; i < N; i++) d[i] = Math.tanh(d[i]*q*1.2)/1.2;
  return o;
}
const MUSICA = {};
const leeTema = (L, s, f)=> L.forEach((b, i)=>{ let p = i*16; for (const x of b.split(' ')){ const [n, l] = x.split(':'); if (n !== 'r') f(p*s, +l*s, NOTA(n)); p += +l; } });
async function preparaMusica(){
  if (!OFF) return;
  try {
    MUSICA.menu = await compon('menu', 92, 16, (I, s)=>{
      for (let b = 0; b < 16; b++){ const A = ACORDES[PROG_M[b % 8]], t = b*16*s, b2 = b >= 8; const f = A.map((n)=> NOTA(n + '3'));
        f.forEach((x)=> I.cuerda(t, 16*s, x, b2 ? 0.9 : 0.6, b2 ? 2100 : 1100)); I.cuerda(t, 16*s, f[0]/2, 0.8, 700);
        for (let k = 0; k < 16; k += 2){ const x = NOTA(A[[0, 1, 2, 1, 0, 2, 1, 2][k/2]] + (k % 8 < 4 ? '4' : '5')); I.pua(t + k*s, x, 0.5 + (k % 8 === 0 ? 0.3 : 0)); }
        if (b >= 4){ I.taiko(t, 0.8); I.taiko(t + 10*s, 0.45, 1.3); if (b % 4 === 3){ I.taiko(t + 12*s, 0.6, 1.15); I.taiko(t + 14*s, 0.8, 1); } }
        if (b2){ f.forEach((x)=> I.coro(t, 16*s, x*2, 0.35)); for (let k = 0; k < 16; k += 2) I.plato(t + k*s, 0.18); } }
      leeTema(TEMA_M, s, (t, l, f)=>{ I.solo(t + 128*s, l, f/2, 0.7); I.pua(t + 128*s, f, 0.7, 1.4); });
    });
    ponMusica(musQuiere, true);
    const bat = (I, s, capa)=>{
      for (let b = 0; b < 16; b++){ const A = ACORDES[PROG_A[b]], t = b*16*s, r = NOTA(A[0] + (['A', 'Bb', 'G'].includes(A[0]) ? '1' : '2')), seccB = b >= 8, fin = b % 8 === 7;
        if (capa === 0){
          for (let k = 0; k < 16; k++){ if ([0, 3, 6, 8, 11].includes(k) || (seccB && k === 14)) I.bombo(t + k*s, k ? 0.85 : 1); if (k % 8 === 4) I.caja(t + k*s); if (k % 2 === 0) I.plato(t + k*s, k % 4 === 2 ? 0.5 : 0.3); else I.plato(t + k*s, 0.13); }
          if (fin) for (let k = 8; k < 16; k++) I.caja(t + k*s, 0.35 + (k - 8)*0.08);
          for (const k of [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]) I.bajo(t + k*s, s*1.7, k % 8 === 6 ? r*1.5 : r, k % 4 ? 0.75 : 1);
          A.forEach((n)=> I.cuerda(t, 16*s, NOTA(n + '3'), 0.7, 1500)); if (b % 8 === 0) I.crash(t); I.taiko(t, 0.6); I.taiko(t + 12*s, 0.4, 1.3);
          for (let k = 0; k < 16; k += 1) if (k % 4 !== 1) I.pua(t + k*s, NOTA(A[k % 3] + '4')*(k % 8 > 4 ? 2 : 1), 0.22, 0.18);
        } else {
          for (const k of [0, 2, 3, 4, 6, 7, 8, 10, 11]) I.guit(t + k*s, s*(k % 4 ? 1.1 : 1.6), r*2, true); I.guit(t + 12*s, s*3.6, r*2, false);
          for (const k of [0, 6, 12]) A.forEach((n)=> I.metal(t + k*s, s*3, NOTA(n + '4'), k ? 0.55 : 0.8)); A.forEach((n)=> I.coro(t, 16*s, NOTA(n + '4'), 0.5)); for (let k = 0; k < 16; k += 2) I.taiko(t + k*s, k % 8 ? 0.22 : 0.5, 1 + (k % 6)*0.1); if (b % 4 === 0) I.crash(t);
        } }
      if (capa === 1) leeTema(TEMA_A, s, (t, l, f)=> I.solo(t, l, f, 0.95)); else leeTema(TEMA_A.slice(8), s, (t, l, f)=> I.metal(t + 128*s, l, f/2, 0.6));
    };
    MUSICA.pelea0 = await compon('p0', 150, 16, (I, s)=> bat(I, s, 0)); MUSICA.pelea1 = await compon('p1', 150, 16, (I, s)=> bat(I, s, 1));
    ponMusica(musQuiere, true);
  } catch(e){ console.warn('música', e); }
}
let musQuiere = 'menu', musAhora = null, musN = [], intens = 0;
function ponMusica(n, forzar){
  musQuiere = n; if (!AC || !n && !musAhora) return; const t = AC.currentTime, lista = n === 'pelea' ? MUSICA.pelea1 && MUSICA.pelea0 : MUSICA[n]; if (n && !lista) return; if (musAhora === n && !(forzar && !musN.length)) return;
  for (const m of musN){ m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, 0.25); m.s.stop(t + 1.6); } musN = []; musAhora = n; if (!n) return;
  for (const [i, b] of (n === 'pelea' ? [MUSICA.pelea0, MUSICA.pelea1] : [MUSICA[n]]).entries()){ const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(i ? 0 : 0.85, t + 0.05, n === 'pelea' ? 0.06 : 0.6); s.connect(g); g.connect(BUS.mus); s.start(t + 0.06); musN.push({ s, g }); }
}
let duckT = 0;
function actMusica(dt){
  if (!AC || AC.state !== 'running') return; const t = AC.currentTime; let o = 0;
  if (musAhora === 'pelea' && musN[1] && P1 && P2){ const v = Math.min(P1.hp/P1.hpMax, P2.hp/P2.hpMax); o = fase === 'pelea' ? 0.35 + (1 - v)*0.65 : 0.15; if (P1.forma || P2.forma || choque) o = 1; if (modo === 'pausa') o = 0; intens = lerp(intens, o, 1 - Math.exp(-1.2*dt)); musN[1].g.gain.setTargetAtTime(intens*0.8, t, 0.1); }
  const sord = modo === 'pausa' ? 520 : lentoT > 0 && lentoK < 0.4 ? 700 : fase === 'ko' && modo === 'pelea' ? 900 : 20000; BUS.musF.frequency.setTargetAtTime(sord, t, sord < 5000 ? 0.04 : 0.25);
  duckT = Math.max(0, duckT - dt); BUS.duck.gain.setTargetAtTime(duckT > 0 ? 0.5 : 1, t, 0.12);
}

// =====================================================================
//  VOCES: síntesis de voz en español del propio dispositivo
// =====================================================================
const VOZ = { boros:{ g:'m', tono:0.55, vel:0.98 }, regente:{ g:'m', tono:0.7, vel:0.94 }, tornado:{ g:'f', tono:1.35, vel:1.14 }, ascua:{ g:'f', tono:0.85, vel:1.06 }, eco:{ g:'m', tono:0.1, vel:0.84 }, narra:{ g:'m', tono:0.45, vel:1.05 } };
let vocesES = [];
function cargaVoces(){ if (!window.speechSynthesis) return; vocesES = speechSynthesis.getVoices().filter((v)=> /^es/i.test(v.lang)); }
if (window.speechSynthesis){ cargaVoces(); try { speechSynthesis.addEventListener('voiceschanged', cargaVoces); } catch(e){} }
const ES_F = /m[oó]nica|paulina|helena|laura|elvira|dalia|sabina|marisol|luc[ií]a|carmen|soledad|ximena|camila|female|mujer|esa-x-sfb|es-es-x-eea|google espa/i, ES_M = /jorge|juan|diego|pablo|[aá]lvaro|carlos|ra[uú]l|enrique|andr[eé]s|gonzalo|male|hombre|es-es-x-eed|es-es-x-eef|es-us-x-esd|es-us-x-esf/i;
const notaVoz = (v)=> (/natural|neural|premium|enhanced|mejorada/i.test(v.name) ? 4 : 0) + (/es[-_](MX|US|419|ES)/i.test(v.lang) ? 1 : 0) + (v.localService ? 0.5 : 0);
function vozPara(g){ if (!vocesES.length) return null; const q = vocesES.filter((v)=> g === 'f' ? ES_F.test(v.name) : ES_M.test(v.name) && !/female/i.test(v.name)); return (q.length ? q : vocesES).slice().sort((a, b)=> notaVoz(b) - notaVoz(a))[0]; }
function habla(quien, txt, urgente){
  if (!window.speechSynthesis || AJ.voz <= 0 || document.hidden) return; const V = VOZ[quien] || VOZ.narra; if (!vocesES.length) cargaVoces(); if (!vocesES.length) return;        // sin voz española se queda en subtítulo
  try { if (urgente) speechSynthesis.cancel(); else if (speechSynthesis.speaking || speechSynthesis.pending) return;
    const u = new SpeechSynthesisUtterance(txt.replace(/\.\.\./g, ', ').replace(/[«»]/g, '')); const v = vozPara(V.g); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES'; const real = v && (V.g === 'f' ? ES_F : ES_M).test(v.name); u.pitch = V.g === 'm' && !real ? V.tono*0.5 : V.tono; u.rate = V.vel; u.volume = AJ.voz/100; duckT = Math.max(duckT, 0.5 + txt.length*0.06); u.onend = ()=>{ duckT = Math.min(duckT, 0.15); }; speechSynthesis.speak(u); } catch(e){}
}
function callaVoz(){ try { speechSynthesis.cancel(); } catch(e){} }
