// Isekai Sandbox — clima: o tempo de cada bioma, com transição suave, e tudo que cai ou flutua no ar.
'use strict';
/* Clima.tipo            tempo atual: limpo nublado chuva tempestade neve nevasca petalas folhas cinzas esporos areia nevoa estrelas chuva_neon brasas
   Clima.k               0..1, quanto da transição para esse tempo já aconteceu
   Clima.muda(tipo, s)   troca em s segundos (padrão 8) e segura por alguns minutos
   Clima.vento           [x, z] do vento em blocos por segundo · Clima.forca: 0 calmo … 3 vendaval · Clima.chove: 0..1
   Eventos: Bus 'clima'(novo, antes) e 'relampago'({ x, y, z, dist, atraso }) — o trovão chega `atraso` segundos depois. Se ninguém
   escutar 'relampago', o próprio clima toca o som 'trovao' na hora certa */
const Clima = (() => {
  // nuv: cobertura · neb: neblina · sol, amb: luz · fecha: céu acinzentado 0..1 · molha: chão molhado · v: vento · sat · tom: tinta da tela · veu: [cor do horizonte, força] · cai: camadas { nome: densidade }
  const T_ = {
    limpo: { nuv: .46, neb: .85, sol: 1, amb: 1, fecha: 0, molha: 0, v: .8, sat: 1.02, cai: {} },
    nublado: { nuv: .98, neb: 1.25, sol: .52, amb: .96, fecha: .42, molha: 0, v: 1.1, sat: .97, cai: {} },
    chuva: { nuv: 1.08, neb: 1.9, sol: .22, amb: .72, fecha: .70, molha: 1, v: 1.4, sat: .95, cai: { chuva: .6, respingo: .7 } },
    tempestade: { nuv: 1.32, neb: 2.4, sol: .08, amb: .46, fecha: .92, molha: 1, v: 2.6, sat: .92, cai: { chuva: 1, respingo: 1, bruma: .5 }, raios: 1 },
    neve: { nuv: .92, neb: 1.7, sol: .55, amb: 1.02, fecha: .38, molha: 0, v: .7, sat: 1, cai: { neve: 1 } },
    nevasca: { nuv: 1.2, neb: 5.2, sol: .30, amb: .95, fecha: .62, molha: 0, v: 3, sat: .94, veu: [.72, .82, .95, .6],
      cai: { neve: 1, rajada: 1, bruma: 1 } },
    petalas: { nuv: .42, neb: .9, sol: 1.03, amb: 1.02, fecha: 0, molha: 0, v: 1.1, sat: 1.05, tom: [1.02, .995, 1.01], cai: { petala: 1 } },
    folhas: { nuv: .5, neb: 1, sol: 1, amb: 1, fecha: 0, molha: 0, v: 1.35, sat: 1.05, tom: [1.03, 1, .97], cai: { folha: 1 } },
    cinzas: { nuv: .95, neb: 2.6, sol: .46, amb: .84, fecha: .45, molha: 0, v: .8, sat: .98, veu: [.40, .13, .08, .78], tom: [1.04, .98, .95],
      cai: { cinza: 1, brasa: .5 } },
    esporos: { nuv: .55, neb: 1.6, sol: .85, amb: 1, fecha: .1, molha: 0, v: .35, sat: 1.05, veu: [.20, .55, .52, .25], cai: { esporo: 1 } },
    areia: { nuv: .16, neb: 5.2, sol: .66, amb: .95, fecha: .1, molha: 0, v: 3.2, sat: 1, veu: [.86, .52, .22, 1], tom: [1.05, 1, .90],
      cai: { areia: 1, bruma: 1 } },
    nevoa: { nuv: .7, neb: 4.2, sol: .62, amb: 1, fecha: .30, molha: .25, v: .3, sat: .96, cai: { bruma: .8 } },
    estrelas: { nuv: .4, neb: .8, sol: 1, amb: 1, fecha: 0, molha: 0, v: .3, sat: 1.04, cai: { estrela: 1 } },
    chuva_neon: { nuv: 1, neb: 1, sol: 1, amb: 1, fecha: 0, molha: 1, v: .9, sat: 1, cai: { neon: 1, respingo: 1 } },
    brasas: { nuv: 1, neb: 1, sol: 1, amb: 1, fecha: 0, molha: 0, v: .6, sat: 1, cai: { brasa: 1, cinza: .6 } },
  };
  // Sorteio por bioma, na ordem de BIOMAS
  const S_ = {
    campos: { limpo: 7, nublado: 1.6, chuva: 1.3, petalas: 1.4, tempestade: .5 }, cerejeiras: { petalas: 7, limpo: 1.6, chuva: 1, nevoa: .7 },
      lume: { esporos: 6, nevoa: 1.2, chuva: 1.2, limpo: 1 }, outono: { folhas: 7, limpo: 1.5, chuva: .8, nevoa: .9 },
    dunas: { limpo: 6.5, areia: 2 }, canion: { limpo: 6, nublado: 1.4, areia: .9, tempestade: .6 }, boreal: { neve: 5, limpo: 3.4, nevasca: .9, nublado: 1 },
      geleiras: { neve: 4, nevasca: 2, limpo: 2.6 }, pantano: { nevoa: 4, chuva: 2.6, esporos: 1.8, tempestade: 1 },
    brasas: { cinzas: 8, limpo: .6 }, costa: { limpo: 6.5, nublado: 1.4, chuva: 1.3, tempestade: .9 }, umbral: { nevoa: 3, tempestade: 2.2, cinzas: 2,
      nublado: 1.5 }, pilares: { limpo: 5.5, nublado: 1.6, petalas: 1.4, chuva: .9 }, cristal: { estrelas: 4, limpo: 3, esporos: 1 },
  };
  const FIXO = ['', 'brasas', 'estrelas', 'chuva_neon', ''];     // por dimensão
  // O que flutua no ar com tempo bom: [camada, densidade de dia, de noite]
  const AR = { campos: [['polen', .8, .15], ['petala', .16, .10], ['vagalume', 0, 1]], cerejeiras: [['polen', .5, .1], ['petala', .5, .4],
    ['vagalume', 0, .8]], lume: [['esporo', .6, 1], ['vagalume', .2, 1]], outono: [['folha', .4, .3], ['polen', .4, .1], ['vagalume', 0, .5]],
    dunas: [['areia', .10, .06]], canion: [['areia', .07, .04], ['polen', .2, 0]],
    boreal: [['neve', .05, .10]], geleiras: [['neve', .14, .16]], pantano: [['vagalume', .3, 1.2], ['esporo', .3, .4]],
      brasas: [['cinza', .5, .5], ['brasa', .35, .6]], costa: [['polen', .4, 0], ['vagalume', 0, .4]], umbral: [['cinza', .3, .3], ['magia', .5, .9]],
      pilares: [['polen', .8, .1], ['petala', .12, .1], ['vagalume', 0, .6]], cristal: [['estrela', .35, .7], ['polen', .3, .1]] };

  /* Camadas de partículas. n: máximo · cx: caixa em volta da câmera · vel: queda · vt: quanto o vento leva · am: balanço [amplitude, rapidez] · tam: [min, max] · cels · cor A→B
     modo: 0 virada à câmera, 1 riscada na direção do movimento, 2 cartão que rodopia, 3 respingo no chão, 4 rente ao chão, 5 névoa grande · luz: 1 iluminada pelo mundo · soma: 0 cobre, 1 soma */
  const C_ = {
    chuva: { n: 15000, cx: [22, 18], vel: -23, vt: 2.1, am: [0, 0], tam: [.022, .036], est: 1.5, cels: ['risco'], cor: [[.80, .90, 1], [.95, .98, 1]], f: 1,
      a: .62, modo: 1, luz: 1, soma: .35, teto: 1 },
    neon: { n: 12000, cx: [22, 18], vel: -21, vt: .8, am: [0, 0], tam: [.020, .032], est: 1.4, cels: ['risco'], cor: [[.95, .55, 1], [.45, .95, 1]], f: .62,
      a: .5, modo: 1, luz: 0, soma: .7, teto: 1 },
    respingo: { n: 3200, cx: [40, 1], vel: 0, vt: 0, am: [0, 0], tam: [.14, .30], cels: ['coroa', 'anel'], cor: [[.86, .94, 1], [1, 1, 1]], f: 1, a: .75,
      modo: 3, luz: 1, soma: .25, teto: 1 },
    neve: { n: 14000, cx: [21, 16], vel: -1.7, vt: .9, am: [.55, 1.1], tam: [.04, .11], cels: ['brilho', 'disco', 'floco'], cor: [[.92, .96, 1], [1, 1, 1]],
      f: 1.12, a: .95, modo: 0, luz: 1, soma: .1, teto: 1 },
    rajada: { n: 8000, cx: [24, 16], vel: -3, vt: 5, am: [.6, 2], tam: [.022, .042], est: .075, cels: ['faisca'], cor: [[.92, .96, 1], [1, 1, 1]], f: 1.1,
      a: .7, modo: 1, luz: 1, soma: .1, teto: 1 },
    petala: { n: 1700, cx: [40, 22], vel: -.85, vt: 1.15, am: [.8, .9], tam: [.09, .17], cels: ['petala', 'petala2'], cor: [[1, .74, .84], [1, .90, .94]],
      f: 1.2, a: 1, modo: 2, luz: 1, soma: 0, teto: 1 },
    folha: { n: 1500, cx: [40, 22], vel: -1.15, vt: 1.2, am: [1, 1], tam: [.11, .22], cels: ['bordo', 'folha'], cor: [[.92, .26, .12], [1, .66, .16]],
      f: 1.15, a: 1, modo: 2, luz: 1, soma: 0, teto: 1 },
    cinza: { n: 5200, cx: [28, 18], vel: -.55, vt: .7, am: [.5, .7], tam: [.03, .09], cels: ['grao', 'disco'], cor: [[.30, .27, .30], [.56, .52, .54]], f: 1,
      a: .9, modo: 2, luz: 1, soma: 0, teto: 1 },
    brasa: { n: 1500, cx: [34, 20], vel: 1.1, vt: .8, am: [.7, 1.6], tam: [.03, .085], cels: ['disco'], cor: [[1, .30, .05], [1, .72, .20]], f: 3.4, a: 1,
      modo: 0, luz: 0, soma: 1, teto: 0, pisca: 1 },
    esporo: { n: 1900, cx: [36, 18], vel: .22, vt: .35, am: [.8, .5], tam: [.10, .26], cels: ['esporo', 'brilho'], cor: [[.32, 1, .86], [.66, 1, .60]],
      f: 1.15, a: .75, modo: 0, luz: 0, soma: .9, teto: 0, pisca: .6 },
    magia: { n: 500, cx: [38, 18], vel: .5, vt: .3, am: [.7, .8], tam: [.06, .16], cels: ['losango', 'brilho'], cor: [[.62, .25, 1], [.90, .45, 1]], f: 1.8,
      a: .9, modo: 0, luz: 0, soma: .9, teto: 0, pisca: .8 },
    estrela: { n: 1100, cx: [44, 30], vel: -.14, vt: .3, am: [.6, .4], tam: [.07, .24], cels: ['estrela', 'brilho'], cor: [[.72, .82, 1], [1, .86, .96]],
      f: 1.7, a: .9, modo: 0, luz: 0, soma: 1, teto: 0, pisca: 1 },
    areia: { n: 11000, cx: [26, 15], vel: -.8, vt: 4.4, am: [.7, 2], tam: [.016, .034], est: .028, cels: ['faisca', 'disco'],
      cor: [[1, .78, .46], [1, .90, .66]], f: 1.1, a: .8, modo: 1, luz: 1, soma: 0, teto: 1 },
    bruma: { n: 90, cx: [86, 1], vel: 0, vt: .8, am: [1.5, .16], tam: [11, 24], cels: ['poeirinha', 'po'], cor: [[1, 1, 1], [1, 1, 1]], f: 1, a: .15, modo: 5,
      luz: 2, soma: 0, teto: 0 },
    polen: { n: 420, cx: [28, 14], vel: .06, vt: .45, am: [.7, .45], tam: [.022, .055], cels: ['brilho'], cor: [[1, .94, .70], [1, 1, .92]], f: 1.5, a: .85,
      modo: 0, luz: 3, soma: .8, teto: 0 },
    vagalume: { n: 260, cx: [64, 1], vel: 0, vt: 0, am: [1.3, .55], tam: [.16, .30], cels: ['brilho'], cor: [[.80, 1, .30], [1, .92, .36]], f: 2.6, a: 1,
      modo: 4, luz: 0, soma: 1, teto: 0, pisca: 1 },
  };
  const NOMES = Object.keys(C_), MAXN = 16000, forca = {}, des = {}; for (const n of NOMES) { forca[n] = 0; des[n] = [0, 0, 0]; }

  const A = { nuv: .5, neb: 1, sol: 1, amb: 1, fecha: 0, molha: 0, v: .8, sat: 1, tr: 1, tg: 1, tb: 1, vr: 0, vg: 0, vb: 0, vk: 0 }, De = { ...A },
    CH_ = Object.keys(A), alvo = {};
  let tipo = 'limpo', antes = 'limpo', t = 1, dur = 1, prox = 260, tempo = 0, bio = -1, bioT = 0, noite = 0, aurora = 0, raioT = 6, raioK = 0, raioF = [],
    cad = 14, seguro = 0, G = null, pronto = false, solto = false; const vento = [.75, .3];
  const lista = q => { const p = T_[q]; for (const k of CH_) alvo[k] = p[k] ?? 0; const m = p.tom || [1, 1, 1], v = p.veu || [0, 0, 0, 0]; alvo.tr = m[0];
    alvo.tg = m[1]; alvo.tb = m[2]; alvo.vr = v[0]; alvo.vg = v[1]; alvo.vb = v[2]; alvo.vk = v[3]; if (!p.veu) { alvo.vr = A.vr; alvo.vg = A.vg;
    alvo.vb = A.vb; } };
  lista('limpo'); Object.assign(A, alvo);
  function muda(q, s = 8) { if (!T_[q]) { console.warn('clima não existe: ' + q); return; } if (q === tipo && t >= 1) return; antes = tipo; tipo = q;
    Object.assign(De, A); lista(q); t = 0; dur = Math.max(.01, s); prox = Math.max(prox, 150 + Math.random() * 210); Bus.emit('clima', q, antes); }
  function sorteia_() { const b = BIOMAS[bio] && S_[BIOMAS[bio].key]; if (!b) return 'limpo'; let s = 0; const manha = G.time > .22 && G.time < .32;
    for (const k in b) s += b[k] * (k === 'nevoa' && manha ? 2 : 1); let r = Math.random() * s;
    for (const k in b) if ((r -= b[k] * (k === 'nevoa' && manha ? 2 : 1)) <= 0) return k; return 'limpo'; }

  // ---------- mapa de telhados: 64×64 colunas em volta da câmera ----------
  const LM = 64, mapa = new Uint8Array(LM * LM * 4); let vez = 0, texM = null, sujo = false;
  function coluna(x, z) {                          // R: altura do bloco mais alto (sem plantas) · G: 255 relva, 120 água · B: 255 = sei
    const W = G.world, c = W.ch.get((x >> 4) * 65536 + (z >> 4)), o = ((z & 63) << 6 | x & 63) * 4; if (!c || !c.b) { mapa[o + 2] = 0; return;
      } let y = Math.min(CH - 1, (c.hi || CH) + 1); const k = (z & 15) << 4 | x & 15, b = c.b; let q = 0; for (; y > 0; y--) { q = b[y << 8 | k];
      if (q && KIND[q] !== K.CROSS && KIND[q] !== K.FLAT) break; }
    mapa[o] = y; mapa[o + 1] = LIQ[q] ? 120 : q === 3 || q === 243 || q === 22 || q === 23 || q === 19 ? 255 : 0; mapa[o + 2] = 255;
  }
  function telhados(cam) { const X = Math.floor(cam[0]), Z = Math.floor(cam[2]); for (let i = 0; i < 224; i++) { vez = (vez + 1) & 4095;
    coluna(X - 32 + (vez & 63), Z - 32 + (vez >> 6)); } sujo = true; }

  // ---------- programa ----------
  const VS = GL_HEAD + `layout(location=0) in vec4 aS; uniform mat4 uVP; uniform vec3 uCam, uDirC, uCimC, uDes, uMov; uniform vec2 uCx, uAm, uTamC;
    uniform vec4 uCelA, uCelB, uCelD; uniform vec3 uCorA, uCorB; uniform float uTime, uEst, uModo, uTeto, uPisca, uAlfaC, uNum; uniform sampler2D uMapa;
    out vec3 vP; out vec2 vT; flat out vec4 vC; flat out vec2 vG; flat out vec3 vN;
    float hz(float n){ return fract(sin(n)*43758.5453); }
    void some(){ gl_Position=vec4(2.,2.,2.,1.); vP=vec3(0.); vT=vec2(0.); vC=vec4(0.); vG=vec2(1.); vN=vec3(0.,1.,0.); }
    void main(){
      vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1), k=q*2.-1.; int modo=int(uModo+.5); float longe=(modo<3&&aS.w>.62)?2.3:1.;
        float r1=hz(aS.w*91.7+aS.x*13.1), r2=hz(aS.w*37.3+aS.y*71.9), al=uAlfaC, giro=r1*6.2832; vec3 p, cx=vec3(uCx.x,uCx.y,uCx.x)*longe;
        float tam=mix(uTamC.x,uTamC.y,r2)*mix(1.,1.6,step(1.5,longe)), quadro=0.;
      if(modo<3){ p=mod(aS.xyz*cx+uDes-uCam,cx)-cx*.5; float f=uTime*uAm.y; p+=vec3(sin(f+r1*40.),.35*sin(f*1.7+r2*40.),cos(f*.8+r2*30.))*uAm.x;
        al*=smoothstep(.5,.42,abs(p.y)/cx.y)*smoothstep(.5,.40,max(abs(p.x),abs(p.z))/cx.x)*smoothstep(.35,1.3,length(p)); }
      else { vec2 c=uCx; float T=modo==3?.42:1.; float fase=uTime/T*(modo==3?1.:0.)+r1*7.; quadro=modo==3?fract(fase):0.; vec2 b=aS.xz; if(modo==3){
        float n=floor(fase); b=fract(b+vec2(hz(n+r2*17.),hz(n*1.7+r1*29.))); } p.xz=mod(b*uCx.x+uDes.xz-uCam.xz,uCx.x)-uCx.x*.5; p.y=0.; if(modo>=4){
        float f=uTime*uAm.y; p.xz+=vec2(sin(f+r1*40.)+.5*sin(f*2.3+r2*9.),cos(f*.83+r2*30.)+.5*cos(f*1.9+r1*7.))*uAm.x; }
        al*=smoothstep(.5,.40,max(abs(p.x),abs(p.z))/uCx.x); }
      vec3 w=p+uCam; vec4 m=texelFetch(uMapa,ivec2(floor(w.xz))&63,0)*255.; float dentro=step(max(abs(p.x),abs(p.z)),31.)*step(128.,m.b);
      if(modo<3){ if(uTeto>.5&&dentro>.5&&w.y<m.r+1.){ some(); return; } }
      else if(modo==5){ p.y=(dentro>.5?m.r+1.:uCam.y-1.6)-uCam.y+tam*.16+aS.y*3.; al*=smoothstep(3.,16.,length(p)); }
      else { if(dentro<.5){ some(); return; } if(modo==4){ if(m.g<200.){ some(); return; } p.y=m.r+1.4+1.9*aS.y+.4*sin(uTime*.7+r1*20.)-uCam.y;
        al*=smoothstep(1.,3.2,length(p)); } else p.y=m.r+(m.g>100.&&m.g<140.?.90:1.02)-uCam.y; }
      if(uPisca>0.) { float b=sin(uTime*(1.1+r1*1.7)+r2*40.); al*=mix(1.,modo==4?smoothstep(.15,.9,b):.55+.45*b,uPisca); }
      vec4 cel=r1<.5?uCelA:uCelB; vN=vec3(0.,1.,0.); float mol=.35;
      if(modo==1){ vec3 ax=uMov*uEst*(.7+.6*r2)*longe; vec3 r=cross(ax,p); float l=length(r); r=l>1e-5?r/l:uDirC; p+=r*k.x*tam*.5+ax*k.y*.5; }
      else if(modo==2){ float a=uTime*(1.2+r1*2.)+r2*40., b=uTime*(.8+r2*1.7)+r1*40.;
        vec3 X=normalize(vec3(cos(a),.45*sin(b),sin(a))), Y=normalize(cross(X,normalize(vec3(sin(b*.7),cos(b),.35)))); vN=cross(X,Y); p+=(X*k.x+Y*k.y)*tam; }
      else if(modo==3){ if(r2<.55){ cel=uCelA; tam*=1.+.5*quadro; p+=uDirC*k.x*tam*.55+vec3(0.,1.,0.)*(q.y*tam*.95); al*=1.-quadro*quadro; } else { cel=uCelB;
        tam*=.3+1.5*quadro; p+=vec3(k.x,0.,k.y)*tam*.7; al*=(1.-quadro)*.8; } mol=0.; }
      else { float c=cos(giro+uTime*(modo==5?.01:0.)), d=sin(giro+uTime*(modo==5?.01:0.));
        vec2 m2=vec2(k.x*c-k.y*d,k.x*d+k.y*c)*tam*(modo==5?vec2(.75,.40):vec2(.5)); if(modo==5) m2=k*tam*vec2(.75,.36); p+=uDirC*m2.x+uCimC*m2.y;
        if(modo==5) mol=3.; }
      if(al<.004){ some(); return; } vP=p; vT=vec2(mix(cel.x,cel.z,q.x),mix(cel.w,cel.y,q.y)); vC=vec4(mix(uCorA,uCorB,r2),al); vG=vec2(mol,longe);
        gl_Position=uVP*vec4(p,1.);
    }`;
  const FS = GL_HEAD + `in vec3 vP; in vec2 vT; flat in vec4 vC; flat in vec2 vG; flat in vec3 vN; out vec4 o; uniform sampler2D uFx, uDepth;
    uniform vec2 uRes, uNF; uniform float uSoma, uLuzM, uMole;` + GL_ENV + `
    void main(){ vec4 t=texture(uFx,vT); float a=t.a*vC.a; if(a<.004) discard; float z=1e6; if(uMole>.5&&vG.x>0.){ z=texture(uDepth,gl_FragCoord.xy/uRes).r;
      z=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); a*=clamp((z-1./gl_FragCoord.w)/vG.x,0.,1.); }
      vec3 c=t.rgb*t.rgb*vC.rgb, V=normalize(vP); float fr=pow(max(dot(V,uSun),0.),5.);
      if(uLuzM>.5&&uLuzM<1.5){ float d=abs(dot(normalize(vN),uSun)); c*=uAmb*1.25+uSunCol*(.30+.35*d+.55*fr)+.015; }
        else if(uLuzM>1.5&&uLuzM<2.5) c=mix(uCeuM,uHor,.6)*.75+uAmb*.35+uSunCol*(.05+.25*fr); else if(uLuzM>2.5) c*=uSunCol*(.25+2.2*fr)+uAmb*.35;
      vec3 n=fogged(vec3(0.),vP); float T=clamp(fogged(vec3(1.),vP).g-n.g,0.,1.); o=vec4((c*T+n*(1.-uSoma))*a,a*(1.-uSoma)); }`;
  let vao, vb; const u2 = [0, 0], u2b = [0, 0], u2c = [0, 0], mov = [0, 0, 0], corA = [0, 0, 0], corB = [0, 0, 0];
  function monta(R) {
    const gl = R.gl, s = new Float32Array(MAXN * 4), r = rngOf(31); for (let i = 0; i < s.length; i++) s[i] = r(); vao = gl.createVertexArray();
      vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
    texM = gl.createTexture(); R.bind(13, gl.TEXTURE_2D, texM); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LM, LM, 0, gl.RGBA, gl.UNSIGNED_BYTE, mapa);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      R.P.clima = R.prog(VS, FS); R.ganchos.fx.push(pinta); pronto = true;
  }
  function pinta(R, s) {
    if (!pronto || s.under || typeof Fx === 'undefined') return; let algum = false; for (const n of NOMES) if (forca[n] > .01) algum = true;
      if (!algum) return; const gl = R.gl, dq = { nao: .12, baixa: .3, media: .6, alta: 1, ultra: 1.3 }[Graf.v('part')] || 1;
    R.bind(13, gl.TEXTURE_2D, texM); if (sujo) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LM, LM, gl.RGBA, gl.UNSIGNED_BYTE, mapa); sujo = false;
      } const mole = Fx.profundidade(R); R.bind(9, gl.TEXTURE_2D, R.fxT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
      R.use('clima', { uMapa: 13, uFx: 9, uDepth: 5, uMole: mole ? 1 : 0, uDirC: Fx.direita, uCimC: Fx.cima }); gl.bindVertexArray(vao);
    for (const n of NOMES) { const f = forca[n]; if (f <= .01) continue;
      const c = C_[n], N = Math.min(MAXN, Math.ceil(c.n * Math.min(1.25, f) * (c.modo === 5 ? 1 : dq))), d = des[n]; mov[0] = vento[0] * c.vt; mov[1] = c.vel;
      mov[2] = vento[1] * c.vt; if (c.modo === 1) { const l = Math.hypot(...mov) || 1; if (c.est > .5) for (let i = 0; i < 3; i++) mov[i] /= l;
      } u2[0] = c.cx[0]; u2[1] = c.cx[1]; u2b[0] = c.am[0]; u2b[1] = c.am[1]; u2c[0] = c.tam[0]; u2c[1] = c.tam[1];
      for (let i = 0; i < 3; i++) { corA[i] = c.cor[0][i] ** 2 * c.f; corB[i] = c.cor[1][i] ** 2 * c.f; }
      R.set({ uCx: u2, uAm: u2b, uTamC: u2c, uDes: d, uMov: mov, uEst: c.est || 0, uModo: c.modo, uTeto: c.teto && G.dim !== DIM.abismo ? 1 : 0,
        uPisca: c.pisca || 0, uAlfaC: c.a * Math.min(1, f * 2.5), uCelA: Fx.cel[c.cels[0]], uCelB: Fx.cel[c.cels[1] || c.cels[0]], uCorA: corA, uCorB: corB,
        uSoma: c.soma, uLuzM: c.luz }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // ---------- relâmpagos e estrelas cadentes ----------
  function relampago(perto) {
    const P = G.player, a = Math.random() * 6.283, d = perto ?? 70 + Math.random() * 340, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, W = G.world,
      y0 = Math.max(SEA, W.gen ? W.gen.altura(Math.floor(x), Math.floor(z)) : SEA), y1 = y0 + 150 + Math.random() * 60; raioF.length = 0;
      raioF.push([0, .09, 1], [.13, .30, .75], [.36, .55, .28]); raioK = 0; raioT = 3.5 + Math.random() * 9;
    if (typeof Fx !== 'undefined') { Fx.raio(x + (Math.random() - .5) * 60, y1, z + (Math.random() - .5) * 60, x, y0, z, { larg: .35 + d * .0035, dur: .5,
      galhos: 6, tremor: 1.5, cor: [.72, .80, 1] }); if (d < 130) { Fx.solta('raio', x, y0 + 1, z, { esc: 3 });
      Fx.onda(x, y0 + 1, z, { raio: 9, cor: [.7, .8, 1] }); } }
    const atraso = d / 330; Bus.emit('relampago', { x, y: y0, z, dist: d, atraso });
      setTimeout(() => { try { if (G.state !== 'titulo' && !(Bus.m.get('relampago') || []).length && G.snd && G.snd.play) G.snd.play('trovao',
      { x, y: y0 + 40, z, v: clamp(1.25 - d / 420, .3, 1) }); if (G.treme && d < 160) G.treme(.35 * (1 - d / 160)); } catch (e) {} }, atraso * 1000);
  }
  function cadente() { const a = Math.random() * 6.283, c = G.cam0, el = .45 + Math.random() * .5, R = 340, b = a + 1.3 + Math.random() * .8,
    s = Math.random() < .5 ? 1 : -1; Fx.parte({ x: c[0] + Math.cos(a) * R * Math.cos(el), y: c[1] + R * Math.sin(el),
    z: c[2] + Math.sin(a) * R * Math.cos(el), vx: Math.cos(b) * 170 * s, vy: -75, vz: Math.sin(b) * 170 * s, vida: .9 + Math.random() * .5, tam: 1.7,
    tam2: .3, cel: 'faisca', estica: .34, cor: [.86, .94, 1], forca: 5, nucleo: 1, curva: 3, soma: 1 }); }

  // mistura para o cinza de nuvem carregada e para a cor do véu (areia, cinza, nevasca), em vetores próprios
  const V5 = {}; const mescla = (sky, k, g, claro) => { const v = sky[k]; if (!v) return;
    const q = V5[k] || (V5[k] = [0, 0, 0]), l = v[0] * .3 + v[1] * .55 + v[2] * .15, f = A.fecha, d = 1 - .82 * noite; q[0] = lerp(v[0], l * .62, f);
    q[1] = lerp(v[1], l * .84, f); q[2] = lerp(v[2], l * .98, f); const s = lerp(1, claro, f) * (1 - .45 * f * noite);
    q[0] = lerp(q[0] * s, A.vr * d, A.vk * g); q[1] = lerp(q[1] * s, A.vg * d, A.vk * g); q[2] = lerp(q[2] * s, A.vb * d, A.vk * g); sky[k] = q; };
  const sunV = [0, 0, 0], ambV = [0, 0, 0], tomV = [1, 1, 1];

  Reg.programas.push(() => [[VS, FS]]);
  Reg.sistema.push({ nome: 'clima', ordem: 30,
    inicia(g) { G = g; monta(g.R); },
    novo(g) { G = g; seguro = 0; bio = -1; prox = 420; bioT = 0; solto = false; const f = FIXO[g.dim] || 'limpo'; tipo = antes = f; lista(f);
      Object.assign(A, alvo); t = 1; for (const n of NOMES) forca[n] = 0; mapa.fill(0); },
    entraDim(g) { this.novo(g); }, salva() { return { tipo, prox }; }, carrega(g, o) { if (o && T_[o.tipo] && !FIXO[g.dim]) { tipo = antes = o.tipo;
      lista(tipo); Object.assign(A, alvo); prox = o.prox || 200; } },
    atualiza(g, dt) {
      tempo += dt; if (t < 1) { t = Math.min(1, t + dt / dur); const k = t * t * (3 - 2 * t); for (const q of CH_) A[q] = lerp(De[q], alvo[q], k); }
      const raj = .72 + .28 * Math.sin(tempo * .23) + .16 * Math.sin(tempo * .61 + 1) + .10 * Math.sin(tempo * 1.7), v = A.v * raj * 2.1; vento[0] = .925 * v;
        vento[1] = .38 * v;
      // densidade de cada camada: a do tempo atual e a que flutua no ar deste bioma
      const cai = T_[tipo].cai, c0 = T_[antes].cai, ar = g.dim === 0 && BIOMAS[bio] ? AR[BIOMAS[bio].key] : null, k = t;
        for (const n of NOMES) { let f = (cai[n] || 0) * k + (c0[n] || 0) * (1 - k);
        if (ar) for (const q of ar) if (q[0] === n) f = Math.max(f, lerp(q[1], q[2], noite) * (1 - .85 * Math.min(1, A.molha + A.neb * .12 - .1)));
        forca[n] += clamp(f - forca[n], -dt * .5, dt * .5); const d = des[n]; if (forca[n] <= .01) { d[0] = d[1] = d[2] = 0; continue; } const c = C_[n];
        d[0] += vento[0] * c.vt * dt; d[1] += c.vel * dt; d[2] += vento[1] * c.vt * dt; }
      if (g.state !== 'titulo' && g.ready) telhados(g.cam0);
      if (T_[tipo].raios && t > .5 && g.dim === 0) { raioT -= dt; if (raioT <= 0) relampago(); } raioK += dt;
      if (noite > .7 && A.nuv < .8 && g.dim === 0 && typeof Fx !== 'undefined') { cad -= dt; if (cad <= 0) { cad = 9 + Math.random() * 26; cadente(); } }
    },
    devagar(g) {
      if (g.state === 'titulo' || g.dim !== 0) return; if (g.bio !== undefined && g.bio !== bio) { const b0 = bio; bio = g.bio; bioT = 0;
        if (b0 === -1 && !solto) { solto = true; const q = S_[BIOMAS[bio] && BIOMAS[bio].key]; if (q && !q[tipo]) muda(sorteia_(), .5); } } bioT += .4;
        prox -= .4;
      const q = S_[BIOMAS[bio] && BIOMAS[bio].key]; if (q && !q[tipo] && bioT > 7 && tempo > seguro) prox = 0;
        if (prox <= 0 && q) { prox = 170 + Math.random() * 260; muda(sorteia_(), 10); }
    },
    ceu(g, sky) {
      noite = clamp(sky.night || 0, 0, 1); let r = 0;
        for (const [a, b, i] of raioF) if (raioK >= a && raioK < b) r = Math.max(r, i * (1 - (raioK - a) / (b - a)));
        if (r > 0) sky.relampago = Math.max(sky.relampago || 0, r);
      if (g.dim !== 0 && g.dim !== DIM.palco) { if (tipo === 'chuva_neon') sky.molhado = Math.max(sky.molhado || 0, 1); return; }
      sky.nuvens = A.nuv; sky.neblina = A.neb * lerp(1, .8, noite); sky.molhado = A.molha; sky.sat = (sky.sat ?? 1) * A.sat; tomV[0] = A.tr; tomV[1] = A.tg;
        tomV[2] = A.tb; sky.tom = tomV; const s = A.sol, m = A.fecha < .7 ? lerp(1, .62, A.fecha / .7) : lerp(.62, .26, (A.fecha - .7) / .22);
        sunV[0] = sky.sun[0] * s * lerp(1, .9, A.fecha); sunV[1] = sky.sun[1] * s; sunV[2] = sky.sun[2] * s * lerp(1, 1.08, A.fecha); sky.sun = sunV;
        ambV[0] = sky.amb[0] * A.amb * lerp(1, .92, A.fecha); ambV[1] = sky.amb[1] * A.amb; ambV[2] = sky.amb[2] * A.amb; sky.amb = ambV;
      for (const [k, q] of [['zen', .5], ['mei', .8], ['hor', 1], ['opo', 1], ['nad', .8]]) mescla(sky, k, q, m);
      const nv = BIOMAS[bio] && (BIOMAS[bio].key === 'boreal' || BIOMAS[bio].key === 'geleiras');
        aurora += ((nv ? 1 : bio >= 0 && BIOMAS[bio].key === 'cristal' ? .45 : 0) - aurora) * .01;
        const au = aurora * noite * (1 - clamp((A.nuv - .7) * 1.6, 0, .9)); if (au > .01) sky.aurora = Math.max(sky.aurora || 0, au);
    } });
  return { get tipo() { return tipo; }, get k() { return t; }, get vento() { return vento; }, get forca() { return A.v;
    }, get chove() { return Math.max(forca.chuva, forca.neon); }, get neva() { return forca.neve; }, get noite() { return noite;
    }, muda(q, s) { seguro = tempo + 200; muda(q, s); }, relampago, tipos: Object.keys(T_), camadas: C_, densidade: forca, estado: A };
})();
