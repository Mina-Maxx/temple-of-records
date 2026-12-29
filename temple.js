/* The home page's scene, drawn with WebGL2 and no library.
   The page is complete without this file: it then shows a still picture and a normal layout.

   1. The door. The page's own headline is cut into it as gilded letters, and every other sign is one byte of the CV
      file (scripts/build-signs.py holds the table). The pointer carries the light.
   2. The flooded hall behind it, where the results stand in the water as solid gold numerals.
   3. Three doorways, one for each card under "Choose your way in".

   The camera follows the real position of those sections, so scrolling stays native. */
(() => {
  'use strict';
  const root = document.documentElement;
  const journey = document.querySelector('.journey'), stage = document.querySelector('.temple');
  if (!journey || !stage) return;
  const ask = new URLSearchParams(location.search).get('temple');      // "off": still picture; "force": also run on a software renderer (tests)
  const forced = ask === 'force';
  if (!forced && (ask === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData))) return;

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !forced });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const coarse = matchMedia('(pointer: coarse)').matches;

  /* ================================================================ shaders */
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265
#define sat(x) clamp(x, 0., 1.)
`;
  const FLAT_V = `out vec2 vQ; void main(){ vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(vQ*2.-1., 0., 1.); }`;

  /* ---- drawing the relief maps (once per layout) ---- */
  const INK_V = `
layout(location=0) in vec4 aBox;                     // centre and size, page pixels
layout(location=1) in vec4 aWhat;                    // byte or figure, kind, id, depth
uniform vec2 uSize; out vec2 vC; flat out vec4 vW;
void main(){
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vC = q; vW = aWhat;
  gl_Position = vec4((aBox.xy + (q-.5)*aBox.zw)/uSize*2.-1., 0., 1.);
}`;
  const INK_F = `
in vec2 vC; flat in vec4 vW; uniform sampler2D tSigns, tFigs;
layout(location=0) out vec4 oInk; layout(location=1) out vec4 oId;
float digit(float d, float cx){                      // one hex digit, from the last row of the atlas
  vec2 q = (vC - vec2(cx,.5))*1.18 + .5;
  if (q.x < .02 || q.x > .98 || q.y < .02 || q.y > .98) return 0.;
  return smoothstep(.42, .62, texture(tSigns, (vec2(16.+d, 16.) + q)/vec2(32.,17.)).r);
}
void main(){
  float sunk, fill, hex = 0.;
  if (vW.y < .5) {
    vec2 cell = vec2(mod(vW.x, 16.), floor(vW.x/16.)), a = (cell + clamp(vC, .012, .988))/vec2(32.,17.);
    float o = texture(tSigns, a).r*28. - 6., l = (texture(tSigns, a + vec2(.5,0.)).r - .5)*8.;
    fill = smoothstep(-.3, .7, o);
    sunk = .6*smoothstep(-.2, 1.8, o)*(1. - .8*smoothstep(2., 15., o)) + .4*smoothstep(-.7, .9, l);
    hex = max(digit(floor(vW.x/16.), .305), digit(mod(vW.x, 16.), .695));
  } else {
    vec2 cell = vec2(mod(vW.x, 4.), floor(vW.x/4.)), a = (cell + clamp(vC, .004, .996))/vec2(8.,2.);
    float o = texture(tFigs, a).r*112. - 24., l = (texture(tFigs, a + vec2(.5,0.)).r - .5)*20.;
    fill = smoothstep(-1., 1.5, o);
    sunk = .62*smoothstep(-.8, 5., o)*(1. - .86*smoothstep(6., 62., o)) + .38*smoothstep(-1.4, 2., l);
  }
  if (fill < .004 && hex < .004 && sunk < .004) discard;
  oInk = vec4(sunk*vW.w, hex, fill, 1.);
  oId = vec4(floor(vW.z/256.)/255., mod(vW.z, 256.)/255., 0., 1.);
}`;

  const RELIEF_TOOLS = `
float groove(float d, float w){ return 1. - smoothstep(0., w, abs(d)); }
float bead(float d, float w){ float q = d/w; return sqrt(max(0., 1.-q*q)); }
float boxd(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p-c)-h+r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
vec4 pack(float h){ float v = floor(sat((h+40.)/56.)*65535.), a = floor(v/256.); return vec4(a/255., (v-a*256.)/255., 0., 1.); }
layout(location=0) out vec4 oH; layout(location=1) out vec4 oM;
`;
  /* Heights are in page pixels: 0 is the face of the stone, negative is cut into it. */
  const GATE_RELIEF = RELIEF_TOOLS + `
in vec2 vQ; uniform sampler2D tInk, tHead, tN;
uniform vec2 uSize; uniform vec4 uHead, uDoor, uClear, uRow; uniform float uSink;
void main(){
  vec2 p = vQ*uSize; vec4 ink = texture(tInk, vQ);
  vec4 n1 = texture(tN, p/420.), n2 = texture(tN, p/97.+.37), n3 = texture(tN, p/31.);
  float wear = smoothstep(.56, .78, texture(tN, p/900.+.21).g);
  vec4 n4 = texture(tN, p/vec2(37.,190.)+.6);                                       // long shallow tool marks
  float h = (n1.g-.5)*2.6 + (n4.r-.5)*.55 + (n3.b-.5)*.42 - smoothstep(.62,.95,n2.a)*.7*smoothstep(.55,.7,n1.r);
  float ax = abs(p.x - uDoor.x), gold = 0., bronze = 0., f = uRow.w;
  if (ax < uDoor.y && p.y > uDoor.z) {                                             // a leaf of the door
    float e = min(uDoor.y - ax, p.y - uDoor.z);
    float band = smoothstep(0., 2.4, e - f*.14)*smoothstep(0., 2.4, f*.66 - e);
    h = mix(h, h*.3 + 5., band); bronze = band;
    h += 2.2*bead(e - f*.88, 2.2); bronze = max(bronze, step(abs(e - f*.88), 2.2));
    vec2 cc = (uClear.xy+uClear.zw)*.5, ch = (uClear.zw-uClear.xy)*.5;
    float panel = boxd(p, cc, ch, 12.), inner = step(f*1.0, e);
    if (inner > .5) {
      float k = (p.y - uRow.x)/uRow.y, line = abs(fract(k+.5)-.5)*uRow.y;
      if (panel > 6. && k > -.3 && k < uRow.z + .3) h -= 2.*groove(line, 1.5);
      h -= 2.4*groove(panel - 3., 1.7);
      if (panel < 0.) h = h*.7 - .8*smoothstep(0., -6., panel);
    }
  } else {                                                                          // the frame around it
    float jx = ax - uDoor.y, up = uDoor.z - p.y;
    if (p.y > uDoor.z) { h += 2.*bead(jx - f*.35, 3.); h -= 2.*groove(jx - f*.7, 1.6); }
    else { h += 2.*bead(up - f*.35, 3.); h -= 2.*groove(up - f*.7, 1.6); }
  }
  h -= ink.r*uSink*(1. - .55*wear) + wear*(n2.a-.3)*1.6;
  vec2 hq = (p - uHead.xy)/uHead.zw;
  if (all(greaterThan(hq, vec2(0.))) && all(lessThan(hq, vec2(1.)))) {              // the headline: a V-shaped cut
    float d = texture(tHead, hq).r;
    if (d > 0.) { gold = smoothstep(.1, .9, d); h = mix(h, h*.25 - d*.92 + (n2.r-.5)*.5 + (n3.r-.5)*.22, gold); bronze = 0.; }
  }
  oH = pack(h);
  oM = vec4(gold, ink.b, ink.g, bronze);
}`;
  const FINISH = `
in vec2 vQ; uniform sampler2D tH, tM; uniform float uMs;
layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;
ivec2 lim; bool wrap;
float H(ivec2 p){ vec2 a = texelFetch(tH, clamp(p, ivec2(0), lim), 0).rg*255.; return (a.x*256.+a.y)/65535.*56.-40.; }
void main(){
  lim = textureSize(tH, 0) - 1; ivec2 p = ivec2(gl_FragCoord.xy);
  float c = H(p), hx = (H(p+ivec2(1,0))-H(p-ivec2(1,0)))*.5*uMs, hy = (H(p+ivec2(0,1))-H(p-ivec2(0,1)))*.5*uMs, s = 0.;
  vec3 n = normalize(vec3(-hx, hy, 1.));
  for (int i = 0; i < 18; i++) {
    float a = float(i)*2.399963, r = (1.5 + 13.*float(i)/17.)*uMs;
    s += max(0., (H(p + ivec2(vec2(cos(a), sin(a))*r)) - c)*uMs/r - .04);
  }
  oA = vec4(n.xy*.5+.5, sat((c+28.)/40.), 1./(1.+s*.42));
  oB = texelFetch(tM, p, 0);
}`;

  /* ---- light ---- */
  const LIGHT = `
uniform vec3 uCam; uniform float uTime; uniform sampler2D tN;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
vec3 lit(vec3 n, vec3 v, vec3 l, vec3 alb, float metal, float rough){
  vec3 h = normalize(v+l);
  float nl = max(dot(n,l),0.), nv = max(dot(n,v),.02), nh = max(dot(n,h),0.), a = rough*rough, a2 = a*a, d = nh*nh*(a2-1.)+1.;
  float k = (rough+1.)*(rough+1.)*.125, g = .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
  vec3 f0 = mix(vec3(.045), alb, metal), f = f0 + (1.-f0)*pow(1.-max(dot(v,h),0.), 5.);
  return (alb*(1.-metal)/PI + min(a2/(PI*d*d), 60.)*g*f)*nl;
}
vec3 env(vec3 r, float rough){                       // what polished metal sees: wet floor, a ring of fires between columns, painted ceiling
  vec3 c = mix(vec3(.022,.018,.014), vec3(.035,.06,.15), smoothstep(-.2,.9,r.y));
  float ring = exp(-pow((r.y+.02)*2.7, 2.)), bars = mix(.5+.5*sin(atan(r.x, r.z)*9.+1.3), .5, rough);
  return c + vec3(1.,.48,.15)*(ring*bars*1.5 + .10);
}
`;
  const MESH_V = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT; layout(location=3) in vec2 aU; layout(location=4) in vec4 aI;
uniform mat4 uVP, uM; out vec3 vP, vN, vT; out vec2 vU; flat out float vS;
void main(){
  float c = cos(aI.z), s = sin(aI.z); mat3 r = mat3(uM)*mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vP = (uM*vec4(mat3(c,0.,-s, 0.,1.,0., s,0.,c)*aP + vec3(aI.x,0.,aI.y), 1.)).xyz;
  vN = r*aN; vT = r*aT; vU = aU; vS = aI.w;
  gl_Position = uVP*vec4(vP, 1.);
}`;
  const GATE_F = LIGHT + `
in vec3 vP, vN, vT; in vec2 vU; uniform sampler2D tA, tB, tId, tHeat;
uniform vec2 uSize; uniform float uPx, uSeam, uLow; uniform vec3 uLp[3], uLc[3], uAmb;
out vec4 o;
float hgt(vec2 uv){ return textureLod(tA, uv, 0.).b*40.-28.; }
void main(){
  if (vP.y < -.25) discard;
  bool face = vU.x >= 0.;
  vec3 N = normalize(vN), T = normalize(vT), B = cross(N,T), V = normalize(uCam-vP);
  vec4 a = vec4(.5,.5,.7,1.), b = vec4(0.); float heat = 0.;
  if (face) {
    a = texture(tA, vU); b = texture(tB, vU);
    vec2 id = texture(tId, vU).rg*255.; int k = int(id.x*256.+id.y+.5);
    if (k > 0) heat = texelFetch(tHeat, ivec2(k & 63, k >> 6), 0).r;
  }
  float off = heat*b.g;                              // a sign close to the light turns into its hex value
  vec2 g = (a.rg*2.-1.)*(1.-off); a.a = mix(a.a, 1., off);
  vec3 n = normalize(T*g.x + B*g.y + N*sqrt(max(.02, 1.-dot(g,g))));
  vec4 n1 = texture(tN, vU*uSize/260.), n2 = texture(tN, vU*uSize/57.);
  float cut = b.g*(1.-off);
  vec3 alb = mix(vec3(.052,.054,.066), vec3(.110,.102,.102), n1.r*.7+n2.b*.4);
  alb = mix(alb, vec3(.40,.345,.27)*(.7+.6*n2.r), cut*.70);
  float rough = mix(.50+.22*n2.g, .82, cut), metal = 0.;
  vec3 br = mix(vec3(.30,.17,.075), vec3(.10,.17,.14), smoothstep(.5,.72,n1.g)*.75);
  alb = mix(alb, br, b.a); metal = mix(metal, .85, b.a); rough = mix(rough, .46+.2*n2.r, b.a);
  float worn = smoothstep(.70,.80,n2.g+n1.a*.12);
  float gold = b.r*(1.-worn*.55);
  alb = mix(alb, vec3(1.,.66,.25), gold); metal = mix(metal, 1., gold); rough = mix(rough, .25+.18*n2.r, gold);
  vec3 c = alb*(1.-metal)*uAmb*(.65+.5*n.y)*a.a;
  c += env(reflect(-V,n), rough)*mix(vec3(.02), alb, metal)*a.a*a.a*mix(.16, 1., gold);
  float h0 = face ? a.b*40.-28. : 0., jit = ign(gl_FragCoord.xy);
  for (int i = 0; i < 3; i++) {
    vec3 L = uLp[i]-vP; float d2 = dot(L,L), inv = 1./(d2+.06); vec3 I = uLc[i]*inv; L *= inversesqrt(d2);
    if (dot(L,N) < -.02 || max(I.r,I.g) < .0016) continue;
    float sh = 1.;
    if (face && uLow < .5) {                         // march through the relief towards the light
      vec2 l2 = vec2(dot(L,T), -dot(L,B)); float len = length(l2); l2 /= len;
      float rise = max(dot(L,N), .03)/len, far = min((9.-h0)/rise, 46.), occ = 0.;
      for (int s = 0; s < 12; s++) {
        float t = far*(float(s)+jit)/12.; t = t*t/far*.75 + t*.25 + .7;
        occ = max(occ, (hgt(vU + l2*t/uSize) - h0 - rise*t)/(.6+t*.10));
      }
      sh = 1. - sat(occ*1.15);
    }
    c += lit(n, V, L, alb, metal, rough)*I*sh*PI*mix(a.a, 1., .4);
  }
  float s0 = abs(vP.x);                              // light escaping between the two leaves
  vec3 Ls = normalize(vec3(-vP.x, (uCam.y-vP.y)*.06, .10+s0*.10));
  c += lit(n, V, Ls, alb, metal, rough)*vec3(1.,.70,.34)*uSeam*.9/(1.+s0*s0*26.)*a.a;
  vec3 hexc = vec3(.10,.95,.80);
  c += hexc*heat*(b.b*2.6 + b.g*.012);
  if (!face) c *= .8;
  o = vec4(c, 1.);
}`;

  /* ---- the hall: one map of carved signs for columns and walls ---- */
  const HALL_RELIEF = RELIEF_TOOLS + `
in vec2 vQ; uniform sampler2D tInk, tN; uniform vec2 uSize;
void main(){                                         // 100 units to the metre, y down from the capital
  vec2 p = vQ*uSize; vec4 ink = texture(tInk, vQ); float y = uSize.y - p.y, paint = 0.;
  float h = (texture(tN, vQ*vec2(2.,3.)).g-.5)*2.5 + (texture(tN, vQ*vec2(9.,14.)).b-.5)*.8;
  float col = uSize.x/10., x = mod(p.x, col);
  if (y > 120. && y < 610.) h -= 2.*groove(min(x, col-x), 1.6);
  for (int i = 0; i < 6; i++) h += 6.*bead(y - 640. - float(i)*13., 5.5);
  if (y > 634. && y < 712.) paint = .35;
  if (y > 715.) { float u = abs(mod(p.x, col*.5)/(col*.5) - .5)*2., t = (y-715.)/105.; float leaf = smoothstep(.0,.12, 1.-u-t*t*.85); h += leaf*5. - 3.*groove(1.-u-t*t*.85, .1); paint = mix(.9, .6, leaf); }
  if (y < 100.) { float u = abs(mod(p.x, col)/col - .5)*2., t = y/100.; float leaf = smoothstep(.0,.1, 1.-u-t); h += leaf*4.; paint = mix(.0, .6, leaf); }
  h -= 3.*groove(y-110., 2.) + 3.*groove(y-622., 2.);
  oH = pack(h - ink.r*5.5); oM = vec4(0., ink.b, p.y < 366. || p.y > 580. ? ink.b : 0., paint);
}`;
  const FIRES = `
uniform vec4 uHall;                                  // first fire z, spacing, fire x, number
uniform vec3 uFog, uTorch, uTorchC, uDoorX, uDoorS; uniform float uFogK, uEnd;
vec3 door(int i){ return i == 0 ? vec3(1.,.62,.20) : i == 1 ? vec3(1.,.27,.05) : vec3(.10,.85,.70); }
vec3 glow(vec3 p, vec3 n, vec3 V, vec3 alb, float metal, float rough){
  vec3 c = vec3(0.); float k0 = floor((uHall.x - p.z)/uHall.y);
  for (int j = 0; j < 2; j++) { float k = k0 + float(j); if (k < 0. || k >= uHall.w) continue;
    float f = .86 + .09*sin(uTime*11. + k*5.) + .05*sin(uTime*23. + k*3.);
    for (int s = -1; s < 2; s += 2) { vec3 L = vec3(uHall.z*float(s), 1.75, uHall.x - k*uHall.y) - p; float d2 = dot(L,L);
      c += lit(n, V, L*inversesqrt(d2), alb, metal, rough)*vec3(1.,.50,.19)*f*17./(d2+.6); } }
  vec3 T = uTorch - p; float t2 = dot(T,T); c += lit(n, V, T*inversesqrt(t2), alb, metal, rough)*uTorchC*6./(t2+.6);
  for (int i = 0; i < 3; i++) { vec3 L = vec3(uDoorX[i], 2.2, uEnd+.4) - p; float d2 = dot(L,L); c += lit(n, V, L*inversesqrt(d2), alb, metal, rough)*door(i)*20./(d2+3.); }
  return c;
}
vec3 mist(vec3 c, float d){ return mix(uFog, c, exp(-d*uFogK)); }
`;
  const HALL_F = LIGHT + FIRES + `
in vec3 vP, vN, vT; in vec2 vU; uniform sampler2D tA, tB, tSigns; uniform int uMode; out vec4 o;
float star(vec2 p){ float a = atan(p.x, p.y), r = length(p), k = PI/2.5; a = abs(mod(a + k*.5, k) - k*.5); return r*cos(a) - .088 + r*sin(a)*2.3*.62; }
float box2(vec2 p, vec2 h){ vec2 q = abs(p)-h; return length(max(q,0.)) + min(max(q.x,q.y),0.); }
float seg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b*sat(dot(p,b)/dot(b,b))); }
vec3 inside(int i, vec2 q, vec3 rd){                 // what stands behind each doorway; q: metres from the middle of the threshold
  vec3 p = vec3(q, 0.); float w = uDoorS.x, H = uDoorS.y;
  if (i == 1) {                                      // desert night, a derrick and its flare
    float up = rd.y/-rd.z; vec2 f = p.xy + rd.xy/-rd.z*9.; vec3 c = mix(vec3(.55,.14,.03), vec3(.025,.02,.06), smoothstep(-.02,.22,up));
    float fl = .8+.2*texture(tN, vec2(uTime*.4, .2)).r; vec2 fc = vec2(1.55, 5.4); vec2 d = f-fc; d.x += (texture(tN, vec2(.3, f.y*.10-uTime*.5)).r-.5)*max(0.,d.y)*1.6;
    c += vec3(1.,.36,.06)*fl*1.6/(1.+dot(d,d)*1.3); c += vec3(6.,2.6,.6)*fl*smoothstep(.42,.0,length(d*vec2(1.5,.62)-vec2(0.,.45))-.12);
    float l = 9., x = f.x+.9, h = f.y;
    for (int s = -1; s < 2; s += 2) l = min(l, seg(vec2(x,h), vec2(float(s)*1.15,.3), vec2(float(s)*.22,6.)));
    float n = floor(h/.8), y0 = n*.8, a = mix(1.15,.22,sat((y0-.3)/5.7)), b = mix(1.15,.22,sat((y0+.5)/5.7));
    if (h > .3 && h < 6.) l = min(l, min(seg(vec2(x,h), vec2(-a,y0), vec2(b,y0+.8)), min(seg(vec2(x,h), vec2(a,y0), vec2(-b,y0+.8)), seg(vec2(x,h), vec2(-a,y0), vec2(a,y0)))));
    l = min(l, seg(vec2(f.x,h), vec2(1.55,0.), vec2(1.55,5.2))); c *= smoothstep(.02,.07,l);
    float dune = .75 + .35*sin(f.x*.55+1.) + .12*sin(f.x*1.7); return mix(vec3(.05,.014,.006), c, smoothstep(0.,.06,f.y-dune));
  }
  vec3 inv = 1./rd; float deep = 11.;                // a corridor: walls, floor, ceiling, far end
  float tx = ((rd.x > 0. ? w : -w) - q.x)*inv.x, ty = ((rd.y > 0. ? H : 0.) - q.y)*inv.y, tz = -deep*inv.z, t = min(tx, min(ty, tz)); p += rd*t;
  float fade = exp(p.z*.13); vec2 uv = tx < ty && tx < tz ? vec2(-p.z, p.y) : ty < tz ? vec2(p.x + w, -p.z) : p.xy + vec2(w, 0.);
  if (i == 0) {                                      // shelves of rolled papyri
    vec2 g = uv/vec2(.26,.26), id = floor(g), f = fract(g)-.5; float r = length(f), k = fract(sin(dot(id, vec2(12.9,78.2)))*43758.5);
    float roll = smoothstep(.45,.38,r)*(.45+.55*smoothstep(.1,.5,abs(sin(r*32.)))), shelf = step(.42, abs(f.y));
    vec3 c = mix(vec3(.05,.022,.007), vec3(1.,.62,.25)*(.35+.65*k), roll*step(.12,k)); c = mix(c, vec3(.35,.17,.05), shelf);
    if (ty < tx && ty < tz) c = vec3(.35,.19,.06)*(.5+.5*texture(tN, p.xz*.3).r);
    return c*(.12+.75*fade) + vec3(1.,.55,.17)*.9*(1.-fade)*exp(-length(p.xy-vec2(0.,1.9))*.55);
  }
  vec2 g = (tz < tx && tz < ty) ? uv/.3 : vec2(uv.x + uTime*.9, uv.y)/.3; if (ty < tx && ty < tz) g = vec2(uv.y + uTime*.9, uv.x)/.3;
  vec2 id = floor(g), f = fract(g); float k = fract(sin(dot(id, vec2(41.3,17.7)))*9731.7), v = floor(fract(k*7.3)*16.);
  f.y = 1.-f.y; float ink = smoothstep(.40,.62, textureLod(tSigns, (vec2(16.+v,16.)+clamp(f*1.1-.05,.03,.97))/vec2(32.,17.), 1.).r);
  return vec3(.10,.95,.78)*(ink*(.25+1.6*k*k)*(.2+fade) + .05) + vec3(.25,1.,.9)*1.2*(1.-fade)*exp(-length(p.xy-vec2(0.,1.8))*.7);
}
void main(){
  if (vP.y < -.02) discard;
  vec3 N = normalize(vN), T = normalize(vT), B = cross(N,T), D = uCam-vP; float dist = length(D); vec3 V = D/dist, n = N, alb, e = vec3(0.); float metal = 0., rough = .75, ao = 1.;
  if (uMode == 0) {                                  // carved and painted
    vec4 a = texture(tA, vU), b = texture(tB, vU); vec2 g = a.rg*2.-1.; ao = a.a; n = normalize(T*g.x + B*g.y + N*sqrt(max(.02,1.-dot(g,g))));
    float r = texture(tN, vU*vec2(3.,5.)).r; alb = vec3(.36,.26,.17)*(.6+.7*r);
    alb = mix(alb, vec3(.12,.16,.26), step(.5,b.a)*.45*smoothstep(.25,.6,r+.12)); alb *= mix(1., .55, b.g);
    float near = 1.-smoothstep(1.2,3.1,length(vP-uTorch)), run = smoothstep(.93,1.,sin(vP.y*.8 + vS_(vP) + uTime*.55)); e = vec3(.09,.85,.70)*b.b*(near*1.5 + run*.22);
  } else if (uMode == 1) {                           // ceiling: gold stars on blue
    vec2 q = vP.xz/.74; q.x += .5*mod(floor(q.y),2.); float s = 1.-smoothstep(0.,.03+dist*.0012, star(fract(q)-.5));
    alb = mix(vec3(.012,.035,.16), vec3(1.,.66,.25), s); metal = s*.9; rough = mix(.8,.36,s); e = vec3(1.,.6,.2)*s*.05 + vec3(.002,.006,.026);
  } else if (uMode == 2) {                           // plain blocks
    alb = vec3(.33,.24,.16)*(.55+.8*texture(tN, vP.zy*.17+vP.x*.1).g); ao = .8;
  } else {                                           // the end wall and its three doorways
    vec4 a = texture(tA, vU), b = texture(tB, vU); vec2 g = a.rg*2.-1.; float r = texture(tN, vP.xy*.21).r; alb = vec3(.34,.25,.17)*(.55+.7*r); g *= .0; vec2 fr = vec2(0.); float px = dist*.0012;
    for (int i = 0; i < 3; i++) {
      vec2 q = vP.xy - vec2(uDoorX[i], 0.); vec2 h = vec2(uDoorS.x, uDoorS.y*.5); float d = box2(q-vec2(0.,h.y), h);
      if (d < px) {
        vec3 rd = -V; float s = ((rd.x > 0. ? uDoorS.x : -uDoorS.x)-q.x)/rd.x, s2 = rd.y > 0. ? (uDoorS.y-q.y)/rd.y : 1e3, dz = .7/-rd.z; vec3 c;
        float hot = uDoorS.z == float(i) ? 1. : .62;
        if (min(s,s2) < dz) c = door(i)*.55*(.4+.6*r)*exp(-(dz-min(s,s2))*1.2); else c = inside(i, q + rd.xy*dz, rd);
        o = vec4(mist(c*hot, dist*.3), 1.); return;
      }
      if (d < .62) { e *= 0.; g *= 0.; float fl = smoothstep(.0,.05,d)*smoothstep(.62,.57,d); alb = mix(alb, vec3(.30,.20,.12)*(.7+.5*r), fl); if (d < .09) { alb = vec3(1.,.64,.24); metal = 1.; rough = .34; }
        if (d > .50) { g = normalize(q-vec2(0.,h.y)+.001)*.5; } e += door(i)*.10*exp(-d*3.); }
    }
    n = normalize(T*g.x + B*g.y + N*sqrt(max(.02,1.-dot(g,g))));
  }
  vec3 c = alb*vec3(.040,.058,.115)*(.7+.3*n.y)*ao*(1.-metal) + glow(vP, n, V, alb, metal, rough)*ao + e;
  if (metal > .1) c += env(reflect(-V,n), rough)*alb*metal*.6;
  o = vec4(mist(c, dist), 1.);
}`;
  /* solid gold numerals: the letter's distance field, extruded and bevelled, walked per pixel */
  const GOLD_V = `
layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec4 uAt, uBox; out vec3 vL; out vec3 vP;
void main(){ vL = aP*uBox.xyz; vP = vL + uAt.xyz; gl_Position = uVP*vec4(vP,1.); }`;
  const GOLD_F = LIGHT + FIRES + `
in vec3 vL, vP; uniform sampler2D tNum; uniform vec4 uAt, uBox; uniform float uPix; out vec4 o;
float D(vec3 p){ vec2 uv = p.xy/uBox.xy*vec2(.5,-.5)+.5; float d = textureLod(tNum, clamp(uv,.002,.998), 0.).r*uBox.w, z = abs(p.z)-uBox.z*.96; return max(max(d, z), (d+z+.13)*.7071); }
void main(){
  vec3 rd = normalize(vP-uCam), p = vL, lo = (-uBox.xyz-p)/rd, hi = (uBox.xyz-p)/rd, e = max(lo,hi); float end = min(e.x,min(e.y,e.z)), t = 0., near = 1e3, d = 0., tn = 0.;
  for (int i = 0; i < 44; i++) { d = D(p+rd*t); if (d < near) { near = d; tn = t; } if (d < .003 || t > end) break; t += max(d*.85,.004); }
  float px = length(vP-uCam)*uPix, a = (1.-smoothstep(0.,px*1.6,near))*(1.-smoothstep(8.2,11.4,uCam.z-uAt.z)); if (a < .01) discard;
  p += rd*tn; if (p.y+uAt.y < 0.) discard;
  vec2 h = vec2(.006,0.); vec3 n = normalize(vec3(D(p+h.xyy)-D(p-h.xyy), D(p+h.yxy)-D(p-h.yxy), D(p+h.yyx)-D(p-h.yyx))), V = -rd, w = p+uAt.xyz;
  float r = texture(tN, w.xy*.55).r, ro = .20+.16*r; vec3 alb = vec3(1.,.66,.25);
  vec3 c = env(reflect(rd,n), ro)*alb*1.15 + glow(w, n, V, alb, 1., ro+.08);
  o = vec4(mist(c, length(w-uCam))*a, a);
}`;

  /* ---- water ---- */
  const WATER_F = LIGHT + `
in vec3 vP; uniform sampler2D tRefl; uniform vec2 uRes; uniform vec4 uRing[8]; uniform vec3 uLp[3], uLc[3], uFog; uniform float uFogK;
out vec4 o;
void main(){
  vec2 w = vP.xz; float dist = length(uCam-vP);
  vec2 g = (texture(tN, w*.21 + vec2(uTime*.012, uTime*.017)).rg - .5)*.050 + (texture(tN, w*.083 - vec2(uTime*.009, -uTime*.006)).gr - .5)*.060;
  for (int i = 0; i < 8; i++) {
    float t = uTime - uRing[i].z; if (t < 0. || t > 5.) continue;
    vec2 d = w - uRing[i].xy; float r = length(d)+.001, x = (r - t*1.15)*7.;
    g += d/r*sin(x*1.6)*exp(-x*x*.10)*uRing[i].w*.10*exp(-t*.75)*smoothstep(0.,.25,t);
  }
  g *= 1./(1.+dist*.05);
  vec3 n = normalize(vec3(-g.x*2., 1., -g.y*2.)), V = (uCam-vP)/dist;
  vec2 uv = gl_FragCoord.xy/uRes, amp = vec2(.55, 1.25)*g*(2.2/(1.+dist*.09));
  vec3 r = vec3(0.); float jit = ign(gl_FragCoord.xy);
  for (int i = 0; i < 4; i++) { float k = (float(i)+jit)*.25; r += textureLod(tRefl, uv + amp*(.45+.9*k) + vec2(0., -.006*k), 1.).rgb; }
  r *= .25;
  float f = .10 + .82*pow(1.-max(dot(V,n),0.), 3.2);
  vec3 c = r*f*vec3(.86,.95,1.) + vec3(.002,.004,.009);
  for (int i = 0; i < 3; i++) { vec3 L = uLp[i]-vP; float d2 = dot(L,L); c += lit(n, V, L*inversesqrt(d2), vec3(.01), 0., .10)*uLc[i]/(d2+.3)*.35; }
  c = mix(uFog, c, exp(-dist*uFogK));
  o = vec4(c, 1.);
}`;

  /* ---- fire and its glow ---- */
  const SPRITE_V = `
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; layout(location=2) in vec4 aEtc;   // xyz width | rgb seed | height kind - -
uniform mat4 uVP; uniform vec3 uCam; out vec2 vQ; out vec4 vC; flat out float vK;
void main(){
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 f = uCam - aPos.xyz; vec3 r = normalize(vec3(f.z, 0., -f.x)), u = vec3(0.,1.,0.);
  if (aEtc.y > .5) u = normalize(cross(normalize(f), r));
  vec3 p = aPos.xyz + r*(q.x-.5)*aPos.w + u*(aEtc.y > .5 ? q.y-.5 : q.y)*aEtc.x;
  vQ = q; vC = aCol; vK = aEtc.y; gl_Position = uVP*vec4(p, 1.);
}`;
  const SPRITE_F = `
in vec2 vQ; in vec4 vC; flat in float vK; uniform sampler2D tN; uniform float uTime; out vec4 o;
void main(){
  if (vK > .5) { float r = length(vQ-.5)*2.; float g = max(0., 1.-r); o = vec4(vC.rgb*g*g*(.35+.65*g*g*g), 0.); return; }
  vec2 p = vec2(vQ.x*2.-1., vQ.y); float t = uTime*.9 + vC.a*13.;
  float a = texture(tN, vec2(p.x*.16+vC.a, p.y*.30 - t*.42)).r - .5, b = texture(tN, vec2(p.x*.38+vC.a*3.1, p.y*.66 - t*.9)).g - .5;
  float x = p.x + (a*1.25 + b*.55)*(.15+p.y*1.15), y = p.y + b*.16;
  float w = .60*pow(max(0., 1.-y), .72)*smoothstep(-.03, .16, y);
  float f = smoothstep(0., .9, 1. - abs(x)/max(w, .001));
  f *= 1. - smoothstep(.62, 1., y);
  vec3 c = mix(vec3(1.,.13,.015), vec3(1.,.42,.08), smoothstep(.08,.5,f)); c = mix(c, vec3(1.,.80,.42), smoothstep(.45,1.,f*(1.25-y*.5)));
  o = vec4(c*f*f*vC.rgb, 0.);
}`;

  /* ---- plain metal (lamps) ---- */
  const METAL_F = LIGHT + `
in vec3 vP, vN, vT; uniform vec3 uLp[3], uLc[3], uAlb; uniform float uRough; out vec4 o;
void main(){
  if (vP.y < -.05) discard;
  vec3 n = normalize(vN), V = normalize(uCam-vP), c = env(reflect(-V,n), uRough)*uAlb*.7;
  for (int i = 0; i < 3; i++) { vec3 L = uLp[i]-vP; float d2 = dot(L,L); c += lit(n, V, L*inversesqrt(d2), uAlb, .9, uRough)*uLc[i]/(d2+.1)*PI*.5; }
  o = vec4(c, 1.);
}`;

  /* ---- after the scene: glow, shafts, film ---- */
  const DOWN_F = `
in vec2 vQ; uniform sampler2D tS; uniform vec2 uT; uniform float uCut; out vec4 o;
vec3 s(vec2 d){ return min(texture(tS, vQ+d*uT).rgb, vec3(40.)); }
void main(){
  vec3 c = s(vec2(0.))*.25 + (s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125 + (s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;
  if (uCut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(0., l-uCut)/(l+.0001); }
  o = vec4(c, 1.);
}`;
  const UP_F = `
in vec2 vQ; uniform sampler2D tS, tL; uniform vec2 uT; uniform float uK; out vec4 o;
void main(){
  vec3 c = texture(tS, vQ).rgb*4.;
  for (int i = 0; i < 4; i++) { float a = float(i)*1.5708; c += texture(tS, vQ+vec2(cos(a),sin(a))*uT).rgb*2. + texture(tS, vQ+vec2(cos(a+.7854),sin(a+.7854))*1.414*uT).rgb; }
  o = vec4(texture(tL, vQ).rgb + c/16.*uK, 1.);
}`;
  const SHAFT_F = `
in vec2 vQ; uniform sampler2D tS; uniform vec2 uC; uniform float uLen; out vec4 o;
void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 10; i++) { float k = float(i)/10., a = 1.-k*.55; c += texture(tS, mix(vQ, uC, k*uLen)).rgb*a; w += a; } o = vec4(c/w, 1.); }`;
  const FILM_F = `
in vec2 vQ; uniform sampler2D tS, tG, tShaft; uniform vec2 uRes; uniform float uTime, uGlow, uShaft, uExp, uFade; out vec4 o;
float r1(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 c = texture(tS, vQ).rgb + texture(tG, vQ).rgb*uGlow + texture(tShaft, vQ).rgb*uShaft;
  vec2 e = vQ-.5; c *= uExp*(1. - dot(e,e)*.55)*uFade;
  c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c = mix(c*12.92, 1.055*pow(max(c, vec3(.0031308)), vec3(1./2.4))-.055, step(.0031308, c));
  c += (r1(gl_FragCoord.xy + fract(uTime)*61.) - .5)*.028;
  o = vec4(c, 1.);
}`;

  /* ================================================================ small GL layer */
  const progs = {};
  const build = (name, vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p); progs[name] = { p, name };
  };
  build('ink', INK_V, INK_F); build('gateRelief', FLAT_V, GATE_RELIEF); build('finish', FLAT_V, FINISH);
  build('gate', MESH_V, GATE_F); build('water', MESH_V, WATER_F); build('metal', MESH_V, METAL_F); build('sprite', SPRITE_V, SPRITE_F);
  build('hallRelief', FLAT_V, HALL_RELIEF); build('hall', MESH_V, HALL_F.replace('vS_(vP)', 'floor(vP.x)*1.7 + floor(vP.z*.18)*2.3')); build('gold', GOLD_V, GOLD_F);
  build('down', FLAT_V, DOWN_F); build('up', FLAT_V, UP_F); build('shaft', FLAT_V, SHAFT_F); build('film', FLAT_V, FILM_F);

  function finishPrograms() {
    for (const k in progs) {
      const P = progs[k], p = P.p;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const logs = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n');
        throw new Error('temple: ' + k + '\n' + (gl.getProgramInfoLog(p) || '') + logs);
      }
      P.u = {}; let unit = 0;
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(p, i), loc = gl.getUniformLocation(p, a.name), name = a.name.replace('[0]', '');
        if (a.type === gl.SAMPLER_2D) { const u = unit++; P.u[name] = t => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, u); }; }
        else if (a.type === gl.INT) P.u[name] = v => gl.uniform1i(loc, v);
        else if (a.type === gl.FLOAT) P.u[name] = v => gl.uniform1f(loc, v);
        else if (a.type === gl.FLOAT_VEC2) P.u[name] = v => gl.uniform2fv(loc, v);
        else if (a.type === gl.FLOAT_VEC3) P.u[name] = v => gl.uniform3fv(loc, v);
        else if (a.type === gl.FLOAT_VEC4) P.u[name] = v => gl.uniform4fv(loc, v);
        else if (a.type === gl.FLOAT_MAT4) P.u[name] = v => gl.uniformMatrix4fv(loc, false, v);
      }
    }
  }
  const use = (name, vals) => { const P = progs[name]; gl.useProgram(P.p); set(name, vals); };
  const set = (name, vals) => { const u = progs[name].u; for (const k in vals) if (u[k]) u[k](vals[k]); };

  function texture(w, h, fmt, opt = {}) {
    const t = gl.createTexture(), [inner, ext, type] = fmt;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, ext, type, opt.data || null);
    const wrap = opt.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE, mag = opt.nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, opt.repeatX ? gl.REPEAT : wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.mips ? gl.LINEAR_MIPMAP_LINEAR : mag);
    if (opt.mips && opt.data) gl.generateMipmap(gl.TEXTURE_2D);
    t.w = w; t.h = h; return t;
  }
  const RGBA8 = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], R8 = [gl.R8, gl.RED, gl.UNSIGNED_BYTE], HDR = [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], R16F = [gl.R16F, gl.RED, gl.FLOAT];
  function frame(textures, depth) {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (depth) { const r = f.depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, textures[0].w, textures[0].h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    f.tex = textures; f.w = textures[0].w; f.h = textures[0].h; return f;
  }
  const drop = f => { if (!f) return; f.tex.forEach(t => gl.deleteTexture(t)); if (f.depth) gl.deleteRenderbuffer(f.depth); gl.deleteFramebuffer(f); };
  const into = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w || f.w, h || f.h); };
  const none = gl.createVertexArray();
  const full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const filter = t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, coarse ? 4 : 8); };

  /* meshes: position, normal, tangent, uv */
  class Mesh {
    constructor() { this.v = []; this.i = []; }
    quad(p, du, dv, uv) {                              // uv: [u0,v0,u1,v1], or nothing for a face without relief
      const n = cross(du, dv), k = this.v.length / 11, [u0, v0, u1, v1] = uv || [-1, -1, -1, -1], nn = norm(n), t = norm(du);
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => this.v.push(p[0] + du[0] * a + dv[0] * b, p[1] + du[1] * a + dv[1] * b, p[2] + du[2] * a + dv[2] * b, ...nn, ...t, u0 + (u1 - u0) * a, v0 + (v1 - v0) * b));
      this.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); return this;
    }
    lathe(profile, seg, uvOf) {                        // [[radius, y], ...] turned around the y axis
      const base = this.v.length / 11, rows = profile.length;
      for (let j = 0; j < rows; j++) {
        const a = profile[Math.max(0, j - 1)], b = profile[Math.min(rows - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
        for (let i = 0; i <= seg; i++) {
          const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), uv = uvOf ? uvOf(i / seg, profile[j][1]) : [-1, -1];
          this.v.push(profile[j][0] * s, profile[j][1], profile[j][0] * c, s * dy / l, -dr / l, c * dy / l, c, 0, -s, uv[0], uv[1]);
        }
      }
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < seg; i++) { const k = base + j * (seg + 1) + i; this.i.push(k, k + 1, k + seg + 1, k + seg + 1, k + 1, k + seg + 2); }
      return this;
    }
    done(instances) {
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW);
      [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.i), gl.STATIC_DRAW);
      this.count = this.i.length; this.vao = vao; this.bufs = [vb, ib]; this.n = 0;
      if (instances) {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instances), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(4, 1); this.n = instances.length / 4; this.bufs.push(b);
      }
      gl.bindVertexArray(null); this.v = this.i = null; return this;
    }
    draw() { gl.bindVertexArray(this.vao); if (this.n) gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0, this.n); else { gl.vertexAttrib4f(4, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); } }
    free() { gl.deleteVertexArray(this.vao); this.bufs.forEach(b => gl.deleteBuffer(b)); }
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const frustum = (l, r, b, t, n, f) => new Float32Array([2 * n / (r - l), 0, 0, 0, 0, 2 * n / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
  const turn = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]); };

  /* ================================================================ materials made on the CPU */
  function noiseTile(n = 256) {                        // four tiling noises: soft, large, grain, veins
    const out = new Uint8Array(n * n * 4); let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const layer = (cells) => { const g = Float32Array.from({ length: cells * cells }, rnd); return (x, y) => {
      const fx = x / n * cells, fy = y / n * cells, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      return mix(mix(g[y0 * cells + x0], g[y0 * cells + x1], a), mix(g[y1 * cells + x0], g[y1 * cells + x1], a), b); }; };
    const sum = (cells, ridge) => { const ls = cells.map(layer), w = cells.map((_, i) => .5 ** i), tot = w.reduce((a, b) => a + b); return (x, y) => ls.reduce((a, l, i) => a + (ridge ? 1 - Math.abs(l(x, y) * 2 - 1) : l(x, y)) * w[i], 0) / tot; };
    const ch = [sum([8, 16, 32, 64, 128]), sum([4, 8, 16, 32]), sum([64, 128, 256]), sum([6, 12, 24, 48], true)], gain = [1.7, 1.5, 1.2, 1.3];
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) out[i++] = clamp(((ch[c](x, y) - .5) * gain[c] + .5) * 255, 0, 255);
    return texture(n, n, RGBA8, { data: out, repeat: true, mips: true });
  }

  /* distance to the edge for every pixel inside the letters (Felzenszwalb and Huttenlocher) */
  function insideDistance(alpha, w, h) {
    const INF = 1e9, g = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
    for (let i = 0; i < g.length; i++) { const a = alpha[i * 4 + 3] / 255; g[i] = a >= 1 ? INF : a > .5 ? (a - .5) ** 2 : 0; }
    const pass = (start, step, len) => {
      for (let q = 0; q < len; q++) f[q] = g[start + q * step];
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < len; q++) {
        let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      for (let q = 0, j = 0; q < len; q++) { while (z[j + 1] < q) j++; const r = v[j]; g[start + q * step] = f[r] + (q - r) * (q - r); }
    };
    for (let x = 0; x < w; x++) pass(x, w, h);
    for (let y = 0; y < h; y++) pass(y * w, 1, w);
    for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i]);
    return g;
  }
  const words = el => {                                // every word of an element, with its place on the page
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (b.width) out.push({ text: m[0], b }); }
    return out;
  };

  /* ================================================================ layout: page pixels to metres */
  const L = {};                                        // everything that depends on the window
  let N0, tSigns, tFigs, bytes;
  const VIEW = 9, FLOOR = -1.15, BACK = 9.6, EYE = 1.7, TOP = 6.72;    // metres: view height at the door, lowest line, distance, eye height, top of the door
  let gate = null, small = {};

  function measure() {
    const r = stage.getBoundingClientRect(), W = r.width, H = r.height;
    L.W = W; L.H = H; L.m = VIEW / H; L.aspect = W / H;
    L.half = W * L.m / 2;
    L.dw = clamp(L.half * .775, L.half - .42 > 1.4 ? 1.4 : 1, 6.2); if (L.aspect < .8) L.dw = L.half - .2;
    L.lamp = L.half * (L.aspect < .8 ? .93 : .90) * (BACK - 1.35) / BACK;
    root.style.setProperty('--door', 2 * L.dw / L.m + 'px');
    L.tall = L.aspect < .8; L.x1 = L.tall ? 2.75 : 3.9; L.fireX = L.x1 - (L.tall ? .35 : .1); L.numX = Math.min(2.15, .469 * 6.3 * L.aspect * .46);
    L.py = y => H - (y - FLOOR) / L.m; L.px = x => W / 2 + x / L.m;
  }

  function makeGate() {
    const { W, H, m } = L, copy = document.querySelector('.hero-copy'), h1 = copy.querySelector('h1'), o = copy.getBoundingClientRect();
    const box = b => ({ x0: b.left - o.left, y0: b.top - o.top, x1: b.right - o.left, y1: b.bottom - o.top });
    /* the clear stone behind the text */
    const clear = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, grow = b => { clear.x0 = Math.min(clear.x0, b.x0); clear.y0 = Math.min(clear.y0, b.y0); clear.x1 = Math.max(clear.x1, b.x1); clear.y1 = Math.max(clear.y1, b.y1); };
    [...copy.children].forEach(c => { if (!c.classList.contains('hero-note') && c.offsetHeight) words(c).forEach(w => grow(box(w.b))); });
    copy.querySelectorAll('.hero-cta-row a').forEach(b => { if (b.offsetHeight) grow(box(b.getBoundingClientRect())); });
    const ms = Math.min(2600 / W, Math.sqrt((coarse ? 2.2e6 : 3.2e6) / (W * H)), Math.max(1.3, Math.min(2, devicePixelRatio) * 1.2)), mw = Math.round(W * ms), mh = Math.round(H * ms);
    const dw = L.dw / m, cx = W / 2, top = L.py(TOP), water = L.py(0), f = clamp(.30 / m, 12, dw * .12);
    const want = clamp(H * .052, 30, 52), usable = dw - f * 1.35, cols = Math.max(2, Math.round(usable / want)), s = usable / cols;
    const y0 = top + f * 1.25, rows = Math.max(1, Math.floor((water - 6 - y0) / (s * 1.05))), pitch = (water - 6 - y0) / rows;
    const pad = 20, C = [Math.max(cx - dw + f * 1.05, clear.x0 - pad), clear.y0 - pad * .8, Math.min(cx + dw - f * 1.05, clear.x1 + pad), clear.y1 + pad];
    C[0] = Math.min(C[0], W - C[2]); C[2] = W - C[0];                       // the panel is centred on the seam
    /* one sign for each byte, row by row across both leaves, then down the frame */
    const inst = [], spots = []; let at = 0;
    const sign = (x, y, size, depth = 1) => { const b = bytes[at++ % bytes.length]; spots.push([(x - cx) * m, FLOOR + (H - y) * m]); inst.push(x, y, size, size, b, 0, spots.length, depth); };
    for (let r = 0; r < rows; r++) for (let side = -1; side < 2; side += 2) for (let c = 0; c < cols; c++) {
      const x = side < 0 ? cx - dw + f * 1.05 + (c + .5) * s : cx + f * .3 + (c + .5) * s, y = y0 + (r + .5) * pitch;
      if (x + s / 2 > C[0] - 2 && x - s / 2 < C[2] + 2 && y + pitch / 2 > C[1] - 2 && y - pitch / 2 < C[3] + 2) continue;
      sign(x, y, Math.min(s, pitch) * .97);
    }
    const jamb = W / 2 - dw - f;
    if (jamb > s * .8) for (const side of [-1, 1]) for (let c = 0; c < Math.ceil(jamb / (s * 1.12)); c++) for (let y = top - f * .3; y < water; y += s * 1.1) sign(cx + side * (dw + f * 1.15 + (c + .5) * s * 1.12), y + s * .5, s);
    /* draw: signs, relief, then normals, height and shade */
    const ink = frame([texture(mw, mh, RGBA8), texture(mw, mh, RGBA8, { nearest: true })]);
    into(ink); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    use('ink', { uSize: [W, H], tSigns, tFigs }); stamp(inst);
    /* the headline, at the size and place the page gave it */
    const ws = words(h1), cs = getComputedStyle(h1), k = Math.min(1.6, ms * 1.05), hb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    ws.forEach(w => { const b = box(w.b); hb.x0 = Math.min(hb.x0, b.x0 - 6); hb.y0 = Math.min(hb.y0, b.y0 - 6); hb.x1 = Math.max(hb.x1, b.x1 + 6); hb.y1 = Math.max(hb.y1, b.y1 + 6); });
    const hw = Math.max(2, Math.ceil((hb.x1 - hb.x0) * k)), hh = Math.max(2, Math.ceil((hb.y1 - hb.y0) * k)), cv = document.createElement('canvas'), c2 = cv.getContext('2d', { willReadFrequently: true });
    cv.width = hw; cv.height = hh; c2.scale(k, k); c2.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c2.textBaseline = 'alphabetic'; c2.direction = cs.direction; c2.textAlign = 'left';
    if ('letterSpacing' in c2) c2.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    ws.forEach(({ text, b }) => { const t = c2.measureText(text); c2.save(); c2.translate(b.left - o.left - hb.x0, b.top - o.top - hb.y0 + (t.fontBoundingBoxAscent || b.height * .8)); c2.scale(b.width / t.width, 1); c2.fillText(text, 0, 0); c2.restore(); });
    const d = insideDistance(c2.getImageData(0, 0, hw, hh).data, hw, hh); for (let i = 0; i < d.length; i++) d[i] /= k;
    const tHead = texture(hw, hh, R16F, { data: d });
    const raw = frame([texture(mw, mh, RGBA8, { nearest: true }), texture(mw, mh, RGBA8)]); into(raw);
    use('gateRelief', { tInk: ink.tex[0], tHead, tN: N0, uSize: [W, H], uHead: [hb.x0, hb.y0, hb.x1 - hb.x0, hb.y1 - hb.y0], uDoor: [cx, dw, top, water], uClear: C, uRow: [y0, pitch, rows, f], uSink: s * .15 }); full();
    const map = frame([texture(mw, mh, RGBA8, { mips: true }), texture(mw, mh, RGBA8, { mips: true })]); into(map);
    use('finish', { tH: raw.tex[0], tM: raw.tex[1], uMs: ms }); full(); map.tex.forEach(filter);
    gl.deleteTexture(ink.tex[0]); gl.deleteTexture(tHead); drop(raw); gl.deleteFramebuffer(ink);

    /* geometry */
    const uv = (x0, y1, x1, y0m) => [L.px(x0) / W, L.py(y1) / H, L.px(x1) / W, L.py(y0m) / H], gap = .022, len = L.dw - gap, low = -.3, thick = .32, Z = .42;
    const leaf = side => { const a = side < 0 ? 0 : -len, X = side * L.dw, M = new Mesh();
      M.quad([a, low, 0], [len, 0, 0], [0, TOP - low, 0], uv(X + a, low, X + a + len, TOP));
      M.quad([a + len, low, -thick], [-len, 0, 0], [0, TOP - low, 0]);
      const e = side < 0 ? len : -len; M.quad([e, low, side < 0 ? 0 : -thick], [0, 0, side < 0 ? -thick : thick], [0, TOP - low, 0]);
      return M.done(); };
    const far = Math.max(L.half * 1.3, L.dw + 2), hi = VIEW + FLOOR + .6, F = new Mesh();
    F.quad([-far, low, Z], [far - L.dw, 0, 0], [0, hi - low, 0], uv(-far, low, -L.dw, hi)).quad([L.dw, low, Z], [far - L.dw, 0, 0], [0, hi - low, 0], uv(L.dw, low, far, hi));
    F.quad([-L.dw, TOP, Z], [2 * L.dw, 0, 0], [0, hi - TOP, 0], uv(-L.dw, TOP, L.dw, hi));
    F.quad([-L.dw, low, Z], [0, 0, -Z - .5], [0, TOP - low, 0]).quad([L.dw, low, -.5], [0, 0, Z + .5], [0, TOP - low, 0]).quad([-L.dw, TOP, Z], [0, 0, -Z - .5], [2 * L.dw, 0, 0]);
    const old = gate;
    gate = { map, id: ink.tex[1], leaves: [leaf(-1), leaf(1)], frame: F.done(), spots, heat: new Float32Array(spots.length + 1), data: new Uint8Array(64 * Math.ceil((spots.length + 1) / 64)) };
    gate.tHeat = texture(64, gate.data.length / 64, R8, { data: gate.data, nearest: true });
    if (old) { drop(old.map); gl.deleteTexture(old.id); gl.deleteTexture(old.tHeat); [...old.leaves, old.frame].forEach(x => x.free()); }
  }
  function stamp(inst) {                               // draws signs into the current frame
    const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STREAM_DRAW);
    for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, 1); }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, inst.length / 8); gl.bindVertexArray(null); gl.deleteVertexArray(vao); gl.deleteBuffer(b);
  }

  /* things that do not depend on the window */
  function makeProps() {
    small.lamp = new Mesh().lathe([[0, 0], [.34, 0], [.34, .05], [.10, .14], [.055, .5], [.05, .9], [.09, .98], [.20, 1.02], [.36, 1.14], [.43, 1.30], [.40, 1.30], [.30, 1.18], [0, 1.12]], 28);
    small.water = new Mesh().quad([-40, 0, 14], [80, 0, 0], [0, 0, -110]).done();
    small.spr = { vao: gl.createVertexArray(), buf: gl.createBuffer() };
    gl.bindVertexArray(small.spr.vao); gl.bindBuffer(gl.ARRAY_BUFFER, small.spr.buf);
    for (const l of [0, 1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, l * 16); gl.vertexAttribDivisor(l, 1); }
  }

  /* ================================================================ the hall */
  const ROW = 5.6, ROWS = 7, FIRST = -7, FIRE0 = -9.8, FIRES_N = 4, END = -50, ROOF = 9.3;
  let hall = null;
  function hallMap() {
    const w = 580, h = 820, ms = coarse ? 1.6 : 2.4, mw = Math.round(w * ms), mh = Math.round(h * ms), inst = []; let at = 700;
    for (let c = 0; c < 10; c++) for (let r = 0; r < 9; r++) if (r < 3 || r > 6) inst.push((c + .5) * 58, 235 + r * 53, 49, 49, bytes[at++ % bytes.length], 0, 0, 1);
    [0, 1, 2].forEach(i => inst.push(97 + i * 193, 235 + 4.5 * 53 + 27, 205, 205, [0, 1, 2][i], 1, 0, 1.15));
    const ink = frame([texture(mw, mh, RGBA8), texture(mw, mh, RGBA8)]); into(ink); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    use('ink', { uSize: [w, h], tSigns, tFigs }); stamp(inst);
    const raw = frame([texture(mw, mh, RGBA8, { nearest: true }), texture(mw, mh, RGBA8)]); into(raw); use('hallRelief', { tInk: ink.tex[0], tN: N0, uSize: [w, h] }); full();
    const map = frame([texture(mw, mh, RGBA8, { mips: true, repeatX: true }), texture(mw, mh, RGBA8, { mips: true, repeatX: true })]); into(map); use('finish', { tH: raw.tex[0], tM: raw.tex[1], uMs: ms }); full(); map.tex.forEach(filter);
    drop(ink); drop(raw); small.hall = map;
    small.nums = [...document.querySelectorAll('.results li')].map(li => {                        // the numerals, from the page
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), font = '800 170px ' + getComputedStyle(document.documentElement).getPropertyValue('--display'), txt = li.dataset.mark || li.textContent.trim().slice(0, 3), pad = 26;
      g.font = font; const m = g.measureText(txt), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent, cw = Math.ceil(m.width + pad * 2), ch = Math.ceil(up + dn + pad * 2); c.width = cw; c.height = ch; g.font = font; g.fillText(txt, pad, pad + up);
      const a = g.getImageData(0, 0, cw, ch).data, inn = insideDistance(a, cw, ch), inv = a.slice(); for (let i = 3; i < inv.length; i += 4) inv[i] = 255 - inv[i];
      const out = insideDistance(inv, cw, ch); for (let i = 0; i < out.length; i++) out[i] -= inn[i];
      return { t: texture(cw, ch, R16F, { data: out }), w: cw, h: ch, pad };
    });
    small.box = new Mesh().quad([-1, -1, 1], [2, 0, 0], [0, 2, 0]).quad([1, -1, -1], [-2, 0, 0], [0, 2, 0]).quad([1, -1, 1], [0, 0, -2], [0, 2, 0]).quad([-1, -1, -1], [0, 0, 2], [0, 2, 0]).quad([-1, 1, 1], [2, 0, 0], [0, 0, -2]).quad([-1, -1, -1], [2, 0, 0], [0, 0, 2]).done();
  }
  function makeHall() {
    const tall = L.tall, x1 = L.x1, x2 = x1 + 4.4, xw = x2 + 3, spots = []; for (let i = 0; i < ROWS; i++) for (const x of [-x2, -x1, x1, x2]) spots.push(x, FIRST - i * ROW, i + x, 0);
    if (hall) [hall.cols, hall.walls, hall.roof, hall.plain, hall.end, hall.lamps].forEach(m => m.free());
    const plain = new Mesh(); for (const x of [-x2, -x1, x1, x2]) plain.quad([x + .62, 8.3, 0], [0, 0, END], [0, 1.1, 0]).quad([x - .62, 8.3, END], [0, 0, -END], [0, 1.1, 0]).quad([x - .62, 8.3, END], [1.24, 0, 0], [0, 0, -END]);
    const lamp = []; for (let i = 0; i < FIRES_N; i++) for (const s of [-1, 1]) lamp.push(s * L.fireX, FIRE0 - i * ROW * 2, 0, 0);
    hall = {
      cols: new Mesh().lathe([[1.22, -.1], [1.22, .22], [1.1, .3], [.80, .32], [.93, .9], [.93, 1.6], [.84, 5], [.78, 6.3], [.80, 7], [.86, 7.3], [1.02, 7.65], [1.30, 7.95], [1.52, 8.12], [1.5, 8.2], [.7, 8.21]], coarse ? 28 : 40, (u, y) => [u, 1 - clamp(y / 8.2, 0, 1)]).done(spots),
      walls: new Mesh().quad([-xw, -.1, 0], [0, 0, END], [0, 9.6, 0], [0, 1, -END / 6.8, 0]).quad([xw, -.1, END], [0, 0, -END], [0, 9.6, 0], [0, 1, -END / 6.8, 0]).done(),
      roof: new Mesh().quad([-xw, ROOF, END], [2 * xw, 0, 0], [0, 0, -END]).done(), plain: plain.done(),
      end: new Mesh().quad([-xw - 6, -.1, END], [2 * xw + 12, 0, 0], [0, 9.6, 0], [0, 1, (2 * xw + 12) / 6.8, 0]).done(), lamps: Object.assign(new Mesh(), { v: [...small.lamp.v], i: [...small.lamp.i] }).done(lamp)
    };
    small.nums.forEach((n, i) => { const size = tall ? 1.55 : 2.05, k = size / (n.h - n.pad * 2), side = i % 2 ? 1 : -1; n.box = [n.w * k / 2, n.h * k / 2, .30, k]; const wmax = tall ? 1.35 : 2; if (n.box[0] > wmax) { const f = wmax / n.box[0]; n.box[0] *= f; n.box[1] *= f; n.box[3] *= f; }
      n.at = [tall ? side * .25 : side * L.numX, tall ? 2.05 : n.box[1] - n.pad * n.box[3] - .08 + .15, FIRST - ROW * (1.5 + i), 0]; });
  }

  /* ================================================================ the way through: page sections to camera positions */
  function route() {
    const top = el => { const r = el.getBoundingClientRect(), j = journey.getBoundingClientRect(); return [r.top - j.top, r.height]; }, H = innerHeight, k = [], hero = top(document.querySelector('.hero')), pin = Math.max(1, hero[1] - H);
    const G = { T: VIEW / 2 / BACK, s: (FLOOR + VIEW / 2 - EYE) / BACK, x: 0 }, T = L.tall ? .60 : .469, near = L.tall ? 6.6 : 6.3;
    k.push({ y: 0, z: BACK, ...G }, { y: pin * .3, z: BACK - .6, ...G }, { y: pin, z: 1.5, T, s: .10, x: 0 });
    document.querySelectorAll('.results li').forEach((li, i) => { const [y, h] = top(li); k.push({ y: y + h / 2 - H / 2, z: FIRST - ROW * (1.5 + i) + near, T, s: L.tall ? -.10 : .05, x: 0 }); });
    const cards = [...document.querySelectorAll('.path')].filter(c => c.offsetHeight), P = top(document.querySelector('.paths'));
    const back = L.tall ? 6.4 : 9.5; L.doorX = [-4.1, 0, 4.1];
    if (L.tall) { L.doorX = [-3.5, 0, 3.5]; k.push({ y: mix(k[k.length - 1].y, P[0], .75), z: FIRST - ROW * (ROWS - 1) - 2, T, s: -.12, x: 0 }); /* past the last column before turning aside */ cards.forEach((c, i) => { const [y, h] = top(c); k.push({ y: y + h - H, z: END + back, T, s: -.12, x: L.doorX[i] }); }); }
    else { const f = 2 * T * back / H; cards.forEach((c, i) => { const r = c.getBoundingClientRect(); L.doorX[i] = (r.left + r.width / 2 - L.W / 2) * f; }); if (L.doorX[0] > L.doorX[2]) S.mirror = 1; k.push({ y: P[0], z: END + back, T, s: -.062, x: 0 }); }
    L.keys = k; L.pin = pin; L.end = P[0] + P[1];
  }
  function where(y) { const k = L.keys; let i = 0; while (i < k.length - 2 && y > k[i + 1].y) i++; const a = k[i], b = k[i + 1], t = clamp((y - a.y) / Math.max(1, b.y - a.y), 0, 1), o = {}; for (const n of ['z', 'T', 's', 'x']) o[n] = mix(a[n], b[n], n === 'x' ? ease(0, 1, t) : t); return o; }

  /* ================================================================ frame buffers */
  let FB = null, scale = 1;
  function makeFrames() {
    const cap = coarse ? 1.1e6 : 1.9e6, d = Math.min(devicePixelRatio || 1, 2), css = L.W * L.H, k = Math.min(d, Math.sqrt(cap / css)) * scale;
    const w = Math.max(2, Math.round(L.W * k)), h = Math.max(2, Math.round(L.H * k)), out = Math.min(d, 1.5);
    canvas.width = Math.round(L.W * out); canvas.height = Math.round(L.H * out);
    if (FB) { gl.deleteFramebuffer(FB.ms); FB.rb.forEach(r => gl.deleteRenderbuffer(r)); [FB.scene, FB.refl, ...FB.down, ...FB.up, ...FB.shaft].forEach(drop); }
    const ms = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], n = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0])[0] || 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, a], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, rb[i]); });
    const chain = []; for (let i = 1, a = w, b = h; i < 7; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push([a, b]); }
    const hdr = ([a, b]) => frame([texture(a, b, HDR)]);
    FB = { ms, rb, w, h, scene: hdr([w, h]), refl: frame([texture(Math.max(2, w >> 1), Math.max(2, h >> 1), HDR, { mips: true })], true), down: chain.map(hdr), up: chain.slice(0, -1).map(hdr), shaft: [hdr(chain[1]), hdr(chain[1])] };
  }

  /* ================================================================ state */
  const copyEl = document.querySelector('.hero-copy');
  const S = { y0: 0, jump: 1, copy: 1, hand: [0, 2, 0], hot: -1, t: 0, open: 0, x: 0, y: 0, ptr: { x: .5, y: .45, live: 0 }, torch: [-3, 4, .8], rings: new Float32Array(32).fill(-99), ring: 0, waves: [], born: 0, zoom: 0 };
  const cam = { p: [0, EYE, BACK], vp: I4, mvp: I4 };
  const WARM = [1, .50, .17], TORCH = [1, .67, .34];

  function pose() {                                    // at the door the picture plane stays fixed while the eye moves a little, so the headline holds still
    const w = where(S.y0), g = 1 - ease(.0, .5, S.open), ox = S.x * mix(L.tall ? .15 : .42, .32, g), oy = S.y * .10, x = w.x + ox, y = EYE + oy, z = w.z, n = .08, a = w.T * L.aspect, dx = -ox * g / BACK, dy = -oy * g / BACK;
    cam.p = [x, y, z]; cam.T = w.T; cam.s = w.s; cam.x = w.x;
    const P = frustum((dx - a) * n, (dx + a) * n, (w.s + dy - w.T) * n, (w.s + dy + w.T) * n, n, 90), yaw = -S.x * .05 * (1 - g), v = mul(turn(0, 0, 0, -yaw), Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]));
    cam.vp = mul(P, v); const flip = Float32Array.from(I4); flip[5] = -1; cam.mvp = mul(cam.vp, flip);
  }

  function step(dt) {
    S.t += dt; const goal = clamp(-journey.getBoundingClientRect().top, 0, L.end); S.y0 += (goal - S.y0) * (S.jump ? 1 : 1 - Math.exp(-dt * 8)); S.jump = 0;
    S.open = ease(L.pin * .10, L.pin * .92, S.y0); const c = 1 - ease(0, L.pin * .16, goal);
    if (c !== S.copy) { S.copy = c; copyEl.style.opacity = c; copyEl.style.visibility = c < .02 ? 'hidden' : ''; }
    const p = S.ptr, idle = p.live < S.t - 3.5, t = S.t;
    const tx = idle ? Math.sin(t * .33 + 3.6) * Math.min(L.half * .62, 3.4) : (p.x - .5) * 2 * L.half, ty = idle ? 4.35 + Math.sin(t * .51) * 1.15 : FLOOR + (1 - p.y) * VIEW, k = 1 - Math.exp(-dt * (idle ? 1.6 : 9));
    S.torch[0] += (tx - S.torch[0]) * k; S.torch[1] += (Math.max(.3, ty) - S.torch[1]) * k; S.torch[2] = .78;
    const f = 4.2, hx = idle ? Math.sin(t * .4) * .5 : p.x * 2 - 1, hy = idle ? .1 + Math.sin(t * .63) * .3 : 1 - p.y * 2; S.hand = [cam.p[0] + hx * f * (cam.T || .47) * L.aspect, Math.max(.35, EYE + ((cam.s || 0) + hy * (cam.T || .47)) * f), cam.p[2] - f];
    const ex = idle ? 0 : p.x * 2 - 1, ey = idle ? 0 : 1 - p.y * 2; S.x += (ex - S.x) * (1 - Math.exp(-dt * 2.5)); S.y += (ey - S.y) * (1 - Math.exp(-dt * 2.5));
    /* signs near the light, and the ring of light that runs over the door on arrival and on a click */
    if (S.open > .6) return;
    const G = gate, R = 1.18, R0 = .52; S.waves = S.waves.filter(w => t - w.t < 5);
    for (let i = 0; i < G.spots.length; i++) {
      const [x, y] = G.spots[i], d = Math.hypot(x - S.torch[0], y - S.torch[1]); let want = 1 - ease(R0, R, d);
      for (const w of S.waves) { const r = Math.hypot(x - w.x, y - w.y) - (t - w.t) * w.v; want = Math.max(want, 1 - ease(.1, .75, Math.abs(r))); }
      const h = G.heat[i + 1]; G.heat[i + 1] = want > h ? h + (want - h) * (1 - Math.exp(-dt * 14)) : Math.max(want, h - dt * .9);
      G.data[i + 1] = G.heat[i + 1] * 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, G.tHeat); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, G.data.length / 64, gl.RED, gl.UNSIGNED_BYTE, G.data);
  }

  function lights() {
    const t = S.t, fl = s => .82 + .11 * Math.sin(t * 11.3 + s * 5) + .07 * Math.sin(t * 23.7 + s * 9) + .05 * Math.sin(t * 5.1 + s), on = a => ease(a, a + .9, S.t);
    const bx = L.lamp, bz = 1.35, pw = L.tall ? 1.9 : 8.5, A = pw * on(.5) * fl(1), B = pw * on(.75) * fl(2), Q = 1.75 * on(.15) * (.93 + .07 * fl(3));
    S.fire = [[-bx, bz, on(.5), .13], [bx, bz, on(.75), .71]];
    return { uLp: new Float32Array([...S.torch, -bx, 1.72, bz, bx, 1.72, bz]), uLc: new Float32Array([...TORCH.map(c => c * Q), ...WARM.map(c => c * A), ...WARM.map(c => c * B)]) };
  }

  function sprites(vp, cp) {
    const v = [], fires = S.y0 < L.pin * 1.3 ? [...S.fire] : [];
    if (S.open > 0) for (let i = 0; i < FIRES_N; i++) for (const s of [-1, 1]) fires.push([s * L.fireX, FIRE0 - i * ROW * 2, 1, i * .23 + (s > 0 ? .1 : .5)]);
    if (S.open > .01 && S.open < 1) { const b = Math.sin(Math.PI * Math.min(1, S.open * 1.15)); v.push(0, 3.2, -4, 9, 1.1 * b, .62 * b, .24 * b, 0, 11, 1, 0, 0); }
    for (const [x, z, k, seed] of fires) { v.push(x, 1.24, z, .74, 7 * k, 7 * k, 7 * k, seed, 1.25, 0, 0, 0); v.push(x, 1.75, z, 5.4, .30 * k, .125 * k, .035 * k, 0, 5.4, 1, 0, 0); }
    const s = small.spr; gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    use('sprite', { uVP: vp, uCam: cp, uTime: S.t, tN: N0 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.length / 12);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  const FOG = [.0085, .012, .024];
  const air = () => ({ uHall: [FIRE0, ROW * 2, L.fireX, FIRES_N], uFog: FOG, uFogK: .026, uTorch: S.hand, uTorchC: TORCH, uDoorX: L.doorX, uDoorS: [L.tall ? 1.05 : 1.3, L.tall ? 3.7 : 3.5, S.hot], uEnd: END, uTime: S.t, tN: N0 });
  function world(vp, cp, lit, low) {
    if (S.y0 < L.pin * 1.6) {
      use('gate', { uVP: vp, uM: I4, uCam: cp, uTime: S.t, tN: N0, tA: gate.map.tex[0], tB: gate.map.tex[1], tId: gate.id, tHeat: gate.tHeat, uSize: [L.W, L.H], uPx: 1 / L.m, uSeam: 1.1 + S.open * 5, uLow: low, uAmb: [.085, .115, .22], ...lit });
      const a = S.open * 1.5; gate.frame.draw(); set('gate', { uM: turn(-L.dw, 0, 0, a) }); gate.leaves[0].draw(); set('gate', { uM: turn(L.dw, 0, 0, -a) }); gate.leaves[1].draw();
      use('metal', { uVP: vp, uM: I4, uCam: cp, uAlb: [.46, .27, .11], uRough: .38, tN: N0, ...lit }); small.lamps.draw();
    }
    if (S.open <= 0) return;
    use('hall', { uVP: vp, uM: I4, uCam: cp, tA: small.hall.tex[0], tB: small.hall.tex[1], tSigns, uMode: 0, ...air() }); hall.cols.draw(); hall.walls.draw();
    set('hall', { uMode: 1 }); hall.roof.draw(); set('hall', { uMode: 2 }); hall.plain.draw(); set('hall', { uMode: 3 }); hall.end.draw();
    use('metal', { uVP: vp, uM: I4, uCam: cp, uAlb: [.46, .27, .11], uRough: .38, tN: N0, ...lit }); hall.lamps.draw();
  }
  function numerals(vp, cp) {
    if (S.open <= 0) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.frontFace(cp[1] < 0 ? gl.CW : gl.CCW);
    use('gold', { uVP: vp, uCam: cp, uPix: 2 * cam.T / FB.h, ...air() });
    for (let i = small.nums.length - 1; i >= 0; i--) { const n = small.nums[i]; if (n.at[2] > cam.p[2] - .4) continue; set('gold', { tNum: n.t, uAt: n.at, uBox: n.box }); small.box.draw(); }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  function render() {
    pose(); const lit = lights();
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(...FOG, 1);
    const eye = new Float32Array(cam.p), low = new Float32Array([cam.p[0], -cam.p[1], cam.p[2]]);
    into(FB.refl); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world(cam.mvp, low, lit, 1); numerals(cam.mvp, low); sprites(cam.mvp, low);
    gl.bindTexture(gl.TEXTURE_2D, FB.refl.tex[0]); gl.generateMipmap(gl.TEXTURE_2D);
    into(FB.ms, FB.w, FB.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world(cam.vp, eye, lit, 0);
    use('water', { uVP: cam.vp, uM: I4, uCam: eye, uTime: S.t, tN: N0, tRefl: FB.refl.tex[0], uRes: [FB.w, FB.h], uRing: S.rings, uFog: FOG, uFogK: .02, ...lit }); small.water.draw();
    numerals(cam.vp, eye); sprites(cam.vp, eye);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.scene); gl.blitFramebuffer(0, 0, FB.w, FB.h, 0, 0, FB.w, FB.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    let src = FB.scene; FB.down.forEach((f, i) => { into(f); use('down', { tS: src.tex[0], uT: [1 / src.w, 1 / src.h], uCut: i ? 0 : .55 }); full(); src = f; });
    for (let i = FB.up.length - 1; i >= 0; i--) { into(FB.up[i]); use('up', { tS: src.tex[0], tL: FB.down[i].tex[0], uT: [1 / src.w, 1 / src.h], uK: .92 }); full(); src = FB.up[i]; }
    const ray = S.open > .01 && S.open < 1 ? Math.sin(Math.PI * S.open) * .3 : 0;             // shafts of light only while the door is opening
    if (ray) { let a = FB.down[1]; FB.shaft.forEach((f, i) => { into(f); use('shaft', { tS: a.tex[0], uC: [.5, .5 - cam.s / cam.T * .5 + .12], uLen: i ? .1 : .8 }); full(); a = f; }); }
    into(null, canvas.width, canvas.height);
    use('film', { tS: FB.scene.tex[0], tG: FB.up[0].tex[0], tShaft: FB.shaft[1].tex[0], uRes: [canvas.width, canvas.height], uTime: S.t, uGlow: .10, uShaft: ray, uExp: 1.2, uFade: ease(0, .8, S.t) }); full();
  }

  /* ================================================================ start */
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const sheet = img => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  async function firstBytes(url, n) {                  // reads the start of the file and lets go of the rest
    try {
      const res = await fetch(url), rd = res.ok && res.body && res.body.getReader(), out = []; if (!rd) throw 0;
      while (out.length < n) { const { done, value } = await rd.read(); if (done) break; for (let i = 0; i < value.length && out.length < n; i++) out.push(value[i]); }
      rd.cancel().catch(() => {}); if (out.length > 64) return Uint8Array.from(out);
    } catch (e) { /* fall through to the page's own text */ }
    return new TextEncoder().encode(document.body.textContent.replace(/\s+/g, ' ').slice(0, n));
  }
  const compiled = () => new Promise(ok => { const look = () => { if (parallel) for (const k in progs) if (!gl.getProgramParameter(progs[k].p, parallel.COMPLETION_STATUS_KHR)) return setTimeout(look, 30); ok(); }; look(); });

  async function start() {
    root.classList.add('temple-on');
    const cv = document.querySelector('.hero a[download]'), h1 = document.querySelector('.hero h1'), cs = getComputedStyle(h1);
    const [signs, figs, head] = await Promise.all([image('assets/signs.webp'), image('assets/figures.webp'), firstBytes(cv ? cv.href : '', 2048), document.fonts.load(`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, h1.textContent), document.fonts.ready, compiled()]);
    finishPrograms(); bytes = head; tSigns = sheet(signs); tFigs = sheet(figs); N0 = noiseTile();
    measure(); makeProps(); layout(); stage.append(canvas); S.waves.push({ x: 0, y: 4.2, t: .7, v: 3.6 });
    if (forced) window.temple = { S, L, cam, render, step, layout, gate: () => gate, FB: () => FB, frame: dt => { step(dt); render(); } };
    /* draw only while the scene is on screen; lower the resolution step by step if the machine cannot keep up */
    let last = 0, seen = true, raf = 0, slow = 0, count = 0;
    const tick = now => {
      raf = 0; if (!seen || document.hidden || gl.isContextLost()) { last = 0; return; }
      const ms = last ? now - last : 16; last = now;
      if (!forced || !window.temple.hold) { step(Math.min(.05, ms / 1000)); render(); }
      if (!forced && ms < 250 && ++count > 20) { slow += ms; if (count === 65) { if (slow / 45 > 24 && scale > .45) { scale *= .8; makeFrames(); } slow = 0; count = 0; } }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(stage);
    document.addEventListener('visibilitychange', wake); wake();
    let timer = 0, was = L.W + 'x' + L.H; const redo = () => { clearTimeout(timer); timer = setTimeout(() => { const r = stage.getBoundingClientRect(), k = r.width + 'x' + r.height; if (k !== was) { was = k; layout(); } else route(); }, 180); };
    addEventListener('resize', redo); new ResizeObserver(redo).observe(journey);
    canvas.addEventListener('webglcontextlost', () => { root.classList.remove('temple-on'); canvas.remove(); copyEl.style.cssText = ''; });
  }
  function layout() {
    measure(); const bx = L.lamp; if (small.lamps) small.lamps.free();
    small.lamps = Object.assign(new Mesh(), { v: [...small.lamp.v], i: [...small.lamp.i] }).done([-bx, 1.35, 0, 0, bx, 1.35, 0, 0]);
    makeGate(); if (!small.hall) hallMap(); makeHall(); route(); makeFrames(); S.jump = 1;
  }
  document.querySelectorAll('.path').forEach(c => { const i = () => [...document.querySelectorAll('.path')].filter(x => x.offsetHeight).indexOf(c), on = () => { S.hot = i(); }, off = () => { S.hot = -1; }; c.addEventListener('pointerenter', on); c.addEventListener('focus', on); c.addEventListener('pointerleave', off); c.addEventListener('blur', off); });
  addEventListener('pointerdown', e => {               // a ring of light on the door, a ripple in the hall
    if (!gate) return; const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (S.open < .3) S.waves.push({ x: (x - .5) * 2 * L.half, y: FLOOR + (1 - y) * VIEW, t: S.t, v: 4.5 });
    const up = cam.s + (1 - y * 2) * cam.T; if (up < -.05) { const d = cam.p[1] / -up; S.rings.set([cam.p[0] + (x * 2 - 1) * cam.T * L.aspect * d, cam.p[2] - d, S.t, 1], S.ring++ % 8 * 4); }
  }, { passive: true });
  addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); S.ptr.x = (e.clientX - r.left) / r.width; S.ptr.y = (e.clientY - r.top) / r.height; S.ptr.live = S.t; }, { passive: true });
  start().catch(e => { root.classList.remove('temple-on'); canvas.remove(); if (forced) console.error(e); });
})();
