// =====================================================================
//  EFECTOS: partículas en GPU, haces, estelas, marcas del suelo y luces
// =====================================================================
let fx = [];
const FX_MAX = 1100;
function fxPush(o){ if (fx.length < FX_MAX*CAL.fx) fx.push(o); return o; }
const memCol = {};
// acepta '#rrggbb', 'rgba(r,g,b,' o 'rgba(r,g,b,a)' → [r,g,b] lineal
function col3(c){
  if (Array.isArray(c)) return c;
  let v = memCol[c]; if (v) return v;
  if (c[0] === '#') v = hexRgb(c); else { const m = c.match(/[\d.]+/g); v = [m[0]/255, m[1]/255, m[2]/255]; }
  return (memCol[c] = v.map((x)=> x*x));
}
const nfx = (n)=> Math.max(1, Math.round(n*CAL.fx));
function fxChispas(x, y, z, n, col, vel, ang, abre){
  n = nfx(n*1.3); const c = col3(col || '#fff2a0');
  for (let i = 0; i < n; i++){
    const a = ang === undefined ? Math.random()*TAU : ang + (Math.random() - 0.5)*(abre || 1.2), v = rand(0.3, 1)*(vel || 420), w = rand(0.2, 0.5);
    fxPush({ t:'chispa', x, y, z, vx:Math.cos(a)*v, vy:Math.sin(a)*v, vz:rand(-0.15, 0.9)*v*0.7, vida:w, v0:w, c, s:rand(1.1, 2.3) });
  }
}
function fxPolvo(x, y, r, base, vida){ const v = (vida || 1)*rand(0.9, 1.4); fxPush({ t:'polvo', x:x + rand(-6, 6), y:y + rand(-4, 4), z:rand(2, r*0.5), r:r*0.5, r1:r*1.35, vida:v, v0:v, c:base ? col3(base) : [0.44, 0.38, 0.32], vx:rand(-30, 30), vy:rand(-22, 22), vz:rand(6, 30), rot:Math.random()*TAU, a:0.5 }); }
function fxHumo(x, y, z, r, c, vida, vz){ fxPush({ t:'polvo', x, y, z, r:r*0.4, r1:r*1.5, vida, v0:vida, c:c || [0.05, 0.05, 0.055], vx:rand(-14, 14), vy:rand(-10, 10), vz:vz || 46, rot:Math.random()*TAU, a:0.7 }); }
function fxEscombro(x, y, z, col, k){
  const a = Math.random()*TAU, v = rand(60, 260)*(k || 1), w = rand(1.2, 2.4);
  fxPush({ t:'escombro', x, y, z:Math.max(z, 2), vx:Math.cos(a)*v, vy:Math.sin(a)*v, vz:rand(140, 460)*(k || 1), s:rand(2.4, 7.5), c:col3(col), rot:Math.random()*TAU, inc:Math.random()*TAU, vr:rand(-12, 12), vida:w, v0:w });
}
function fxAnillo(x, y, r0, r1, vida, col, ancho, z){ fxPush({ t:'anillo', x, y, z:z || 0, r0, r1, vida, v0:vida, c:col3(col), ancho:ancho || 4 }); }
function fxFuego(x, y, z, vx, vy, vz, s){ if (!(s > 0.5) || Math.random() > CAL.fx + 0.2) return; const w = rand(0.35, 0.75); fxPush({ t:'fuego', x, y, z, vx, vy, vz, s, vida:w, v0:0.75, rot:Math.random()*TAU }); }
function fxViento(x, y, z, a, col){ fxPush({ t:'viento', x:x + rand(-16, 16), y:y + rand(-8, 8), z:z + rand(4, 46), a, vida:0.26, v0:0.26, L:rand(26, 64), c:col3(col + '1)') }); }
function fxDestello(x, y, z, tam, col, vida){ fxPush({ t:'destello', x, y, z, tam:tam*1.5, c:col3(col || '#ffffff'), vida:vida || 0.16, v0:vida || 0.16, rot:Math.random()*TAU }); luz(x, y, z + 12, tam*6, col3(col || '#ffffff'), 5, (vida || 0.16)*1.4); }
function fxTajo(x, y, z, r, a, inc, col, vida, inv){ fxPush({ t:'tajo', x, y, z, r, a, inc, c:col3(col), vida:vida || 0.2, v0:vida || 0.2, inv:inv ? -1 : 1 }); }
function fxPuno(x, y, z, a, col){ fxPush({ t:'puno', x, y, z, a, c:col3(col), vida:0.15, v0:0.15 }); }
function fxHoja(x, y, z){ fxPush({ t:'escombro', x, y, z, vx:rand(-120, 120), vy:rand(-90, 90), vz:rand(60, 240), s:rand(2, 4.5), c: Math.random() < 0.5 ? [0.05, 0.19, 0.03] : [0.1, 0.32, 0.06], rot:0, inc:0, vr:rand(-8, 8), vida:1.4, v0:1.4, g:0.35 }); }
function fxConverge(cx, cy, cz, col, n, radio){ n = nfx(n); const c = col3(col); for (let i = 0; i < n; i++){ const a = Math.random()*TAU, b = rand(-0.5, 1), r = rand(radio*0.5, radio), w = rand(0.25, 0.5); fxPush({ t:'converge', x:cx + Math.cos(a)*r, y:cy + Math.sin(a)*r, z:Math.max(2, cz + b*r*0.6), tx:cx, ty:cy, tz:cz, vida:w, v0:w, c }); } }
function fxSube(x, y, col, n, z){ const c = col3(col); for (let i = 0; i < n; i++) fxPush({ t:'sube', x:x + rand(-18, 18), y:y + rand(-10, 10), z:(z || 0) + rand(0, 50), vz:rand(60, 200), vida:rand(0.4, 0.9), v0:0.9, c, s:rand(1.2, 2.6) }); }
function fxRayito(x, y, z, x2, y2, z2, col, w){ fxPush({ t:'rayito', x, y, z, x2, y2, z2, c:col3(col), w:w || 3, vida:0.13, v0:0.13, sem:Math.random()*99 }); }
// números de daño: en HTML, nítidos y animados por CSS
const numeros = []; let numI = 0;
function fxNumero(x, y, z, txt, col, grande){
  if (AJ.numeros === 'no' && typeof txt === 'number') return;
  if (!numeros.length) for (let i = 0; i < 18; i++){ const d = document.createElement('div'); d.className = 'num'; $('capaNum').appendChild(d); numeros.push({ d, x:0, y:0, z:0, t:0 }); }
  const n = numeros[numI++ % numeros.length]; n.x = x + rand(-12, 12); n.y = y; n.z = z; n.t = 0.85; n.d.textContent = txt; n.d.style.color = col || '#fff';
  n.d.className = 'num' + (grande ? ' g' : '') + (typeof txt === 'string' && txt.length > 4 ? ' txt' : ''); void n.d.offsetWidth; n.d.classList.add('ver');
}
function actNumeros(dt){ for (const n of numeros){ if (n.t <= 0) continue; n.t -= dt; if (n.t <= 0){ n.d.classList.remove('ver'); continue; } const p = aPantalla(n.x, n.y, n.z + (0.85 - n.t)*34); n.d.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; } }

// ---------- luces dinámicas ----------
let lucesD = [];
function luz(x, y, z, r, c, k, vida){ if (lucesD.length < 30) lucesD.push({ x, y, z, r, c, k, vida:vida || 0.2, v0:vida || 0.2 }); }
let lucesF = [];                                       // las de este fotograma (auras, haces)
function luzF(x, y, z, r, c, k){ lucesF.push({ x, y, z, r, c, k }); }

// ---------- marcas en el suelo ----------
function marca(tipo, o){
  o.tipo = tipo; o.t0 = T_JUEGO; o.vida = (o.vida || 30)*1.6; o.rot = Math.random()*TAU; o.v = (Math.random()*4) | 0;
  if (marcas.length > 70) marcas.shift();
  marcas.push(o); return o;
}
function creaTexGrietas(){                              // atlas 2×2 de grietas + cráter en el canal azul
  const N = 512, [c, g] = lienzo(N*2, N*2); g.fillStyle = '#000'; g.fillRect(0, 0, N*2, N*2);
  for (let q = 0; q < 4; q++){
    const R = mulberry32(100 + q); g.save(); g.beginPath(); g.rect((q % 2)*N, (q >> 1)*N, N, N); g.clip(); g.translate((q % 2)*N + N/2, (q >> 1)*N + N/2);
    const rama = (x, y, a, L, w, p)=>{ let s = 0; while (s < L){ const d = 8 + R()*13, x2 = x + Math.cos(a)*d, y2 = y + Math.sin(a)*d, k = 1 - s/L; g.strokeStyle = 'rgba(255,' + ((120 + 135*k) | 0) + ',0,1)'; g.lineWidth = Math.max(0.8, w*k); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); x = x2; y = y2; s += d; a += (R() - 0.5)*0.85; if (p < 3 && R() < 0.22) rama(x, y, a + (R() < 0.5 ? -1 : 1)*(0.5 + R()*0.7), (L - s)*0.6, w*k*0.7, p + 1); } };
    g.globalCompositeOperation = 'lighten'; g.lineCap = 'round'; const n = 9 + q; for (let i = 0; i < n; i++) rama(0, 0, i/n*TAU + R()*0.5, N*(0.3 + R()*0.17), 9, 0);
    for (let k = 1; k < 4; k++) for (let i = 0; i < n; i++) if (R() < 0.6){ const r = k*N*0.1, a = i/n*TAU; rama(Math.cos(a)*r, Math.sin(a)*r, a + Math.PI/2, r*0.7, 3.4, 3); }
    g.restore();
  }
  return textura({ lienzo:c, mip:true, min:gl.LINEAR_MIPMAP_LINEAR });
}

function actualizaFx(dt){
  for (let i = fx.length - 1; i >= 0; i--){
    const p = fx[i]; p.vida -= dt;
    if (p.vida <= 0){ fx[i] = fx[fx.length - 1]; fx.pop(); continue; }
    switch (p.t){
      case 'chispa': { p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; p.vz -= 900*dt; const k = Math.exp(-3.6*dt); p.vx *= k; p.vy *= k; if (p.z < 1){ p.z = 1; p.vz *= -0.4; } break; }
      case 'polvo': { p.r = lerp(p.r, p.r1, 1 - Math.exp(-2.6*dt)); p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; const k = Math.exp(-1.2*dt); p.vx *= k; p.vy *= k; p.vz *= k; p.rot += dt*0.4; break; }
      case 'escombro': p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; p.vz -= 1100*(p.g || 1)*dt; p.rot += p.vr*dt; p.inc += p.vr*dt*0.8; if (p.z < p.s*0.4){ p.z = p.s*0.4; p.vz = -p.vz*0.3; p.vx *= 0.6; p.vy *= 0.6; p.vr *= 0.5; } break;
      case 'converge': { const k = 1 - Math.exp(-9*dt*(2 - p.vida/p.v0)); p.x = lerp(p.x, p.tx, k); p.y = lerp(p.y, p.ty, k); p.z = lerp(p.z, p.tz, k); break; }
      case 'sube': p.z += p.vz*dt; break;
      case 'fuego': { p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; const k = Math.exp(-3.4*dt); p.vx *= k; p.vy *= k; p.vz *= Math.exp(-1.6*dt); if (p.z < 0) p.z = 0; if (p.vida < 0.12 && p.s > 9 && Math.random() < 0.05) fxHumo(p.x, p.y, p.z + 6, p.s*1.6, null, 0.9); break; }
    }
  }
  for (let i = lucesD.length - 1; i >= 0; i--){ lucesD[i].vida -= dt; if (lucesD[i].vida <= 0) lucesD.splice(i, 1); }
  for (let i = marcas.length - 1; i >= 0; i--) if (T_JUEGO - marcas[i].t0 > marcas[i].vida) marcas.splice(i, 1);
}

// ---------- lote de partículas ----------
// instancia: pos3 tipo | eje3 rot | tam2 alfaAditiva u | rgba
const LOTE = { n:0, cap:2600, d:null };
function creaFxGL(){
  LOTE.d = new Float32Array(LOTE.cap*16); LOTE.vao = gl.createVertexArray(); LOTE.ib = gl.createBuffer();
  gl.bindVertexArray(LOTE.vao); gl.bindBuffer(gl.ARRAY_BUFFER, LOTE.ib); gl.bufferData(gl.ARRAY_BUFFER, LOTE.d.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i*16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  // modos (tipo/100): 0 mira a cámara · 1 tumbado en el suelo · 2 estirado a lo largo de un eje · 3 plano con eje propio
  PR.fx = programa(G_COMUN + `in vec4 aA; in vec4 aB; in vec4 aD; in vec4 aE; uniform vec3 uDer; uniform vec3 uArr; out vec2 q; out vec4 c; flat out int t; out float add; out float u; out vec3 wp; out float asp;
    void main(){ int k = int(aA.w + 0.5), m = k/100; t = k - m*100; q = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.0 - 1.0; float s = sin(aB.w), co = cos(aB.w); vec2 r = vec2(q.x*co - q.y*s, q.x*s + q.y*co); vec3 p = aA.xyz; asp = aD.x/max(aD.y, 0.001);
      if (m == 0) p += uDer*r.x*aD.x + uArr*r.y*aD.y;
      else if (m == 1) p += vec3(r.x*aD.x, r.y*aD.y, 0.0);
      else if (m == 2){ vec3 e = aB.xyz; vec3 n = normalize(cross(e, uCam - p)); p += e*q.x*aD.x + n*q.y*aD.y; }
      else { vec3 e = normalize(aB.xyz); vec3 l = normalize(cross(e, vec3(0,0,1)) + vec3(1e-4)); vec3 h = cross(l, e); p += (e*co + h*s)*0.0 + l*(q.x*co - q.y*s)*aD.x + h*(q.x*s + q.y*co)*aD.y; }
      wp = p; c = aE; add = aD.z; u = aD.w; gl_Position = uVP*vec4(p, 1.0); if (m == 0 && t < 3) gl_Position.z -= 0.0006*gl_Position.w; }`, G_COMUN + `
    in vec2 q; in vec4 c; flat in int t; in float add; in float u; in vec3 wp; in float asp; out vec4 o;
    void main(){ float l = length(q), a = 0.0; vec3 k = c.rgb; float A = add;
      if (t == 0){ a = exp(-l*l*4.2)*smoothstep(1.0, 0.75, l); }                                   // brillo
      else if (t == 1){ float n = texture(uRui, q*0.22 + u*1.7).r*0.62 + texture(uRui, q*0.55 + u*3.1).g*0.4; float d = l + (n - 0.5)*0.95; a = smoothstep(0.86, 0.25, d); vec3 N = normalize(vec3(q.x, 0.25, 1.0 - l*0.6 + q.y)); float li = 0.45 + 0.55*clamp(dot(N, uSol) + (n - 0.5)*1.4, 0.0, 1.0); k *= (uCie*0.85 + uSolC*0.42*li + uSue*0.25); vec2 m = mapaUV(wp.xy); vec3 f = texture(uLuz, m).rgb; k += c.rgb*f*f*1.6*exp(-wp.z/80.0); for (int i = 0; i < 6; i++){ if (uPL[i].w < 1.0) continue; float e = max(0.0, 1.0 - length(uPL[i].xyz - wp)/uPL[i].w); k += c.rgb*uPC[i]*e*e*0.6; } }
      else if (t == 2){ float x = q.x*0.5 + 0.5; a = smoothstep(1.0, 0.0, abs(q.y))*pow(x, 0.7)*smoothstep(1.0, 0.9, x); k = mix(k, vec3(1.0), 0.45*a*x); }      // chispa
      else if (t == 3){ float r = 1.0 - u; float d = abs(l - (1.0 - u)); a = smoothstep(u, 0.0, d); a *= a; a += 0.35*smoothstep(1.0 - u, 0.3, l)*step(l, 1.0 - u)*0.0; k = mix(k, vec3(1.0), pow(smoothstep(u*0.5, 0.0, d), 3.0)*0.6); }
      else if (t == 4){ float an = atan(q.y, q.x); float n = texture(uRui, vec2(an*0.55 + u, u)).b; float r = 0.3 + 0.7*pow(abs(cos(an*2.0)), 14.0) + 0.42*pow(abs(cos(an*5.0 + u*9.0)), 20.0)*n; a = smoothstep(r, r*0.15, l); k = mix(k, vec3(1.0), smoothstep(r*0.55, 0.0, l)); }
      else if (t == 5){ float n = texture(uRui, vec2(q.x*0.3 + u, q.y*0.24 - uT*0.9 + u*3.0)).r; float d = l + (n - 0.45)*1.1; a = smoothstep(0.82, 0.18, d); float v = c.a; k = mix(vec3(0.7, 0.05, 0.01), mix(vec3(1.6, 0.42, 0.06), vec3(2.4, 1.7, 0.75), smoothstep(0.35, 0.05, d)), smoothstep(0.75, 0.3, d)); k *= c.rgb; }
      else if (t == 6){ float an = atan(q.y, q.x), r = l; float ab = smoothstep(2.25, 0.4, abs(an)); float g = 0.24*ab; float d = (r - 0.76)/max(g, 0.001); a = smoothstep(1.0, 0.0, abs(d))*ab; a *= smoothstep(-1.0, 1.0, an*0.9 + 1.6 - u*2.4); k = mix(k, vec3(1.0), smoothstep(0.55, 0.0, abs(d - 0.35))*0.85); }   // tajo
      else if (t == 7){ float x = q.x*0.5 + 0.5; float n = texture(uRui, vec2(x*0.33 + u*3.7, floor(uT*30.0)*0.173 + u)).b*2.0 - 1.0; n += (texture(uRui, vec2(x*1.1 + u, floor(uT*30.0)*0.371)).b*2.0 - 1.0)*0.5; float e = sin(x*3.14159); float d = abs(q.y - n*0.42*e); a = 0.05/max(d, 0.02)*smoothstep(1.0, 0.6, abs(q.y)); a = min(a*0.9, 2.2)*smoothstep(0.0, 0.03, x)*smoothstep(1.0, 0.97, x); k = mix(k, vec3(1.0), smoothstep(0.09, 0.02, d)); }   // relámpago
      else if (t == 8){ a = smoothstep(1.0, 0.2, abs(q.y))*smoothstep(1.0, 0.4, abs(q.x)); }          // viento
      else if (t == 9){ a = smoothstep(1.0, 0.0, l)*0.62; k = vec3(0.0); }                              // sombra de contacto
      else if (t == 10){ vec2 p = wp.xy; float x = q.x*0.5 + 0.5; float b = max(smoothstep(0.9, 1.0, abs(q.y)), smoothstep(1.0 - 0.1/asp, 1.0, abs(q.x))); float f = step(0.5, fract(x*asp*1.1 - uT*2.2 + abs(q.y)*0.45)); a = b*0.9 + f*0.2 + 0.1; a *= smoothstep(-0.02, 0.1, x); }     // puntería: franja
      else if (t == 11){ float an = atan(q.y, q.x)/6.28318; float b = smoothstep(0.045, 0.0, abs(l - 0.93)); float d = step(0.35, fract(an*22.0 + uT*0.9)); a = b*d + smoothstep(1.0, 0.5, l)*step(l, 0.93)*0.12 + smoothstep(0.92, 0.6, l)*0.0 + step(l, 0.93)*smoothstep(0.7, 0.93, l)*0.25; a += smoothstep(0.02, 0.0, min(abs(q.x), abs(q.y)))*step(l, 0.2)*0.9; }  // puntería: círculo
      else if (t == 12){ a = smoothstep(1.0, 0.86, l)*(0.12 + 0.9*pow(l, 5.0)); float h = texture(uRui, q*0.4 + vec2(0.0, uT*0.12)).r; a *= 0.6 + h*0.9; }                         // burbuja
      else if (t == 13){ float r = length(vec2(q.x, q.y)); a = smoothstep(1.0, 0.9, r)*smoothstep(0.62, 0.95, r)*smoothstep(-0.1, 0.55, q.x); a += 0.18*smoothstep(1.0, 0.5, r)*smoothstep(0.1, 0.8, q.x); }   // escudo frontal
      else { a = step(l, 1.0); }
      a *= c.a; if (t == 5) a = min(1.0, a); vec3 k2 = k; if (A < 0.5 && t != 9) k2 = niebla(k, wp); o = vec4(k2*a*(A > 0.5 ? 1.0 + A : 1.0), A > 0.5 ? 0.0 : min(a, 1.0)); }`, ['aA', 'aB', 'aD', 'aE']);
  // haces de energía
  PR.haz = programa(G_COMUN + `uniform vec3 uP0; uniform vec3 uP1; uniform float uW; out vec2 q; out float L; void main(){ q = vec2(gl_VertexID & 1, (gl_VertexID >> 1)*2 - 1); vec3 d = normalize(uP1 - uP0); vec3 n = normalize(cross(d, uCam - mix(uP0, uP1, q.x))); L = length(uP1 - uP0); vec3 p = mix(uP0 - d*uW*0.9, uP1 + d*uW*0.9, q.x) + n*q.y*uW*2.0; gl_Position = uVP*vec4(p, 1.0); }`, G_COMUN + `
    in vec2 q; in float L; out vec4 o; uniform float uW; uniform vec3 uCa; uniform vec3 uCb; uniform float uI; uniform float uEsp;
    void main(){ float x = q.x*(L + uW*1.8) - uW*0.9; float yy = q.y*2.0; float cap = max(0.0, -x) + max(0.0, x - L); float r = sqrt(yy*yy + cap*cap/(uW*uW)*2.6);
      float n = texture(uRui, vec2(x*0.0034 - uT*3.1, yy*0.12 + 0.3)).r, n2 = texture(uRui, vec2(x*0.011 - uT*6.0, yy*0.23)).g; r += (n - 0.5)*0.55 + (n2 - 0.5)*0.32; r /= uI;
      float nuc = smoothstep(0.52, 0.2, r), cue = smoothstep(1.0, 0.42, r), hal = exp(-r*r*0.95)*smoothstep(2.0, 1.5, abs(yy)); float es = uEsp*smoothstep(0.75, 1.0, sin(x*0.055 - uT*34.0 + yy*3.4))*smoothstep(1.5, 0.7, r);
      vec3 c = uCa*hal*0.55 + uCa*cue*1.5 + uCb*nuc*2.7 + uCb*es*0.9; o = vec4(c*uI, cue*0.55*uI); }`);
  // marcas del suelo
  PR.marca = programa(G_COMUN + `uniform vec4 uD; uniform vec4 uE; out vec2 q; out vec3 wp; void main(){ q = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.0 - 1.0; float c = cos(uE.x), s = sin(uE.x); vec2 p = q*uD.zw; wp = vec3(uD.xy + vec2(p.x*c - p.y*s, p.x*s + p.y*c), 0.35); gl_Position = uVP*vec4(wp, 1.0); }`, G_COMUN + `
    in vec2 q; in vec3 wp; out vec4 o; uniform sampler2D uTex; uniform vec4 uE; uniform vec3 uK; uniform float uA;
    void main(){ int t = int(uE.y + 0.5); float l = length(q); vec4 r = vec4(0.0); float sh = sombra(wp, vec3(0,0,1)); vec3 L = luces(wp, vec3(0,0,1), sh);
      if (t == 0){ vec2 b = vec2(mod(uE.z, 2.0), floor(uE.z*0.5))*0.5; vec2 u = b + (q*0.5 + 0.5)*0.5; float h = texture(uTex, u).r; vec2 e = vec2(1.6/1024.0, 0.0); float gx = texture(uTex, u + e.xy).r - h, gy = texture(uTex, u + e.yx).r - h; float d = smoothstep(0.08, 0.6, h); r = vec4(vec3(0.022, 0.019, 0.018)*L, d*0.94); float bor = clamp((gx + gy)*0.9, 0.0, 1.0); r = mix(r, vec4(vec3(0.42)*L, 1.0), bor*0.5*(1.0 - d)); r.a = max(r.a, smoothstep(0.55, 0.0, l)*0.32); r.rgb += uK*d*3.5*uE.w; }
      else if (t == 1){ float n = texture(uRui, wp.xy*0.011).r; float R = l + (n - 0.5)*0.42; float f = smoothstep(0.7, 0.55, R); vec2 g = normalize(q + 1e-4); float pen = smoothstep(0.35, 0.7, R)*f; float li = 0.5 + 0.8*dot(vec3(-g*pen, 0.6), uSol); vec3 tie = mix(vec3(0.1, 0.075, 0.055), vec3(0.2, 0.17, 0.14), texture(uRui, wp.xy*0.035).r)*L*li*mix(0.45, 1.0, pen); float lab = smoothstep(0.95, 0.72, R)*(1.0 - f); r = vec4(mix(vec3(0.33, 0.31, 0.29)*L*(0.6 + n*0.7), tie, f), max(f, lab*0.75)); r.rgb += uK*uE.w*smoothstep(0.5, 0.1, R)*3.0; }
      else { float n = texture(uRui, wp.xy*0.013).r; float a = smoothstep(1.0, 0.35, abs(q.y) + (n - 0.5)*0.9)*smoothstep(1.0, 0.94, abs(q.x)); r = vec4(vec3(0.014, 0.012, 0.012), a*0.82); r.rgb += uK*uE.w*smoothstep(0.42, 0.05, abs(q.y) + (n - 0.5)*0.8)*4.0; }
      r.a *= uA; r.rgb = niebla(r.rgb, wp); o = vec4(r.rgb*r.a, r.a); }`);
  // tornado
  PR.torn = programa(G_COMUN + `uniform vec4 uD; uniform float uH; out vec2 u; out vec3 n; out vec3 wp; void main(){ int S = 28, H = 12; int q = gl_VertexID/6, c = gl_VertexID % 6; int i = q % S, j = q/S; int a = (c == 1 || c == 2 || c == 4) ? 1 : 0, b = (c == 2 || c == 4 || c == 5) ? 1 : 0; float an = float(i + a)/float(S)*6.28318, h = float(j + b)/float(H); float r = uD.w*(0.12 + 0.72*h*h + 0.2*h); vec2 of = vec2(sin(uT*3.1 + h*4.0), cos(uT*2.7 + h*3.4))*uD.w*0.13*h; u = vec2(an/6.28318, h); n = vec3(cos(an), sin(an), 0.0); wp = vec3(uD.xy + of + n.xy*r, uD.z + h*uH); gl_Position = uVP*vec4(wp, 1.0); }`, G_COMUN + `
    in vec2 u; in vec3 n; in vec3 wp; out vec4 o; uniform vec3 uCa; uniform float uA; void main(){ float f = texture(uRui, vec2(u.x*2.0 + u.y*1.4 - uT*0.9, u.y*0.8 - uT*0.35)).r, g = texture(uRui, vec2(u.x*3.0 + u.y*2.6 - uT*1.7, u.y*1.7)).g; float a = smoothstep(0.42, 0.75, f*0.6 + g*0.5)*smoothstep(1.0, 0.7, u.y)*smoothstep(0.0, 0.05, u.y); vec3 V = normalize(uCam - wp); float fr = pow(1.0 - abs(dot(V, n)), 1.5); vec3 c = uCa*(a*0.9 + fr*0.35); o = vec4(c*uA*1.4, a*0.35*uA); }`);
}
function P_(x, y, z, tipo, ex, ey, ez, rot, sx, sy, add, u, r, g, b, a){
  if (LOTE.n >= LOTE.cap) return; const d = LOTE.d, o = LOTE.n++*16;
  d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = tipo; d[o + 4] = ex; d[o + 5] = ey; d[o + 6] = ez; d[o + 7] = rot; d[o + 8] = sx; d[o + 9] = sy; d[o + 10] = add; d[o + 11] = u; d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = a;
}
function loteFx(){
  for (const p of fx){
    const k = clamp(p.vida/p.v0, 0, 1), c = p.c;
    switch (p.t){
      case 'chispa': { const L = Math.hypot(p.vx, p.vy, p.vz) || 1, l = clamp(L*0.034, 3, 26)*(0.4 + k*0.6); P_(p.x - p.vx/L*l, p.y - p.vy/L*l, p.z - p.vz/L*l, 202, p.vx/L, p.vy/L, p.vz/L, 0, l, p.s, 3.2, 0, c[0], c[1], c[2], Math.min(1, k*1.6)); break; }
      case 'polvo': P_(p.x, p.y, p.z, 1, 0, 0, 0, p.rot, p.r, p.r, 0, (p.rot % 1) + p.r1*0.013, c[0], c[1], c[2], p.a*Math.min(1, k*1.5)*Math.min(1, (1 - k)*9 + 0.25)); break;
      case 'escombro': pushInst(p.s > 4 ? MOD.roca : MOD.cubo, p.x, p.y, p.z, p.s*Math.min(1, k*4), p.rot, p.inc, p.rot*0.7, 0, [Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2])], 1); break;
      case 'anillo': { const e = 1 - k, r = lerp(p.r0, p.r1, 1 - Math.pow(1 - e, 2.4)), an = clamp(p.ancho*3.2*(0.35 + k)/r, 0.02, 0.6); if (p.z > 1){ P_(p.x, p.y, p.z, 3, 0, 0, 0, 0, r, r, 1.5, an, c[0], c[1], c[2], k); } else { P_(p.x, p.y, 1.2, 103, 0, 0, 0, 0, r, r, 1.4, an, c[0], c[1], c[2], k); } break; }
      case 'fuego': { const v = clamp(p.vida/0.75, 0, 1), r = p.s*(0.9 + v*1.1)*1.25; P_(p.x, p.y, p.z + r*0.6, 5, 0, 0, 0, 0, r, r*1.45, 1.2, (p.rot*3.7) % 1, 1, 1, 1, v*0.75); break; }
      case 'viento': { const ex = p.a === -Math.PI/2 && p.L < 0 ? 0 : Math.cos(p.a), ey = Math.sin(p.a); P_(p.x, p.y, p.z, 208, ex, ey, 0, 0, p.L, 0.9, 0.9, 0, c[0], c[1], c[2], k*0.5); break; }
      case 'destello': { const s = p.tam*(1.5 - k*0.5); P_(p.x, p.y, p.z, 4, 0, 0, 0, p.rot, s, s, 3, p.rot, c[0], c[1], c[2], k); P_(p.x, p.y, p.z, 0, 0, 0, 0, 0, s*1.7, s*1.7, 0.7, 0, c[0], c[1], c[2], k*0.5); break; }
      case 'tajo': { const e = 1 - k, r = p.r*(0.85 + e*0.25); P_(p.x, p.y, p.z, 6, 0, 0, 0, p.a, r, r*p.inc*p.inv, 2.4, e, c[0], c[1], c[2], Math.min(1, k*1.7)); break; }
      case 'puno': P_(p.x - Math.cos(p.a)*12, p.y - Math.sin(p.a)*12, p.z, 202, Math.cos(p.a), Math.sin(p.a), 0, 0, 22, 5.5*k + 1, 1.6, 0, c[0]*0.6 + 0.35, c[1]*0.6 + 0.35, c[2]*0.6 + 0.35, k*0.9); break;
      case 'converge': { let dx = p.tx - p.x, dy = p.ty - p.y, dz = p.tz - p.z; const L = Math.hypot(dx, dy, dz) || 1; P_(p.x, p.y, p.z, 202, dx/L, dy/L, dz/L, 0, 9, 1.5, 3, 0, c[0], c[1], c[2], 1 - k*0.6); break; }
      case 'sube': P_(p.x, p.y, p.z, 202, 0, 0, 1, 0, p.s*3.4, p.s*0.7, 2.6, 0, c[0], c[1], c[2], Math.min(1, k*1.4)); break;
      case 'rayito': relampagoP(p.x, p.y, p.z, p.x2, p.y2, p.z2, p.w*7, c, k, p.sem); break;
    }
  }
}
function relampagoP(x, y, z, x2, y2, z2, w, c, k, sem){ const dx = x2 - x, dy = y2 - y, dz = z2 - z, L = Math.hypot(dx, dy, dz) || 1; P_((x + x2)/2, (y + y2)/2, (z + z2)/2, 207, dx/L, dy/L, dz/L, 0, L/2, w, 2.6, sem, c[0], c[1], c[2], k); }
function dibujaLote(){
  if (!LOTE.n) return;
  usaP(PR.fx); gl.bindVertexArray(LOTE.vao); gl.bindBuffer(gl.ARRAY_BUFFER, LOTE.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LOTE.d.subarray(0, LOTE.n*16)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, LOTE.n); LOTE.n = 0;
}
function dibujaHazGL(a, b, w, ca, cb, i, esp){ usaP(PR.haz); const U = PR.haz.U; gl.bindVertexArray(vaoVacio); gl.uniform3fv(U.uP0, a); gl.uniform3fv(U.uP1, b); gl.uniform1f(U.uW, w); gl.uniform3fv(U.uCa, ca); gl.uniform3fv(U.uCb, cb); gl.uniform1f(U.uI, Math.max(0.05, i)); gl.uniform1f(U.uEsp, esp || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
function dibujaMarcasGL(){
  if (!marcas.length) return; usaP(PR.marca); const U = PR.marca.U; gl.bindVertexArray(vaoVacio); ponTex(4, TX.grietas);
  for (const m of marcas){
    const edad = T_JUEGO - m.t0, a = clamp((m.vida - edad)/5, 0, 1), cal = Math.exp(-edad*0.7)*(m.calor || (m.tipo === 'crater' ? 0.35 : m.tipo === 'quemado' ? 1 : 0)), c = m.col ? col3(m.col) : [1, 0.28, 0.05];
    if (m.tipo === 'grieta'){ gl.uniform4f(U.uD, m.x, m.y, m.r*1.35, m.r*1.35); gl.uniform4f(U.uE, m.rot, 0, m.v, cal); }
    else if (m.tipo === 'crater'){ gl.uniform4f(U.uD, m.x, m.y, m.r*1.5, m.r*1.5); gl.uniform4f(U.uE, m.rot, 1, 0, cal); }
    else { const dx = m.x2 - m.x, dy = m.y2 - m.y; gl.uniform4f(U.uD, (m.x + m.x2)/2, (m.y + m.y2)/2, Math.hypot(dx, dy)/2, (m.ancho || 14)*0.9); gl.uniform4f(U.uE, Math.atan2(dy, dx), 2, 0, cal); }
    gl.uniform3fv(U.uK, c); gl.uniform1f(U.uA, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
// ondas de distorsión en pantalla
const ondas = [];
function onda(x, y, z, k, vel){ ondas.push({ x, y, z, k:k || 1, t:0, vel:vel || 1.5 }); if (ondas.length > 4) ondas.shift(); }
function actOndas(dt){
  POST.onda.fill(0);
  for (let i = ondas.length - 1; i >= 0; i--){ const o = ondas[i]; o.t += dt; if (o.t > 0.5){ ondas.splice(i, 1); continue; } }
  ondas.forEach((o, i)=>{ const p = aPantalla(o.x, o.y, o.z), e = o.t/0.5; POST.onda[i*4] = p[0]/CW; POST.onda[i*4 + 1] = 1 - p[1]/CH; POST.onda[i*4 + 2] = o.t*o.vel; POST.onda[i*4 + 3] = 0.03*o.k*(1 - e); });
}
