/* Campo fluido em WebGL: fundo vivo do site inteiro.
   Renderiza em meia resolução, pausa com a aba oculta e congela com reduced-motion. */
(function () {
  const canvas = document.getElementById('field');
  const gl = canvas && canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas && (canvas.style.background = '#0a0c0d'); return; }

  const vert = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const frag = `
  precision highp float;
  uniform vec2 r; uniform float t; uniform vec2 m; uniform float s; uniform float mode;

  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
    vec2 u = f*f*(3.0-2.0*f);
    return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;
  }
  float fbm(vec2 p){
    float v = 0.0, a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++){ v += a*noise(p); p = rot*p*2.02; a *= 0.5; }
    return v;
  }

  void main(){
    vec2 uv = gl_FragCoord.xy / r.xy;
    vec2 p = (gl_FragCoord.xy - 0.5*r.xy) / min(r.x, r.y);
    float time = t * 0.035;

    // rolagem desloca o campo: a página "desce" pelo fluido
    p.y += s * 0.00022;

    vec2 mp = (m - 0.5) * vec2(r.x/min(r.x,r.y), r.y/min(r.x,r.y));
    float md = length(p - mp);

    vec2 q = vec2(fbm(p*1.6 + time), fbm(p*1.6 - time + 3.1));
    vec2 w = vec2(fbm(p*1.3 + 2.4*q + vec2(1.7, 9.2) + time*1.3), fbm(p*1.3 + 2.4*q + vec2(8.3, 2.8) - time));
    w += 0.25 * exp(-md*md*6.0) * vec2(sin(time*6.0), cos(time*6.0));
    float f = fbm(p*1.2 + 2.2*w);

    vec3 base = vec3(0.039, 0.047, 0.051);
    vec3 teal = vec3(0.05, 0.20, 0.20);
    vec3 deep = vec3(0.04, 0.09, 0.13);
    vec3 amber = vec3(1.0, 0.62, 0.20);

    vec3 col = base;
    col = mix(col, deep, smoothstep(0.25, 0.75, f) * 0.9);
    col = mix(col, teal, smoothstep(0.45, 0.85, length(q)) * 0.55);
    float ridge = smoothstep(0.62, 0.9, f) * smoothstep(0.35, 0.95, w.x);
    col += amber * ridge * 0.16;
    col += amber * exp(-md*md*9.0) * 0.035;

    // modo máquina: planta técnica
    if (mode > 0.5) {
      vec2 g = abs(fract(gl_FragCoord.xy / 32.0) - 0.5);
      float line = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
      col = mix(col * vec3(0.4, 0.9, 0.9), vec3(0.37, 0.83, 0.77), line * 0.12);
    }

    // vinheta + grão
    col *= 1.0 - 0.55 * pow(length(uv - 0.5) * 1.15, 2.2);
    col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * 0.018;
    gl_FragColor = vec4(col, 1.0);
  }`;

  function sh(type, src) {
    const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); }
    return o;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog); gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {}; ['r', 't', 'm', 's', 'mode'].forEach(n => U[n] = gl.getUniformLocation(prog, n));

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scale = 0.5;
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.floor(innerWidth * dpr * scale));
    H = Math.max(1, Math.floor(innerHeight * dpr * scale));
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
    if (reduce) draw(performance.now());
  }

  const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth; mouse.ty = 1 - e.clientY / innerHeight; }, { passive: true });

  let mode = 0, modeT = 0;
  window.Field = { setMode(v) { mode = v ? 1 : 0; if (reduce) draw(performance.now()); } };

  const t0 = performance.now();
  function draw(now) {
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    modeT += (mode - modeT) * 0.1;
    gl.uniform2f(U.r, W, H);
    gl.uniform1f(U.t, reduce ? 12.0 : (now - t0) / 1000);
    gl.uniform2f(U.m, mouse.x, mouse.y);
    gl.uniform1f(U.s, scrollY * (window.devicePixelRatio || 1) * scale);
    gl.uniform1f(U.mode, modeT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let raf = 0;
  function loop(now) { draw(now); raf = requestAnimationFrame(loop); }
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (reduce) return;
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(loop);
  });
  resize();
  if (!reduce) raf = requestAnimationFrame(loop); else draw(performance.now());
})();
