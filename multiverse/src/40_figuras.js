function rr(g, col, x, y, w, h){ g.fillStyle = col; g.fillRect(x, y, w, h); }
function poli(g, pts){ g.beginPath(); pts.forEach((p, i)=> i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
// =====================================================================
//  PERSONAJES STICKMAN
//  Ángulos medidos desde la vertical hacia abajo; positivo = hacia delante.
// =====================================================================
let ctx = null;                    // lienzo del luchador que se está dibujando
const DIM = { muslo:11, pierna:11.5, torso:18, cuello:2.4, cabeza:6.4, brazo:9.6, antebrazo:9.6 };
const POSE0 = { lean:0.06, cab:0, mF:0.16, rF:0.24, mB:-0.16, rB:0.22, bF:0.75, cF:1.6, bB:0.35, cB:1.8, rot:0, suelo:1, alto:22, hoja:1.15 };
const poseNueva = ()=> Object.assign({}, POSE0);
function mezclaPose(dst, src, k){
  for (const key in POSE0) if (key !== 'suelo' && key !== 'rot') dst[key] = lerp(dst[key], src[key] === undefined ? POSE0[key] : src[key], k);
  dst.suelo = src.suelo === undefined ? 1 : src.suelo;
}
function P(o){ return Object.assign({}, POSE0, o); }

function esqueleto(p, s, an){
  an = an || [0, 0];
  const v = (a, L)=> [Math.sin(a)*L, Math.cos(a)*L];
  const sum = (a, b)=> [a[0] + b[0], a[1] + b[1]];
  const J = {};
  J.cad = [0, 0]; J.iF = [-an[1]*0.55*s, 0]; J.iB = [an[1]*0.75*s, 0];
  J.rF = sum(J.iF, v(p.mF, DIM.muslo*s)); J.pF = sum(J.rF, v(p.mF - p.rF, DIM.pierna*s));
  J.rB = sum(J.iB, v(p.mB, DIM.muslo*s)); J.pB = sum(J.rB, v(p.mB - p.rB, DIM.pierna*s));
  J.cue = [Math.sin(p.lean)*DIM.torso*s, -Math.cos(p.lean)*DIM.torso*s];
  const ah = p.lean + p.cab;
  J.cab = [J.cue[0] + Math.sin(ah)*(DIM.cuello + DIM.cabeza)*s, J.cue[1] - Math.cos(ah)*(DIM.cuello + DIM.cabeza)*s];
  J.hom = [J.cue[0]*0.9, J.cue[1]*0.9];
  J.pecho = [J.cue[0]*0.66, J.cue[1]*0.66];
  { const c = Math.cos(p.lean), q = Math.sin(p.lean); J.hF = [J.hom[0] - an[0]*0.62*s*c, J.hom[1] - an[0]*0.62*s*q]; J.hB = [J.hom[0] + an[0]*0.8*s*c, J.hom[1] + an[0]*0.8*s*q]; }
  J.cF = sum(J.hF, v(p.bF, DIM.brazo*s)); J.mF = sum(J.cF, v(p.bF + p.cF, DIM.antebrazo*s));
  J.cB = sum(J.hB, v(p.bB, DIM.brazo*s)); J.mB = sum(J.cB, v(p.bB + p.cB, DIM.antebrazo*s));
  J.angCab = ah;
  const claves = ['cad', 'rF', 'pF', 'rB', 'pB', 'cue', 'cab', 'hom', 'pecho', 'cF', 'mF', 'cB', 'mB', 'iF', 'iB', 'hF', 'hB'];
  if (p.rot){
    const c = Math.cos(p.rot), sn = Math.sin(p.rot);
    for (const k of claves){ const [x, y] = J[k]; J[k] = [x*c - y*sn, x*sn + y*c]; }
    J.angCab += p.rot;
  }
  let dy;
  if (p.suelo){
    let maxY = -1e9;
    for (const k of claves) if (k !== 'cab') maxY = Math.max(maxY, J[k][1]);
    maxY = Math.max(maxY, J.cab[1] + DIM.cabeza*s);
    dy = -maxY;
  } else dy = -p.alto*s;
  for (const k of claves) J[k][1] += dy;
  return J;
}

const ESTILOS = {
  boros0: { cuerpo:'#25338a', sombra:'#18215e', borde:'#050922', venas:'#66f2ff', grueso:4.8, torso:[6.4, 4.4], aura:null },
  boros1: { cuerpo:'#f1ecf8', sombra:'#cbbfe0', borde:'#3a2b74', venas:'#5b3fc4', grueso:4.9, torso:[6.6, 4.4], aura:'rgba(255,140,230,' },
  regente:{ cuerpo:'#d24a1c', sombra:'#9a3412', borde:'#2e0b03', grueso:4.4, torso:[6, 4.6], piel:'#eab48e' },
  tornado:{ cuerpo:'#1d1d24', sombra:'#121217', borde:'#000000', grueso:3.0, torso:[3.8, 3], piel:'#f4d6c6', aura:'rgba(80,255,170,' }
};
const estiloDe = (f)=> f.pj === 'boros' ? (f.forma ? 'boros1' : 'boros0') : f.pj;

// Tramo de brazo o pierna con volumen: se afina hacia la punta, contorno de tinta y luz lateral.
function trazo(pts, w, col, borde){
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = pts.length - 1, g = (i)=> w*(n < 2 ? 1 : [1.2, 1, 0.84][i] || 0.84);
  const pasa = (extra, c)=>{
    ctx.fillStyle = c;
    for (let i = 0; i < n; i++){
      const a = pts[i], b = pts[i + 1], ra = (g(i) + extra)/2, rb = (g(i + 1) + extra)/2, an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI/2, cx = Math.cos(an), sy = Math.sin(an);
      const m = [lerp(a[0], b[0], 0.38), lerp(a[1], b[1], 0.38)], rm = Math.max(ra, rb)*1.08;      // el músculo, algo más ancho que las articulaciones
      ctx.beginPath(); ctx.moveTo(a[0] + cx*ra, a[1] + sy*ra); ctx.quadraticCurveTo(m[0] + cx*rm*1.12, m[1] + sy*rm*1.12, b[0] + cx*rb, b[1] + sy*rb); ctx.arc(b[0], b[1], rb, an, an + Math.PI, true); ctx.lineTo(b[0] - cx*rb, b[1] - sy*rb);
      ctx.quadraticCurveTo(m[0] - cx*rm*1.12, m[1] - sy*rm*1.12, a[0] - cx*ra, a[1] - sy*ra); ctx.arc(a[0], a[1], ra, an + Math.PI, an, true); ctx.closePath(); ctx.fill();
    }
  };
  if (borde) pasa(2.3, borde);
  pasa(0, col);
  if (borde && borde !== col){
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = w*0.28; ctx.beginPath();
    pts.forEach((p, i)=>{ const x = p[0] + w*0.2, y = p[1] - w*0.16; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  }
}
// Venas en zigzag a lo largo de un tramo (siempre las mismas: semilla fija)
function venas(a, b, semilla, col, w, ancho){
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy/L, ny = dx/L;
  const R = mulberry32(semilla);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  for (let i = 0; i <= 4; i++){
    const t = 0.08 + i*0.21, o = (R() - 0.5)*ancho*1.1;
    const x = a[0] + dx*t + nx*o, y = a[1] + dy*t + ny*o;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    if (i === 2 && R() < 0.7){ ctx.lineTo(x + nx*ancho*0.5 + dx*0.08, y + ny*ancho*0.5 + dy*0.08); ctx.moveTo(x, y); }
  }
  ctx.stroke();
}
function torsoPoli(J, w0, w1){
  const a = J.cad, b = J.hom, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy/L, ny = dx/L;
  return [[a[0] + nx*w1, a[1] + ny*w1], [b[0] + nx*w0, b[1] + ny*w0], [b[0] - nx*w0*0.8, b[1] - ny*w0*0.8], [a[0] - nx*w1, a[1] - ny*w1]];
}

// opts: { fantasma:'#color', alfa, blanco:bool, t }
function dibujaStick(f, x, y, opts){
  opts = opts || {};
  const E = ESTILOS[estiloDe(f)], s = PJ[f.pj].esc*(f.escExtra || 1);
  const J = esqueleto(f.pose, s);
  const fan = opts.fantasma, blanco = opts.blanco;
  const C = (c)=> fan ? fan : blanco ? '#ffffff' : c;
  const B = fan ? null : blanco ? '#ffffff' : E.borde;
  const t = T_JUEGO + (f.semilla || 0);
  const w = E.grueso*s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f.cara, 1);
  if (fan) ctx.globalAlpha = opts.alfa || 0.35;

  // ---- aura (forma final de Boros, Tornado) ----
  const aura = opts.auraClasica && E.aura || (opts.auraClasica && f.forma && f.pj === 'regente' ? 'rgba(255,80,40,' : null);
  if (aura && !fan){
    ctx.globalCompositeOperation = 'lighter';
    const cy = (J.cad[1] + J.cue[1])/2, ka = f.forma && f.pj !== 'boros' ? 1.45 : 1;
    for (let i = 0; i < 3; i++){
      const r = (20 + i*7 + Math.sin(t*9 + i*2)*3)*s*ka;
      ctx.fillStyle = aura + ((0.09 - i*0.02)*(ka > 1 ? 1.6 : 1)) + ')';
      ctx.beginPath(); ctx.ellipse(0, cy, r*0.75, r*1.25, 0, 0, TAU); ctx.fill();
    }
    if (f.pj === 'boros'){
      for (let i = 0; i < 5; i++){
        const a = -Math.PI/2 + (i - 2)*0.5 + Math.sin(t*7 + i)*0.15, L = (26 + Math.sin(t*13 + i*3)*8)*s;
        ctx.fillStyle = 'rgba(255,190,245,0.10)';
        ctx.beginPath(); ctx.moveTo(-6*s, cy + 10*s); ctx.quadraticCurveTo(Math.cos(a)*L*0.6, cy + Math.sin(a)*L*0.6, Math.cos(a)*L, cy - 6*s + Math.sin(a)*L); ctx.quadraticCurveTo(Math.cos(a)*L*0.3, cy, 6*s, cy + 10*s); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- detrás del cuerpo: capa del Regente, melena de Boros ----
  if (f.pj === 'regente') dibujaCapa(J, s, t, C, B, f);
  if (f.pj === 'boros' && f.forma) dibujaMelena(J, s, t, C, B, f);

  if (DIBUJO[f.pj]){ DIBUJO[f.pj](f, J, s, t, C, B, E, w); ctx.restore(); f.J = J; return; }
  const cS = C(E.sombra), cC = C(E.cuerpo);
  // brazo y pierna de atrás
  trazo([J.hom, J.cB, J.mB], w*0.92, f.pj === 'tornado' ? C('#121217') : cS, B);
  if (f.pj === 'regente' && !fan){ trazo([lerpP(J.cB, J.mB, 0.45), J.mB], w*1.15, C('#9aa0a6'), null); }
  const pB = f.pj === 'regente' ? C('#6e6e6a') : f.pj === 'tornado' ? C('#121217') : cS;
  trazo([J.cad, J.rB, J.pB], w*(f.pj === 'tornado' ? 0.85 : 1), pB, B);
  // hombrera de atrás
  if (f.pj === 'boros' && !f.forma) hombrera(lerpP(J.hom, J.cB, 0.1), s, t, C, B, 0.85, -1);

  // torso
  ctx.fillStyle = cC;
  const tp = torsoPoli(J, E.torso[0]*s, E.torso[1]*s);
  if (B){ ctx.strokeStyle = B; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; poli(ctx, tp); ctx.stroke(); }
  poli(ctx, tp); ctx.fill();
  if (f.pj === 'tornado') vestido(J, s, C, B, t);
  if (f.pj === 'regente') faldon(J, s, C, B, t);

  // pierna de delante
  const pF = f.pj === 'regente' ? C('#7a7a76') : f.pj === 'tornado' ? C('#1a1a20') : cC;
  trazo([J.cad, J.rF, J.pF], w*(f.pj === 'tornado' ? 0.85 : 1), pF, B);
  // pies
  if (!fan){
    const pieCol = f.pj === 'regente' ? C('#7e7a74') : f.pj === 'tornado' ? C('#0e0e12') : cC;
    for (const [r, p] of [[J.rB, J.pB], [J.rF, J.pF]]){
      const a = Math.atan2(p[1] - r[1], p[0] - r[0]);
      trazo([p, [p[0] + Math.cos(a - Math.PI/2)*3.6*s, p[1] + Math.sin(a - Math.PI/2)*3.6*s]], w*0.85, pieCol, B);
    }
  }

  // venas del cuerpo
  if (E.venas && !fan && !blanco){
    const vw = f.forma ? 1.5 : 1.2;
    venas(J.cad, J.hom, 11, E.venas, vw, E.torso[1]*s);
    venas(J.hom, J.cB, 21, E.venas, vw, w*0.5); venas(J.cB, J.mB, 22, E.venas, vw, w*0.5);
    venas(J.cad, J.rB, 31, E.venas, vw, w*0.5); venas(J.rB, J.pB, 32, E.venas, vw, w*0.5);
    venas(J.cad, J.rF, 41, E.venas, vw, w*0.5); venas(J.rF, J.pF, 42, E.venas, vw, w*0.5);
  }

  // pecho: ojo de Boros, cuello de piel del Regente
  if (f.pj === 'boros') ojoPecho(J, s, C, B, f, t);
  if (f.pj === 'regente' && !fan){
    ctx.fillStyle = C('#bfc3c8'); ctx.beginPath(); ctx.arc(J.pecho[0] + 1.5*s, J.pecho[1], 2.4*s, 0, TAU); ctx.fill();
    rr(ctx, C('#c9ccd0'), J.cad[0] - 5*s, J.cad[1] - 2*s, 10*s, 3*s);
  }

  // cabeza
  cabeza(f, J, s, t, C, B, E);
  if (f.pj === 'regente' && !fan) cuelloPiel(J, s, C);

  // brazo de delante
  trazo([J.hom, J.cF, J.mF], w, f.pj === 'tornado' ? C('#1a1a20') : cC, B);
  if (E.venas && !fan && !blanco){ venas(J.hom, J.cF, 51, E.venas, f.forma ? 1.5 : 1.2, w*0.5); venas(J.cF, J.mF, 52, E.venas, f.forma ? 1.5 : 1.2, w*0.5); }
  if (f.pj === 'regente' && !fan) trazo([lerpP(J.cF, J.mF, 0.45), J.mF], w*1.15, C('#c8ccd2'), null);
  // puños
  const puno = f.pj === 'tornado' || f.pj === 'regente' ? C(E.piel) : cC;
  for (const m of [J.mB, J.mF]){
    ctx.fillStyle = puno; ctx.beginPath(); ctx.arc(m[0], m[1], (f.pj === 'tornado' ? 1.9 : 3.1)*s, 0, TAU); ctx.fill();
    if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.3; ctx.stroke(); }
  }
  if (f.pj === 'boros' && !f.forma) hombrera(lerpP(J.hom, J.cF, 0.1), s, t, C, B, 1, 1);
  // brillo de carga en el puño (ráfaga, golpe cargado)
  if (f.brilloPuno > 0 && !fan){
    ctx.globalCompositeOperation = 'lighter';
    const col = f.pj === 'tornado' ? 'rgba(90,255,180,' : f.forma ? 'rgba(255,150,235,' : 'rgba(110,240,255,';
    for (let i = 0; i < 3; i++){ ctx.fillStyle = col + (0.25*f.brilloPuno) + ')'; ctx.beginPath(); ctx.arc(J.mF[0], J.mF[1], (5 + i*4)*s*f.brilloPuno, 0, TAU); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  f.J = J;                                   // para colocar rayos y golpes
}
function lerpP(a, b, t){ return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }

function hombrera(p, s, t, C, B, k, lado){
  const r = 5.6*s*k;
  ctx.fillStyle = C('#1b2566');
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill();
  if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.5; ctx.stroke(); }
  // pinchos
  ctx.fillStyle = C('#0f1648');
  for (const a of [-2.3, -1.6, -0.9]){
    const bx = p[0] + Math.cos(a)*r*0.85, by = p[1] + Math.sin(a)*r*0.85;
    ctx.beginPath(); ctx.moveTo(bx + Math.cos(a + 1.4)*1.6*s, by + Math.sin(a + 1.4)*1.6*s); ctx.lineTo(bx + Math.cos(a)*3.4*s, by + Math.sin(a)*3.4*s); ctx.lineTo(bx + Math.cos(a - 1.4)*1.6*s, by + Math.sin(a - 1.4)*1.6*s); ctx.fill();
  }
  ctx.fillStyle = C('#3c4cb8'); ctx.beginPath(); ctx.arc(p[0] - r*0.3, p[1] - r*0.35, r*0.32, 0, TAU); ctx.fill();
  if (!B) return;
  ctx.strokeStyle = '#66f2ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0] - r*0.5, p[1] + r*0.2); ctx.lineTo(p[0], p[1] - r*0.1); ctx.lineTo(p[0] + r*0.4, p[1] + r*0.4); ctx.stroke();
}

function ojoPecho(J, s, C, B, f, t){
  const x = J.pecho[0] + 1.2*s, y = J.pecho[1];
  const r = 2.9*s*(f.cargaPecho ? 1 + f.cargaPecho*0.4 : 1);
  if (f.cargaPecho && !B) return;
  if (f.cargaPecho){
    ctx.globalCompositeOperation = 'lighter';
    const col = f.forma ? 'rgba(255,120,220,' : 'rgba(110,240,255,';
    for (let i = 0; i < 3; i++){ ctx.fillStyle = col + (0.3*f.cargaPecho) + ')'; ctx.beginPath(); ctx.arc(x, y, r*(1.5 + i*1.1 + Math.sin(t*30)*0.2), 0, TAU); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = C('#ffffff'); ctx.beginPath(); ctx.ellipse(x, y, r, r*0.86, 0, 0, TAU); ctx.fill();
  if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.2; ctx.stroke(); }
  if (!B) return;
  ctx.fillStyle = f.forma ? '#c81e3a' : '#ffc42a'; ctx.beginPath(); ctx.arc(x + 0.5*s, y, r*0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#100808'; ctx.beginPath(); ctx.ellipse(x + 0.5*s, y, r*0.18, r*0.5, 0, 0, TAU); ctx.fill();
}

function cabeza(f, J, s, t, C, B, E){
  const [hx, hy] = J.cab, r = DIM.cabeza*s;
  if (f.pj === 'boros'){
    // pelo de pinchos (rosa) o mechones de la forma final (por delante de la melena)
    const pinchos = f.forma ? 7 : 10;
    for (let i = 0; i < pinchos; i++){
      const u = i/(pinchos - 1);
      const a = J.angCab - Math.PI/2 - 1.9 + u*2.5 + Math.sin(t*6 + i)*0.05 + (f.forma ? -0.3 : 0);
      const L = (f.forma ? 9 : 8.5 + (i % 3)*2.6 + (u > 0.3 && u < 0.7 ? 3 : 0))*s;
      const bx = hx + Math.cos(a)*r*0.6, by = hy + Math.sin(a)*r*0.6;
      const ex = hx + Math.cos(a)*(r*0.6 + L), ey = hy + Math.sin(a)*(r*0.6 + L);
      const pa = a + Math.PI/2, bw = 2.6*s;
      ctx.fillStyle = C(f.forma ? '#efe4fa' : '#e98ae6');
      ctx.beginPath(); ctx.moveTo(bx + Math.cos(pa)*bw, by + Math.sin(pa)*bw); ctx.lineTo(ex, ey); ctx.lineTo(bx - Math.cos(pa)*bw, by - Math.sin(pa)*bw); ctx.closePath(); ctx.fill();
      if (B){ ctx.strokeStyle = f.forma ? '#7e66b0' : '#7a2a7a'; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = f.forma ? '#ffffff' : '#ffc8fa'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(lerp(bx, ex, 0.7), lerp(by, ey, 0.7)); ctx.stroke(); }
    }
    ctx.fillStyle = C(E.cuerpo); ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fill();
    if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.4; ctx.stroke(); }
    if (!B) return;
    // oreja puntiaguda
    ctx.fillStyle = E.cuerpo; ctx.beginPath(); ctx.moveTo(hx - r*0.4, hy - r*0.1); ctx.lineTo(hx - r*1.25, hy - r*0.85); ctx.lineTo(hx - r*0.1, hy - r*0.55); ctx.fill(); ctx.strokeStyle = B; ctx.lineWidth = 1; ctx.stroke();
    // único ojo (en la frente en la forma final)
    const ox = hx + r*0.35, oy = hy - (f.forma ? r*0.32 : r*0.05);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ox, oy, r*0.48, r*0.38, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = B; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = f.forma ? '#c81e3a' : '#ffb21e'; ctx.beginPath(); ctx.arc(ox + r*0.12, oy, r*0.28, 0, TAU); ctx.fill();
    ctx.fillStyle = '#100808'; ctx.beginPath(); ctx.ellipse(ox + r*0.12, oy, r*0.08, r*0.24, 0, 0, TAU); ctx.fill();
    if (!f.forma){ ctx.strokeStyle = '#66f2ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx - r*0.2, hy + r*0.75); ctx.lineTo(hx + r*0.2, hy + r*0.35); ctx.lineTo(hx + r*0.75, hy + r*0.55); ctx.stroke(); }
    else { ctx.strokeStyle = '#5b3fc4'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx - r*0.6, hy + r*0.6); ctx.lineTo(hx - r*0.1, hy + r*0.1); ctx.lineTo(hx + r*0.2, hy + r*0.7); ctx.stroke(); }
    return;
  }
  if (f.pj === 'regente'){
    ctx.fillStyle = C(E.piel); ctx.beginPath(); ctx.arc(hx, hy, r*0.92, 0, TAU); ctx.fill();
    if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.3; ctx.stroke(); }
    if (!B) return;
    ctx.fillStyle = '#16120f';                              // pelo corto peinado hacia atrás
    ctx.beginPath(); ctx.arc(hx - r*0.1, hy - r*0.15, r*0.95, Math.PI*1.02, Math.PI*1.95); ctx.lineTo(hx - r*0.9, hy + r*0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#16120f'; ctx.beginPath(); ctx.ellipse(hx + r*0.45, hy + r*0.38, r*0.42, r*0.14, 0.15, 0, TAU); ctx.fill();   // bigote
    rr(ctx, '#16120f', hx + r*0.2, hy - r*0.32, r*0.5, r*0.12);                                                              // ceja
    rr(ctx, '#1a1a1a', hx + r*0.42, hy - r*0.14, r*0.16, r*0.16);                                                             // ojo
    return;
  }
  // Tornado: cara pequeña y una mata de rizos verdes
  const rizos = 12;
  for (let i = 0; i < rizos; i++){
    const a = J.angCab - Math.PI/2 + (i/rizos)*TAU*0.92 - 2.2 + Math.sin(t*3 + i)*0.08;
    const d = r*(0.95 + (i % 3)*0.18), rr2 = r*(0.55 + ((i*7) % 4)*0.08);
    ctx.fillStyle = C(i % 2 ? '#3fd18f' : '#2fb37a');
    ctx.beginPath(); ctx.arc(hx + Math.cos(a)*d - r*0.25, hy + Math.sin(a)*d*0.95 - r*0.1, rr2, 0, TAU); ctx.fill();
    if (B){ ctx.strokeStyle = '#13704a'; ctx.lineWidth = 0.9; ctx.stroke(); }
  }
  ctx.fillStyle = C(E.piel); ctx.beginPath(); ctx.arc(hx + r*0.25, hy + r*0.1, r*0.72, 0, TAU); ctx.fill();
  if (!B) return;
  ctx.fillStyle = '#58e8a8'; for (let i = 0; i < 3; i++){ ctx.beginPath(); ctx.arc(hx + r*(0.1 + i*0.3), hy - r*0.55, r*0.32, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#1a6a4a'; ctx.beginPath(); ctx.ellipse(hx + r*0.65, hy + r*0.05, r*0.14, r*0.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9fffe0'; ctx.fillRect(hx + r*0.6, hy - r*0.05, r*0.08, r*0.08);
}

function dibujaMelena(J, s, t, C, B, f){
  const [hx, hy] = J.cab, r = DIM.cabeza*s;
  const viento = (f.est === 'corre' || f.est === 'salto') ? 0.5 : 0;
  const n = 9;
  for (let capa = 0; capa < 2; capa++){
    ctx.fillStyle = C(capa ? '#ece0f8' : '#bba4dc');
    for (let i = 0; i < n; i++){
      const u = i/(n - 1);
      const a = -Math.PI/2 - 0.6 - u*2.2 + Math.sin(t*5 + i*1.3)*0.08 - viento*0.3;   // hacia arriba y atrás
      const L = (22 + (i % 3)*7 + u*14 - capa*6)*s;
      const caida = u*u*18*s;                                                       // los de atrás caen
      const ex = hx + Math.cos(a)*L - viento*10*s, ey = hy + Math.sin(a)*L*0.75 + caida + 10*s*u;
      const bw = (5 - capa)*s;
      ctx.beginPath();
      ctx.moveTo(hx - bw*0.4, hy - bw);
      ctx.quadraticCurveTo(lerp(hx, ex, 0.5) + Math.sin(t*4 + i)*2*s, lerp(hy, ey, 0.5) - 4*s, ex, ey);
      ctx.quadraticCurveTo(lerp(hx, ex, 0.4), lerp(hy, ey, 0.6) + 3*s, hx, hy + bw);
      ctx.closePath(); ctx.fill();
      if (B && capa === 0){ ctx.strokeStyle = '#7e66b0'; ctx.lineWidth = 0.9; ctx.stroke(); }
    }
  }
}

function dibujaCapa(J, s, t, C, B, f){
  const h = J.hom, sue = Math.max(J.pF[1], J.pB[1]);
  if (f.est === 'vuela'){                                   // volando: la capa ondea detrás, a lo largo del cuerpo
    const pie = lerpP(J.pF, J.pB, 0.5), o1 = Math.sin(t*14)*4*s, o2 = Math.sin(t*14 + 1.6)*5*s;
    const cola = [pie[0] - 10*s, pie[1] - 3*s + o2];
    ctx.fillStyle = C('#a8340f');
    ctx.beginPath(); ctx.moveTo(h[0] + 2*s, h[1] - 2*s);
    ctx.quadraticCurveTo(lerp(h[0], cola[0], 0.5), lerp(h[1], cola[1], 0.5) - 9*s + o1, cola[0], cola[1]);
    ctx.quadraticCurveTo(lerp(h[0], cola[0], 0.6), lerp(h[1], cola[1], 0.6) + 2*s - o1, h[0] - 1*s, h[1] + 4*s);
    ctx.closePath(); ctx.fill();
    if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.4; ctx.stroke(); }
    return;
  }
  const mov = f.est === 'vuela' ? 1.7 : f.est === 'corre' ? 1 : f.est === 'aire' || f.est === 'proy' ? 1.4 : 0.25;
  const ond = Math.sin(t*4)*3*s, largo = (sue - h[1])*0.92;
  const pts = [
    [h[0] + 2*s, h[1] - 1*s],
    [h[0] - 7*s - mov*6*s, h[1] + largo*0.35 + ond*0.3],
    [h[0] - 12*s - mov*18*s + ond, h[1] + largo*(1 - mov*0.25)],
    [h[0] - 3*s - mov*10*s, h[1] + largo*(1 - mov*0.2) + 2*s + ond*0.5],
    [h[0] + 1*s, h[1] + largo*0.5]
  ];
  ctx.fillStyle = C('#a8340f');
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  ctx.quadraticCurveTo(pts[3][0], pts[3][1] + 4*s, pts[3][0], pts[3][1]);
  ctx.quadraticCurveTo(pts[4][0], pts[4][1], pts[0][0], pts[0][1]);
  ctx.fill();
  if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(h[0] - 2*s, h[1] + 4*s); ctx.quadraticCurveTo(pts[1][0] + 3*s, pts[1][1], pts[2][0] + 6*s, pts[2][1] - 4*s); ctx.stroke(); }
}
function faldon(J, s, C, B, t){
  const a = J.cad, k = lerpP(J.rF, J.rB, 0.5), pie = lerpP(J.pF, J.pB, 0.5);
  const fin = lerpP(k, pie, 0.6), ab = 10*s + Math.abs(J.pF[0] - J.pB[0])*0.35;
  const pts = [[a[0] - 4.5*s, a[1] - 1*s], [a[0] + 4.5*s, a[1] - 1*s], [fin[0] + ab*0.6, fin[1]], [fin[0] - ab*0.75, fin[1] + 1*s]];
  ctx.fillStyle = C('#b9b9b4'); poli(ctx, pts); ctx.fill();
  if (B){ ctx.strokeStyle = B; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1;
    for (const u of [0.3, 0.6]){ ctx.beginPath(); ctx.moveTo(lerp(pts[0][0], pts[1][0], u), a[1]); ctx.lineTo(lerp(pts[3][0], pts[2][0], u), fin[1]); ctx.stroke(); } }
  rr(ctx, C('#d8dadc'), a[0] - 5*s, a[1] - 3*s, 10*s, 3*s);
}
function cuelloPiel(J, s, C){
  const c = J.cue;
  ctx.fillStyle = C('#eeeeea');
  for (const [dx, dy, r] of [[-5, 1, 3.6], [-2.5, -1, 3.4], [0.5, -1.5, 3.4], [3.5, 0, 3.2], [-6, 4, 3], [4.5, 3, 2.8], [-1, 2, 3.4]]){
    ctx.beginPath(); ctx.arc(c[0] + dx*s, c[1] + dy*s, r*s, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = C('#c8c8c2');
  for (const [dx, dy] of [[-4, 3], [2, 2], [-1, 0]]){ ctx.beginPath(); ctx.arc(c[0] + dx*s, c[1] + dy*s, 1.2*s, 0, TAU); ctx.fill(); }
}
function vestido(J, s, C, B, t){
  const h = J.hom, a = J.cad, k = lerpP(J.rF, J.rB, 0.5);
  const vuelo = 9*s + Math.sin(t*5)*1.2*s;
  const pts = [[h[0] - 3*s, h[1]], [h[0] + 3*s, h[1]], [a[0] + 5*s, a[1]], [k[0] + vuelo, k[1] + 1*s], [k[0] - vuelo*1.1, k[1] + 2*s], [a[0] - 5*s, a[1]]];
  ctx.fillStyle = C('#1d1d24'); poli(ctx, pts); ctx.fill();
  if (B){ ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(k[0] + vuelo*0.4, k[1]); ctx.stroke(); }
}

// ---------------- poses ----------------
function actualizaPose(f, dt){
  const sp = Math.hypot(f.vx, f.vy);
  f.fase += dt*(f.est === 'corre' ? 15 : 10)*clamp(sp/180, 0.4, 1.4);
  const o = poseObjetivo(f);
  const rapido = ['cargado', 'persigue', 'danza', 'danzaFin', 'luna', 'paso', 'dash', 'golpe', 'rafaga', 'rafagaFin', 'patada2', 'salto'].includes(f.est);
  mezclaPose(f.pose, o, 1 - Math.exp(-(rapido ? 34 : 18)*dt));
  if (f.est !== 'aire') f.pose.rot = lerp(f.pose.rot, o.rot || 0, 1 - Math.exp(-14*dt));
}
function poseObjetivo(f){
  const t = T_JUEGO + f.semilla, ph = f.fase, sn = Math.sin(ph), cs = Math.cos(ph);
  const resp = Math.sin(t*3)*0.03;
  if (ganador === f && libre(f)){                       // pose de victoria
    if (f.pj === 'ascua') return P({ lean:-0.02 + resp, cab:-0.05, mF:0.2, rF:0.1, mB:-0.2, rB:0.1, bF:2.5, cF:0.35, hoja:0.55, bB:0.25, cB:0.5 });
    if (f.pj === 'boros') return P({ lean:-0.05, cab:-0.3, mF:0.25, rF:0.15, mB:-0.25, rB:0.15, bF:2.95 + Math.sin(t*4)*0.05, cF:0.15, bB:0.3, cB:1.1 });
    if (f.pj === 'tornado') return P({ lean:0.0 + resp, mF:0.08, rF:0.25, mB:-0.02, rB:0.35, bF:2.3, cF:0.5, bB:0.8, cB:2.05, cab:-0.2 });
    return P({ lean:-0.05 + resp, cab:-0.2, mF:0.22, rF:0.1, mB:-0.22, rB:0.1, bF:0.85, cF:1.95, bB:0.7, cB:2.05 });
  }
  switch (f.est){
    case 'vuela':
      if (f.pj === 'regente') return P({ suelo:0, alto:21, lean:0.5, cab:-0.3, mF:-0.3, rF:0.2, mB:-0.55, rB:0.35, bF:-0.35, cF:0.25, bB:-0.7, cB:0.2 });
      return P({ suelo:0, alto:18, lean:0.42, cab:-0.15, mF:0.12, rF:0.55, mB:-0.32, rB:0.7, bF:-0.65, cF:0.35, bB:-0.95, cB:0.3 });
    case 'quieto': case 'intro':
      if (f.pj === 'ascua') return P({ lean:0.16 + resp, cab:-0.08, mF:0.42, rF:0.5, mB:-0.42, rB:0.35, bF:-0.35, cF:0.75, hoja:2.0, bB:0.55, cB:1.7 });
      if (f.pj === 'tornado') return P({ lean:0.02 + resp, mF:0.08, rF:0.25, mB:-0.02, rB:0.35, bF:0.95, cF:1.95, bB:0.8, cB:2.05, cab:-0.05 });
      if (f.pj === 'regente') return P({ lean:0.0 + resp, mF:0.22, rF:0.1, mB:-0.22, rB:0.1, bF:0.85, cF:1.95, bB:0.7, cB:2.05, cab:-0.08 });
      if (f.forma) return P({ lean:0.02 + resp, mF:0.2, rF:0.15, mB:-0.22, rB:0.15, bF:0.25, cF:0.45, bB:0.12, cB:0.4, cab:-0.1 });
      return P({ lean:0.1 + resp, mF:0.22, rF:0.35, mB:-0.24, rB:0.3, bF:0.8, cF:1.75, bB:0.45, cB:1.95 });
    case 'anda':
      return P({ lean:0.14, mF:0.5*sn, rF:0.2 + 0.6*Math.max(0, cs), mB:-0.5*sn, rB:0.2 + 0.6*Math.max(0, -cs),
                 bF:0.7 - 0.35*sn, cF:1.6, bB:0.4 + 0.35*sn, cB:1.8 });
    case 'corre':
      if (f.pj === 'ascua') return P({ lean:0.72, mF:1.05*sn + 0.25, rF:0.3 + 1.35*Math.max(0, cs), mB:-1.05*sn + 0.25, rB:0.3 + 1.35*Math.max(0, -cs), bF:-0.95 + 0.1*sn, cF:0.25, hoja:0.5, bB:-1.1 - 0.1*sn, cB:0.3, cab:-0.5 });
      return P({ lean:0.48, mF:1.0*sn + 0.2, rF:0.3 + 1.3*Math.max(0, cs), mB:-1.0*sn + 0.2, rB:0.3 + 1.3*Math.max(0, -cs),
                 bF:0.3 - 1.0*sn, cF:1.7, bB:0.3 + 1.0*sn, cB:1.7, cab:-0.25 });
    case 'bloquea':
      if (f.pj === 'ascua') return P({ lean:-0.08, mF:0.36, rF:0.6, mB:-0.4, rB:0.5, bF:1.15, cF:0.9, hoja:1.2, bB:1.25, cB:1.2, cab:0.12 });
      return P({ lean:-0.06, mF:0.3, rF:0.55, mB:-0.32, rB:0.45, bF:1.25, cF:1.95, bB:1.05, cB:2.1, cab:0.18 });
    case 'golpe': {
      const G = golpesDe(f)[f.combo], u = f.estT/G.dur;
      const ext = u < 0.36 ? u/0.36 : Math.max(0, 1 - (u - 0.36)/0.64);
      if (f.pj === 'ascua') return poseTajo(f, u);
      if (f.combo === 1) return P({ lean:0.18*ext, mF:0.35, rF:0.35, mB:-0.35, rB:0.3, bF:0.5 - 0.3*ext, cF:1.9, bB:lerp(0.45, 1.58, ext), cB:lerp(1.9, 0.12, ext) });
      if (f.combo === 2){                                  // gancho ascendente
        const e2 = u < 0.4 ? suave(0, 0.4, u) : Math.max(0, 1 - (u - 0.4)/0.6);
        return P({ lean:lerp(0.35, -0.16, e2), cab:-0.2*e2, mF:0.42, rF:lerp(0.8, 0.2, e2), mB:-0.4, rB:lerp(0.7, 0.2, e2), bF:0.4, cF:1.9, bB:lerp(0.2, 2.35, e2), cB:lerp(0.9, 0.5, e2) });
      }
      if (f.combo === 3){
        if (u < 0.35) return P({ lean:-0.12, mF:0.25, rF:0.4, mB:-0.3, rB:0.35, bF:-0.6, cF:1.3, bB:0.7, cB:1.9 });
        const e2 = u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6)/0.4);
        return P({ lean:0.5*e2, mF:0.75*e2 + 0.1, rF:0.25, mB:-0.6*e2 - 0.1, rB:0.2, bF:lerp(0.8, 1.62, e2), cF:lerp(1.7, 0.02, e2), bB:0.3, cB:1.9 });
      }
      return P({ lean:0.12 + 0.16*ext, mF:0.35, rF:0.3, mB:-0.35, rB:0.3, bF:lerp(0.8, 1.6, ext), cF:lerp(1.7, 0.05, ext), bB:0.45, cB:1.95 });
    }
    case 'rafaga': {
      const k = Math.floor(f.estT/0.062) % 2, j = Math.sin(f.estT*90)*0.15;
      return k ? P({ lean:0.32, mF:0.55, rF:0.4, mB:-0.55, rB:0.3, bF:1.55 + j, cF:0.08, bB:0.6, cB:1.8 })
               : P({ lean:0.32, mF:0.55, rF:0.4, mB:-0.55, rB:0.3, bF:0.6, cF:1.8, bB:1.5 - j, cB:0.1 });
    }
    case 'rafagaFin':
      if (f.pj === 'regente'){                         // martillazo con los dos puños
        if (f.estT < 0.26) return P({ lean:-0.2, cab:-0.2, mF:0.4, rF:0.4, mB:-0.4, rB:0.4, bF:2.85, cF:0.3, bB:2.7, cB:0.35 });
        return P({ lean:0.65, cab:0.3, mF:0.7, rF:0.9, mB:-0.6, rB:0.8, bF:1.0, cF:0.05, bB:0.9, cB:0.08 });
      }
      if (f.estT < 0.24) return P({ lean:-0.18, mF:0.45, rF:0.5, mB:-0.4, rB:0.4, bF:-0.85, cF:0.9, bB:0.9, cB:1.8, cab:0.1 });
      return P({ lean:0.55, mF:0.85, rF:0.2, mB:-0.75, rB:0.15, bF:1.66, cF:0, bB:0.1, cB:1.4 });
    case 'rayo': {
      const R = f.forma ? RAYO_F : RAYO;
      if (f.estT < R.carga) return P({ lean:-0.18, cab:-0.15, mF:0.4, rF:0.5, mB:-0.4, rB:0.4, bF:-0.5, cF:1.2, bB:-0.7, cB:1.0 });
      return P({ lean:-0.38, cab:-0.25, mF:0.45, rF:0.35, mB:-0.5, rB:0.3, bF:-0.8, cF:0.4, bB:-1.0, cB:0.3 });
    }
    case 'salto':
      return P({ suelo:0, alto:16, lean:-0.35, mF:1.45, rF:0.05, mB:-0.35, rB:1.5, bF:-0.6, cF:0.6, bB:-1.0, cB:0.5, cab:0.1 });
    case 'patada2':
      if (f.estT < 0.16) return P({ suelo:0, alto:16, lean:-0.15, mF:1.1, rF:1.7, mB:-0.3, rB:0.6, bF:0.4, cF:1.4, bB:-0.6, cB:0.8 });
      return P({ suelo:0, alto:16, lean:-0.65, mF:1.85, rF:0, mB:-0.2, rB:0.5, bF:-0.9, cF:0.4, bB:0.5, cB:0.9 });
    case 'aterriza':
      return P({ lean:0.42, mF:0.75, rF:1.5, mB:-0.55, rB:1.3, bF:0.25, cF:0.5, bB:-0.4, cB:0.6 });
    case 'transforma':
      if (f.estT < 0.95) return P({ lean:0.38 + Math.sin(t*60)*0.03, mF:0.45, rF:0.65, mB:-0.45, rB:0.6, bF:0.2, cF:0.25, bB:0.1, cB:0.3, cab:0.2 });
      return P({ lean:-0.22, cab:-0.35, mF:0.4, rF:0.2, mB:-0.45, rB:0.2, bF:2.55, cF:0.25, bB:2.35, cB:0.3 });
    case 'canon':
      if (f.estT < CANON.carga) return P({ lean:0.12, mF:0.55, rF:0.45, mB:-0.6, rB:0.35, bF:1.3, cF:0.55, bB:1.2, cB:0.65 });
      return P({ lean:0.26, mF:0.6, rF:0.35, mB:-0.7, rB:0.25, bF:1.57, cF:0.02, bB:1.5, cB:0.05 });
    case 'dano':
      if (f.golpeAlto) return P({ lean:0.42, cab:0.35, mF:0.28, rF:0.6, mB:-0.34, rB:0.6, bF:0.55, cF:0.9, bB:0.35, cB:1.0 });
      return P({ lean:-0.38, cab:-0.32, mF:0.3, rF:0.5, mB:-0.32, rB:0.45, bF:-0.35, cF:0.8, bB:-0.65, cB:0.6 });
    case 'aire':
      return P({ suelo:0, alto:20, lean:-0.3, cab:-0.3, mF:0.65, rF:0.5, mB:-0.3, rB:0.85, bF:-1.2, cF:0.3, bB:-1.75, cB:0.4 });
    case 'proy':
      return P({ suelo:0, alto:20, rot:-1.3, lean:-0.2, cab:-0.4, mF:0.5, rF:0.3, mB:0.2, rB:0.6, bF:-1.6, cF:0.2, bB:-2.0, cB:0.3 });
    case 'suelo': case 'ko':
      return P({ rot:-1.5, lean:0, cab:-0.1, mF:0.18, rF:0.3, mB:-0.08, rB:0.2, bF:-0.35, cF:0.25, bB:0.25, cB:0.35 });
    case 'levanta':
      return P({ rot:-0.2, lean:0.4, mF:0.6, rF:1.2, mB:-0.4, rB:1.0, bF:0.3, cF:0.6, bB:0.1, cB:0.5 });
  }
  return POSE_EXTRA[f.est] ? POSE_EXTRA[f.est](f, t) : P({});
}

const POSE_EXTRA = {
  embestida: ()=> P({ suelo:0, alto:16, lean:1.3, cab:-0.6, mF:-1.2, rF:0.05, mB:-1.35, rB:0.2, bF:1.9, cF:0.02, bB:1.75, cB:0.05 }),
  agarre: (f)=> f.fase2 === 'va' ? P({ suelo:0, alto:16, lean:1.1, cab:-0.5, mF:-1.0, rF:0.1, mB:-1.2, rB:0.3, bF:1.7, cF:0.2, bB:1.5, cB:0.3 })
             : f.fase2 === 'sube' ? P({ suelo:0, alto:18, lean:-0.1, cab:-0.4, mF:0.2, rF:0.4, mB:-0.2, rB:0.6, bF:2.75, cF:0.15, bB:2.6, cB:0.2 })
             : P({ suelo:0, alto:18, lean:0.6, cab:0.2, mF:0.5, rF:0.3, mB:-0.4, rB:0.5, bF:1.1, cF:0.1, bB:1.0, cB:0.2 }),
  meteoro: (f)=> f.fase2 === 'cae' ? P({ suelo:0, alto:18, lean:0.2, cab:0.5, mF:-0.1, rF:0.1, mB:0.1, rB:0.2, bF:0.1, cF:0.05, bB:0.15, cB:0.05 })
             : P({ suelo:0, alto:18, lean:-0.1, cab:-0.5, mF:-0.1, rF:0.1, mB:0.1, rB:0.15, bF:2.95, cF:0.05, bB:0.3, cB:0.2 }),
  psiLevanta: ()=> P({ lean:-0.1, cab:-0.2, mF:0.1, rF:0.3, mB:-0.1, rB:0.4, bF:2.4, cF:0.4, bB:2.2, cB:0.4 }),
  presa: ()=> P({ lean:0.05, mF:0.2, rF:0.3, mB:-0.2, rB:0.4, bF:1.6, cF:0.02, bB:0.7, cB:1.6 }),
  invoca: (f, t)=> P({ lean:-0.1, cab:-0.25, mF:0.1, rF:0.3, mB:-0.1, rB:0.4, bF:2.6 + Math.sin(t*12)*0.2, cF:0.3, bB:2.4 - Math.sin(t*12)*0.2, cB:0.3 }),
  arranca: (f, t)=> P({ lean:-0.15, cab:-0.35, mF:0.15, rF:0.3, mB:-0.15, rB:0.3, bF:2.9 + Math.sin(t*30)*0.04, cF:0.1, bB:2.8, cB:0.1 })
};

// ---------- poses de los movimientos nuevos (valen para cualquier luchador) ----------
function poseTajo(f, u){
  const e = suave(0.05, 0.38, u), v = Math.max(0, 1 - Math.max(0, u - 0.55)/0.45), k = e*v;
  if (f.combo === 1) return P({ lean:0.24*k + 0.08, mF:0.5, rF:0.45, mB:-0.5, rB:0.3, bF:lerp(2.2, 0.55, e), cF:lerp(0.9, 0.2, e), hoja:lerp(1.2, 0.05, e), bB:-0.5, cB:0.9 });
  if (f.combo === 2) return P({ lean:0.3*k, mF:0.62, rF:0.4, mB:-0.6, rB:0.25, bF:lerp(-0.9, 1.75, e), cF:lerp(0.7, 0.1, e), hoja:lerp(0.7, 0.05, e), bB:-0.7*k, cB:0.8 });
  if (f.combo === 3) return P({ lean:lerp(-0.25, 0.5, e)*v, cab:-0.1, mF:0.85*k + 0.2, rF:0.4, mB:-0.75*k - 0.1, rB:0.2, bF:lerp(3.1, 0.75, e), cF:lerp(0.6, 0.1, e), hoja:lerp(0.9, 0, e), bB:lerp(2.8, 0.5, e), cB:0.5 });
  return P({ lean:0.2*k + 0.05, mF:0.48, rF:0.42, mB:-0.46, rB:0.3, bF:lerp(-0.7, 1.95, e), cF:lerp(0.9, 0.1, e), hoja:lerp(1.1, 0.05, e), bB:-0.3, cB:1.2 });
}
Object.assign(POSE_EXTRA, {
  dash: (f)=>{ const ad = Math.cos(f.dashA)*f.cara; return ad > -0.1 ? P({ lean:0.75, cab:-0.4, mF:0.95, rF:1.2, mB:-0.95, rB:0.45, bF:-0.7, cF:0.6, bB:-1.0, cB:0.5, hoja:0.8 }) : P({ lean:-0.3, cab:0.25, mF:0.75, rF:0.5, mB:-0.3, rB:0.95, bF:1.1, cF:1.3, bB:0.8, cB:1.4 }); },
  cargado: (f)=>{ if (!f.hecho){ const j = Math.sin(f.estT*70)*0.025*f.carga; return f.pj === 'ascua' ? P({ lean:0.3 + j, mF:0.7, rF:0.8, mB:-0.65, rB:0.35, bF:-1.2 + j, cF:0.35, hoja:0.3, bB:1.3, cB:0.5 }) : P({ lean:-0.16 + j, cab:0.06, mF:0.5, rF:0.6, mB:-0.5, rB:0.45, bF:-1.05 + j, cF:1.5, bB:1.15, cB:0.9 }); }
    return f.pj === 'ascua' ? P({ lean:0.6, mF:1.0, rF:0.3, mB:-0.9, rB:0.15, bF:1.7, cF:0.05, hoja:0.05, bB:-0.8, cB:0.4 }) : P({ lean:0.62, cab:-0.15, mF:0.95, rF:0.25, mB:-0.85, rB:0.12, bF:1.68, cF:0, bB:-0.5, cB:1.2 }); },
  persigue: (f)=> !f.hecho ? P({ suelo:0, alto:14, lean:-0.25, mF:0.9, rF:1.5, mB:-0.1, rB:1.1, bF:2.7, cF:0.7, bB:2.5, cB:0.8, hoja:0.9 }) : f.persN >= 3 ? P({ suelo:0, alto:14, lean:0.75, cab:0.2, mF:0.5, rF:0.9, mB:-0.5, rB:1.0, bF:0.95, cF:0.05, bB:0.85, cB:0.1, hoja:0.05 }) : P({ suelo:0, alto:14, lean:-0.35, mF:1.75, rF:0.05, mB:-0.1, rB:1.1, bF:-0.6, cF:0.7, bB:0.5, cB:1.2, hoja:0.6 }),
  estallido: ()=> P({ lean:-0.12, cab:-0.4, mF:0.4, rF:0.3, mB:-0.4, rB:0.3, bF:1.75, cF:0.15, bB:-1.75, cB:-0.1 }),
  choque: (f, t)=> P({ lean:0.24 + Math.sin(t*50)*0.02, mF:0.7, rF:0.5, mB:-0.75, rB:0.2, bF:1.55, cF:0.06, bB:1.45, cB:0.1 }),
  danza: (f)=> f.dzI % 2 ? P({ lean:0.65, cab:-0.3, mF:1.0, rF:0.5, mB:-0.9, rB:0.4, bF:1.75, cF:0.05, hoja:0.05, bB:-0.9, cB:0.3 }) : P({ lean:0.5, cab:-0.25, mF:0.85, rF:0.9, mB:-0.8, rB:0.6, bF:-0.6, cF:0.3, hoja:0.1, bB:0.9, cB:0.7 }),
  danzaFin: (f)=> f.estT < 0.13 ? P({ lean:0.4, mF:0.8, rF:1.2, mB:-0.6, rB:1.0, bF:-0.9, cF:0.4, hoja:0.5, bB:0.7, cB:1.2 }) : P({ lean:-0.15, cab:-0.25, mF:0.55, rF:0.1, mB:-0.5, rB:0.15, bF:2.5, cF:0.1, hoja:0.05, bB:-0.6, cB:0.5 }),
  luna: (f)=> f.estT < 0.2 ? P({ lean:0.3, mF:0.6, rF:0.7, mB:-0.6, rB:0.4, bF:-1.1, cF:0.3, hoja:0.2, bB:1.1, cB:0.6 }) : P({ lean:0.35, mF:0.8, rF:0.3, mB:-0.7, rB:0.2, bF:1.65, cF:0.05, hoja:0.05, bB:-0.9, cB:0.4 }),
  paso: (f)=> f.estT < 0.1 ? P({ lean:0.3, mF:0.7, rF:1.0, mB:-0.5, rB:0.9, bF:2.9, cF:0.6, hoja:0.7, bB:2.6, cB:0.7 }) : P({ lean:0.55, mF:0.95, rF:0.35, mB:-0.8, rB:0.2, bF:0.95, cF:0.05, hoja:0.05, bB:-0.5, cB:0.6 }),
  eclipse: (f, t)=> f.estT < 0.55 ? P({ lean:0.05, cab:0.1, mF:0.3, rF:0.2, mB:-0.3, rB:0.2, bF:1.5, cF:1.25, hoja:0.2, bB:1.3, cB:1.4 }) : f.hecho ? P({ lean:0.25, cab:0.15, mF:0.95, rF:1.5, mB:-0.6, rB:1.3, bF:0.5, cF:0.4, hoja:2.4, bB:0.8, cB:1.2 }) : P({ suelo:0, alto:14, lean:0.5*Math.sin(t*60), mF:0.9, rF:0.8, mB:-0.8, rB:0.7, bF:1.6 + Math.sin(t*90), cF:0.1, hoja:0.1, bB:-0.9, cB:0.4 })
});
