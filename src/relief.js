// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Draws the borough as a block of real ground, with its streets on top. Ground height only: it says nothing about flood extent.
// The streets are painted once onto a canvas, then draped over the survey heights with WebGL. Without WebGL the flat map is shown.
globalThis.Relief = (canvas, d) => {
  const { W, H, cols, rows } = d, raw = atob(d.heights), metres = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) metres[i] = d.min + raw.charCodeAt(i) * d.step;
  const EXAGGERATE = 14, km = (d.box.lat1 - d.box.lat0) * 111.32 * W / H, UP = EXAGGERATE / (km * 1000), BASE = -26;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D = H / W;
  const groundAt = (u, v) => { const x = clamp(u, 0, 1) * (cols - 1), y = clamp(v, 0, 1) * (rows - 1), i = Math.min(cols - 2, x | 0), j = Math.min(rows - 2, y | 0), a = x - i, b = y - j, g = (p, q) => metres[q * cols + p];
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  const edge = d.edge, inside = (x, y) => { let c = false; for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) { const [a, b] = edge[i], [p, q] = edge[j]; if ((b > y) !== (q > y) && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };

  // --- The two painted maps: the borough itself, and the faint streets around it ---------------
  const outline = new Path2D(); edge.forEach(([x, y], i) => i ? outline.lineTo(x, y) : outline.moveTo(x, y)); outline.closePath();
  const X = lon => (lon - d.box.lon0) / (d.box.lon1 - d.box.lon0) * W, Y = lat => (d.box.lat1 - lat) / (d.box.lat1 - d.box.lat0) * H;
  const LON = [-.23, -.21, -.19, -.17, -.15], LAT = [51.48, 51.49, 51.5, 51.51, 51.52, 51.53];
  function paint(size, borough) {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: Math.round(size * D) }), g = c.getContext('2d');
    const line = (path, colour, width) => { g.strokeStyle = colour; g.lineWidth = width; g.stroke(path); }, fill = (path, colour) => { g.fillStyle = colour; g.fill(path); };
    g.scale(size / W, size / W); g.lineJoin = g.lineCap = 'round';
    const minor = new Path2D(d.minor), major = new Path2D(d.major), water = new Path2D(d.water);
    if (borough) {
      fill(outline, '#2b3032'); g.save(); g.clip(outline); fill(water, '#060708'); line(water, '#8b9294', .8);
      line(minor, '#a5acae', .75); line(major, '#fff', 2.3); g.restore();
      g.save(); g.clip(outline); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff';
      for (const [a, b] of [[-.21, 51.51], [-.19, 51.49]]) g.fillRect(X(a), Y(b + .01), X(a + .02) - X(a), Y(b) - Y(b + .01));
      g.restore(); line(outline, '#fff', 4);
    } else { fill(water, '#1b1f21'); line(minor, '#33383b', .9); line(major, '#51585b', 2);
      g.strokeStyle = '#43494c'; g.lineWidth = 1; g.beginPath(); for (const l of LON) { g.moveTo(X(l), 0); g.lineTo(X(l), H); } for (const l of LAT) { g.moveTo(0, Y(l)); g.lineTo(W, Y(l)); } g.stroke(); }
    return c;
  }

  const view = { yaw: -.42, pitch: .74 }, REST = { ...view }; let shift = .2, zoom = 1, lift = 0, cross = null, wide = 0, tall = 0, gl, draw = () => {}, matrix = null, eye = null;
  const texture = Math.min(2048, 1024 * Math.ceil(Math.min(2, devicePixelRatio || 1) * (innerWidth > 700 ? 1 : .5)) || 1024);

  function flat() {
    const g = canvas.getContext('2d'), a = paint(texture, false), b = paint(texture, true);
    draw = () => { const s = Math.min(canvas.width, canvas.height / D) * 1.04, x = (canvas.width - s) / 2 * (1 + shift * 1.7), y = (canvas.height - s * D) / 2; g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, canvas.width, canvas.height); for (const m of [a, b]) g.drawImage(m, x, y, s, s * D); };
  }
  function relief() {
    const program = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const VS = `layout(location=0) in vec3 a; layout(location=1) in vec3 n; uniform mat4 m; uniform float up; out vec3 q; out vec3 nn; void main(){ q=a; nn=n; gl_Position=m*vec4(a.x-.5,a.y*up,a.z-${(D / 2).toFixed(5)},1.); }`;
    const top = program(VS, `in vec3 q; in vec3 nn; uniform sampler2D t; uniform vec3 cross; out vec4 o;
      float ln(float v,float w){ float f=fwidth(v); return 1.-smoothstep(w-.5,w+.5,abs(fract(v-.5)-.5)/f); }
      void main(){ vec4 c=texture(t,vec2(q.x,q.z/${D.toFixed(5)})); float cover=clamp((c.a-.5)/max(fwidth(c.a),.001)+.5,0.,1.); if(cover<.02) discard;
        float light=clamp(dot(normalize(nn),normalize(vec3(-.55,.62,-.56))),0.,1.); vec3 k=c.rgb*(.42+.95*light);
        float inv=step(.62,c.r)*step(c.r,.9); k=mix(k,mix(vec3(1.),vec3(.1),inv),max(ln(q.y/2.5,.5)*.2,ln(q.y/10.,.75)*.5));
        if(cross.z>.5){ vec2 w=fwidth(q.xz)*.6; float h=max(1.-smoothstep(w.x,w.x*2.,abs(q.x-cross.x)),1.-smoothstep(w.y,w.y*2.,abs(q.z-cross.y))); k=mix(k,abs(vec3(1.)-step(.5,k)),h); }
        o=vec4(k,cover); }`);
    const wall = program(VS, `in vec3 q; in vec3 nn; out vec4 o; void main(){ float v=q.y/5., f=fwidth(v), l=1.-smoothstep(.3,1.3,abs(fract(v-.5)-.5)/f); float s=.5+.5*dot(normalize(nn),normalize(vec3(-.8,0.,.6)));
        float fade=smoothstep(${BASE.toFixed(1)},12.,q.y); o=vec4(vec3(.035+.05*s)+vec3(l*(.1+.55*s)*(.2+.8*fade)),1.); }`);
    const floor = program(VS, `in vec3 q; in vec3 nn; uniform sampler2D t; out vec4 o; void main(){ vec2 r=vec2(q.x,q.z/${D.toFixed(5)}); vec4 c=texture(t,r); float e=length((r-.5)*vec2(1.,1.))*2.; o=vec4(mix(vec3(.043,.047,.051),c.rgb,c.a*(1.-smoothstep(.5,1.,e))),1.); }`);
    const mesh = (v, idx) => { const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); return { o, n: idx.length }; };
    const v = [], idx = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const u = c / (cols - 1), w = r / (rows - 1), e = 1 / cols; v.push(u, groundAt(u, w), w * D, (groundAt(u - e, w) - groundAt(u + e, w)) * UP / (2 * e), 1, (groundAt(u, w - e) - groundAt(u, w + e)) * UP / (2 * e * D));
      if (c < cols - 1 && r < rows - 1) { const i = r * cols + c; idx.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1); } }
    const land = mesh(v, idx), wv = [], wi = [], area = edge.reduce((s, [a, b], i) => { const [p, q] = edge[(i + 1) % edge.length]; return s + a * q - p * b; }, 0) > 0 ? 1 : -1;
    edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / L * area, 0, -(b[0] - a[0]) / L * area], steps = Math.ceil(L / 8);
      for (let s = 0; s < steps; s++) { const at = wv.length / 6; for (const f of [s / steps, (s + 1) / steps]) { const x = (a[0] + (b[0] - a[0]) * f) / W, y = (a[1] + (b[1] - a[1]) * f) / H; wv.push(x, groundAt(x, y), y * D, ...n, x, BASE, y * D, ...n); } wi.push(at, at + 1, at + 2, at + 2, at + 1, at + 3); } });
    const sides = mesh(wv, wi), ground = mesh([0, BASE, 0, 0, 1, 0, 1, BASE, 0, 0, 1, 0, 0, BASE, D, 0, 1, 0, 1, BASE, D, 0, 1, 0], [0, 2, 1, 1, 2, 3]);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const tex = c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    const tBorough = tex(paint(texture, true)), tAround = tex(paint(texture, false));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.clearColor(.043, .047, .051, 1);
    draw = () => {
      const asp = canvas.width / canvas.height, far = 2.55 / zoom * Math.max(1, 1.02 / asp), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
      // camera axes: r = right, u = up, f = back towards the viewer
      const f = [sy * cp, sp, cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp], F = 1 / Math.tan(.36), n = .1, z = 12, A = (z + n) / (n - z), B = 2 * z * n / (n - z);
      eye = f.map(c => c * far);
      const row = (a, s) => [a[0] * s, a[1] * s, a[2] * s, 0], x = row(r, F / asp), y = row(u, F), w = [-f[0], -f[1], -f[2], far];
      const X4 = x.map((c, i) => c + shift * w[i]), Y4 = y.map((c, i) => c + lift * w[i]), Z4 = [A * f[0], A * f[1], A * f[2], -A * far + B];
      matrix = { r, u, f, F, asp };
      const m = new Float32Array(16); [X4, Y4, Z4, w].forEach((q, i) => q.forEach((c, j) => { m[j * 4 + i] = c; }));
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [s, mm, t] of [[floor, ground, tAround], [wall, sides, null], [top, land, tBorough]]) { gl.useProgram(s.p); gl.uniformMatrix4fv(s.u.m, false, m); gl.uniform1f(s.u.up, UP); if (t) { gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(s.u.t, 0); }
        if (s.u.cross) gl.uniform3f(s.u.cross, cross ? cross[0] : 0, cross ? cross[1] : 0, cross ? 1 : 0); gl.bindVertexArray(mm.o); gl.drawElements(gl.TRIANGLES, mm.n, gl.UNSIGNED_INT, 0); }
    };
  }
  let is3d = true;
  try { gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: false }); if (!gl) throw 0; relief(); }
  catch { is3d = false; if (gl) { const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; } flat(); }

  let queued = false; const render = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (canvas.isConnected && canvas.width) draw(); }); };
  new ResizeObserver(() => { const b = canvas.getBoundingClientRect(), s = Math.min(2, devicePixelRatio || 1); if (!b.width) return; [wide, tall] = [b.width, b.height]; canvas.width = Math.round(wide * s); canvas.height = Math.round(tall * s);
    const small = innerWidth <= 820; shift = small ? .02 : .15; zoom = small ? 1.95 : .98 + clamp(wide / tall, 1, 2.2) * .38; lift = small ? .06 : -.13; if (canvas.isConnected) draw(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { relief(); render(); });

  let run = 0;
  function turnTo(to, ms) { const from = { ...view }, t0 = performance.now(), me = ++run; if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    const tick = t => { if (me !== run) return; const p = ms ? clamp((t - t0) / ms, 0, 1) : 1, e = 1 - (1 - p) ** 4; for (const k of ['yaw', 'pitch']) view[k] = from[k] + (to[k] - from[k]) * e; render(); if (p < 1) requestAnimationFrame(tick); }; tick(t0); }
  // Where on the ground is the pointer? March along the view ray until it drops below the surface.
  function pick(px, py) { if (!matrix) return null; const { r, u, f, F, asp } = matrix, a = (px / wide * 2 - 1 - shift) * asp / F, b = (1 - py / tall * 2 - lift) / F, dir = [0, 1, 2].map(i => r[i] * a + u[i] * b - f[i]);
    for (let s = 1; s < 5; s += .006) { const x = eye[0] + dir[0] * s + .5, y = eye[1] + dir[1] * s, z = (eye[2] + dir[2] * s + D / 2) / D; if (x < 0 || x > 1 || z < 0 || z > 1) continue; if (y <= groundAt(x, z) * UP) return inside(x * W, z * H) ? [x, z] : null; } return null; }
  let drag = null; const api = { canvas, is3d, onread: null, render,
    intro() { run++; if (!is3d) return render(); Object.assign(view, { yaw: 0, pitch: 1.5 }); turnTo(REST, 2600); },
    above(on) { turnTo(on ? { yaw: 0, pitch: 1.56 } : REST, 900); }, turn(a) { turnTo({ yaw: view.yaw + a, pitch: view.pitch }, 500); } };
  if (is3d) {
    canvas.addEventListener('pointerdown', e => { if (e.button) return; run++; drag = { x: e.clientX, y: e.clientY, ...view }; canvas.setPointerCapture(e.pointerId); });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
    canvas.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect();
      if (drag) { view.yaw = drag.yaw - (e.clientX - drag.x) * .006; if (e.pointerType === 'mouse') view.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .005, .35, 1.56); cross = null; api.onread?.(null); return render(); }
      const p = pick(e.clientX - b.left, e.clientY - b.top); cross = p && [p[0], p[1] * D]; api.onread?.(p && { lon: d.box.lon0 + p[0] * (d.box.lon1 - d.box.lon0), lat: d.box.lat1 - p[1] * (d.box.lat1 - d.box.lat0), metres: groundAt(p[0], p[1]) }); render(); });
    canvas.addEventListener('pointerleave', () => { if (drag) return; cross = null; api.onread?.(null); render(); });
  }
  return api;
};
