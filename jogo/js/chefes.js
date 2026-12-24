// Isekai Sandbox — chefes em luta: cérebro, golpes com aviso, cenas de chegada e queda, selos, dragões livres e o ovo no braseiro.
'use strict';
/* COMO FUNCIONA
   Uma arena é a marca 'chefe' de uma obra. Perto dela o guardião aparece dormindo; ao entrar no círculo começa a chegada (cena) e depois a luta.
   Durante a luta: G.chefe = { ent, nome, titulo, fase, fases, postura 0..1, eco } e Bus 'chefe'(ent, 'inicio'|'fase'|'fim'|'fuga').
   Reg.chefe.chave = { reino, nivel, raio, fases, limiar:[fração de vida de cada virada], camZ, cor:[a,b], ataques:{...}, chegada(L), virada(L, n), queda(L),
     cenario(L, dt), ceu(L, sky), pensa(L, dt) (cérebro próprio), dicas:{} }
   Ataque = { gn: golpe do modelo que anima, min, max, cd, peso, fase, prep, dur, rec, apara, ini(L,e,a), bate(L,e,a), passo(L,e,a,dt,k), sempre, fim }
     `prep` é o tempo do aviso: o desenho no chão enche exatamente até `bate`. Dourado = dá para aparar (golpe ou escudo na hora da estrela); vermelho = saia.
   Reg.kitChefe tem as ferramentas (avisos, ondas, tiros, poças, pontos fracos, cena, legenda) e: comeca(chave, {x,y,z,rot, eco}), encerra(motivo), cena(planos). */
(() => {
const PI2 = Math.PI * 2, sen = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, sm = smooth;
const COR = { perigo: [1, .22, .13], apara: [1, .80, .26], gelo: [.42, .80, 1], fogo: [1, .45, .12], veneno: [.72, .35, 1], eter: [.7, .5, 1],
  sombra: [.85, .2, .85], vida: [.45, 1, .6], areia: [1, .72, .34], luz: [1, .9, .6], neon: [.3, .9, 1] };
let G = null, L = null, cena = null;
const kit = Reg.kitChefe = { COR, get luta() { return L; }, get G() { return G; }, get emCena() { return !!cena; }, ult: { golpe: -9, escudo: -9, lista: [] } };
const frente = y => [-sen(y), -cos(y)], rumo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z), dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
const som = (n, o) => { try { if (G.snd && G.snd.play) G.snd.play(n, o); } catch (e) { /* som novo que ainda não existe */ } };
const treme = f => G.treme && G.treme(f), px = (e, y = 1) => ({ x: e.x, y: e.y + y, z: e.z });
Object.assign(kit, { frente, rumo, dist, som, treme });
// Ents.vira e Ents.anda pedem uma DIREÇÃO; aqui a gente pensa em alvos no mundo
kit.vira = (e, x, z, dt, giro) => G.ents.vira(e, x - e.x, z - e.z, dt, giro);
kit.anda = (e, x, z, vel, dt, giro) => G.ents.anda(e, x - e.x, z - e.z, vel, dt, giro);
// Fx.solta com dois cuidados: partícula nascida dentro de bloco sai preta (sobe até o ar) e explosão grande não pode cobrir a luta de fumaça
kit.efe = (k, x, y, z, o = {}) => { const W = G.world; for (let i = 0; i < 9; i++) { const b = W.em(x, y + .3, z); if (!(b > 0 && SOLID[b])) break; y += 1; }
  if (k === 'explosao' && o.n === undefined) o = { ...o, n: o.esc > 1.4 ? .42 : .65 };
  // fumaça, poeira e entulho colados na lente viram uma parede: perto da câmera saem poucos e pequenos
  if (GROSSO.has(k)) { const p = perto(x, y, z); if (p < 1) o = { ...o, n: (o.n ?? 1) * p * p, esc: (o.esc ?? 1) * (.45 + .55 * p) };
    if ((o.n ?? 1) < .03) return; }
  Fx.solta(k, x, y, z, o);
};
const GROSSO = new Set(['explosao', 'fumaca', 'poeira', 'terra', 'vapor', 'sombra', 'fogo']);
// 0 na lente … 1 a uns 7 blocos dela
const perto = (x, y, z) => { const c = G.cam0; return clamp((hyp(x - c[0], y - c[1], z - c[2]) - 1.6) / 5, 0, 1); };
// pedaço de bloco que voa (nunca nasce na cara da câmera)
kit.caco = (x, y, z, ...r) => { if (perto(x, y, z) > .45) Fx.estilhaco(x, y, z, ...r); };
// ponto do modelo em coordenadas do mundo
const pt = (e, osso, p) => { if (!e.pose || !e.pose.W) return [e.x, e.y + e.h * .6, e.z]; const q = e.pose.ponto(osso, p), c = G.cam0;
  return [q[0] + c[0], q[1] + c[1], q[2] + c[2]]; };
kit.pt = pt;

// ================= desenho próprio: véu da arena e poças no chão =================
// uM: raio, altura, tipo, raio de dentro (0..1). tipos: 0 véu · 1 fogo · 2 gelo · 3 estática · 4 redemoinho · 5 esporos · 6 rachaduras acesas · 7 luz boa
const V_CH = GL_HEAD + `uniform mat4 uVP; uniform vec3 uC; uniform vec4 uM; out vec3 vP; out vec2 vT;
void main(){ const ivec2 Q[6]=ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1)); ivec2 q=Q[gl_VertexID%6];
  if(uM.z<.5){ float s=float(gl_VertexID/6+q.x)/96., a=s*6.2831853; vT=vec2(s,float(q.y)); vP=uC+vec3(cos(a)*uM.x,vT.y*uM.y,sin(a)*uM.x); }
  else { vT=vec2(q)*2.-1.; vP=uC+vec3(vT.x*uM.x,0.,vT.y*uM.x); } gl_Position=uVP*vec4(vP,1.); }`;
const F_CH = GL_HEAD + `in vec3 vP; in vec2 vT; out vec4 o; uniform vec4 uM; uniform vec3 uCorA,uCorB,uJ; uniform float uA,uK;` + GL_ENV + `
float nz(vec2 p){ return texture(uNoise,p).r; }
float fb(vec2 p){ return nz(p)*.55+nz(p*2.13+.37)*.3+nz(p*4.31+.71)*.15; }
float hh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
void main(){ float t=uTime,a=0.; vec3 c=vec3(0.),luz=uAmb*1.2+uSunCol*.45; int tp=int(uM.z+.5);
  if(tp==0){ float v=vT.y, d=length(vP-uJ), pr=smoothstep(12.,3.,d), b=pow(1.-v,1.7); vec2 p=vec2(vT.x*uM.x*.16,v*uM.y*.05);
    float n=fb(p*.55+vec2(t*.008,-t*.02))*.6+fb(p*1.4+vec2(-t*.016,-t*.04))*.4, k=smoothstep(.30,.70,n+b*.18);
    float on=fract(t*.55), anel=exp(-abs(d-1.4-on*5.)*3.2)*pr*(1.-on);
    float fio=smoothstep(.35,.0,abs(fract(vT.x*uM.x*1.9+n*.9)-.5))*pow(max(0.,1.-v*2.2),2.);
    vec2 no=vec2(cos(vT.x*6.2831853),sin(vT.x*6.2831853)); float fora=step(dot(vP.xz,no),0.), lente=smoothstep(.8,7.,length(vP));
    a=b*(.10+.30*pr)*k+anel*.28+fio*.16*(.25+pr)+exp(-v*46.)*.6; c=mix(uCorA,uCorB,k*.8)*(.55+.35*pr)+uCorB*(anel*.7+fio*.5+exp(-v*46.)*.9); a*=smoothstep(1.,.75,v)*mix(1.,.10,fora)*(.12+.88*lente);
    if(uM.z>.1){ n=fb(vec2(vT.x*uM.x*.9,v*.35-t*.5)); a=pow(1.-v,1.3)*smoothstep(.22,.62,n+(1.-v)*.35)*.9; c=mix(uCorA,uCorB,1.-v)*(1.1+.9*(1.-v)); } }
  else { float r=length(vT); if(r>1.) discard; vec2 w=(vP+uCam).xz; float an=atan(vT.y,vT.x), n=fb(w*.045+t*.004), R=uM.x;
    float f=(1.-r)*R+(n-.5)*2.2, bo=smoothstep(.0,.55,f); if(uM.w>0.) bo*=smoothstep(0.,.5,(r-uM.w)*R+(n-.5)*1.6);
    if(tp==1){ float q=fb(w*.11+vec2(t*.012,-t*.017)), v=1.-abs(q*2.-1.), l=smoothstep(.80,.97,v), h=smoothstep(.35,.75,fb(w*.07-t*.02)); 
      c=mix(vec3(.035,.012,.02),uCorA*(.5+h),.35+.5*h)+uCorB*l*2.2+uCorA*smoothstep(.55,.05,f)*1.5*bo; a=bo*.90; }
    else if(tp==2){ float q=fb(w*.06), v=1.-abs(fb(w*.10+.3)*2.-1.), l=smoothstep(.93,.985,v); vec3 e=skyBase(normalize(vec3(vP.x,abs(vP.y)+2.,vP.z)));
      c=mix(uCorA*.55,uCorB,.35+.5*q)*luz*1.15+e*.28+vec3(.8,.95,1.)*l*.55+uCorB*smoothstep(.5,.0,f)*.5; a=bo*(.62+.25*l); }
    else if(tp==3){ float q=floor(t*13.); vec2 g=floor(w*4.)/4., gg=floor(w*1.2)/1.2; float h=hh(g+q*.13), s=hh(gg+floor(t*5.)*.31), li=step(.5,fract(w.y*3.+t*4.));
      c=mix(vec3(.012,.008,.03),mix(uCorA,uCorB,s),step(.66,h))*(.55+.7*li)+vec3(1.1)*step(.965,h)+mix(uCorA,uCorB,s)*smoothstep(.6,.0,f)*1.2; a=smoothstep(.0,.12,f)*.92; }
    else if(tp==4){ float s=sin(an*3.+log(r+.03)*7.+t*6.), z=sin(an*5.+log(r+.03)*9.+t*8.+n*4.); c=mix(uCorA*.45,uCorB,.5+.5*s)*luz*(.55+.6*r)+uCorB*smoothstep(.8,1.,z)*.35;
      c*=smoothstep(.0,.35,r)*.9+.1; a=bo*(.62+.3*(1.-r)); }
    else if(tp==5){ float q=fb(w*.06+vec2(t*.02,t*.013)), h=step(.985,hh(floor(w*5.)+floor(t*3.)*.1)); c=mix(uCorA*.5,uCorB,q)*(.5+.4*q)+uCorB*h*1.6; a=bo*(.40+.35*q); }
    else if(tp==6){ float v=1.-abs(fb(w*.034+.11)*2.-1.), z=1.-abs(fb(w*.075+.5)*2.-1.), l=smoothstep(.974-.010*uK,.996,v)+smoothstep(.982,.998,z)*.55, p=.6+.4*sin(t*2.+n*20.);
      c=uCorB*1.55*l*p+uCorA*smoothstep(.92,.985,v)*.8; a=clamp(l*.9+smoothstep(.93,.985,v)*.4,0.,1.)*uK*smoothstep(0.,1.5,f); }
    // 9 aviso redondo ou em cone, 10 em faixa: base escura e borda dura por baixo do brilho de Fx, para ler também em neve e areia ao sol
    else if(tp==9){ float ar=uJ.y, y=uJ.x, ang=atan(-vT.x,-vT.y)-y; ang=mod(ang+3.14159265,6.2831853)-3.14159265; float lado=ar<6.2?(ar*.5-abs(ang))*r*R:9.; if(lado<0.) discard;
      float b=min((1.-r)*R,lado), bo=smoothstep(.30,.20,b)*smoothstep(.0,.05,b), ex=smoothstep(.10,.0,b), ch=step(r,uK); c=mix(uCorA*.34,uCorA*.95,bo); a=max(max(.26+.20*ch,bo*.95),ex*.6); c*=1.-ex*.8; }
    else if(tp==10){ vec2 q=vT*R, f=vec2(-sin(uJ.x),-cos(uJ.x)); float u=dot(q,f)+uJ.y*.5, v=abs(q.x*f.y-q.y*f.x), b=min(uJ.z*.5-v,min(u,uJ.y-u)); if(b<0.) discard;
      float bo=smoothstep(.26,.17,b)*smoothstep(.0,.05,b), ex=smoothstep(.10,.0,b), ch=step(u/uJ.y,uK); c=mix(uCorA*.34,uCorA*.95,bo); a=max(max(.24+.20*ch,bo*.95),ex*.6); c*=1.-ex*.8; }
    else if(tp==8){ float d=(r-uK)*R, q=smoothstep(-2.6,0.,d)*step(d,0.), s=exp(-abs(d)*4.5); c=uCorB*(s*1.5+q*q*.35*(.5+n)); a=s*.85+q*q*.30*(.4+n); }
    else { float s=exp(-abs(r-.93)*22.), q=fract(r*2.-t*.8); c=uCorB*(s*1.6+.35*pow(1.-r,1.5)+.5*exp(-abs(q-.5)*9.)*(1.-r)); a=.10+s*.6+.28*pow(1.-r,1.2); } }
  a*=uA; if(a<.004) discard; vec3 z=fogged(vec3(0.),vP); float T=clamp(fogged(vec3(1.),vP).g-z.g,0.,1.); o=vec4((c*T+z)*a,a); }`;
Reg.programas.push(() => [[V_CH, F_CH]]);
let vaoCh = null; const POCAS = { fogo: 1, gelo: 2, estatica: 3, redemoinho: 4, esporos: 5, rachadura: 6, luz: 7 };
const CORPOCA = { fogo: [[1, .16, .02], [1, .74, .2]], azul: [[.10, .22, 1], [.5, .85, 1]], gelo: [[.3, .66, .95], [.8, .95, 1]],
  estatica: [[1, .12, .7], [.15, .9, 1]],
  redemoinho: [[.62, .40, .16], [1, .84, .5]], esporos: [[.45, .1, .6], [.9, .4, 1]], rachadura: [[1, .3, .06], [1, .8, .3]], luz: [[.3, 1, .8], [.6, 1, .9]] };
function passeChao(R, s) {
  if (!L) return; const gl = R.gl, c = s.cam, P = G.player;
  if (!R.P.chefe) { R.P.chefe = R.prog(V_CH, F_CH); vaoCh = gl.createVertexArray(); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); R.use('chefe', { uJ: [P.x - c[0], P.y + 1 - c[1], P.z - c[2]], uK: 0 });
    gl.bindVertexArray(vaoCh);
  if (L.chao) { const q = L.chao; R.set({ uC: [L.x - c[0], L.y + .02 - c[1], L.z - c[2]], uM: [L.r + 1, 0, 6, 0], uCorA: q.a, uCorB: q.b, uA: 1, uK: q.k });
    gl.drawArrays(gl.TRIANGLES, 0, 6); }
  for (const q of Fx.decalques) {
    if (q.tipo !== 5 && q.tipo !== 6) continue; const a = q.segue || q, k = clamp(q.t / q.dur, 0, 1), s = Math.min(1, q.t / .12) * (q.t > q.dur ? 0 : 1);
      if (s <= 0 || abs(a.y - L.y) > 3) continue;
    const faixa = q.tipo === 6, f = frente(q.yaw), m = faixa ? q.comp / 2 : 0;
    R.set({ uC: [a.x + f[0] * m - c[0], L.y + .035 - c[1], a.z + f[1] * m - c[2]], uM: [faixa ? hyp(q.comp, q.larg) / 2 + .1 : q.raio, 0, faixa ? 10 : 9, 0],
      uJ: faixa ? [q.yaw, q.comp, q.larg] : [q.yaw, q.arco, 0],
      uCorA: [q.r, q.g, q.b], uCorB: [q.r, q.g, q.b], uA: s, uK: k }); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  R.set({ uJ: [P.x - c[0], P.y + 1 - c[1], P.z - c[2]] });
  let i = 0; for (const p of L.perigos) { const k = Math.min(1, p.t / .35) * Math.min(1, (p.dur - p.t) / .7), q = CORPOCA[p.cor || p.tipo] || CORPOCA.fogo;
    R.set({ uC: [p.x - c[0], L.y + (p.y || 0) + .03 + (i++ % 12) * .003 - c[1], p.z - c[2]],
      uM: [p.r * (p.r0 ? 1 : .7 + .3 * k), 0, POCAS[p.tipo] || 1, p.r0 ? p.r0 / p.r : 0],
      uCorA: q[0], uCorB: q[1], uA: k * (p.alfa ?? 1), uK: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  for (const q of L.aneis) { const k = 1 - Math.max(0, q.t / q.dur - .75) * 4, b = q.cor || COR.perigo, a = COR.perigo;
    R.set({ uC: [q.x - c[0], L.y + .06 - c[1], q.z - c[2]], uM: [q.r + .6, 0, 8, 0], uCorA: a, uCorB: b, uA: k, uK: q.r / (q.r + .6) });
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    R.set({ uC: [q.x - c[0], L.y - c[1], q.z - c[2]], uM: [q.r, q.alt * 1.25, .25, 0], uA: k }); gl.drawArrays(gl.TRIANGLES, 0, 576); }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  if (L.veu > .01) { const q = L.R.cor || [[.4, .6, 1], [.9, .95, 1]];
    R.set({ uC: [L.x - c[0], L.y - .5 - c[1], L.z - c[2]], uM: [L.r + 1.6, 15, 0, 0], uCorA: q[0], uCorB: q[1], uA: L.veu });
    gl.drawArrays(gl.TRIANGLES, 0, 576); }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
// desenha uma malha solta no mundo. modo: vazio = sólida; ou gel cristal chama fumaca estatica brilho (passe translúcido dos monstros)
function malhaEm(R, cam, d) {
  let m = X34.at(d.x - cam[0], d.y - cam[1], d.z - cam[2]); if (d.yaw) m = X34.ry(m, d.yaw); if (d.pitch) m = X34.rx(m, d.pitch);
    if (d.roll) m = X34.rz(m, d.roll);
  const s = d.esc ?? 1; m = Array.isArray(s) ? X34.sc(m, ...s) : X34.sc(m, s, s, s); const lz = G.world.light(d.x, d.y + .6, d.z).slice(); let g;
    try { g = R.malha(d.malha); } catch (e) { return; }
  if (d.modo) Reg.kitMonstro.veu(R, { malha: d.malha, mats: new Float32Array(m), modo: d.modo, luz: lz, pal: d.pal, cor: d.cor, alfa: d.alfa ?? 1,
    amp: d.amp ?? .02, sem: d.sem || 1,
    esc: d.escRuido || 1, flash: d.flash, sombra: d.sombra });
  else R.desenha(g, m, { luz: lz, pal: d.pal, flash: d.flash, alfa: d.alfa ?? 1, traco: d.traco ?? 1 });
}
kit.malhaEm = malhaEm;

// ================= legenda, tarjas e mira do golpe: uma camada de tela só dos chefes =================
const ui = { el: null, fila: [], t: 0 }; kit.cala = () => { ui.fila.length = 0; ui.t = 0; };
function telaCria() {
  if (ui.el) return; const st = document.createElement('style'); st.textContent = `
  #chefe-ui{position:fixed;inset:0;pointer-events:none;z-index:24;font-family:"M PLUS Rounded 1c",system-ui,sans-serif;color:#f5f7ff;overflow:hidden}
  #chefe-ui .tj{position:absolute;left:0;right:0;height:11vh;background:#05060f;transition:transform .55s cubic-bezier(.2,.8,.2,1)}
  #chefe-ui .tj.a{top:0;transform:translateY(-101%)}#chefe-ui .tj.b{bottom:0;transform:translateY(101%)}#chefe-ui.cena .tj{transform:none}
  #chefe-ui .fala{position:absolute;left:50%;bottom:max(17vh,118px);transform:translate(-50%,10px);max-width:min(720px,88vw);padding:12px 26px 13px;opacity:0;text-align:center;
    transition:opacity .25s,transform .25s;background:linear-gradient(90deg,transparent,rgba(10,14,40,.82) 14%,rgba(10,14,40,.82) 86%,transparent)}
  #chefe-ui.cena .fala{bottom:1.6vh;background:none;padding:4px 20px}#chefe-ui .fala.v{opacity:1;transform:translate(-50%,0)}
  #chefe-ui:not(.cena) .fala{bottom:max(11.8vh,84px);padding:7px 26px 8px;width:max-content}#chefe-ui:not(.cena) .fala b{display:inline;margin:0 10px 0 0}#chefe-ui:not(.cena) .fala span{font-size:clamp(15px,2.2vh,19px)}
  #chefe-ui .fala b{display:block;font:400 15px "Reggae One","M PLUS Rounded 1c",serif;letter-spacing:.06em;color:#f3cf7a;margin-bottom:3px}
  #chefe-ui .fala.pip b{color:#7fe6ff}#chefe-ui .fala span{font-size:clamp(16px,2.3vh,21px);font-weight:500;line-height:1.4;text-shadow:0 1px 6px #000a}
  #chefe-ui .pula{position:absolute;right:26px;bottom:3.6vh;font-size:14px;color:#b9c3ea;opacity:0;transition:opacity .3s}#chefe-ui.cena .pula{opacity:1}
  #chefe-ui .nome{position:absolute;left:0;right:0;top:auto;bottom:16vh;text-align:center;opacity:0;transition:opacity .12s}
  #chefe-ui .nome.v{opacity:1;transition:opacity .5s}
  #chefe-ui .nome h2{margin:0;font:400 clamp(34px,7.4vh,76px) "Reggae One",serif;letter-spacing:.05em;color:#fff;text-shadow:0 0 26px var(--c,#f3cf7a),0 3px 0 #0008}
  #chefe-ui .nome p{margin:4px 0 0;font-size:clamp(14px,2.4vh,20px);letter-spacing:.22em;color:#f3cf7a}#chefe-ui .nome i{display:block;height:2px;margin:8px auto;width:min(560px,70vw);
    background:linear-gradient(90deg,transparent,#f3cf7a,transparent);transform:scaleX(0);transition:transform .9s .15s}#chefe-ui .nome.v i{transform:none}
  #chefe-ui .vida{position:absolute;left:50%;top:26px;transform:translateX(-50%);width:min(620px,70vw);opacity:0;transition:opacity .3s;font-size:14px}#chefe-ui .vida.v{opacity:1}
  #chefe-ui .vida u{display:block;height:11px;margin-top:4px;background:#0a0e28cc;border:1px solid #f3cf7a99}#chefe-ui .vida s{display:block;height:100%;background:linear-gradient(90deg,#ff5b7a,#ffb35c)}
  body.semhud #chefe-ui .vida{display:none}`; document.head.append(st);
  const d = ui.el = document.createElement('div'); d.id = 'chefe-ui'; d.innerHTML = `<div class="tj a"></div><div class="tj b"></div><div class="vida"><span></span><u><s></s></u></div>
  <div class="nome"><p></p><i></i><h2></h2></div><div class="fala" role="status" aria-live="polite"><b></b><span></span></div><div class="pula">Espaço para pular</div>`;
  document.body.append(d); addEventListener('pointerdown', () => { if (cena && cena.t > .8) pulaCena(); });
}
// Legenda: fala de chefe ou do Pip. Entra na fila; some sozinha.
kit.fala = (quem, texto, seg, o = {}) => { if (!texto) return; if (o.ja) { ui.fila.length = 0; ui.t = 0; }
  if (ui.fila.length < 3) ui.fila.push({ quem, texto, seg: seg || 1.6 + texto.length * .055, pip: quem === 'Pip', som: o.som, em: G ? G.t : 0, dica: o.dica });
  };
kit.dica = k => {
  if (!L || !L.R.dicas || !L.R.dicas[k] || L.dito[k]) return; L.dito[k] = 1;
  kit.fala('Pip', G.touch ? L.R.dicas[k].replace(/Aperte Espaço( ou bata)? sem parar/, 'Toque sem parar no pulo ou no golpe') : Controle.txt(L.R.dicas[k]), 0, { dica: k });
};
// O Pip tem um balão só: a legenda dele espera o balão de companheiros.js acabar (no máximo 3 s)
function pipOcupado(q, dt) {
  const pip = typeof Grupo !== 'undefined' && Grupo.pip; if (!q || !q.pip || !pip || pip.falaAte === ui.pipAte || !(pip.falaAte + 1.3 > G.t)) return false;
  return (q.espera = (q.espera || 0) + dt) < 3;
}
function telaAnda(dt) {
  if (!ui.el) return; const f = ui.el.querySelector('.fala'); ui.t -= dt;
  if (ui.t <= 0) {
    // dica que esperou demais já não ajuda: sai da fila e fica livre para a próxima vez
    while (ui.fila[0] && ui.fila[0].dica && G.t - ui.fila[0].em > 5) { const v = ui.fila.shift(); if (L) L.dito[v.dica] = 0; }
    const q = pipOcupado(ui.fila[0], dt) ? null : ui.fila.shift();
    if (!q) f.classList.remove('v');
    else {
      ui.t = q.seg; f.classList.toggle('pip', q.pip); f.querySelector('b').textContent = q.quem; f.querySelector('span').textContent = q.texto;
        f.classList.add('v');
      if (q.pip && typeof Grupo !== 'undefined' && Grupo.pip) Grupo.pip.falaAte = ui.pipAte = G.t + q.seg - .4;
      try { if (G.snd && G.snd.voz) G.snd.voz(q.texto, q.pip ? .9 : .12); } catch (e) { /* sem voz */ }
    }
  }
  if (cena && !ui.el.classList.contains('cena')) ui.el.querySelector('.pula').textContent = G.touch ? 'Toque para pular' : Controle.txt('Espaço para pular');
  ui.el.classList.toggle('cena', !!cena); const semHud = !(G.sis && G.sis.hud), v = ui.el.querySelector('.vida');
    v.classList.toggle('v', semHud && !!G.chefe && !cena);
  if (semHud && G.chefe) {
    v.querySelector('span').textContent = `${G.chefe.nome} · fase ${G.chefe.fase}/${G.chefe.fases}`;
    v.querySelector('s').style.width = clamp(G.chefe.ent.hp / G.chefe.ent.hpMax * 100, 0, 100) + '%';
  }
}
function cartaz(nome, titulo, cor, seg = 3) { telaCria(); const n = ui.el.querySelector('.nome'); n.querySelector('h2').textContent = nome;
  n.querySelector('p').textContent = titulo;
  n.style.setProperty('--c', `rgb(${cor.map(v => v * 255 | 0).join(',')})`); n.classList.add('v'); clearTimeout(ui.nt);
    ui.nt = setTimeout(() => n.classList.remove('v'), seg * 1000); }

// ================= cena: lista de planos de câmera =================
// plano = { d: segundos, a:[x,y,z], b:[x,y,z], oa:[x,y,z], ob:[x,y,z], fov:[de, até], roll, ini(), passo(k, dt), corte: suavidade }. Coordenadas do mundo ou funções que as devolvem.
const V_ = v => typeof v === 'function' ? v() : v, olhar = (c, a) => { const dx = a[0] - c[0], dy = a[1] - c[1], dz = a[2] - c[2];
  return [Math.atan2(-dx, -dz), Math.atan2(dy, hyp(dx, dz))]; };
kit.cena = (planos, fim, o = {}) => { telaCria(); ui.fila.length = 0; ui.t = 0; cena = { planos, i: 0, t: 0, tp: 0, fim, o, ini: false, v: null, st: G.state };
  if (G.state === 'jogo') { G.vai('cena'); cena.meu = true; } };
function pulaCena() { if (!cena || cena.o.firme || cena.sai) return; for (let i = cena.i; i < cena.planos.length; i++) { const p = cena.planos[i];
  if (!(i === cena.i && cena.ini)) p.ini && p.ini(true); p.passo && p.passo(1, 0, true); }
  terminaCena(); }
function terminaCena() { const c = cena; if (!c) return; cena = null; if (ui.el) ui.el.querySelector('.nome').classList.remove('v');
  if (c.meu && G.state === 'cena') G.vai('jogo'); ui.sai = c.v ? { v: c.v, t: 0 } : null; c.fim && c.fim(); }
function cenaAnda(dt) { if (!cena) return; const c = cena; c.t += dt; const p = c.planos[c.i]; if (!p) { terminaCena(); return; }
  if (!c.ini) { c.ini = true; c.tp = 0; p.ini && p.ini(); if (cena !== c) return; }
  c.tp += dt; const k = clamp(c.tp / p.d, 0, 1); p.passo && p.passo(k, dt); if (c.tp >= p.d) { c.i++; c.ini = false; if (c.i >= c.planos.length) terminaCena();
    } }
function cenaVista(g) {
  const base = () => { kit._pula = 1; const v = g.camera(0); kit._pula = 0; return v; };
  // volta macia para o jogador
  if (!cena) { const s = ui.sai; if (!s) return null; s.t += 1 / 60; const k = sm(0, 1, s.t / .55); if (k >= 1) { ui.sai = null; return null; }
    const v = base(), a = s.v;
    return { cam: a.cam.map((q, i) => lerp(q, v.cam[i], k)), yaw: a.yaw - angDif(a.yaw, v.yaw) * k, pitch: lerp(a.pitch, v.pitch, k), roll: 0,
      fov: lerp(a.fov, v.fov ?? g.opt.fov, k) }; }
  const p = cena.planos[Math.min(cena.i, cena.planos.length - 1)]; if (!p || !p.a) return cena.v;
    const k0 = clamp(cena.tp / p.d, 0, 1), k = p.corte === 0 ? k0 : sm(0, 1, k0), a = V_(p.a), b = V_(p.b || p.a), oa = V_(p.oa),
    ob = V_(p.ob || p.oa), cam = [0, 1, 2].map(i => lerp(a[i], b[i], k)), al = [0, 1, 2].map(i => lerp(oa[i], ob[i], k)), W = g.world,
      d = [cam[0] - al[0], cam[1] - al[1], cam[2] - al[2]], l = hyp(...d) || 1;
  const cho = W.top(Math.floor(cam[0]), Math.floor(cam[2]), Math.floor(cam[1]) + 2);
    if (cho > 0 && cam[1] < cho + 1.4 && abs(cam[1] - cho) < 5) cam[1] = cho + 1.4;
  // capim e flores na frente da lente
  for (let i = 0; i < 3 && (W.em(cam[0], cam[1] - .35, cam[2]) > 0 || W.em(cam[0] + d[0] / l * -.9, cam[1] - .35, cam[2] + d[2] / l * -.9) > 0) &&
    !W.solid(Math.floor(cam[0]), Math.floor(cam[1]), Math.floor(cam[2])); i++) cam[1] += .55;
  if (W.solid(Math.floor(cam[0]), Math.floor(cam[1]), Math.floor(cam[2]))) { const h = W.ray(al[0], al[1], al[2], d[0] / l, d[1] / l, d[2] / l, l, true);
    if (h && h.t > 2) { const q = Math.max(1.5, h.t - .6) / l; for (let i = 0; i < 3; i++) cam[i] = al[i] + d[i] * q; } }
  const [yaw, pitch] = olhar(cam, al), f = p.fov || [55, 50], q = (g.tremor || 0) ** 2 * .10, tr = i => q * sen(g.t * 47 + i * 9) * cos(g.t * 31 + i * 5);
  return cena.v = { cam, yaw: yaw + tr(1), pitch: pitch + tr(2), roll: (p.roll || 0) + tr(3), fov: lerp(f[0], f[1] ?? f[0], k), foco: p.foco };
}
kit.pulaCena = pulaCena;

// ================= tempo: câmera lenta e congelada de impacto (em segundos de verdade) =================
let freio = 0; kit.lento = (k, seg) => { if (typeof Combate !== 'undefined' && Combate.para) { Combate.para(seg, k); return; }
  if (freio > 0 && G.mult < k) return; G.mult = k; freio = seg; };
const freioAnda = dt => { if (freio > 0 && (freio -= dt) <= 0) G.mult = 1; };

// ================= avisos no chão =================
const guarda = q => { if (L && L.atq && q) L.atq.av.push(q); return q; };
// Tudo o que a luta desenha passa por aqui antes, para os amigos na sala verem o mesmo aviso e o mesmo tiro
const conta = (...a) => { if (Juntos.on && L && !L.assiste) Juntos.luta(L.e, a); };
const aviso = {
  circulo: (x, z, r, dur, o = {}) => (conta('c', x, z, r, dur, o.cor, o.y), 0) || guarda(Fx.circulo(x, (o.y ?? L.y) + .05, z, { tipo: 'aviso', raio: r, dur, cor: o.cor || COR.perigo, segue: o.segue })),
  cone: (x, z, yaw, r, arco, dur, o = {}) => (conta('k', x, z, yaw, r, arco, dur, o.cor), 0) || guarda(Fx.circulo(x, L.y + .05, z,
    { tipo: 'aviso', raio: r, dur, yaw, arco: Math.min(arco, 6.283), cor: o.cor || COR.perigo })),
  faixa: (x, z, yaw, comp, larg, dur, o = {}) => (conta('f', x, z, yaw, comp, larg, dur, o.cor), 0) || guarda(Fx.circulo(x, L.y + .05, z, { tipo: 'faixa', yaw, comp, larg, dur, cor: o.cor || COR.perigo })),
};
kit.aviso = aviso;

// ================= dano =================
const vivosAlvo = () => { const l = []; if (!G.player.morto) l.push(G.player);
  for (const q of G.ents.list) if (!q.morto && (q.time === 'aliado' || q.time === 'reino') && !q.def.intocavel && dist(q, L) < 50) l.push(q); return l; };
// Fere quem estiver dentro. g: { dano, elem, emp (empurrão), sobe, ox, oz (centro do empurrão), efeito, seg }. lista: Set que evita acertar duas vezes
function acerta(dentro, g, lista) {
  if (L.assiste) return 0;                          // quem fere é o jogo de quem começou a luta
  let n = 0; for (const q of vivosAlvo()) { if ((lista && lista.has(q)) || !dentro(q)) continue; const dx = q.x - (g.ox ?? L.e.x), dz = q.z - (g.oz ?? L.e.z),
    l = hyp(dx, dz) || 1, emp = g.emp ?? 8,
      d = { dano: g.dano * L.esc, elem: g.elem, de: L.e, tipo: g.tipo || 'chefe', kx: dx / l * emp, kz: dz / l * emp, ky: g.sobe ?? 4, chefe: true }; let r;
    if (q === G.player) { d.dano = Math.min(d.dano, q.hpMax * (L.eco ? .56 : .46) * (40 + (q.defesa || 0) * 4) / 40); r = q.fere(d);
      if (r) { if (!(q.invul > .4)) q.invul = .4; treme(.3); if (g.sobe > 6) q.vy = Math.max(q.vy, g.sobe); } }
    else r = G.ents.fere(q, d); if (r) { n++; if (lista) lista.add(q); if (g.efeito && !q.morto) efeito(q, g.efeito, g.seg || 2.5, g.forca || 1); } }
  return n;
}
function efeito(q, k, s, f) { if (k === 'prende') { if (q === G.player) prendeJogador(s, 'vinha'); return; }
  if (k === 'congela') { if (q === G.player) prendeJogador(s, 'gelo'); k = 'gelo'; }
  if (typeof RPG !== 'undefined' && RPG.efeito) try { RPG.efeito(q, k, s, f); } catch (e) { /* rpg ainda sem esse efeito */ } }
const noCirculo = (x, z, r, alt = 4) => q => hyp(q.x - x, q.z - z) < r + q.w && q.y - L.y < alt,
  noCone = (x, z, yaw, r, arco, alt = 4) => q => { const d = hyp(q.x - x, q.z - z);
  return d < r + q.w && q.y - L.y < alt && (d < 1.4 || abs(angDif(Math.atan2(x - q.x, z - q.z), yaw)) < arco / 2 + q.w / d); },
  naFaixa = (x, z, yaw, comp, larg, alt = 4) => q => { const f = frente(yaw), dx = q.x - x, dz = q.z - z, a = dx * f[0] + dz * f[1],
    b = abs(dx * f[1] - dz * f[0]); return a > -q.w && a < comp + q.w && b < larg / 2 + q.w && q.y - L.y < alt; };
Object.assign(kit, { acerta, noCirculo, noCone, naFaixa, efeito });

// ---- jogador preso (vinha ou gelo): solta com o tempo ou se debatendo ----
let preso = null; function prendeJogador(seg, tipo) { if (preso || G.player.morto) return; preso = { t: seg, tipo, n: 0 }; const P = G.player;
  kit.efe(tipo === 'gelo' ? 'gelo' : 'folha', P.x, P.y + .8, P.z, { esc: 1.2 });
  kit.dica(tipo === 'gelo' ? 'gelo' : 'vinha'); }
kit.debate = () => { if (!preso) return; preso.t -= .32; preso.n++; const P = G.player;
  kit.efe(preso.tipo === 'gelo' ? 'gelo' : 'folha', P.x, P.y + .9, P.z, { n: .35, esc: .7 }); som('snap', px(P)); };
function presoAnda(dt) { if (!preso) return; preso.t -= dt; const P = G.player; P.vx *= .5; P.vz *= .5;
  if (preso.t <= 0 || P.morto || !L) { kit.efe(preso.tipo === 'gelo' ? 'gelo' : 'folha', P.x, P.y + .8, P.z, { esc: 1.1 }); preso = null; } }
// empurra o jogador sem brigar com o andar dele (vento, sucção, gelo escorregadio)
function empurra(vx, vz, dt) { const P = G.player; if (P.morto) return;
  const o = { x: P.x, y: P.y, z: P.z, vx, vy: 0, vz, w: P.w, h: P.h, step: P.step, was: P.was }; G.world.move(o, dt); P.x = o.x; P.z = o.z;
  if (o.y > P.y) P.y = o.y; }
kit.empurra = empurra;

// ================= peças da luta: agenda, ondas no chão, tiros, poças, pontos fracos =================
// Anel que corre pelo chão: pule por cima. Usa a mesma curva do desenho de Fx.onda
kit.anel = (x, z, max, dur, g, o = {}) => { conta('a', x, z, max, dur, o.cor, o.alt); L.aneis.push({ x, z, max, dur, t: 0, g, r: 0, h: new Set(), alt: o.alt ?? .75, cor: o.cor }); };
function aneisAnda(dt) { for (const q of L.aneis) { q.t += dt; const k = Math.min(1, q.t / q.dur), r0 = q.r; q.r = q.max * (1 - (1 - k) ** 3);
  acerta(p => { const d = hyp(p.x - q.x, p.z - q.z); return d > r0 - .9 && d < q.r + .5 && p.y - L.y < q.alt; }, { ...q.g, ox: q.x, oz: q.z }, q.h);
    q.po = (q.po || 0) - dt; if (q.po <= 0 && k < .95) { q.po = .05; const n = Math.min(12, 4 + q.r * .7 | 0);
      for (let i = 0; i < n; i++) { const a = rnd(0, PI2); kit.efe('poeira', q.x + cos(a) * q.r, L.y, q.z + sen(a) * q.r, { n: .3, esc: .9, cor: q.po2 }); } } }
  L.aneis = L.aneis.filter(q => q.t < q.dur); }
// Projétil. d: { x,y,z, vx,vy,vz, grav, r, dano, elem, vida, malha, modo, esc, cor, gira, fx(d), bate(d, alvo) }
kit.tiro = d => { conta('t', d); d.t = 0; d.vida = d.vida || 5; L.tiros.push(d); return d; };
kit.arco = (x, y, z, X, Y, Z, T, grav = 18) => ({ x, y, z, vx: (X - x) / T, vz: (Z - z) / T, vy: (Y - y) / T + grav * T / 2, grav, vida: T + 1.5 });
function tirosAnda(dt) { const W = G.world; for (const d of L.tiros) { d.t += dt; if (d.grav) d.vy -= d.grav * dt; if (d.guia) d.guia(d, dt);
  const n = Math.max(1, Math.ceil(hyp(d.vx, d.vy, d.vz) * dt / .8)); let alvo = null, bateu = false;
    for (let i = 0; i < n && !bateu; i++) { d.x += d.vx * dt / n; d.y += d.vy * dt / n; d.z += d.vz * dt / n;
      if (!d.amigo) alvo = vivosAlvo().find(q => hyp(q.x - d.x, q.z - d.z) < d.r + q.w && d.y > q.y - d.r && d.y < q.y + q.h + d.r);
      const b = W.em(d.x, d.y, d.z); bateu = !!alvo || (b > 0 && SOLID[b] === 1 && !d.fura) || d.y < L.y + .05; }
    d.fx && d.fx(d, dt); if (bateu) { d.fora = true; if (alvo && !d.semDireto) acerta(q => q === alvo,
      { dano: d.dano, elem: d.elem, emp: 6, efeito: d.efeito, seg: d.seg, ox: d.x - d.vx, oz: d.z - d.vz }); d.bate && d.bate(d, alvo);
      } else if (d.t > d.vida) { d.fora = true; d.some && d.some(d); } }
  L.tiros = L.tiros.filter(d => !d.fora); }
// Chão perigoso: { x, z, r, r0, dur, tipo, cor, dano, tick, elem, efeito, passa(q) }
kit.poca = d => { conta('p', d); d.t = 0; d.ac = 0; d.dur = d.dur || 6; L.perigos.push(d); if (L.perigos.length > 34) L.perigos.shift(); return d; };
function pocasAnda(dt) { L.gelo = false; const P = G.player; for (const p of L.perigos) { p.t += dt; p.ac -= dt; if (p.anda) p.anda(p, dt);
  const den = q => { const d = hyp(q.x - p.x, q.z - p.z); return d < p.r && d > (p.r0 || 0) && q.y - L.y - (p.y || 0) < .7; };
    if (p.tipo === 'gelo' && den(P) && P.was) L.gelo = true; if (p.dano && p.ac <= 0 && p.t > .3 && p.t < p.dur - .3) { p.ac = p.tick || .55;
      acerta(den, { dano: p.dano, elem: p.elem, emp: p.emp || 0, sobe: 0, efeito: p.efeito, seg: 1.5 }); }
    p.fx = (p.fx || 0) - dt; if (p.fx <= 0) { const ar = p.r0 ? p.r * 1.6 : p.r; p.fx = p.tipo === 'fogo' ? .16 / Math.max(.6, ar * .35) : .22;
      const a = rnd(0, PI2), d = p.r0 ? rnd(p.r0, p.r) : Math.sqrt(Math.random()) * p.r * .85, x = p.x + cos(a) * d, z = p.z + sen(a) * d;
      if (p.tipo === 'fogo') kit.efe('fogo', x, L.y + .1, z, { n: .3, esc: rnd(.7, 1.3), r: .3, cor: p.cor === 'azul' ? [.5, .8, 1.6] : undefined });
        else if (p.tipo === 'gelo') kit.efe('neve', x, L.y + .2, z, { n: .15 });
      else if (p.tipo === 'estatica') kit.efe('estatica', x, L.y + .3, z, { n: .4 });
        else if (p.tipo === 'esporos') kit.efe('sombra', x, L.y + .3, z, { n: .2, esc: .7 });
        else if (p.tipo === 'luz') kit.efe('luz', x, L.y + .1, z, { n: .3 }); } }
  L.perigos = L.perigos.filter(p => p.t < p.dur); }
// Peça de cenário sem colisão: { malha, x,y,z, yaw, esc, vida, passo(d, dt) }
kit.peca = d => { d.t = 0; d.vida = d.vida ?? 1e9; L.pecas.push(d); return d; };
// espinho, cristal ou rocha que brota do chão e afunda
kit.brota = (malha, x, z, o = {}) => (conta('b', malha, x, z, o), 0) || kit.peca({ malha, x, z, y: L.y - 3, yaw: rnd(0, 6), roll: rnd(-.2, .2), pitch: rnd(-.2, .2), esc: o.esc || 1, broto: 1,
  vida: o.vida || 1.6, modo: o.modo, cor: o.cor, alfa: o.alfa, pal: o.pal,
  passo(d) { const a = sm(0, .12, d.t), b = sm(d.vida - .45, d.vida, d.t); d.y = L.y - (1 - a) * 2.6 * (o.esc || 1) - b * 3 * (o.esc || 1); } });
const pecasAnda = dt => { for (const d of L.pecas) { d.t += dt; d.passo && d.passo(d, dt); } L.pecas = L.pecas.filter(d => d.t < d.vida && !d.fora); };
// Entidade auxiliar da luta (ponto fraco, flor, válvula, bomba...): morre com a luta
kit.alvo = (tipo, x, y, z, o = {}) => { const e = G.ents.cria(tipo, x, y, z, { yaw: 0, ...o, deLuta: 1 }); if (e) L.alvos.push(e); return e; };
kit.tiraAlvo = e => { if (e && !e.morto) e.fora = true; L.alvos = L.alvos.filter(q => q !== e); };
kit.capanga = (bicho, n, r = 12) => { if (!Reg.bicho[bicho]) return; const viv = L.capangas.filter(e => !e.morto && !e.fora).length;
  for (let i = 0; i < n && viv + i < 5; i++) { const a = rnd(0, PI2), x = L.x + cos(a) * r, z = L.z + sen(a) * r;
    Fx.circulo(x, L.y + .05, z, { tipo: 'invoca', raio: 1.4, dur: 1.3, cor: L.R.cor[0] });
      em(.8, () => { const e = G.ents.cria(bicho, x, L.y + .1, z, { capanga: 1, nivel: L.e.nivel });
      if (e) { e.alvo = G.player; L.capangas.push(e); kit.efe('invoca', x, L.y + .5, z); } }, 1); } };
// Agenda no tempo da luta. Itens de um golpe morrem se ele for interrompido, salvo `firme`
const em = kit.em = (s, fn, firme) => { L.ag.push({ t: L.t + s, fn, a: firme ? null : L.atq }); };
function agendaAnda() { for (let i = 0; i < L.ag.length; i++) { const q = L.ag[i]; if (q.t > L.t) continue; L.ag.splice(i--, 1); if (q.a && q.a.morto) continue;
  q.fn(); if (!L) return; } }
// Chuva de golpes no chão. o: { n, dt, r, esp (espalha em volta do alvo), aviso (s), segue, cai(x, z, i) }
kit.chuva = o => { for (let i = 0; i < o.n; i++) em(i * o.dt, () => { const P = L.alvo(), s = o.segue && i % o.segue === 0; let x, z, v = 0;
  do { const a = rnd(0, PI2), d = Math.sqrt(Math.random()) * (o.esp || L.r - 2); x = s ? P.x + (P.vx || 0) * .35 : (o.esp ? P.x : L.x) + cos(a) * d;
    z = s ? P.z + (P.vz || 0) * .35 : (o.esp ? P.z : L.z) + sen(a) * d; } while (hyp(x - L.x, z - L.z) > L.r && v++ < 6);
      aviso.circulo(x, z, o.r, o.aviso, { cor: o.cor }); em(o.aviso, () => o.cai(x, z, i), 1); }, o.firme); };
// blocos trocados só durante a luta: voltam no fim (e sobrevivem a um salvamento no meio)
kit.bloco = (x, y, z, id) => { const W = G.world; x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const a = W.get(x, y, z);
  if (a < 0 || a === (typeof id === 'string' ? ID[id] : id)) return false; L.blocos.push([x, y, z, W.bruto(x, y, z)]); W.set(x, y, z, typeof id === 'string' ? ID[id] : id);
  return true; };
const devolve = l => { for (let i = l.length - 1; i >= 0; i--) G.world.set(...l[i]); l.length = 0; };
Object.assign(kit, { devolve, _: { ui, telaCria, telaAnda, cartaz, cenaAnda, cenaVista, freioAnda, passeChao, aneisAnda, tirosAnda, pocasAnda, pecasAnda,
  agendaAnda, presoAnda,
  get preso() { return preso; }, set G(g) { G = g; }, set L(l) { L = l; if (!l) preso = null; }, get cena() { return cena; }, acabaCena() { cena = null;
    ui.sai = null; }, solta() { freio = 0; if (G) G.mult = 1; } } });
})();

// ================================================= cérebro da luta, arenas e recompensa =================================================
(() => {
const kit = Reg.kitChefe, I = kit._, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo } = kit, em = (...a) => kit.em(...a), PI2 = Math.PI * 2,
  hyp = Math.hypot, sen = Math.sin, cos = Math.cos, abs = Math.abs;
let G = null, L = null, sono = null, reg = novoReg(), espera = 0;
// feitos.chave = { n: vitórias, eco: há um eco dormindo na arena }
function novoReg() { return { feitos: {}, restaurados: {}, quedas: {}, dragao: null }; }
Object.defineProperties(kit, { registro: { get: () => reg }, dormindo: { get: () => sono } }); kit.venceu = k => !!(reg.feitos[k] && reg.feitos[k].n);

// Os números dos golpes valem para todos os chefes (14 leve, 20 médio, 28 pesado): aqui eles crescem com a vida e a armadura esperadas no nível do guardião
const forca = n => (100 + 14 * (n - 1)) * .0079 * (1 + .035 * n);
// ponto da arena no mundo, conforme o giro da obra
const naArena = (m, x, z) => { const r = m.rot || 0; return r === 0 ? [m.x + x, m.z + z] : r === 1 ? [m.x - z, m.z + x] : r === 2 ? [m.x - x, m.z - z] :
  [m.x + z, m.z - x]; };
// ---------- montagem da luta ----------
function monta(k, m, o) {
  const R = Reg.chefe[k], d = Reg.bicho[k], rot = m.rot || 0;
  const l = { k, R, d, m, x: m.x, y: m.y, z: m.z, rot, r: R.raio || 21, t: 0, te: 0, est: 'chegada', fase: 1, fases: R.fases || 2, ag: [], aneis: [],
    perigos: [], pecas: [], tiros: [], alvos: [], capangas: [], blocos: [],
    cds: {}, ult: '', atq: null, quer: null, tq: 0, post: 0, tPost: 9, pausa: 1.2, esc: forca(R.nivel || 5) * (o.eco ? 1.2 : 1), vel: o.eco ? 1.1 : 1,
      eco: !!o.eco, v: {}, dito: {}, veu: 0, chao: null, clima0: typeof Clima !== 'undefined' ? Clima.tipo : null, longe: 0,
    // coordenadas locais da arena (chegada em -z, selo em +z) para o mundo
    loc: (x, z) => naArena(m, x, z),
    p(x, y, z) { const q = l.loc(x, z); return [q[0], m.y + y, q[1]]; }, yaw0: -rot * Math.PI / 2,
    alvo() { const P = G.player; if (Juntos.on) {   // com amigos, o guardião troca de alvo de tempos em tempos
        const V = [P, ...Juntos.vivos()].filter(q => !q.morto && hyp(q.x - l.x, q.z - l.z) < l.r + 4);
        if (V.length) { if (!V.includes(l.alv) || l.t > (l.tAlv || 0)) { l.alv = sorteia(V); l.tAlv = l.t + rnd(6, 11); } return l.alv; } }
      if (!l.alv || l.alv.morto || l.alv.fora || (l.alv !== P && Math.random() < .004)) l.alv = P;
      return P.morto && l.alv === P ? (G.ents.list.find(q => q.time === 'aliado' && !q.morto && !q.def.intocavel) || P) : l.alv; } };
  return l;
}
function criaEnt(k, m, eco) { const R = Reg.chefe[k], d = Reg.bicho[k], n = reg.feitos[k] ? reg.feitos[k].n : 0,
  hp = Math.round(d.hp * (eco ? 1.35 + Math.min(1, n * .12) : 1));
  const e = G.ents.cria(k, m.x, m.y, m.z, { yaw: -(m.rot || 0) * Math.PI / 2, hpMax: hp, nivel: (R.nivel || 5) + (eco ? 4 : 0), est: 'dorme', invul: 1e9,
    fase: 1, deArena: 1, eco: !!eco });
  if (e && (e.hpMax !== hp)) { e.hpMax = e.hp = hp; } return e; }
function nomeDe(k, eco) { return (eco ? 'Eco de ' : '') + Reg.bicho[k].nome; }
const comCena = () => !(G.test && !G.forcaCena) && !Juntos.on;       // com amigos na sala ninguém para o mundo para ver uma cena

kit.comeca = (k, m, o = {}) => {
  if (!Reg.chefe[k] || !Reg.bicho[k]) return null; if (L) kit.encerra('troca');
    if (typeof Veiculos !== 'undefined' && Veiculos.atual && Veiculos.desce) try { Veiculos.desce(); } catch (e) { console.error(e); }
  const P = G.player; m = m || { x: P.x, y: P.y, z: P.z, rot: 0 }; let e = sono && sono.k === k && !sono.e.fora ? sono.e : null; sono = null;
    if (e && !!o.eco !== !!e.eco) { e.fora = true; e = null; }
  L = monta(k, m, o); L.e = e || criaEnt(k, m, o.eco); I.L = L; L.e.hp = L.e.hpMax; I.telaCria(); if (P.fly && G.modo !== 'criativo') P.fly = false;
  const R = L.R; R.inicio && R.inicio(L); L.veuAlvo = 1; const planos = R.chegada ? R.chegada(L) : padraoChegada();
  const abre = () => { reforca(L.e); L.est = 'luta'; L.te = 0; L.e.invul = 0; L.e.est = 'parado'; L.pausa = .9; publica(); Bus.emit('chefe', L.e, 'inicio');
    som('sino', { v: .8 }); if (R.dicas && R.dicas.inicio) em(3.5, () => kit.dica('inicio'), 1); };
  if (comCena() && !o.semCena) kit.cena(planos, abre); else { for (const p of planos) { p.ini && p.ini(true); p.passo && p.passo(1, 0, true); } abre(); }
  return L;
};
// mais gente em campo, guardião mais resistente: a luta não encolhe quando o grupo cresce
function reforca(e) {
  const n = typeof Grupo !== 'undefined' && Grupo.membros ? Grupo.membros.filter(q => !q.morto && !q.fora).length : 0;
  const a = Juntos.on ? Juntos.vivos().filter(q => hyp(q.x - e.x, q.z - e.z) < 40).length : 0;
  if (n || a) e.hpMax = e.hp = Math.round(e.hpMax * (1 + .17 * n + .6 * a));
}
const publica = () => { G.chefe = { ent: L.e, nome: nomeDe(L.k, L.eco), titulo: L.d.rotulo || '', fase: L.fase, fases: L.fases, postura: L.post / 100,
  eco: L.eco, nivel: L.e.nivel }; };
// Luta que corre no jogo de um amigo: aqui entra só a imagem dela (véu, avisos, ondas, tiros, poças). O dano chega pela rede
kit.assiste = (k, m, eco, e) => {
  if (L || !Reg.chefe[k] || !Reg.bicho[k]) return false; if (sono) { sono.e.fora = true; sono = null; } L = monta(k, m, { eco }); L.assiste = true; L.e = e; I.L = L;
  const R0 = L.R, R = L.R = Object.create(R0); let falhas = 0;
  for (const h of ['ceu', 'desenha', 'limpa', 'caiu', 'aposQueda', 'premio']) if (R0[h]) R[h] = (...a) => { if (falhas > 8) return; try { return R0[h].apply(R0, a); } catch (x) { falhas++; } };
  R.cenario = R.queda = null; L.est = 'luta'; L.veuAlvo = 1; I.telaCria(); publica(); Bus.emit('chefe', e, 'inicio'); kit.cartaz(); return true;
};
kit.mudaFase = (fase, post) => { if (!L || !L.assiste || !G.chefe) return; L.post = post; G.chefe.postura = post / 100; if (fase !== L.fase) { L.fase = fase; publica(); Bus.emit('chefe', L.e, 'fase'); } };
kit.abala = () => { if (!L || L.assiste || L.est !== 'luta' || L.e.ar) return; L.post += 16; L.tPost = 0; if (L.post >= 100) tomba(); };
const PRE_T = { fogo: 'fogo', gelo: 'gelo', raio: 'raio', sombra: 'sombra', veneno: 'sombra', eter: 'eter', luz: 'luz', terra: 'poeira', vento: 'vento', agua: 'agua' };
kit.mostra = a => {
  if (!L || !L.assiste) return; const [q, ...r] = a;
  if (q === 'c') aviso.circulo(r[0], r[1], r[2], r[3], { cor: r[4], y: r[5] }); else if (q === 'k') aviso.cone(r[0], r[1], r[2], r[3], r[4], r[5], { cor: r[6] });
  else if (q === 'f') aviso.faixa(r[0], r[1], r[2], r[3], r[4], r[5], { cor: r[6] });
  else if (q === 'a') { kit.anel(r[0], r[1], r[2], r[3], {}, { cor: r[4], alt: r[5] }); Fx.onda(r[0], L.y + .1, r[1], { raio: r[2], dur: r[3], cor: r[4] || L.R.cor[0] }); }
  else if (q === 'p') kit.poca({ ...r[0], dano: 0 });
  else if (q === 'b') kit.brota(r[0], r[1], r[2], r[3] || {});
  else if (q === 't') { const d = { ...r[0], dano: 0, semDireto: 1 }, pr = PRE_T[d.elem] || 'luz';
    if (!d.malha) d.fx = (o, dt) => { o.po = (o.po || 0) - dt; if (o.po < 0) { o.po = .045; kit.efe(pr, o.x, o.y, o.z, { n: .3, esc: .6 }); } }; kit.tiro(d); }
};
function assisteAnda(dt) { const l = L; L.t += dt; L.te += dt; I.agendaAnda(); if (L !== l) return; I.aneisAnda(dt); I.tirosAnda(dt); I.pocasAnda(dt); I.pecasAnda(dt);
  if (L === l && L.e.fora && !L.e.morto) kit.encerra('fuga'); }
// Cartaz com o nome: o HUD escuta o evento 'inicio'; aqui ele entra no meio da cena, na hora do rugido
kit.cartaz = seg => { if (!L) return; L.cart = 1; I.cartaz(nomeDe(L.k, L.eco), L.d.rotulo || '', L.R.cor[0], seg || 3.2); };
function padraoChegada() { const e = L.e, H = e.h; return [
  { d: 2.2, a: L.p(2.5, 1.2, -H * 1.1), b: L.p(-1.5, 1.8, -H * 1.2), oa: L.p(0, H * .3, 0), ob: L.p(0, H * .75, 0), fov: [48, 44], ini() { e.est = 'parado';
    } },
  { d: 2.4, a: L.p(-4, H * .4, -H * 1.5), b: L.p(3, H * .6, -H * 1.9), oa: L.p(0, H * .6, 0), fov: [58, 52],
    ini(j) { if (!j) { kit.cartaz(); kit.fala(e.def.nome, e.def.falas && e.def.falas.inicio); } } }]; }

// ---------- fim da luta ----------
kit.encerra = motivo => {
  const l = L; if (!l) return; if (I.cena) I.acabaCena(); if (G.state === 'cena') G.vai('jogo'); I.solta(); l.R.limpa && l.R.limpa(l); kit.devolve(l.blocos);
    for (const q of l.alvos) q.fora = true;
  for (const q of l.capangas) if (!q.morto) { q.fora = true; kit.efe('sombra', q.x, q.y + .8, q.z); } if (!l.e.morto) l.e.fora = true;
  if (typeof Clima !== 'undefined' && l.clima0 && l.mudouClima && Clima.tipo !== l.clima0) Clima.muda(l.clima0, 6); G.chefe = null; G.camZ = 1; L = null; if (motivo !== 'venceu') kit.cala();
    I.L = null; espera = motivo === 'venceu' ? 0 : 3; if (motivo !== 'venceu') Bus.emit('chefe', l.e, 'fuga');
  if (l.assiste) espera = .5;
};
const REINO_ITEM = { solaria: 'selo_solaria', hana: 'selo_hana', sylva: 'selo_sylva', nivea: 'selo_nivea', forja: 'selo_forja', miragem: 'selo_miragem' };
kit.REINO_ITEM = REINO_ITEM;
function cai() {                                    // o chefe caiu: câmera lenta, cena de despedida, selo e prêmio
  const l = L, e = l.e, R = l.R; l.est = 'queda'; l.te = 0; if (l.atq) corta(); l.ag.length = 0; l.tiros.length = l.aneis.length = 0;
    for (const p of l.perigos) p.dur = Math.min(p.dur, p.t + .6); for (const q of l.alvos) q.fora = true; l.alvos.length = 0;
  for (const q of l.capangas) if (!q.morto && !q.fora) G.ents.mata(q, G.player); G.chefe = null; R.caiu && R.caiu(l);
    try { G.snd.tema && G.snd.tema(null, 2); } catch (x) { /* sem trilha */ } som('impacto', { x: e.x, y: e.y + 2, z: e.z, v: 1 }); treme(1.1);
  const cor = R.cor[0], topo = l.y + Math.min(5, e.h * .6); kit.efe('critico', e.x, topo, e.z, { cor, esc: 1 });
    Fx.onda(e.x, l.y + .1, e.z, { raio: 12, cor, dur: .8 }); if (R.corpo) kit.em(1.25, () => kit.batidaPedra(e.x, e.z, 1.5), 1);
  const fim = () => { if (L !== l) return; const n = reg.feitos[l.k] = reg.feitos[l.k] || { n: 0, eco: false }; n.n++; n.eco = false; premia(l);
    kit.encerra('venceu'); Bus.emit('chefe', e, 'fim'); G.salva && G.state === 'jogo' && G.salva(); };
  const H = R.alto || Math.min(9, e.h), dx = G.player.x - e.x, dz = G.player.z - e.z, a0 = Math.atan2(dz, dx),
    P_ = (a, r, y) => [e.x + cos(a) * r, l.y + y, e.z + sen(a) * r], D = Math.min(15, Math.max(7, H * 2, R.corpo || 0));
  if (!comCena()) { kit.em(2.2, fim, 1); return; } kit.lento(.22, .9); const planos = R.queda ? R.queda(l, P_, a0, H) : [
    { d: 1.5, a: P_(a0 + .5, D, H * .5), b: P_(a0 + .25, D * .9, H * .6), oa: [e.x, l.y + H * .5, e.z], ob: [e.x, l.y + H * .36, e.z], fov: [44, 47] },
    { d: 3.0, a: P_(a0 - .5, D * 1.2, H * .35 + 1), b: P_(a0 - 1.1, D * 1.35, H * .5 + 1), oa: [e.x, l.y + H * .35, e.z], fov: [52, 48],
      ini(j) { if (!j) kit.fala(e.def.nome, e.def.falas && e.def.falas.fim, 3.4, { ja: 1 }); } }];
  if (!l.eco && REINO_ITEM[R.reino]) planos.push(planoSelo(l)); kit.cena(planos, fim, { queda: 1 });
}
// O selo sobe do corpo, gira e vai para a mão do jogador
function planoSelo(l) { const e = l.e, P = G.player, c = REINOS[R_(l)].cor, cor = [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255], y0 = l.y,
  yaw0 = rumo(P, e); let d = null, ant = 0;
  const perto = (a, r, h) => { const f = frente(yaw0 + a * lado); return [P.x + f[0] * r, P.y + h, P.z + f[1] * r]; };
  // filma do lado que tiver mais espaço
  const folga = s => { const f = frente(yaw0 + s), h = G.world.ray(P.x, P.y + 1.3, P.z, f[0], 0, f[1], 6, true); return h ? h.t : 6; },
    lado = folga(1) >= folga(-1) ? 1 : -1; return {
  d: 3.8, fov: [44, 36], a: () => perto(1.05, 5.2, 1.2), b: () => perto(.80, 4.0, 1.5), oa: () => { const f = frente(yaw0);
    return [P.x + f[0] * .75, P.y + 1.55, P.z + f[1] * .75]; },
  ini(j) { P.yaw = yaw0; P.corpoYawDono = 'cena'; P.corpoYaw = yaw0; if (j) return; const f = frente(yaw0);
    d = kit.peca({ malha: 'cf_selo', x: e.x, y: y0 + 1, z: e.z, esc: .8, pal: [0, cor], vida: 6, flash: null }); d.f = f;
    Fx.coluna(e.x, y0, e.z, { raio: 1.6, alt: 14, cor, dur: 2 }); som('selo', { v: 1 }); },
  passo(k, dt, j) { if (!d) return; const q = smooth(.05, .5, k), s = smooth(.72, .92, k), x1 = P.x + d.f[0] * 1.0, z1 = P.z + d.f[1] * 1.0;
    d.x = lerp(e.x, x1, q); d.z = lerp(e.z, z1, q); d.y = lerp(y0 + 1, P.y + 1.75, q) + sen(q * 3.14) * 3 - s * .5; d.yaw = (d.yaw || 0) + dt * (3 + q * 5);
    d.esc = .8 * (1 - q * .42) * (1 - s); if ((ant -= dt) < 0 && s < 1) { ant = .05; kit.efe('luz', d.x, d.y, d.z, { n: .5, cor, esc: .7 }); }
      if (s >= 1 && !d.fora) { d.fora = true; kit.efe('pegou', P.x, P.y + 1.3, P.z, { cor }); kit.efe('nivel', P.x, P.y, P.z, { n: .5, cor });
      if (P.anim) P.anim.acao = 'vitoria'; } } }; }
const R_ = l => l.R.reino;
function premia(l) {
  const P = G.player, R = l.R, d = l.d, item = REINO_ITEM[R.reino];
    if (!l.eco && item && !P.bag.count(item)) { P.bag.add(item, 1); Bus.emit('pegou', ID[item], 1); Bus.emit('selo', R.reino, 'ganhou'); }
  // O saque da ficha só cai depois da cena (o rpg.js o soltaria já no golpe final). O selo vem pela cerimônia, nunca pelo chão.
  const lista = (d.saque || []).filter(q => q[0] !== item); const cai = (k, n) => { const e = G.ents.solta(k, n, l.e.x, l.y + 1.2, l.e.z);
    if (e) { e.vx = rnd(-3, 3); e.vz = rnd(-3, 3); e.vy = rnd(5, 8); } };
  if (typeof RPG !== 'undefined' && RPG.saque && RPG.solta) { const e = l.e; e._saqueado = false; const s = l.eco ? RPG.saque('epico', e.nivel) : RPG.saque(e);
    e._saqueado = true; RPG.solta(s.filter(q => q.id !== ID[item]), e.x, l.y + 1.6, e.z, { forca: 4, alto: 7, espera: .8 }); }
  else for (const [k, ch, a, b] of lista) if (Math.random() < ch) cai(k, rndi(a, b));
  if (l.xp) RPG.xp(l.xp); P.cura && P.cura(P.hpMax); if (R.premio) R.premio(l);
}

// ---------- golpes ----------
function ataca(k) {
  const A = L.R.ataques[k], e = L.e, gn = A.gn || k, g = (L.d.golpes || []).find(q => q.nome === gn) || { prep: 1, dur: .4, rec: .8 },
    T = g.prep + g.dur + g.rec, v = L.vel, al = L.alvo();
  const a = L.atq = { k, A, gn, t: 0, prep: (A.prep ?? g.prep) / v, dur: A.dur ?? g.dur, rec: (A.rec ?? g.rec) / Math.sqrt(v), ka: g.prep / T,
    kb: (g.prep + g.dur) / T, av: [], hits: new Set(), feito: false, saiu: false, n: L.combo || 0, yaw: rumo(e, al), x0: e.x, z0: e.z };
  L.combo = 0; e.est = A.est || 'ataque'; e.gn = gn; e.gk = 0; e.vx = e.vz = 0; L.cds[k] = L.t + (A.cd ?? 4) / v + a.prep; L.ult = k;
    if (A.colado) L.tLonge = L.t; L.quer = null; A.ini && A.ini(L, e, a); return a;
}
kit.ataca = ataca;
// aviso de aparo: estrela dourada na arma pouco antes do impacto
function sinalApara(e, a) { if (a.sinal || a.prep - a.t > .36) return; a.sinal = 1; const p = a.A.arma ? kit.pt(e, ...a.A.arma) : [e.x, e.y + e.h * .6, e.z];
  kit.efe('estrela', p[0], p[1], p[2], { cor: [1, .85, .35], esc: 1.6 }); som('aviso', { x: p[0], y: p[1], z: p[2], v: .9, p: 1.4 }); }
function passoAtaque(dt) {
  const a = L.atq, e = L.e, A = a.A, T = a.prep + a.dur + a.rec; a.t += dt; const t = a.t;
  if (t < a.prep) kit.vira(e, e.x + frente(a.yaw)[0], e.z + frente(a.yaw)[1], dt, A.giro || 5); if (A.apara && !a.feito) sinalApara(e, a);
  if (!a.feito && t >= a.prep) { a.feito = true; if (A.apara && aparou(e, a)) { apara(e, a); return; } A.bate && A.bate(L, e, a); if (!L || L.atq !== a) return;
    }
  if (t >= a.prep && t < a.prep + a.dur) A.passo && A.passo(L, e, a, dt, (t - a.prep) / a.dur); if (!L || L.atq !== a) return;
    A.sempre && A.sempre(L, e, a, dt); if (!L || L.atq !== a) return;
  if (!a.saiu && t >= a.prep + a.dur) { a.saiu = true; A.sai && A.sai(L, e, a); if (!L || L.atq !== a) return; }
  e.gk = t < a.prep ? a.ka * t / a.prep : t < a.prep + a.dur ? lerp(a.ka, a.kb, (t - a.prep) / a.dur) : lerp(a.kb, 1,
    clamp((t - a.prep - a.dur) / a.rec, 0, 1));
  if (!A.livre) { if (!A.move) { e.vx = e.vz = 0; } fisica(dt); } if (t >= T) { fimAtaque(); A.fim && A.fim(L, e, a); }
}
function fimAtaque() { const e = L.e; L.atq = null; e.est = 'parado'; e.gn = ''; e.gk = 0; L.pausa = (L.R.pausa ?? .75) * rnd(.6, 1.25) / L.vel; }
function corta() { const a = L.atq; if (!a) return; a.morto = true; for (const q of a.av) q.fim && q.fim(); a.A.corta && a.A.corta(L, L.e, a); L.atq = null;
  L.e.gn = ''; L.e.gk = 0; }
kit.corta = corta;
// Aparo: golpe ou escudo na hora certa, de frente. Bater sem parar não conta (mais de dois cliques em 0,9 s)
function aparou(e, a) { const P = G.player, u = kit.ult, t = G.t, n = u.lista.filter(q => t - q < .9).length, jan = .30 + (a.A.folga || 0),
  ok = (t - u.golpe < jan && n <= 2) || t - u.escudo < jan;
  if (!ok || P.morto || dist(P, e) > (a.A.alcApara || 6.5) + e.w) return false; return abs(angDif(Math.atan2(P.x - e.x, P.z - e.z), P.yaw)) < 1.5; }
function apara(e, a) {
  const P = G.player, f = frente(P.yaw), x = P.x + f[0] * .9, y = P.y + 1.3, z = P.z + f[1] * .9; kit.efe('bloqueio', x, y, z, { esc: 1.8 });
    kit.efe('critico', x, y, z, { cor: [1, .85, .4], esc: 1.3 });
    Fx.numero(x, y + .9, z, 'APAROU!', { cor: [1, .86, .36], tam: 1.25, vx: 0, vy: 1.6, dur: 1.1 });
  Fx.onda(x, L.y + .1, z, { raio: 5, cor: [1, .85, .4], dur: .4 }); treme(.7); som('aparo', { x, y, z, v: 1 }); kit.lento(.06, .13);
    P.invul = Math.max(P.invul, .7); Bus.emit('aparou', { de: e, meu: 1 }); const re = a.A.aoAparar && a.A.aoAparar(L, e, a); if (!L) return;
  L.post += (a.A.peso_ ?? 38); L.tPost = 0; if (L.post >= 100) { tomba(); return; } if (re === 'segue') return; for (const q of a.av) q.fim && q.fim();
    a.t = Math.max(a.t, a.prep + a.dur); a.rec += .7; a.saiu = true; const g = frente(e.yaw); e.vx = -g[0] * 4; e.vz = -g[1] * 4;
}

// ---------- postura: quando enche, o guardião cai de joelhos ----------
// palavra grande no ar, entre o guardião e a câmera, na altura dos olhos (e não atrás da barra de vida)
const grita = kit.grita = (texto, cor, y = 2.9) => {
  const e = L.e, c = G.cam0, dx = c[0] - e.x, dz = c[2] - e.z, d = hyp(dx, dz) || 1, k = Math.min(e.w + .9, d * .5) / d;
  Fx.numero(e.x + dx * k, L.y + y, e.z + dz * k, texto, { cor: cor || [1, .86, .36], tam: 1.35, vx: 0, vy: .8, dur: 1.4 });
};
const tomba = kit.tomba = (seg, o = {}) => { const e = L.e, R = L.R; if (L.est === 'tombo' || L.est === 'queda') return; corta(); L.est = 'tombo'; L.te = 0;
  L.dTombo = seg || R.tombo || 6; L.post = 0; L.nTombo = (L.nTombo || 0) + 1; e.vx = e.vz = 0; kit.lento(.15, .28); treme(.9);
  som('queda', { x: e.x, y: e.y + 2, z: e.z, v: 1 });
  kit.efe('critico', e.x, e.y + e.h * .6, e.z, { esc: 1.1 }); Fx.onda(e.x, L.y + .1, e.z, { raio: 9, cor: [.7, .55, .3], dur: .6 });
    if (!o.quieto) grita(o.texto || 'ABERTO!'); R.aoTombar && R.aoTombar(L, o); kit.dica('tombo'); };
function passoTombo(dt) { const e = L.e, R = L.R; e.vx = e.vz = 0; if (R.noTombo) R.noTombo(L, dt); else { e.est = 'dorme'; if (!R.solido) e.y = L.y; }
  if (L.te >= L.dTombo) { L.est = 'luta'; L.te = 0; e.est = 'parado'; e.pitch = 0; L.pausa = R.levanta ?? 1.7; R.aoLevantar && R.aoLevantar(L); } }

// ---------- virada de fase ----------
function vira(n) { const e = L.e, R = L.R; corta(); L.est = 'virada'; L.te = 0; L.fase = n; e.fase = n; e.invul = 1e9; e.vx = e.vz = 0; e.pitch = 0; L.post = 0;
  L.vel *= R.pressa ?? 1.12; for (const q of L.tiros) q.fora = true; R.aoLevantar && R.aoLevantar(L, 1); if (dist(e, L) > 4 && comCena()) e.yaw = rumo(e, L);
  const f = L.d.falas || {}, tx = n === 3 ? f.fase3 : f.fase, planos = R.virada ? R.virada(L, n) : null, H = Math.min(9, e.h), y = e.yaw,
    q = (a, r, h) => { const g = frente(y + a); return [e.x + g[0] * r, L.y + h, e.z + g[1] * r]; };
  const lista = planos || [{ d: 2.7, a: () => q(.7, H * 1.1 + 2, 1.5), b: () => q(-.5, H * 1.25 + 2.4, H * .55), oa: () => [e.x, e.y + H * .55, e.z],
    fov: [56, 48], ini(j) { ruge(e); if (!j) kit.fala(e.def.nome, tx, 3, { ja: 1 }); }, passo(k) { rugeK(e, k); } }];
  const fim = () => { if (!L) return; publica(); L.est = 'luta'; L.te = 0; e.invul = 0; e.est = 'parado'; e.gn = ''; L.pausa = .8; Bus.emit('chefe', e, 'fase');
    }; if (comCena() && G.state === 'jogo') { if (!L.eco && R.dialogo && R.dialogo[n]) conversa(R.dialogo[n], () => { if (L && L.e === e) kit.cena(lista, fim);
    }); else kit.cena(lista, fim); } else { for (const p of lista) { p.ini && p.ini(true); p.passo && p.passo(1, 0, true); }
    kit.fala(e.def.nome, tx, 3, { ja: 1 }); em(1.4, fim, 1); } }
// Conversa no meio da luta, pelo motor de história. Sem motor ou sem quem mostre a caixa, segue direto
function conversa(k, depois) {
  const D = Reg.dialogo[k] || (kit.dialogosRei || {})[k], pode = D && typeof Historia !== 'undefined' && Historia.conversa &&
    (Bus.m.get('dialogo') || []).length; let abriu = false; if (pode) try { abriu = Historia.conversa(L.e, Reg.dialogo[k] ? k : D) !== false &&
    G.state !== 'jogo'; } catch (x) { console.error('conversa ' + k, x); }
  if (!abriu) { depois(); return; } const o = q => { if (q) return; Bus.off('dialogo', o);
    setTimeout(() => { if (G.state === 'dialogo') G.vai('jogo'); depois(); }, 60); }; Bus.on('dialogo', o);
}
// rugido genérico com a pose que o modelo tiver
const ruge = kit.ruge = e => { const R = Reg.chefe[e.tipo] || {}; e.est = 'conjura'; e.gn = R.rugido || (e.def.golpes[0] || {}).nome; e.gk = 0; };
  const rugeK = kit.rugeK = (e, k) => { const g = e.def.golpes.find(q => q.nome === e.gn), T = g ? g.prep + g.dur + g.rec : 1, a = g ? g.prep / T : .4,
  b = g ? (g.prep + g.dur) / T : .6; e.est = 'conjura';
  e.gk = k < .28 ? a * k / .28 : k < .85 ? lerp(a + (b - a) * .45, b - .01, (k - .28) / .57) : lerp(b, 1, (k - .85) / .15);
    if (L && k > .28 && k < .8) { treme(.05); if (!e._rg || G.t - e._rg > .34) { e._rg = G.t; const c = L.R.cor[0];
    Fx.onda(e.x, e.y + e.h * .66, e.z, { raio: 1.4 + e.h * .85, dur: .55, larg: .16, cor: c.map(v => v * .7),
    normal: [G.cam0[0] - e.x, G.cam0[1] - e.y, G.cam0[2] - e.z] }); } }
    if (k > .28 && !e._ro) { e._ro = 1; som('rugido', { x: e.x, y: e.y + 3, z: e.z, v: 1.2 }); treme(.8); } if (k >= 1) e._ro = 0; };

// ---------- andar ----------
function fisica(dt) {
  const e = L.e, R = L.R, x0 = e.x, z0 = e.z; if (R.solido) G.ents.fisica(e, dt, false);
    else { e.x += e.vx * dt; e.z += e.vz * dt; if (!e.ar) { e.y = L.y; e.was = true; e.vy = 0; if (R.quebra !== false) atropela(dt); } }
  const d = hyp(e.x - L.x, e.z - L.z), m = L.r - e.w * .6 - .3; e.beira = d > m; if (d > m) { e.x = L.x + (e.x - L.x) * m / d; e.z = L.z + (e.z - L.z) * m / d;
    } e.fez = hyp(e.x - x0, e.z - z0);
}
kit.fisica = fisica;
// Guardião grande passa por cima da cobertura: os blocos quebram e voltam no fim da luta
let tAt = 0; function atropela(dt) { if ((tAt -= dt) > 0) return; tAt = .1; const e = L.e; quebraEm(e.x, L.y, e.z, e.w + .5, Math.min(5, e.h), 7); }
const quebraEm = kit.quebraEm = (x, y, z, r, h, max = 10) => { const W = G.world; let n = 0;
  for (let j = 0; j <= h && n < max; j++) for (let b = Math.floor(z - r); b <= z + r && n < max; b++) for (let a = Math.floor(x - r); a <= x + r;
  a++) { if (hyp(a + .5 - x, b + .5 - z) > r + .4) continue; const Y = Math.floor(y + .1) + j, q = W.get(a, Y, b);
    if (q <= 0 || !BLOCKS[q] || BLOCKS[q].hard === Infinity || (!SOLID[q] && j > 2)) continue; if (LIQ[q]) continue; kit.bloco(a, Y, b, 0); n++;
      const c = (BLOCKS[q].col || [180, 180, 190]).map(v => v / 255);
      for (let i = 0; i < 3; i++) kit.caco(a + .5, Y + .5, b + .5, rnd(-4, 4), rnd(2, 7), rnd(-4, 4), rnd(.18, .4), q, rnd(.7, 1.3));
      if (n % 3 === 1) kit.efe('poeira', a + .5, Y + .3, b + .5, { cor: c, esc: 1.3 }); if (n >= max) break; }
  if (n) { som('quebra', { x, y, z, v: .7 }); treme(.12); } return n; };

// ---------- escolha do próximo golpe ----------
function escolhe() {
  // quem fica colado no guardião também vê o repertório de longe: depois de uns segundos de abraço, os golpes `colado` entram e pesam mais
  const abraco = L.t - (L.tLonge || 0) > 6;
  const e = L.e, A = L.alvo(), d = Math.max(0, dist(e, A) - A.w), C = []; let tot = 0;
  for (const k in L.R.ataques) { const q = L.R.ataques[k]; if (q.so || (q.fase || 1) > L.fase || (q.ate || 9) < L.fase || (L.cds[k] || 0) > L.t ||
    d < (abraco && q.colado ? 0 : q.min || 0) || d > (q.max ?? 99) || (q.se && !q.se(L, e, A, d))) continue;
    const w = (q.peso || 1) * (k === L.ult ? .18 : 1) * (abraco && q.colado ? 2.2 : 1); tot += w; C.push([k, w]); }
  let r = Math.random() * tot; for (const [k, w] of C) if ((r -= w) <= 0) return k; return C.length ? C[0][0] : null;
}
kit.escolhe = escolhe;
const padrao = kit.padrao = dt => {
  const e = L.e, A = L.alvo(), R = L.R, giro = R.giro || 2.6; L.pausa -= dt; if (A.morto) { e.est = 'parado'; G.ents.para(e, dt); fisica(dt); return; }
  if (L.pausa > 0) { const d = angDif(rumo(e, A), e.yaw); kit.vira(e, A.x, A.z, dt, giro * .7);
    if (R.ronda && L.pausa > .25 && dist(e, A) < 14) { const f = frente(e.yaw), s = L.lado || 1; e.vx = -f[1] * R.ronda * s; e.vz = f[0] * R.ronda * s;
    e.est = 'anda'; } else { G.ents.para(e, dt); e.est = abs(d) > .5 ? 'anda' : 'parado'; } fisica(dt); return; }
  if (!L.quer) { L.quer = escolhe(); L.tv = 0; L.lado = Math.random() < .5 ? -1 : 1; }
  if (L.quer) { const d = abs(angDif(rumo(e, A), e.yaw)); if (d > .3 && L.tv < 1) { L.tv += dt; kit.vira(e, A.x, A.z, dt, giro * 1.5); G.ents.para(e, dt);
    e.est = 'anda'; fisica(dt); return; } const k = L.quer, q = L.R.ataques[k], dd = dist(e, A); if (dd > (q.max ?? 99) * 1.15) { L.quer = null; return; }
    L.tq = 0; ataca(k); return; }
  L.tq += dt; const corre = dist(e, A) > 13 || L.tq > 2; kit.anda(e, A.x, A.z, e.vel * (corre ? 1.7 : 1), dt, giro); e.est = corre ? 'corre' : 'anda';
    fisica(dt); if (R.passada && (L.pas = (L.pas || 0) + e.fez) > R.passada) { L.pas = 0; treme(.16); som('passo_gigante', { x: e.x, y: e.y, z: e.z, v: .8 });
    kit.efe('poeira', e.x, L.y, e.z, { esc: 1.5, r: e.w }); }
};

// ---------- quadro da luta (chamado pela ia da ficha do chefe) ----------
function iaChefe(e, dt, g) {
  if (!L || L.e !== e) { e.vx = e.vz = 0; if (e.deArena) { e.est = 'dorme'; e.invul = 1e9; } else e.est = 'parado'; return; }
  try { quadro(dt); } catch (x) { console.error('luta ' + (L && L.k), x);
    if (L) { L.err = (L.err || 0) + 1; corta(); L.ag.length = 0; L.est = L.est === 'chegada' || L.est === 'virada' ? 'luta' : L.est; e.invul = 0;
    if (L.err > 12) kit.encerra('erro'); } }
}
function quadro(dt) {
  const e = L.e, R = L.R, l = L; L.t += dt; L.te += dt; I.agendaAnda(); if (L !== l) return; I.aneisAnda(dt); I.tirosAnda(dt); I.pocasAnda(dt); I.pecasAnda(dt);
    if (L !== l || e.morto) return; L.alvos = L.alvos.filter(q => !q.morto && !q.fora); L.tPost += dt; if (dist(e, L.alvo()) > e.w + 5) L.tLonge = L.t;
    if (L.tPost > 3.5) L.post = Math.max(0, L.post - dt * 5); if (G.chefe) G.chefe.postura = L.post / 100;
  R.cenario && L.est !== 'chegada' && R.cenario(L, dt); if (L !== l) return;
  switch (L.est) {
    case 'chegada': case 'virada': break;
    case 'tombo': passoTombo(dt); break;
    case 'luta': { const lim = (R.limiar || [.5])[L.fase - 1];
      if (L.fase < L.fases && e.hp <= e.hpMax * lim + 1 && !(e.ar && !R.viraNoAr) && (!L.atq || L.atq.saiu || !L.atq.feito)) { vira(L.fase + 1); break; }
      if (L.atq) passoAtaque(dt); else if (R.pensa) R.pensa(L, dt); else padrao(dt); break; }
  }
}
kit.passoAtaque = passoAtaque; kit.fimAtaque = fimAtaque;

// A morte de um chefe conta a despedida antes de o corpo sumir: a cena corre fora de `ia`, que não é chamada em mortos
function depoisDaMorte(dt) { if (!L || L.est !== 'queda') return; L.t += dt; L.te += dt; const l = L; I.agendaAnda(); if (L !== l) return; I.pocasAnda(dt);
  I.pecasAnda(dt); L.R.aposQueda && L.R.aposQueda(L, dt); }

// ---------- arenas: guardião dormindo, gatilho, fuga ----------
function vigia() {
  const P = G.player, W = G.world; if (G.state === 'titulo' || !G.ready || P.morto) return;
    if (L) { const d = hyp(P.x - L.x, P.z - L.z); const longe = q => hyp(q.x - L.x, q.z - L.z) > L.r + 14 || q.y < L.y - 9 || q.y > L.y + 70;
      L.longe = longe(P) && (L.assiste || !Juntos.on || Juntos.vivos().every(longe)) ? L.longe + .4 : 0;
    if (L.longe > 2 && L.est !== 'queda') { if (!L.assiste && G.aviso) G.aviso('O guardião voltou a dormir.'); kit.encerra('fuga'); } return; }
  espera -= .4; let m = null, md = 80; for (const q of W.marcasPerto(P.x, P.z, 80, 'chefe')) { const d = hyp(q.x - P.x, q.z - P.z);
    if (d < md && Reg.chefe[q.quem] && Reg.bicho[q.quem]) { md = d; m = q; } }
  if (sono && (sono.e.fora || sono.e.morto || !G.ents.list.includes(sono.e))) sono = null;
    if (sono && (!m || m.id !== sono.m.id)) { sono.e.fora = true; sono = null; }
  if (!m) return; if (Juntos.on && Juntos.lutaDe(m.quem)) { if (sono) { sono.e.fora = true; sono = null; } return; }
  const f = reg.feitos[m.quem], eco = !!(f && f.n && f.eco);
    if (!sono && (!f || !f.n || eco) && W.chunk(Math.floor(m.x), Math.floor(m.z)) && !G.ents.list.some(e => e.tipo === m.quem && e.deArena && !e.fora)) {
    const e = criaEnt(m.quem, m, eco); if (e) sono = { k: m.quem, e, m, eco }; }
  if (sono && !eco && espera <= 0 && G.state === 'jogo' && (G.modo !== 'criativo' || Criativo.op.atacam || G.forcaCena) && md < (Reg.chefe[m.quem].gatilho || 14) &&
    abs(P.y - m.y) < 7) kit.comeca(m.quem, m, {});
}
kit.desafiaEco = () => { if (sono && sono.eco) { const s = sono; kit.comeca(s.k, s.m, { eco: 1 }); return true; } return false; };

// ---------- eventos ----------
// ninguém pula uma fase
Bus.on('feriu', (e, g) => { if (e.remoto) return; if (e.deLuta && e.def.aoFerir) { e.def.aoFerir(e, g, L); return; } if (!L || e !== L.e || L.assiste) return; const lim = L.R.limiar || [.5];
  if (L.fase < L.fases) { const m = Math.max(1, Math.floor(e.hpMax * lim[L.fase - 1])); if (e.hp < m) e.hp = m; }
  if (L.est === 'luta' && e.hp > 0) { const jan = L.atq && L.atq.saiu ? 1.7 : 1; L.post += g.dano / e.hpMax * 100 * (L.R.quebraPostura ?? 4) * jan; L.tPost = 0;
    if (L.post >= 100 && !e.ar && !(L.R.semTombo && L.R.semTombo(L))) tomba(); } });
// aparo de escudo (combate.js) também abala
Bus.on('aparou', g => { if (L && L.assiste && g && g.de === L.e) return void Juntos.aparou(L.e); if (!L || !g || g.meu || g.de !== L.e || L.est !== 'luta' || L.e.ar) return; L.post += 16; L.tPost = 0; if (L.post >= 100) tomba(); });

Bus.on('morreu', e => { if (e.dim) { [e.w, e.h] = e.dim; e.dim = null; } if (L && e === L.e && L.est !== 'queda') { e._saqueado = true;
  if (typeof RPG !== 'undefined' && RPG.xpDe && RPG.xp) { L.xp = RPG.xpDe(e); e.def = Object.create(e.def); e.def.xp = 0; } cai();
  } else if (sono && e === sono.e) sono = null; });
// Caiu diante de um guardião: o Véu devolve o jogador à porta da arena, não ao outro lado do reino
function porta(m, raio) {
  const W = G.world, y0 = Math.floor(m.y);
  for (let d = raio + 14; d > 15; d -= 1.5) for (const lado of [0, 2, -2, 4, -4]) {
    const [x, z] = naArena(m, lado, -d); if (!W.chunk(Math.floor(x), Math.floor(z))) continue;
    for (let y = y0 + 4; y > y0 - 5; y--) {
      const pe = W.em(x, y + .3, z); if (!W.solid(Math.floor(x), y - 1, Math.floor(z)) || (pe > 0 && LIQ[pe]) || W.hit(x, y + .05, z, .4, 1.85)) continue;
      return [x, y + .05, z];
    }
  }
  return null;
}
const poePorta = (P, q, m) => { P.x = q[0]; P.y = q[1]; P.z = q[2]; P.vx = P.vy = P.vz = 0; P.yaw = rumo(P, m); P.pitch = 0; };
let recado = null, retoma = null;
// jogo salvo no meio de uma luta: volta à porta da arena, com fôlego para tentar de novo
Bus.on('carregou', () => {
  const m = retoma; retoma = null; if (!m || !Reg.chefe[m.k]) return; const P = G.player, q = porta(m, Reg.chefe[m.k].raio || 21);
  if (q) poePorta(P, q, m); P.hp = Math.max(P.hp, P.hpMax * .7); espera = 1;
});
Bus.on('renasceu', () => {
  const l = L; if (!l) return; if (Juntos.on && !l.assiste && Juntos.vivos().some(a => hyp(a.x - l.x, a.z - l.z) < l.r + 3)) {   // os amigos seguram a luta: volta à porta e pode entrar de novo
    const P = G.player, q = porta(l.m, l.r); if (q) poePorta(P, q, l); return; }
  kit.encerra('derrota'); const P = G.player, q = porta(l.m, l.r), n = reg.quedas[l.k] = (reg.quedas[l.k] || 0) + 1;
  if (q) poePorta(P, q, l);
  const D = l.R.licoes || {}; recado = { t: 1.2, texto: D[l.golpeFatal] || D.geral && n > 1 && D.geral || (l.R.dicas || {}).inicio };
});
Bus.on('jogador-morreu', () => { if (!L) return; L.golpeFatal = L.atq ? L.atq.k : L.ult; L.est = 'luta'; if (I.cena) I.acabaCena();
  if (L.R.provoca) kit.fala(L.d.nome, L.R.provoca, 3, { ja: 1 }); });
const amanhece = () => { for (const k in reg.feitos) if (reg.feitos[k].n && !reg.feitos[k].eco) reg.feitos[k].eco = true; }; Bus.on('dia', amanhece);
  Bus.on('dormiu', amanhece);

// guardião do tamanho de gente entre a câmera e o jogador: fica translúcido para não esconder a luta
function tapa(c, P, e) {
  if (e.w > .9) return false; const dx = P.x - c[0], dz = P.z - c[2], l = hyp(dx, dz) || 1, k = ((e.x - c[0]) * dx + (e.z - c[2]) * dz) / l;
  return k > 0 && k < l - .3 && abs((e.x - c[0]) * dz - (e.z - c[2]) * dx) / l < .8;
}
// ---------- sistemas ----------
Reg.sistema.push({ nome: 'chefes', ordem: 12, kit,
  inicia(g) { G = g; I.G = g; g.R.ganchos.fx.unshift(I.passeChao); for (const k in Reg.chefe) { const d = Reg.bicho[k]; if (!d) continue; d.ia = iaChefe;
    const m0 = d.morre;
    // a nuvem de morte de Fx cresce com o corpo e taparia a queda: por um instante o guardião se declara pequeno
    // o feixe do modelo passa por cima da cabeça do jogador: a luta desenha o seu, que risca o chão
    d.morre = (e, ...a) => { if (m0) m0(e, ...a); e.dim = [e.w, e.h]; e.w = .3; e.h = .4; }; const ex = d.extra; if (ex && !d._semFeixe) { d._semFeixe = 1;
      d.extra = (e, R, cam, g2, p, lz) => { const q = d.golpes.find(x => x.nome === e.gn);
        if (q && q.visual && q.tipo === 'sopro' && !q.linha && e.gk > q.prep / (q.prep + q.dur + q.rec) * .95) { const s = e.gk; e.gk = 0;
        ex(e, R, cam, g2, p, lz); e.gk = s; } else ex(e, R, cam, g2, p, lz); }; } } },
  pronto() { for (const k in Reg.chefe) if (Reg.bicho[k]) Reg.bicho[k].ia = iaChefe; },
  novo() { if (L) { L.blocos.length = 0; L.alvos.length = L.capangas.length = 0; const l = L; L = null; I.L = null; G.chefe = null; l.e.fora = true; }
    I.acabaCena(); I.solta(); sono = null; retoma = recado = null; reg = novoReg(); espera = 1; G.camZ = 1; },
  saiDim() { if (L) kit.encerra('fuga'); sono = null; espera = 2; },
  salva() { const m = L && L.est !== 'queda' ? { k: L.k, x: L.x, y: L.y, z: L.z, rot: L.rot } : null;
    return { ...reg, blocos: L ? L.blocos : [], dimB: G.dim, luta: m }; },
  carrega(g, o) { reg = { ...novoReg(), feitos: o.feitos || {}, restaurados: o.restaurados || {}, quedas: o.quedas || {}, dragao: o.dragao || null };
    retoma = o.luta || null; const l = o.blocos || []; if (l.length) { const ed = g.edDim[o.dimB] || [];
    for (let i = l.length - 1; i >= 0; i--) { const [x, y, z, b] = l[i], c = ed.find(q => q[0] === (x >> 4) + ',' + (z >> 4)),
    n = y << 8 | (z & 15) << 4 | x & 15, q = c && c[1].find(v => v[0] === n); if (q) q[1] = b; } } },
  controla(g, dt, E) { if (!L) return false; const s = g.sis['chefes-mundo']; if (I.preso) { E.x = E.z = 0; E.corre = E.pula = false; }
    if (L.lentidao > 0) { E.x *= .5; E.z *= .5; E.corre = false; } if (s) s.antes = [g.player.vx, g.player.vz]; return false; },
  tecla(g, k) { if (I.cena && ['Space', 'Enter', 'Escape', 'KeyE'].includes(k)) { if (I.cena.t > .7) kit.pulaCena(); return true; }
    if (I.preso && k === 'Space') { kit.debate(); return true; } return false; },
  rato(g, b, desce) { if (desce && b === 0) { kit.ult.golpe = g.t; kit.ult.lista.push(g.t); if (kit.ult.lista.length > 8) kit.ult.lista.shift();
    if (I.preso) kit.debate(); } return false; },
  camera(g) { return kit._pula ? null : I.cenaVista(g); },
  atualiza(g, dt) { const P = g.player, u = kit.ult; if (g.md && !u.md && g.t - u.golpe > .1) { u.golpe = g.t; u.lista.push(g.t);
    if (u.lista.length > 8) u.lista.shift(); if (I.preso) kit.debate(); } u.md = g.md; if (P.escudo && !u.es) u.escudo = g.t; u.es = P.escudo;
    I.presoAnda(dt); if (!L) return; if (L.assiste && L.est !== 'queda') { assisteAnda(dt); if (!L) return; } L.veu = lerp(L.veu, L.est === 'queda' ? 0 : L.veuAlvo ?? 1, 1 - Math.exp(-dt * 1.6)); if (L.lentidao > 0) L.lentidao -= dt;
      const d = hyp(P.x - L.x, P.z - L.z), m = L.r + .9;
    if (L.est !== 'queda' && L.est !== 'chegada' && d > m && d < L.r + 12) { P.x = L.x + (P.x - L.x) * m / d; P.z = L.z + (P.z - L.z) * m / d;
      const n = [(P.x - L.x) / m, (P.z - L.z) / m], v = P.vx * n[0] + P.vz * n[1]; if (v > 0) { P.vx -= v * n[0]; P.vz -= v * n[1]; } }
    if (L.gelo) { const s = L.desl = L.desl || [0, 0], k = 1 - Math.exp(-dt * 1.1); s[0] += (P.vx * 1.25 - s[0]) * k; s[1] += (P.vz * 1.25 - s[1]) * k;
      kit.empurra(s[0] - P.vx * .55, s[1] - P.vz * .55, dt); } else if (L.desl) L.desl[0] = L.desl[1] = 0;
    // câmera dentro do corpo: ele fica translúcido
    if (!I.cena) { const c = g.cam0, e = L.e, H = e.h, w = e.w, q = c[1] > e.y - 1 && c[1] < e.y + H + 1 ? hyp(c[0] - e.x, c[2] - e.z) : 99;
      const pele = e.enterrado ? [3.5, 8] : [Math.max(w * .75, H * .26), Math.max(w * 1.35, H * .46)];
      if (!e.morto) e.alfa = lerp(e.alfa, clamp(smooth(pele[0], pele[1], q), tapa(c, P, e) ? .3 : .08, tapa(c, P, e) ? .38 : 1), .3);
      } else if (!L.e.morto) L.e.alfa = 1;
    g.camZ = lerp(g.camZ || 1, L.est === 'queda' ? 1 : L.R.camZ || 1, 1 - Math.exp(-dt * 1.2)); depoisDaMorte(dt); },
  hud(g, dt) { I.cenaAnda(dt); I.freioAnda(dt); I.telaAnda(dt); },
  devagar(g, dt) { vigia(); if (recado && g.state === 'jogo' && (recado.t -= dt) <= 0) { if (recado.texto && !L) { I.telaCria();
    kit.fala('Pip', recado.texto, 0, { ja: 1 }); } recado = null; } } });
Reg.sistema.push({ nome: 'chefes-mundo', ordem: 94,
  ceu(g, sky) { if (L && L.R.ceu) L.R.ceu(L, sky, clamp(L.ceuK = lerp(L.ceuK || 0, L.est === 'queda' ? 0 : 1, .02), 0, 1)); },
  desenha(g, R, cam) { if (!L) return; for (const d of L.pecas) if (d.malha && !d.oculta) {
      // espinho na frente da lente some
      if (d.broto) { const k = smooth(1.1, 2.8, hyp(d.x - cam[0], d.z - cam[2])); if (k < .06) continue;
        if (k < 1 || d.perto) { d.alfa0 = d.alfa0 ?? d.alfa ?? 1; d.alfa = d.alfa0 * k; d.perto = k < 1; } }
      kit.malhaEm(R, cam, d);
    } for (const d of L.tiros) if (d.malha) { if (d.gira) { d.yaw = d.t * d.gira; d.pitch = d.t * d.gira * .7; } kit.malhaEm(R, cam, d); }
      if (L.R.desenha) L.R.desenha(L, R, cam); } });
})();

// ================================================= peças de cena: malhas pequenas e as entidades auxiliares das lutas =================================================
(() => {
const Q = Reg.kitMonstro; if (!Q) return; const { liso, ovo, rocha, lingua, volta, mixc, acaba, disco, clarao, veu, voltas } = Q, kit = Reg.kitChefe,
  PI2 = Math.PI * 2, sen = Math.sin, cos = Math.cos;
const cresce = (e, s = .5) => clamp(e.idade / s, 0, 1), brilhoLuz = (G, e, y, r, c) => G.pl.push({ x: e.x, y: e.y + y, z: e.z, r, c });
const M = Reg.modelo;
M.cf_selo = () => { const n = new Malha();
  n.em({ r: [Math.PI / 2, 0, 0] }, () => { n.cor(0xf6c652, { mat: 'metal' });
    n.torno([[.01, -.10], [.86, -.10], [1, -.03], [1, .03], [.86, .10], [.01, .10]], 0, 0, 0, 32); n.cor([1, 1, 1], { slot: 1, emis: .35 });
    n.torno([[.01, -.13], [.66, -.13], [.70, -.09]], 0, 0, 0, 28); n.torno([[.70, .09], [.66, .13], [.01, .13]], 0, 0, 0, 28);
    n.cor(0xfff4cc, { emis: .5, contorno: 0 }); for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const a = i / 8 * PI2, r = i % 2 ? .34 : .58;
      n.mecha([0, s * .15, 0], [cos(a) * r * .5, s * .17, sen(a) * r * .5], [cos(a) * r, s * .14, sen(a) * r], .07, .02, { n: 3, seg: 4 }); }
    n.cor(0xffe9a0, { mat: 'metal' }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; ovo(n, cos(a) * .94, 0, sen(a) * .94, .08, .12, .08, { seg: 6 });
      } }); return n; };
// pedregulho: com musgo em cima (Colosso) ou bola de areia fundida, mais redonda e em faixas (Devorador)
const pedraMusgo = n => n[1] > .55 ? mixc(0x3f9a4c, 0xb4e06a, n[1] * .7) : mixc(mixc(0x5a5e86, 0xb2aeb4, .5 + n[1] * .6), 0xfaf2e0,
  Math.max(0, n[1] + n[0] * .3 - .2) * .7);
const pedraAreia = (n, p) => mixc(mixc(0xa86a44, 0xf0c88a, clamp(.5 + n[1] * .6 + sen(p[1] * 9 + p[0] * 2) * .22, 0, 1)), 0xfff2d2,
  Math.max(0, n[1] + n[0] * .3 - .2) * .8);
const pedregulho = areia => () => { const m = new Malha(); m.cor(0xb2aeb4);
  rocha(m, 0, 0, 0, 1, .9, .95, areia ? 8 : 5, { q: areia ? .3 : .6, rug: areia ? .16 : .12, seg: 11, nv: 8, cor: areia ? pedraAreia : pedraMusgo });
  m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 });
    liso(m, [[-.5, .1, -.92, .06], [-.1, .4, -.98, .07], [.2, -.1, -1.0, .07], [.55, .2, -.86, .05]], { n: 2, seg: 5 }); return m; };
M.cf_rocha = pedregulho(false); M.cf_rocha_areia = pedregulho(true);
const lascas = (lo, hi, luz) => () => { const m = new Malha(); m.cor(0x8a86a0);
  for (const [x, z, h, r, i, k] of [[0, 0, 3.0, .62, 1, 0], [.62, .2, 2.0, .42, 2, .22], [-.5, .4, 1.7, .4, 3, -.25], [-.25, -.55, 1.9, .38, 4, .1],
  [.4, -.5, 1.3, .32, 5, .3]]) m.em({ p: [x, 0, z], r: [z * -.3, i, -x * .35] },
  () => { const i0 = m.P.length / 3; m.torno([[r, 0], [r * .92, h * .35], [r * .5, h * .78], [.001, h]], 0, 0, 0, 6, { duro: 1 });
    Q.pinta(m, i0, (p, n) => mixc(mixc(lo, hi, clamp(p[1] / 2.6, 0, 1)), luz, Math.max(0, n[1] * .6 + n[0] * .4)), 1); }); return m; };
M.cf_lasca = lascas(0x54587e, 0xb8b2bc, 0xfff2da); M.cf_lasca_areia = lascas(0x9a5a3e, 0xe8bc80, 0xfff2d2);
M.cf_espinho = () => { const m = new Malha(); const cs = (t, s) => mixc(mixc(0x1c4a34, 0x4c8a4c, .4 + s * .4), 0x9a2a5a, Math.max(0, t - .45) * 1.6);
  for (const [x, z, h, r, dx, dz] of [[0, 0, 3.3, .30, .3, -.1], [.45, .25, 2.4, .22, .7, .5], [-.45, .15, 2.6, .24, -.7, .1], [.05, -.5, 2.1, .2, .1, -.8]]) {
  m.cor(0x3a7a48);
  liso(m, [[x, -.4, z, r], [x + dx * .1, h * .35, z + dz * .1, r * .85], [x + dx * .6, h * .75, z + dz * .6, r * .5], [x + dx, h, z + dz, .02]],
    { n: 3, seg: 8, cor: cs }); for (let i = 0; i < 5; i++) { const t = .15 + i * .15, a = i * 2.3; m.cor(0xd85a8a); const p = [x + dx * t, h * t, z + dz * t];
    m.mecha([p[0] + cos(a) * r * .6, p[1], p[2] + sen(a) * r * .6], [p[0] + cos(a) * (r + .1), p[1] + .05, p[2] + sen(a) * (r + .1)],
      [p[0] + cos(a) * (r + .3), p[1] + .16, p[2] + sen(a) * (r + .3)], .06, .05, { n: 2, seg: 5 }); } } return acaba(m, 0, .3); };
M.cf_gelo = () => { const m = new Malha(); m.cor([1, 1, 1], { mat: 'metal', contorno: .8 });
  for (const [x, z, h, r, i] of [[0, 0, 2.5, .42, 1], [.5, .1, 1.6, .3, 2], [-.45, .2, 1.8, .3, 3], [-.1, -.5, 1.4, .28, 4], [.35, -.4, 1.1, .22, 5],
  [-.4, -.3, .9, .2, 6]]) m.em({ p: [x, 0, z], r: [z * -.5, i, -x * .55] },
  () => { const i0 = m.P.length / 3; m.torno([[r * .7, -.2], [r, h * .55], [.001, h]], 0, 0, 0, 6, { duro: 1 });
    Q.pinta(m, i0, (p, n) => mixc(mixc(0x3a7ae0, 0x9adcff, clamp(p[1] / 2.2, 0, 1)), 0xffffff, clamp(n[1] * .6 + n[0] * .35, 0, .8)), 1); }); return m; };
M.cf_lanca = () => { const m = new Malha(); m.cor(0x2a1a2e, { mat: 'metal' }); liso(m, [[0, 0, 0, .05], [0, 3.2, 0, .05]], { n: 1, seg: 7 });
  m.cor(0xf6c04a, { mat: 'metal' }); for (const y of [.9, 1.5, 3.0]) voltas(m, .06, .035, y, { seg: 10 }); m.cor(0xffe2d2, { mat: 'metal' });
  m.extruda([[0, -.9], [.24, .1], [.1, .2], [0, .12], [-.1, .2], [-.24, .1]], .07, 0, .35, 0, { chanfro: .05 }); m.cor(0xf0483c);
    m.pano(3, 5, (u, v) => [.06 + v * .9, 2.9 - u * .5 - v * .12 + sen(v * 5) * .08, sen(v * 4 + u) * .12]); return m; };
M.cf_bomba = () => { const m = new Malha(); m.cor(0xc4623c);
  m.torno([[.01, 0], [.36, 0], [.46, .16], [.50, .42], [.42, .70], [.26, .82], [.30, .90], [.01, .90]], 0, 0, 0, 16); m.cor(0xf3c35a, { mat: 'metal' });
  voltas(m, .49, .035, .30, { seg: 18 }); voltas(m, .46, .035, .56, { seg: 18 }); m.cor(0xffe08a, { emis: .4, contorno: 0 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI2; ovo(m, cos(a) * .50, .43, sen(a) * .50, .06, .09, .06, { seg: 6 }); } m.cor(0xe8dcc0);
    liso(m, [[0, .88, 0, .04], [.05, 1.05, .02, .035], [.16, 1.14, .05, .03]], { n: 3, seg: 5 }); return acaba(m, 0, .3); };
M.cf_bala = () => { const m = new Malha(); m.cor(0x4a4664, { mat: 'metal' }); ovo(m, 0, 0, 0, .55, .55, .55, { seg: 14 }); m.cor(0xe8b04a, { mat: 'metal' });
  voltas(m, .55, .06, 0, { seg: 18 }); m.cor([1, .5, .2], { mat: 'energia', contorno: 0 });
  for (const s of [1, -1]) ovo(m, 0, s * .5, 0, .16, .12, .16, { seg: 8 }); return m; };
M.cf_valvula = () => { const m = new Malha(); m.cor(0x8a4a34, { mat: 'metal' });
  m.em({ r: [Math.PI / 2, 0, 0] }, () => { m.cone(0, -.35, 0, .24, .20, .5, 12); m.cor(0xffb347, { mat: 'metal' }); voltas(m, .52, .075, .22, { seg: 20 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI2; liso(m, [[0, .22, 0, .05], [cos(a) * .52, .22, sen(a) * .52, .05]], { n: 1, seg: 6 }); }
  m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 }); ovo(m, 0, .26, 0, .17, .12, .17, { seg: 10 }); }); return m; };
M.cf_flor = () => { const m = new Malha(); m.cor(0x3f8a4c); liso(m, [[0, -.1, 0, .13], [.10, .7, .02, .10], [-.04, 1.35, 0, .09]],
  { n: 4, seg: 8, cor: (t, s) => mixc(0x1f5a44, 0x7cc05a, .4 + s * .4) });
  for (const [a, h] of [[.4, .35], [2.6, .6], [4.4, .3]]) m.mecha([.05, h, 0], [cos(a) * .5, h + .35, sen(a) * .5], [cos(a) * 1.0, h + .05, sen(a) * 1.0], .2,
  .04, { n: 5, seg: 5, cima: [0, 1, 0] });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const a = (i + k * .5) / 7 * PI2, r = k ? .62 : .95;
    m.cor(k ? 0xffd0e6 : 0xff7fb2, { mat: 'pele', contorno: .7 });
    m.mecha([cos(a) * .08, 1.38, sen(a) * .08], [cos(a) * r * .6, 1.35 + (k ? .62 : .34), sen(a) * r * .6], [cos(a) * r, 1.42 + (k ? .75 : .25), sen(a) * r],
    .24, .05, { n: 5, seg: 6, cima: [0, 1, 0], perfil: t => .45 + 1.3 * t * (1.25 - t) * 1.6 * (t > .96 ? .2 : 1) }); }
  m.cor([.6, 1, .75], { mat: 'energia', contorno: 0 }); ovo(m, 0, 1.55, 0, .20, .22, .20, { seg: 10 }); return m; };
M.cf_vinha = () => { const m = new Malha(); for (let k = 0; k < 3; k++) { const S = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = k * 2.1 + t * 7.5, r = .62 - t * .16;
  S.push([cos(a) * r, -.1 + t * (1.3 + k * .12), sen(a) * r, .10 - t * .05]); } m.cor(0x3f8a4c);
  liso(m, S, { n: 2, seg: 6, cor: (t, s) => mixc(0x1c4a34, 0x69a84e, .4 + s * .45) });
  for (let i = 1; i < 13; i += 2) { const s = S[i], l = Math.hypot(s[0], s[2]); m.cor(0xd8508a);
    m.mecha([s[0], s[1], s[2]], [s[0] * (1 + .12 / l), s[1] + .04, s[2] * (1 + .12 / l)], [s[0] * (1 + .26 / l), s[1] + .12, s[2] * (1 + .26 / l)], .05, .04,
    { n: 2, seg: 5 }); } } return m; };
M.cf_prisao = () => { const m = new Malha(); m.cor([1, 1, 1], { mat: 'metal', contorno: 0 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI2, h = 1.2 + (i % 3) * .35;
  m.em({ p: [cos(a) * .42, -.1, sen(a) * .42], r: [sen(a) * .18, i, -cos(a) * .18] }, () => { const i0 = m.P.length / 3;
  m.torno([[.26, 0], [.30, h * .5], [.001, h]], 0, 0, 0, 6, { duro: 1 });
  Q.pinta(m, i0, (p, n) => mixc(0x5aa8f4, 0xf2fbff, clamp(.4 + n[1] * .5 + n[0] * .3, 0, 1)), 1); }); } return m; };
// pedaços da cidade lembrada: fachada, esquina com poste, letreiro, asfalto com faixa
const predio = (w, h, d, sem) => () => { const m = new Malha(); m.cor(0x1a1838); m.caixa(0, 0, 0, w, h, d, .06); const r = rngOf(sem);
  for (let y = -h / 2 + .6; y < h / 2 - .4; y += 1.05) for (const s of [1, -1]) { for (let x = -w / 2 + .55; x < w / 2 - .3; x += .95) { const k = r();
  if (k < .18) continue; m.cor(k > .72 ? 0xffe7a6 : k > .62 ? 0xff5ac8 : k > .52 ? 0x55e6ff : 0x2c2f66, { emis: k > .52 ? .75 : .05, contorno: 0 });
  m.caixa(x, y, s * (d / 2 + .02), .62, .62, .05); }
    for (let z = -d / 2 + .55; z < d / 2 - .3; z += .95) { const k = r(); if (k < .3) continue;
      m.cor(k > .8 ? 0xffe7a6 : 0x2c2f66, { emis: k > .8 ? .75 : .05, contorno: 0 }); m.caixa(s * (w / 2 + .02), y, z, .05, .62, .62); } } m.cor(0x0d0b1e);
      m.caixa(0, h / 2 + .1, 0, w + .2, .2, d + .2); m.caixa(w * .2, h / 2 + .6, 0, .8, .9, .8);
  m.cor(0x24204a); rocha(m, 0, -h / 2 - .3, 0, w * .52, .7, d * .52, sem, { seg: 9, nv: 5, rug: .3, cor: n => mixc(0x15122e, 0x3a3468, .5 + n[1] * .5) });
    return m; };
M.cf_cidade0 = predio(4.4, 7.4, 3.4, 11); M.cf_cidade1 = predio(3.2, 5.2, 3.2, 23); M.cf_cidade2 = predio(5.8, 4.2, 2.8, 37);
M.cf_rua = () => { const m = new Malha(); m.cor(0x24223c); m.caixa(0, 0, 0, 6.4, .5, 4.2, .05); m.cor(0xf0ead8, { emis: .1, contorno: 0 });
  for (let i = -2; i <= 2; i++) m.caixa(i * 1.2, .27, 0, .6, .04, 1.9); m.cor(0x3a3660); m.caixa(0, .32, 1.75, 6.4, .3, .7); m.cor(0x2a2850, { mat: 'metal' });
  liso(m, [[2.4, .4, 1.7, .08], [2.4, 3.6, 1.7, .07], [1.7, 3.9, 1.4, .06]], { n: 4, seg: 7 });
  m.cor(0xfff0c0, { emis: 1, contorno: 0 }); ovo(m, 1.6, 3.85, 1.35, .2, .12, .2, { seg: 8 }); m.cor(0xff4ac0, { emis: .85 });
    m.caixa(-2.1, 1.7, 1.75, .16, 1.7, .8); m.cor(0x1c1a38);
    rocha(m, 0, -.7, 0, 2.9, .8, 1.9, 7, { seg: 9, nv: 5, rug: .3, cor: n => mixc(0x15122e, 0x3a3468, .5 + n[1] * .5) }); return m; };
M.cf_ovo = () => { const m = new Malha(); m.cor([1, 1, 1], { slot: 1 });      // casca de escamas: fileiras desencontradas, claras na borda de cima
  ovo(m, 0, .48, 0, .36, .50, .36, { seg: 26, nv: 20, def: n => { if (n[1] > 0) { n[0] *= 1 - n[1] * .18; n[2] *= 1 - n[1] * .18; } return n; } });
  Q.pinta(m, 0, p => { const h = p[1] * 8, f = Math.floor(h), a = (Math.atan2(p[2], p[0]) / PI2 + 1) * 10 + (f & 1 ? .5 : 0), u = Math.abs(a % 1 - .5) * 2,
    v = h - f, e = v - .55 * u * u; return mixc([.34, .28, .46], [1, 1, .94], clamp(e < .12 ? .02 : .35 + e * .75, 0, 1)); });
  m.cor(0xffe9a0, { mat: 'metal', contorno: .5 }); for (const y of [.12, .86]) voltas(m, y > .5 ? .235 : .245, .018, y, { seg: 18 }); return m; };
M.cf_bandeja = () => { const m = new Malha(); m.cor(0x5a2a34);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI2; m.mecha([cos(a) * .30, 0, sen(a) * .30], [cos(a) * .48, .10, sen(a) * .48],
  [cos(a + .5) * .36, .16, sen(a + .5) * .36], .06, .05, { n: 3, seg: 5 }); } return m; };

// ---------- entidades auxiliares ----------
const B = (k, d) => { Reg.bicho[k] = { time: 'chefe', w: .6, h: 1.4, hp: 40, dano: 0, vel: 0, def: 0, semSaque: 1, peso: 0, voa: 1, golpes: [], longe: 90,
  deLuta: 1, traco: 1, tMorte: .35, ...d }; };
// Ponto fraco preso a um osso: halo que chama o olho. e.cola() → [x,y,z]; e.mult multiplica o que o chefe sente
B('chefe_ponto', { nome: 'Ponto fraco', hp: 1e7, w: .8, h: 2.2,
  ia(e) { const L = kit.luta; if (!L || !e.cola) { e.fora = true; return; } const p = e.cola();
    if (p) { e.x = p[0]; e.z = p[2]; e.y = e.alto ? p[1] - e.h / 2 : L.y; e.py = p[1]; } },
  aoFerir(e, g, L) { if (!L || L.e.morto) return; e.hp = e.hpMax; const n = Math.round(g.dano * (e.mult || 1)); L.e.flash = 1; if (e.aoBater) e.aoBater(n, g);
    if (L.e.invul > 0 && !e.fura) return; const lim = L.fase < L.fases ? L.e.hpMax * (L.R.limiar || [.5])[L.fase - 1] : 0; L.e.hp = Math.max(lim, L.e.hp - n);
    if (L.e.hp <= 0) G_().ents.mata(L.e, g.de || G_().player); },
  desenha(e, R, cam, G) { const y = (e.py ?? e.y + 1) - cam[1], k = 1 + .16 * sen(G.t * 9), c = e.cor || [1, .75, .3];
    clarao(R, [e.x - cam[0], y, e.z - cam[2]], 1.5 * k * (e.tam || 1), c, 0, .8, 'mz_halo');
    clarao(R, [e.x - cam[0], y, e.z - cam[2]], .75 * k * (e.tam || 1), [1, .97, .85], G.t * 1.4, .9);
    if (!e.t0 || G.t - e.t0 > .7) { e.t0 = G.t; Fx.onda(e.x, e.py ?? e.y + 1, e.z,
    { raio: 2.2 * (e.tam || 1), dur: .6, cor: c, normal: [G.camDir[0], G.camDir[1], G.camDir[2]] }); } } });
const G_ = () => kit.G;
B('chefe_flor', { nome: 'Flor de seiva', w: .7, h: 1.9, hp: 60, elem: 'terra', fraco: { fogo: 1.8, gelo: 1.3 },
  morre(e) { kit.efe('petala', e.x, e.y + 1.4, e.z, { n: 2 }); kit.efe('folha', e.x, e.y + .7, e.z, { n: 1.2 }); e.aoMorrer && e.aoMorrer(e); },
  desenha(e, R, cam, G) { const q = e.morto ? 1 - e.morto / .35 : 1, s = Math.max(.02, cresce(e, .8) * q) * 1.15;
    kit.malhaEm(R, cam, { malha: 'cf_flor', x: e.x, y: e.y, z: e.z, yaw: G.t * .25 + e.ph, roll: sen(G.t * 1.6 + e.ph) * .05, esc: s,
    flash: e.flash > 0 ? [1, 1, 1, e.flash * .7] : null }); clarao(R, [e.x - cam[0], e.y + 1.75 * s - cam[1], e.z - cam[2]], .8 * s, [.4, 1, .6], 0, .55,
    'mz_halo'); brilhoLuz(G, e, 1.6, 5, [.3, .9, .5]); } });
B('chefe_cristal', { nome: 'Lasca de asa', w: .65, h: 2.0, hp: 1, elem: 'gelo', morre(e) { kit.efe('gelo', e.x, e.y + 1, e.z, { esc: 1.4 });
  e.aoMorrer && e.aoMorrer(e); },
  desenha(e, R, cam, G) { const q = e.morto ? 0 : 1, s = Math.max(.02, cresce(e, .25)) * q * (e.tam || .8); if (s < .03) return;
    kit.malhaEm(R, cam, { malha: 'cf_gelo', x: e.x, y: e.y, z: e.z, yaw: e.ph, esc: s, modo: 'cristal', cor: [.4, .75, 1, .25 + .15 * sen(G.t * 5)], alfa: 1,
    flash: e.flash > 0 ? [1, 1, 1, e.flash] : null }); clarao(R, [e.x - cam[0], e.y + 1.1 - cam[1], e.z - cam[2]], 1.1, [.3, .7, 1], 0, .5, 'mz_halo'); } });
B('chefe_valvula', { nome: 'Válvula de pressão', w: .75, h: 2.6, hp: 50, elem: 'fogo', ia(e) { const L = kit.luta; if (!L || !e.cola) { e.fora = true; return; }
  const p = e.cola(); if (p) { e.x = p[0]; e.py = p[1]; e.z = p[2]; e.y = L.y; e.yaw = p[3] || 0; } e.gi = (e.gi || 0) + e.flash * .4; },
  morre(e) { kit.efe('vapor', e.x, e.py, e.z, { n: 3, esc: 1.6 }); kit.efe('critico', e.x, e.py, e.z, { cor: [1, .8, .4] }); e.aoMorrer && e.aoMorrer(e); },
  desenha(e, R, cam, G) { if (e.morto) return; const p = .6 + .4 * sen(G.t * 14), v = .92;
    kit.malhaEm(R, cam, { malha: 'cf_valvula', x: e.x, y: e.py ?? e.y + 1, z: e.z, yaw: e.yaw, roll: (e.gi || 0) + G.t * .8, esc: v * 1.25 * cresce(e, .3),
    pal: [0, [1, .45 + .4 * p, .2 * p]], flash: e.flash > 0 ? [1, 1, 1, e.flash * .8] : null });
    clarao(R, [e.x - cam[0], (e.py ?? e.y + 1) - cam[1], e.z - cam[2]], 1.5 + .3 * p, [1, .5, .15], 0, .6, 'mz_halo');
    if (!e.t0 || G.t - e.t0 > .8) { e.t0 = G.t; Fx.onda(e.x, e.py ?? e.y + 1, e.z,
      { raio: 2.6, dur: .7, cor: [1, .65, .2], normal: [G.camDir[0], G.camDir[1], G.camDir[2]] }); }
    if (Math.random() < .10) kit.efe('vapor', e.x, e.py ?? e.y + 1, e.z, { n: .3, dir: [-sen(e.yaw), .3, -cos(e.yaw)], esc: .7 }); } });
B('chefe_bomba', { nome: 'Urna de pólvora', w: .5, h: 1.0, hp: 1e6, voa: 0, morre() {}, aoFerir(e, g, L) { e.hp = e.hpMax; e.aoBater && e.aoBater(e, g); },
  ia(e, dt, G) { e.passo && e.passo(e, dt, G); },
  desenha(e, R, cam, G) { if (e.morto) return; const a = e.pavio !== undefined, p = a ? 1 + .10 * sen(G.t * (12 + (4 - e.pavio) * 9)) : 1;
    kit.malhaEm(R, cam, { malha: 'cf_bomba', x: e.x, y: e.y, z: e.z, yaw: e.yaw, pitch: e.rola || 0, esc: 1.05 * p * cresce(e, .4),
    flash: a && sen(G.t * (12 + (4 - e.pavio) * 9)) > .4 ? [1, .5, .2, .55] : null });
    if (a) { if (Math.random() < .7) kit.efe('faisca', e.x + .16, e.y + 1.15, e.z, { n: .4, esc: .7 });
      clarao(R, [e.x - cam[0], e.y + 1.15 - cam[1], e.z - cam[2]], .8, [1, .7, .25], G.t * 6, .9); } } });
B('chefe_lanca', { nome: 'Lança cravada', w: .5, h: 2.6, hp: 1e6, intocavel: 1, elem: 'fogo', ia(e, dt) { e.vidaT = (e.vidaT ?? 14) - dt;
  if (e.vidaT <= 0) e.fora = true; },
  desenha(e, R, cam, G) { kit.malhaEm(R, cam, { malha: 'cf_lanca', x: e.x, y: e.y + .55, z: e.z, yaw: e.yaw, pitch: .16, esc: 1.05 });
    clarao(R, [e.x - cam[0], e.y + 1.2 - cam[1], e.z - cam[2]], 1.2, [1, .45, .12], 0, .5, 'mz_halo'); } });
B('chefe_bala', { nome: 'Obus engasgado', w: .7, h: 1.1, hp: 1e6, elem: 'fogo', aoFerir(e, g, L) { e.hp = e.hpMax; e.aoBater && e.aoBater(e, g); },
  ia(e, dt) { e.passo && e.passo(e, dt); }, desenha(e, R, cam, G) { if (e.oculta) return; const p = .5 + .5 * sen(G.t * 10);
  kit.malhaEm(R, cam, { malha: 'cf_bala', x: e.x, y: e.y + .5, z: e.z, yaw: G.t, esc: 1, flash: [1, .5, .15, p * .35] });
  if (Math.random() < .3) kit.efe('fumaca', e.x, e.y + 1, e.z, { n: .3, esc: .5 }); } });
})();

// ================================================= COLOSSO: suba pelos braços, acerte o núcleo =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo, noCone, COR } = kit, em = (...a) => kit.em(...a), PI2 = Math.PI * 2,
  hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
const G_ = () => kit.G;
// Feixe que risca o chão atrás do alvo. o: { origem(), vel, seg, dano, cor, larg, elem, r, sem (sem cobertura) }
kit.feixe = o => { const L = kit.luta, P = L.alvo(), O = o.origem(), d = hyp(P.x - O[0], P.z - O[2]) || 1, ini = o.ini ?? 3.2;
  const f = { ...o, t: 0, x: O[0] + (P.x - O[0]) / d * ini, z: O[2] + (P.z - O[2]) / d * ini, ac: 0, h: new Set(), tp: 0 }; L.feixes = L.feixes || [];
  L.feixes.push(f); return f; };
kit.feixesAnda = dt => { const L = kit.luta; if (!L || !L.feixes) return; const G = kit.G;
  for (const f of L.feixes) { f.t += dt; const P = L.alvo(), O = f.origem(), dx = P.x - f.x, dz = P.z - f.z, d = hyp(dx, dz) || 1,
  v = Math.min(f.vel * Math.min(1, .35 + f.t * .8), d / dt * .5); f.x += dx / d * v * dt; f.z += dz / d * v * dt;
    let y = L.y + .1, X = f.x, Z = f.z; const D = [X - O[0], y - O[1], Z - O[2]], l = hyp(...D),
      h = f.sem ? null : G.world.ray(O[0], O[1], O[2], D[0] / l, D[1] / l, D[2] / l, l - .4, true);
      if (h && h.t > 3) { X = O[0] + D[0] / l * h.t; y = O[1] + D[1] / l * h.t; Z = O[2] + D[2] / l * h.t;
      if ((f.q = (f.q || 0) + dt) > .55) { f.q = 0; kit.quebraEm(X, y - .5, Z, 1, 1, 4); } }
    Fx.feixe(O[0], O[1], O[2], X, y, Z, { id: f.id || 'feixe-chefe', cor: f.cor, larg: f.larg || .5, dur: .12 });
      if ((f.ac -= dt) <= 0) { f.ac = .07; kit.efe('faisca', X, y + .1, Z, { n: .8, cor: f.cor, esc: 1.2 });
      kit.efe('fumaca', X, y + .1, Z, { n: .3, esc: .6 }); } treme(dt * 1.6); Fx.luz(X, y + 1, Z, 9, f.cor.map(q => q * 1.6), .12);
    if ((f.tp += dt) > .28 && !h) { f.tp = 0; kit.poca({ x: X, z: Z, r: 1.35, dur: 3.4, tipo: 'fogo', dano: f.dano * .22, elem: f.elem, tick: .7,
      cor: f.pocaCor }); } if ((f.th = (f.th || 0) + dt) > .8 && f.h.size) { f.th = 0; f.h.clear(); }
      acerta(q => hyp(q.x - X, q.z - Z) < (f.r || 1.5) + q.w && q.y - y < 3, { dano: f.dano, elem: f.elem, ox: O[0], oz: O[2], emp: 10 }, f.h); }
      L.feixes = L.feixes.filter(f => f.t < f.seg && !f.fim); };
const NUC = [0, 5.75, -1.6], nucleo = e => kit.pt(e, 'nucleo', NUC);
const PASSOS = [['mao', [2.98, 1.2, -.05], 1.15, .95], ['ante', [2.88, 3.1, -.03], 1.15, 1.05], ['braco', [2.58, 5.5, 0], 1.2, 1.25],
  ['peito', [0, 6.7, .6], 2.6, 1.0]];
Reg.chefe.colosso = {
  reino: 'solaria', corpo: 12, nivel: 5, raio: 20.5, fases: 2, limiar: [.5], camZ: 1.75, passada: 3.2, giro: 1.9, pausa: 1.0, tombo: 8.5, rugido: 'nucleo',
    quebraPostura: 3.6, cor: [[.32, .95, .78], [1, .92, .6]],
  provoca: '...PEDRA... FICA.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { esmaga: 'Anotei! Quando ele ergue os dois braços, corra para o LADO dele. O tranco vem depois, e esse a gente pula.',
    pisao: 'Aquele pisão solta uma onda no chão. Conte até um e pule!',
    varrida: 'O giro dos braços só pega na frente. Nas costas dele é quase sossegado!',
      rocha: 'Longe demais ele vira arremessador. Chegue perto que ele esquece as pedras!',
      nucleo: 'O raio é mais lento que você correndo. Dê a volta, não fuja reto!',
    terremoto: 'No terremoto, não pare de andar. Quem para, espeta!',
      geral: 'Bata depois do golpe, não antes. Ele demora um tempão para tirar as mãos do chão!' },
  dicas: { inicio: 'Ele é lento! Espere o golpe cair, bata nas mãos presas e corra!', pule: 'Onda no chão! Pule por cima dela!',
    tombo: 'Ele ajoelhou! Bata no núcleo do peito, ou suba pelos braços: tem uma runa na nuca!', rocha: 'Pedregulho! Saia do círculo antes que ele encha.',
    feixe: 'O raio persegue você: corra em volta ou use as colunas!' },
  ataques: {
    esmaga: { min: 0, max: 8.5, cd: 2.6, peso: 3, ini(L, e, a) { const f = frente(a.yaw); a.p = [e.x + f[0] * 4.6, e.z + f[1] * 4.6];
      aviso.circulo(a.p[0], a.p[1], 4.3, a.prep); if ((L.v.es = (L.v.es || 0) + 1) % 2 === 0) a.rec += 1.9; },
      bate(L, e, a) { const [x, z] = a.p; acerta(noCirculo(x, z, 4.3), { dano: 28, elem: 'terra', ox: x, oz: z, emp: 10, sobe: 7 }, a.hits);
        batidaPedra(x, z, 1.5); kit.anel(x, z, 9, .75, { dano: 14, elem: 'terra', sobe: 5 }, { cor: [1, .75, .4] });
        if (a.rec > 2.4) { a.presa = 1; L.post += 10; } },
      sempre(L, e, a) { if (a.presa && a.saiu && Math.random() < .3) {
        const p = kit.pt(e, Math.random() < .5 ? 'maoD' : 'maoE', [Math.random() < .5 ? 2.9 : -2.9, .9, -.2]); kit.efe('poeira', p[0], p[1], p[2], { n: .5 });
        } } },
    varrida: { min: 0, max: 7.5, cd: 5, peso: 2, ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 7, 3.3, a.prep); },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 7, 3.3), { dano: 24, elem: 'terra', emp: 15, sobe: 5 }, a.hits);
      Fx.corte(e.x, L.y + 1.6, e.z, { yaw: a.yaw, raio: 6.8, arco: 3.4, larg: 2.2, cor: [.9, .95, 1], dur: .4 }); som('vento', { x: e.x, y: e.y + 2, z: e.z });
      treme(.4);
        for (let i = 0; i < 14; i++) { const q = a.yaw + rnd(-1.6, 1.6), f = frente(q);
          kit.efe('poeira', e.x + f[0] * 6, L.y, e.z + f[1] * 6, { n: .6, esc: 1.4 }); } } },
    pisao: { min: 0, max: 13, cd: 6, peso: 2, ini(L, e, a) { const f = frente(a.yaw); a.p = [e.x + f[0] * 1.8 + f[1] * -1, e.z + f[1] * 1.8 + f[0] * 1];
      aviso.circulo(a.p[0], a.p[1], 3, a.prep); kit.dica('pule'); },
      bate(L, e, a) { const [x, z] = a.p; acerta(noCirculo(x, z, 3), { dano: 22, elem: 'terra', ox: x, oz: z, sobe: 7 }, a.hits); batidaPedra(x, z, 1.1);
        kit.anel(x, z, 19, 1.7, { dano: 18, elem: 'terra', sobe: 6 }, { cor: [1, .85, .5] });
        if (L.fase > 1) em(.75, () => { kit.anel(x, z, 19, 1.7, { dano: 18, elem: 'terra', sobe: 6 }, { cor: [1, .5, .2] }); treme(.4); }, 1); } },
    rocha: { min: 9, max: 40, cd: 5, peso: 2.4, ini(L, e, a) {
      a.d = kit.peca({ malha: 'cf_rocha', x: e.x, y: L.y - 2, z: e.z, esc: 1.25, pal: [0, L.fase > 1 ? [1, .5, .15] : [.35, 1, .8]],
      passo(d) { const p = kit.pt(e, 'maoD', [3.0, -.3, -.3]), k = smooth(.12, .5, a.t / a.prep); d.x = lerp(d.x, p[0], k); d.y = lerp(d.y, p[1], k);
      d.z = lerp(d.z, p[2], k); d.yaw = L.t; } }); kit.dica('rocha'); },
      bate(L, e, a) { const P = L.alvo(), n = L.fase > 1 ? 3 : 1; a.d.fora = true;
        for (let i = 0; i < n; i++) { const T = 1.25 + i * .22, d = a.d, X = P.x + (P.vx || 0) * T * .55 + (i ? rnd(-5, 5) : 0),
        Z = P.z + (P.vz || 0) * T * .55 + (i ? rnd(-5, 5) : 0); aviso.circulo(X, Z, 2.9, T); L.atq && (L.atq.av.length = 0);
          kit.tiro({ ...kit.arco(d.x, d.y, d.z, X, L.y, Z, T, 20), r: 1, dano: 0, semDireto: 1, fura: 1, malha: 'cf_rocha', esc: i ? .8 : 1.25, gira: 4,
            pal: d.pal, bate(q) { acerta(noCirculo(q.x, q.z, 2.9), { dano: 24, elem: 'terra', ox: q.x, oz: q.z, sobe: 6 }); batidaPedra(q.x, q.z, 1.2);
            if (!i) entulho(q.x, q.z); } }); } som('vento', { x: e.x, y: e.y + 6, z: e.z }); }, corta(L, e, a) { if (a.d) a.d.fora = true; } },
    terremoto: { min: 0, max: 30, cd: 12, peso: 2, fase: 2, ini(L, e, a) {
      kit.chuva({ n: 10, dt: .2, r: 2.3, aviso: 1.15, segue: 2, esp: 10, firme: 1,
      cai(x, z) { acerta(noCirculo(x, z, 2.3), { dano: 22, elem: 'terra', ox: x, oz: z, sobe: 9, emp: 4 });
      kit.brota('cf_lasca', x, z, { esc: 1.05, vida: 2.2 }); kit.efe('terra', x, L.y + .3, z, { esc: .9 }); kit.efe('poeira', x, L.y + .2, z, { esc: 1 });
      treme(.28); som('pedra', { x, y: L.y, z, v: .8 }); } }); },
      bate(L, e) { batidaPedra(e.x, e.z, 1.6); treme(1); } },
    nucleo: { min: 5, max: 30, colado: 1, cd: 13, peso: 2.2, fase: 2, dur: 3.2, prep: 1.6, ini(L, e, a) { kit.dica('feixe'); a.mira = 1; },
      sempre(L, e, a) { if (a.feito) return; const O = nucleo(e), P = L.alvo();
      Fx.feixe(O[0], O[1], O[2], P.x, P.y + .3, P.z, { id: 'mira-chefe', cor: [1, .25, .1], larg: .05, dur: .1 }); a.yaw = rumo(e, P);
      if (Math.random() < .5) kit.efe('brasa', O[0], O[1], O[2], { n: .5 }); },
      bate(L, e, a) { kit.feixe({ origem: () => nucleo(e), vel: 6.4, seg: a.dur, dano: 26, cor: [1, .5, .16], larg: .62, elem: 'fogo' });
        som('feixe', { x: e.x, y: e.y + 4, z: e.z }); treme(.6); }, passo(L, e, a, dt) { const f = L.feixes && L.feixes[0];
        if (f) kit.vira(e, f.x, f.z, dt, 1.6); }, corta(L) { if (L.feixes) L.feixes.length = 0; } },
  },
  // Ajoelhado: núcleo no peito, runa na nuca e braços que viram escada
  aoTombar(L) { const e = L.e, G = G_(); kit.alvo('chefe_ponto', e.x, e.y, e.z,
    { cola: () => nucleo(e), mult: 1.75, w: 1.0, h: 4.2, cor: L.fase > 1 ? [1, .5, .15] : [.3, 1, .75] });
    kit.alvo('chefe_ponto', e.x, e.y, e.z, { cola: () => kit.pt(e, 'peito', [0, 7.55, .75]), mult: 2.6, w: .9, h: 1.8, alto: 1, runa: 1, cor: [1, .85, .3],
      aoBater() { L.v.runa = (L.v.runa || 0) + 1; if (L.v.runa === 1) { Fx.numero(e.x, e.y + 8, e.z, 'NA NUCA!', { cor: [1, .86, .36], tam: 1.4, vx: 0 });
      Bus.emit('proeza', 'nuca_colosso'); } } }); batidaPedra(e.x, e.z, 1.6); L.dTombo += 0; },
  noTombo(L, dt) { const e = L.e, P = G_().player; e.est = 'dorme'; e.y = L.y; if (L.te < 1.1 || L.dTombo - L.te < .15) return;
    if (L.dTombo - L.te < 1.3 && !L.v.sacode) { L.v.sacode = 1; if (P.y > L.y + 1.2) { kit.fala('Pip', 'Ele vai levantar, pula daí!', 1.6, { ja: 1 }); } }
    if (L.v.sacode) treme(dt * 1.2);
    // degraus: mão, antebraço, ombro e costas. O jogador assenta neles e salta mais alto de um para o outro
    let em_ = null; for (const [o, p, r, h] of PASSOS) for (const s of o === 'peito' ? [0] : [1, -1]) {
      const q = kit.pt(e, o + (s ? (s > 0 ? 'D' : 'E') : ''), [p[0] * (s || 1), p[1], p[2]]), d = hyp(P.x - q[0], P.z - q[2]);
      if (d < r + .25) { const topo = q[1] + h * .82 - Math.max(0, d - r * .6) * .5;
      if (P.vy <= .1 && P.y > topo - .9 && P.y < topo + .35 && (!em_ || topo > em_)) em_ = topo; if (d < r + .9 && P.y < topo) L.v.perto = kit.G.t; } }
    if (em_ !== null) { P.y = em_; P.vy = 0; P.was = P.ground = true; P.fall = 0; L.v.sobre = kit.G.t; } },
  aoLevantar(L) { const P = G_().player; for (const q of L.alvos) q.fora = true; L.alvos.length = 0; L.v.sacode = 0;
    if (P.y > L.y + 1.2 && L.v.sobre && kit.G.t - L.v.sobre < .6) { const f = frente(rumo(L.e, P)); P.vx = f[0] * 9; P.vz = f[1] * 9; P.vy = 7; P.was = false;
    } },
  // Fase 2: o sol da arena racha e os raios do piso acendem em rodízio
  cenario(L, dt) { kit.feixesAnda(dt); if (L.fase < 2) return; L.chao = L.chao || { a: [1, .25, .04], b: [1, .62, .18], k: 0 };
    L.chao.k = Math.min(1, L.chao.k + dt * .5); if (L.est !== 'luta') return; L.v.sol = (L.v.sol ?? 5) - dt;
    if (L.v.sol > 0 || (L.feixes && L.feixes.length)) return; L.v.sol = 11; const imp = L.v.par = 1 - (L.v.par || 0), n = 10;
    for (let i = imp; i < n; i += 2) { const y = i / n * PI2;
    Fx.circulo(L.x, L.y + .05, L.z, { tipo: 'aviso', raio: L.r, dur: 2.1, yaw: y, arco: PI2 / n, cor: [1, .55, .12] });
      em(2.1, () => { const f = frente(y); acerta(q => noCone(L.x, L.z, y, L.r, PI2 / n - .1, 3)(q) && hyp(q.x - L.x, q.z - L.z) > 1.2,
        { dano: 18, elem: 'luz', sobe: 7, emp: 3 }); for (let r = 3; r < L.r; r += 3.4) { const b = (r / L.r) * 1.6, g = frente(y + rnd(-.2, .2));
        Fx.coluna(L.x + g[0] * r, L.y, L.z + g[1] * r, { raio: .5 + b * .4, alt: 5, cor: [1, .7, .25], dur: .7, runas: false }); }
        if (i === imp) { treme(.6); som('explosao', { x: L.x + f[0] * 8, y: L.y, z: L.z + f[1] * 8, v: .8 }); } }, 1); } },
  ceu(L, s, k) { if (L.fase < 2) return; const q = k * Math.min(1, (L.chao ? L.chao.k : 0)); s.sun = s.sun.map((v, i) => v * lerp(1, [1.15, .74, .44][i], q));
    s.hor = s.hor.map((v, i) => lerp(v, [.95, .42, .12][i], q * .55)); if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.62, .30, .30][i], q * .4));
    s.amb = s.amb.map((v, i) => v * lerp(1, [1.02, .86, .82][i], q)); },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.3, a: L.p(4.6, 1.0, -7.5), b: L.p(2.6, 1.6, -6.4), oa: L.p(.6, 1.6, 0), ob: L.p(0, 3.2, 0), fov: [46, 42], ini(j) { if (j) return; e.est = 'dorme';
      som('pedra', { x: e.x, y, z: e.z }); }, passo(k, dt) { if (Math.random() < .35) { const a = rnd(0, PI2);
      kit.efe('poeira', e.x + cos(a) * 2.6, y, e.z + sen(a) * 2.6, { n: .5 }); } treme(dt * .5); } },
    { d: 2.0, a: L.p(1.2, 2.2, -8.5), b: L.p(-2.2, 1.4, -11.5), oa: L.p(0, 3.4, 0), ob: L.p(0, 6.2, 0), fov: [50, 56], ini(j) { e.est = 'parado';
      if (!j) { som('despertar', { x: e.x, y: y + 5, z: e.z }); Fx.onda(e.x, y + .1, e.z, { raio: 10, cor: L.R.cor[0] }); batidaPedra(e.x, e.z, 1.2); } } },
    { d: 2.9, a: L.p(-4, 2.0, -13), b: L.p(3.5, 3.4, -16.5), oa: L.p(0, 5.6, 0), fov: [54, 50], ini(j) { kit.ruge(e);
      if (!j) { kit.cartaz(3.4); kit.fala(e.def.nome, e.def.falas.inicio); } }, passo(k) { kit.rugeK(e, k); } }]; },
  virada(L) { const e = L.e; return [
    { d: 1.7, a: () => { const f = frente(e.yaw); return [e.x + f[0] * 7 - f[1] * 2.4, L.y + 2, e.z + f[1] * 7 + f[0] * 2.4]; }, oa: () => nucleo(e),
      fov: [44, 30], ini(j) { e.est = 'dorme'; if (!j) kit.fala(e.def.nome, e.def.falas.fase, 2.8, { ja: 1 }); }, passo(k) { const O = nucleo(e);
      if (Math.random() < .5) kit.efe('brasa', O[0], O[1], O[2], { n: 1.5 }); if (k > .7) e.est = 'parado'; } },
    { d: 2.6, a: () => { const f = frente(e.yaw - .5); return [e.x + f[0] * 15, L.y + 3, e.z + f[1] * 15]; }, b: () => { const f = frente(e.yaw + .4);
      return [e.x + f[0] * 17, L.y + 7, e.z + f[1] * 17]; }, oa: () => [e.x, L.y + 4.6, e.z], fov: [58, 52], ini(j) { kit.ruge(e); if (j) return;
      batidaPedra(e.x, e.z, 2); kit.efe('explosao', e.x, L.y + 5, e.z, { esc: 3, cor: [1, .5, .15] });
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI2; Fx.coluna(L.x + cos(a) * 13, L.y, L.z + sen(a) * 13,
      { raio: 1, alt: 11, cor: [1, .6, .2], dur: 1.6, runas: false }); } }, passo(k) { kit.rugeK(e, k); } }]; },
};
const batidaPedra = kit.batidaPedra = (x, z, s) => { const L = kit.luta; kit.efe('terra', x, L.y + .3, z, { esc: Math.min(1.1, .8 * s), n: 1.1 });
  kit.efe('explosao', x, L.y + .5, z, { esc: .5 * s, cor: [.9, .6, .35], n: .4 }); Fx.onda(x, L.y + .1, z, { raio: 5 * s, cor: [.62, .52, .40], dur: .45 });
  for (let i = 0; i < 9 * s; i++) { const a = rnd(0, PI2), b = kit.G.world.em(L.x, L.y - .5, L.z);
  if (i % 2) kit.efe('poeira', x + cos(a) * 2 * s, L.y, z + sen(a) * 2 * s, { esc: 1.05, n: .7 });
  if (b > 0) kit.caco(x + cos(a) * s, L.y + .4, z + sen(a) * s, cos(a) * rnd(2, 6), rnd(4, 9), sen(a) * rnd(2, 6), rnd(.15, .42), b, rnd(.8, 1.4)); }
  treme(.55 * s); som('impacto', { x, y: L.y, z, v: Math.min(1.2, .7 * s) }); };
// um pedregulho que cai vira cobertura
function entulho(x, z) { const L = kit.luta, P = kit.G.player; if (hyp(P.x - x, P.z - z) < 2.2) return;
  for (const [a, b, h] of [[0, 0, 2], [1, 0, 1], [0, 1, 1], [-1, 0, 1]]) for (let y = 0; y < h;
  y++) if (kit.G.world.get(Math.floor(x) + a, Math.floor(L.y) + y, Math.floor(z) + b) === 0) kit.bloco(Math.floor(x) + a, L.y + y, Math.floor(z) + b,
  h > 1 && y ? 'rocha_musgo' : 'cantaria_musgo'); }
kit.entulho = entulho;
// salto mais forte quando se está ao lado de um braço caído
Bus.on('pulou', () => { const L = kit.luta; if (L && L.k === 'colosso' && L.est === 'tombo' && L.v.perto && kit.G.t - L.v.perto < .15) kit.G.player.vy = 11.4;
  });
})();

// ================================================= ONI: apare a clava, não pise no fogo =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo, noCone, COR } = kit, em = (...a) => kit.em(...a), PI2 = Math.PI * 2,
  hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
const G_ = () => kit.G, PONTA = ['arma', [1.22, 1.45, -2.5]], fogo = (x, z, r, dur, o) => { const L = kit.luta;
  kit.poca({ x, z, r, dur, tipo: 'fogo', cor: L.fase > 1 ? 'azul' : undefined, dano: 9, elem: 'fogo', ...o }); };
const pancada = (x, z, r, L, a, dano) => { acerta(noCirculo(x, z, r), { dano, elem: 'fogo', ox: x, oz: z, emp: 9, sobe: 6 }, a && a.hits);
  kit.efe('explosao', x, L.y + .4, z, { esc: 1.1, cor: L.fase > 1 ? [.45, .7, 1] : [1, .6, .25] });
  kit.efe('fogo', x, L.y + .3, z, { n: 3, esc: 1.7, r: r * .5, cor: L.fase > 1 ? [.5, .8, 1.6] : undefined }); kit.batidaPedra(x, z, .9); };
const rastro = e => { if (!e.pose || !e.pose.W) return; Fx.rastro(e, kit.pt(e, 'arma', [1.22, 1.45, -.4]), kit.pt(e, ...PONTA),
  { cor: kit.luta && kit.luta.fase > 1 ? [.4, .7, 1.4] : [1.3, .55, .2], dur: .22 }); };
Reg.chefe.oni = {
  reino: 'hana', nivel: 10, raio: 20, fases: 2, limiar: [.5], camZ: 1.4, giro: 3.6, pausa: .7, tombo: 6, solido: 1, rugido: 'rugido', quebraPostura: 3,
    cor: [[1, .34, .12], [1, .82, .4]], pressa: 1.15, passada: 2.6,
  provoca: 'Hah! Volte quando os joelhos pararem de tremer!',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { clavada: 'A clava brilha dourado e SÓ ENTÃO desce. Bata nela nessa hora: três dessas e ele senta!',
    varrida: 'A varrida também dá para aparar! Estrela dourada, espadada. Simples. Mais ou menos.',
    investida: 'Ele corre reto e não sabe frear. Fique na frente de uma coluna e saia no último segundo!',
      salto: 'Quando ele pula, o círculo segue você até quase o fim. Esquive tarde, com Q!',
      inferno: 'Quando ele pula, o círculo segue você até quase o fim. Esquive tarde, com Q!',
    furia: 'No giro ele cansa! Afaste-se e volte correndo quando ele parar.', geral: 'Ele adora quem bate sem olhar. Espere a estrela, apare, e aí sim!' },
  dicas: { inicio: 'Estrela dourada na clava? Bata ou erga o escudo bem na hora: dá para aparar!', tombo: 'Ele caiu sentado! Agora é a sua vez, bate!',
    investida: 'Ele vai correr feito um touro! Faça ele bater numa coluna!', fogo: 'O chão está pegando fogo! Não fique parado aí!',
    aparo: 'Isso! Mais um desses e ele perde o equilíbrio!' },
  ataques: {
    clavada: { min: 0, max: 5.6, cd: 1.8, peso: 3, apara: 1, arma: PONTA, alcApara: 6.5, peso_: 40, ini(L, e, a) { const f = frente(a.yaw);
      a.p = [e.x + f[0] * 3.4, e.z + f[1] * 3.4]; aviso.circulo(a.p[0], a.p[1], 3.1, a.prep, { cor: COR.apara }); if (a.n) a.rec += .5;
      else if (L.fase > 1) a.rec *= .35; }, sempre(L, e, a) { if (a.t > a.prep * .8) rastro(e); },
      bate(L, e, a) { pancada(a.p[0], a.p[1], 3.1, L, a, 30); fogo(a.p[0], a.p[1], 2.4, L.fase > 1 ? 7 : 4); kit.dica('fogo'); },
        aoAparar() { kit.dica('aparo'); }, fim(L, e, a) { if (L.fase > 1 && (a.n || 0) < 1 && dist(e, L.alvo()) < 8) { L.combo = (a.n || 0) + 1;
        kit.ataca(Math.random() < .5 ? 'clavada' : 'varrida'); } } },
    varrida: { min: 0, max: 5.4, cd: 2.6, peso: 2.4, apara: 1, arma: PONTA, peso_: 40,
      ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 5.4, 4.0, a.prep, { cor: COR.apara }); }, sempre(L, e, a) { if (a.t > a.prep * .8) rastro(e); },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 5.4, 4.0), { dano: 26, emp: 14, sobe: 5 }, a.hits);
      Fx.corte(e.x, L.y + 1.7, e.z, { yaw: a.yaw, raio: 5.2, arco: 4.0, larg: 1.7, cor: L.fase > 1 ? [.4, .7, 1.4] : [1.3, .6, .25], dur: .32 });
      som('vento', { x: e.x, y: e.y + 2, z: e.z }); treme(.35);
        if (L.fase > 1) for (let i = -2; i <= 2; i++) { const f = frente(a.yaw + i * .55); fogo(e.x + f[0] * 5, e.z + f[1] * 5, 1.3, 4); } } },
    investida: { min: 7, max: 26, cd: 7, peso: 2.4, move: 1, dur: 1.05, prep: .95, ini(L, e, a) { kit.dica('investida');
      aviso.faixa(e.x, e.z, a.yaw, 21, 3.4, a.prep); }, bate(L, e) { som('rugido', { x: e.x, y: e.y + 3, z: e.z, v: .8 }); },
      passo(L, e, a) { const f = frente(a.yaw), v = 21; e.vx = f[0] * v; e.vz = f[1] * v; e.yaw = a.yaw;
        acerta(noCirculo(e.x + f[0] * 1.2, e.z + f[1] * 1.2, 1.9), { dano: 28, emp: 16, sobe: 7 }, a.hits); treme(.04); a.pf = (a.pf || 0) + 1;
        if (a.pf % 3 === 0) kit.efe('poeira', e.x, L.y, e.z, { esc: 1.5 }); if (L.fase > 1 && a.pf % 9 === 0) fogo(e.x, e.z, 1.5, 4.5);
        if ((e.wall || e.beira) && a.t > a.prep + .12) { a.hits.clear(); kit.quebraEm(e.x + f[0] * 1.8, L.y, e.z + f[1] * 1.8, 1.8, 4, 14);
          kit.batidaPedra(e.x + f[0] * 1.6, e.z + f[1] * 1.6, 1.4); kit.tomba(4.2, { texto: 'ATORDOADO!' }); } }, sai(L, e) { e.vx *= .2; e.vz *= .2; } },
    salto: { gn: 'inferno', colado: 1, min: 8, max: 30, cd: 6, peso: 2, move: 1, livre: 1, prep: .55, dur: .85, rec: .95,
      ini(L, e, a) { a.alv = { x: e.x, y: L.y, z: e.z }; a.av = []; a.dec = aviso.circulo(e.x, e.z, 3.7, a.prep + a.dur, { segue: a.alv }); a.x0 = e.x;
      a.z0 = e.z; },
      sempre(L, e, a, dt) { const P = L.alvo(), T = a.prep + a.dur, lim = a.t < T * .66;
        if (lim) { const k = 1 - Math.exp(-dt * 7); a.alv.x += (P.x - a.alv.x) * k; a.alv.z += (P.z - a.alv.z) * k;
        const d = hyp(a.alv.x - L.x, a.alv.z - L.z), m = L.r - 2; if (d > m) { a.alv.x = L.x + (a.alv.x - L.x) * m / d; a.alv.z = L.z + (a.alv.z - L.z) * m / d;
        } } if (a.t < a.prep || a.saiu) { if (a.saiu) { e.y = L.y; e.vy = 0; } return; } const k = clamp((a.t - a.prep) / a.dur, 0, 1);
        e.x = lerp(a.x0, a.alv.x, k); e.z = lerp(a.z0, a.alv.z, k); e.y = L.y + sen(k * Math.PI) * 6.5; e.was = k >= 1; kit.vira(e, a.alv.x, a.alv.z, dt, 9); },
      bate(L, e) { Fx.onda(e.x, L.y + .1, e.z, { raio: 4, cor: [1, .8, .5] }); som('vento', { x: e.x, y: e.y, z: e.z }); }, sai(L, e, a) { e.x = a.alv.x;
        e.z = a.alv.z; e.y = L.y; e.vy = 0; pancada(e.x, e.z, 3.7, L, a, 30); fogo(e.x, e.z, 3, 5);
        kit.anel(e.x, e.z, 13, 1.15, { dano: 15, elem: 'fogo', sobe: 5 }, { cor: L.fase > 1 ? [.5, .8, 1] : [1, .6, .25] }); treme(.8); },
        corta(L, e) { e.y = L.y; e.vy = 0; } },
    rugido: { min: 0, max: 8, cd: 11, peso: 1.2, ini(L, e, a) { aviso.circulo(e.x, e.z, 7.5, a.prep); },
      bate(L, e, a) { acerta(noCirculo(e.x, e.z, 7.5), { dano: 13, elem: 'fogo', emp: 24, sobe: 7 }, a.hits); som('rugido', { x: e.x, y: e.y + 3, z: e.z });
      Fx.onda(e.x, L.y + .2, e.z, { raio: 11, cor: [1, .55, .2], dur: .6 });
      for (let i = 0; i < 12; i++) { const q = i / 12 * PI2;
      kit.efe('fogo', e.x + cos(q) * 4, L.y + .3, e.z + sen(q) * 4, { n: 1, esc: 1.3, cor: L.fase > 1 ? [.5, .8, 1.6] : undefined }); } treme(.7);
      if (L.fase > 1) kit.capanga('lanterna_viva', 2, 9); } },
    furia: { min: 0, max: 9, cd: 9, peso: 2.4, fase: 2, move: 1, prep: 1.0, dur: 2.1, rec: 1.7, apara: 1, arma: PONTA, peso_: 55, ini(L, e, a) { a.volta = 0;
      aviso.circulo(e.x, e.z, 5, a.prep, { cor: COR.apara }); }, aoAparar() { kit.dica('aparo'); },
      passo(L, e, a, dt, k) { rastro(e); const P = L.alvo(), f = frente(rumo(e, P)); e.vx += (f[0] * 5 - e.vx) * dt * 4; e.vz += (f[1] * 5 - e.vz) * dt * 4;
        const n = Math.floor(k * 3.99); if (n !== a.volta) { a.volta = n; a.hits.clear();
        Fx.corte(e.x, L.y + 1.6, e.z, { yaw: e.yaw, raio: 5, arco: 6.1, larg: 1.6, cor: [.4, .7, 1.4], dur: .4 }); treme(.3);
        som('vento', { x: e.x, y: e.y + 2, z: e.z }); } acerta(noCirculo(e.x, e.z, 4.7), { dano: 17, elem: 'fogo', emp: 12, sobe: 5 }, a.hits); } },
    inferno: { min: 0, max: 40, cd: 13, peso: 2, fase: 2, prep: 1.3, dur: 1.4, ini(L, e, a) { kit.dica('fogo'); aviso.circulo(e.x, e.z, 3.4, a.prep); },
      bate(L, e, a) { pancada(e.x, e.z, 3.4, L, a, 24); kit.chuva({ n: 13, dt: .17, r: 2.1, aviso: 1.1, segue: 3, firme: 1, cor: [.35, .55, 1],
      cai(x, z) { acerta(noCirculo(x, z, 2.1), { dano: 22, elem: 'fogo', ox: x, oz: z, sobe: 7 });
      Fx.coluna(x, L.y, z, { raio: .9, alt: 7, cor: [.4, .7, 1], dur: .7, runas: false }); kit.efe('explosao', x, L.y + .3, z, { esc: .9, cor: [.5, .75, 1] });
      fogo(x, z, 1.8, 5.5); treme(.2); } }); } },
  },
  noTombo(L, dt) { const e = L.e; e.est = 'dorme'; e.vx = e.vz = 0; G_().ents.fisica(e, dt, false); }, aoTombar(L) { kit.batidaPedra(L.e.x, L.e.z, 1); },
  // Fase 2: chamas azuis e um anel de fogo que aperta e afrouxa, como quem respira
  cenario(L, dt) { if (L.fase < 2 || L.est === 'queda') return;
    const q = L.v.borda || (L.v.borda = kit.poca({ x: L.x, z: L.z, r: L.r + 1.2, r0: L.r - .4, dur: 1e9, tipo: 'fogo', cor: 'azul', dano: 10, tick: .6,
    elem: 'fogo', emp: -9 })); q.r0 = L.r - .4 - (1 - cos(L.t * .42)) * 1.9; if (!L.perigos.includes(q)) L.perigos.push(q);
    if (Math.random() < dt * 26) { const a = rnd(0, PI2), r = rnd(q.r0 + .4, L.r + .6);
      kit.efe('fogo', L.x + cos(a) * r, L.y + .1, L.z + sen(a) * r, { n: .5, esc: rnd(1.4, 2.4), r: .5, cor: [.5, .8, 1.6] }); } },
  ceu(L, s, k) { const q = k * (L.fase > 1 ? 1 : .0); if (!q) return; s.sun = s.sun.map((v, i) => v * lerp(1, [.55, .42, .62][i], q));
    s.hor = s.hor.map((v, i) => lerp(v, [.16, .10, .42][i], q * .8)); if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.10, .06, .30][i], q * .8));
    s.zen = s.zen.map((v, i) => lerp(v, [.02, .015, .10][i], q * .8)); s.amb = s.amb.map((v, i) => v * lerp(1, [.55, .62, .95][i], q)); },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.2, a: L.p(-2.4, 1.3, -5.6), b: L.p(-1.2, 1.7, -5.0), oa: L.p(0, 1.2, 0), ob: L.p(0, 2.2, 0), fov: [48, 40], ini(j) { if (j) return; e.est = 'dorme';
      som('taiko', { x: e.x, y, z: e.z }); }, passo(k, dt) { L.v.tb = (L.v.tb || 0) - dt;
      if (L.v.tb < 0) { L.v.tb = .55; treme(.3); som('taiko', { x: e.x, y, z: e.z, v: .6 + k * .5 });
      Fx.onda(e.x, y + .1, e.z, { raio: 4 + k * 6, cor: [1, .5, .2], dur: .5 }); } } },
    { d: 1.7, a: L.p(1.8, .7, -6.5), b: L.p(2.6, 1.0, -8), oa: L.p(0, 2.4, 0), ob: L.p(0, 3.4, 0), fov: [56, 60], ini(j) { e.est = 'parado';
      if (!j) { kit.batidaPedra(e.x, e.z, 1.2); kit.efe('petala', e.x, y + 3, e.z, { n: 3, cor: [1, .4, .2] }); } } },
    { d: 2.7, a: L.p(-2.5, 1.6, -9), b: L.p(2.4, 2.6, -11.5), oa: L.p(0, 3.2, 0), fov: [52, 48], ini(j) { kit.ruge(e);
      if (!j) { kit.cartaz(3.2); kit.fala(e.def.nome, e.def.falas.inicio); } }, passo(k) { kit.rugeK(e, k);
      if (k > .3 && Math.random() < .5) { const a = rnd(0, PI2); kit.efe('fogo', e.x + cos(a) * 3, y + .2, e.z + sen(a) * 3, { n: 1, esc: 1.6 }); } } }]; },
};

// ================================================= RAINHA ESPINHO: corte as flores que a curam, fuja das raízes =================================================
const flores = L => L.alvos.filter(q => q.tipo === 'chefe_flor' && !q.morto);
function brotaFlores(L, n) { const a0 = rnd(0, PI2), e = L.e; L.v.cura = 0;
  for (let i = 0; i < n; i++) { const a = a0 + i / n * PI2, r = rnd(11, 15), x = L.x + cos(a) * r, z = L.z + sen(a) * r; kit.quebraEm(x, L.y, z, 1.1, 3, 12);
  kit.alvo('chefe_flor', x, L.y, z, { hpMax: Math.round(e.hpMax * .034), aoMorrer() { L.post += 14; L.tPost = 0;
  if (!flores(L).length && kit.luta === L && L.est === 'luta') { kit.fala(e.def.nome, 'Não... as minhas mudas!', 2);
  kit.em(.2, () => kit.tomba(6.5, { texto: 'MURCHOU!' }), 1); } } });
    kit.efe('petala', x, L.y + 1, z, { n: 1.5 }); Fx.onda(x, L.y + .1, z, { raio: 3, cor: [.4, 1, .6] }); } som('flor', { x: e.x, y: e.y + 2, z: e.z });
      kit.dica('flores'); }
const espinhos = (x, z, o) => { const L = kit.luta; kit.brota('cf_espinho', x, z, { esc: 1, vida: 1.5, ...o });
  kit.efe('folha', x, L.y + .4, z, { n: 1, esc: 1.1 }); kit.efe('terra', x, L.y + .2, z, { n: .6 }); som('raiz', { x, y: L.y, z, v: .7 }); };
Reg.chefe.rainha_espinho = {
  reino: 'sylva', nivel: 14, raio: 21, fases: 2, limiar: [.5], camZ: 1.45, giro: 2.4, pausa: .7, tombo: 6.5, rugido: 'jardim', quebraPostura: 3,
    cor: [[.95, .25, .5], [.7, 1, .7]], pressa: 1.12,
  provoca: 'Vire adubo com dignidade.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { chicote: 'O chicote dela dá para aparar! Estrela dourada, golpe na hora.',
    raizes: 'As raízes procuram quem está parado. Ande sempre, nem que seja em círculo!',
    esmaga: 'Quando ela se encolhe, vem espinho para todo lado. Dois passos largos para trás!',
    muralha: 'Os espinhos vêm em corredores. Fique ENTRE eles!', petalas: 'As pétalas giram rente ao chão. É pular corda, só que a corda corta!',
      jardim: 'Na chuva de sementes, corra para onde a última já caiu.',
    geral: 'Se nascerem flores verdes, largue tudo e corte. Cada uma está devolvendo vida para ela!' },
  dicas: { inicio: 'As vinhas da frente chicoteiam: na estrela dourada dá para cortar de volta!', tombo: 'Ela murchou! Bate agora, enquanto está fechada!',
    flores: 'Aquelas flores estão curando ela! Corte todas!', vinha: 'Te pegaram! Aperte Espaço ou bata sem parar para se soltar!',
    raizes: 'Raízes embaixo de você! Continue andando!', petalas: 'As lâminas de pétala giram: pule quando passarem!' },
  ataques: {
    chicote: { min: 0, max: 6.8, cd: 1.6, peso: 3, apara: 1, alcApara: 7.5, peso_: 34, arma: ['v0d', [2.6, 5, -1.9]],
      ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 6.8, 2.5, a.prep, { cor: COR.apara }); if (L.fase > 1 && !a.n) a.rec *= .3; },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 6.8, 2.5), { dano: 24, elem: 'terra', emp: 9 }, a.hits);
      for (const s of [1, -1]) Fx.corte(e.x, L.y + 1.3, e.z, { yaw: a.yaw, giro: s * .35, sentido: s, raio: 6.3, arco: 2.6, larg: 1.1, cor: [.7, 1.1, .5],
      dur: .3 }); const f = frente(a.yaw); kit.efe('folha', e.x + f[0] * 5, L.y + .6, e.z + f[1] * 5, { n: 2 }); treme(.35);
      som('chicote', { x: e.x, y: e.y + 2, z: e.z }); },
      fim(L, e, a) { if (L.fase > 1 && (a.n || 0) < 1 && dist(e, L.alvo()) < 8.5) { L.combo = 1; kit.ataca('chicote'); } } },
    lancas: { min: 5, max: 40, cd: 3.4, peso: 2.4, bate(L, e, a) { const vez = L.fase > 1 ? 3 : 2;
      for (let v = 0; v < vez; v++) em(v * .3, () => { const P = L.alvo(), o = [e.x, e.y + 3.2, e.z], y0 = rumo(e, P), d = dist(e, P);
      for (let i = -2; i <= 2; i++) { const f = frente(y0 + i * .17 + (v % 2 ? .085 : 0)), V = 21, T = d / V;
      kit.tiro({ x: o[0] + f[0] * 1.6, y: o[1], z: o[2] + f[1] * 1.6, vx: f[0] * V, vz: f[1] * V, vy: (P.y + .9 - o[1]) / Math.max(.3, T), r: .3, dano: 16,
      elem: 'terra', vida: 2.4, malha: 'cf_espinho', esc: .32, yaw: y0 + i * .17, fx(q) { q.pitch = -1.45;
      if (Math.random() < .4) kit.efe('petala', q.x, q.y, q.z, { n: .12 }); }, bate(q) { kit.efe('folha', q.x, q.y, q.z, { n: .7 }); } }); }
      som('chicote', { x: e.x, y: e.y + 3, z: e.z, p: 1.5 }); }); } },
    raizes: { min: 0, max: 40, cd: 7, peso: 2.4, ini(L, e, a) { kit.dica('raizes');
      kit.chuva({ n: L.fase > 1 ? 7 : 5, dt: .42, r: 1.7, aviso: .95, segue: 1, firme: 1, cor: [1, .25, .45],
      cai(x, z) { if (acerta(noCirculo(x, z, 1.7), { dano: 18, elem: 'terra', ox: x, oz: z, emp: 0, sobe: 0, efeito: 'prende', seg: 2.2 })) L.v.pegou = L.t;
      espinhos(x, z, { esc: .8 }); treme(.15); } }); } },
    esmaga: { min: 0, max: 6, cd: 6, peso: 2, ini(L, e, a) { aviso.circulo(e.x, e.z, 6, a.prep); },
      bate(L, e, a) { acerta(noCirculo(e.x, e.z, 6), { dano: 28, elem: 'terra', emp: 16, sobe: 8 }, a.hits);
      for (let i = 0; i < 9; i++) { const q = i / 9 * PI2; espinhos(e.x + cos(q) * 4.6, e.z + sen(q) * 4.6, { esc: .9 }); } kit.batidaPedra(e.x, e.z, 1.2);
      if (L.fase > 1) kit.anel(e.x, e.z, 16, 1.4, { dano: 15, elem: 'terra', sobe: 5 }, { cor: [1, .4, .7] }); } },
    muralha: { gn: 'raizes', min: 7, max: 40, cd: 8, peso: 2, prep: 1.15, ini(L, e, a) { const n = L.fase > 1 ? 5 : 3; a.f = [];
      for (let i = 0; i < n; i++) { const y = a.yaw + (i - (n - 1) / 2) * .42; a.f.push(y); aviso.faixa(e.x, e.z, y, 21, 2.3, a.prep); } },
      bate(L, e, a) { const x0 = e.x, z0 = e.z; for (const y of a.f) { const f = frente(y), h = new Set();
      for (let d = 2.2; d < 21; d += 1.9) em(d * .022, () => { const x = x0 + f[0] * d, z = z0 + f[1] * d; if (hyp(x - L.x, z - L.z) > L.r) return;
      espinhos(x, z, { esc: .75, vida: 1.1 }); acerta(noCirculo(x, z, 1.25), { dano: 22, elem: 'terra', sobe: 7, emp: 4 }, h); }, 1); } treme(.5); } },
    petalas: { min: 0, max: 30, cd: 12, peso: 2.6, fase: 2, prep: 1.2, dur: 4.2, rec: 1.4, ini(L, e, a) { kit.dica('petalas'); a.g = rnd(0, PI2);
      a.s = Math.random() < .5 ? 1 : -1; for (let i = 0; i < 4; i++) aviso.faixa(e.x, e.z, a.g + i * PI2 / 4, 17, 1.3, a.prep, { cor: [1, .35, .6] }); },
      passo(L, e, a, dt, k) { a.g += a.s * dt * (.75 + k * .55); e.est = 'conjura'; if (a.t % .6 < dt) a.hits.clear();
        for (let i = 0; i < 4; i++) { const y = a.g + i * PI2 / 4, f = frente(y);
        Fx.feixe(e.x + f[0] * 1.6, L.y + .45, e.z + f[1] * 1.6, e.x + f[0] * 17, L.y + .45, e.z + f[1] * 17,
        { id: 'petala' + i, cor: [1, .4, .72], larg: .17, dur: .12 });
        if (Math.random() < .6) { const d = rnd(2, 17); kit.efe('petala', e.x + f[0] * d, L.y + .5, e.z + f[1] * d, { n: .3, cor: [1, .55, .8] }); }
          acerta(q => { const dx = q.x - e.x, dz = q.z - e.z, al = dx * f[0] + dz * f[1], la = Math.abs(dx * f[1] - dz * f[0]);
            return al > 1 && al < 17 && la < .35 + q.w && q.y - L.y < .75; }, { dano: 17, elem: 'vento', emp: 5, sobe: 5 }, a.hits); } } },
    jardim: { min: 0, max: 40, cd: 14, peso: 2, fase: 2, bate(L, e, a) {
      kit.chuva({ n: 12, dt: .2, r: 2.1, aviso: 1.15, segue: 3, firme: 1, cor: [.8, .25, 1],
      cai(x, z, i) { acerta(noCirculo(x, z, 2.1), { dano: 22, elem: 'sombra', ox: x, oz: z, sobe: 7 }); espinhos(x, z);
      kit.poca({ x, z, r: 2, dur: 6.5, tipo: 'esporos', dano: 7, elem: 'veneno', tick: .7 }); treme(.18); } }); kit.capanga('gosma', 2, 13); } },
  },
  // 8% de vida por leva de flores: cada uma cura enquanto estiver de pé
  cenario(L, dt) { const e = L.e, G = G_(); if (L.est !== 'luta' && L.est !== 'tombo') return; const m = [.78, .40, .20]; L.v.leva = L.v.leva || 0;
    if (L.v.leva < m.length && e.hp < e.hpMax * m[L.v.leva] && !flores(L).length && L.est === 'luta') { L.v.leva++; brotaFlores(L, L.v.leva === 1 ? 2 : 3); }
    const F = flores(L); for (const f of F) { const o = kit.pt(e, 'peito', [0, 3.6, 0]);
      Fx.feixe(f.x, f.y + 1.9, f.z, o[0], o[1], o[2], { id: 'seiva' + f.id, cor: [.35, 1, .5], larg: .07, dur: .12 });
      if (L.v.cura < e.hpMax * .12) { const c = e.hpMax * .0085 * dt; L.v.cura += c; const teto = L.fase === 1 ? e.hpMax : e.hpMax * .5;
      e.hp = Math.min(teto, e.hp + c); } }
    if (F.length && Math.random() < dt * 2) kit.efe('cura', e.x, e.y + 1, e.z, { n: .5 }); },
  virada(L) { const e = L.e; if (typeof Clima !== 'undefined') { L.mudouClima = 1; Clima.muda('esporos', 3); } const y = e.yaw;
    return [{ d: 2.9, a: () => { const f = frente(y + .6); return [e.x + f[0] * 7, L.y + 1.4, e.z + f[1] * 7]; }, b: () => { const f = frente(y - .3);
    return [e.x + f[0] * 9.5, L.y + 4.4, e.z + f[1] * 9.5]; }, oa: () => [e.x, e.y + 3.2, e.z], fov: [52, 46], ini(j) { kit.ruge(e); if (j) return;
    kit.fala(e.def.nome, e.def.falas.fase, 3, { ja: 1 }); for (let i = 0; i < 14; i++) { const a = i / 14 * PI2;
    em(i * .06, () => espinhos(L.x + cos(a) * 17, L.z + sen(a) * 17, { esc: 1.5, vida: 2.4 }), 1); } }, passo(k) { kit.rugeK(e, k);
    if (Math.random() < .5) kit.efe('petala', e.x, e.y + 3, e.z, { n: 1.2, cor: [.85, .5, 1] }); } }]; },
  ceu(L, s, k) { const q = L.fase > 1 ? k : 0; if (!q) return; s.sun = s.sun.map((v, i) => v * lerp(1, [.42, .36, .62][i], q));
    s.hor = s.hor.map((v, i) => lerp(v, [.34, .10, .42][i], q * .75)); if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.16, .06, .34][i], q * .8));
    s.zen = s.zen.map((v, i) => lerp(v, [.04, .02, .14][i], q * .8)); s.amb = s.amb.map((v, i) => v * lerp(1, [.72, .60, 1.0][i], q));
    s.neblina = (s.neblina || 1) * lerp(1, 1.5, q); },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.3, a: L.p(3.2, .7, -5), b: L.p(2.0, 1.6, -5.4), oa: L.p(0, .8, 0), ob: L.p(0, 2.0, 0), fov: [46, 42], ini(j) { if (j) return; e.est = 'dorme';
      som('flor', { x: e.x, y, z: e.z }); }, passo(k) { if (Math.random() < .4) { const a = rnd(0, PI2), r = rnd(1.5, 5);
      kit.efe('petala', e.x + cos(a) * r, y + .4, e.z + sen(a) * r, { n: .3 }); } } },
    { d: 2.0, a: L.p(-1.5, 2.2, -6.5), b: L.p(-2.6, 3.2, -8.5), oa: L.p(0, 2.2, 0), ob: L.p(0, 3.8, 0), fov: [48, 52], ini(j) { e.est = 'parado';
      if (!j) for (let i = 0; i < 10; i++) { const a = i / 10 * PI2; em(i * .07, () => espinhos(e.x + cos(a) * 5, e.z + sen(a) * 5, { esc: .9, vida: 2.2 }), 1);
      } } },
    { d: 2.8, a: L.p(3, 1.6, -9.5), b: L.p(-2.6, 2.4, -11), oa: L.p(0, 3.2, 0), fov: [50, 46], ini(j) { kit.ruge(e);
      if (!j) { kit.cartaz(3.2); kit.fala(e.def.nome, e.def.falas.inicio); } }, passo(k) { kit.rugeK(e, k);
      if (Math.random() < .35) kit.efe('petala', e.x, e.y + 4, e.z, { n: .8 }); } }]; },
};
})();

// ================================================= SKALDRUN: quebre as asas de cristal e ele cai =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo, noCone, naFaixa, COR } = kit, em = (...a) => kit.em(...a),
  PI2 = Math.PI * 2, hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
const G_ = () => kit.G, BOCA = ['cabeca', [0, 5.35, -5.9]], boca = e => kit.pt(e, ...BOCA), gelo = (x, z, r, dur) => kit.poca({ x, z, r, dur, tipo: 'gelo' });
const asaPt = (e, s) => kit.pt(e, 'a3' + (s > 0 ? 'D' : 'E'), [6.6 * s, 5.4, -.2]), temAsa = L => L.v.asas && L.v.asas.some(q => q > 0);
// Lascas que caem viram munição: bata nelas e elas voam até a asa
function lasca(x, z, tam) { const L = kit.luta; if (hyp(x - L.x, z - L.z) > L.r - 1) return;
  const viv = L.alvos.filter(q => q.tipo === 'chefe_cristal' && !q.morto); if (viv.length > 5) viv[0].fora = true;
  kit.alvo('chefe_cristal', x, L.y, z, { tam: tam || .8, aoMorrer(c) { const e = L.e; if (kit.luta !== L || e.morto) return;
    const s = L.v.asas && L.v.asas[0] >= L.v.asas[1] ? 0 : 1; som('cristal', { x: c.x, y: c.y + 1, z: c.z }); kit.dica('lasca');
      kit.tiro({ x: c.x, y: c.y + 1.2, z: c.z, vx: 0, vy: 16, vz: 0, r: .4, dano: 0, amigo: 1, fura: 1, vida: 2.6, malha: 'cf_gelo', esc: .45, gira: 9,
        guia(d, dt) { const p = L.e.ar ? asaPt(L.e, s ? -1 : 1) : [L.e.x, L.e.y + 3, L.e.z], q = [p[0] - d.x, p[1] - d.y, p[2] - d.z], l = hyp(...q) || 1,
        v = 24 + d.t * 20, k = 1 - Math.exp(-dt * (2 + d.t * 9)); d.vx += (q[0] / l * v - d.vx) * k; d.vy += (q[1] / l * v - d.vy) * k;
        d.vz += (q[2] / l * v - d.vz) * k; if (l < 1.8) { d.fora = true; fereAsa(L, s, 1, p); } },
        fx(d) { kit.efe('luz', d.x, d.y, d.z, { n: .4, cor: [.5, .85, 1], esc: .6 }); } }); } }); }
function fereAsa(L, s, n, p) { const e = L.e, G = G_(); kit.efe('gelo', p[0], p[1], p[2], { esc: 1.8, n: 1.6 }); treme(.3);
  som('vidro', { x: p[0], y: p[1], z: p[2], v: 1 }); const dn = Math.round(e.hpMax * .018), lim = L.fase < L.fases ? e.hpMax * L.R.limiar[L.fase - 1] : 1;
  e.hp = Math.max(lim, e.hp - dn); e.flash = 1; Fx.numero(p[0], p[1] + 1, p[2], dn, { cor: [.6, .9, 1], tam: 1.2 });
  if (!L.v.asas || !e.ar) { L.post += 8; return; } L.v.asas[s] = Math.max(0, L.v.asas[s] - n);
    if (L.v.asas[s] === 0 && !L.v['q' + s]) { L.v['q' + s] = 1; Fx.numero(p[0], p[1] + 2, p[2], 'ASA QUEBRADA!', { cor: [.6, .9, 1], tam: 1.3, vx: 0 });
    kit.efe('explosao', p[0], p[1], p[2], { esc: 2, cor: [.5, .85, 1] }); } if (!temAsa(L)) despenca(L); }
function despenca(L) { const e = L.e; if (!e.ar || L.v.modo === 'cai') return; kit.corta(); L.v.modo = 'cai'; L.v.vy = 2; e.est = 'conjura'; e.gn = 'cauda';
  kit.lento(.2, .4); som('rugido', { x: e.x, y: e.y, z: e.z, v: 1.2 }); kit.dica('tombo'); }
function decola(L) { const e = L.e; L.v.modo = 'sobe'; L.v.tm = 0; e.ar = 1; e.voa = true; e.est = 'voa'; L.v.asas = [3, 3]; L.v.q0 = L.v.q1 = 0;
  for (const s of [1, -1]) kit.alvo('chefe_ponto', e.x, e.y, e.z,
  { cola: () => L.v.asas && L.v.asas[s > 0 ? 0 : 1] > 0 && e.ar ? asaPt(e, s) : [e.x, L.y - 40, e.z], alto: 1, w: 1.5, h: 2.6, tam: 1.3, mult: .6, semAlvo: 1,
  asa: s, cor: [.45, .8, 1], aoBater(n) { L.v['d' + s] = (L.v['d' + s] || 0) + n; const lim = e.hpMax * .012;
  while (L.v['d' + s] > lim) { L.v['d' + s] -= lim; fereAsa(L, s > 0 ? 0 : 1, 1, asaPt(e, s)); if (!e.ar) break; } } });
  Fx.onda(e.x, L.y + .1, e.z, { raio: 12, cor: [.8, .95, 1], dur: .7 }); treme(.6); som('asas', { x: e.x, y: e.y, z: e.z });
    acerta(noCirculo(e.x, e.z, 8), { dano: 4, emp: 18, sobe: 6 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI2; kit.efe('neve', e.x + cos(a) * 4, L.y + .4, e.z + sen(a) * 4, { n: 1.4 }); } kit.dica('asas'); }
function pousa(L, forte) { const e = L.e; e.ar = 0; e.voa = false; e.y = L.y; e.pitch = 0; L.v.modo = 'chao'; L.v.tm = 0; e.vy = 0; L.v.asas = null;
  for (const a of L.alvos) if (a.asa) a.fora = true; Fx.onda(e.x, L.y + .1, e.z, { raio: 9, cor: [.8, .95, 1] }); treme(forte ? 1.1 : .6);
  kit.efe('gelo', e.x, L.y + .6, e.z, { n: 3, esc: 1.8 }); som('impacto', { x: e.x, y: L.y, z: e.z }); }
const soproFx = (o, d, forca) => { for (let i = 0; i < 2; i++) { const v = rnd(13, 18) * forca;
  Fx.parte({ x: o[0], y: o[1], z: o[2], vx: d[0] * v + rnd(-2.4, 2.4), vy: d[1] * v + rnd(-1.4, 1.4), vz: d[2] * v + rnd(-2.4, 2.4), vida: rnd(.5, .95),
  tam: .5, tam2: rnd(1.8, 3), cel: 'fumaca' + rndi(0, 3), cor: [.78, .92, 1], cor2: [.5, .8, 1], soma: .25, alfa: .55, giro: rnd(0, 6), vgiro: rnd(-2, 2),
  arrasto: .7 }); } kit.efe('neve', o[0], o[1], o[2], { n: .3, dir: d }); };
Reg.chefe.skaldrun = {
  reino: 'nivea', corpo: 13, alto: 8.5, nivel: 19, raio: 24, fases: 2, limiar: [.5], camZ: 1.8, giro: 2.2, pausa: .7, tombo: 8, rugido: 'prisao',
    quebraPostura: 2.6, cor: [[.36, .72, 1], [.88, .97, 1]], pressa: 1.12, passada: 3.4,
  provoca: 'O frio espera. Ele sempre espera.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { sopro: 'O sopro varre de um lado para o outro. Atravesse por baixo do pescoço dele!', garra: 'As garras vêm em dupla. A segunda sai mais rápido!',
    cauda: 'A cauda vem rente ao chão: pule!', prisao: 'Os três círculos azuis prendem. Saia de um sem entrar no outro!',
    rasante: 'No rasante, saia para o LADO da faixa. Para trás não adianta, ele voa mais que a gente.',
      lancas: 'Cada lança que cai deixa uma lasca. Bata nela e ela vai morder a asa dele!',
      nevasca: 'Na nevasca não dá para ficar parado, nem para correr em gelo. Passinhos!',
    geral: 'As asas são de cristal. Sem asa, ele é só um lagarto muito, muito bravo.' },
  dicas: { inicio: 'As asas são de cristal! Sem elas ele não voa!', asas: 'Ele subiu! Atire nas asas, ou bata nas lascas de gelo: elas voam até ele!',
    lasca: 'Isso! A lasca foi direto na asa!', tombo: 'Ele despencou! Bate, bate, bate!', gelo: 'Você congelou! Aperte Espaço sem parar!',
    chao: 'O chão virou gelo: escorrega! Freie antes!', pule: 'A cauda vem rente ao chão: pule!' },
  ataques: {
    sopro: { min: 3, max: 15, cd: 5, peso: 2.4, dur: 1.9, ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 16, 1.5, a.prep); a.s = Math.random() < .5 ? 1 : -1; },
      bate(L, e) { som('sopro', { x: e.x, y: e.y + 4, z: e.z }); }, passo(L, e, a, dt, k) { const o = boca(e), y = a.yaw + sen((k - .5) * Math.PI * a.s) * .55,
      f = frente(y); e.yaw += angDif(y, e.yaw) * .1; soproFx(o, [f[0], -.32, f[1]], 1); if (a.t % .45 < dt) a.hits.clear();
      acerta(q => noCone(e.x, e.z, y, 16, .62)(q) && G_().world.livre(o[0], o[1], o[2], q.x, q.y + 1, q.z),
      { dano: 13, elem: 'gelo', emp: 4, sobe: 2, efeito: a.t > a.prep + .9 && !a.cg ? (a.cg = 1, 'congela') : null, seg: 1.8 }, a.hits);
        if ((a.pg = (a.pg || 0) - dt) < 0) { a.pg = .22; const d = rnd(4, 15); gelo(e.x + f[0] * d, e.z + f[1] * d, rnd(1.8, 2.8), 9); kit.dica('chao'); } } },
    garra: { min: 0, max: 6.2, cd: 1.8, peso: 3, ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 6.4, 2.4, a.prep); if (L.fase > 1 && !a.n) a.rec *= .35; },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 6.4, 2.4), { dano: 24, emp: 11, sobe: 5 }, a.hits);
      for (let i = -1; i < 2; i++) Fx.corte(e.x, L.y + 1.6 + i * .5, e.z, { yaw: a.yaw, raio: 5.6 + i * .3, arco: 2.4, larg: .6, giro: .3, cor: [.7, .95, 1.3],
      dur: .26 }); treme(.35); som('garra', { x: e.x, y: e.y + 2, z: e.z }); },
      fim(L, e, a) { if (L.fase > 1 && (a.n || 0) < 1 && dist(e, L.alvo()) < 8) { L.combo = 1; kit.ataca('garra'); } } },
    cauda: { min: 0, max: 8, cd: 5, peso: 2, dur: .55, ini(L, e, a) { aviso.circulo(e.x, e.z, 8, a.prep); kit.dica('pule'); },
      bate(L, e) { Fx.corte(e.x, L.y + .7, e.z, { yaw: e.yaw + 3.1, raio: 8, arco: 6.2, larg: 1.6, cor: [.6, .9, 1.2], dur: .5 });
      som('vento', { x: e.x, y: e.y, z: e.z }); treme(.4); }, passo(L, e, a) { acerta(noCirculo(e.x, e.z, 8, .8), { dano: 20, emp: 15, sobe: 6 }, a.hits); } },
    prisao: { min: 0, max: 40, cd: 12, peso: 2, fase: 2, ini(L, e, a) { a.ps = []; const P = L.alvo();
      for (let i = 0; i < 3; i++) em(i * .5, () => { const x = P.x + (P.vx || 0) * .3, z = P.z + (P.vz || 0) * .3;
      aviso.circulo(x, z, 3.2, 1.15, { cor: COR.gelo }); em(1.15,
      () => { if (acerta(noCirculo(x, z, 3.2), { dano: 18, elem: 'gelo', ox: x, oz: z, emp: 0, sobe: 0, efeito: 'congela', seg: 2 })) L.v.cg = 1;
      for (let j = 0; j < 6; j++) { const q = j / 6 * PI2; kit.brota('cf_gelo', x + cos(q) * 2.3, z + sen(q) * 2.3,
      { esc: .95, vida: 1.8, modo: 'cristal', cor: [.4, .7, 1, .2] }); } kit.efe('gelo', x, L.y + .5, z, { n: 2.2, esc: 1.6 }); gelo(x, z, 3.4, 9); treme(.35);
      som('vidro', { x, y: L.y, z }); if (Math.random() < .6) em(1.9, () => lasca(x, z, .8), 1); }, 1); }, 1); } },
    // ----- no ar -----
    lancas: { gn: 'sopro', so: 1, livre: 1, prep: .6, dur: .7, rec: .3, est: 'voa', cd: 0, bate(L, e) { const P = L.alvo(), n = L.fase > 1 ? 4 : 3;
      for (let i = 0; i < n; i++) em(i * .24, () => { const o = boca(e), T = .75, X = P.x + (P.vx || 0) * T * .7 + (i ? rnd(-1.5, 1.5) : 0),
      Z = P.z + (P.vz || 0) * T * .7 + (i ? rnd(-1.5, 1.5) : 0); aviso.circulo(X, Z, 2, T); L.atq && L.atq.av.pop(); som('gelo', { x: o[0], y: o[1], z: o[2] });
          kit.tiro({ ...kit.arco(o[0], o[1], o[2], X, L.y, Z, T, 6), r: .5, dano: 0, semDireto: 1, fura: 1, malha: 'cf_gelo', esc: .7, gira: 6,
            fx(d) { kit.efe('neve', d.x, d.y, d.z, { n: .25 }); },
            bate(d) { acerta(noCirculo(d.x, d.z, 2), { dano: 19, elem: 'gelo', ox: d.x, oz: d.z, sobe: 5 });
            kit.efe('gelo', d.x, L.y + .4, d.z, { n: 1.3, esc: 1.2 }); treme(.2); lasca(d.x, d.z, .8); gelo(d.x, d.z, 2.1, 6); } }); }); } },
    rasante: { so: 1, livre: 1, prep: 1.15, dur: 1.25, rec: .6, est: 'ataque', ini(L, e, a) { const P = L.alvo(), y = rumo(e, P); a.y = y; const f = frente(y);
      a.p0 = [e.x, e.y, e.z]; a.a = [P.x - f[0] * 17, P.z - f[1] * 17]; a.b = [P.x + f[0] * 19, P.z + f[1] * 19];
      a.dec = aviso.faixa(a.a[0], a.a[1], y, 36, 5.6, a.prep + .25); kit.dica('rasante'); som('rugido', { x: e.x, y: e.y, z: e.z, v: .8 }); },
      sempre(L, e, a, dt) { const T = a.prep, t = a.t; e.yaw += angDif(a.y, e.yaw) * Math.min(1, dt * 5);
        if (t < T) { const k = smooth(0, 1, t / T); e.x = lerp(a.p0[0], a.a[0], k); e.z = lerp(a.p0[2], a.a[1], k); e.y = lerp(a.p0[1], L.y + 7, k);
        e.vx = e.vz = 5; } else if (t < T + a.dur) { const k = (t - T) / a.dur, x0 = e.x, z0 = e.z; e.x = lerp(a.a[0], a.b[0], k);
        e.z = lerp(a.a[1], a.b[1], k); e.y = L.y + .4 + 6.6 * (2 * k - 1) ** 4;
        if (e.y < L.y + 3.4) { acerta(naFaixa(e.x + frente(a.y)[0] * -4, e.z + frente(a.y)[1] * -4, a.y, 9, 4.6), { dano: 26, elem: 'gelo', emp: 15, sobe: 8 },
        a.hits); if (Math.random() < .8) { kit.efe('neve', e.x, L.y + .3, e.z, { n: 1.4 });
        kit.efe('poeira', e.x + rnd(-2, 2), L.y, e.z + rnd(-2, 2), { cor: [.85, .95, 1], n: .6 }); }
        if ((a.pg = (a.pg || 0) - dt) < 0) { a.pg = .13; gelo(e.x, e.z, 2.5, 8); } } } else e.y = lerp(e.y, L.y + 9, dt * 2); } },
    nevasca: { so: 1, livre: 1, est: 'conjura', prep: 1.3, dur: 3.4, rec: .7, bate(L, e) { som('vento', { x: e.x, y: e.y, z: e.z });
      kit.chuva({ n: 18, dt: .18, r: 1.9, aviso: 1.05, segue: 3, cor: [.35, .7, 1],
      cai(x, z, i) { acerta(noCirculo(x, z, 1.9), { dano: 20, elem: 'gelo', ox: x, oz: z, sobe: 6 });
      kit.brota('cf_gelo', x, z, { esc: .9, vida: 1.2, modo: 'cristal', cor: [.4, .7, 1, .2] }); kit.efe('gelo', x, L.y + .4, z, { n: 1, esc: 1.1 });
      treme(.14); if (i % 5 === 0) em(1.2, () => lasca(x, z, .8), 1); } }); }, sempre(L, e, a, dt) { e.x = lerp(e.x, L.x, dt * 1.2);
      e.z = lerp(e.z, L.z, dt * 1.2); e.y = lerp(e.y, L.y + 11, dt * 1.5); kit.vira(e, L.alvo().x, L.alvo().z, dt, 1.4); } },
  },
  inicio(L) { L.v.modo = 'chao'; L.v.tm = 0; }, limpa(L) { L.e.voa = false; }, semTombo: L => L.e.ar,
  aoTombar(L) { L.v.modo = 'chao'; L.v.tm = -4; kit.batidaPedra(L.e.x, L.e.z, 1.3); }, aoLevantar(L) { L.v.tm = Math.min(L.v.tm || 0, 2); },
  caiu(L) { L.e.ar = 0; L.e.voa = false; L.e.y = L.y; },
  pensa(L, dt) {
    const e = L.e, v = L.v, P = L.alvo(), G = G_(); v.tm += dt;
      if (v.modo === 'chao') { if (v.tm > (L.fase > 1 ? 13 : 16) && L.pausa < .2) { decola(L); return; } kit.padrao(dt); return; }
    if (v.modo === 'sobe') { const k = Math.min(1, v.tm / 1.5); e.y = L.y + smooth(0, 1, k) * 8.8; e.est = 'voa'; e.vx = e.vz = 0;
      if (k >= 1) { v.modo = 'ar'; v.tm = 0; v.ta = 1; v.n = 0; v.g = Math.random() < .5 ? 1 : -1; } return; }
    if (v.modo === 'cai') { v.vy -= 26 * dt; e.y += v.vy * dt; e.pitch = lerp(e.pitch || 0, -.5, dt * 4); e.roll = lerp(e.roll || 0, .5, dt * 3);
      e.x = lerp(e.x, L.x + (e.x - L.x) * .6, dt); e.z = lerp(e.z, L.z + (e.z - L.z) * .6, dt);
      if (Math.random() < .7) kit.efe('gelo', e.x + rnd(-3, 3), e.y + 3, e.z + rnd(-3, 3), { n: .5 });
      if (e.y <= L.y) { e.roll = 0; pousa(L, 1); acerta(noCirculo(e.x, e.z, 5), { dano: 14, emp: 14, sobe: 7 }); kit.tomba(9, { texto: 'DESPENCOU!' }); }
      return; }
    // no ar: ronda em volta da arena e escolhe o próximo ataque
    const a = Math.atan2(e.z - L.z, e.x - L.x) + .5 * v.g, r = 13, tx = L.x + cos(a) * r, tz = L.z + sen(a) * r, f = frente(rumo(e, { x: tx, z: tz })),
      sp = 6.5; e.vx = lerp(e.vx, f[0] * sp, dt * 2); e.vz = lerp(e.vz, f[1] * sp, dt * 2); e.x += e.vx * dt; e.z += e.vz * dt;
      e.y = lerp(e.y, L.y + 8.8 + sen(L.t * 1.1) * .7, dt * 1.6); kit.vira(e, P.x, P.z, dt, 1.8); e.est = 'voa'; v.ta -= dt;
    if (v.ta <= 0) { v.ta = rnd(1.1, 1.8) / L.vel; v.n++; if (v.tm > 21) { v.modo = 'desce'; v.alv = { x: clampR(L, P.x, P.z)[0], z: clampR(L, P.x, P.z)[1] };
      v.y0 = e.y; v.p0 = [e.x, e.z]; v.tm = 0; Fx.circulo(v.alv.x, L.y + .05, v.alv.z, { tipo: 'aviso', raio: 5.5, dur: 1.4, cor: COR.perigo }); return; }
      kit.ataca(L.fase > 1 && v.n % 4 === 3 ? 'nevasca' : v.n % 2 === 0 ? 'rasante' : 'lancas'); }
    if (v.modo === 'desce') return;
  },
  cenario(L, dt) { const v = L.v, e = L.e; if (v.modo === 'desce' && L.est === 'luta') { const k = Math.min(1, v.tm / 1.4), q = smooth(0, 1, k);
    e.x = lerp(v.p0[0], v.alv.x, q); e.z = lerp(v.p0[1], v.alv.z, q); e.y = lerp(v.y0, L.y, k * k); e.est = 'voa';
    if (k >= 1) { pousa(L, 1); acerta(noCirculo(e.x, e.z, 5.5), { dano: 26, elem: 'gelo', emp: 14, sobe: 8 });
    kit.anel(e.x, e.z, 15, 1.3, { dano: 14, elem: 'gelo', sobe: 5 }, { cor: [.6, .9, 1] }); L.pausa = 1.2;
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; lasca(e.x + cos(a) * 7, e.z + sen(a) * 7); } } }
    if (L.v.q0 && e.ar) { const p = asaPt(e, 1); if (Math.random() < .2) kit.efe('neve', p[0], p[1], p[2], { n: .5 }); }
      if (L.v.q1 && e.ar) { const p = asaPt(e, -1); if (Math.random() < .2) kit.efe('neve', p[0], p[1], p[2], { n: .5 }); }
    if (L.fase > 1 && L.est === 'luta') { v.lobo = (v.lobo ?? 6) - dt; if (v.lobo < 0) { v.lobo = 34; kit.capanga('lobo_boreal', 2, 16); } } },
  virada(L) { const e = L.e; e.roll = 0; if (typeof Clima !== 'undefined') { L.mudouClima = 1; Clima.muda('neve', 3); } L.v.tm = 20;
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI2; gelo(L.x + cos(a) * rnd(8, 19), L.z + sen(a) * rnd(8, 19), rnd(2, 3.6), 60); }
    return [{ d: 3, a: () => { const f = frente(e.yaw + .5); return [e.x + f[0] * 13, L.y + 1.4, e.z + f[1] * 13]; }, b: () => { const f = frente(e.yaw - .5);
    return [e.x + f[0] * 16, L.y + 5.5, e.z + f[1] * 16]; }, oa: () => [e.x, e.y + 5, e.z], fov: [56, 50], ini(j) { kit.ruge(e); if (j) return;
    kit.fala(e.def.nome, e.def.falas.fase, 3, { ja: 1 }); kit.efe('gelo', e.x, L.y + 3, e.z, { n: 4, esc: 2.4 }); }, passo(k) { kit.rugeK(e, k);
    if (Math.random() < .6) kit.efe('neve', e.x + rnd(-6, 6), L.y + rnd(0, 7), e.z + rnd(-6, 6), { n: 1.2 }); } }]; },
  ceu(L, s, k) { if (L.fase < 2) return; const q = k; s.sun = s.sun.map((v, i) => v * lerp(1, [.50, .62, .85][i], q));
    s.hor = s.hor.map((v, i) => lerp(v, [.30, .46, .72][i], q * .6)); s.zen = s.zen.map((v, i) => lerp(v, [.03, .08, .24][i], q * .6));
    if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.12, .24, .50][i], q * .6)); s.aurora = Math.max(s.aurora || 0, q * .8);
    s.neblina = Math.min(s.neblina || 1, 2.2); },
  // Chegada: ele pousa do céu entre as estacas
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.0, a: L.p(-6, 2, -11), b: L.p(-4, 2.4, -12), oa: L.p(8, 24, 18), ob: L.p(2, 12, 4), fov: [60, 58], ini(j) { e.est = 'voa'; e.ar = 1;
      if (!j) { som('rugido', { x: e.x, y: y + 20, z: e.z, v: .7 }); som('asas', { x: e.x, y: y + 20, z: e.z }); } },
      passo(k) { const q = L.p(lerp(16, 0, smooth(0, 1, k)), lerp(26, 7, k), lerp(26, 0, smooth(0, 1, k))); e.x = q[0]; e.y = q[1]; e.z = q[2]; e.yaw = L.yaw0;
      e.vx = e.vz = 3; } },
    { d: 1.1, a: L.p(3.4, .9, -10), b: L.p(3.0, 1.2, -10.5), oa: L.p(0, 5.5, 0), ob: L.p(0, 2.4, 0), fov: [58, 60], ini() { e.est = 'voa'; },
      passo(k, dt, j) { e.x = L.x; e.z = L.z; e.y = y + 7 * (1 - Math.min(1, k * 1.6)) ** 2;
      if (k > .62 && !L.v.pou) { L.v.pou = 1; e.ar = 0; e.voa = false; e.est = 'parado';
      if (!j) { pousa(L, 1); for (let i = 0; i < 8; i++) { const a = i / 8 * PI2;
      kit.brota('cf_gelo', e.x + cos(a) * 6, e.z + sen(a) * 6, { esc: 1.1, vida: 3, modo: 'cristal', cor: [.4, .7, 1, .2] }); } } }
      if (k >= 1) { e.y = y; e.ar = 0; } } },
    { d: 3.0, a: L.p(-5, 1.8, -12.5), b: L.p(3.5, 3.6, -15.5), oa: L.p(0, 4, -1), fov: [56, 50], ini(j) { e.x = L.x; e.z = L.z; e.y = y; e.ar = 0; kit.ruge(e);
      if (!j) { kit.cartaz(3.4); kit.fala(e.def.nome, e.def.falas.inicio); } }, passo(k) { kit.rugeK(e, k);
      if (Math.random() < .4) kit.efe('neve', e.x + rnd(-5, 5), y + rnd(1, 6), e.z + rnd(-5, 5), { n: 1 }); } }]; },
};
const clampR = (L, x, z) => { const d = hyp(x - L.x, z - L.z), m = L.r - 5; return d > m ? [L.x + (x - L.x) * m / d, L.z + (z - L.z) * m / d] : [x, z]; };

// ================================================= TITÃ DE LATÃO: faça-o esquentar e bata nas válvulas =================================================
const FORN = e => kit.pt(e, 'forn', [0, 5, -1.85]), CANO = e => kit.pt(e, 'cano', [-2.55, .3, 0]);
const VALV = [['canelaD', [1.0, 1.35, -.95], 0], ['canelaE', [-1.0, 1.35, -.95], 0], ['quadril', [0, 2.75, 1.35], Math.PI]];
function esquenta(L, n) { if (L.est !== 'luta' || L.v.quente > 0) return; L.v.calor = Math.min(100, (L.v.calor || 0) + n); if (L.v.calor >= 100) superaquece(L);
  }
function superaquece(L) { const e = L.e; kit.corta(); L.v.quente = L.fase > 1 ? 8.5 : 9.5; L.v.valv = 3; e.est = 'parado';
  som('apito', { x: e.x, y: e.y + 7, z: e.z, v: 1.2 }); Fx.numero(e.x, e.y + 4.6, e.z, 'SUPERAQUECEU!',
  { cor: [1, .6, .2], tam: 1.5, vx: 0, vy: .8, dur: 1.6 }); treme(.7); kit.dica('valvulas');
  kit.efe('explosao', e.x, e.y + 6, e.z, { esc: 1.3, n: .5, cor: [1, .6, .3] });
  for (const [o, p, y] of VALV) kit.alvo('chefe_valvula', e.x, L.y, e.z, { hpMax: Math.round(e.hpMax * .011), cola: () => [...kit.pt(e, o, p), e.yaw + y],
    aoMorrer() { if (kit.luta !== L) return; L.v.valv--; e.hp = Math.max(L.fase < L.fases ? e.hpMax * L.R.limiar[L.fase - 1] : 1, e.hp - e.hpMax * .022);
    e.flash = 1; Fx.numero(e.x, e.y + 4, e.z, L.v.valv ? `${3 - L.v.valv} DE 3` : 'ABRIU!', { cor: [1, .8, .4], tam: 1.2, vx: 0 });
    if (!L.v.valv) { L.v.quente = 0; L.v.calor = 0; kit.em(.15, () => { kit.efe('explosao', e.x, e.y + 5, e.z, { esc: 3.4 });
    Fx.onda(e.x, L.y + .1, e.z, { raio: 12, cor: [1, .8, .5] }); kit.tomba(8.5, { texto: 'SEM PRESSÃO!' }); }, 1); } } }); }
Reg.chefe.tita_latao = {
  reino: 'forja', corpo: 11, nivel: 23, raio: 23, fases: 2, limiar: [.5], camZ: 1.75, giro: 1.9, pausa: .75, tombo: 7, rugido: 'caldeira', quebraPostura: 1.8,
    cor: [[1, .52, .18], [.55, 1, .92]], pressa: 1.12, passada: 3.0,
  provoca: 'PASSAGEIRO DESEMBARCADO.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { martelada: 'Ele martela onde você ESTAVA. Então não esteja!', gancho: 'O gancho pega a frente inteira. Atrás dele só tem fumaça!',
    vapor: 'Quando ele chia, solta vapor em volta. Dois passos para longe!', estaca: 'Bate-estaca é ritmo: tum, pula. Tum, pula.',
    caldeira: 'O raio da caldeira não atravessa prensa. Use as máquinas!', trem: 'Quando ele apita, ele vem. Saia dos trilhos, para o lado!',
      canhao: 'Os tiros caem onde você vai estar. Mude de ideia no meio do caminho!',
    geral: 'Não gaste a lâmina na lataria. Espere ele apitar de quente e bata nas três válvulas!' },
  dicas: { inicio: 'A lataria dele é dura! Faça ele gastar pressão até superaquecer.',
    valvulas: 'Três válvulas abriram: duas nas canelas e uma nas costas! Bata em todas!', tombo: 'A caldeira apagou! Agora ele está mole, vai com tudo!',
    obus: 'Aquele obus falhou! Bata nele para devolver!', pule: 'Bate-estaca! Pule a cada pancada!',
    feixe: 'A caldeira abriu! Corra em volta ou se esconda atrás de uma prensa!', trem: 'O apito! Ele vai passar feito trem, saia dos trilhos!' },
  ataques: {
    martelada: { min: 0, max: 7.5, cd: 2.2, peso: 3, ini(L, e, a) { const f = frente(a.yaw);
      a.p = [e.x + f[0] * 4.4 - f[1] * -.6, e.z + f[1] * 4.4 + f[0] * -.6]; aviso.circulo(a.p[0], a.p[1], 4, a.prep); }, bate(L, e, a) { const [x, z] = a.p;
      acerta(noCirculo(x, z, 4), { dano: 28, ox: x, oz: z, emp: 11, sobe: 7 }, a.hits); kit.batidaPedra(x, z, 1.3);
      kit.efe('faisca', x, L.y + .4, z, { n: 3, esc: 1.5 });
      if (L.fase > 1) kit.anel(x, z, 14, 1.2, { dano: 15, elem: 'fogo', sobe: 5 }, { cor: [1, .7, .35] }); esquenta(L, 17); } },
    gancho: { min: 0, max: 7, cd: 4, peso: 2, ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 7, 3.7, a.prep); },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 7, 3.7), { dano: 23, emp: 17, sobe: 6 }, a.hits);
      Fx.corte(e.x, L.y + 1.8, e.z, { yaw: a.yaw, raio: 6.8, arco: 3.8, larg: 1.9, cor: [1.2, .8, .4], dur: .36 });
      som('metal', { x: e.x, y: e.y + 3, z: e.z }); treme(.4); esquenta(L, 14); } },
    canhao: { min: 8, max: 40, cd: 5, peso: 2.6, dur: 1.0, ini(L, e, a) { a.i = 0; },
      passo(L, e, a, dt, k) { const n = L.fase > 1 ? 4 : 3, i = Math.floor(k * n + .01);
      if (i >= a.i && a.i < n) { a.i++; const P = L.alvo(), o = CANO(e), T = .95, falha = a.i === 2 && !L.alvos.some(q => q.tipo === 'chefe_bala'),
      X = P.x + (P.vx || 0) * T * .6, Z = P.z + (P.vz || 0) * T * .6; aviso.circulo(X, Z, 2.7, T); L.atq.av.pop();
      kit.efe('explosao', o[0], o[1], o[2], { esc: .8, n: .5 }); kit.efe('fumaca', o[0], o[1], o[2], { n: 1.2 }); treme(.3);
      som('canhao', { x: o[0], y: o[1], z: o[2] }); esquenta(L, 5);
          kit.tiro({ ...kit.arco(o[0], o[1], o[2], X, L.y, Z, T, 12), r: .6, dano: 0, semDireto: 1, fura: 1, malha: 'cf_bala', esc: .9, gira: 8,
            fx(d) { kit.efe('fumaca', d.x, d.y, d.z, { n: .25, esc: .5 }); }, bate(d) { if (falha) { kit.efe('poeira', d.x, L.y, d.z); obus(d.x, d.z); return; }
            acerta(noCirculo(d.x, d.z, 2.7), { dano: 20, elem: 'fogo', ox: d.x, oz: d.z, sobe: 7 }); kit.efe('explosao', d.x, L.y + .5, d.z, { esc: 1.3 });
            treme(.3); som('explosao', { x: d.x, y: L.y, z: d.z }); } }); } } },
    vapor: { min: 0, max: 8, cd: 8, peso: 1.8, ini(L, e, a) { aviso.circulo(e.x, e.z, 7.8, a.prep); },
      bate(L, e, a) { som('vapor', { x: e.x, y: e.y + 3, z: e.z }); treme(.5); esquenta(L, 16); },
      passo(L, e, a, dt, k) { for (let i = 0; i < 3; i++) { const q = rnd(0, PI2);
      kit.efe('vapor', e.x + cos(q) * 1.6, L.y + rnd(.6, 3), e.z + sen(q) * 1.6, { dir: [cos(q) * 2.6, .1, sen(q) * 2.6], n: .8, esc: 1.5 }); }
      acerta(noCirculo(e.x, e.z, 3 + k * 5), { dano: 21, elem: 'fogo', emp: 20, sobe: 6 }, a.hits); } },
    estaca: { min: 0, max: 16, cd: 10, peso: 2.4, fase: 2, prep: 1.0, dur: 2.2, rec: 1.3, ini(L, e, a) { const f = frente(a.yaw);
      a.p = [e.x + f[0] * 4, e.z + f[1] * 4]; a.i = 0; aviso.circulo(a.p[0], a.p[1], 3, a.prep); kit.dica('pule'); },
      passo(L, e, a, dt, k) { const i = Math.floor(k * 3.99);
      if (i >= a.i) { a.i = i + 1; const [x, z] = a.p; a.hits.clear(); acerta(noCirculo(x, z, 3), { dano: 20, ox: x, oz: z, sobe: 6 }, a.hits);
      kit.batidaPedra(x, z, 1); kit.anel(x, z, 21, 1.7, { dano: 15, sobe: 5 }, { cor: [1, .75, .4] }); esquenta(L, 6); } } },
    caldeira: { min: 4, max: 40, colado: 1, cd: 13, peso: 2, fase: 2, prep: 1.5, dur: 3.0, rec: 1.3, ini() { kit.dica('feixe'); },
      sempre(L, e, a) { if (a.feito) return; const O = FORN(e), P = L.alvo();
      Fx.feixe(O[0], O[1], O[2], P.x, P.y + .3, P.z, { id: 'mira-chefe', cor: [1, .2, .1], larg: .05, dur: .1 }); a.yaw = rumo(e, P); },
      bate(L, e, a) { kit.feixe({ origem: () => FORN(e), vel: 6.6, seg: a.dur, dano: 26, cor: [1, .55, .18], larg: .7, elem: 'fogo', r: 1.7 });
      som('feixe', { x: e.x, y: e.y + 4, z: e.z }); esquenta(L, 24); }, passo(L, e, a, dt) { const f = L.feixes && L.feixes[0];
      if (f) kit.vira(e, f.x, f.z, dt, 1.5); }, corta(L) { if (L.feixes) L.feixes.length = 0; } },
    trem: { gn: 'gancho', est: 'ataque', colado: 1, min: 6, max: 40, cd: 11, peso: 2, move: 1, prep: 1.25, dur: 1.5, rec: 1.2,
      ini(L, e, a) { aviso.faixa(e.x, e.z, a.yaw, 34, 5.2, a.prep); som('apito', { x: e.x, y: e.y + 7, z: e.z }); kit.dica('trem'); },
      sempre(L, e, a) { if (!a.feito && Math.random() < .6) { const q = kit.pt(e, 'canos', [rnd(-1, 1), 8, 1.6]);
      kit.efe('vapor', q[0], q[1], q[2], { n: 1, esc: 1.5 }); } },
      passo(L, e, a, dt) { const f = frente(a.yaw), v = 20; e.est = 'corre'; e.vx = f[0] * v; e.vz = f[1] * v; e.yaw = a.yaw;
        acerta(noCirculo(e.x + f[0], e.z + f[1], 2.9), { dano: 30, elem: 'fogo', emp: 20, sobe: 8 }, a.hits); treme(.05);
        if ((a.pf = (a.pf || 0) - dt) < 0) { a.pf = .09; kit.efe('fogo', e.x, L.y + .1, e.z, { n: .7, esc: 1.3 });
        kit.poca({ x: e.x - f[0] * 2, z: e.z - f[1] * 2, r: 1.7, dur: L.fase > 1 ? 5 : 2.5, tipo: 'fogo', dano: 8, elem: 'fogo' }); }
        if (e.beira && a.t > a.prep + .3) { a.t = Math.max(a.t, a.prep + a.dur); kit.batidaPedra(e.x + f[0] * 2, e.z + f[1] * 2, 1.2); esquenta(L, 26); } },
        sai(L, e) { e.est = 'ataque'; e.vx = e.vz = 0; } },
  },
  inicio(L) { L.v.calor = 0; L.v.quente = 0; L.v.def0 = L.e.defesa; },
  pensa(L, dt) { const v = L.v, e = L.e; if (v.quente > 0) { v.quente -= dt; e.vx = e.vz = 0; e.est = 'ataque'; e.gn = 'vapor'; e.gk = .3 + .06 * sen(L.t * 22);
    treme(dt * .8); if (Math.random() < .5) { const a = rnd(0, PI2);
    kit.efe('vapor', e.x + cos(a) * 1.4, L.y + rnd(5.2, 7), e.z + sen(a) * 1.4, { n: .6, esc: 1, dir: [cos(a) * .7, .8, sen(a) * .7] }); }
    if (v.quente <= 0) { for (const q of L.alvos) if (q.tipo === 'chefe_valvula') q.fora = true; v.calor = 35; e.est = 'parado'; e.gn = '';
    kit.ataca(L.fase > 1 ? 'caldeira' : 'vapor'); } return; } kit.padrao(dt); },
  aoTombar(L) { L.v.quente = 0; for (const q of L.alvos) if (q.tipo === 'chefe_valvula') q.fora = true; L.e.defesa = Math.max(0, L.v.def0 * .25); },
    aoLevantar(L) { L.e.defesa = L.v.def0; for (const q of L.alvos) if (q.tipo === 'chefe_valvula') q.fora = true; L.v.quente = 0; },
  // Fase 2: a grade em volta cospe fogo de tempos em tempos, e o metal em brasa sobe
  cenario(L, dt) { kit.feixesAnda(dt); const v = L.v, e = L.e; v.brilho = lerp(v.brilho || 0, (v.calor || 0) / 100, dt * 3);
    if (Math.random() < v.brilho * dt * 14) { const q = kit.pt(e, 'canos', [rnd(-1, 1), 7.8, 1.6]); kit.efe('brasa', q[0], q[1], q[2], { n: 1 }); }
    if (L.fase < 2 || L.est !== 'luta') return; v.gr = (v.gr ?? 5) - dt;
    if (v.gr < 0) { v.gr = 12; const n = 18; for (let i = 0; i < n; i++) { const a = i / n * PI2;
    Fx.circulo(L.x + cos(a) * 13.5, L.y + .05, L.z + sen(a) * 13.5, { tipo: 'aviso', raio: 1.75, dur: 1.7, cor: [1, .5, .15] }); }
    som('vapor', { x: L.x, y: L.y, z: L.z }); kit.em(1.7, () => {
    kit.poca({ x: L.x, z: L.z, r: 15.1, r0: 11.9, dur: 4.4, tipo: 'fogo', dano: 13, tick: .6, elem: 'fogo', emp: 3 }); v.jato = 4.2; treme(.4); }, 1); }
    if (v.jato > 0) { v.jato -= dt; for (let i = 0; i < 2; i++) { const a = rnd(0, PI2), r = rnd(12.4, 14.7);
      kit.efe('fogo', L.x + cos(a) * r, L.y + .2, L.z + sen(a) * r, { n: .8, esc: rnd(1.6, 2.6), r: .3 }); } } v.aut = (v.aut ?? 14) - dt;
      if (v.aut < 0) { v.aut = 38; kit.capanga('automato', 1, 15); } },
  desenha(L, R, cam) { const e = L.e, k = L.v.brilho || 0; if (k > .3 && !e.morto) { const o = FORN(e);
    Reg.kitMonstro.clarao(R, [o[0] - cam[0], o[1] - cam[1], o[2] - cam[2]], 2.4 * k, [1, .4, .1], 0, k * .5, 'mz_halo'); } },
  ceu(L, s, k) { if (L.fase < 2) return; const q = k; s.sun = s.sun.map((v, i) => v * lerp(1, [1.0, .62, .42][i], q));
    s.hor = s.hor.map((v, i) => lerp(v, [.62, .22, .07][i], q * .7)); if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.32, .12, .10][i], q * .7));
    s.zen = s.zen.map((v, i) => lerp(v, [.08, .04, .07][i], q * .7)); s.amb = s.amb.map((v, i) => v * lerp(1, [1.05, .78, .70][i], q)); },
  virada(L) { const e = L.e; if (typeof Clima !== 'undefined') { L.mudouClima = 1; Clima.muda('cinzas', 3); } L.v.calor = 30;
    return [{ d: 3.1, a: () => { const f = frente(e.yaw + .4); return [e.x + f[0] * 8, L.y + 2, e.z + f[1] * 8]; }, b: () => { const f = frente(e.yaw - .35);
    return [e.x + f[0] * 14, L.y + 5.5, e.z + f[1] * 14]; }, oa: () => [e.x, e.y + 5, e.z], fov: [50, 52], ini(j) { kit.ruge(e); if (j) return;
    som('apito', { x: e.x, y: e.y + 7, z: e.z, v: 1.3 }); kit.fala(e.def.nome, e.def.falas.fase, 3, { ja: 1 });
    kit.efe('explosao', e.x, e.y + 5, e.z, { esc: 2.6 }); }, passo(k) { kit.rugeK(e, k); const q = kit.pt(e, 'canos', [rnd(-1, 1), 8, 1.6]);
    kit.efe('fogo', q[0], q[1], q[2], { n: .8, esc: 1.6 }); } }]; },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.2, a: L.p(2.8, 4.0, -6.4), b: L.p(1.8, 4.6, -6.0), oa: L.p(0, 3.6, 0), ob: L.p(0, 4.6, 0), fov: [40, 36], ini(j) { if (j) return; e.est = 'dorme';
      som('metal', { x: e.x, y: y + 4, z: e.z }); }, passo(k) { if (Math.random() < .3) { const q = FORN(e); kit.efe('faisca', q[0], q[1], q[2], { n: .6 }); }
      if (k > .5) treme(.03); } },
    { d: 1.9, a: L.p(-3.2, 1.2, -8.5), b: L.p(-4.2, 1.8, -10.5), oa: L.p(0, 4.4, 0), ob: L.p(0, 5.8, 0), fov: [54, 58], ini(j) { e.est = 'parado';
      if (!j) { som('apito', { x: e.x, y: y + 7, z: e.z, v: 1.1 });
      for (let i = 0; i < 6; i++) kit.em(i * .12, () => { const q = kit.pt(e, 'canos', [rnd(-1, 1), 8, 1.6]);
      kit.efe('vapor', q[0], q[1], q[2], { n: 2, esc: 2 }); }, 1); } } },
    { d: 2.8, a: L.p(4, 1.8, -13), b: L.p(-3, 3.2, -15.5), oa: L.p(0, 5, 0), fov: [54, 50], ini(j) { kit.ruge(e);
      if (!j) { kit.cartaz(3.3); kit.fala(e.def.nome, e.def.falas.inicio); } }, passo(k) { kit.rugeK(e, k); } }]; },
};
// Obus que falhou: bater nele o manda de volta para a caldeira
function obus(x, z) { const L = kit.luta; kit.dica('obus'); const b = kit.alvo('chefe_bala', x, L.y, z,
  { tv: 0, passo(e, dt) { e.tv += dt; if (e.tv > 9 && !e.foi) { e.fora = true;
  acerta(noCirculo(e.x, e.z, 2.8), { dano: 18, elem: 'fogo', ox: e.x, oz: e.z, sobe: 6 }); kit.efe('explosao', e.x, L.y + .5, e.z, { esc: 1.3 }); } },
    aoBater(q) { if (q.foi || kit.luta !== L) return; q.foi = 1; q.oculta = 1; q.fora = true; const e = L.e; som('metal', { x: q.x, y: q.y, z: q.z, v: 1 });
      kit.tiro({ x: q.x, y: L.y + .8, z: q.z, vx: 0, vy: 9, vz: 0, r: .6, dano: 0, amigo: 1, fura: 1, vida: 2.4, malha: 'cf_bala', esc: 1, gira: 12,
      guia(d, dt) { const p = FORN(e), v = [p[0] - d.x, p[1] - d.y, p[2] - d.z], l = hyp(...v) || 1, k = 1 - Math.exp(-dt * (3 + d.t * 9));
      for (const [i, a] of [[0, 'vx'], [1, 'vy'], [2, 'vz']]) d[a] += (v[i] / l * 24 - d[a]) * k;
      if (l < 1.8) { d.fora = true; const n = Math.round(e.hpMax * .02); e.hp = Math.max(L.fase < L.fases ? e.hpMax * L.R.limiar[L.fase - 1] : 1, e.hp - n);
      e.flash = 1; Fx.numero(p[0], p[1] + 1, p[2], n, { cor: [1, .7, .3], tam: 1.3 }); kit.efe('explosao', p[0], p[1], p[2], { esc: 2 }); treme(.6);
      som('explosao', { x: p[0], y: p[1], z: p[2] }); esquenta(L, 34); } }, fx(d) { kit.efe('fogo', d.x, d.y, d.z, { n: .4, esc: .7 }); } }); } }); return b; }
})();

// ================================================= DEVORADOR: sinta o chão, dê pólvora para ele comer =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo, noCone, naFaixa, COR } = kit, em = (...a) => kit.em(...a),
  PI2 = Math.PI * 2, hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
const G_ = () => kit.G, GOELA = ['goela', [0, 7.1, -3.6]], dentro = (L, x, z, m) => { const d = hyp(x - L.x, z - L.z);
  return d > m ? [L.x + (x - L.x) * m / d, L.z + (z - L.z) * m / d] : [x, z]; };
const areia = (x, z, s) => { const L = kit.luta; kit.efe('poeira', x, L.y, z, { cor: [.98, .82, .52], esc: 1.3 * s, n: 1.6, r: s });
  kit.efe('terra', x, L.y + .2, z, { cor: [.95, .76, .45], esc: .8 * s, n: .8 }); };
// ----- urnas de pólvora: um golpe acende e chuta; se ele engolir, explode por dentro -----
const urnas = L => L.alvos.filter(q => q.tipo === 'chefe_bomba' && !q.fora);
function urna(x, z) { const L = kit.luta; return kit.alvo('chefe_bomba', x, L.y + 3, z,
  { aoBater(e, g) { const P = G_().player; if (e.pavio === undefined) { e.pavio = 4.2; som('pavio', { x: e.x, y: e.y, z: e.z }); kit.dica('acesa'); }
  const d = hyp(e.x - P.x, e.z - P.z) || 1; e.vx = (e.x - P.x) / d * 8.5; e.vz = (e.z - P.z) / d * 8.5; e.vy = 4.5; e.was = false; },
    passo(e, dt, G) { e.vy = (e.vy || 0) - 22 * dt; const f = Math.exp(-dt * (e.was ? 2.2 : .3)); e.vx *= f; e.vz *= f; G.world.move(e, dt);
      if (e.y < L.y) { e.y = L.y; e.vy = 0; e.was = true; } const v = hyp(e.vx, e.vz); e.rola = (e.rola || 0) - v * dt * 1.6;
      if (v > .5) e.yaw = Math.atan2(-e.vx, -e.vz); else e.rola *= .9; const q = dentro(L, e.x, e.z, L.r - 1); e.x = q[0]; e.z = q[1];
      if (e.pavio !== undefined && (e.pavio -= dt) <= 0) { e.fora = true; estoura(e.x, e.z, e); } } }); }
function estoura(x, z) { const L = kit.luta, e = L.e; kit.efe('explosao', x, L.y + .6, z, { esc: 1.7 });
  Fx.onda(x, L.y + .1, z, { raio: 4.5, cor: [1, .8, .4] }); treme(.6); som('explosao', { x, y: L.y, z });
  acerta(noCirculo(x, z, 3), { dano: 12, elem: 'fogo', ox: x, oz: z, sobe: 7 });
  if (!L.v.fundo && hyp(e.x - x, e.z - z) < 5) { fereChefe(L, .022, [e.x, L.y + 3, e.z]); L.post += 16; } }
function fereChefe(L, k, p) { const e = L.e, n = Math.round(e.hpMax * k);
  e.hp = Math.max(L.fase < L.fases ? e.hpMax * (L.R.limiar || [.5])[L.fase - 1] : 1, e.hp - n); e.flash = 1;
  Fx.numero(p[0], p[1], p[2], n, { cor: [1, .75, .3], tam: 1.3 }); } kit.fereChefe = fereChefe;
function engoliu(L, b) { const e = L.e; b.fora = true; if (L.v.barriga) return; L.v.barriga = 1; som('engole', { x: e.x, y: L.y + 5, z: e.z });
  Fx.numero(e.x, L.y + 5, e.z, 'GLUP!', { cor: [1, .86, .36], tam: 1.3, vx: 0 });
  kit.em(.75, () => { L.v.barriga = 0; const p = kit.pt(e, 's4', [0, 3.4, .5]); kit.efe('explosao', p[0], p[1], p[2], { esc: 2.6 });
  kit.efe('explosao', p[0], p[1] + 2, p[2], { esc: 1.6, cor: [1, .4, .6] }); treme(1.1); som('explosao', { x: e.x, y: L.y + 4, z: e.z, v: 1.2 });
  fereChefe(L, .045, [p[0], p[1] + 1, p[2]]); L.v.fundo = 0; e.invul = 0; kit.tomba(8.5, { texto: 'INDIGESTÃO!' }); }, 1); }
const mergulha = L => { const e = L.e, v = L.v; v.fundo = 1; v.tf = 0; v.n = 0; e.enterrado = 1; e.est = 'anda'; areia(e.x, e.z, 1.8);
  som('areia', { x: e.x, y: L.y, z: e.z }); };
const naLaje = (L, P) => P.was && P.y > L.y + .75;
Reg.chefe.devorador = {
  reino: 'miragem', corpo: 12, nivel: 27, raio: 25, fases: 2, limiar: [.5], camZ: 1.8, giro: 2.4, pausa: .55, tombo: 7.5, rugido: 'cuspe', quebraPostura: 2.3,
    quebra: false, cor: [[1, .66, .26], [1, .93, .66]], pressa: 1.14, gatilho: 13,
  provoca: '(A areia se fecha, satisfeita.)',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { bocada: 'A bocada cai na sua frente. Passe para trás dele!', engole: 'O círculo segue você e depois TRAVA. Quando travar, corra!',
    redemoinho: 'No redemoinho, corra para fora na diagonal. E acenda uma urna no caminho!',
    salto: 'Quando ele mergulha de lado a lado, a faixa mostra tudo. Saia dela e espere.',
    cuspe: 'A areia movediça segura o pé. Não dance em cima dela!', tempestade: 'Pedra caindo do céu? Olhe para o chão, não para o céu!',
      geral: 'Ele come qualquer coisa. QUALQUER coisa. Inclusive urna acesa!' },
  dicas: { inicio: 'Ele sente os seus passos! Onde o chão tremer, saia!', urna: 'Urnas de pólvora! Bata para acender e chutar na direção dele!',
    acesa: 'Acendeu! Faça ele engolir isso!', tombo: 'Explodiu lá dentro! A boca está no chão, bata nela!',
    suga: 'Ele está puxando tudo! Corra para fora, e acenda uma urna no caminho!', apagada: 'Ele comeu a urna apagada! Bata nela antes, para acender!',
    laje: 'A pedra segura ele um pouco, mas não por muito tempo!', salto: 'Ele vai atravessar a arena! Saia da faixa!' },
  ataques: {
    bocada: { min: 0, max: 10, cd: 2, peso: 3, ini(L, e, a) { const f = frente(a.yaw), d = clamp(dist(e, L.alvo()), 4, 7.5);
      a.p = [e.x + f[0] * d, e.z + f[1] * d]; aviso.circulo(a.p[0], a.p[1], 3.7, a.prep); }, bate(L, e, a) { const [x, z] = a.p;
      acerta(noCirculo(x, z, 3.7), { dano: 27, ox: x, oz: z, emp: 12, sobe: 7 }, a.hits); areia(x, z, 1.6); treme(.6); som('mordida', { x, y: L.y, z });
      for (const b of urnas(L)) if (hyp(b.x - x, b.z - z) < 3.4) engoliu(L, b); } },
    cuspe: { min: 7, max: 40, cd: 4, peso: 2.4, bate(L, e, a) { const P = L.alvo(), n = L.fase > 1 ? 5 : 3;
      for (let i = 0; i < n; i++) { const o = kit.pt(e, ...GOELA), T = 1.05 + i * .1, X = P.x + (P.vx || 0) * T * .5 + (i ? rnd(-5, 5) : 0),
      Z = P.z + (P.vz || 0) * T * .5 + (i ? rnd(-5, 5) : 0); aviso.circulo(X, Z, 2.4, T); a.av.pop();
      kit.tiro({ ...kit.arco(o[0], o[1], o[2], X, L.y, Z, T, 18), r: .7, dano: 0, semDireto: 1, fura: 1, malha: 'cf_rocha_areia', esc: .75, gira: 5,
      pal: [0, [1, .7, .3]], fx(d) { kit.efe('poeira', d.x, d.y, d.z, { n: .25, esc: .7, cor: [.98, .82, .52] }); },
          bate(d) { acerta(noCirculo(d.x, d.z, 2.4), { dano: 19, elem: 'terra', ox: d.x, oz: d.z, sobe: 5 }); areia(d.x, d.z, 1.2); treme(.22);
            kit.poca({ x: d.x, z: d.z, r: 2.5, dur: 7, tipo: 'redemoinho', lento: 1 }); } }); } som('cuspe', { x: e.x, y: L.y + 6, z: e.z }); } },
    redemoinho: { min: 0, max: 40, cd: 11, peso: 2.4, prep: 1.1, dur: 4.2, rec: 1.1, ini(L, e, a) { kit.dica('suga');
      aviso.circulo(e.x, e.z, 13, a.prep, { cor: [1, .7, .3] }); },
      bate(L, e, a) { a.poca = kit.poca({ x: e.x, z: e.z, r: 13, dur: a.dur + .6, tipo: 'redemoinho', alfa: .9 }); som('vento', { x: e.x, y: L.y + 3, z: e.z });
      if (urnas(L).length < 2) for (let i = 0; i < 2; i++) { const q = rnd(0, PI2), p = dentro(L, e.x + cos(q) * 11, e.z + sen(q) * 11, L.r - 2);
      urna(p[0], p[1]); } },
      passo(L, e, a, dt, k) { const P = G_().player, d = dist(P, e), f = Math.min(1, k * 4) * (naLaje(L, P) ? .35 : 1);
        if (d < 14 && d > 1.5) { const v = (3.3 + (1 - d / 14) * 2.6) * f, x = (e.x - P.x) / d, z = (e.z - P.z) / d;
        kit.empurra(x * v - z * v * .45, z * v + x * v * .45, dt); }
        for (const b of urnas(L)) { const q = dist(b, e) || 1; if (q < 15) { b.vx = lerp(b.vx, (e.x - b.x) / q * 6.5 - (e.z - b.z) / q * 3, dt * 3);
        b.vz = lerp(b.vz, (e.z - b.z) / q * 6.5 + (e.x - b.x) / q * 3, dt * 3);
        if (q < 3) { if (b.pavio !== undefined) { engoliu(L, b); return; } b.fora = true; areia(b.x, b.z, 1);
        Fx.numero(e.x, L.y + 4, e.z, 'APAGADA...', { cor: [.8, .8, .85], tam: .9, vx: 0 }); kit.dica('apagada'); } } }
        if ((a.tk = (a.tk || 0) - dt) < 0) { a.tk = .6; acerta(noCirculo(e.x, e.z, 3.4), { dano: 15, elem: 'terra', emp: 0, sobe: 2 }); }
          const q = rnd(0, PI2), r = rnd(4, 13); Fx.parte({ x: e.x + cos(q) * r, y: L.y + rnd(.1, 1.2), z: e.z + sen(q) * r, vx: -cos(q) * 7 - sen(q) * 6,
          vz: -sen(q) * 7 + cos(q) * 6, vy: .6, vida: .8, tam: .5, tam2: 1.1, cel: 'fumaca' + rndi(0, 3), cor: [.98, .84, .55], alfa: .6, soma: 0, luz: 1,
          vgiro: 2 }); }, corta(L, e, a) { if (a.poca) a.poca.dur = Math.min(a.poca.dur, a.poca.t + .5); } },
    tempestade: { min: 0, max: 40, cd: 14, peso: 2, fase: 2, bate(L, e, a) { som('rugido', { x: e.x, y: L.y + 6, z: e.z });
      kit.chuva({ n: 16, dt: .17, r: 2.1, aviso: 1.1, segue: 3, firme: 1,
      cai(x, z) { acerta(noCirculo(x, z, 2.1), { dano: 20, elem: 'terra', ox: x, oz: z, sobe: 6 }); areia(x, z, 1.1);
      kit.brota('cf_lasca_areia', x, z, { esc: .6, vida: 1.2 }); treme(.18); } }); } },
    // ----- por baixo da areia -----
    engole: { so: 1, livre: 1, est: 'ataque', prep: 1.75, dur: .55, rec: 1.0, ini(L, e, a) { const P = L.alvo(); L.v.fundo = 1; e.enterrado = 1;
      a.alv = { x: P.x, y: L.y, z: P.z }; a.laje = naLaje(L, P); aviso.circulo(P.x, P.z, 4.1, a.prep, { segue: a.alv });
      som('tremor', { x: P.x, y: L.y, z: P.z }); if (a.laje) kit.dica('laje'); }, sempre(L, e, a, dt) { const P = L.alvo(); e.invul = a.feito ? 0 : .3;
      if (!a.feito) { if (a.t < a.prep * .62) { const k = 1 - Math.exp(-dt * 6), q = dentro(L, P.x, P.z, L.r - 3); a.alv.x += (q[0] - a.alv.x) * k;
      a.alv.z += (q[1] - a.alv.z) * k; } e.x = a.alv.x; e.z = a.alv.z; e.y = L.y; treme(dt * 1.6);
      if (Math.random() < .6) { const q = rnd(0, PI2), r = rnd(1, 4);
      kit.efe('poeira', e.x + cos(q) * r, L.y, e.z + sen(q) * r, { n: .5, cor: [.98, .82, .52], esc: 1.2 }); } } },
      bate(L, e, a) { L.v.fundo = 0; e.enterrado = 0; acerta(noCirculo(e.x, e.z, 4.1), { dano: 30, elem: 'terra', emp: 9, sobe: 11 }, a.hits);
        if (a.laje) kit.quebraEm(e.x, L.y, e.z, 3.4, 6, 60); areia(e.x, e.z, 2.6);
        for (let i = 0; i < 8; i++) { const q = i / 8 * PI2; areia(e.x + cos(q) * 3, e.z + sen(q) * 3, 1.1); } treme(1.1);
        som('impacto', { x: e.x, y: L.y, z: e.z, v: 1.1 }); let b = urnas(L).filter(q => hyp(q.x - e.x, q.z - e.z) < 4.6)[0]; if (b) engoliu(L, b);
        else kit.anel(e.x, e.z, 14, 1.2, { dano: 13, elem: 'terra', sobe: 5 }, { cor: [1, .8, .45] }); },
      fim(L, e) { const v = L.v; v.n++; if (v.n < (L.fase > 1 ? 3 : 2) && !v.barriga) { v.fundo = 1; v.tf = 1.6; e.enterrado = 1; e.est = 'anda';
        } else { v.fundo = 0; e.enterrado = 0; v.fora = 0; } }, corta(L, e) { e.enterrado = 0; L.v.fundo = 0; } },
    salto: { so: 1, livre: 1, fase: 2, prep: 1.35, dur: 1.35, rec: 1.0, ini(L, e, a) { L.v.fundo = 1; e.enterrado = 1;
      const P = L.alvo(), y = rnd(0, PI2), f = frente(y), A = dentro(L, P.x - f[0] * 40, P.z - f[1] * 40, L.r - 2),
      B = dentro(L, P.x + f[0] * 40, P.z + f[1] * 40, L.r - 2); a.A = A; a.B = B; a.y = rumo({ x: A[0], z: A[1] }, { x: B[0], z: B[1] }); e.x = A[0];
      e.z = A[1]; e.yaw = a.y; a.c = hyp(B[0] - A[0], B[1] - A[1]); aviso.faixa(A[0], A[1], a.y, a.c, 5.6, a.prep); kit.dica('salto');
      som('tremor', { x: e.x, y: L.y, z: e.z }); },
      sempre(L, e, a) { e.yaw = a.y; e.invul = a.feito ? 0 : .3; if (!a.feito) treme(.02); }, bate(L, e) { L.v.fundo = 0; e.enterrado = 0; areia(e.x, e.z, 2.2);
        som('rugido', { x: e.x, y: L.y + 4, z: e.z }); }, passo(L, e, a, dt, k) { const q = k * k * (3 - 2 * k); e.x = lerp(a.A[0], a.B[0], q);
        e.z = lerp(a.A[1], a.B[1], q); e.y = L.y; acerta(noCirculo(e.x + frente(a.y)[0] * 2, e.z + frente(a.y)[1] * 2, 3.3),
        { dano: 29, elem: 'terra', emp: 16, sobe: 9 }, a.hits); areia(e.x, e.z, 1.7); treme(.07);
        for (const b of urnas(L)) if (hyp(b.x - e.x, b.z - e.z) < 3.2) { engoliu(L, b); break; } }, fim(L) { L.v.fora = 4; }, corta(L, e) { e.enterrado = 0;
        L.v.fundo = 0; } },
  },
  inicio(L) { L.v.fora = 0; L.v.ur = 4; }, limpa(L) { L.e.enterrado = 0; },
  pensa(L, dt) { const e = L.e, v = L.v, P = L.alvo(); if (!v.fundo) { v.fora = (v.fora || 0) + dt;
    if (v.fora > (L.fase > 1 ? 9 : 11) && L.pausa < .3) { mergulha(L); return; } e.enterrado = 0; const d = dist(e, P);
    if (d > 14 && v.fora > 4 && L.pausa < .2) { mergulha(L); return; } L.pausa -= dt; e.est = 'parado'; e.vx = e.vz = 0; e.y = L.y;
    kit.vira(e, P.x, P.z, dt, 2.2); if (L.pausa > 0) return; const k = kit.escolhe(); if (k) kit.ataca(k); else if (d > 9) L.cds.cuspe = 0; return; }
    v.tf += dt; e.invul = .3; e.enterrado = 1; e.est = 'anda'; const f = frente(rumo(e, P)), d = dist(e, P), s = d > 2 ? 8.5 : 2;
      e.vx = lerp(e.vx, f[0] * s, dt * 3); e.vz = lerp(e.vz, f[1] * s, dt * 3); kit.vira(e, P.x, P.z, dt, 3); kit.fisica(dt); treme(dt * .9);
      if (Math.random() < .5) areia(e.x + rnd(-1, 1), e.z + rnd(-1, 1), .8);
      if (v.tf > 2.3 && v.tf > (v.n ? 0 : 2.3)) kit.ataca(L.fase > 1 && v.n === 1 && Math.random() < .6 ? 'salto' : 'engole'); },
  aoTombar(L) { const e = L.e; L.v.fundo = 0; e.enterrado = 0; e.invul = 0;
    kit.alvo('chefe_ponto', e.x, e.y, e.z, { cola: () => kit.pt(e, ...GOELA), mult: 1.8, w: 1.4, h: 3.4, cor: [1, .5, .5] }); areia(e.x, e.z, 2); },
  noTombo(L, dt) { const e = L.e; e.y = L.y; e.est = 'ataque'; e.gn = 'bocada'; e.gk = .505 + sen(L.t * 2.2) * .012;
    if (L.dTombo - L.te < .5) e.gk = lerp(.52, 1, 1 - (L.dTombo - L.te) / .5); },
    aoLevantar(L) { for (const q of L.alvos) if (q.tipo === 'chefe_ponto') q.fora = true; L.e.gn = ''; L.v.fora = 3; },
  cenario(L, dt) { const v = L.v, P = G_().player; if (L.est === 'virada') return;
    for (const p of L.perigos) if (p.lento && P.was && P.y < L.y + .5 && hyp(P.x - p.x, P.z - p.z) < p.r) L.lentidao = .12; v.ur -= dt;
    if (v.ur < 0) { v.ur = 9; if (urnas(L).length < 3) { const a = rnd(0, PI2), r = rnd(9, 16); urna(L.x + cos(a) * r, L.z + sen(a) * r); kit.dica('urna'); } }
    if (L.fase > 1 && L.est === 'luta') { v.esc = (v.esc ?? 7) - dt; if (v.esc < 0) { v.esc = 40; kit.capanga('escorpiao', 2, 15); } } },
  virada(L) { const e = L.e; if (typeof Clima !== 'undefined') { L.mudouClima = 1; Clima.muda('areia', 3); } L.v.fora = 0; L.v.fundo = 0; e.enterrado = 0;
    return [{ d: 3.1, a: () => { const f = frente(e.yaw + .6); return [e.x + f[0] * 10, L.y + 1.6, e.z + f[1] * 10]; }, b: () => { const f = frente(e.yaw - .4);
    return [e.x + f[0] * 14, L.y + 4.5, e.z + f[1] * 14]; }, oa: () => [e.x, L.y + 5.4, e.z], fov: [58, 50], ini(j) { kit.ruge(e);
    if (!j) kit.fala(e.def.nome, e.def.falas.fase, 3, { ja: 1 }); }, passo(k) { kit.rugeK(e, k);
    if (Math.random() < .6) { const a = rnd(0, PI2); areia(e.x + cos(a) * 6, e.z + sen(a) * 6, 1.4); } } }]; },
  ceu(L, s, k) { if (L.fase < 2) return; const q = k; s.neblina = Math.min(s.neblina || 1, 2.0);
    s.sun = s.sun.map((v, i) => v * lerp(1, [.95, .66, .42][i], q)); s.hor = s.hor.map((v, i) => lerp(v, [.78, .42, .16][i], q * .5)); },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.6, a: L.p(-3, 1.1, -11), b: L.p(-1, 1.0, -9.5), oa: L.p(0, .4, 0), fov: [50, 42], ini(j) { e.est = 'dorme';
      if (!j) { kit.fala('', e.def.falas.inicio, 2.4); som('tremor', { x: e.x, y, z: e.z }); } }, passo(k, dt) { treme(dt * (1 + k * 2));
      const a = rnd(0, PI2), r = rnd(0, 5) * (1 - k * .5); if (Math.random() < .3 + k * .5) kit.efe('poeira', e.x + cos(a) * r, y, e.z + sen(a) * r,
      { n: .5, cor: [.98, .82, .52], esc: .8 + k }); } },
    { d: 1.4, a: L.p(3.5, .9, -11), b: L.p(4.2, 1.2, -13), oa: L.p(0, 2, 0), ob: L.p(0, 7, -1), fov: [60, 66], ini(j) { e.est = 'parado'; e.enterrado = 0;
      if (!j) { for (let i = 0; i < 10; i++) { const a = i / 10 * PI2; areia(e.x + cos(a) * 2.6, e.z + sen(a) * 2.6, 1.7); } treme(1.3);
      som('impacto', { x: e.x, y, z: e.z, v: 1.2 }); } } },
    { d: 2.8, a: L.p(-4.5, 1.6, -14), b: L.p(3.5, 3.0, -17), oa: L.p(0, 5.6, -1), fov: [58, 50], ini(j) { kit.ruge(e); if (!j) kit.cartaz(3.3); },
      passo(k) { kit.rugeK(e, k); } }]; },
};

// ================================================= GENERAL CARMESIM: duelo de lança, no chão e no ar =================================================
const LANCA = ['arma', [.22, .83, -1.6]], brasa = (x, z, r, d) => kit.poca({ x, z, r, dur: d, tipo: 'fogo', dano: 9, elem: 'fogo' });
const risco = e => { if (!e.pose || !e.pose.W) return; Fx.rastro(e, kit.pt(e, 'arma', [.22, .83, -.2]), kit.pt(e, ...LANCA),
  { cor: kit.luta && kit.luta.fase > 1 ? [1.5, .9, .3] : [1.4, .4, .2], dur: .2 }); };
// Lança cravada: a coluna de ar quente joga o jogador para cima
function crava(x, z, yaw) { const L = kit.luta, v = L.alvos.filter(q => q.tipo === 'chefe_lanca');
  if (v.length > 2) { v[0].fora = true; if (v[0].poca) v[0].poca.dur = v[0].poca.t + .4; } const e = kit.alvo('chefe_lanca', x, L.y, z, { yaw });
  if (!e) return; e.poca = kit.poca({ x, z, r: 1.9, dur: 14, tipo: 'luz', cor: 'luz' }); kit.dica('coluna'); return e; }
Reg.chefe.general_carmesim = {
  reino: null, nivel: 29, raio: 22.5, fases: 2, limiar: [.5], camZ: 1.35, giro: 6.5, pausa: .5, tombo: 6, rugido: 'julgamento', quebraPostura: 2.7, solido: 1,
    ronda: 2.4, levanta: 1.1, cor: [[1, .20, .16], [1, .74, .36]], pressa: 1.12, gatilho: 15,
  provoca: 'Mais um nome para eu carregar.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { estocada: 'A estocada vem numa linha dourada. Apare, ou dê um passo para o lado!',
    roda: 'No giro da lança, apare ou saia de perto. Bater junto é troca ruim!', lanca_fogo: 'Ela mira onde você está indo. Mude de lado na última hora!',
    cruz: 'Quatro riscos, um de cada vez. Olhe a ordem em que eles acendem!',
    julgamento: 'Quando ela junta fogo, corra PARA LONGE. Dez passos. Doze, se der.',
      mergulho: 'Depois do mergulho a lança fica presa no chão. É a melhor hora do mundo!',
      chuva_penas: 'Penas em brasa: continue andando e não olhe para cima!',
    geral: 'A lança cravada solta uma coluna de vento. Suba nela e derrube a general do céu!' },
  dicas: { inicio: 'Ela é rápida! A ponta da lança brilha dourado antes de cada estocada: apare!',
    coluna: 'A lança cravada solta ar quente: entre na luz para voar até ela!', tombo: 'Ela perdeu as asas por um instante! Vai!',
    voo: 'Ela subiu! Use as colunas de luz para alcançá-la no ar!', julga: 'Isso vai pegar metade da arena! Corra para longe!',
    cruz: 'Os riscos mostram por onde ela vai passar!' },
  ataques: {
    estocada: { min: 2, max: 11, cd: 1.6, peso: 3.4, move: 1, apara: 1, arma: LANCA, alcApara: 8, peso_: 34, prep: .62, dur: .30, rec: .5, giro: 9,
      ini(L, e, a) { a.yaw = rumo(e, L.alvo()); aviso.faixa(e.x, e.z, a.yaw, 9.4, 1.9, a.prep, { cor: COR.apara }); },
      bate(L, e) { som('lanca', { x: e.x, y: e.y + 2, z: e.z }); }, passo(L, e, a) { const f = frente(a.yaw); e.yaw = a.yaw; e.vx = f[0] * 27; e.vz = f[1] * 27;
      risco(e); acerta(noCirculo(e.x + f[0] * 1.6, e.z + f[1] * 1.6, 1.35), { dano: 22, elem: 'fogo', emp: 9, sobe: 4 }, a.hits);
      if (Math.random() < .7) kit.efe('fogo', e.x, L.y + .8, e.z, { n: .5, esc: .8 }); }, sai(L, e) { e.vx = e.vz = 0; },
      fim(L, e, a) { const n = L.fase > 1 ? 2 : 1; if ((a.n || 0) < n && dist(e, L.alvo()) < 13) { L.combo = (a.n || 0) + 1; kit.ataca('estocada'); } } },
    roda: { min: 0, max: 5, cd: 2.6, peso: 2.6, apara: 1, arma: LANCA, peso_: 34, ini(L, e, a) { aviso.circulo(e.x, e.z, 5, a.prep, { cor: COR.apara }); },
      sempre(L, e, a) { if (a.t > a.prep * .8 && !a.saiu) risco(e); },
      bate(L, e, a) { acerta(noCirculo(e.x, e.z, 5), { dano: 22, elem: 'fogo', emp: 12, sobe: 5 }, a.hits);
      Fx.corte(e.x, L.y + 1.4, e.z, { yaw: e.yaw, raio: 4.8, arco: 6.2, larg: 1.2, cor: [1.4, .5, .2], dur: .34 }); treme(.3);
      som('vento', { x: e.x, y: e.y + 1, z: e.z }); } },
    lanca_fogo: { min: 7, max: 40, cd: 4.5, peso: 2.4, prep: .85, ini(L, e, a) { a.yaw = rumo(e, L.alvo()); }, sempre(L, e, a) { if (a.feito) return;
      const P = L.alvo(), o = kit.pt(e, ...LANCA); a.yaw = rumo(e, P); if (a.t < a.prep * .8) a.m = [P.x + (P.vx || 0) * .25, P.z + (P.vz || 0) * .25];
      Fx.feixe(o[0], o[1], o[2], a.m[0], L.y + .4, a.m[1], { id: 'mira-chefe', cor: [1, .25, .1], larg: .05, dur: .1 });
      if (!a.av.length) aviso.circulo(a.m[0], a.m[1], 2.2, a.prep + .2, { segue: { get x() { return a.m[0]; }, y: L.y, get z() { return a.m[1]; } } }); },
      bate(L, e, a) { const n = L.fase > 1 ? 3 : 1; for (let i = 0; i < n;
        i++) em(i * .32, () => { const P = L.alvo(), o = kit.pt(e, ...LANCA), X = i ? P.x + (P.vx || 0) * .3 : a.m[0], Z = i ? P.z + (P.vz || 0) * .3 : a.m[1],
        T = Math.max(.22, hyp(X - o[0], Z - o[2]) / 40); if (i) { aviso.circulo(X, Z, 2.2, T + .35); a.av.pop(); }
        em(i ? .35 : 0, () => { som('lanca', { x: o[0], y: o[1], z: o[2] });
        kit.tiro({ x: o[0], y: o[1], z: o[2], vx: (X - o[0]) / T, vy: (L.y - o[1]) / T, vz: (Z - o[2]) / T, r: .5, dano: 24, elem: 'fogo', vida: 1.4,
        malha: 'cf_lanca', esc: 1, yaw: rumo({ x: o[0], z: o[2] }, { x: X, z: Z }), pitch: 1.9, fx(d) { kit.efe('fogo', d.x, d.y, d.z, { n: .5, esc: .7 }); },
        bate(d, alvo) { acerta(q => q !== alvo && noCirculo(X, Z, 2.2)(q), { dano: 20, elem: 'fogo', ox: X, oz: Z, sobe: 6 });
        kit.efe('explosao', X, L.y + .5, Z, { esc: 1.1 }); treme(.35); crava(X, Z, d.yaw); } }); }, 1); }, 1); } },
    cruz: { gn: 'estocada', min: 0, max: 40, cd: 10, peso: 2.2, fase: 2, move: 1, livre: 1, prep: .95, dur: 2.0, rec: .9, ini(L, e, a) { kit.dica('cruz');
      const P = L.alvo(), y0 = rumo(e, P); a.l = []; for (let i = 0; i < 4; i++) { const y = y0 + [0, 2.2, -1.1, 1.4][i], f = frente(y),
      c = [P.x + rnd(-2, 2) * (i ? 1 : 0), P.z + rnd(-2, 2) * (i ? 1 : 0)], A = i ? dentro(L, c[0] - f[0] * 14, c[1] - f[1] * 14, L.r - 1.5) : [e.x, e.z],
      B = dentro(L, c[0] + f[0] * 12, c[1] + f[1] * 12, L.r - 1.5), q = rumo({ x: A[0], z: A[1] }, { x: B[0], z: B[1] }); a.l.push([A, B, q]);
      Fx.circulo(A[0], L.y + .05, A[1], { tipo: 'faixa', yaw: q, comp: hyp(B[0] - A[0], B[1] - A[1]), larg: 2.1, dur: a.prep + i * .5, cor: COR.perigo }); } },
      passo(L, e, a, dt, k) { const n = Math.min(3, Math.floor(k * 4)), q = k * 4 - n, [A, B, y] = a.l[n];
        if (n !== a.i) { a.i = n; a.hits.clear(); som('lanca', { x: e.x, y: e.y + 1, z: e.z }); kit.efe('fogo', A[0], L.y + 1, A[1], { n: 1.5, esc: 1.2 }); }
        const s = Math.min(1, q * 1.8); e.x = lerp(A[0], B[0], s); e.z = lerp(A[1], B[1], s); e.y = L.y; e.vy = 0; e.yaw = y; e.gk = s < 1 ? .5 : .62; risco(e);
        if (s < 1) { acerta(noCirculo(e.x, e.z, 1.6), { dano: 21, elem: 'fogo', emp: 9, sobe: 5 }, a.hits);
        if ((a.pg = (a.pg || 0) - dt) < 0) { a.pg = .07; brasa(e.x, e.z, 1.1, 3); } } } },
    julgamento: { min: 0, max: 12, cd: 14, peso: 2, fase: 2, prep: 1.75, ini(L, e, a) { kit.dica('julga'); aviso.circulo(e.x, e.z, 9.5, a.prep);
      som('carga', { x: e.x, y: e.y + 2, z: e.z }); }, sempre(L, e, a) { if (!a.feito) { const q = rnd(0, PI2), r = rnd(3, 9);
      Fx.parte({ x: e.x + cos(q) * r, y: L.y + rnd(.2, 3), z: e.z + sen(q) * r, vx: -cos(q) * r * 1.5, vz: -sen(q) * r * 1.5, vy: 1, vida: .6, tam: .25,
      tam2: .05, cel: 'brilho', cor: [1, .5, .2], forca: 3 }); } },
      bate(L, e, a) { acerta(noCirculo(e.x, e.z, 9.5), { dano: 32, elem: 'fogo', emp: 18, sobe: 9 }, a.hits);
      kit.efe('explosao', e.x, L.y + 1, e.z, { esc: 3 }); Fx.onda(e.x, L.y + .1, e.z, { raio: 11, cor: [1, .6, .25], dur: .7 });
      for (let i = 0; i < 14; i++) { const q = i / 14 * PI2;
      Fx.coluna(e.x + cos(q) * 7, L.y, e.z + sen(q) * 7, { raio: .8, alt: 8, cor: [1, .4, .15], dur: .8, runas: false }); } treme(1.3);
      som('explosao', { x: e.x, y: L.y, z: e.z, v: 1.2 }); } },
    // ----- no ar -----
    mergulho: { so: 1, livre: 1, prep: 1.0, dur: .32, rec: 1.45, ini(L, e, a) { const P = L.alvo(); a.alv = { x: P.x, y: L.y, z: P.z }; a.p0 = null;
      aviso.circulo(P.x, P.z, 3.6, a.prep + a.dur, { segue: a.alv }); }, sempre(L, e, a, dt) { const P = L.alvo();
      if (a.t < a.prep * .7) { const q = dentro(L, P.x, P.z, L.r - 2), k = 1 - Math.exp(-dt * 9); a.alv.x += (q[0] - a.alv.x) * k;
      a.alv.z += (q[1] - a.alv.z) * k; } if (!a.feito) { e.y = lerp(e.y, L.y + 7.5, dt * 3); e.yaw += angDif(rumo(e, a.alv), e.yaw) * Math.min(1, dt * 9); } },
      bate(L, e, a) { a.p0 = [e.x, e.y, e.z]; som('mergulho', { x: e.x, y: e.y, z: e.z }); },
        passo(L, e, a, dt, k) { const f = frente(e.yaw), X = a.alv.x - f[0] * 1.4, Z = a.alv.z - f[1] * 1.4, q = k * k; e.x = lerp(a.p0[0], X, q);
        e.y = lerp(a.p0[1], L.y, q); e.z = lerp(a.p0[2], Z, q); kit.efe('fogo', e.x, e.y + 1, e.z, { n: 1, esc: 1.1 }); risco(e); }, sai(L, e, a) { e.y = L.y;
        const x = a.alv.x, z = a.alv.z; acerta(noCirculo(x, z, 3.6), { dano: 29, elem: 'fogo', ox: x, oz: z, emp: 13, sobe: 8 }, a.hits);
        kit.efe('explosao', x, L.y + .5, z, { esc: 1.6 }); treme(.8); som('impacto', { x, y: L.y, z });
        kit.anel(x, z, 13, 1.1, { dano: 14, elem: 'fogo', sobe: 5 }, { cor: [1, .55, .2] }); brasa(x, z, 2.6, 5); L.v.voo = 0; e.ar = 0; e.voa = false;
        e.est = 'ataque'; L.v.tv = 0; L.post += 6; }, corta(L, e) { if (L.v.voo) { L.v.voo = 0; e.ar = 0; e.voa = false; } } },
    chuva_penas: { so: 1, livre: 1, est: 'conjura', prep: 1.1, dur: 2.6, rec: .5, bate(L, e) { som('fogo', { x: e.x, y: e.y, z: e.z });
      const n = L.fase > 1 ? 18 : 11; kit.chuva({ n, dt: .14, r: 1.8, aviso: 1.0, segue: 3,
      cai(x, z) { acerta(noCirculo(x, z, 1.8), { dano: 18, elem: 'fogo', ox: x, oz: z, sobe: 6 });
      Fx.coluna(x, L.y, z, { raio: .7, alt: 6, cor: [1, .5, .2], dur: .5, runas: false }); kit.efe('fogo', x, L.y + .3, z, { n: 1.2, esc: 1.1 }); treme(.12);
      } }); } },
  },
  inicio(L) { L.v.voo = 0; L.v.tv = 0; }, semTombo: () => false, caiu(L) { L.e.ar = 0; L.e.voa = false; }, limpa(L) { L.e.voa = false; },
  pensa(L, dt) { const e = L.e, v = L.v, P = L.alvo(), G = G_(); v.tv += dt;
    if (!v.voo) { if (v.tv > (L.fase > 1 ? 11 : 12) && L.pausa < .25) { v.voo = 1; v.tv = 0; v.ta = 1.5; v.na = 0; v.g = Math.random() < .5 ? 1 : -1;
    e.voa = true; e.ar = 1; e.est = 'voa'; som('asas', { x: e.x, y: e.y, z: e.z }); Fx.onda(e.x, L.y + .1, e.z, { raio: 6, cor: [1, .5, .25] });
    kit.dica('voo'); const vivas = L.alvos.filter(q => q.tipo === 'chefe_lanca').length;
    if (vivas < 2) for (let i = 0; i < 2 - vivas; i++) { const a = rnd(0, PI2);
    kit.em(.3 + i * .25, () => { const x = L.x + cos(a + i * 2.6) * 8, z = L.z + sen(a + i * 2.6) * 8; kit.efe('fogo', x, L.y + .5, z, { n: 2 });
    crava(x, z, a); }, 1); } return; } kit.padrao(dt); return; }
    const a = Math.atan2(e.z - P.z, e.x - P.x) + .9 * v.g, r = 7.5, q = dentro(L, P.x + cos(a) * r, P.z + sen(a) * r, L.r - 2), dx = q[0] - e.x,
      dz = q[1] - e.z, l = hyp(dx, dz) || 1, s = Math.min(8, l * 2); e.vx = lerp(e.vx, dx / l * s, dt * 3); e.vz = lerp(e.vz, dz / l * s, dt * 3);
      e.x += e.vx * dt; e.z += e.vz * dt; e.y = lerp(e.y, L.y + 4.9 + sen(L.t * 1.8) * .4, dt * 2.2); kit.vira(e, P.x, P.z, dt, 6); e.est = 'voa'; v.ta -= dt;
      if (Math.random() < .3) kit.efe('brasa', e.x, e.y + 1, e.z, { n: .4 });
    if (v.ta <= 0) { v.ta = rnd(.9, 1.5) / L.vel; v.na++; kit.ataca(v.tv > 8 || v.na >= 4 ? 'mergulho' : v.na % 2 ? 'lanca_fogo' : 'chuva_penas'); } },
  // Coluna de ar: lança o jogador. Acertá-la no ar abala o dobro e a derruba
  cenario(L, dt) { const P = G_().player, v = L.v, e = L.e; v.pul = Math.max(0, (v.pul || 0) - dt);
    for (const q of L.alvos) if (q.tipo === 'chefe_lanca' && !q.fora && v.pul <= 0 && hyp(P.x - q.x, P.z - q.z) < 1.9 && P.y < L.y + 1.5 && L.est === 'luta') {
    v.pul = 1.1; P.vy = e.ar ? 17.5 : 14; P.was = false; som('vento', { x: P.x, y: P.y, z: P.z });
    Fx.coluna(q.x, L.y, q.z, { raio: 1.5, alt: 10, cor: [.4, 1, .8], dur: .7, runas: false });
    if (e.ar) { const d = dist(P, e) || 1, k = Math.min(9, d * 1.25); P.vx += (e.x - P.x) / d * k; P.vz += (e.z - P.z) / d * k; } }
    if (L.fase > 1 && L.est === 'luta') { const q = v.borda ||
      (v.borda = kit.poca({ x: L.x, z: L.z, r: L.r + 1.2, r0: L.r - 1.6, dur: 1e9, tipo: 'fogo', dano: 10, tick: .6, elem: 'fogo', emp: -8 }));
      if (!L.perigos.includes(q)) L.perigos.push(q); v.dia = (v.dia ?? 9) - dt; if (v.dia < 0) { v.dia = 40; kit.capanga('diabrete', 2, 14); } } },
  aoTombar(L) { const e = L.e; L.v.tv = L.v.voo ? 0 : Math.max(L.v.tv, 8); L.v.voo = 0; e.voa = false;
    if (e.ar) { e.ar = 0; L.v.cai = 1; kit.efe('fogo', e.x, e.y + 1, e.z, { n: 3, esc: 1.4 }); } }, noTombo(L, dt) { const e = L.e; e.est = 'dorme';
    if (e.y > L.y + .05) { e.vy = (e.vy || 0) - 30 * dt; e.y = Math.max(L.y, e.y + e.vy * dt);
    if (e.y <= L.y) { e.vy = 0; e.was = true; kit.batidaPedra(e.x, e.z, .9); } } else e.y = L.y; },
  virada(L) { const e = L.e; e.y = L.y; return [{ d: 3.2, a: () => { const f = frente(e.yaw + .5); return [e.x + f[0] * 9, L.y + 1.2, e.z + f[1] * 9]; },
    b: () => { const f = frente(e.yaw - .4); return [e.x + f[0] * 12, L.y + 3.4, e.z + f[1] * 12]; }, oa: () => [e.x, e.y + 3.0, e.z], fov: [48, 50],
    ini(j) { kit.ruge(e); if (j) return; kit.fala(e.def.nome, e.def.falas.fase, 3.2, { ja: 1 });
    for (let i = 0; i < 6; i++) kit.em(.5 + i * .12, () => { const a = i / 6 * PI2;
    Fx.coluna(e.x + cos(a) * 6, L.y, e.z + sen(a) * 6, { raio: .6, alt: 9, cor: [.8, .28, .10], dur: 1, runas: false }); }, 1); }, passo(k) { kit.rugeK(e, k);
    if (Math.random() < .3) kit.efe('brasa', e.x + rnd(-2.5, 2.5), e.y + rnd(.5, 4), e.z + rnd(-2.5, 2.5), { n: 1 }); } }]; },
  ceu(L, s, k) { if (L.fase < 2) return; const q = k; s.hor = s.hor.map((v, i) => lerp(v, [.85, .16, .05][i], q * .6));
    if (s.mei) s.mei = s.mei.map((v, i) => lerp(v, [.38, .05, .05][i], q * .6)); s.amb = s.amb.map((v, i) => v * lerp(1, [1.25, .95, .9][i], q)); },
  chegada(L) { const e = L.e, y = L.y; return [
    { d: 2.3, a: L.p(-1.6, 1.3, -4.6), b: L.p(-.8, 1.5, -4.0), oa: L.p(0, 1.3, 0), ob: L.p(0, 2.2, 0), fov: [44, 38], ini(j) { if (j) return; e.est = 'dorme';
      som('sino', { x: e.x, y, z: e.z, v: .6 }); }, passo(k) { if (Math.random() < .5) kit.efe('brasa', e.x + rnd(-2, 2), y + .2, e.z + rnd(-2, 2), { n: .6 });
      } },
    { d: 2.2, a: L.p(2.2, .8, -6), b: L.p(3.0, 1.4, -7.5), oa: L.p(0, 2.2, 0), ob: L.p(0, 4.6, 0), fov: [50, 54], ini(j) { e.est = 'voa';
      if (!j) { som('asas', { x: e.x, y, z: e.z }); Fx.onda(e.x, y + .1, e.z, { raio: 8, cor: [1, .4, .2] }); kit.fala(e.def.nome, e.def.falas.inicio, 4); } },
      passo(k) { e.y = y + smooth(0, 1, k) * 2.6; kit.efe('brasa', e.x + rnd(-2, 2), y + rnd(0, 3), e.z + rnd(-2, 2), { n: .5 }); } },
    { d: 2.4, a: L.p(-2.6, 1.6, -9), b: L.p(2.4, 2.4, -10), oa: L.p(0, 2.6, 0), fov: [46, 44], ini(j) { if (!j) kit.cartaz(3.2); },
      passo(k) { e.y = y + 2.6 * (1 - smooth(.35, .6, k)); if (k > .6) { if (!L.v.ch) { L.v.ch = 1; Fx.onda(e.x, y + .1, e.z, { raio: 7, cor: [1, .5, .25] });
      treme(.5); } kit.ruge(e); kit.rugeK(e, Math.min(.85, (k - .6) * 2.1)); } if (k >= 1) e.y = y; } }]; },
};
// no ar o golpe vale mais: abala a postura e, cheia, a derruba
Bus.on('feriu', (e, g) => { const L = kit.luta; if (!L || e.remoto || L.k !== 'general_carmesim' || e !== L.e || !e.ar || L.est !== 'luta') return; const P = G_().player;
  if (P.y > L.y + 2 && g.de === P) { L.post += 30; L.tPost = 0; Fx.numero(e.x, e.y + 3.6, e.z, 'NO AR!', { cor: [.5, 1, .85], tam: 1.1, vx: 0 }); }
  if (L.post >= 100) kit.tomba(7, { texto: 'DERRUBADA!' }); });
})();

// ================================================= REI SEM NOME: duelo, cidade em pedaços, sombra =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme, aviso, acerta, noCirculo, noCone, naFaixa, COR } = kit, em = (...a) => kit.em(...a),
  PI2 = Math.PI * 2, hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
const G_ = () => kit.G, LAM = ['arma', [.235, .83, -1.3]], AZ = [.45, .8, 1.5], RO = [1.5, .4, 1.1], tom = () => kit.luta && kit.luta.fase > 1 ? RO : AZ;
const risco = e => { if (!e.pose || !e.pose.W) return; Fx.rastro(e, kit.pt(e, 'arma', [.235, .83, -.15]), kit.pt(e, ...LAM), { cor: tom(), dur: .18 }); };
const chia = (x, y, z, s = 1) => { kit.efe('estatica', x, y, z, { n: 1.2 * Math.min(1.5, s), esc: Math.min(1.05, .45 + s * .35) }); };
const prende = (L, x, z, m = L.r - 1.5) => { const d = hyp(x - L.x, z - L.z); return d > m ? [L.x + (x - L.x) * m / d, L.z + (z - L.z) * m / d] : [x, z]; };
function some(L, x, z) { const e = L.e; chia(e.x, e.y + 1, e.z, 1.2); const q = prende(L, x, z); e.x = q[0]; e.z = q[1]; e.y = L.y + .02; e.vy = 0;
  chia(e.x, e.y + 1, e.z, 1.2); som('estatica', { x: e.x, y: e.y + 1, z: e.z }); }
// abre distância num piscar de estática, sem sair da arena
function recua(L, d) {
  const e = L.e, f = frente(rumo(e, L.alvo())), x = e.x - f[0] * d, z = e.z - f[1] * d;
  if (hyp(x - L.x, z - L.z) < L.r - 2) some(L, x, z); else some(L, L.x + (L.x - e.x) * .5, L.z + (L.z - e.z) * .5);
}
// Pedaços da cidade que ele lembra, flutuando em volta da torre
const PEDACOS = ['cf_cidade0', 'cf_cidade1', 'cf_cidade2', 'cf_rua'];
function rasga(L) { if (L.v.cid) return; L.v.cid = []; for (let i = 0; i < 15; i++) { const a = i / 15 * PI2 + rnd(-.15, .15), r = rnd(27, 44), y = rnd(-7, 15),
  d = kit.peca({ malha: PEDACOS[i % 4], x: L.x + cos(a) * r, y: L.y + y - 40, z: L.z + sen(a) * r, yaw: rnd(0, 6), roll: rnd(-.5, .5), pitch: rnd(-.35, .35),
  esc: rnd(.9, 1.7), a, r, h: y, v: rnd(.014, .035), f: rnd(0, 6),
    passo(q, dt) { q.a += q.v * dt; const k = smooth(0, 2.4, q.t - i * .09), c = q.cai ? (q.tc = (q.tc || 0) + dt) : 0; q.x = L.x + cos(q.a) * q.r;
      q.z = L.z + sen(q.a) * q.r; q.y = L.y + q.h - 40 * (1 - k) + sen(L.t * .5 + q.f) * .8 - c * c * 9; q.yaw += dt * q.v * 2; q.roll += dt * .012;
      if (c > 3) q.fora = true; } }); L.v.cid.push(d); } }
// Um pedaço cai em cima do jogador
function desaba(x, z, T) { const L = kit.luta; aviso.circulo(x, z, 3.3, T); L.atq && L.atq.av.pop();
  kit.peca({ malha: PEDACOS[rndi(0, 3)], x, y: L.y + 30, z, yaw: rnd(0, 6), roll: rnd(-.3, .3), esc: .85, vida: T + .02,
  passo(d, dt) { const k = Math.min(1, d.t / T); d.y = L.y + 2 + 30 * (1 - k * k); d.yaw += dt * .8; } });
  em(T, () => { acerta(noCirculo(x, z, 3.3), { dano: 24, elem: 'eter', ox: x, oz: z, emp: 12, sobe: 8 }); chia(x, L.y + 1.2, z, 2.2);
  kit.efe('explosao', x, L.y + .8, z, { esc: 1.5, cor: [1, .4, .85] }); kit.efe('fumaca', x, L.y + .5, z, { n: 1.5, esc: 1.3 }); treme(.6);
  som('impacto', { x, y: L.y, z }); kit.poca({ x, z, r: 2.6, dur: 5, tipo: 'estatica', dano: 9, elem: 'eter' }); }, 1); }
const ruidos = (L, n) => kit.capanga('ruido', n, 14);
Reg.chefe.rei_sem_nome = {
  reino: null, nivel: 33, raio: 22.5, fases: 3, limiar: [.66, .33], camZ: 1.15, giro: 8, pausa: .45, tombo: 5.5, rugido: 'apagao', quebraPostura: 3.1,
    solido: 1, ronda: 1.7, levanta: .9, cor: [[.34, .62, 1], [1, .42, .86]], pressa: 1.1, gatilho: 13,
  provoca: 'Durma. Eu aviso quando for a sua estação.',
  // o que o Pip diz na porta da arena depois de uma derrota: a lição do golpe que derrubou (geral vale a partir da segunda)
  licoes: { corte: 'Ele corta duas vezes, às vezes três. Conte antes de responder!', passo: 'Quando ele some, está atrás de você. Sempre atrás. Vire e apare!',
    onda: 'O corte que voa dá para rebater! Bata nele quando chegar perto.', cortes: 'Na dança de cortes, saia do círculo e espere a música acabar.',
    ultimo_trem: 'Ouviu o apito, saia dos trilhos. Trem não desvia de ninguém.', desaba: 'Os prédios caem onde você está. Não fique admirando!',
      maos: 'Olhe a sombra das mãos no chão. As duas não caem juntas!', apagao: 'Quando tudo escurece, corra para um poste aceso. Qualquer um!',
    geral: 'Ele luta igual a você: apara, espera, responde. Então faça primeiro.' },
  dicas: { inicio: 'É um duelo! Espere o brilho dourado e apare. Quando ele some, ele volta pelas suas costas!', tombo: 'Ele perdeu o passo! Agora!',
    trem: 'O ÚLTIMO TREM! Saia dos trilhos!', estatica: 'A estática está comendo o chão! Não pise nela!',
    luz: 'As luzes vão apagar! Corra para um poste aceso!', maos: 'As mãos da sombra! Olhe para o chão, não para ele!',
    onda: 'Corte que voa: esquive de lado, ou rebata com o seu!' },
  ataques: {
    corte: { min: 0, max: 3.6, cd: .9, peso: 3.4, apara: 1, arma: LAM, alcApara: 5, peso_: 26, giro: 10, prep: .55,
      ini(L, e, a) { aviso.cone(e.x, e.z, a.yaw, 3.9, 2.6, a.prep, { cor: COR.apara }); const n = L.fase > 1 ? 2 : 1; if ((a.n || 0) < n) a.rec *= .35; },
      sempre(L, e, a) { if (a.t > a.prep * .75 && !a.saiu) risco(e); },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 3.9, 2.6), { dano: 21, elem: 'eter', emp: 7 }, a.hits);
      Fx.corte(e.x, L.y + 1.2, e.z, { yaw: a.yaw, giro: (a.n || 0) % 2 ? .5 : -.4, sentido: (a.n || 0) % 2 ? 1 : -1, raio: 3.6, arco: 2.7, larg: .9, cor: tom(),
      dur: .22 }); som('espada', { x: e.x, y: e.y + 1, z: e.z }); }, passo(L, e, a, dt) { const f = frente(a.yaw); e.x += f[0] * 4 * dt; e.z += f[1] * 4 * dt;
      },
      fim(L, e, a) { const n = L.fase > 1 ? 2 : 1; if ((a.n || 0) < n && dist(e, L.alvo()) < 5.5) { L.combo = (a.n || 0) + 1; kit.ataca('corte'); } } },
    passo: { min: 3, max: 26, cd: 3.2, peso: 2.8, colado: 1, livre: 1, apara: 1, arma: LAM, alcApara: 5, peso_: 32, prep: .82, dur: .18, rec: .55, giro: 14,
      ini(L, e, a) { const P = L.alvo(), y = rumo(P, e) + Math.PI; a.c = 0; chia(e.x, e.y + 1, e.z, 1); som('estatica', { x: e.x, y: e.y + 1, z: e.z });
      a.lado = y; }, sempre(L, e, a) { const P = L.alvo(); if (!a.c && a.t > a.prep * .42) { a.c = 1;
      const f = frente(P.yaw), q = prende(L, P.x - f[0] * 2.6, P.z - f[1] * 2.6); some(L, q[0], q[1]); a.yaw = e.yaw = rumo(e, P);
      aviso.cone(e.x, e.z, a.yaw, 3.8, 2.4, a.prep * .58, { cor: COR.apara }); }
      if (a.c && a.t < a.prep * .8) { a.yaw = rumo(e, P); if (a.av[0]) a.av[0].yaw = a.yaw; } e.yaw = a.yaw; e.oculto = !a.c && a.t > a.prep * .2;
      if (a.t > a.prep * .8 && !a.saiu) risco(e); G_().ents.fisica(e, 1 / 60, false); },
      bate(L, e, a) { acerta(noCone(e.x, e.z, a.yaw, 3.8, 2.4), { dano: 24, elem: 'eter', emp: 8 }, a.hits);
        Fx.corte(e.x, L.y + 1.2, e.z, { yaw: a.yaw, raio: 3.5, arco: 2.5, larg: 1, cor: tom(), dur: .22 }); som('espada', { x: e.x, y: e.y + 1, z: e.z }); },
        corta(L, e) { e.oculto = false; } },
    onda: { min: 5, max: 40, cd: 3.4, peso: 2.4, colado: 1, ini(L, e) { kit.dica('onda'); if (dist(e, L.alvo()) < 5) recua(L, 6.5); },
      bate(L, e, a) { const n = L.fase > 1 ? 3 : 1; for (let i = 0; i < n;
      i++) em(i * .24, () => { const P = L.alvo(), y = rumo(e, P) + (i ? (i % 2 ? .22 : -.22) : 0), f = frente(y);
      som('espada', { x: e.x, y: e.y + 1, z: e.z, p: .8 }); Fx.corte(e.x, L.y + 1.2, e.z, { yaw: y, raio: 2.6, arco: 3, larg: .9, cor: tom(), dur: .2 });
          kit.tiro({ x: e.x + f[0] * 1.6, y: L.y + 1, z: e.z + f[1] * 1.6, vx: f[0] * 19, vy: 0, vz: f[1] * 19, r: .95, dano: 21, elem: 'eter', vida: 2, y0: y,
            fx(d) { if ((d.pc = (d.pc || 0) - 1) < 0) { d.pc = 1;
            Fx.corte(d.x - f[0] * 1.5, d.y, d.z - f[1] * 1.5, { yaw: y, raio: 1.9, arco: 2.4, larg: .8, cor: tom(), dur: .1, faiscas: .15 }); }
            const u = kit.ult, t = G_().t; if (!d.amigo && t - u.golpe < .2 && hyp(P.x - d.x, P.z - d.z) < 3.2) { d.amigo = 1; d.fura = 1; d.vida = d.t + 1.6;
            Fx.numero(d.x, d.y + 1, d.z, 'REBATEU!', { cor: [1, .86, .36], tam: 1, vx: 0 }); som('aparo', { x: d.x, y: d.y, z: d.z }); kit.lento(.1, .08);
            d.guia = (q, dt) => { const g = [e.x - q.x, e.z - q.z], l = hyp(...g) || 1; q.vx = g[0] / l * 26; q.vz = g[1] / l * 26;
            if (l < 1.3) { q.fora = true; kit.fereChefe(L, .008, [e.x, e.y + 2.4, e.z]); L.post += 14;
            kit.efe('critico', e.x, e.y + 1.2, e.z, { cor: [.6, .9, 1] }); } }; } } }); }); } },
    cortes: { min: 0, max: 6, cd: 8, peso: 2.4, fase: 2, ate: 2, move: 1, apara: 1, arma: LAM, peso_: 40, dur: 1.5,
      ini(L, e, a) { aviso.circulo(e.x, e.z, 4.6, a.prep, { cor: COR.apara }); a.v = -1; }, passo(L, e, a, dt, k) { risco(e);
      const f = frente(rumo(e, L.alvo())); e.vx += (f[0] * 5.5 - e.vx) * dt * 5; e.vz += (f[1] * 5.5 - e.vz) * dt * 5; const n = Math.floor(k * 4.99);
      if (n !== a.v) { a.v = n; a.hits.clear(); Fx.corte(e.x, L.y + .8 + n * .2, e.z,
      { yaw: e.yaw + n, raio: 4.3, arco: 5.4, giro: rnd(-.4, .4), larg: 1, cor: RO, dur: .28 }); som('espada', { x: e.x, y: e.y + 1, z: e.z, p: 1.2 }); }
      acerta(noCirculo(e.x, e.z, 4.3), { dano: 13, elem: 'eter', emp: 5, sobe: 2 }, a.hits); } },
    ultimo_trem: { min: 0, max: 50, cd: 13, peso: 2.6, fase: 2, ini(L, e, a) { kit.dica('trem'); a.yaw = rumo(e, L.alvo());
      const f = frente(a.yaw), d = [cos(a.yaw), -sen(a.yaw)]; a.o = [e.x + d[0] * 2.4 - f[0] * 24, e.z + d[1] * 2.4 - f[1] * 24];
      const P = L.alvo(), lat = (P.x - e.x) * d[0] + (P.z - e.z) * d[1]; e.x += d[0] * (lat - 2.4); e.z += d[1] * (lat - 2.4); const q = prende(L, e.x, e.z);
      e.x = q[0]; e.z = q[1]; a.o = [e.x + d[0] * 2.4 - f[0] * 24, e.z + d[1] * 2.4 - f[1] * 24]; aviso.faixa(a.o[0], a.o[1], a.yaw, 62, 4.0, a.prep);
      som('trem', { x: a.o[0], y: L.y + 2, z: a.o[1], v: 1.2 }); },
      sempre(L, e, a) { e.yaw = a.yaw; if (!a.feito && a.t % .5 < .02) { treme(.15); som('sino', { x: e.x, y: e.y + 2, z: e.z, v: .5 }); } },
        passo(L, e, a, dt, k) { const f = frente(a.yaw), s = 10 + k * 74;
        acerta(naFaixa(a.o[0] + f[0] * (s - 28), a.o[1] + f[1] * (s - 28), a.yaw, 29, 3.4),
        { dano: 34, elem: 'raio', emp: 6, sobe: 9, ox: a.o[0] + f[0] * s, oz: a.o[1] + f[1] * s }, a.hits); treme(.12);
        if (Math.random() < .5) chia(a.o[0] + f[0] * s, L.y + 1, a.o[1] + f[1] * s, 1); } },
    desaba: { gn: 'onda', est: 'conjura', colado: 1, min: 4, max: 50, cd: 9, peso: 2.2, fase: 2, prep: .9, bate(L) { const n = L.fase > 2 ? 5 : 4;
      for (let i = 0; i < n; i++) em(i * .55, () => { const P = L.alvo(), q = prende(L, P.x + (P.vx || 0) * .5, P.z + (P.vz || 0) * .5, L.r - 1);
      desaba(q[0], q[1], 1.25); }, 1); } },
    maos: { min: 0, max: 40, cd: 4, peso: 3, fase: 3, prep: 1.15, ini(L, e, a) { kit.dica('maos'); a.m = []; const P = L.alvo(), f = frente(a.yaw);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, q = prende(L, P.x + f[1] * s * 2.6 + (P.vx || 0) * .3, P.z - f[0] * s * 2.6 + (P.vz || 0) * .3);
      a.m.push(q); aviso.circulo(q[0], q[1], 3.9, a.prep + i * .28); } },
      bate(L, e, a) { a.m.forEach(([x, z], i) => em(i * .28,
      () => { acerta(noCirculo(x, z, 3.9), { dano: 27, elem: 'sombra', ox: x, oz: z, emp: 12, sobe: 8 }, a.hits); chia(x, L.y + 1, z, 2.4);
      kit.efe('sombra', x, L.y + .6, z, { n: 3, esc: 1.6 }); Fx.onda(x, L.y + .1, z, { raio: 6, cor: [1, .3, .8] }); treme(.8);
      som('impacto', { x, y: L.y, z }); kit.anel(x, z, 11, 1.1, { dano: 12, elem: 'sombra', sobe: 5 }, { cor: [1, .4, .9] }); }, 1)); } },
    // Apagão: só quem estiver sob um poste aceso escapa
    apagao: { min: 0, max: 50, cd: 19, peso: 3, fase: 3, prep: 3.6, dur: .5, rec: 1.3, ini(L, e, a) { kit.dica('luz'); a.l = [];
      const P = L.alvo(), a0 = rnd(0, PI2); for (let i = 0; i < 2;
      i++) { const q = prende(L, L.x + cos(a0 + i * Math.PI) * 11, L.z + sen(a0 + i * Math.PI) * 11); a.l.push(q);
      kit.poca({ x: q[0], z: q[1], r: 3.2, dur: a.prep + .7, tipo: 'luz' });
      Fx.coluna(q[0], L.y, q[1], { raio: 2.2, alt: 10, cor: [.9, .7, .35], dur: a.prep + .7, runas: false }); a.pc = a.pc || [];
      a.pc.push(kit.peca({ malha: 'cf_rua', x: q[0], y: L.y - 5, z: q[1], esc: .001, vida: .01 })); } L.v.escuro = 1;
      som('apagao', { x: e.x, y: e.y + 2, z: e.z }); Fx.circulo(L.x, L.y + .05, L.z, { tipo: 'aviso', raio: L.r, dur: a.prep, cor: [.8, .1, .5], forca: .7 });
      },
      sempre(L, e, a) { if (a.feito) return; for (const q of a.l) { Fx.luz(q[0], L.y + 2.6, q[1], 12, [1.6, 1.4, .9], .12);
        if (Math.random() < .08) kit.efe('luz', q[0] + rnd(-2, 2), L.y + rnd(0, 3), q[1] + rnd(-2, 2), { n: .2, cor: [1, .8, .45] }); } },
        bate(L, e, a) { acerta(q => hyp(q.x - L.x, q.z - L.z) < L.r + 1 && !a.l.some(l => hyp(q.x - l[0], q.z - l[1]) < 3.4),
        { dano: 34, elem: 'sombra', emp: 0, sobe: 5 }, a.hits);
        for (let i = 0; i < 12; i++) { const b = rnd(0, PI2), r = rnd(2, L.r), x = L.x + cos(b) * r, z = L.z + sen(b) * r;
        if (!a.l.some(l => hyp(x - l[0], z - l[1]) < 4)) { Fx.raio(x, L.y + 22, z, x, L.y, z, { cor: [1, .3, .8], larg: .2, dur: .4 });
        chia(x, L.y + 1, z, 1.3); } } treme(1.2); som('trovao', { x: L.x, y: L.y, z: L.z, v: 1 }); L.v.escuro = 0; }, corta(L) { L.v.escuro = 0; } },
  },
  inicio(L) { const W = G_().world; for (let z = -24; z <= 24; z++) for (let x = -24; x <= 24; x++) { const d = hyp(x, z); if (d > 24 || d < 15) continue;
    const X = Math.floor(L.x) + x, Z = Math.floor(L.z) + z; if (W.get(X, Math.floor(L.y) - 1, Z) === 0) kit.bloco(X, L.y - 1, Z,
    d > 20 ? 'neon_rosa' : 'obsidiana'); } },
  noTombo(L, dt) { const e = L.e; e.est = 'ataque'; e.gn = 'maos'; e.gk = L.dTombo - L.te < .5 ? 1 - (L.dTombo - L.te) : .6; e.oculto = false;
    G_().ents.fisica(e, dt, false); if (Math.random() < .3) chia(e.x, e.y + 1, e.z, .5); }, aoTombar(L) { L.e.oculto = false; L.v.escuro = 0; },
    aoLevantar(L) { L.e.gn = ''; L.e.gk = 0; }, caiu(L) { L.e.oculto = false; L.v.escuro = 0;
    if (L.v.cid) L.v.cid.forEach((d, i) => { kit.em(.4 + i * .16, () => { d.cai = 1; chia(d.x, d.y, d.z, 2); }, 1); }); },
  // Fase 2: manchas de estática passeiam pelo chão. Fase 3: mais uma, e o chão racha em rosa
  cenario(L, dt) { const v = L.v; if (L.fase < 2 || L.est === 'queda') return; v.man = v.man || []; const n = L.fase > 2 ? 4 : 3;
    while (v.man.length < n) { const i = v.man.length, p = kit.poca({ x: L.x, z: L.z, r: 3.1, dur: 1e9, tipo: 'estatica', dano: 10, tick: .6, elem: 'eter',
    a: i * 2.1, anda(p, dt) { p.a += dt * (.22 + i * .05) * (i % 2 ? -1 : 1); const r = 7 + i * 3.6 + sen(L.t * .3 + i * 2) * 3; p.x = L.x + cos(p.a) * r;
    p.z = L.z + sen(p.a) * r; p.dur = L.e.morto ? p.dur : 1e9; } }); v.man.push(p); kit.dica('estatica'); }
    for (const p of v.man) if (!L.perigos.includes(p) && !L.e.morto) L.perigos.push(p);
    L.chao = L.chao || { a: [1, .05, .5], b: [.3, .9, 1], k: 0 }; L.chao.k = Math.min(L.fase > 2 ? .8 : .45, L.chao.k + dt * .3); v.gl = (v.gl ?? 3) - dt;
      if (v.gl < 0) { v.gl = rnd(1.5, 5); v.gt = .14; } if (v.gt > 0) v.gt -= dt;
      if (L.fase > 2 && L.est === 'luta') { v.ru = (v.ru ?? 9) - dt; if (v.ru < 0) { v.ru = 30; ruidos(L, 2); } }
      v.esc = lerp(v.esc || 0, v.escuro ? 1 : 0, dt * 2.2); },
  ceu(L, s, k) { const v = L.v; if (L.fase < 2) return; const q = k, f3 = L.fase > 2 ? 1 : 0, g = v.gt > 0 ? 1 : 0, e = v.esc || 0;
    const mix = (a, b, t) => a.map((c, i) => lerp(c, b[i], t)); s.hor = mix(s.hor, f3 ? [.55, .02, .22] : [.50, .06, .42], q * .75);
    if (s.mei) s.mei = mix(s.mei, f3 ? [.14, .005, .10] : [.10, .03, .30], q * .75); s.zen = mix(s.zen, f3 ? [.02, .0, .03] : [.02, .01, .09], q * .8);
    if (f3) s.sun = s.sun.map(c => c * .6);
    if (g) { s.hor = [.05, .9, 1]; s.relampago = .35; } if (e > .01) { s.exp = (s.exp ?? 1) * lerp(1, .30, e); s.sat = (s.sat ?? 1) * lerp(1, .7, e);
      s.amb = s.amb.map(c => c * lerp(1, .10, e)); s.sun = s.sun.map(c => c * lerp(1, .04, e)); s.hor = s.hor.map(c => c * lerp(1, .10, e));
      if (s.mei) s.mei = s.mei.map(c => c * lerp(1, .08, e)); s.zen = s.zen.map(c => c * lerp(1, .08, e)); } },
  // Conversas entre as fases: usa Historia quando ela existe; o texto da história tem preferência sobre este
  dialogo: { 2: 'rei_fase2', 3: 'rei_fase3' },
  virada(L, n) { const e = L.e, f = L.d.falas, y = e.yaw, q = (a, r, h) => { const g = frente(y + a); return [e.x + g[0] * r, L.y + h, e.z + g[1] * r]; };
    e.oculto = false; if (n === 2) return [
      { d: 2.4, a: () => q(.5, 3.6, 1.3), b: () => q(.2, 2.7, 1.6), oa: () => [e.x, e.y + 1.55, e.z], fov: [40, 34], ini(j) { e.est = 'parado';
        if (!j) kit.fala(L.d.nome, f.fase, 2.8, { ja: 1 }); }, passo(k) { if (Math.random() < .2) chia(e.x, e.y + 1.4, e.z, .4); } },
      { d: 3.8, a: L.p(-3, 3, -13), b: L.p(2.5, 6.5, -19), oa: () => [e.x, L.y + 3, e.z], ob: () => [L.x, L.y + 7, L.z], fov: [56, 66], ini(j) { kit.ruge(e);
        rasga(L); if (j) return; treme(1.2); som('trovao', { x: L.x, y: L.y, z: L.z });
        for (let i = 0; i < 10; i++) kit.em(i * .16, () => { const a = rnd(0, PI2), r = rnd(6, 21), x = L.x + cos(a) * r, z = L.z + sen(a) * r;
        Fx.raio(x, L.y + 26, z, x, L.y, z, { cor: [1, .35, .85], larg: .22, dur: .4 }); chia(x, L.y + 1, z, 1.6); }, 1); }, passo(k) { kit.rugeK(e, k);
        treme(.02); } }];
    return [
      { d: 2.4, a: () => q(-.4, 3.4, .9), b: () => q(-.2, 3.0, 1.2), oa: () => [e.x, e.y + 1.5, e.z], fov: [42, 38], ini(j) { e.est = 'parado';
        if (!j) kit.fala(L.d.nome, f.fase3, 3.2, { ja: 1 }); },
        passo() { if (Math.random() < .4) kit.efe('sombra', e.x + rnd(-1, 1), L.y + .3, e.z + rnd(-1, 1), { n: .6 }); } },
      { d: 3.8, a: () => q(.15, 8, 1.6), b: () => q(-.25, 14.5, 3.4), oa: () => [e.x, L.y + 2.4, e.z], ob: () => [e.x, L.y + 6.5, e.z], fov: [56, 60],
        ini(j) { kit.ruge(e); if (j) return; treme(1.3); som('rugido', { x: e.x, y: L.y + 5, z: e.z, v: 1.3 }); ruidos(L, 2); }, passo(k) { kit.rugeK(e, k);
        treme(.03); if (Math.random() < .3) { const a = rnd(0, PI2), r = rnd(3.5, 7);
        kit.efe('sombra', e.x + cos(a) * r, L.y + .3, e.z + sen(a) * r, { n: .5, esc: 1 }); } } }]; },
  chegada(L) { const e = L.e, y = L.y; e.est = 'parado'; return [
    { d: 2.8, a: L.p(1.4, 1.2, 4.2), b: L.p(.7, 1.6, 3.2), oa: L.p(0, 1.5, 0), ob: L.p(0, 1.6, -6), fov: [44, 48], ini(j) { e.yaw = L.yaw0; e.est = 'parado';
      if (!j) { kit.fala(L.d.nome, e.def.falas.inicio, 4.6); som('trem', { x: e.x, y, z: e.z, v: .5 }); } },
      passo() { if (Math.random() < .12) chia(e.x, e.y + 1.4, e.z, .4); } },
    { d: 2.2, a: L.p(-2.2, 1.4, -3.4), b: L.p(-1.6, 1.6, -2.7), oa: L.p(0, 1.6, 0), fov: [36, 32], ini() { e.est = 'parado'; } },
    { d: 2.6, a: L.p(2.6, 1.0, -5.2), b: L.p(1.8, 1.8, -7.5), oa: L.p(0, 1.8, 0), ob: L.p(0, 3.2, 0), fov: [48, 52],
      ini(j) { if (!j) { kit.cartaz(3.6); chia(e.x, e.y + 1, e.z, 1.6); treme(.4); } }, passo(k) { e.est = 'ataque'; e.gn = 'corte';
      e.gk = Math.min(.36, k * .5); if (k >= 1) { e.est = 'parado'; e.gn = ''; } } }]; },
  // Queda: a coroa cai, a cidade se desfaz em luz, e ele lembra
  queda(L, P_, a0) { const e = L.e, f = e.def.falas; return [
    { d: 1.6, a: P_(a0 + .4, 4.2, 1.6), b: P_(a0 + .2, 3.6, 1.7), oa: [e.x, L.y + 1.2, e.z], fov: [40, 38] },
    { d: 3.4, a: P_(a0 - .5, 5.5, .8), b: P_(a0 - .9, 6.5, 1.4), oa: [e.x, L.y + .9, e.z], fov: [44, 40],
      ini(j) { if (!j) { kit.lento(.45, 3.2); kit.fala(L.d.nome, 'Escuta. O anúncio... ela disse o meu nome.', 3.2, { ja: 1 }); } },
      passo() { if (Math.random() < .4) kit.efe('luz', e.x + rnd(-1, 1), L.y + .4, e.z + rnd(-1, 1), { n: .7, cor: [.7, .85, 1] }); } },
    { d: 3.6, a: P_(a0 - 1.2, 8, 2.4), b: P_(a0 - 1.8, 15, 8), oa: [e.x, L.y + 1, e.z], ob: [L.x, L.y + 6, L.z], fov: [50, 60],
      ini(j) { if (!j) kit.fala(L.d.nome, f.fim, 3.6, { ja: 1 }); }, passo() { const a = rnd(0, PI2), r = rnd(0, 20);
      kit.efe('luz', L.x + cos(a) * r, L.y + rnd(0, 2), L.z + sen(a) * r, { n: .6, cor: Math.random() < .5 ? [.6, .9, 1] : [1, .7, .9] }); } }]; },
};
const padrao = {
  rei_fase2: { inicio: 'a', nos: { a: { quem: 'rei_sem_nome', expr: 'triste', fala: 'Em que vagão você dormiu?',
    opcoes: [{ t: 'No último.', vai: 'b' }, { t: 'Não lembro.', vai: 'c' }] },
    b: { quem: 'rei_sem_nome', expr: 'triste', fala: 'Eu também. Do lado da janela que não abria.', vai: 'd' },
    c: { quem: 'rei_sem_nome', expr: 'triste', fala: 'É assim que começa. Primeiro o vagão. Depois a rua. Depois o rosto da sua mãe.', vai: 'd' },
    d: { quem: 'rei_sem_nome', expr: 'bravo', fala: 'Olhe. Reconstruí a cidade inteira de cabeça. Diga que não está igual!', vai: null } } },
  rei_fase3: { inicio: 'a', nos: { a: { quem: 'rei_sem_nome', expr: 'triste', fala: 'Séculos. Ninguém ligou perguntando por mim.',
    opcoes: [{ t: 'Eu estou perguntando. Qual é o seu nome?', vai: 'b' }, { t: 'Acabou. Largue a espada.', vai: 'c' }] },
    b: { quem: 'rei_sem_nome', expr: 'surpreso', fala: '...', vai: 'd' },
    c: { quem: 'rei_sem_nome', expr: 'bravo', fala: 'Acabou há muito tempo. Eu só não desci.', vai: 'd' },
    d: { quem: 'rei_sem_nome', expr: 'bravo', fala: 'Ela responde por mim agora. A minha sombra.', vai: null } } },
};
kit.dialogosRei = padrao;
})();

// ================================================= SELOS: pedras das arenas e das capitais =================================================
(() => {
const kit = Reg.kitChefe, { rumo, dist, som, treme, REINO_ITEM } = kit, PI2 = Math.PI * 2, hyp = Math.hypot, sen = Math.sin, cos = Math.cos;
  let G = null, perto = [];
const corDe = r => { const c = (REINOS[r] || { cor: 0xffd873 }).cor; return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; },
  PONTOS = ['a leste', 'a sudeste', 'ao sul', 'a sudoeste', 'a oeste', 'a noroeste', 'ao norte', 'a nordeste'];
const onde = (x, z) => { const P = G.player, d = hyp(x - P.x, z - P.z), a = Math.atan2(z - P.z, x - P.x);
  return `${Math.round(d / 10) * 10} passos ${PONTOS[((Math.round(a / (PI2 / 8)) % 8) + 8) % 8]}`; };
const chefeDo = r => Object.keys(Reg.chefe).find(k => Reg.chefe[k].reino === r),
  arenaDe = m => G.world.marcasPerto(m.x, m.z, 46, 'chefe').find(q => Reg.chefe[q.quem]);
// 'de Solária', 'de Hanamori'...: o nome curto vem do próprio medalhão
const terra = r => { const it = Reg.item[REINO_ITEM[r]]; return it ? it.name.replace(/^Selo /, '') : 'de Auren'; };
const diz = (t, q) => { kit._.telaCria(); kit.fala(q || 'Pedra do selo', t, 0, { ja: 1 }); };
kit.temSelo = r => !!REINO_ITEM[r] && G.player.bag.count(REINO_ITEM[r]) > 0; kit.seloRestaurado = r => !!kit.registro.restaurados[r];
function toca(m) {
  const a = arenaDe(m), r = m.reino, cor = corDe(r), P = G.player; if (kit.luta) return true; Fx.onda(m.x, m.y + .5, m.z, { raio: 3, cor, dur: .6 });
    kit.efe('luz', m.x, m.y + 1.2, m.z, { n: 1.4, cor }); som('selo', { x: m.x, y: m.y, z: m.z, v: .6 });
  if (a) { const nome = Reg.bicho[a.quem].nome, f = kit.registro.feitos[a.quem]; if (!f || !f.n) { diz(`A pedra está fria. ${nome} ainda guarda este selo.`);
    return true; } if (f.eco && kit.dormindo && kit.dormindo.eco) { kit.dormindo.pronto = 1;
    diz(`O Eco de ${nome} abriu os olhos. Entre no círculo quando quiser lutar.`); treme(.5); const e = kit.dormindo.e;
    Fx.coluna(e.x, e.y, e.z, { raio: 2, alt: 16, cor: Reg.chefe[a.quem].cor[0], dur: 2.4 }); return true; }
    P.cura && P.cura(P.hpMax); diz(`Você venceu ${nome}. Durma uma noite, e o eco dele volta para uma revanche.`); return true; }
  if (kit.seloRestaurado(r)) { P.cura && P.cura(P.hpMax); diz(`O selo ${terra(r)} está em paz. O reino respira mais leve.`); return true; }
  if (kit.temSelo(r)) { restaura(m); return true; }
  const k = chefeDo(r), lug = k && Atlas.lugares(G.world.seed,
    0).find(q => ({ colosso: 'arena_colosso', oni: 'arena_oni', rainha_espinho: 'arena_rainha', skaldrun: 'arena_dragao', tita_latao: 'arena_tita',
    devorador: 'arena_devorador' })[k] === q.key);
  diz(lug ? `Falta o selo ${terra(r)}. Quem o guarda dorme em ${lug.nome}, a ${onde(lug.x, lug.z)}.` : `A pedra espera um selo que ninguém trouxe ainda.`);
    return true;
}
// Devolver o selo ao trono do reino: a medalha gira sobre a pedra e a luz sobe pela cidade
function restaura(m) {
  const r = m.reino, cor = corDe(r), P = G.player, reg = kit.registro, a0 = Math.atan2(P.z - m.z, P.x - m.x),
    pos = (a, d, h) => [m.x + cos(a) * d, m.y + h, m.z + sen(a) * d];
  const fim = () => { if (reg.restaurados[r]) return; reg.restaurados[r] = 1; Bus.emit('selo', r, 'restaurado');
    if (typeof RPG !== 'undefined') { RPG.xp && RPG.xp(250 + 60 * (P.nivel || 1)); if (RPG.da) { RPG.da('eter', 4); RPG.da('pocao_vida_g', 1); } }
    P.moedas = (P.moedas || 0) + 300; Bus.emit('moedas', 300, P.moedas); P.cura && P.cura(P.hpMax); G.aviso(`O selo ${terra(r)} voltou ao lugar`, 'bom'); };
  const luz = () => { Fx.coluna(m.x, m.y, m.z, { raio: 1.3, alt: 40, cor, dur: 3.6 });
    Fx.circulo(m.x, m.y + .05, m.z, { tipo: 'arcano', raio: 4.5, cor, dur: 4 }); treme(.6); som('selo', { x: m.x, y: m.y, z: m.z, v: 1.2 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; kit.efe('luz', m.x + cos(a) * 3, m.y + .5, m.z + sen(a) * 3, { n: 1, cor }); } };
  if (G.test && !G.forcaCena) { luz(); fim(); return; } P.yaw = Math.atan2(P.x - m.x, P.z - m.z); novo = { r, x: m.x, y: m.y, z: m.z, t: 0, cor };
  kit.cena([{ d: 2.4, a: pos(a0 + .5, 4.2, 1.9), b: pos(a0 + .25, 3.2, 1.7), oa: [m.x, m.y + 1.6, m.z], fov: [46, 40] },
    { d: 3.4, a: pos(a0 - .3, 5, 1.2), b: pos(a0 - .9, 8.5, 1.8), oa: [m.x, m.y + 1.8, m.z], ob: [m.x, m.y + 6, m.z], fov: [50, 62], ini(j) { if (!j) luz();
    } }], fim);
}
let novo = null;
const candidatos = () => { const L = []; if (kit.luta || !G || !G.ready) return L;
  for (const m of perto) if (Math.abs(m.y - G.player.y) < 5) L.push({
  rotulo: kit.temSelo(m.reino) && !arenaDe(m) && !kit.seloRestaurado(m.reino) ? 'Devolver o selo' : 'Tocar', nome: 'Pedra do selo', x: m.x, y: m.y + 1.2,
  z: m.z, raio: 3.4, prio: .4, usa: () => toca(m) });
  const s = kit.dormindo; if (s && s.eco) L.push({ rotulo: 'Despertar', nome: 'Eco de ' + Reg.bicho[s.k].nome, x: s.e.x, y: s.e.y + 1.4, z: s.e.z,
    raio: 5 + s.e.w, usa: () => kit.desafiaEco() }); return L; };
Reg.sistema.push({ nome: 'selos', ordem: 41,
  inicia(g) { G = g; if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor(candidatos); }, novo() { perto = []; novo = null; },
    saiDim() { perto = []; novo = null; },
  devagar(g) { if (!g.ready || g.state === 'titulo') return; const P = g.player; perto = g.world.marcasPerto(P.x, P.z, 44, 'selo'); const s = kit.dormindo;
    if (s && s.eco && s.pronto && g.state === 'jogo' && hyp(P.x - s.m.x, P.z - s.m.z) < (Reg.chefe[s.k].gatilho || 14)) kit.desafiaEco();
    if (s && s.eco && !kit.luta) { const a = rnd(0, PI2), r = s.e.w + rnd(0, 1.5);
      kit.efe('eter', s.e.x + cos(a) * r, s.e.y + rnd(.3, s.e.h * .7), s.e.z + sen(a) * r, { n: .5 }); } },
  atualiza(g, dt) { if (novo && (novo.t += dt) > 8) novo = null; const s = kit.dormindo;
    if (s && s.eco && s.e) s.e.brilho = [.45, .3, 1, .32 + .12 * sen(g.t * 2.2)]; },
  usaBloco(g, uso, h) { if (uso !== 'selo') return false; const m = g.world.marcasPerto(h.x + .5, h.z + .5, 3, 'selo').find(q => Math.abs(q.y - h.y) < 3);
    if (m) return toca(m); diz('Uma pedra de selo sem reino. Alguém a entalhou só para treinar.'); return true; },
  // A medalha gira sobre a pedra de quem já foi restaurado (e, nas arenas vencidas, um fantasma dela)
  desenha(g, R, cam) { for (const m of perto) { const a = arenaDe(m), k = a ? (kit.venceu(a.quem) ? .45 : 0) : kit.seloRestaurado(m.reino) ? 1 : novo &&
    novo.r === m.reino ? smooth(.4, 2.2, novo.t) : 0; if (k < .02) continue; const c = corDe(m.reino), y = m.y + 1.95 + sen(g.t * 1.3) * .09 + (1 - k) * .4,
    s = .62 * (a ? .8 : k);
      kit.malhaEm(R, cam, { malha: 'cf_selo', x: m.x, y, z: m.z, yaw: g.t * .9, esc: s, pal: [0, c],
        ...(a ? { modo: 'cristal', cor: [c[0], c[1], c[2], .5], alfa: .7 } : {}) });
        Reg.kitMonstro.clarao(R, [m.x - cam[0], y - cam[1], m.z - cam[2]], 1.5 * s, c, 0, .5 * k, 'mz_halo');
        g.pl.push({ x: m.x, y, z: m.z, r: 9, c: c.map(v => v * 1.1 * k) }); } } });
kit.tocaSelo = toca;
})();

// ================================================= DRAGÕES LIVRES, O OVO NO BRASEIRO E O FILHOTE =================================================
(() => {
const kit = Reg.kitChefe, { frente, rumo, dist, som, treme } = kit, PI2 = Math.PI * 2, hyp = Math.hypot, sen = Math.sin, cos = Math.cos, abs = Math.abs;
  let G = null, ovo = null, bebe = null, fera = null, visto = -999;
const COR_V = { fogo: [1, .45, .15], gelo: [.45, .82, 1], raio: [.75, .65, 1], eter: [.8, .5, 1] },
  NOME_V = { fogo: 'Dragão de fogo', gelo: 'Dragão de gelo', raio: 'Dragão da tempestade', eter: 'Dragão do éter' }, CHOCA = 150, reg = () => kit.registro;
const COMIDA = { carne_assada: 24, peixe_assado: 20, carne_crua: 14, onigiri: 10, escama_dragao: 60 }, comCena = () => !(G.test && !G.forcaCena),
  pip = (t, s) => { kit._.telaCria(); kit.fala('Pip', t, s || 0); };

// ---------- encontro com um dragão selvagem (o voo e os golpes são de ia.js; aqui fica a cena, a barra e o ovo) ----------
const selvagem = e => e.tipo === 'dragao' && !e.morto && !e.fora && !e.meta && !e.pil && !e.montado && (e.time === 'neutro' || e.time === 'monstro');
function vigiaFera() {
  const P = G.player; if (kit.luta || G.state !== 'jogo') return; let b = null, bd = 130;
    for (const e of G.ents.list) if (selvagem(e)) { const d = hyp(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
  if (fera && (fera.morto || fera.fora || fera !== b && bd < 60 || dist(fera, P) > 95)) { if (G.chefe && G.chefe.ent === fera) G.chefe = null; fera = null; }
    if (!b) return; const v = b.variante || 'fogo';
  if (!b._avistado && bd < 110) { b._avistado = 1; som('dragao', { x: b.x, y: b.y, z: b.z, v: 1.1 });
    Fx.onda(b.x, b.y + 2, b.z, { raio: 16, dur: .9, cor: COR_V[v], normal: [P.x - b.x, P.y - b.y, P.z - b.z] });
    if (G.t - visto > 240) { visto = G.t; pip(sorteia(['Olha para cima! Dragão! Não olha! Olha!',
    `Um ${NOME_V[v].toLowerCase()}! Dizem que quem vence um acha um ovo no ninho.`, 'Aquilo não é nuvem. Nuvem não tem dente.'])); } }
  if (b.alvo === P && bd < 70 && !G.chefe) { fera = b; G.chefe = { ent: b, nome: b.nome || NOME_V[v], titulo: 'Fera livre', fase: 1, fases: 1, livre: 1,
    nivel: b.nivel }; }
}
Bus.on('morreu', (e, de) => { if (!G || e.tipo !== 'dragao' || e.pil || e.montado || e.time === 'aliado') return;
  if (G.chefe && G.chefe.ent === e) G.chefe = null; fera = null; const r = reg(), v = e.variante || 'fogo';
  if (de !== G.player && !(de && de.time === 'aliado')) return; r.nDragoes = (r.nDragoes || 0) + 1; if (r.nDragoes > 1 && Math.random() > .35) return;
  r.ovoVar = v;
  setTimeout(() => { if (!G.ready) return; const q = G.ents.solta('ovo_dragao', 1, e.x, e.y + 1, e.z);
    if (q) { q.vy = 7; Fx.coluna(e.x, e.y, e.z, { raio: .9, alt: 14, cor: COR_V[v], dur: 2.6 }); }
    pip('Ele estava guardando um ovo! Um braseiro bem quente resolve isso.'); }, 1400); });

// ---------- o ovo: braseiro + tempo (ou uma noite de sono) ----------
const BR = () => ID.braseiro; function achaBraseiro() { const P = G.player, W = G.world, X = Math.floor(P.x), Y = Math.floor(P.y), Z = Math.floor(P.z);
  let b = null, bd = 14; for (let y = -1; y < 4; y++) for (let z = -3; z < 4; z++) for (let x = -3; x < 4; x++) if (W.get(X + x, Y + y, Z + z) === BR()) {
  const d = x * x + z * z + y * y * .5; if (d < bd) { bd = d; b = [X + x, Y + y, Z + z]; } } return b; }
function poeOvo(b, v) { const r = reg(); r.dragao = { est: 'ovo', x: b[0], y: b[1], z: b[2], dim: G.dim, t: 0,
  v: v || r.ovoVar || sorteia(['fogo', 'gelo', 'raio', 'eter']) }; r.ovoVar = null; const q = [b[0] + .5, b[1] + 1, b[2] + .5];
  kit.efe('fogo', q[0], q[1], q[2], { n: 2, esc: 1.2 }); Fx.onda(q[0], q[1] + .1, q[2], { raio: 3, cor: [1, .7, .3] });
  som('fogo', { x: q[0], y: q[1], z: q[2] }); pip('Agora é esperar. Ou dormir. Ovo adora quem dorme perto.'); }
Reg.bicho.ovo_chocando = { nome: 'Ovo de dragão', w: .4, h: .9, hp: 1, time: 'neutro', intocavel: 1, voa: 1, peso: 0, longe: 60, golpes: [],
  rotulo: () => 'Escutar',
  interage(e) { const d = reg().dragao; if (!d) return true; const k = d.t / CHOCA;
    pip(k < .25 ? 'Silêncio total. Ele está economizando.' : k < .6 ? 'Tum. Tum. Tem um coraçãozinho aí!' : k < .9 ? 'Ele chutou! Juro que ele chutou!' :
    'Está rachando! Não respira!'); e.mexe = 1; return true; },
  ia(e, dt) { e.mexe = Math.max(0, (e.mexe || 0) - dt); },
  desenha(e, R, cam, g) { const d = reg().dragao; if (!d) return; const k = clamp(d.t / CHOCA, 0, 1), c = COR_V[d.v] || COR_V.fogo,
    tr = (k > .45 ? sm(.97 - k * .08, 1, sen(g.t * 2.1 + sen(g.t * .7) * 3) * .5 + .5) : 0) + (e.mexe || 0), w = sen(g.t * 34) * .10 * tr,
    p = .5 + .5 * sen(g.t * (2 + k * 6));
    kit.malhaEm(R, cam, { malha: 'cf_bandeja', x: e.x, y: e.y - .12, z: e.z, esc: 1 });
      kit.malhaEm(R, cam, { malha: 'cf_ovo', x: e.x, y: e.y - .02 + abs(w) * .3, z: e.z, yaw: e.ph, roll: w, pitch: w * .6, esc: .82 + k * .12 + p * .012,
      pal: [0, c.map(v => .35 + v * .65)], flash: [c[0], c[1], c[2], .02 + k * .10 * p] });
      Reg.kitMonstro.clarao(R, [e.x - cam[0], e.y + .45 - cam[1], e.z - cam[2]], .8 + k * .5, c, 0, .16 + .26 * k * p, 'mz_halo');
    if (Math.random() < .25) kit.efe('brasa', e.x, e.y, e.z, { n: .3, esc: .6 });
      g.pl.push({ x: e.x, y: e.y + .6, z: e.z, r: 7, c: c.map(v => v * (.7 + k * p)) }); } };
const sm = smooth;
function nasce() {
  const r = reg(), d = r.dragao, e = ovo; if (!d || !e || d.nas) return; d.nas = 1; const c = COR_V[d.v] || COR_V.fogo, x = e.x, y = e.y, z = e.z, P = G.player,
    a0 = Math.atan2(P.z - z, P.x - x), pos = (a, l, h) => [x + cos(a) * l, y + h, z + sen(a) * l]; let b = null;
  const abre = () => { if (b) return; e.fora = true; ovo = null; kit.efe('estrela', x, y + .6, z, { n: 2.4, cor: c, esc: 1.4 });
    kit.efe('explosao', x, y + .5, z, { esc: .5, n: .4, cor: c });
    for (let i = 0; i < 9; i++) Fx.parte({ x, y: y + .5, z, vx: rnd(-3, 3), vy: rnd(2, 5), vz: rnd(-3, 3), vida: 1, tam: .2, cel: 'losango',
    cor: c.map(v => .5 + v * .5), grav: 12, colide: 1, giro: rnd(0, 6), vgiro: rnd(-8, 8), soma: 0, luz: 1 }); Fx.luz(x, y + 1, z, 10, c.map(v => v * 2), .8);
    som('shatter', { x, y, z }); som('filhote', { x, y, z });
      r.dragao = { est: 'filhote', v: d.v, g: 0, fome: 0, nome: d.v === 'gelo' ? 'Floco' : d.v === 'raio' ? 'Trovoada' : d.v === 'eter' ? 'Lume' : 'Faísca' };
        b = criaBebe(x, y + .1, z); };
  const fim = () => { if (!b) abre(); G.aviso(`${r.dragao.nome} nasceu! Alimente com carne ou peixe para ele crescer`, 'bom');
    Bus.emit('proeza', 'filhote_dragao'); };
  if (!comCena() || dist(P, e) > 30 || G.state !== 'jogo') { abre(); fim(); return; }
  kit.cena([{ d: 2.3, a: pos(a0 + .4, 3.4, 1.3), b: pos(a0 + .15, 2.5, .9), oa: [x, y + .4, z], fov: [40, 34], passo(k) { e.mexe = k * 1.6;
    if (Math.random() < k * .5) kit.efe('faisca', x, y + .5, z, { n: .6, cor: c }); } },
    { d: 3.2, a: pos(a0 - .2, 2.4, .9), b: pos(a0 - .55, 3.0, 1.0), oa: [x, y + .55, z], fov: [42, 40], ini(j) { abre();
      if (!j && b) { b.pose_ = 'senta'; pip('Oi! Oi! Eu sou o tio! Não morde o tio!', 3); } },
      passo() { if (b) { b.x = x; b.z = z; b.y = y; b.vx = b.vy = b.vz = 0; b.yaw = Math.atan2(x - G.cam0[0], z - G.cam0[2]);
      if (Math.random() < .04) Fx.parte({ x, y: y + 1, z, vy: .8, vida: 1, tam: .22, cel: 'coracao', cor: [1, .5, .7] }); } } }], fim);
}
// ---------- filhote: segue, voa atrás, brinca, cospe faísca, come e cresce ----------
const escB = d => 1.05 + clamp(d.g, 0, 100) / 100 * 1.25;
function criaBebe(x, y, z) { const d = reg().dragao; const e = G.ents.cria('filhote_dragao', x, y, z,
  { segue: true, time: 'aliado', nome: d.nome, var: d.v === 'fogo' || d.v === 'eter' ? '_rubi' : '', meu: 1 }); if (e) { bebe = e; e.escala = escB(d); }
  return e; }
const comidaNaMao = () => { const P = G.player, s = P.item, k = s && s.id >= 256 && ITEMS[s.id].key; if (k && COMIDA[k]) return k;
  return Object.keys(COMIDA).filter(q => q !== 'escama_dragao').find(q => P.bag.count(q) > 0) || null; };
function iaBebe(e, dt, g) {
  const P = g.player, W = g.world, d = reg().dragao, dono = e.meu; if (!e.meu && d && d.est === 'filhote' && !bebe) { e.meu = 1; bebe = e; e.segue = true; }
    e.tq = (e.tq || 0) - dt; const D = hyp(P.x - e.x, P.z - e.z), dy = P.y - e.y; if (e.solta_) return;
  if (D > 34 || abs(dy) > 22) { const f = frente(P.yaw); e.x = P.x - f[0] * 2; e.z = P.z - f[1] * 2; e.y = P.y + 1.5; e.vx = e.vy = e.vz = 0;
    kit.efe('estrela', e.x, e.y + .4, e.z, { n: .8 }); }
  let al = null; if (g.state === 'jogo') { let m = 10; for (const q of g.ents.list) if (!q.morto && (q.time === 'monstro' || q.time === 'chefe') &&
    !q.def.intocavel && !q.oculto && q.est !== 'dorme' && !q.deLuta) { const l = dist(q, e);
    if (l < m && hyp(q.x - P.x, q.z - P.z) < 14 && (q.alvo || q.bravo)) { m = l; al = q; } } }
  const voa = e.voando = e.voando ? D > 3.4 || dy > 1.4 || !e.was_ : D > 8 || dy > 2.2 || P.voa || P.planando ||
    (W.em(e.x, e.y + .2, e.z) > 0 && LIQ[W.em(e.x, e.y + .2, e.z)] === 1); e.voa = voa;
  if (e.est === 'ataque') { e.gk += dt / 1.0; if (!e.foi && e.gk > .42) { e.foi = 1;
    if (al || e.mira) { const q = al || e.mira, o = [e.x - sen(e.yaw) * .5, e.y + .7 * e.escala, e.z - cos(e.yaw) * .5],
    v = [q.x - o[0], q.y + q.h * .5 - o[1], q.z - o[2]], l = hyp(...v) || 1, dn = 7 + (P.nivel || 1) * 1.3 + (d ? d.g * .1 : 0), el = d ? d.v : 'fogo';
    if (typeof Combate !== 'undefined' && Combate.projetil) Combate.projetil({ de: e, x: o[0], y: o[1], z: o[2], dir: v.map(k => k / l), vel: 17, grav: 0,
    raio: .35, dano: dn, elem: el, vida: 1.4, aparencia: el === 'gelo' ? 'lanca_gelo' : el === 'raio' ? 'raio' : 'fogo' });
    else g.ents.fere(q, { dano: dn, de: e, elem: el }); som('filhote', { x: e.x, y: e.y, z: e.z, v: .5 }); } }
    if (e.gk >= 1) { e.est = 'parado'; e.gn = ''; e.cdT = rnd(1.4, 2.2); } }
  e.cdT = (e.cdT || 0) - dt; if (al && e.est !== 'ataque' && e.cdT <= 0 && dist(al, e) < 9) { e.est = 'ataque'; e.gn = 'faisca'; e.gk = 0; e.foi = 0;
    e.mira = al; }
  let tx = P.x, tz = P.z, para = 2.3 + e.escala * .5; if (al) { const y = rumo(P, al); tx = P.x - sen(y + 1.1) * 2.6; tz = P.z - cos(y + 1.1) * 2.6; para = .7;
    } else if (D < 5 && e.br) { tx = e.br[0]; tz = e.br[1]; para = .4; }
  const dx = tx - e.x, dz = tz - e.z, l = hyp(dx, dz) || 1, anda = l > para && !e.senta, v = clamp(l * 1.6, 2, voa ? 13 : 7.4),
    k = 1 - Math.exp(-dt * (voa ? 3.5 : 8)); e.vx += ((anda ? dx / l * v : 0) - e.vx) * k; e.vz += ((anda ? dz / l * v : 0) - e.vz) * k;
  const olha = e.est === 'ataque' && e.mira ? e.mira : anda ? { x: tx, z: tz } : P; e.yaw += clamp(angDif(rumo(e, olha), e.yaw), -7 * dt, 7 * dt);
  if (voa) { const alvoY = P.y + 1.5 + sen(g.t * 2 + e.ph) * .3 - (D < 4 ? 1.2 : 0); e.vy += (clamp((alvoY - e.y) * 3, -7, 9) - e.vy) * (1 - Math.exp(-dt * 5));
    W.move(e, dt); if (e.est !== 'ataque') e.est = 'voa'; e.senta = 0; } else { e.vy -= 22 * dt; W.move(e, dt); if (e.wall && e.was && anda) e.vy = 7.2;
    if (e.est !== 'ataque') e.est = anda ? (v > 4 ? 'corre' : 'anda') : e.senta ? 'senta' : 'parado'; } e.was_ = e.was;
  // brincadeiras quando o dono está parado: senta, persegue o próprio rabo, espirra, tira um cochilo à noite
  if (!al && !voa && P.spd < .5 && D < 6) { e.oc = (e.oc || 0) + dt; if (e.tq <= 0) { e.tq = rnd(3, 7); const q = Math.random(); e.br = null; e.senta = 0;
    if (e.oc > 40 && g.sky.night > .5) e.senta = 2; else if (q < .4) e.senta = 1; else if (q < .7) e.br = [P.x + rnd(-3, 3), P.z + rnd(-3, 3)];
    else if (q < .85) { e.vy = 5; som('filhote', { x: e.x, y: e.y, z: e.z, v: .5 }); } else { const f = frente(e.yaw);
    kit.efe('faisca', e.x + f[0] * .5, e.y + .6 * e.escala, e.z + f[1] * .5, { n: 1.4 });
    kit.efe('fumaca', e.x + f[0] * .6, e.y + .6 * e.escala, e.z + f[1] * .6, { n: .5, esc: .4 }); } } if (e.senta === 2) e.est = 'dorme'; } else { e.oc = 0;
    if (P.spd > .5) { e.senta = 0; e.br = null; } }
  if (e.hp < e.hpMax) e.hp = Math.min(e.hpMax, e.hp + dt * 4); if (e.meu && d && d.est === 'filhote') { d.fome = Math.max(0, d.fome - dt);
    d.g = Math.min(100, d.g + dt * .06); e.escala = lerp(e.escala, escB(d), dt);
    if (d.g >= 100 && g.state === 'jogo' && !g.chefe && !al && !e.cresceu) { e.cresceu = 1; vooAdulto(e); } }
}
function interageBebe(e) { const d = reg().dragao, P = G.player, k = comidaNaMao(); if (!e.meu || !d || d.est !== 'filhote') return true;
  if (P.anim) P.anim.acao = 'pega'; e.senta = 1; e.tq = 3; if (!k || d.fome > 0) {
  for (let i = 0; i < 4; i++) Fx.parte({ x: e.x + rnd(-.3, .3), y: e.y + e.h * e.escala, z: e.z + rnd(-.3, .3), vy: rnd(.6, 1.1), vida: 1.1, tam: .24, tam2: .1,
  cel: 'coracao', cor: [1, .5, .7] }); som('filhote', { x: e.x, y: e.y, z: e.z });
  if (k && d.fome > 0) G.aviso(`${d.nome} está de barriga cheia. Mais tarde.`, 'info');
  else if (!k) G.aviso(`${d.nome} cresceu ${Math.floor(d.g)}% do caminho. Ele gosta de carne e peixe.`, 'info');
  d.g = Math.min(100, d.g + (d.fome > 0 ? 0 : .5)); return true; }
  P.bag.take(k, 1); d.g = Math.min(100, d.g + COMIDA[k]); d.fome = k === 'escama_dragao' ? 0 : 40; kit.efe('comer', e.x, e.y + .6 * e.escala, e.z, {});
    kit.efe('cura', e.x, e.y, e.z, { n: .8 }); Fx.numero(e.x, e.y + e.h * e.escala + .4, e.z, `${Math.floor(d.g)}%`, { cor: [1, .85, .4], tam: .9 });
    som('eat', { x: e.x, y: e.y, z: e.z }); return true; }
// Já grande demais para o colo: sobe, some na luz e volta adulto, trazendo o sino
function vooAdulto(b) {
  const r = reg(), d = r.dragao, v = d.v, c = COR_V[v], P = G.player, x = b.x, z = b.z, y = b.y; let e = null; b.solta_ = 1;
    const some_ = () => { if (!b.fora) { b.fora = true; bebe = null; kit.efe('explosao', b.x, b.y + 1, b.z, { esc: 1.6, cor: c });
    kit.efe('estrela', b.x, b.y + 1, b.z, { n: 3, cor: c }); } };
  const def = Object.create(Reg.bicho.dragao); def.ia = null; const f = frente(P.yaw), cx = P.x + f[0] * 11, cz = P.z + f[1] * 11, y0 = P.y,
    vem = k => { if (!e) { e = G.ents.cria('dragao', b.x, b.y + 2, b.z, { variante: v, def, time: 'neutro', voa: true, est: 'voa', meta: 1 }); if (!e) return; }
    const a = k * 7, R_ = 16 * (1 - k); e.x = lerp(x, cx, k) + cos(a) * R_; e.z = lerp(z, cz, k) + sen(a) * R_;
    e.y = y0 + 2 + sen(Math.min(1, k * 1.05) * 3.14) * 15; e.yaw = Math.atan2(sen(a) * R_ * 7 - (cx - x), -(cos(a) * R_ * 7 + (cz - z))); e.vx = e.vz = 6; };
  const fim = () => { some_(); r.dragao = { est: 'adulto', v }; if (typeof Veiculos !== 'undefined') Veiculos.variante = v;
    if (e) { const g0 = e; g0.est = 'voa'; def.ia = (q, dt) => { q.y += dt * 9; q.x -= sen(q.yaw) * 14 * dt; q.z -= cos(q.yaw) * 14 * dt;
    q.tv = (q.tv || 0) + dt; q.alfa = clamp(2 - q.tv * .7, 0, 1); if (q.tv > 2.8) q.fora = true; }; }
    if (!P.bag.count('sino_dragao')) { P.bag.add('sino_dragao', 1); Bus.emit('pegou', ID.sino_dragao, 1); }
    G.aviso(`${d.nome} cresceu! Toque o sino e ele vem de onde estiver`, 'bom'); Bus.emit('proeza', 'dragao_adulto'); };
  if (!comCena()) { fim(); return; } const olho = () => e ? [e.x, e.y + 3, e.z] : [b.x, b.y + 1, b.z];
  kit.cena([{ d: 2.4, a: [x + 2.6, y + 1.3, z + 2.2], b: [x + 3.4, y + 1.6, z + 2.6], oa: () => [b.x, b.y + .8, b.z], fov: [44, 48],
    ini(j) { if (!j) pip(`${d.nome}? Ei, ${d.nome}, onde você vai?`, 3); }, passo(k) { b.est = 'voa'; b.y = y + k * k * 6;
    if (Math.random() < .7) kit.efe('luz', b.x, b.y + .6, b.z, { n: .7, cor: c }); } },
    { d: 5.2, a: () => [P.x - f[0] * 5 + f[1] * 2, P.y + 2.2, P.z - f[1] * 5 - f[0] * 2],
      b: () => [P.x - f[0] * 6 + f[1] * 3, P.y + 2.6, P.z - f[1] * 6 - f[0] * 3], oa: olho, ob: olho, fov: [66, 58], corte: 0, ini(j) { some_();
      if (!j) { som('dragao', { x, y: y + 8, z, v: 1.2 }); treme(.5); } }, passo(k) { vem(smooth(0, 1, k));
      if (e && k > .96) { e.y = y0; e.est = 'parado'; e.voa = false; } } },
    { d: 2.6, a: () => [cx - f[0] * 9 + f[1] * 3, y0 + 1.6, cz - f[1] * 9 - f[0] * 3],
      b: () => [cx - f[0] * 11 - f[1] * 2, y0 + 2.4, cz - f[1] * 11 + f[0] * 2], oa: () => [cx, y0 + 3.4, cz], fov: [52, 48],
      ini(j) { if (e) { e.x = cx; e.z = cz; e.y = y0; e.voa = false; e.yaw = Math.atan2(cx - P.x, cz - P.z); e.est = 'conjura'; e.gn = ''; }
      if (!j) { Fx.onda(cx, y0 + .1, cz, { raio: 10, cor: c }); treme(.8); som('dragao', { x: cx, y: y0, z: cz, v: 1.3 }); } } }], fim);
}
function apronta() { const d = Reg.bicho.filhote_dragao; if (d) { d.ia = iaBebe; d.interage = interageBebe;
  d.rotulo = e => !e.meu ? null : comidaNaMao() && !(reg().dragao && reg().dragao.fome > 0) ? 'Alimentar' : 'Fazer carinho'; }
  if (Reg.bicho.dragao) Reg.bicho.dragao.nome = 'Dragão'; }
apronta();
// nascido numa missão: também é seu
Bus.on('criou', e => { if (!G || e.tipo !== 'filhote_dragao' || e.meu) return; const r = reg(); if (r.dragao && r.dragao.est !== 'ovo') return;
  r.dragao = { est: 'filhote', v: 'gelo', g: 0, fome: 0, nome: e.nome || 'Faísca' }; e.meu = 1; e.segue = true; bebe = e; });
Bus.on('colocou', (x, y, z, id) => { if (!G || id !== ID.ovo_dragao || G.world.get(x, y - 1, z) !== BR()) return; const r = reg();
  if (r.dragao && r.dragao.est !== 'adulto') { pip('Um ovo de cada vez. Eles brigam por atenção.'); return; } G.world.set(x, y, z, 0); poeOvo([x, y - 1, z]);
  });
Bus.on('quebrou', (x, y, z) => { const d = G && reg().dragao;
  if (d && d.est === 'ovo' && d.dim === G.dim && d.x === x && d.y === y && d.z === z) { reg().ovoVar = d.v; reg().dragao = null; if (ovo) ovo.fora = true;
  ovo = null; G.ents.solta('ovo_dragao', 1, x + .5, y + .6, z + .5); } });
const noite = () => { const d = G && reg().dragao; if (!d) return; if (d.est === 'ovo') d.t = Math.max(d.t, CHOCA - 4);
  else if (d.est === 'filhote') d.g = Math.min(100, d.g + 18); }; Bus.on('dormiu', noite); Bus.on('dia', noite);
Reg.sistema.push({ nome: 'ninhada', ordem: 42,
  inicia(g) { G = g; apronta(); if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor((g2, P) => { const d = reg().dragao;
    if (kit.luta || !P.bag.count('ovo_dragao') || (d && d.est !== 'adulto')) return []; const b = achaBraseiro();
    return b ? [{ rotulo: 'Chocar o ovo', nome: 'Braseiro', x: b[0] + .5, y: b[1] + 1.1, z: b[2] + .5, raio: 3.6, prio: .6,
    usa: () => { if (P.bag.take('ovo_dragao', 1)) poeOvo(b); return true; } }] : []; }); },
  pronto: apronta, novo() { ovo = bebe = fera = null; visto = -999; }, saiDim() { ovo = null; },
  devagar(g, dt) { if (g.state === 'titulo' || !g.ready) return; const d = reg().dragao; vigiaFera();
    if (d && d.est === 'ovo') { if (ovo && (ovo.fora || !g.ents.list.includes(ovo))) ovo = null;
    if (d.dim === g.dim) { const P = g.player, l = hyp(P.x - d.x, P.z - d.z); if (g.state === 'jogo') d.t += (dt || .4) * (l < 60 ? 1 : .5);
    if (!ovo && l < 70 && g.world.chunk(d.x, d.z)) ovo = g.ents.cria('ovo_chocando', d.x + .5, d.y + 1, d.z + .5, { yaw: 0 });
    if (d.t >= CHOCA && ovo && l < 40 && g.state === 'jogo' && !g.chefe) nasce(); } else d.t += .2; }
    if (d && d.est === 'filhote' && (!bebe || bebe.fora || !g.ents.list.includes(bebe)) && g.state === 'jogo' && g.player.was) { bebe = null;
      const P = g.player, f = frente(P.yaw); criaBebe(P.x - f[0] * 1.6, P.y + .6, P.z - f[1] * 1.6); } },
  // tocar no ovo solto (bloco do ninho) guarda-o na mochila
  usaBloco(g, uso, h) { if (uso !== 'ovo') return false; if (!g.player.bag.add('ovo_dragao', 1)) { const b = BIOMAS[g.bio];
    reg().ovoVar = b && Reg.bicho.dragao.porBioma[b.key] || reg().ovoVar || null; g.world.set(h.x, h.y, h.z, 0);
    kit.efe('pegou', h.x + .5, h.y + .5, h.z + .5, {}); Bus.emit('pegou', ID.ovo_dragao, 1); som('pop', { x: h.x, y: h.y, z: h.z });
    pip('Um ovo! Ele precisa de fogo: um braseiro serve.'); } return true; } });
Object.assign(kit, { poeOvo, chocaJa: () => { const d = reg().dragao; if (d && d.est === 'ovo') d.t = CHOCA; }, cresceJa: () => { const d = reg().dragao;
  if (d && d.est === 'filhote') d.g = 100; } });
})();
