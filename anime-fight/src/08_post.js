// Post pass (WebGL2): bg/fg layers -> directional/radial blur (bg only) + rack-focus blur (fg) -> bloom -> CA, vignette, grain,
// flashes, invert and duotone impact frames. Falls back to a Canvas2D composite when WebGL is unavailable.
const Post = {
  gl: null, out: null, ctx2: null,
  init(out) {
    this.out = out;
    const gl = out.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false, premultipliedAlpha: false });
    if (!gl || Q.has('no-gl')) { this.ctx2 = out.getContext('2d'); this.fbc = document.createElement('canvas'); this.fbc.width = 320; this.fbc.height = 180; this.fbx = this.fbc.getContext('2d'); return; }
    this.gl = gl;
    const vs = `#version 300 es
    in vec2 p; out vec2 vUV; void main(){ vUV = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
    const hdr = `#version 300 es\nprecision highp float; in vec2 vUV; out vec4 o;\n`;
    const compose = hdr + `uniform sampler2D uBG,uFG; uniform vec2 uRes,uShake,uDir; uniform vec3 uRad; uniform float uFgBlur;
    vec3 bgTap(vec2 uv){ return texture(uBG, uv).rgb; }
    void main(){
      vec2 uv = vUV + uShake/uRes; vec3 bg = vec3(0.); const int N=16;
      for(int i=0;i<N;i++){ float k=float(i)/float(N-1)-.5; vec2 off = uDir*k/uRes + (uv-uRad.xy)*uRad.z*k; bg += bgTap(uv+off); }
      bg /= float(N);
      vec4 fg = vec4(0.);
      if(uFgBlur>.3 || uRad.z>.0001){ const int M=14; float sw=0.; for(int i=0;i<M;i++){ float a=float(i)*2.39996, r=sqrt(float(i)/float(M)); vec2 off=vec2(cos(a),sin(a))*r*uFgBlur/uRes + (uv-uRad.xy)*uRad.z*(float(i)/float(M)-.5); fg += texture(uFG, uv+off); sw+=1.; } fg/=sw; }
      else fg = texture(uFG, uv);
      o = vec4(fg.rgb + bg*(1.-fg.a), 1.);
    }`;
    const bright = hdr + `uniform sampler2D uT; uniform float uTh; void main(){ vec3 c=texture(uT,vUV).rgb; float l=dot(c,vec3(.3,.55,.15)); float k=smoothstep(uTh,uTh+.35,l); o=vec4(c*k,1.); }`;
    const blur = hdr + `uniform sampler2D uT; uniform vec2 uStep; void main(){ vec3 s=texture(uT,vUV).rgb*.227027; vec2 d=uStep; s+=(texture(uT,vUV+d*1.3846).rgb+texture(uT,vUV-d*1.3846).rgb)*.3162162; s+=(texture(uT,vUV+d*3.2308).rgb+texture(uT,vUV-d*3.2308).rgb)*.0702703; o=vec4(s,1.); }`;
    const fin = hdr + `uniform sampler2D uC,uB1,uB2; uniform vec2 uRes; uniform float uBloom,uCA,uVig,uGrain,uTime,uInvert,uDuo,uContrast,uPaint; uniform vec4 uFlash; uniform vec3 uDuoA,uDuoB,uTint; uniform float uDuoTh;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uTime*17.13)*43758.5453); }
    float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
    void main(){
      vec2 c=vUV-.5; float r2=dot(c,c);
      vec2 ca = c*uCA*(0.4+r2*3.0); vec3 col;
      col.r = texture(uC, vUV+ca).r; col.g = texture(uC, vUV).g; col.b = texture(uC, vUV-ca).b;
      vec3 bl = texture(uB1,vUV).rgb*.75 + texture(uB2,vUV).rgb*.55; col += bl*uBloom;
      col = (col-.5)*uContrast+.5; col *= uTint;
      float paper = vn(vUV*vec2(5.,3.2))*.45 + vn(vUV*vec2(24.,8.))*.3 + vn(vUV*vec2(110.,13.))*.25; col *= 1. + (paper-.5)*uPaint; // static painted-paper / brush-streak modulation
      col *= 1.-uVig*smoothstep(.12,.62,r2*1.5);
      float g=h(vUV*uRes)-.5; col += g*uGrain*(1.-clamp(dot(col,vec3(.33)),0.,1.)*.5);
      if(uDuo>.5){ float l=dot(col,vec3(.3,.55,.15)); col = mix(uDuoA,uDuoB,step(uDuoTh,l)); }
      col = mix(col, 1.-col, uInvert);
      col = mix(col, uFlash.rgb, uFlash.a);
      o=vec4(clamp(col,0.,1.),1.);
    }`;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src.slice(0, 80)); return s; };
    const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); } return { p, u }; };
    this.P = { compose: prog(compose), bright: prog(bright), blur: prog(blur), fin: prog(fin) };
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    this.tBG = tex(W, H); this.tFG = tex(W, H); this.tC = tex(W, H); this.fC = fbo(this.tC);
    this.q = [[320, 180], [160, 90]].map(([w, h]) => { const a = tex(w, h), b = tex(w, h); return { w, h, a, b, fa: fbo(a), fb: fbo(b) }; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  present(bgC, fgC, p = {}) {
    const gl = this.gl;
    if (!gl) return this.present2d(bgC, fgC, p);
    const U = (pg, n, ...v) => { const loc = pg.u[n]; if (loc === undefined) return; const f = v.length; if (f === 1) gl.uniform1f(loc, v[0]); else if (f === 2) gl.uniform2f(loc, ...v); else if (f === 3) gl.uniform3f(loc, ...v); else gl.uniform4f(loc, ...v); };
    const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    bind(0, this.tBG); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bgC);
    bind(1, this.tFG); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fgC);
    gl.disable(gl.BLEND);
    // 1) compose + blur
    let pg = this.P.compose; gl.useProgram(pg.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fC); gl.viewport(0, 0, W, H);
    gl.uniform1i(pg.u.uBG, 0); gl.uniform1i(pg.u.uFG, 1); U(pg, 'uRes', W, H); U(pg, 'uShake', p.shake ? p.shake[0] : 0, p.shake ? p.shake[1] : 0);
    U(pg, 'uDir', p.dirBlur ? p.dirBlur[0] : 0, p.dirBlur ? p.dirBlur[1] : 0); U(pg, 'uRad', p.radial ? p.radial[0] : .5, p.radial ? p.radial[1] : .5, p.radial ? p.radial[2] : 0); U(pg, 'uFgBlur', p.fgBlur || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 2) bloom chain
    const bl = p.bloom === undefined ? .55 : p.bloom;
    if (bl > .001) {
      pg = this.P.bright; gl.useProgram(pg.p); bind(0, this.tC); gl.uniform1i(pg.u.uT, 0); U(pg, 'uTh', p.bloomTh === undefined ? .52 : p.bloomTh);
      const q0 = this.q[0]; gl.bindFramebuffer(gl.FRAMEBUFFER, q0.fa); gl.viewport(0, 0, q0.w, q0.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      pg = this.P.blur; gl.useProgram(pg.p); gl.uniform1i(pg.u.uT, 0);
      for (let i = 0; i < this.q.length; i++) {
        const q = this.q[i]; if (i > 0) { // downsample previous result into this level
          gl.useProgram(this.P.blur.p); bind(0, this.q[i - 1].a); U(this.P.blur, 'uStep', 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, q.fa); gl.viewport(0, 0, q.w, q.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        for (let it = 0; it < 2; it++) { gl.useProgram(pg.p); bind(0, q.a); U(pg, 'uStep', 1 / q.w, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, q.fb); gl.viewport(0, 0, q.w, q.h); gl.drawArrays(gl.TRIANGLES, 0, 3); bind(0, q.b); U(pg, 'uStep', 0, 1 / q.h); gl.bindFramebuffer(gl.FRAMEBUFFER, q.fa); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      }
    }
    // 3) final
    pg = this.P.fin; gl.useProgram(pg.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    bind(0, this.tC); bind(1, this.q[0].a); bind(2, this.q[1].a); gl.uniform1i(pg.u.uC, 0); gl.uniform1i(pg.u.uB1, 1); gl.uniform1i(pg.u.uB2, 2);
    U(pg, 'uRes', W, H); U(pg, 'uBloom', bl > .001 ? bl : 0); U(pg, 'uCA', p.ca || .0012); U(pg, 'uVig', p.vig === undefined ? .35 : p.vig); U(pg, 'uGrain', p.grain === undefined ? .055 : p.grain); U(pg, 'uPaint', p.paint === undefined ? .12 : p.paint); U(pg, 'uTime', fract(RS.t * 1.7) + .01);
    U(pg, 'uInvert', p.invert || 0); U(pg, 'uContrast', p.contrast || 1.06); const tint = p.tint || [1, 1, 1]; U(pg, 'uTint', tint[0], tint[1], tint[2]);
    const fl = p.flash || [1, 1, 1, 0]; U(pg, 'uFlash', fl[0], fl[1], fl[2], fl[3]);
    const du = p.duo; U(pg, 'uDuo', du ? 1 : 0); if (du) { U(pg, 'uDuoA', ...du.a); U(pg, 'uDuoB', ...du.b); U(pg, 'uDuoTh', du.th === undefined ? .45 : du.th); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
  // ---- Canvas2D fallback (no WebGL): composite + cheap bloom + vignette + flashes
  present2d(bgC, fgC, p) {
    const c = this.ctx2; c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (p.shake) c.translate(p.shake[0], -p.shake[1]);
    c.drawImage(bgC, 0, 0); c.drawImage(fgC, 0, 0); c.restore();
    const bl = p.bloom === undefined ? .55 : p.bloom;
    if (bl > .01) { this.fbx.clearRect(0, 0, 320, 180); this.fbx.filter = 'brightness(1.1) contrast(1.4) blur(3px)'; this.fbx.drawImage(this.out, 0, 0, 320, 180); this.fbx.filter = 'none'; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = bl * .6; c.drawImage(this.fbc, 0, 0, W, H); c.restore(); }
    const v = p.vig === undefined ? .35 : p.vig; const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${v * 1.4})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (p.flash && p.flash[3] > 0) { c.fillStyle = `rgba(${p.flash[0] * 255 | 0},${p.flash[1] * 255 | 0},${p.flash[2] * 255 | 0},${p.flash[3]})`; c.fillRect(0, 0, W, H); }
    if (p.invert > .5) { c.save(); c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore(); }
  },
};
