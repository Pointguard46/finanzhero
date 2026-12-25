"use strict";
/* Lichtbühne des Kampffilms: ein echter Raum mit Boden, brennendem Panorama, beiden Figuren und leuchtenden Effekten.
   Zeichnet mit derselben WebGL-Fläche wie die Avatare. Danach folgen Leuchten, Bewegungsunschärfe und Farbstimmung. Eine Einheit ist etwa ein Zehntel der Körpergröße. */
const lichtbuehne = (() => {
  let gl, I, P = {}, Z = null, voll, fxPuffer, fxVao, tafeln = new Map(), geladen = false;
  const RAUSCH = `float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float rn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return rn(p)*.55+rn(p*2.1+7.)*.3+rn(p*4.3+3.)*.15; }`;
  const VOLL = `#version 300 es
  layout(location=0) in vec2 p; out vec2 uv; void main(){ uv=p; gl_Position=vec4(p,0.,1.); }`;
  const RAUM = `#version 300 es
  precision highp float; in vec2 uv; out vec4 f; uniform vec3 auge, rechts, oben, vor, glut, boden, kraftf; uniform vec4 kraft, s1, s2; uniform float zeit, feuer, dunkel; uniform sampler2D bild; ${RAUSCH}
  void main(){ vec3 d=normalize(vor+uv.x*rechts+uv.y*oben), c; float a=atan(d.x,-d.z), el=d.y/length(d.xz);
    vec3 dunst=glut*(.16+.2*feuer);
    if(d.y>=0.){ vec3 b=textureLod(bild,vec2(a/1.5708+.5,max(.02,.7-el*.75)),2.2).rgb; float l=dot(b,vec3(.3,.59,.11)); b=mix(b*b*.85,l*l*glut*1.15,.45*feuer)*dunkel;
      float w=a*3.8197; float q=fb(vec2(w*.55+zeit*.12,el*3.2-zeit*.18)); c=mix(b,glut*.22*q,smoothstep(.35,.8,q)*.75*feuer); c+=glut*exp(-el*4.5)*.26*feuer*(.7+.5*q);
      float fl=fb(vec2(w*3.,el*7.-zeit*1.9))*(.1+.3*rn(vec2(w*.9,4.)))*feuer*1.25-el; if(fl>0.){ c=glut*.45; if(fl>.05) c=glut*.85; if(fl>.13) c=mix(glut,vec3(1.,.72,.2),.4); }
      float g=floor(w*4.), r=.018+.085*pow(hs(vec2(g,1.)),2.)+.02*rn(vec2(w*26.,2.)); if(el<r){ c=glut*.035+vec3(.012,.008,.014); if(el>r-.007) c=glut*.55*feuer+c; } }
    else { float t=-auge.y/d.y; vec2 p=(auge+d*t).xz; float n=fb(p*vec2(.16,.3)), m=fb(p*.9+n*2.); c=boden*(m>.6?.34:m>.42?.22:.13); if(rn(p*vec2(1.6,5.))>.72) c*=.6;
      float ri=abs(rn(p*.27)+.4*rn(p*.9)-.72), nah=exp(-dot(p-kraft.xy,p-kraft.xy)/(kraft.z*kraft.z)); c+=glut*.3*smoothstep(.02,.0,ri)*feuer*exp(-t*.02); c*=1.-.7*smoothstep(.05,.02,ri);
      c+=kraftf*kraft.w*nah*(.3+.45*m); c+=mix(kraftf,vec3(1.),.5)*smoothstep(.05,.0,ri)*nah*kraft.w*1.3;
      c+=glut*.16*feuer*smoothstep(.45,.75,fb(p*.12+vec2(zeit*.3,0.)))*(.6+m);
      float s=min(length((p-s1.xy)*vec2(1.,1.25))/max(s1.z,.01),length((p-s2.xy)*vec2(1.,1.25))/max(s2.z,.01)); c*=mix(.22,1.,smoothstep(.8,1.05,s+.12*n)); c=mix(dunst,c,exp(-t*.011)); }
    f=vec4(c,1.); }`;
  const FXV = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 u; layout(location=2) in vec3 c; layout(location=3) in vec3 v; uniform mat4 sicht; out vec2 uv; out vec3 vc; flat out vec3 vv; void main(){ uv=u; vc=c; vv=v; gl_Position=sicht*vec4(p,1.); }`;
  const FXF = `#version 300 es
  precision highp float; in vec2 uv; in vec3 vc; flat in vec3 vv; out vec4 f; uniform float zeit; ${RAUSCH}
  void raus(vec3 c, float a, float plus){ f=vec4(c*a,a*(1.-plus)); }
  void main(){ float art=vv.x, k=vv.y, s=vv.z, tk=floor(zeit*12.); vec3 hell=mix(vc,vec3(1.),.4), tief=vc*.3;
    if(art<5.){ float u=uv.x, e=abs(uv.y), rau=art>2.5&&art<3.5?.95:art>.5&&art<1.5?.5:art>1.5&&art<2.5?.7:.3, n=fb(vec2(u*6.-zeit*4.+s*3.,uv.y*1.6+s*7.)), d=e+n*rau*(1.15-u*.75)+pow(1.-u,4.)*.7+(1.-k)*(.4+n);
      if(d>1.) discard; float st=rn(vec2(u*3.5-zeit*5.+s,uv.y*8.+s*9.)); vec3 c;
      if(art>1.5&&art<2.5){ c=d>.88?mix(vc,vec3(1.),.35):d>.72?vc:st>.66?vc*.75:vec3(.05,.01,.02); if(e<.07) c=vec3(1.,.82,.85); }
      else { vec3 t2=art>2.5&&art<3.5?mix(vc*vec3(.75,.25,.12),vc,.15):tief; c=d>.93?vec3(.03,.02,.05):d>.76?t2:d>.42?vc:hell; if(st>.68) c=mix(c,vec3(1.),.75); else if(st<.2) c=mix(c,t2,.6); if(e<.13*u) c=vec3(1.);
        if(art>.5&&art<1.5&&d>.6&&rn(vec2(u*22.-zeit*7.,uv.y*7.+s))>.52) c=vec3(1.); }
      raus(c,1.,0.); return; }
    if(art<10.5){ float e=max(0.,1.-abs(uv.y)); raus(mix(vc,vec3(1.),e*.75),e*k,.85); return; }                                   // Funke
    float r=length(uv), a=atan(uv.y,uv.x);
    if(art<11.5){ raus(vc,pow(max(0.,1.-r),2.2)*k*.6,1.); return; }                                                                 // weicher Schein
    if(art<12.5){ float n=fb(uv*1.7+s*9.+vec2(0.,-k*.6)), d=r+(n-.5)*.95; if(d>.82||n<k*.95-.12) discard; float l=dot(uv,vec2(.35,-.75))+(rn(uv*1.6+s*5.)-.5)*.45; vec3 c=l>.58?mix(vc,vec3(1.),.12):l>-.02?vc*.5:vc*.2; if(d>.78) c=vec3(.03,.02,.03); raus(c,1.,0.); return; } // Rauch
    if(art<13.5){ float z=.42+.58*pow(rn(vec2(a*4.2+s*20.,tk*.7+s)),1.4), n=fb(uv*2.4+s*5.-vec2(0.,zeit*.8)), d=r/mix(z,.92,smoothstep(.12,.5,k))+(n-.5)*.42; if(d>1.||n<k*1.25-.42) discard;
      vec3 c=d<.5-k*.5?vec3(1.):d<.68-k*.4?mix(vc,vec3(1.,.98,.8),.75):d<.86-k*.2?mix(vc,vec3(1.,.8,.4),.3):vc*vec3(.55,.32,.32); raus(c,1.,0.); return; }                                    // Feuerball
    if(art<14.5){ float y=uv.y*.5+.5, x=uv.x+(rn(vec2(y*2.6-zeit*4.5,s*31.))-.5)*1.5*y, b=pow(1.-y,.75)*min(1.,y*7.)*.8, d=abs(x)/max(b,.001); if(d>1.) discard; vec3 c=d>.74?vc*.4:d>.34?vc*.85:mix(vc,vec3(1.,.95,.75),.16); raus(c,k*(d>.74?.75:.95),0.); return; } // Flammenzunge
    if(art<15.5){ float d=max(abs(uv.x),abs(uv.y))+.45*rn(vec2(a*1.6+s*9.,s)); if(d>1.05) discard; raus(d>.86?mix(vc,vec3(1.),.2):uv.y+uv.x*.5>.1?vec3(.12,.09,.12):vec3(.045,.035,.05),1.,0.); return; }                 // Brocken
    float d=abs(r-.86)*15.*(1.+.8*rn(vec2(a*5.,s*9.)))/(1.02-k*.55); if(d>1.) discard; raus(d<.4?vec3(1.):vc,(1.-k)*(d<.4?1.:.8),.6); }`;                                                                    // Druckwelle
  const HELL = `#version 300 es
  precision highp float; in vec2 uv; out vec4 f; uniform sampler2D bild; uniform vec2 schritt; uniform float schwelle;
  void main(){ vec2 q=uv*.5+.5; vec3 c=vec3(0.); if(schwelle>0.){ for(int i=0;i<4;i++){ vec3 b=texture(bild,q+schritt*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb; float m=max(b.r,max(b.g,b.b)); c+=b*smoothstep(schwelle,1.,m)*.25; } }
    else { float w[5]=float[5](.227,.195,.122,.054,.016); c=texture(bild,q).rgb*w[0]; for(int i=1;i<5;i++){ c+=texture(bild,q+schritt*float(i)*1.5).rgb*w[i]; c+=texture(bild,q-schritt*float(i)*1.5).rgb*w[i]; } } f=vec4(c,1.); }`;
  const NACH = `#version 300 es
  precision highp float; in vec2 uv; out vec4 f; uniform sampler2D bild, b1, b2; uniform vec2 zug, mitte; uniform float stoss, satt, hellig, zeit, modus, seiten, leucht; uniform vec3 fa, fb0, glut; ${RAUSCH}
  void main(){ vec2 q=uv*.5+.5, m=q-mitte; vec3 c=vec3(0.); float j=hs(uv*431.+fract(zeit)*7.)-.5, fig=1.-texture(bild,q).a, sw=0.;
    if(stoss+abs(zug.x)+abs(zug.y)>.001){ for(int i=0;i<12;i++){ float k=(float(i)+.5+j)/12.-.5; vec2 o=(zug*k-m*stoss*(k+.5)*smoothstep(.12,.5,length(m)))*mix(1.,.16,fig); vec4 b=texture(bild,q+o); float g=mix(.03+.97*b.a,1.,fig); c+=vec3(texture(bild,q+o*1.1).r,b.g,texture(bild,q+o*.9).b)*g; sw+=g; } c/=sw; } else c=texture(bild,q).rgb;
    c+=texture(b1,q).rgb*.42*leucht+texture(b2,q).rgb*.5*leucht; float l=dot(c,vec3(.3,.59,.11));
    if(modus>.5){ float ke=dot(texture(bild,q).rgb,vec3(.4,.45,.15)), a=atan(m.y,m.x*seiten), r=length(m*vec2(seiten,1.)), str=step(.6,hs(vec2(floor(a*30.),floor(modus*9.))))*step(.42+.3*hs(vec2(floor(a*30.),3.)),r)*step(.5,1.-fig);
      float t=smoothstep(.2,.23,ke); t=mix(t,1.-t,str); f=vec4(mix(fa,fb0,t),1.); return; }
    c=max(mix(vec3(l),c,satt),0.); c=mix(c,vec3(1.)-exp(-(c-.7)/.3)*.3,step(.7,c)); c=mix(c,c*c*(3.-2.*c),.55); c+=glut*.035*(1.-min(1.,l*3.)); c*=hellig*(1.-.62*dot(uv*vec2(.62,.7),uv*vec2(.62,.7))); c+=(hs(q*917.+fract(zeit*3.))-.5)*.045; f=vec4(c,1.); }`;
  function bau(vs, fs) {
    const p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(a); gl.shaderSource(x, q); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error("Lichtbühne: " + gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Lichtbühne: " + gl.getProgramInfoLog(p)); p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name; p.u[q] = gl.getUniformLocation(p, q); } return p;
  }
  const tausche = (t, a, b) => { if (!(a instanceof RegExp ? a.test(t) : t.includes(a))) throw new Error("Lichtbühne: Schattierer passt nicht mehr: " + a); return t.replace(a, () => b); };
  function start() {
    I = buehne3d.innen(); if (!I) return false; if (geladen && gl === I.gl) return true; gl = I.gl; Z = null; tafeln = new Map();
    // Figuren: gleiche Gelenke wie im Avatar, aber frei im Raum und vom Feuer beleuchtet
    let v = tausche(I.VS, "uniform float kipp;", "uniform float kipp, gross; uniform mat4 sicht; uniform vec3 ort; uniform vec2 um; out vec3 wp;"); v = tausche(v, "mat2 r=mat2(dreh.x", "dreh_x(q,e,vec2(5.,0.),um.x); dreh_x(q,e,vec2(0.,0.),um.y); mat2 r=mat2(dreh.x"); v = tausche(v, /q\.y-=cam\.y;[\s\S]*$/, "q=q*gross+ort; wp=q; gl_Position=sicht*vec4(q,1.); }");
    let f = tausche(I.FS, "in vec3 vn, vr, vp, vc;", "in vec3 vn, vr, vp, vc, wp; uniform vec3 auge, keyl, keyf, amb, randl, randf; uniform vec4 schatten;"); f = tausche(f, "void main(){", "void main(){ if(schatten.a>.5){ f=vec4(schatten.rgb,0.); return; }"); f = tausche(f, "vec3(-.5,.62,.75)", "keyl");
    f = tausche(f, /float rand=[\s\S]*$/, `o*=mix(amb,keyf,hell); float fr=1.-max(dot(n,normalize(auge-wp)),0.), rk=smoothstep(.52,.57,fr)*smoothstep(-.15,.15,dot(n,normalize(randl))); o=mix(o,randf*(.55+c*.7),rk*.92); f=vec4(min(o,1.),0.); }`);
    P = { figur: bau(v, f), raum: bau(VOLL, RAUM), fx: bau(FXV, FXF), hell: bau(VOLL, HELL), nach: bau(VOLL, NACH) };
    voll = gl.createVertexArray(); gl.bindVertexArray(voll); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    fxVao = gl.createVertexArray(); fxPuffer = gl.createBuffer(); gl.bindVertexArray(fxVao); gl.bindBuffer(gl.ARRAY_BUFFER, fxPuffer); [[3, 0], [2, 12], [3, 20], [3, 32]].forEach(([n, ab], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, ab); });
    return geladen = true;
  }
  function ziele(w, h) {
    if (Z?.w === w && Z.h === h) return Z; if (Z) { for (const r of Z.rb) gl.deleteRenderbuffer(r); for (const x of Z.alle) { gl.deleteFramebuffer(x.fb); if (x.tex) gl.deleteTexture(x.tex); } }
    const alle = [], tex = (a, b) => { const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const x = { fb, tex: t, w: a, h: b }; alle.push(x); return x; };
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), ms = { fb: gl.createFramebuffer() }, rb = [gl.RGBA8, gl.DEPTH_COMPONENT24].map((art, i) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, art, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); return r; }); alle.push(ms);
    const v = (k) => [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))]; return Z = { w, h, ms, rb, alle, bild: tex(w, h), a1: tex(...v(4)), a2: tex(...v(4)), c1: tex(...v(16)), c2: tex(...v(16)) };
  }
  function tafel(nr) { // gemalte Kulisse als Panorama
    if (tafeln.has(nr)) return tafeln.get(nr); const c = document.createElement("canvas"); c.width = 1024; c.height = 661; const q = c.getContext("2d"); q.scale(1024 / 960, 1024 / 960); SZENEN[nr].male(malzeug(q, 960, 620, 4001 + nr * 97)); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tafeln.set(nr, t); return t;
  }
  /* ---------- Rechnen im Raum ---------- */
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function kamera({ e, z, fov = .8, roll = 0 }, seiten) {
    const v = norm(minus(z, e)), r0 = norm(kreuz(v, [0, 1, 0])), o0 = kreuz(r0, v), c = Math.cos(roll), s = Math.sin(roll), r = r0.map((x, i) => x * c + o0[i] * s), o = o0.map((x, i) => x * c - r0[i] * s), F = 1 / Math.tan(fov / 2), n = .4, w = 400, A = (w + n) / (w - n), B = -2 * w * n / (w - n), M = [];
    for (let i = 0; i < 3; i++) M.push(r[i] * F / seiten, o[i] * F, v[i] * A, v[i]); M.push(-punkt(r, e) * F / seiten, -punkt(o, e) * F, -punkt(v, e) * A + B, -punkt(v, e));
    return { e, v, r, o, F, seiten, M: new Float32Array(M), schirm: (p, W, H) => { const d = minus(p, e), t = punkt(d, v); return t < .3 ? null : [W / 2 + punkt(d, r) * F / seiten / t * W / 2, H / 2 - punkt(d, o) * F / t * H / 2, F / t * H / 2]; } };
  }
  /* ---------- Effekte sammeln ---------- */
  const farben = new Map(), farbe = (f) => { let x = farben.get(f); if (!x) farben.set(f, x = rgb(f)); return x; };
  function sammler(K) {
    const D = [], ecke = (p, u, v, c, a, k, s) => D.push(p[0], p[1], p[2], u, v, c[0], c[1], c[2], a, k, s), viereck = (a, b, c, d, f, art, k, s, u = [[-1, -1], [1, -1], [1, 1], [-1, 1]]) => { const q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) ecke(q[i], u[i][0], u[i][1], f, art, k, s); };
    const schild = (p, r, f, art, k, s = 0, { hoch = 1, dreh = 0, tiefe = 0 } = {}) => { const c = Math.cos(dreh), q = Math.sin(dreh), x = K.r.map((a, i) => (a * c + K.o[i] * q) * r), y = K.o.map((a, i) => (a * c - K.r[i] * q) * r * hoch), m = p.map((a, i) => a + K.v[i] * tiefe); viereck([0, 1, 2].map((i) => m[i] - x[i] - y[i]), [0, 1, 2].map((i) => m[i] + x[i] - y[i]), [0, 1, 2].map((i) => m[i] + x[i] + y[i]), [0, 1, 2].map((i) => m[i] - x[i] + y[i]), farbe(f), art, k, s); };
    return { D, schild,
      band(Q, w, f, art, { k = 1, s = 0, form } = {}) { const n = Q.length - 1; if (n < 2 || w <= 0) return; const c = farbe(f), L = [], R = []; for (let i = 0; i <= n; i++) { const t = minus(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)]), q = norm(kreuz(t, minus(Q[i], K.e))), b = w * (form ? form(i / n) : Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(i / n, 1.6))), .7)); L.push(Q[i].map((x, j) => x - q[j] * b)); R.push(Q[i].map((x, j) => x + q[j] * b)); } for (let i = 0; i < n; i++) viereck(L[i], L[i + 1], R[i + 1], R[i], c, art, k, s, [[i / n, -1], [(i + 1) / n, -1], [(i + 1) / n, 1], [i / n, 1]]); },
      funke(p, q, w, f, k = 1) { const s = norm(kreuz(minus(q, p), minus(p, K.e))).map((x) => x * w); viereck(p, q.map((x, i) => x - s[i] * .3), q.map((x, i) => x + s[i]), p.map((x, i) => x + s[i] * .5), farbe(f), 10, k, 0, [[0, -1], [1, -1], [1, 1], [0, 1]]); },
      ring(p, r, f, k, n = [0, 1, 0], s = 0) { const a = norm(kreuz(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), b = kreuz(n, a), e = (x, y) => p.map((o, i) => o + (a[i] * x + b[i] * y) * r); viereck(e(-1, -1), e(1, -1), e(1, 1), e(-1, 1), farbe(f), 16, k, s); } };
  }
  const flaeche = (ziel, p, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, ziel); gl.viewport(0, 0, w, h); gl.useProgram(p); };
  function bild(S, w, h) { // S: { nr, kam, fig, fx, zeit, raum, licht, post }
    if (!start()) return null; const L = I.flaeche; if (L.width !== w || L.height !== h) { L.width = w; L.height = h; } const T0 = tafel(S.nr), X = S.fig.map((q) => I.figur(q.kleid)), z = ziele(w, h), K = kamera(S.kam, w / h), R = S.raum, LI = S.licht, N = S.post || {}, f3 = (p, n, x) => gl.uniform3f(p.u[n], ...(typeof x === "string" ? farbe(x) : x));
    gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.depthMask(true);
    flaeche(z.ms.fb, P.raum, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(voll); gl.bindTexture(gl.TEXTURE_2D, T0);
    f3(P.raum, "auge", K.e); f3(P.raum, "vor", K.v); f3(P.raum, "rechts", K.r.map((x) => x * K.seiten / K.F)); f3(P.raum, "oben", K.o.map((x) => x / K.F)); f3(P.raum, "glut", R.glut); f3(P.raum, "boden", R.boden); f3(P.raum, "kraftf", R.kraftf || R.glut); gl.uniform4f(P.raum.u.kraft, ...(R.kraft || [0, 0, 1, 0])); for (const [i, n] of [[0, "s1"], [1, "s2"]]) { const q = S.fig[i]; gl.uniform4f(P.raum.u[n], q ? q.ort[0] : 999, q ? q.ort[2] : 999, q ? 2.3 * (q.gross || 1) * Math.max(.25, 1 - q.ort[1] * .05) : .1, 0); } gl.uniform1f(P.raum.u.zeit, S.zeit); gl.uniform1f(P.raum.u.feuer, R.feuer ?? 1); gl.uniform1f(P.raum.u.dunkel, R.dunkel ?? .8); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); const p = P.figur, u = p.u; gl.useProgram(p); gl.uniformMatrix4fv(u.sicht, false, K.M); gl.uniform1f(u.zeit, S.zeit); f3(p, "auge", K.e); f3(p, "keyl", LI.keyl); f3(p, "keyf", LI.key); f3(p, "amb", LI.amb); f3(p, "randl", LI.randl); f3(p, "randf", LI.rand);
    S.fig.forEach((q, i) => { const x = X[i], s = q.s, gr = q.gross || 1, weit = Math.hypot(...minus([q.ort[0], q.ort[1] + 6, q.ort[2]], K.e)); gl.bindVertexArray(x.vao); gl.bindTexture(gl.TEXTURE_2D, x.tex); gl.uniform2f(u.dreh, Math.cos(q.yaw), Math.sin(q.yaw)); gl.uniform3f(u.ort, ...q.ort); gl.uniform1f(u.gross, gr); gl.uniform2f(u.um, (s.salto || 0) * 2 * Math.PI, (s.kipp || 0) * 1.5); gl.uniform1f(u.lid, q.lid || 0); gl.uniform4f(u.schatten, ...(q.schatten || [0, 0, 0, 0]));
      gl.uniform4f(u.arme, s.a1, s.a2, s.e1, s.e2); gl.uniform4f(u.beine, s.h1, s.h2, s.k1, s.k2); gl.uniform4f(u.rumpf, s.neig || 0, s.tw || 0, s.zug || 0, 0); gl.uniform2f(u.fuss, s.f1 || 0, s.f2 || 0); gl.cullFace(gl.FRONT); gl.uniform1f(u.linie, Math.min(.05, .004 + weit / K.F * .0021)); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0); gl.cullFace(gl.BACK); gl.uniform1f(u.linie, 0); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0); });
    const F = sammler(K); S.fx?.(F, K); if (F.D.length) { gl.useProgram(P.fx); gl.uniformMatrix4fv(P.fx.u.sicht, false, K.M); gl.uniform1f(P.fx.u.zeit, S.zeit); gl.bindVertexArray(fxVao); gl.bindBuffer(gl.ARRAY_BUFFER, fxPuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F.D), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, F.D.length / 11); gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, z.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.bild.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // Leuchten: helle Stellen in zwei Größen weichzeichnen
    gl.bindVertexArray(voll); const weich = (von, nach, x, y, schwelle = 0) => { flaeche(nach.fb, P.hell, nach.w, nach.h); gl.bindTexture(gl.TEXTURE_2D, von.tex); gl.uniform2f(P.hell.u.schritt, x, y); gl.uniform1f(P.hell.u.schwelle, schwelle); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    weich(z.bild, z.a1, 1 / w, 1 / h, .72); weich(z.a1, z.a2, 1 / z.a1.w, 0); weich(z.a2, z.a1, 0, 1 / z.a1.h); weich(z.a1, z.c1, 1 / z.a1.w, 0); weich(z.c1, z.c2, 1 / z.c1.w, 0); weich(z.c2, z.c1, 0, 1 / z.c1.h);
    flaeche(null, P.nach, w, h); [[z.bild, "bild"], [z.a1, "b1"], [z.c1, "b2"]].forEach(([x, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.tex); gl.uniform1i(P.nach.u[n], i); }); gl.activeTexture(gl.TEXTURE0);
    const q = P.nach.u; gl.uniform2f(q.zug, ...(N.zug || [0, 0])); gl.uniform2f(q.mitte, ...(N.mitte || [.5, .5])); gl.uniform1f(q.stoss, N.stoss || 0); gl.uniform1f(q.satt, N.satt ?? 1.12); gl.uniform1f(q.hellig, N.hell ?? 1.08); gl.uniform1f(q.leucht, N.leucht ?? 1); gl.uniform1f(q.zeit, S.zeit % 60); gl.uniform1f(q.modus, N.modus || 0); gl.uniform1f(q.seiten, w / h); f3(P.nach, "fa", N.fa || "#000000"); f3(P.nach, "fb0", N.fb || "#ffffff"); f3(P.nach, "glut", R.glut); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return K;
  }
  return { bild, kamera, get flaeche() { return I.flaeche; }, bereit: start, vorbereite(nr) { if (start()) tafel(nr); } };
})();
