// Isekai Sandbox — relva viva: tufos de lâminas curvas em volta da câmera, com ondas de vento, que se dobram quando alguém passa.
'use strict';
(() => {
  // Blocos onde nasce capim: [densidade, altura, usa a cor do bioma]
  const SOLO = new Map(); const solo = (k, d, h, t) => { if (ID[k] !== undefined) SOLO.set(ID[k], [d, h, t]); };
  solo('capim', 1, 1, 1); solo('capim_umbral', .8, 1.05, 0); solo('capim_astral', .9, .9, 0); solo('capim_rubro', .75, .8, 0); solo('capim_ceu', 1, .95, 0);
    solo('musgo', .3, .5, 1); solo('capim_neve', .22, .6, 0);
  const NL = 5, VL = 9;                              // lâminas por tufo e vértices por lâmina
  const Q = { nao: { r: 0, k: 0 }, baixa: { r: 0, k: 0 }, media: { r: 24, k: 6 }, alta: { r: 46, k: 9 }, ultra: { r: 60, k: 11 } };
  const VS = GL_HEAD + `layout(location=0) in uvec2 aI; uniform mat4 uVP; uniform vec3 uOrg; uniform vec2 uRel; uniform vec4 uPisa[14];
    uniform float uNPisa, uLam;
    out vec3 vP; out vec3 vK; flat out vec4 vL; flat out ivec2 vC; out vec3 vN;` + GL_ENV + (GL_ENV.includes('ventoRelva') ? '' : `
    float ventoRelva(vec2 w){ return smoothstep(.45,.65,texture(uNoise,w*.0105-uTime*vec2(.021,.0075)).r); }`) + `
    float hz(float n){ return fract(sin(n)*43758.5453); }
    const float TT[9]=float[9](0.,0.,.5,0.,.5,.5,.5,.5,1.); const float LD[9]=float[9](-1.,1.,-1.,1.,1.,-1.,-1.,1.,0.);
    void main(){
      uint a=aI.x, b=aI.y; vec3 c=vec3(float(a&255u),0.,float((a>>8)&255u))/16.; c.y=float((a>>16)&255u); float sem=float(a>>24)+c.x*7.3+c.z*13.7;
        int li=gl_VertexID/9, vi=gl_VertexID%9; float t=TT[vi], ld=LD[vi], g=float(li);
      vC=ivec2(int(b&15u),int((b>>20)&255u)); vL=vec4(float((b>>8)&15u),float((b>>12)&15u),float((b>>16)&15u),float((b>>4)&15u))/15.;
        float alt=float(b>>28)/10., posto=float((a>>24)&255u)/255.;
      vec3 o=c+uOrg; float D=length(o.xz); vec2 w=o.xz+uCam.xz;
        float dens=mix(1.,.30,smoothstep(8.,uRel.x*.8,D)), viva=clamp((dens-posto)*7.,0.,1.)*smoothstep(uRel.x,uRel.x*.72,D);
      float r1=hz(sem+g*1.7), r2=hz(sem*1.3+g*3.1), r3=hz(sem*.7+g*5.3), an=6.2832*(r1+g*.21); vec2 dir=vec2(cos(an),sin(an)); o.xz+=dir*(.05+.30*r2);
      float man=texture(uNoise,w*.021).r, h=alt*(.17+.20*smoothstep(.38,.68,man)+.17*r3*r3)*viva*smoothstep(.5,2.4,length(o-vec3(0.,-.4,0.)));
        float raj=ventoRelva(w), fl=sin(uTime*(2.2+r1)+w.x*.6+w.y*.4+r2*6.);
      vec2 dob=dir*(.18+.30*r2); vec2 vt=vec2(.92,.38)*(.10+.62*raj+.06*fl)+dir.yx*.05*fl; float baixa=1.;
      if(D<30.) for(int i=0;i<int(uNPisa);i++){ vec3 q=o-uPisa[i].xyz; float l=length(q.xz); if(uPisa[i].w<0.){
        float c=smoothstep(-uPisa[i].w+.5,-uPisa[i].w-.1,l)*step(abs(q.y),2.4); baixa*=1.-.93*c; vt*=1.-c; continue; }
        float k=(1.-smoothstep(uPisa[i].w*.35,uPisa[i].w,l))*step(abs(q.y),1.6); dob+=q.xz/max(l,.05)*k*1.6; baixa*=1.-.62*k; vt*=1.-.7*k; }
      vec2 cur=(dob+vt)*h; float ar=t*t; vec3 p=o; p.xz+=cur*ar; float cl=length(cur)*ar; p.y+=baixa*sqrt(max(h*h*t*t-cl*cl*.8,h*h*t*t*.1));
      vec3 V=normalize(p); vec2 lado=normalize(mix(vec2(-dir.y,dir.x),vec2(-V.z,V.x)*sign(dot(vec2(-dir.y,dir.x),vec2(-V.z,V.x))+1e-4),.62));
        float larg=(.024+.020*r3)*(1.+D*.036)*uLam*(1.-t*.40)*min(1.,viva*3.); p.xz+=lado*ld*larg;
      vN=normalize(vec3((dob+vt).x*.16+lado.x*ld*.22,1.,(dob+vt).y*.16+lado.y*ld*.22)); vK=vec3(t,raj,r3); vP=p; if(viva<=.01) p=vec3(0.,0.,9.);
        gl_Position=viva<=.01?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);
    }`;
  const FS = GL_HEAD + `in vec3 vP; in vec3 vK; flat in vec4 vL; flat in ivec2 vC; in vec3 vN; out vec4 o; uniform sampler2DArray uTex; uniform vec3 uRamp[6];
    ` + GL_ENV + GL_LIGHT + `
    void main(){ vec3 w=vP+uCam; vec3 t=textureLod(uTex,vec3(fract(w.xz*.5),float(vC.y)),4.5).rgb, a=t*t*(.75+.25*t);
      bool cor=vC.y==CAMADA_A||vC.y==CAMADA_B; if(cor){ float r=float(vC.x)/15.*5.; int i=min(int(r),4); a*=mix(uRamp[i],uRamp[i+1],r-float(i))*1.40; VARIA }
      vec3 N=normalize(vN); a*=mix(vec3(.46,.60,.66),mix(vec3(1.06,1.10,.90),vec3(1.42,1.34,.82),vK.z*.85),smoothstep(0.,.92,vK.x));
      vec3 c=shade(a,N,vec3(0.,1.,0.),vP,vL,mix(.55,1.,vK.x),0.,.25); c+=c*vK.y*vK.x*(.34)*(1.-uNight)*smoothstep(.3,.8,vL.a); o=vec4(fogged(c,vP),1.); }`
    .replace('CAMADA_A', BLOCKS[ID.capim].tex[0]).replace('CAMADA_B', BLOCKS[ID.musgo].tex[0]).replace('VARIA',
      GL_ENV.includes('variaRelva') ? 'a=variaRelva(a,w.xz);' : 'a*=.86+.28*texture(uNoise,w.xz*.011+w.y*.007).r;');
  let G = null, gl = null, ligado = false, V = new Map(), fila = [], buf = new Uint32Array(16384), quem = [], tri = 0;
    const pis = new Float32Array(56), org = [0, 0, 0], rel = [40, 0], planos = Array.from({ length: 6 }, () => [0, 0, 0, 0]),
    rastro = Array.from({ length: 4 }, () => [0, 0, 0, 0]);

  function constroi(c, e, K_) {
    const b = c.b, l = c.l, y0 = Math.max(1, c.lo | 0), y1 = Math.min(CH - 2, c.hi | 0), S = []; for (let y = y0; y <= y1;
      y++) for (let i = y << 8, f = i + 256; i < f; i++) { const q = SOLO.get(b[i]); if (!q) continue; const u = b[i + 256];
      if (u && KIND[u] !== K.CROSS) continue; if ((l[i + 256] >> 12) < 4) continue; S.push(i); }
    e.v = c.v; e.n = 0; if (!S.length) { return; } const X0 = c.cx * 16, Z0 = c.cz * 16; let n = 0; const lim = S.length * K_ * 2;
      if (buf.length < lim) buf = new Uint32Array(lim + 4096);
    // uma volta por posto: desenhar só o começo do buffer rareia o capim por igual
    for (let k = 0; k < K_; k++) for (const i of S) { const q = SOLO.get(b[i]), x = i & 15, z = i >> 4 & 15, y = i >> 8, h = hash3(X0 + x, y * 31 + k, Z0 + z,
      77); if ((h >>> 24) / 255 > q[0]) continue;
      const L = l[i + 256], posto = Math.min(255, ((k + (h >>> 16 & 255) / 255) / K_ * 255) | 0), px = (x << 4) + (h & 15), pz = (z << 4) + (h >>> 4 & 15),
      alt = Math.min(15, Math.round(q[1] * 10)); buf[n++] = px | pz << 8 | (y + 1) << 16 | posto << 24;
      buf[n++] = (q[2] ? c.tint[z << 4 | x] & 15 : 0) | (L >> 12) << 4 | (L >> 8 & 15) << 8 | (L >> 4 & 15) << 12 | (L & 15) << 16 | BLOCKS[b[i]].tex[0] << 20 | alt << 28; }
    e.n = n / 2; e.y0 = (S[0] >> 8) + 1; e.y1 = (S[S.length - 1] >> 8) + 2.4; if (!e.vao) { e.vao = gl.createVertexArray(); e.vb = gl.createBuffer();
      gl.bindVertexArray(e.vao); gl.bindBuffer(gl.ARRAY_BUFFER, e.vb); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 2, gl.UNSIGNED_INT, 8, 0);
      gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null); }
    gl.bindBuffer(gl.ARRAY_BUFFER, e.vb); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n), gl.STATIC_DRAW);
  }
  const larga = e => { if (e.vao) { gl.deleteVertexArray(e.vao); gl.deleteBuffer(e.vb); } }, zera = () => { for (const e of V.values()) larga(e); V.clear();
    };
  // quem amassa a relva: jogador, os passos recentes dele e os bichos por perto
  function pisadas(g, cam) {
    let n = 0; const poe = (x, y, z, r) => { if (n >= 14) return; pis[n * 4] = x - cam[0]; pis[n * 4 + 1] = y - cam[1]; pis[n * 4 + 2] = z - cam[2];
      pis[n * 4 + 3] = r; n++; }, P = g.player; if (g.state !== 'titulo') { poe(P.x, P.y, P.z, 1.15); const t = g.t;
      if (!rastro.u || Math.hypot(P.x - rastro.u[0], P.z - rastro.u[1]) > .8) { rastro.u = [P.x, P.z]; const q = rastro.shift(); q[0] = P.x; q[1] = P.y;
      q[2] = P.z; q[3] = t; rastro.push(q); } for (const q of rastro) { const i = t - q[3];
      if (i < 2.2 && q[3] > 0) poe(q[0], q[1], q[2], .85 * (1 - i / 2.2) + .05); } }
    for (const e of g.ents.list) { if (n >= 10) break; if (e.morto || e.voa || e.tipo === 'item') continue;
      const d = (e.x - cam[0]) ** 2 + (e.z - cam[2]) ** 2; if (d < 900) poe(e.x, e.y, e.z, (e.w || .4) * (e.escala || 1) * 1.5 + .5); }
    if (typeof Fx !== 'undefined') for (const q of Fx.decalques) if (!q.n && q.tipo !== 4) { const c = q.segue || q, k = Math.min(1, q.t * 5) * Math.min(1,
      (q.dur - q.t) * 5); if (k > .1) poe(c.x, c.y, c.z, -(q.tipo === 6 ? Math.max(q.larg, q.comp * .5) : q.raio) * k); } return n;
  }
  function pinta(R, s, VP) {
    if (!ligado || !V.size) return; const cam = s.cam, q = Q[Graf.v('relva')] || Q.alta; if (!q.r || s.under) return; VP = VP || R.env.uVP;
      for (let i = 0; i < 6; i++) { const r = i >> 1, g = i & 1 ? -1 : 1, p = planos[i]; for (let c = 0; c < 4; c++) p[c] = VP[c * 4 + 3] + g * VP[c * 4 + r];
      }
    const np = pisadas(G, cam); rel[0] = q.r; if (!R.P.relva) R.P.relva = R.prog(VS, FS); R.use('relva', { uRel: rel, uPisa: pis, uNPisa: np, uLam: 1 }); gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE); const U = R.cur.u; tri = 0; quem.length = 0;
    for (const e of V.values()) { if (!e.n) continue;
      const x = e.cx * 16 - cam[0], z = e.cz * 16 - cam[2], dx = Math.max(x, 0, -x - 16), dz = Math.max(z, 0, -z - 16), d = Math.hypot(dx, dz);
      if (d > q.r) continue; const a = e.y0 - 1 - cam[1], b = e.y1 - cam[1]; let fora = false;
      for (const p of planos) if (p[0] * (p[0] > 0 ? x + 16 : x) + p[1] * (p[1] > 0 ? b : a) + p[2] * (p[2] > 0 ? z + 16 : z) + p[3] < 0) { fora = true;
      break; } if (fora) continue; e.d = d; quem.push(e); }
    quem.sort((a, b) => a.d - b.d); for (const e of quem) { const k = smooth(8, q.r * .8, e.d), dens = 1 - .7 * k,
      m = Math.min(e.n, Math.ceil(e.n * Math.min(1, dens + 1 / q.k))), lam = e.d < 14 ? NL : e.d < 28 ? 4 : 3; org[0] = e.cx * 16 - cam[0]; org[1] = -cam[1];
      org[2] = e.cz * 16 - cam[2]; gl.uniform3fv(U.uOrg.l, org); gl.uniform1f(U.uLam.l, lam === NL ? 1 : lam === 4 ? 1.15 : 1.4); gl.bindVertexArray(e.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, lam * VL, m); tri += m * lam * 3; }
    gl.bindVertexArray(null); if (R.stats) R.stats.tri += tri;
  }
  Reg.programas.push(() => Renderer.leve ? [] : [[VS, FS]]);
  Reg.sistema.push({ nome: 'relva', ordem: 21,
    inicia(g) { G = g; gl = g.R.gl; if (!Renderer.leve) g.R.P.relva = g.R.prog(VS, FS); g.R.ganchos.opaco.push(pinta); ligado = true; Bus.on('mundo', zera);
      Bus.on('dimensao', zera); },
    ajustes(g, k) { if (ligado && (!k || k === 'qual')) zera(); },
    desenha(g, R, cam) {
      const q = Q[Graf.v('relva')] || Q.alta; if (!ligado || !q.r) return; const X = Math.floor(cam[0] / 16), Z = Math.floor(cam[2] / 16), r = Math.ceil(q.r / 16);
        let melhor = null, bd = 1e9; const W = g.world;
      for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const k = (X + x) * 65536 + Z + z, c = W.ch.get(k); if (!c || !c.b || !c.l) continue;
        const e = V.get(k); if (e && e.v === c.v) continue; const d = x * x + z * z + (e ? 3 : 0); if (d < bd) { bd = d; melhor = c; } }
      if (melhor) { const k = melhor.cx * 65536 + melhor.cz; let e = V.get(k); if (!e) V.set(k, e = { cx: melhor.cx, cz: melhor.cz, vao: null, n: 0 });
        constroi(melhor, e, q.k); }
      if (V.size > (2 * r + 3) ** 2) for (const [k, e] of V) if (Math.abs(e.cx - X) > r + 1 || Math.abs(e.cz - Z) > r + 1) { larga(e); V.delete(k); }
    } });
  Reg.relva = { get triangulos() { return tri; }, get chunks() { return V.size; } };
})();
