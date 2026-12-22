// personajes en pixel art: usan su propio lienzo de píxeles en vez del dibujo a trazo
const PIXELADOS = { ascua:dibujaAscua };
const DIBUJO = {};
let lienzoPix = null;
// =====================================================================
//  SPRITES: cada luchador se dibuja en su lienzo y la GPU le da luz,
//  volumen, sombra real, aura y estela
// =====================================================================
const SPR = { U:176, px:0.5, py:0.76, fant:null };       // U: lado del cuadro en unidades del mundo
function creaSprites(){
  const VS = G_COMUN + `uniform vec3 uPos; uniform vec3 uDer; uniform vec3 uArr; uniform vec2 uTam; uniform float uCab; out vec2 v; out vec3 wp;
    void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); v = vec2(q.x, 1.0 - q.y); vec2 o = vec2(q.x - 0.5, q.y - 0.24)*uTam; vec3 up = normalize(mix(vec3(0,0,1), uArr, uCab)); wp = uPos + uDer*o.x + up*o.y; gl_Position = uVP*vec4(wp, 1.0);
      vec3 z = uPos + uDer*o.x + vec3(0,0,1)*o.y - vec3(uCam.xy - uPos.xy, 0.0)*-0.02; vec4 d = uVP*vec4(z, 1.0); gl_Position.z = (d.z/d.w - 0.0009)*gl_Position.w; }`;
  PR.spr = programa(VS, G_COMUN + `in vec2 v; in vec3 wp; out vec4 o; uniform sampler2D uTex; uniform vec3 uDer; uniform vec3 uArr; uniform float uFl; uniform vec3 uAu; uniform float uAuK; uniform float uEco; uniform float uAl; uniform vec3 uPos;
    float al(vec2 p){ return texture(uTex, p).a; }
    // píxeles nítidos sin parpadeo: solo se suaviza el borde entre dos píxeles
    vec4 nitido(vec2 p){ vec2 s = vec2(textureSize(uTex, 0)); if (s.x != 288.0) return texture(uTex, p); vec2 q = p*s, f = floor(q), w = max(fwidth(q), 1e-4); vec2 e = fract(p*s), b = clamp(e/w, 0.0, 0.5) + clamp((e - 1.0)/w + 0.5, 0.0, 0.5); return texture(uTex, w.x < 1.0 && w.y < 1.0 ? (f + b)/s : p); }
    void main(){ vec4 t = nitido(v); float a = smoothstep(0.3, 0.62, t.a)*uAl; if (a < 0.04) discard; vec3 c = lin(t.rgb/max(t.a, 0.01));
      float e = 0.006, e2 = 0.013; vec2 g = vec2(al(v - vec2(e, 0)) - al(v + vec2(e, 0)), al(v + vec2(0, e)) - al(v - vec2(0, e))) + 0.8*vec2(al(v - vec2(e2, 0)) - al(v + vec2(e2, 0)), al(v + vec2(0, e2)) - al(v - vec2(0, e2)));
      float lu = dot(t.rgb, vec3(.33)); vec3 n2 = vec3(-g*0.75, 1.0); vec3 f = cross(uDer, uArr); vec3 N = normalize(uDer*n2.x + uArr*(n2.y + 0.12) + f*n2.z*0.85);
      float sh = sombra(uPos + vec3(0, 6.0, 30.0) + uDer*(v.x - 0.5)*30.0, vec3(0,0,1)); float dl = dot(N, uSol); float cel = smoothstep(-0.12, 0.3, dl)*0.62 + smoothstep(0.45, 0.6, dl)*0.38;
      vec2 m = mapaUV(uPos.xy); vec3 far = texture(uLuz, m).rgb; far *= far; vec3 L = mix(uSue, uCie, 0.55 + 0.45*N.z)*1.12 + uSolC*cel*sh*0.86 + far*2.0 + puntos(wp, N) + 0.09;
      float bor = smoothstep(0.55, 1.5, length(g)); vec3 contra = (uSolC*0.5*sh*smoothstep(0.35, 0.9, dot(N, normalize(vec3(uSol.xy, 0.4)))) + far*0.35)*bor; float sat = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b)); float ne = smoothstep(0.42, 0.72, sat)*smoothstep(0.72, 0.95, max(t.r, max(t.g, t.b)));
      vec3 k = c*L + contra*(0.12 + c*1.6) + c*ne*(0.5 + uNoche*0.75); k += uAu*bor*uAuK*0.9;
      if (uEco > 0.5){ float b = dot(k, vec3(.33)); k = vec3(0.02, 0.012, 0.04) + vec3(0.5, 0.32, 1.0)*(bor*1.5 + ne*2.2 + pow(b, 1.5)*0.35); }
      k = mix(k, vec3(1.5), uFl); k *= mix(0.72, 1.0, smoothstep(0.0, 26.0, wp.z - uPos.z + 6.0)); o = vec4(niebla(k, wp)*a, a); }`);
  PR.aura = programa(VS, G_COMUN + `in vec2 v; in vec3 wp; out vec4 o; uniform sampler2D uTex; uniform vec3 uAu; uniform float uAuK; uniform float uSem;
    void main(){ float s = 0.0; float jj = trama(); float n = texture(uRui, vec2(v.x*1.4 + uSem, v.y*1.1 + uT*1.25)).r, n2 = texture(uRui, vec2(v.x*3.2 - uSem, v.y*2.4 + uT*2.3)).g; vec2 w = vec2((n2 - 0.5)*0.055, 0.0);
      for (int i = 0; i < 7; i++){ float k = (float(i) + jj)/7.0; vec2 p = v + w*(0.4 + k) + vec2((n - 0.5)*0.05*k, k*0.15*(0.5 + n)); float a = max(texture(uTex, p + vec2(0.011, 0)).a, texture(uTex, p - vec2(0.011, 0)).a); s = max(s, a*(1.0 - k*0.93)); }
      float f = smoothstep(0.12 + n2*0.25, 0.95, s); vec3 c = mix(uAu*0.55, uAu*1.5 + 0.08, f*f); o = vec4(c*f*uAuK, 0.0); }`);
  PR.sprS = programa(G_COMUN + `uniform vec3 uPos; uniform vec2 uTam; out vec2 v; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); v = vec2(q.x, 1.0 - q.y); vec3 l = normalize(cross(vec3(0,0,1), uSol)); if (dot(l, vec3(1,0,0)) < 0.0) l = -l; vec3 p = uPos + l*(q.x - 0.5)*uTam.x + vec3(0,0,1)*(q.y - 0.24)*uTam.y; gl_Position = uShVP*vec4(p, 1.0); }`, `in vec2 v; uniform sampler2D uTex; void main(){ if (texture(uTex, v).a < 0.5) discard; }`);
  PR.fant = programa(VS, G_COMUN + `in vec2 v; in vec3 wp; out vec4 o; uniform sampler2D uTex; uniform vec3 uAu; uniform float uAuK; void main(){ float a = texture(uTex, v).a; if (a < 0.05) discard; float e = 0.02; float b = 1.0 - min(min(texture(uTex, v + vec2(e,0)).a, texture(uTex, v - vec2(e,0)).a), min(texture(uTex, v + vec2(0,e)).a, texture(uTex, v - vec2(0,e)).a)); o = vec4(uAu*a*uAuK*(0.45 + b*1.5), a*uAuK*0.12); }`);
  PR.copia = programa(VS_PANT, `in vec2 v; out vec4 o; uniform sampler2D uTex; void main(){ o = texture(uTex, v); }`);
}
const mem = new Map();
function spriteDe(f){
  let S = f.spr; const N = PIXELADOS[f.pj] ? PIX_N : CAL.sprite;
  if (!S || S.N !== N){ if (S) gl.deleteTexture(S.tex); const [c, g] = lienzo(N, N); S = f.spr = { N, c, g, tex:textura({}), fan:(S && S.fan) || [], fi:0 }; gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); }
  return S;
}
function liberaSprite(f){ if (!f || !f.spr) return; gl.deleteTexture(f.spr.tex); f.spr.fan.forEach(liberaObj); f.spr = null; }
function pintaSprite(f){
  const S = spriteDe(f), k = S.N/SPR.U;
  if (PIXELADOS[f.pj]){ const X = lienzoPix || (lienzoPix = new Pix(PIX_N, PIX_N)); PIXELADOS[f.pj](f, X); X.aLienzo(S.c); } else {
  ctx = S.g; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, S.N, S.N); ctx.setTransform(k, 0, 0, k, S.N*SPR.px, S.N*SPR.py);
  dibujaStick(f, 0, 0, {}); }
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, S.c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  // las estelas guardan una copia pequeña de la silueta
  for (const r of f.rastro) if (!r.tex){ if (S.fan.length < 9) S.fan.push(objetivo(160, 160, false, false)); r.tex = S.fan[S.fi++ % S.fan.length];
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(PR.copia.p); gl.uniform1i(PR.copia.U.uTex, 4); gl.bindVertexArray(vaoVacio); ponTex(4, S.tex); pasaPant(PR.copia, r.tex.f, 160, 160); }
}
// posición en el mundo de una articulación (la mano, el pecho...)
function articulacion(f, k){ const j = f.J && f.J[k]; if (!j) return [f.x, f.y, f.z + 28]; const d = COM.der || [1, 0, 0], x = j[0]*f.cara; return [f.x + d[0]*x, f.y + d[1]*x + 1, Math.max(2, f.z - j[1])]; }
function cabeceo(f){ return f.est === 'suelo' || f.est === 'ko' ? 0.95 : 0.52; }
function dibujaLuchadorGL(f){
  const S = f.spr; if (!S || f.oculto) return; const col = col3(colDe(f)), pos = [f.x, f.y, f.z], U_ = SPR.U; gl.bindVertexArray(vaoVacio);
  const base = (P)=>{ usaP(P); gl.uniform3fv(P.U.uPos, pos); gl.uniform2f(P.U.uTam, U_, U_); gl.uniform1f(P.U.uCab, cabeceo(f)); };
  gl.depthMask(false);
  if (f.rastro.length){ usaP(PR.fant); const P = PR.fant.U; gl.uniform2f(P.uTam, U_, U_); gl.uniform1f(P.uCab, cabeceo(f)); gl.uniform3fv(P.uAu, col); for (const r of f.rastro){ if (!r.tex) continue; const e = (T_JUEGO - r.t)/0.28, a = clamp(1 - e, 0, 1)*0.62; if (a < 0.02) continue; ponTex(4, r.tex.t); gl.uniform3f(P.uPos, r.x, r.y, r.z); gl.uniform1f(P.uAuK, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  ponTex(4, S.tex);
  let k = f.eco ? 0.5 : 0; if (f.forma) k = 0.5; else if (f.est === 'transforma') k = Math.min(1, f.estT); if (f.est === 'cargado') k = Math.max(k, f.carga*0.5); if (f.contra > 0) k = Math.max(k, 0.45); if (f.ult >= 100 && !f.forma) k = Math.max(k, 0.16 + 0.06*Math.sin(T_JUEGO*6));
  if (k > 0.02){ base(PR.aura); gl.uniform3fv(PR.aura.U.uAu, col); gl.uniform1f(PR.aura.U.uAuK, k); gl.uniform1f(PR.aura.U.uSem, f.semilla); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); luzF(f.x, f.y + 12, f.z + 34, 190, col, k*2.2); }
  gl.depthMask(true); base(PR.spr); const P = PR.spr.U; gl.uniform1f(P.uFl, f.flash > 0 ? clamp(f.flash*6, 0, 0.7) : 0); gl.uniform3fv(P.uAu, col); gl.uniform1f(P.uAuK, k); gl.uniform1f(P.uEco, f.eco ? 1 : 0); gl.uniform1f(P.uAl, f.inv > 0 && f.est === 'levanta' ? 0.62 : f.est === 'dash' ? 0.8 : 1);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(false);
}
