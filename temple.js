/* The home page's walk: a sealed gate opens on scroll and leads through the hall to the page's sections.
   The two pictures are real paintings of the site; a depth map gives each one volume, so moving the camera moves
   near things more than far ones. WebGL2, no library. Without it the page keeps its still picture and plain layout. */
(() => {
  'use strict';
  const version = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
  const root = document.documentElement, $ = q => document.querySelector(q);
  const walk = $('.walk'), stage = $('.temple'), still = $('.temple-still'), copy = $('.hero-copy'), list = $('.results');
  const mode = /[?&]temple=(\w+)/.exec(location.search), force = mode && mode[1] === 'force';
  if (!walk || !stage || !window.ResizeObserver || (mode && mode[1] === 'off')) return;
  if (!force && (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData))) return;

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
  if (!gl) return;

  const RATIO = 1376 / 768, GX = 344, GY = 192;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const zOf = (d, near, far) => 1 / (d * (1 / near - 1 / far) + 1 / far);
  const GATE = { near: 1, far: 2.3 }, HALL = { near: .9, far: 7 }, WALL = zOf(.06, GATE.near, GATE.far);

  /* ---------- shaders ---------- */
  const VERT = `#version 300 es
  layout(location=0) in vec3 pos; layout(location=1) in vec2 uvIn;
  uniform vec3 cam; uniform vec4 lens; /* scale x, scale y, shift x, shift y */ uniform vec2 hinge; /* side, angle */
  out vec2 uv; out float leaf, turn;
  float hingeX(float v){ float t = clamp((v * 768. - 191.) / 460., 0., 1.); float x = hinge.x < 0. ? mix(566., 555., t) : mix(811., 822., t); return (x / 1376. - .5) * ${(RATIO * WALL).toFixed(5)}; }
  void main(){
    vec3 p = pos; uv = uvIn; leaf = 0.; turn = 0.;
    if (hinge.x != 0.) { leaf = pos.z; turn = hinge.y; p = vec3(hingeX(uvIn.y) + pos.x * cos(turn), pos.y, ${WALL.toFixed(5)} + abs(pos.x) * sin(turn)); }
    p -= cam; gl_Position = vec4(p.x * lens.x + lens.z * p.z, p.y * lens.y + lens.w * p.z, p.z * 1.002 - .06, p.z);
  }`;
  const FRAG = `#version 300 es
  precision highp float;
  in vec2 uv; in float leaf, turn; out vec4 o;
  uniform sampler2D img, msk; uniform float t, gate, open, fade, side, edge, tall; uniform vec2 px, torch;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){
    vec2 s = gl_FragCoord.xy / px; float alpha = 1.;
    vec2 q = uv * vec2(1376., 768.);
    if (gate > .5 && gate < 1.5) {   /* the frame: cut the doorway out */
      float k = clamp((q.y - 191.) / 460., 0., 1.), l = mix(566., 555., k), r = mix(811., 822., k);
      float inside = min(min(q.x - l, r - q.x), min(q.y - 191., 651. - q.y));
      alpha = 1. - smoothstep(-.6, .6, inside); if (alpha < .01) discard;
    }
    vec3 k = texture(msk, uv).rgb;
    vec2 fq = uv * vec2(95., 42.); float a = n(fq + vec2(0., t * 3.4)), b = n(fq * 2.1 + vec2(4., t * 5.8));
    vec3 c = texture(img, uv + vec2((a - .5) * .010 + (b - .5) * .005, (b - .35) * .015) * k.r).rgb;
    float flick = .5 * n(vec2(t * 2.6, uv.x * 4.)) + .5 * n(vec2(t * 6.3, uv.x * 4. + 9.));
    c *= 1. + k.b * (flick - .42) * .8; c += vec3(1., .42, .10) * k.b * k.b * flick * .05;
    float teal = k.g * smoothstep(.02, .2, max(c.g, c.b) - c.r * .9);
    if (gate < .5) c += c * teal * smoothstep(.12, 0., abs(fract(uv.y * .7 + uv.x * .12 - t * .07) - .5)) * 1.1;
    else {
      c += c * teal * (.22 + .3 * sin(t * 1.1)) + vec3(.10, .55, .52) * teal * open * .22;
      float d = length((q - vec2(689., 520.)) / vec2(300., 330.));                       /* light let in by the open door */
      if (gate < 1.5) c += c * vec3(.45, 1.15, 1.1) * exp(-d * d * 2.4) * open * .55;
      else { c *= mix(1., .42, smoothstep(.0, 1.5, turn)); c += vec3(.16, .80, .76) * exp(-(1. - leaf) * 9.) * smoothstep(0., .12, turn) * smoothstep(1.3, .3, turn) * .55; }
    }
    vec2 e = (s - torch) * vec2(px.x / px.y, 1.); c *= 1. + vec3(.62, .46, .28) * exp(-dot(e, e) * 9.);   /* the visitor's own light */
    if (edge > 0.) c *= mix(1., smoothstep(0., .17, uv.x) * smoothstep(1., .83, uv.x), edge);
    if (tall > 0. && gate > .5) c *= mix(1., smoothstep(1., .80, uv.y), tall);
    float at = side < 0. ? 1. - s.x : s.x; c *= 1. - abs(side) * (gate > .5 ? .93 * smoothstep(.36, .60, at) : .70 * smoothstep(.42, .80, at));
    c *= 1. - tall * (gate > .5 ? .86 * smoothstep(.62, .34, s.y) : .74 * smoothstep(.42, .20, s.y));
    vec2 v = s - .5; c *= 1. - dot(v, v) * .75;
    c = mix(c, vec3(.047, .039, .035), fade); c += (h(gl_FragCoord.xy + fract(t) * 61.) - .5) * .012;
    o = vec4(c, alpha);
  }`;
  const DUST_V = `#version 300 es
  uniform float t, ratio, go, size; out float a;
  void main(){ float i = float(gl_VertexID); vec4 r = fract(sin(i * vec4(12.99, 78.23, 37.72, 93.98)) * 43758.5);
    float z = fract(r.z - go * .22) * 2.6 + .25; vec2 p = (r.xy * 2. - 1.) * vec2(ratio, 1.) * 1.5 + vec2(sin(t * .13 + i) * .12, sin(t * .17 + i * 2.) * .10 + t * .008);
    p.y = mod(p.y + 1.5, 3.) - 1.5; gl_Position = vec4(p.x / ratio / z, p.y / z, 0., 1.); gl_PointSize = size * (.7 + r.w) / z;
    a = (.35 + .35 * sin(t * (.4 + r.w) + i)) * smoothstep(.25, .6, z) * smoothstep(2.85, 1.6, z); }`;
  const DUST_F = `#version 300 es
  precision mediump float; in float a; uniform float fade; out vec4 o;
  void main(){ float d = length(gl_PointCoord - .5) * 2.; o = vec4(vec3(1., .76, .46) * a * (1. - fade) * .55 * pow(max(0., 1. - d), 1.6), 1.); }`;

  function program(v, f) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (force && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('temple: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const x = gl.getActiveUniform(p, i).name; u[x] = gl.getUniformLocation(p, x); }
    return { p, u };
  }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function texture(im) {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return x;
  }
  /* a (gx × gy) sheet; at(u, v) returns x y z u v */
  function sheet(gx, gy, at) {
    const v = new Float32Array((gx + 1) * (gy + 1) * 5), ix = new Uint32Array(gx * gy * 6); let n = 0;
    for (let j = 0; j <= gy; j++) for (let i = 0; i <= gx; i++, n += 5) v.set(at(i / gx, j / gy, i, j), n);
    n = 0; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const a = j * (gx + 1) + i, b = a + gx + 1; ix[n++] = a; ix[n++] = b; ix[n++] = a + 1; ix[n++] = a + 1; ix[n++] = b; ix[n++] = b + 1; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(null); return { vao, count: ix.length };
  }
  function relief(im, range) {
    const c = document.createElement('canvas'); c.width = GX + 1; c.height = GY + 1; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, GX + 1, GY + 1);
    const d = x.getImageData(0, 0, GX + 1, GY + 1).data;
    return sheet(GX, GY, (u, v, i, j) => { const z = zOf(d[(j * (GX + 1) + i) * 4] / 255, range.near, range.far); return [(u - .5) * RATIO * z, (.5 - v) * z, z, u, v]; });
  }
  /* one door leaf: x is the distance from its hinge, z counts 0 at the hinge to 1 at the meeting edge */
  const leaf = side => sheet(10, 10, (u, v) => {
    const y = mix(191, 651, v), hx = side < 0 ? mix(566, 555, v) : mix(811, 822, v), px = mix(hx, 689, u);
    return [(px - hx) / 1376 * RATIO * WALL, (.5 - y / 768) * WALL, u, px / 1376, y / 768];
  });

  (async () => {
    const [hallPic, gateD, hallD, gateM, hallM] = await Promise.all(['walk-hall.webp', 'walk-gate-depth.png', 'walk-hall-depth.png', 'vault-sealed-live.webp', 'hero-live.webp'].map(f => load('assets/' + f + (version && '?' + version))).concat(still.decode().catch(() => {})));
    const scene = program(VERT, FRAG), dust = program(DUST_V, DUST_F);
    const gate = { mesh: relief(gateD, GATE), img: texture(still), msk: texture(gateM) }, hall = { mesh: relief(hallD, HALL), img: texture(hallPic), msk: texture(hallM) };
    const leaves = [-1, 1].map(s => ({ s, mesh: leaf(s) }));
    const items = [...list.children], rtl = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
    const S = { u: 0, t: 0, mx: 0, my: 0, tx: 0, ty: 0, lx: .5, ly: .5, jump: true }, L = { quality: 1 };

    function layout() {
      const r = stage.getBoundingClientRect(); L.W = r.width; L.H = r.height; L.vh = innerHeight; L.ratio = L.W / L.H; L.tall = L.ratio < .95 || L.W < 700;
      const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (L.W * L.H))) * L.quality; canvas.width = Math.round(L.W * d); canvas.height = Math.round(L.H * d);
      const top = walk.getBoundingClientRect().top; L.stops = []; L.end = (walk.offsetHeight - L.H) / L.vh; L.top = top + scrollY;
      const first = (list.getBoundingClientRect().top - top) / L.vh, pitch = items.length > 1 ? parseFloat(getComputedStyle(list).getPropertyValue('--pitch')) / 100 : 1;
      items.forEach((_, i) => L.stops.push(first + i * pitch));
    }

    function step(dt) {
      const want = clamp((scrollY - L.top) / L.vh, 0, L.end + .2); S.u = S.jump ? want : mix(S.u, want, 1 - Math.exp(-dt * 9)); S.t += dt;
      const e = S.jump ? 1 : 1 - Math.exp(-dt * 4); S.mx = mix(S.mx, S.tx, e); S.my = mix(S.my, S.ty, e); S.lx = mix(S.lx, S.tx * .5 + .5, e); S.ly = mix(S.ly, .5 - S.ty * .5, e); S.jump = false;
      copy.style.opacity = 1 - ramp(.06, .34, S.u); copy.style.visibility = S.u > .36 ? 'hidden' : '';
      items.forEach((li, i) => { const x = S.u - L.stops[i], a = ramp(-.26, -.06, x) * (1 - ramp(.32, .42, x)); li.style.opacity = a; li.style.visibility = a < .01 ? 'hidden' : ''; });
    }

    function use(part, mesh) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, part.img); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, part.msk); gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0); }

    function render() {
      const u = S.u, U = scene.u, cover = Math.max(1, L.ratio / RATIO);
      const inside = ramp(.1, 1.12, u), swing = ramp(.10, .86, u), last = L.stops[L.stops.length - 1] + .36, push = clamp((u - last) / (L.end - last));
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.useProgram(scene.p); gl.uniform1i(U.img, 0); gl.uniform1i(U.msk, 1); gl.uniform1f(U.t, S.t % 900); gl.uniform2f(U.px, canvas.width, canvas.height); gl.uniform2f(U.torch, S.lx, S.ly);
      const calm = 1 - ramp(.05, .8, u);                                   /* the opening frame leaves room for the text */
      const tall = L.tall ? calm : 0, wide = L.tall ? 0 : calm, zoom = cover * mix(1.03, L.tall ? 1 : 1.1, calm);
      const shiftX = wide * .46 * rtl, shiftY = L.tall ? mix(.06, .36, calm) : mix(.06, -.04, calm);
      const sway = (S.mx * .035 + Math.sin(S.t * .21) * .008), lift = -S.my * .02 + Math.sin(S.t * .17) * .005;

      /* the hall */
      if (u > .1) {
        let side = 0; items.forEach((li, i) => { const x = u - L.stops[i]; side += (i % 2 ? -1 : 1) * rtl * ramp(-.4, -.05, x) * (1 - ramp(.3, .55, x)); });
        const along = u < 1.12 ? mix(-.25, 0, ramp(.1, 1.12, u)) : mix(0, .55, clamp((u - 1.12) / (last - 1.12))) + push * .55;
        const settle = ramp(.9, 1.5, u), pan = L.tall ? 0 : side * .07 * settle;
        gl.uniform3f(U.cam, along * -.0627 + sway - pan * .8, along * -.197 + lift, along);
        const z = cover * mix(1.05, 1.13, settle), tallUp = L.tall ? ramp(1, 1.6, u) * (1 - push) * .20 : 0;
        gl.uniform4f(U.lens, 2 * z / L.ratio, 2 * z, shiftX + pan + (L.tall ? settle * (.13 + side * .75) : 0), mix(shiftY, tallUp, settle));
        gl.uniform2f(U.hinge, 0, 0); gl.uniform1f(U.gate, 0); gl.uniform1f(U.open, 1); gl.uniform1f(U.edge, 0); gl.uniform1f(U.tall, L.tall ? settle : 0);
        gl.uniform1f(U.side, L.tall ? 0 : side); gl.uniform1f(U.fade, ramp(0, .8, push)); use(hall, hall.mesh);
      }
      /* the gate, until the camera has passed it */
      const cz = mix(0, WALL + .12, Math.pow(inside, 1.5));
      if (cz < WALL + .1) {
        gl.clear(gl.DEPTH_BUFFER_BIT); const near = ramp(0, WALL, cz);
        gl.uniform3f(U.cam, sway * (1 - near), -.10 * near + lift, cz); gl.uniform4f(U.lens, 2 * zoom / L.ratio, 2 * zoom, shiftX, shiftY);
        gl.uniform1f(U.open, swing); gl.uniform1f(U.edge, wide); gl.uniform1f(U.tall, tall); gl.uniform1f(U.side, -wide * rtl); gl.uniform1f(U.fade, 0);
        gl.uniform1f(U.gate, 2); for (const l of leaves) { gl.uniform2f(U.hinge, l.s, swing * 1.62); use(gate, l.mesh); }
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.gate, 1); gl.uniform2f(U.hinge, 0, 0); use(gate, gate.mesh);
      }
      /* dust in the light */
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dust.p); gl.bindVertexArray(null);
      gl.uniform1f(dust.u.t, S.t % 900); gl.uniform1f(dust.u.ratio, L.ratio); gl.uniform1f(dust.u.go, u); gl.uniform1f(dust.u.size, canvas.height * .0042); gl.uniform1f(dust.u.fade, ramp(.35, .9, push));
      gl.drawArrays(gl.POINTS, 0, 90);
    }

    root.classList.add('temple-on'); stage.append(canvas);
    layout(); step(.016); render(); if (gl.getError()) throw new Error('temple: draw failed');

    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; S.tx = e.clientX / innerWidth * 2 - 1; S.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    /* draw only while the walk is on screen; lower the resolution if the machine cannot keep up */
    let seen = true, raf = 0, before = 0, sum = 0, n = 0;
    const tick = now => {
      raf = 0; if (!seen || document.hidden || gl.isContextLost()) { before = 0; return; }
      const ms = before ? now - before : 16; before = now;
      if (!(window.temple && window.temple.hold)) { step(Math.min(.05, ms / 1000)); render(); }
      if (!force && ms < 250 && ++n > 20) { sum += ms; if (n === 65) { if (sum / 45 > 24 && L.quality > .5) { L.quality *= .8; layout(); } n = sum = 0; } }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(walk);
    document.addEventListener('visibilitychange', wake); wake();
    let timer = 0; new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { layout(); if (!raf) render(); }, 120); }).observe(walk);
    addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(layout, 120); });
    canvas.addEventListener('webglcontextlost', quit);
    if (force) window.temple = { S, L, step, render, frame(dt) { step(dt); render(); } };
  })().catch(e => { if (force) console.error(e); quit(); });

  function quit() { root.classList.remove('temple-on'); canvas.remove(); for (const x of [copy, ...list.children]) x.style.opacity = x.style.visibility = ''; }
})();
