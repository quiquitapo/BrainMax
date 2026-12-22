// =====================================================================
//  MOTOR WEBGL2: matrices, programas, sombras y postproceso
//  Mundo: x → derecha, y → hacia la cámara (sur), z → arriba.
// =====================================================================
const cv = $('cv');
const gl = cv.getContext('webgl2', { antialias:false, alpha:false, depth:false, powerPreference:'high-performance', preserveDrawingBuffer:false });
if (!gl) document.body.classList.add('sinGL');
const HDR = !!(gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
if (gl) gl.getExtension('OES_texture_float_linear');

// ---------- calidad: se ajusta sola según lo que dé el dispositivo ----------
const CAL = { nivel:2, esc:1, sombra:2048, msaa:4, reflejos:true, fx:1, sprite:640, ms:16, cont:0 };
function nivelCalidad(n){
  CAL.nivel = n;
  CAL.sombra = [1024, 1536, 2048][n]; CAL.msaa = [0, 0, 4][n];
  CAL.reflejos = n >= 1; CAL.fx = [0.45, 0.75, 1][n]; CAL.sprite = [384, 512, 640][n];
  CAL.escMax = [0.75, 1, 1][n]; CAL.dprMax = [1.25, 1.6, 2][n];
  CAL.esc = CAL.escMax; CAL.cont = 0;
}
nivelCalidad(AJ.calidad === 'alta' ? 2 : AJ.calidad === 'media' ? 1 : AJ.calidad === 'baja' ? 0 : esMovil ? 1 : 2);
const altaCalidad = ()=> CAL.nivel > 0;

// ---------- matrices (columna mayor) ----------
const M4 = {
  mul(a, b){ const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++){ let s = 0; for (let k = 0; k < 4; k++) s += a[k*4 + r]*b[c*4 + k]; o[c*4 + r] = s; } return o; },
  persp(fov, asp, n, f){ const t = 1/Math.tan(fov/2), o = new Float32Array(16); o[0] = t/asp; o[5] = t; o[10] = (f + n)/(n - f); o[11] = -1; o[14] = 2*f*n/(n - f); return o; },
  orto(w, h, n, f){ const o = new Float32Array(16); o[0] = 1/w; o[5] = 1/h; o[10] = -2/(f - n); o[14] = -(f + n)/(f - n); o[15] = 1; return o; },
  mira(e, c, u){
    let z = V3.norm(V3.res(e, c)), x = V3.norm(V3.cruz(z, u)), y = V3.cruz(x, z);         // mundo a izquierdas (y hacia la cámara)
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1]);
  },
  inv(m){
    const a = m, o = new Float32Array(16);
    const b00 = a[0]*a[5] - a[1]*a[4], b01 = a[0]*a[6] - a[2]*a[4], b02 = a[0]*a[7] - a[3]*a[4], b03 = a[1]*a[6] - a[2]*a[5], b04 = a[1]*a[7] - a[3]*a[5], b05 = a[2]*a[7] - a[3]*a[6];
    const b06 = a[8]*a[13] - a[9]*a[12], b07 = a[8]*a[14] - a[10]*a[12], b08 = a[8]*a[15] - a[11]*a[12], b09 = a[9]*a[14] - a[10]*a[13], b10 = a[9]*a[15] - a[11]*a[13], b11 = a[10]*a[15] - a[11]*a[14];
    const d = 1/(b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06);
    o[0] = (a[5]*b11 - a[6]*b10 + a[7]*b09)*d; o[1] = (a[2]*b10 - a[1]*b11 - a[3]*b09)*d; o[2] = (a[13]*b05 - a[14]*b04 + a[15]*b03)*d; o[3] = (a[10]*b04 - a[9]*b05 - a[11]*b03)*d;
    o[4] = (a[6]*b08 - a[4]*b11 - a[7]*b07)*d; o[5] = (a[0]*b11 - a[2]*b08 + a[3]*b07)*d; o[6] = (a[14]*b02 - a[12]*b05 - a[15]*b01)*d; o[7] = (a[8]*b05 - a[10]*b02 + a[11]*b01)*d;
    o[8] = (a[4]*b10 - a[5]*b08 + a[7]*b06)*d; o[9] = (a[1]*b08 - a[0]*b10 - a[3]*b06)*d; o[10] = (a[12]*b04 - a[13]*b02 + a[15]*b00)*d; o[11] = (a[9]*b02 - a[8]*b04 - a[11]*b00)*d;
    o[12] = (a[5]*b07 - a[4]*b09 - a[6]*b06)*d; o[13] = (a[0]*b09 - a[1]*b07 + a[2]*b06)*d; o[14] = (a[13]*b01 - a[12]*b03 - a[14]*b00)*d; o[15] = (a[8]*b03 - a[9]*b01 + a[10]*b00)*d;
    return o;
  },
  ap(m, p){ const x = p[0], y = p[1], z = p[2], w = p[3] === undefined ? 1 : p[3]; return [m[0]*x + m[4]*y + m[8]*z + m[12]*w, m[1]*x + m[5]*y + m[9]*z + m[13]*w, m[2]*x + m[6]*y + m[10]*z + m[14]*w, m[3]*x + m[7]*y + m[11]*z + m[15]*w]; }
};
const V3 = {
  sum:(a, b)=> [a[0] + b[0], a[1] + b[1], a[2] + b[2]], res:(a, b)=> [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc:(a, k)=> [a[0]*k, a[1]*k, a[2]*k],
  dot:(a, b)=> a[0]*b[0] + a[1]*b[1] + a[2]*b[2], cruz:(a, b)=> [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]],
  norm(a){ const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, lerp:(a, b, t)=> [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
};

// ---------- programas ----------
function sombreador(tipo, src){
  const s = gl.createShader(tipo); gl.shaderSource(s, '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DShadow;\n' + (tipo === gl.FRAGMENT_SHADER ? '#define FRAG\n' : '') + src); gl.compileShader(s);
  return s;
}
function programa(vs, fs, attribs){
  const p = gl.createProgram(), a = sombreador(gl.VERTEX_SHADER, vs), b = sombreador(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b);
  (attribs || []).forEach((n, i)=> gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('GLSL', gl.getShaderInfoLog(a), gl.getShaderInfoLog(b), gl.getProgramInfoLog(p));
  const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++){ const u = gl.getActiveUniform(p, i), nm = u.name.replace('[0]', ''); U[nm] = gl.getUniformLocation(p, u.name); }
  return { p, U, comunT:-1 };
}
function textura(o){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.min || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrap || gl.CLAMP_TO_EDGE);
  if (o.lienzo){ gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.premult); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.lienzo); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); }
  return t;
}
function lienzo(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function objetivo(w, h, hdr, prof){
  const t = textura({}), f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (hdr && HDR) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  let rb = null;
  if (prof){ rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
  return { t, f, w, h, rb };
}
function liberaObj(o){ if (!o) return; gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.rb) gl.deleteRenderbuffer(o.rb); if (o.cb) gl.deleteRenderbuffer(o.cb); }

// ---------- trozos comunes de GLSL ----------
const G_COMUN = `
uniform mat4 uVP; uniform mat4 uShVP; uniform vec3 uCam; uniform vec3 uSol; uniform vec3 uSolC; uniform vec3 uCie; uniform vec3 uSue; uniform vec3 uNie; uniform vec2 uNieD;
uniform sampler2DShadow uSh; uniform sampler2D uLuz; uniform sampler2D uAO; uniform sampler2D uRui; uniform float uT; uniform float uMoj; uniform float uShPx; uniform vec4 uMapa;
uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform vec4 uCorte[2]; uniform float uNoche;
float h1(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec3 lin(vec3 c){ return c*c*(c*0.305306 + 0.682171) + c*0.012523; }
vec3 sano(vec3 c){ return vec3(c.r > 0.0 && c.r < 60.0 ? c.r : c.r >= 60.0 ? 60.0 : 0.0, c.g > 0.0 && c.g < 60.0 ? c.g : c.g >= 60.0 ? 60.0 : 0.0, c.b > 0.0 && c.b < 60.0 ? c.b : c.b >= 60.0 ? 60.0 : 0.0); }
vec2 mapaUV(vec2 p){ return (p - uMapa.xy)*uMapa.zw; }
float sombra(vec3 p, vec3 n){
  vec4 s = uShVP*vec4(p + n*2.2, 1.0); vec3 q = s.xyz*0.5 + 0.5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float a = 0.0, e = uShPx;
  q.z -= 0.0012;
  a += texture(uSh, q); a += texture(uSh, q + vec3(e*1.3, e*0.4, 0.0)); a += texture(uSh, q + vec3(-e*0.4, e*1.3, 0.0)); a += texture(uSh, q + vec3(-e*1.3, -e*0.4, 0.0)); a += texture(uSh, q + vec3(e*0.4, -e*1.3, 0.0));
  vec2 b = abs(q.xy - 0.5)*2.0; float f = smoothstep(0.86, 1.0, max(b.x, b.y));
  return mix(a*0.2, 1.0, f);
}
vec3 puntos(vec3 p, vec3 n){
  vec3 c = vec3(0.0);
  for (int i = 0; i < 6; i++){ if (uPL[i].w < 1.0) continue; vec3 d = uPL[i].xyz - p; float l = length(d), a = max(0.0, 1.0 - l/uPL[i].w); c += uPC[i]*a*a*(0.35 + 0.65*max(0.0, dot(n, d/l))); }
  return c;
}
vec3 luces(vec3 p, vec3 n, float sh){
  float hemi = n.z*0.5 + 0.5; vec2 m = mapaUV(p.xy);
  float ao = mix(1.0, texture(uAO, m).r, clamp(1.0 - p.z/70.0, 0.0, 1.0));
  vec3 L = mix(uSue, uCie, hemi)*ao + uSolC*max(0.0, dot(n, uSol))*sh;
  vec3 f = texture(uLuz, m).rgb; f *= f;
  L += f*2.3*exp(-p.z/72.0)*(0.55 + 0.45*abs(n.z));
  return L + puntos(p, n);
}
vec3 niebla(vec3 c, vec3 p){
  float d = length(p - uCam), k = 1.0 - exp(-pow(max(0.0, d - uNieD.x)*uNieD.y, 1.5));
  k *= clamp(1.15 - p.z/900.0, 0.35, 1.0);
  return mix(c, uNie, clamp(k, 0.0, 0.96));
}
float corte(vec3 p){
  float k = 1.0;
  for (int i = 0; i < 2; i++){ if (uCorte[i].w < 0.5) continue;
    vec3 a = uCorte[i].xyz, d = uCam - a; float L = length(d); d /= L; float t = dot(p - a, d);
    if (t < 6.0) continue; float r = length(p - a - d*t); float R = uCorte[i].w*(1.0 + t*0.0009);
    k = min(k, smoothstep(R*0.9, R*1.08, r)); }
  return k;
}
// edificios entre la cámara y la pelea: se quita solo la parte que taparía la calle
float corteCalle(vec3 p){
  float y = -1e6; for (int i = 0; i < 2; i++) if (uCorte[i].w > 0.5) y = max(y, uCorte[i].y);
  if (y < -1e5 || p.y < y + 14.0) return 1.0;
  float h = uCam.z - p.z, g = h < 1.0 ? -1e5 : uCam.y + (p.y - uCam.y)*uCam.z/h;
  return max(smoothstep(y + 58.0, y + 84.0, g), 1.0 - smoothstep(y + 14.0, y + 30.0, p.y));
}
const float BAY[16] = float[16](0.03,0.53,0.16,0.66,0.78,0.28,0.91,0.41,0.22,0.72,0.09,0.59,0.97,0.47,0.84,0.34);
#ifdef FRAG
float bayer(){ ivec2 f = ivec2(gl_FragCoord.xy) & 3; return BAY[f.y*4 + f.x]; }
float trama(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
#endif
`;
const COM = {};       // valores comunes del fotograma
let TX = {};          // texturas compartidas
function usaP(P){
  gl.useProgram(P.p);
  const U = P.U, C = COM;
  if (U.uVP) gl.uniformMatrix4fv(U.uVP, false, C.VP);
  if (P.fot === C.fot) return;
  P.fot = C.fot;
  if (U.uShVP) gl.uniformMatrix4fv(U.uShVP, false, C.ShVP);
  if (U.uCam) gl.uniform3fv(U.uCam, C.cam); if (U.uSol) gl.uniform3fv(U.uSol, C.sol);
  if (U.uSolC) gl.uniform3fv(U.uSolC, C.solC); if (U.uCie) gl.uniform3fv(U.uCie, C.cie); if (U.uSue) gl.uniform3fv(U.uSue, C.sue);
  if (U.uNie) gl.uniform3fv(U.uNie, C.nie); if (U.uNieD) gl.uniform2fv(U.uNieD, C.nieD); if (U.uT) gl.uniform1f(U.uT, C.t); if (U.uMoj) gl.uniform1f(U.uMoj, C.moj);
  if (U.uShPx) gl.uniform1f(U.uShPx, 1/CAL.sombra); if (U.uMapa) gl.uniform4fv(U.uMapa, C.mapa); if (U.uNoche) gl.uniform1f(U.uNoche, C.noche);
  if (U.uPL) gl.uniform4fv(U.uPL, C.pl); if (U.uPC) gl.uniform3fv(U.uPC, C.pc); if (U.uCorte) gl.uniform4fv(U.uCorte, C.corte);
  if (U.uDer) gl.uniform3fv(U.uDer, C.der); if (U.uArr) gl.uniform3fv(U.uArr, C.arr);
  if (U.uSh) gl.uniform1i(U.uSh, 0); if (U.uLuz) gl.uniform1i(U.uLuz, 1); if (U.uAO) gl.uniform1i(U.uAO, 2); if (U.uRui) gl.uniform1i(U.uRui, 3); if (U.uTex) gl.uniform1i(U.uTex, 4); if (U.uTex2) gl.uniform1i(U.uTex2, 5);
}
function ponTex(i, t){ gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }

// ---------- ruido (una textura para todo) ----------
function creaRuido(){
  const N = 256, d = new Uint8Array(N*N*4), R = mulberry32(77);
  const capa = (n)=>{ const g = new Float32Array(n*n); for (let i = 0; i < g.length; i++) g[i] = R();
    return (x, y)=>{ const fx = x*n/N, fy = y*n/N, x0 = Math.floor(fx), y0 = Math.floor(fy); let u = fx - x0, v = fy - y0; u = u*u*(3 - 2*u); v = v*v*(3 - 2*v);
      const G = (a, b)=> g[((b % n) + n) % n*n + ((a % n) + n) % n]; return lerp(lerp(G(x0, y0), G(x0 + 1, y0), u), lerp(G(x0, y0 + 1), G(x0 + 1, y0 + 1), u), v); }; };
  const a = [8, 16, 32, 64].map(capa), b = [4, 8, 16, 32].map(capa);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
    const i = (y*N + x)*4;
    d[i] = 255*(a[0](x, y)*0.5 + a[1](x, y)*0.27 + a[2](x, y)*0.15 + a[3](x, y)*0.08);
    d[i + 1] = 255*(b[0](x, y)*0.5 + b[1](x, y)*0.27 + b[2](x, y)*0.15 + b[3](x, y)*0.08);
    d[i + 2] = 255*R(); d[i + 3] = 255*a[3](x, y);
  }
  const t = textura({ min:gl.LINEAR_MIPMAP_LINEAR, wrap:gl.REPEAT });
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

// ---------- postproceso ----------
const VS_PANT = `out vec2 v; void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v*2.0 - 1.0, 0.0, 1.0); }`;
let PR = {};          // programas
function creaPost(){
  PR.brillo = programa(VS_PANT, `in vec2 v; out vec4 o; uniform sampler2D uA; uniform vec2 uPx;
    void main(){ vec3 c = (texture(uA, v + uPx*vec2(-.5,-.5)).rgb + texture(uA, v + uPx*vec2(.5,-.5)).rgb + texture(uA, v + uPx*vec2(-.5,.5)).rgb + texture(uA, v + uPx*vec2(.5,.5)).rgb)*.25;
      float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.85, 1.9, l); o = vec4(min(c, vec3(14.0)), 1.0); }`);
  PR.baja = programa(VS_PANT, `in vec2 v; out vec4 o; uniform sampler2D uA; uniform vec2 uPx;
    void main(){ vec3 c = texture(uA, v).rgb*4.0; c += texture(uA, v + uPx*vec2(-1,-1)).rgb + texture(uA, v + uPx*vec2(1,-1)).rgb + texture(uA, v + uPx*vec2(-1,1)).rgb + texture(uA, v + uPx).rgb; o = vec4(c/8.0, 1.0); }`);
  PR.sube = programa(VS_PANT, `in vec2 v; out vec4 o; uniform sampler2D uA; uniform vec2 uPx; uniform float uK;
    void main(){ vec3 c = vec3(0); vec2 p = uPx*0.5; c += texture(uA, v + vec2(-p.x*2.,0)).rgb + texture(uA, v + vec2(p.x*2.,0)).rgb + texture(uA, v + vec2(0,p.y*2.)).rgb + texture(uA, v + vec2(0,-p.y*2.)).rgb;
      c += 2.0*(texture(uA, v + vec2(-p.x,p.y)).rgb + texture(uA, v + p).rgb + texture(uA, v + vec2(p.x,-p.y)).rgb + texture(uA, v - p).rgb); o = vec4(c/12.0*uK, 1.0); }`);
  PR.final = programa(VS_PANT, `in vec2 v; out vec4 o; uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uR; uniform vec2 uPx; uniform float uT; uniform float uAsp;
    uniform vec4 uOnda[4]; uniform vec4 uRad; uniform float uAb; uniform float uFlash; uniform vec3 uFlashC; uniform float uImp; uniform float uOsc; uniform vec3 uTinte; uniform float uVin; uniform float uLin; uniform vec3 uLinC; uniform float uExp; uniform float uDes; uniform float uBloom;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 lee(vec2 p){ return texture(uA, p).rgb; }
    void main(){
      vec2 p = v;
      for (int i = 0; i < 4; i++){ if (uOnda[i].w <= 0.0) continue; vec2 d = (p - uOnda[i].xy)*vec2(uAsp, 1.0); float l = length(d), q = (l - uOnda[i].z)/0.045; float f = exp(-min(q*q, 40.0))*uOnda[i].w; p -= d/max(l, 1e-3)*f*vec2(1.0/uAsp, 1.0); }
      vec3 c;
      vec2 dc = p - vec2(0.5);
      if (uRad.z > 0.001){ c = vec3(0); float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2)))*43758.5); for (int i = 0; i < 9; i++){ float k = (float(i) + j)/9.0*uRad.z; c += lee(mix(p, uRad.xy, k)); } c /= 9.0; }
      else {
        c = lee(p);
        #ifdef FXAA
        vec3 n = lee(p + vec2(0, uPx.y)), s = lee(p - vec2(0, uPx.y)), e = lee(p + vec2(uPx.x, 0)), w = lee(p - vec2(uPx.x, 0)); vec3 K = vec3(.3,.59,.11);
        float lc = dot(c,K), ln = dot(n,K), ls = dot(s,K), le = dot(e,K), lw = dot(w,K); float mx = max(lc, max(max(ln,ls), max(le,lw))), mn = min(lc, min(min(ln,ls), min(le,lw)));
        if (mx - mn > max(0.05, mx*0.14)){ vec2 g = vec2(ls - ln, le - lw); g = normalize(vec2(g.x, -g.y) + 1e-5); c = 0.25*(lee(p + g*uPx*0.6) + lee(p - g*uPx*0.6)) + 0.25*(lee(p + g*uPx*1.4) + lee(p - g*uPx*1.4)); }
        #endif
      }
      if (uAb > 0.0002){ vec2 q = dc*uAb*2.0; c.r = mix(c.r, lee(p + q).r, 0.9); c.b = mix(c.b, lee(p - q).b, 0.9); }
      c *= 1.0 - uOsc;
      c += texture(uB, p).rgb*uBloom;
      c *= uExp; c = aces(c);
      float l = dot(c, vec3(.299,.587,.114));
      c = mix(vec3(l), c, 1.14 - uDes);
      c = mix(c, c*uTinte*1.12, 0.55*(1.0 - l)); c = pow(c, vec3(1.0/2.2));
      c = mix(c, c*c*(3.0 - 2.0*c), 0.32);
      if (uLin > 0.0){ vec2 q = (v - 0.5)*vec2(uAsp, 1.0); float a = atan(q.y, q.x)*9.0, r = length(q); float n = texture(uR, vec2(a*0.35, floor(uT*24.0)*0.37)).b; float m = smoothstep(0.62, 0.98, n)*smoothstep(0.34, 0.75, r + n*0.12); c = mix(c, uLinC, m*uLin); }
      if (uImp > 0.5){ float g = smoothstep(0.32, 0.4, dot(c, vec3(.33))); c = uImp > 1.5 ? mix(vec3(1.0), uFlashC*0.06, g) : mix(vec3(0.01), mix(vec3(1.0), uFlashC, 0.25), g); }
      c = mix(c, uFlashC, uFlash);
      c *= 1.0 - uVin*smoothstep(0.35, 1.05, length(dc*vec2(1.12, 1.0))*1.35);
      c += (fract(sin(dot(gl_FragCoord.xy + uT*60.0, vec2(12.9898, 78.233)))*43758.5453) - 0.5)*0.022;
      o = vec4(c, 1.0); }`.replace('#ifdef FXAA', CAL.msaa ? '#ifdef FXAA' : '#define FXAA\n#ifdef FXAA'));
}
const RT = { w:0, h:0 };
function creaObjetivos(){
  const d = Math.min(CAL.dprMax, window.devicePixelRatio || 1);
  const pw = Math.max(2, Math.round(CW*d)), ph = Math.max(2, Math.round(CH*d));
  if (cv.width !== pw || cv.height !== ph){ cv.width = pw; cv.height = ph; }
  const w = Math.max(2, Math.round(pw*CAL.esc)), h = Math.max(2, Math.round(ph*CAL.esc));
  if (RT.w === w && RT.h === h && RT.msaa === CAL.msaa) return;
  liberaObj(RT.col); liberaObj(RT.ms); (RT.bl || []).forEach(liberaObj);
  RT.w = w; RT.h = h; RT.msaa = CAL.msaa; RT.ms = null;
  RT.col = objetivo(w, h, true, !CAL.msaa);
  if (CAL.msaa){
    const f = gl.createFramebuffer(), cb = gl.createRenderbuffer(), rb = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, cb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, CAL.msaa, HDR ? gl.RGBA16F : gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, CAL.msaa, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) RT.ms = { f, cb, rb, w, h };
    else { CAL.msaa = RT.msaa = 0; liberaObj(RT.col); RT.col = objetivo(w, h, true, true); }
  }
  RT.bl = []; let bw = w >> 1, bh = h >> 1;
  for (let i = 0; i < 6 && bw > 6 && bh > 6; i++){ RT.bl.push(objetivo(bw, bh, true, false)); bw >>= 1; bh >>= 1; }
}
let vaoVacio = null;
function pasaPant(P, dest, w, h){ gl.bindFramebuffer(gl.FRAMEBUFFER, dest); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function pasaPost(){
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false);
  if (RT.ms){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.col.f); gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.w, RT.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  gl.bindVertexArray(vaoVacio);
  const B = RT.bl;
  gl.useProgram(PR.brillo.p); ponTex(0, RT.col.t); gl.uniform1i(PR.brillo.U.uA, 0); gl.uniform2f(PR.brillo.U.uPx, 1/RT.w, 1/RT.h); pasaPant(PR.brillo, B[0].f, B[0].w, B[0].h);
  gl.useProgram(PR.baja.p); gl.uniform1i(PR.baja.U.uA, 0);
  for (let i = 1; i < B.length; i++){ ponTex(0, B[i - 1].t); gl.uniform2f(PR.baja.U.uPx, 1/B[i - 1].w, 1/B[i - 1].h); pasaPant(PR.baja, B[i].f, B[i].w, B[i].h); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.useProgram(PR.sube.p); gl.uniform1i(PR.sube.U.uA, 0);
  for (let i = B.length - 1; i > 0; i--){ ponTex(0, B[i].t); gl.uniform2f(PR.sube.U.uPx, 1/B[i].w, 1/B[i].h); gl.uniform1f(PR.sube.U.uK, 0.9); pasaPant(PR.sube, B[i - 1].f, B[i - 1].w, B[i - 1].h); }
  gl.disable(gl.BLEND);
  const P = PR.final, U = P.U, F = POST;
  gl.useProgram(P.p); ponTex(0, RT.col.t); ponTex(1, B[0].t); ponTex(2, TX.ruido); gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uR, 2);
  gl.uniform2f(U.uPx, 1/RT.w, 1/RT.h); gl.uniform1f(U.uT, T_REAL % 100); gl.uniform1f(U.uAsp, CW/CH);
  gl.uniform4fv(U.uOnda, F.onda); gl.uniform4f(U.uRad, F.radX, F.radY, F.rad, 0); gl.uniform1f(U.uAb, F.ab); gl.uniform1f(U.uFlash, clamp(F.flash, 0, 1)); gl.uniform3fv(U.uFlashC, F.flashC); gl.uniform1f(U.uImp, F.imp);
  gl.uniform1f(U.uOsc, F.osc); gl.uniform3fv(U.uTinte, COM.tinte); gl.uniform1f(U.uVin, F.vin); gl.uniform1f(U.uLin, F.lin); gl.uniform3fv(U.uLinC, F.linC); gl.uniform1f(U.uExp, COM.exp); gl.uniform1f(U.uDes, F.des); gl.uniform1f(U.uBloom, 0.17);
  pasaPant(P, null, cv.width, cv.height);
}
const POST = { onda:new Float32Array(16), radX:0.5, radY:0.5, rad:0, ab:0, flash:0, flashC:[1, 1, 1], imp:0, osc:0, vin:0.5, lin:0, linC:[1, 1, 1], des:0 };

// ---------- mapa de sombras ----------
const SOM = {};
function creaSombra(){
  if (SOM.t) gl.deleteTexture(SOM.t); if (SOM.f) gl.deleteFramebuffer(SOM.f);
  SOM.n = CAL.sombra; SOM.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, SOM.t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SOM.n, SOM.n);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  SOM.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, SOM.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, SOM.t, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
}
