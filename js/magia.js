// Isekai Sandbox — magia: feitiços, mira, conjuração, projéteis mágicos e o programa de vídeo da energia (chama, cristal, cúpula, vórtice, buraco negro...).
'use strict';
/* USO
   Magia.lanca(quem, chave, alvo, poder) → true se saiu. quem = jogador, companheiro, chefe ou bicho; alvo = entidade, {x,y,z} ou nada (mira da câmera).
     Do jogador confere mana e recarga, faz a pose e a câmera. Dos outros só desenha o círculo, espera `tempo` e solta.
   Magia.recarga(chave) → 0..1 restante · Magia.falta(chave) → segundos restantes, já com equipamento e sobrecarga
   Magia.pode(chave) → '' ou 'mana'|'recarga'|'nenhuma' · Magia.custo(chave) · Magia.def(chave)
   Magia.icone(chave, tam) → dataURL (com cache) · Magia.pintaIcone(g, tam, chave) · Magia.mira(alcance) → { x,y,z, e, chao }
   Magia.aperta(i) / Magia.solta(i): casa 0..3 (R F Z X) ou 4 (G, suprema), para botões de toque. Magia.cancela(). Magia.estado → { chave, fase, k } | null
   Peças para inimigos, chefes e outros sistemas (coordenadas do mundo; elem = nome de Fx.elem; quem = dono do golpe):
     Magia.orbe({ de, x,y,z, dir, vel, elem, dano, raio, guia, alvo, grav, vida, area, estilo:'orbe'|'lanca'|'lasca'|'espada'|'flecha'|'bala', aoAcertar(e) })
     Magia.erupcao({ de, x,y,z, raio, elem, dano, atraso, efeito, aliado }) círculo de aviso e depois a erupção do elemento
     Magia.chuva({ de, x,y,z, raio, n, dur, elem, dano, raioQueda })   ·  Magia.sopro({ de, boca:()=>[x,y,z], dir:()=>[x,y,z], alc, abre, elem, dano, dur })
     Magia.golpe(ent, g, alvo) solta o golpe `g` de uma ficha (tipo projetil|area|chuva|sopro) com o visual do elemento
     Magia.fere(quem, e, dano, elem, o) · Magia.fantasma(ent, cor, dur) imagem residual do corpo · Magia.treme(x,y,z,f)
   Bus: 'magia'(quem, chave) ao soltar · 'conjura'(quem, chave, tempo) ao começar · 'magia-negada'(chave, motivo) */
const Magia = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, R_ = Math.random, abs = Math.abs;
  const e_ = (a, b) => a + R_() * (b - a), sm = smooth, sai = k => 1 - (1 - k) ** 3, quica = k => k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
  const un = X34.un, crz = X34.crz, temRPG = () => typeof RPG !== 'undefined' && RPG, temFx = () => typeof Fx !== 'undefined';
  let G = null, tempo = 0;
  const corE = el => typeof el === 'string' ? (temFx() && Fx.elem[el]) || [1, 1, 1] : Array.isArray(el) ? el : hexRgb(el);

  // =====================================================================================================================
  // 1. ENERGIA: malhas instanciadas com um programa só; cada instância escolhe o modo (o que ela é)
  // =====================================================================================================================
  const MODO = { cupula: 0, chama: 1, vortice: 2, buraco: 3, rasgo: 4, casco: 5, cristal: 6, espectro: 7, orbe: 8, crescente: 9, distorce: 10, nuvem: 11,
    reticulo: 12, feixe: 13, halo: 14, onda: 15 };
  const V_EN = GL_HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 m0;
    layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 iC; layout(location=7) in vec4 iP; layout(location=8) in vec4 iQ;
    uniform mat4 uVP; uniform float uTempo; out vec3 vP, vN, vL; out vec2 vT; flat out vec4 fC, fP, fQ, fO;
    void main(){ vec3 p=aP; int m=int(iP.x+.5); float t=uTempo;
      if(m==1){ float o=aT.y*aT.y; p.z+=(sin(aP.x*3.1+iP.w*9.+t*4.3-aT.y*3.)*.5+sin(aP.x*7.+t*6.7-aT.y*5.)*.25)*o*.22; p.y*=.8+.2*iP.y; }
      if(m==2){ float o=aT.y; p.x+=sin(t*1.7+o*4.+iP.w)*.10*o; p.z+=cos(t*1.3+o*3.4+iP.w)*.10*o; }
      if(m==5){ float o=max(0.,p.z); p.x+=sin(o*2.6-t*17.+iP.w*7.)*.07*o; p.y+=cos(o*2.1-t*14.+iP.w*5.)*.07*o; }
      if(m==15){ float y=aT.y; p.z-=y*y*1.25+sin(aP.x*4.+t*3.)*.06*y; p.y*=1.-.16*y*y; p.y+=sin(aP.x*5.-t*4.+iP.w)*.05*y; }
      vec4 q=vec4(p,1.); vP=vec3(dot(m0,q),dot(m1,q),dot(m2,q)); vL=p; vT=aT;
      vec3 a=vec3(m0.x,m1.x,m2.x), b=vec3(m0.y,m1.y,m2.y), c=vec3(m0.z,m1.z,m2.z);
      vN=normalize(a*aN.x/dot(a,a)+b*aN.y/dot(b,b)+c*aN.z/dot(c,c));
      fC=iC; fP=iP; fQ=iQ; fO=vec4(m0.w,m1.w,m2.w,length(b)); gl_Position=uVP*vec4(vP,1.); }`;
  const F_EN = GL_HEAD + `in vec3 vP, vN, vL; in vec2 vT; flat in vec4 fC, fP, fQ, fO; out vec4 o;
    uniform sampler2D uDepth, uScene; uniform vec2 uRes, uNF; uniform float uTempo, uNoFog; uniform mat4 uVP;` + GL_ENV + `
    float nz(vec2 u){ return clamp((texture(uNoise,u).r-.30)*2.5,0.,1.); }
    float ny(vec2 u){ return clamp((texture(uNoise,u).g-.32)*2.7,0.,1.); }
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float fundo(vec2 uv){ float z=texture(uDepth,uv).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
    // três degraus de tom, como tinta de celuloide: borda escura e saturada, corpo aceso, miolo quase branco
    vec3 tinta(vec3 c, float h){ vec3 a=c*vec3(1.,.30,.45)*.80, b=c*vec3(1.35,1.45,1.2)+vec3(.0,.015,.0), d=mix(c,vec3(1.,.90,.42),.55)*vec3(1.75,1.7,1.3), e=vec3(2.1,1.75,1.05)+c*.3;
      return mix(mix(a,b,smoothstep(.20,.28,h)),mix(d,e,smoothstep(.86,.95,h)),smoothstep(.55,.63,h)); }
    vec3 tintaFria(vec3 c, float h){ vec3 a=c*c*.7+c*.12, b=c*1.7, d=mix(c,vec3(1.),.6)*2.3;
      return mix(mix(a,b,smoothstep(.22,.34,h)),d,smoothstep(.62,.74,h)); }
    void main(){
      int m=int(fP.x+.5); float k=fP.y, t=uTempo, sem=fP.w, A=fC.a; vec3 cor=fC.rgb*fC.rgb, N=normalize(vN), V=-normalize(vP), c=vec3(0.); float a=0., so=.5;
      vec2 suv=gl_FragCoord.xy/uRes; float zF=1./gl_FragCoord.w, zC=fundo(suv), perto=zC-zF, fr=1.-abs(dot(N,V));
      if(m==0){                                    // cúpula de hexágonos: vT traz a posição dentro do triângulo da esfera geodésica
        float x=vT.x, y=vT.y, z=1.-x-y, mx=max(x,max(y,z)), mn=min(x,min(y,z)), ed=mx-(1.-mx-mn), fw=fwidth(ed)+.004, h=normalize(vL).y;
        float lin=1.-smoothstep(.035,.035+fw*1.6,ed), abre=smoothstep(k*2.3-1.1,k*2.3-1.5,h), f3=pow(fr,2.6), cel=nz(vL.xz*.21+vL.y*.13+t*.02);
        float onda=exp(-abs(fract(h*.55-t*.32)-.5)*13.), bat=0.; if(fQ.w<3.){ float d=acos(clamp(dot(normalize(vL),normalize(fQ.xyz)),-1.,1.));
          bat=exp(-abs(d-fQ.w*3.2)*8.)*exp(-fQ.w*2.4)*1.6+exp(-d*5.)*exp(-fQ.w*5.)*1.4; }
        float borda=exp(-abs(h-(k*2.3-1.3))*16.)*step(k,.98), toca=(1.-smoothstep(0.,.45,abs(perto)));
        c=cor*(f3*1.5+.045+cel*.10)+cor*lin*(.32+f3*1.1+onda*.9+bat*1.6)*1.5+vec3(1.)*(lin*(bat*.9+onda*.18)+borda*1.5+toca*.75)+cor*(borda*2.+toca*1.6+bat*.7);
        a=clamp(f3*.5+lin*(.24+f3*.5+onda*.3)+toca*.6+bat*.4+.05+borda,0.,1.)*abre; c*=abre; so=.75; }
      else if(m==1){                               // chama: fQ = começo e fim ao longo do muro, some à esquerda e à direita
        float u=mix(fQ.x,fQ.y,vT.x), y=vT.y, n=nz(vec2(u*.105+sem,y*.20-t*.52))*.62+ny(vec2(u*.27+sem*2.,y*.42-t*.95))*.38;
        float bo=(fQ.z>.5?smoothstep(0.,.34,vT.x):1.)*(fQ.w>.5?smoothstep(1.,.66,vT.x):1.), lin=sin(u*2.3+sem*20.)*.10+sin(u*5.1-t*1.7)*.07;
        float f=(n*1.10+.34-y*(1.46-lin*2.))*mix(.35,1.,bo)-(1.-bo)*.42; f=mix(-.4,f,k)-smoothstep(.80,1.,y)*.8; float h=clamp(f*.80,0.,1.);
        a=smoothstep(.05,.11,f); c=tinta(cor,h)*a; so=.35; a*=.92; a*=smoothstep(0.,.35,perto); c*=smoothstep(0.,.35,perto); }
      else if(m==2){                               // vórtice: riscos em espiral num tubo. fQ = voltas, torção, velocidade, desenho 0..1
        float y=vT.y, s=vT.x*fQ.x+y*fQ.y-t*fQ.z, n=nz(vec2(s*.5,y*.33+sem)), q=ny(vec2(s,y*.8-t*.3+sem));
        float bd=smoothstep(0.,.10,y)*smoothstep(1.,.55,y+n*.25), r=smoothstep(.60,.68,n*(.75+.25*bd))*.65+smoothstep(.70,.78,q*(.8+.2*bd))*.5; a=r*bd*k; c=tintaFria(cor,.18+r*.52)*a*.85;
        a*=.75; so=.45; }
      else if(m==4){                               // rasgo no espaço: fenda com noite estrelada dentro. k abre
        float x=vL.x, y=vL.y, w=pow(max(0.,1.-x*x),1.25)*k*.30*(1.+.35*sin(x*9.+sem*30.)*(1.-abs(x))), d=abs(y)-w, fw=fwidth(y)+.002, dd=d/max(.02,w+.03);
        vec3 dir=normalize(vP); vec2 q=dir.xy/(abs(dir.z)+.4)*9.+sem*7., ce=floor(q*3.), cf=fract(q*3.)-.5; float e=h1(ce);
        vec3 ceu=mix(vec3(.004,.002,.030),vec3(.055,.018,.19),nz(q*.08+t*.01))+cor*smoothstep(.45,1.,nz(q*.05-t*.02))*.22;
        ceu+=vec3(1.7,1.6,2.1)*smoothstep(.12,.0,length(cf-(vec2(h1(ce+3.),h1(ce+7.))-.5)*.6))*step(.62,e)*(.6+.4*sin(t*6.+e*40.));
        float den=smoothstep(fw,-fw,d), fio=exp(-abs(d)*(44.+40.*(1.-k)))*smoothstep(1.,.86,abs(x)), hal=exp(-max(0.,d)*8.)*max(0.,1.-x*x);
        c=ceu*den+vec3(1.7)*fio+cor*(fio*1.6+hal*.42*(1.-den)*smoothstep(0.,.05,w+fio*.05)); a=clamp(den+fio+hal*.18,0.,1.); so=0.; }
      else if(m==5){                               // casco de fogo ou éter: cabeça acesa e cauda que se desfaz (vT.y 0 = cabeça)
        float y=vT.y, n=nz(vec2(vT.x*2.+sem,y*.42-t*1.5))*.6+ny(vec2(vT.x*3.+sem,y*.9-t*2.4))*.4, f=1.12-y*1.25+n*.62-.35-pow(fr,3.)*.45*(1.-y);
        float h=clamp(f*1.05-fr*.32,0.,1.); a=smoothstep(.05,.16,f)*k; c=(fQ.x>.5?tintaFria(cor,h):tinta(cor,h))*a; so=.4; }
      else if(m==6){                               // cristal: facetas chapadas, luz interna que sobe da base, aresta branca
        vec3 L=normalize(uSun*vec3(1.,1.,1.)+vec3(0.,.35,0.)); float nl=dot(N,L)*.5+.5, y=vT.y, f=pow(fr,2.2), v=nz(vL.xy*.6+vL.zz*.4+sem);
        vec3 esc=cor*cor*.55+vec3(.0,.02,.07), lu=mix(cor,vec3(1.),.72)*1.35; float d=smoothstep(.42,.46,nl)*.55+smoothstep(.70,.74,nl)*.45;
        c=mix(esc,cor*1.05,.35+.5*y); c=mix(c,lu,d*(.35+.65*y)); c+=cor*smoothstep(.60,.75,v)*.30; c+=vec3(.8,.95,1.)*f*.9;
        c+=vec3(2.4)*pow(max(0.,dot(reflect(-V,N),L)),24.); c+=mix(cor,vec3(1.),.4)*max(0.,fQ.x)*(.5+fr); c=mix(c,c*.35+cor*.25,uNight*.35); a=.93; so=0.;
        a*=smoothstep(0.,.06,perto+.03); c*=a; }
      else if(m==7){                               // espectro: forma de luz (espada, flecha). k = materializa da base à ponta
        float y=vT.y, n=nz(vL.zy*1.3+sem), q=smoothstep(k*1.25-.02,k*1.25-.16,y+n*.10), bd=exp(-abs(y+n*.10-k*1.25+.08)*26.)*step(k,.99), f=pow(fr,1.6);
        c=mix(cor*.95,vec3(1.25)+cor*.35,smoothstep(.30,.0,fr)*.55+max(0.,fQ.x))+cor*f*1.5+(cor+.3)*smoothstep(.55,.75,nz(vec2(y*.5-t*.7,sem)))*.35;
        a=clamp(.72+f*.3,0.,1.); c=c*a*q+(cor*2.+1.5)*bd; a*=q; so=.35; }
      else if(m==8){                               // esfera de energia: miolo escuro ou aceso, veias que correm e borda viva
        vec3 d=normalize(vL); float n=nz(vec2(atan(d.z,d.x)*.318+t*.22+sem,d.y*.42-t*.34)), q=ny(vec2(atan(d.x,d.z)*.477-t*.35,d.y*.7+t*.2+sem)), f=pow(fr,1.8);
        float ve=smoothstep(.52,.60,n)*.6+smoothstep(.62,.7,q)*.6; if(fQ.x>.5){ c=cor*cor*.10+cor*ve*1.4*(.4+fr)+cor*f*3.2+vec3(1.)*pow(fr,6.)*1.3; a=1.; }
        else { float h=1.-fr*.95+ve*.25-.1; c=tintaFria(cor,h)+cor*f*1.2; a=.94; } c*=a; a*=k; c*=k; so=.3; }
      else if(m==9){                               // crescente de vento: gume branco por fora, pinceladas para dentro
        float x=vT.x, y=vT.y, pt=pow(max(0.,sin(3.14159*x)),.55), n=nz(vec2(x*1.1+sem-t*.9,y*.16)), gu=smoothstep(.80,.90,y)*smoothstep(1.,.965,y);
        float ri=smoothstep(.42,.60,n)*smoothstep(.0,.8,y)*smoothstep(1.,.9,y), q=smoothstep(1.-pt*1.02,1.-pt*.86,y); a=clamp(gu+ri*.75+.16*y,0.,1.)*q*k;
        c=(tintaFria(cor,.30+ri*.35)*(ri*.8+.16*y)+(vec3(2.5)+cor)*gu)*q*k; so=.5; }
      else if(m==10){                              // onda que entorta a cena: anel de refração
        float r=length(vT*2.-1.); if(r>1.) discard; float w=.30, d=(r-(1.-w))/w, f=sin(clamp(d,0.,1.)*3.14159); vec2 q=(vT*2.-1.)/max(r,.01);
        vec2 uv=clamp(suv-q*f*k*.06*vec2(uRes.y/uRes.x,1.),.002,.998); if(fundo(uv)<zF-1.5) uv=suv; vec3 s=texture(uScene,uv).rgb;
        float g=smoothstep(.78,.98,r)*smoothstep(1.,.97,r); o=vec4((s*f+cor*g*k*1.3)*A,f*A*step(.01,f)); return; }
      else if(m==11){                              // teto de tempestade: redemoinho de nuvens com clarões por dentro. k cobre
        float r=vT.y, an=vT.x*6.28319, g=an+3.4*r-t*.20-1.1/(r+.25), n=nz(vec2(cos(g),sin(g))*r*.36+t*.012)*.62+ny(vec2(cos(g*1.),sin(g))*r*.85-t*.02)*.38;
        float d=smoothstep(1.0,.55,r+(1.-k)*1.1+(n-.5)*.35), olho=smoothstep(.05,.13,r), h=n+.22*(1.-r);
        vec3 b=mix(mix(vec3(.018,.014,.055),vec3(.055,.048,.15),smoothstep(.34,.40,h)),vec3(.13,.12,.30),smoothstep(.56,.62,h));
        b+=cor*fQ.x*(smoothstep(.45,.75,n)*1.3+.10)*exp(-abs(r-fQ.y)*3.5); b+=cor*.22*exp(-r*7.)+cor*(1.-olho)*.7; a=d*.96; c=b*a; so=0.; }
      else if(m==12){                              // retículo do caçador: arcos que giram e cunhas que apontam para o centro
        vec2 q=vT*2.-1.; float r=length(q), an=atan(q.y,q.x), fw=fwidth(r)*1.4, a1=abs(fract((an+t*.9)/6.28319*3.)-.5), a2=fract((an-t*.6)/6.28319*4.+.5)-.5;
        float l=(1.-smoothstep(.022,.022+fw,abs(r-.80)))*smoothstep(.10,.13,a1)+(1.-smoothstep(.012,.012+fw,abs(r-.62)))*.8;
        float cu=smoothstep(0.,fw,.30*(r-.30)*.55-abs(a2)*r*1.2)*step(.34,r)*smoothstep(.56,.56-fw,r); l+=cu; l+=1.-smoothstep(.045,.045+fw,r);
        a=clamp(l,0.,1.)*k; c=(cor*2.1+.5*cu)*a+cor*.35*smoothstep(1.,.2,r)*k; so=.2; a*=.85; }
      else if(m==13){                              // feixe grosso: tubo com hélice
        float s=vT.x*2., y=vL.y*fQ.x, n=nz(vec2(s,y*.05-t*2.2+sem)), q=ny(vec2(s*1.5+y*.04,y*.08-t*3.4)), f=1.-fr; float h=f*.95+n*.35-.12+q*.12;
        a=smoothstep(.12,.32,h)*k; c=tintaFria(cor,h)*a*1.15; a*=.8; so=.3; }
      else if(m==15){                              // vagalhão: parede de água que se curva, com veios que sobem e crista de espuma
        float x=vT.x*fQ.x, y=vT.y, n=nz(vec2(x*.22+sem,y*.35-t*.75)), q=ny(vec2(x*.5-sem,y*.6-t*1.2)), bx=smoothstep(0.,.10,vT.x)*smoothstep(1.,.90,vT.x), es=smoothstep(.70,.80,y+n*.26-.08)+smoothstep(.10,.02,y+n*.05)*.8;
        float ve=smoothstep(.55,.63,n)*.55+smoothstep(.66,.74,q)*.4; c=mix(cor*cor*.35+vec3(0.,.02,.10),cor*.95,smoothstep(.1,.8,y+n*.2)); c=mix(c,mix(cor,vec3(1.),.45)*1.15,ve*.6); c=mix(c,vec3(1.45,1.6,1.7),clamp(es,0.,1.));
        a=(.80+.2*es)*smoothstep(1.,.93,y-n*.10)*bx*k; c*=a; so=0.; a*=smoothstep(0.,.3,perto+.1); }
      else if(m==14){                              // halo: disco de luz com raios finos
        vec2 q=vT*2.-1.; float r=length(q), an=atan(q.y,q.x), ra=pow(nz(vec2(an*.95493+sem,t*.05)),2.); float g=exp(-r*4.2)*1.5+ra*exp(-r*2.4)*.8;
        g*=smoothstep(1.,.55,r)*k; c=(cor*1.25+.16*g*g)*g; a=g*.22; so=.6; }
      a*=A; c*=A; if(a+max(c.r,max(c.g,c.b))<.004) discard;
      vec3 n0=fogged(vec3(0.),vP); float Tr=clamp(fogged(vec3(1.),vP).g-n0.g,0.,1.); o=vec4(c*Tr+n0*a*(1.-so),a*(1.-so)); }`;
  // Buraco negro: traça cada raio de luz em volta do horizonte (a gravidade curva o caminho) e soma o disco onde o raio cruza o plano
  const F_BU = GL_HEAD + `in vec3 vP, vN, vL; in vec2 vT; flat in vec4 fC, fP, fQ, fO; out vec4 o; uniform sampler2D uDepth, uScene; uniform vec2 uRes, uNF;
    uniform float uTempo; uniform mat4 uVP;` + GL_ENV + `
    float fundo(vec2 uv){ float z=texture(uDepth,uv).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
    void main(){ const float RM=7.; float h=fO.w/RM, k=fP.y, t=uTempo; vec3 ce=fO.xyz, rd=normalize(vP), ro=-ce/h, cor=fC.rgb*fC.rgb; float b=dot(ro,rd), q=b*b-dot(ro,ro)+RM*RM;
      if(q<0.) discard; float dc=length(ce)/h, ini=max(0.,-b-sqrt(q)), b0=sqrt(max(0.,dot(ro,ro)-b*b)); vec2 suv=gl_FragCoord.xy/uRes;
      vec3 fw=vec3(uVP[0].w,uVP[1].w,uVP[2].w); float cs=max(.05,dot(rd,normalize(fw))), L=fundo(suv)/cs/h; if(L<ini) discard;
      vec3 p=ro+rd*ini, v=rd, col=vec3(0.); float T=1., go=(1.-smoothstep(.45,1.,b0/RM))*k, an=ini, passou=0.; vec3 n=normalize(fQ.xyz), hv=cross(p,v); float h2=dot(hv,hv);
      vec3 ux=normalize(cross(n,vec3(.31,.2,.9))), uy=cross(n,ux);
      for(int i=0;i<44;i++){ float r=length(p), d=clamp(r*.17,.07,.9); if(r<1.){ T=0.; break; } if(r>RM&&dot(p,v)>0.) break; if(an>L){ passou=1.; break; }
        v=normalize(v-1.5*h2*p/(r*r*r*r*r)*d*go); vec3 s=p+v*d; float a0=dot(p,n), a1=dot(s,n);
        if(a0*a1<0.){ vec3 x=mix(p,s,a0/(a0-a1)); float rr=length(x); if(rr>1.7&&rr<5.6){ float an2=atan(dot(x,uy),dot(x,ux));
          float g=an2*.95493*.5+2.2/rr+t*(1.6/rr), f=clamp((texture(uNoise,vec2(g,rr*.16-t*.05)).r-.3)*2.5,0.,1.)*.65+clamp((texture(uNoise,vec2(g*2.,rr*.45+t*.03)).g-.3)*2.6,0.,1.)*.35;
          float e=smoothstep(1.7,2.1,rr)*smoothstep(5.6,3.2,rr), de=e*smoothstep(.22,.62,f+e*.32), dop=1.+.65*dot(normalize(cross(n,x)),-v), q2=clamp(1.-(rr-1.9)/2.9,0.,1.);
          vec3 cc=mix(cor*1.1,mix(cor*2.2,vec3(1.9,1.45,1.9),.55)*1.2,smoothstep(.30,.42,q2)); cc=mix(cc,vec3(3.2,2.8,2.9),smoothstep(.72,.82,q2)); col+=T*cc*de*dop*dop*k; T*=1.-de*.82*k; } }
        p=s; an+=d; }
      float ph=exp(-abs(b0-2.62)*9.)*k; vec4 cl=uVP*vec4(v*50.,1.); vec2 uv=cl.xy/max(cl.w,.01)*.5+.5; if(cl.w<=0.||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))) uv=clamp(mix(suv,uv,.2),.002,.998);
      if(passou>.5||fundo(uv)/cs/h<dc-1.2) uv=suv; vec3 s=texture(uScene,uv).rgb*(1.-.45*go);
      float bo=smoothstep(1.,.9,b0/RM)*min(1.,k*3.); vec3 f=s*T+col+cor*ph*1.5*step(b0,3.4)*T; o=vec4(f*bo,bo); }`;
  // Marcas no chão, projetadas pela profundidade: 0 rachadura acesa, 1 geada, 2 queimado, 3 poça de sombra, 4 mira de área, 5 mira em faixa, 6 brasa, 7
  // selo mágico (círculo do atlas de Fx)
  const SOLO = { rachadura: 0, geada: 1, queimado: 2, sombra: 3, mira: 4, faixa: 5, brasa: 6, selo: 7 };
  const V_SO = GL_HEAD + `uniform mat4 uVP; uniform vec3 uCtr, uMed; uniform vec2 uGiro; out vec3 vP;
    const vec3 C[8]=vec3[8](vec3(-1,-1,-1),vec3(1,-1,-1),vec3(1,1,-1),vec3(-1,1,-1),vec3(-1,-1,1),vec3(1,-1,1),vec3(1,1,1),vec3(-1,1,1));
    const int I[36]=int[36](0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,6,2,3,7,6,1,2,6,1,6,5,0,4,7,0,7,3);
    void main(){ vec3 q=C[I[gl_VertexID]]*uMed; vP=uCtr+vec3(q.x*uGiro.x-q.z*uGiro.y,q.y,q.x*uGiro.y+q.z*uGiro.x); gl_Position=uVP*vec4(vP,1.); }`;
  const F_SO = GL_HEAD + `in vec3 vP; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes, uGiro; uniform mat4 uIVP; uniform vec3 uCtr, uMed, uCorC;
    uniform vec4 uPa, uCelC; uniform float uTempo, uPix, uPlano; uniform int uModo; uniform sampler2D uFx;` + GL_ENV + `
    float nz(vec2 u){ return clamp((texture(uNoise,u).r-.30)*2.5,0.,1.); }
    vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
    float racha(vec2 x){ vec2 n=floor(x), f=fract(x), mg=vec2(0.), mr=vec2(0.); float md=8.;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+h2(n+g)*.9-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } } md=8.;
      for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j), r=g+h2(n+g)*.9-f; if(dot(mr-r,mr-r)>.0001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return md; }
    float selo(vec2 m, float g, float lod){ float c=cos(g), s=sin(g); m=vec2(m.x*c-m.y*s,m.x*s+m.y*c)*.965; return textureLod(uFx,mix(uCelC.xy,uCelC.zw,m*.5+.5),lod).a; }
    // uPa: progresso, tempo, semente, alfa
    void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec4 w=uIVP*vec4(vec3(uv,texture(uDepth,uv).r)*2.-1.,1.); vec3 p=w.xyz/w.w, q; float par=1.;
      // na água a marca boia: em vez do fundo, vale o ponto em que o olhar fura o plano da superfície
      if(uPlano>.5){ vec3 d=normalize(vP); float t=uCtr.y/d.y; if(t<=0.||t>length(p)+.1) discard; p=d*t; q=p-uCtr; }
      // parede não é chão: acima do tornozelo só recebe a marca o que está de barriga para cima (capim baixo passa)
      else { q=p-uCtr; vec3 n=cross(dFdx(p),dFdy(p)); par=mix(smoothstep(1.05,.45,q.y),1.,smoothstep(.45,.75,abs(n.y)/max(length(n),1e-9))); }
      vec2 m=vec2(q.x*uGiro.x+q.z*uGiro.y,-q.x*uGiro.y+q.z*uGiro.x); if(abs(q.y)>uMed.y||any(greaterThan(abs(m),uMed.xz))) discard;
      vec2 z=m/uMed.xz; float r=length(z), an=atan(z.y,z.x), k=uPa.x, t=uPa.y, sem=uPa.z, a=0.; vec3 c=vec3(0.), cor=uCorC*uCorC; float fa=uModo==7?smoothstep(.62,.12,q.y)*smoothstep(uMed.y,uMed.y*.75,-q.y):smoothstep(uMed.y,uMed.y*.6,abs(q.y));
      if(uModo==0){ float n=nz(m*.07+sem), al=smoothstep(1.,.62,r+(1.-n)*.30), q0=clamp(3.4/max(uMed.x,uMed.z),.42,1.5), d=racha(m*q0+sem*9.), l=smoothstep(.09*al+.010,.0,d)*al, es=smoothstep(.22*al,.02,d)*al;
        float br=k*(.75+.25*sin(t*5.+n*9.)); c=cor*l*br*3.4+vec3(1.,.9,.7)*smoothstep(.045*al,.0,d)*al*br*2.2+cor*exp(-r*2.8)*br*.35; a=clamp(es*.75+l*.3,0.,.92); }
      else if(uModo==1){ float n=nz(m*.09+sem), al=smoothstep(1.,.62,r+(1.-n)*.32+(1.-k)*1.2), d=racha(m*1.15+sem*5.), ra=nz(vec2(an*2.6,r*.5+sem));
        float f=al*(.42+.35*smoothstep(.45,.6,ra)); c=mix(vec3(.42,.72,1.),vec3(1.05,1.15,1.25),smoothstep(.35,.7,n))*f*(uAmb*1.3+uSunCol*.5+.12); a=f*.9;
        float l=smoothstep(.05,.0,d)*al; c+=vec3(.6,.95,1.2)*l*.8; float bd=exp(-abs(r+(1.-n)*.32+(1.-k)*1.2-.86)*16.)*step(k,.97); c+=vec3(.7,1.3,1.7)*bd; }
      else if(uModo==2){ float n=nz(m*.11+sem), al=smoothstep(1.,.45,r+(1.-n)*.32); a=al*.84; c=vec3(.016,.010,.022)*a+cor*smoothstep(.62-.3*k,.80,nz(m*.3+sem))*al*k*1.5; }
      else if(uModo==3){ float g=an+3.2*r-t*1.3, n=nz(vec2(cos(g),sin(g))*r*.4+sem), al=smoothstep(1.,.75,r+(1.-k)*1.1), l=smoothstep(.52,.62,n);
        a=al*.86; c=mix(vec3(.010,.003,.030),cor*.55,l*.8)*a+cor*exp(-abs(r-(1.-(1.-k)*1.1)*.9)*14.)*al*2.2; }
      else if(uModo==4){ float R=uMed.x, fw=max(fwidth(r),.002)*1.2, l=1.-smoothstep(.018,.018+fw,abs(r-.965)); l+=(1.-smoothstep(.006,.006+fw,abs(r-.88)))*.7;
        float tk=abs(fract((an+t*.35)/6.28319*36.)-.5), g4=abs(fract((an-t*.5)/6.28319*4.)-.5); l+=smoothstep(.30,.24,tk)*smoothstep(.84,.85,r)*smoothstep(.925,.915,r)*.0;
        l+=smoothstep(.34,.30,abs(fract((an+t*.35)/6.28319*24.)-.5)*1.)*(smoothstep(.885,.89,r)*smoothstep(.935,.93,r))*.8;
        float ch=smoothstep(.10*(1.15-r)*2.,.0,g4*r)*smoothstep(.62,.64,r)*smoothstep(.86,.84,r); l+=ch; float on=exp(-abs(fract(r*.9-t*.55)-.5)*12.)*r;
        float ce=smoothstep(.055+fw,.055,r)+smoothstep(fw,0.,abs(r-.10)-.008); l+=ce; if(r>1.) discard; a=(.10+.16*r*r+on*.10+l*.55)*k; c=(cor*(.16+.30*r*r+on*.42)+(cor*1.7+.5)*l)*k; }
      else if(uModo==5){ float v=z.x*.5+.5, w2=abs(z.y), l=smoothstep(.90,.94,w2)+smoothstep(1.-.10*uMed.z/uMed.x,1.-.05*uMed.z/uMed.x,abs(z.x)); l=min(l,1.);
        float se=smoothstep(.16,.10,abs(fract(v*uMed.x/uMed.z*.8-t*1.1+w2*.35)-.5)); a=(.13+.45*l+.22*se*(1.-w2*.5))*k; c=(cor*(.16+se*.75)+(cor*1.7+.45)*l)*k; }
      else if(uModo==7){                           // o círculo se risca em volta, o miolo cresce de dentro e no fim tudo se apaga da borda para o centro
        if(r>1.) discard; float ab=min(k*3.4,1.), gi=t*.55, lod=max(0.,log2(length(p)*uPix*256./uMed.x)), u=fract(an/6.28319+.5+t*.09);
        float v=r>.705?selo(z,gi,lod):r>.385?selo(z,-gi*.8,lod):selo(z,gi*1.7,lod), re=r>.705?step(u,ab*1.02):r>.385?smoothstep(0.,.12,ab*1.25-r*1.05):smoothstep(.45,.9,ab); v*=re;
        float fio=r>.70&&ab<1.?exp(-abs(u-ab)*46.)*smoothstep(.70,.76,r)*smoothstep(1.,.95,r):0., sa=1.-smoothstep(.80,1.,k), su=smoothstep(sa*1.15-.12,sa*1.15,r);
        c=cor*(v*2.2+fio*3.4)+vec3(1.)*smoothstep(.70,1.,v)*.65+cor*(.24*(1.-r)+.10)*ab; c+=cor*exp(-abs(r-sa)*20.)*step(k,.995)*(1.-sa)*3.; a=min(1.,v*.85+fio)+.26*ab*smoothstep(1.,.93,r)*(1.-v); c*=1.-su; a*=1.-su; c*=sem; a*=sem; }
      else { float n=nz(m*.16+sem+t*.03), al=smoothstep(1.,.5,r+(1.-n)*.34); float f=smoothstep(.48,.62,n)*al*k; c=cor*f*2.2+vec3(1.,.8,.4)*smoothstep(.66,.78,n)*al*k*2.; a=al*.55*k; }
      vec3 n0=fogged(vec3(0.),p); float T=clamp(fogged(vec3(1.),p).g-n0.g,0.,1.)*fa*par*uPa.w; o=vec4(c*T,a*T); if(o.a+o.r+o.g+o.b<.003) discard; }`;
  Reg.programas.push(() => [[V_EN, F_EN], [V_EN, F_BU], [V_SO, F_SO]]);

  // ---------- malhas da energia (vértices no formato de Malha; o uv leva os dados que cada modo pede) ----------
  const nova = () => new Malha();
  // esfera geodésica: cada triângulo leva a posição baricêntrica no uv, e a cúpula tira daí os hexágonos
  const geodesica = n => { const m = nova(), f = (1 + Math.sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f],
        [0, -1, -f],
    [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(un), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9],
      [5, 11, 4], [11, 10, 2],
    [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], P = [], U = [],
      I = [];
    for (const [a, b, c] of F) { const q = (i, j) => un([0, 1, 2].map(k => V[a][k] * (n - i - j) + V[b][k] * i + V[c][k] * j)),
        tri = (...L) => { L.forEach((p, i) => { I.push(P.length);
      P.push(p); U.push([[1, 0], [0, 1], [0, 0]][i]); }); };
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { tri(q(i, j), q(i + 1, j), q(i, j + 1));
      if (i + j < n - 1) tri(q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } } return m.remendo(P, I, { uv: U, nor: P }); };
  const MALHA = {
    geo: () => geodesica(6),
    esfera: () => { const P = []; const m = nova();
      return m.grade(28, 18, (u, v) => { const a = u * TAU, b = v * PI, p = [sin(b) * cos(a), -cos(b), sin(b) * sin(a)]; P.push(p); return p; }, { nor: P });
      },
    chapa: () => nova().grade(26, 10, (u, v) => [u * 2 - 1, v, 0]),
    tubo: () => nova().grade(40, 10, (u, v) => [cos(u * TAU), v, sin(u * TAU)]),
    funil: () => nova().grade(44, 14, (u, v) => { const r = .28 + .72 * v ** 1.6; return [cos(u * TAU) * r, v, sin(u * TAU) * r]; }),
    disco: () => nova().grade(56, 8, (u, v) => [cos(u * TAU) * v, 0, sin(u * TAU) * v]),
    quadro: () => nova().grade(1, 1, (u, v) => [u * 2 - 1, v * 2 - 1, 0]),
    casco: () => nova().grade(22, 20, (u, v) => { const z = v < .28 ? -1 + v / .28 : (v - .28) / .72 * 4.2,
          r = v < .28 ? Math.sqrt(Math.max(0, 1 - z * z)) : (1 - (z / 4.2)) ** 1.25;
      return [cos(u * TAU) * r, sin(u * TAU) * r, z]; }),
    // cristais de seis lados com ponta torta: base em y = 0
    cristal: () => { const m = nova(), r = rngOf(5),
        A = [...Array(6)].map((_, i) => { const a = i / 6 * TAU + r() * .3; return [cos(a), sin(a), .82 + r() * .3]; }), P = [], I = [], U = [];
      for (const [y, k] of [[-.12, .72], [.30, 1], [.70, .88]]) for (const q of A) {
          P.push([q[0] * q[2] * k, y + (y > .5 ? (q[0] * .10 + q[1] * .05) : 0), q[1] * q[2] * k]); U.push([0, clamp(y, 0, 1)]); }
      P.push([.12, 1, -.08]); U.push([0, 1]); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = j * 6 + i, b = j * 6 + (i + 1) % 6;
        I.push(a, b + 6, b, a, a + 6, b + 6); }
      for (let i = 0; i < 6; i++) I.push(12 + i, 18, 12 + (i + 1) % 6); return m.remendo(P, I, { uv: U, duro: 1 }); },
    // lasca de gelo comprida: ponta em -z
    lasca: () => { const m = nova(), P = [], I = [], U = []; for (const [z, k] of [[-.35, .62], [.25, 1], [.7, .55]]) for (let i = 0; i < 5;
        i++) { const a = i / 5 * TAU + z; P.push([cos(a) * k, sin(a) * k, z]);
      U.push([0, .5 - z * .5]); } P.push([0, 0, -1], [0, 0, 1.05]); U.push([0, 1], [0, 0]);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const a = j * 5 + i, b = j * 5 + (i + 1) % 5;
      I.push(a, b, b + 5, a, b + 5, a + 5); } for (let i = 0; i < 5; i++) I.push(i, 15, (i + 1) % 5, 10 + i, 10 + (i + 1) % 5, 16);
      return m.remendo(P, I, { uv: U, duro: 1 }); },
    // crescente: duas folhas em leque com um pouco de barriga; vT.x ao longo do arco, vT.y de dentro para o gume. Avança para -z
    crescente: () => { const m = nova(); for (const s of [-1, 1]) m.grade(34, 7, (u, v) => { const a = (u - .5) * 2.5, r = .42 + .58 * v, w = 1 - v;
          return [sin(a) * r, s * w * w * .16, -cos(a) * r + .72]; }); return m; },
    // espada de luz: ponta em -z, cabo em z = +.42; vT.y 0 no cabo, 1 na ponta
    espada: () => { const m = nova(), f = (c, e, ch) => { const n0 = m.P.length / 3;
        m.em({ r: [-PI / 2, 0, 0] }, () => m.extruda(c, e, 0, 0, 0, { chanfro: ch })); for (let i = n0; i < m.P.length / 3; i++) {
      m.UV[i * 2] = 0; m.UV[i * 2 + 1] = clamp((.42 - m.P[i * 3 + 2]) / 1.5, 0, 1); } };
      f([[-.075, .1], [-.092, .74], [0, 1.08], [.092, .74], [.075, .1]], .04, .045);
      f([[-.24, .05], [-.15, .115], [0, .08], [.15, .115], [.24, .05], [.12, .01], [0, -.01], [-.12, .01]], .055, .012);
      f([[-.02, .03], [.02, .03], [.02, -.28], [-.02, -.28]], .04, 0); f([[0, -.42], [.05, -.35], [0, -.27], [-.05, -.35]], .05, .015); return m; },
    flecha: () => { const m = nova(), f = (c, e, g = 0) => { const n0 = m.P.length / 3;
        m.em({ r: [-PI / 2, 0, 0] }, () => m.em({ r: [0, g, 0] }, () => m.extruda(c, e)));
      for (let i = n0; i < m.P.length / 3; i++) { m.UV[i * 2] = 0; m.UV[i * 2 + 1] = clamp((.6 - m.P[i * 3 + 2]) / 1.3, 0, 1); } };
      for (const g of [0, PI / 2]) {
      f([[-.016, -.55], [.016, -.55], [.016, .5], [-.016, .5]], .03, g); f([[0, .72], [.085, .46], [0, .52], [-.085, .46]], .02, g);
      f([[-.09, -.62], [0, -.48], [.09, -.62], [.09, -.44], [0, -.28], [-.09, -.44]], .012, g); }
      return m; },
  };
  const MA = {}, INS = 24, MAXI = 700, inst = new Float32Array(MAXI * INS); let vbI = null, ens = [], nEn = 0;
  const solos = [], usaCena = new Set([MODO.buraco, MODO.distorce]);
  function preparaGL(R) {
    const gl = R.gl; R.P.mag_en = R.prog(V_EN, F_EN); R.P.mag_bu = R.prog(V_EN, F_BU); R.P.mag_so = R.prog(V_SO, F_SO); vbI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbI);
    gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
    for (const k in MALHA) { const f = MALHA[k]().fim(), vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, f.buf, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.BYTE, true, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 32, 28);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbI); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribDivisor(3 + i, 1); }
      MA[k] = { vao, n: f.n, k }; }
    gl.bindVertexArray(null); R.ganchos.fx.push(desenhaEnergia);
  }
  /* Uma forma de energia neste quadro. m = matriz 3×4 no mundo (lista de 12), cor [r,g,b], o: { a: alfa, k: progresso, sem: semente, q: [4 números do modo], frente: 1 grava profundidade } */
  function energia(malha, modo, m, cor, o = {}) {
    if (nEn >= MAXI) return; let q = ens[nEn]; if (!q) q = ens[nEn] = { M: new Float64Array(12), v: new Float32Array(12) }; nEn++; q.g = MA[malha];
    q.modo = MODO[modo]; const M = q.M, v = q.v;
    for (let i = 0; i < 12; i++) M[i] = m[i]; v[0] = cor[0]; v[1] = cor[1]; v[2] = cor[2]; v[3] = o.a ?? 1; v[4] = q.modo; v[5] = o.k ?? 1; v[6] = 0;
    v[7] = o.sem ?? 0; const p = o.q; v[8] = p ? p[0] : 0;
    v[9] = p ? p[1] : 0; v[10] = p ? p[2] : 0; v[11] = p ? p[3] ?? 0 : 0;
    q.ord = q.modo === MODO.nuvem ? 0 : q.modo === MODO.cristal || q.modo === MODO.espectro ? 1 : 2; }
  /* Marca no chão por `dur` segundos. o: { raio, cor, dur, entra, sai, larg, comp, yaw, alt, segue } → objeto vivo (mude x,y,z,k à vontade) */
  function solo(tipo, x, y, z, o = {}) { const q = { tipo: SOLO[tipo], x, y, z, raio: o.raio ?? 2, larg: o.larg, comp: o.comp, alt: o.alt ?? 1.6,
        cor: corE(o.cor ?? o.elem ?? 'fogo'), t: 0, dur: o.dur ?? 3, entra: o.entra ?? .15,
    sai: o.sai ?? .6, yaw: o.yaw ?? R_() * TAU, sem: R_() * 10, k: 1, esfria: o.esfria || 0, segue: o.segue || null, a: o.a ?? 1, selo: o.selo,
      vel: o.vel ?? 1, forca: o.forca ?? 1, brando: 1, fim() { this.dur = Math.min(this.dur, this.t + .2); this.sai = .2; } };
    q.brando = Math.min(1, .5 / lumi(q.cor)); if (solos.length > 48) solos.shift(); solos.push(q);
    if (q.tipo < 3 && q.raio > 1.7 && q.comp === undefined && !(ultD.t > tempo - .3 && hyp(ultD.x - x, ultD.z - z) < 1.5)) { ultD.x = x; ultD.z = z;
    ultD.t = tempo; deita(x, y, z, { raio: q.raio * .85, dur: q.dur }); } return q; }
  const ultD = { x: 0, z: 0, t: -9 };
  const lumi = c => .3 * c[0] * c[0] + .59 * c[1] * c[1] + .11 * c[2] * c[2] + .05;       // cores claras (luz, raio) entram mais fracas, para não estourar
  const ct = [0, 0, 0], md = [0, 0, 0], gi = [0, 0], pa = [0, 0, 0, 0];
  function desenhaEnergia(R, s) {
    if (!nEn && !solos.length) return; const gl = R.gl, cam = s.cam; let cena = false;
    for (let i = 0; i < nEn; i++) if (usaCena.has(ens[i].modo)) cena = true;
    const lisa = R.q.simples && !cena && !solos.length; if (cena || !R.copiou && !lisa) R.copiaCena(cena); gl.bindFramebuffer(gl.FRAMEBUFFER, R.main.f); R.bind(5, gl.TEXTURE_2D, lisa ? R.fundoT : R.copy.d);
    R.bind(4, gl.TEXTURE_2D, lisa ? null : R.copy.t); gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
    const lote = (L, prog, grava) => { if (!L.length) return; R.use(prog, { uTempo: tempo, uDepth: 5, uScene: 4 }); gl.bindBuffer(gl.ARRAY_BUFFER, vbI);
      let n = 0; for (const q of L) { const o = n * INS, M = q.M;
      for (let i = 0; i < 12; i++) inst[o + i] = M[i]; inst[o + 3] = M[3] - cam[0]; inst[o + 7] = M[7] - cam[1]; inst[o + 11] = M[11] - cam[2];
      for (let i = 0; i < 12; i++) inst[o + 12 + i] = q.v[i]; n++; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, n * INS); gl.depthMask(!!grava);
      for (let a = 0; a < L.length;) { let b = a; while (b < L.length && L[b].g === L[a].g) b++; const g = L[a].g; gl.bindVertexArray(g.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbI);
        for (let i = 0; i < 6; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, INS * 4, a * INS * 4 + i * 16);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, g.n, b - a); a = b; } gl.depthMask(false); };
    const vv = ens.slice(0, nEn), por = (a, b) => a.g.k < b.g.k ? -1 : a.g.k > b.g.k ? 1 : 0, lente = vv.filter(q => q.modo === MODO.buraco);
    lote(lente, 'mag_bu');
    if (solos.length) { const M = R.env.uVP, F = temFx() ? Fx.cel : {}; R.bind(9, gl.TEXTURE_2D, R.fxT);
      R.use('mag_so', { uTempo: tempo, uDepth: 5, uFx: 9, uPix: 2 / (hyp(M[1], M[5], M[9]) * R.h) }); gl.bindVertexArray(R.empty); gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const q of solos) {
      const fx = q.comp !== undefined; if (q.segue) { q.x = q.segue.x; q.y = q.segue.y; q.z = q.segue.z; } const ag = tona(q.x, q.y, q.z);
      ct[0] = q.x - cam[0]; ct[1] = (ag === null ? q.y : ag + .05) - cam[1]; ct[2] = q.z - cam[2]; md[0] = fx ? q.comp / 2 : q.raio; md[1] = q.alt;
      md[2] = fx ? q.larg / 2 : q.raio; gi[0] = cos(q.yaw); gi[1] = sin(q.yaw);
      pa[0] = q.k * (q.esfria ? Math.max(0, 1 - q.t / q.esfria) : 1) * Math.min(1, q.entra ? q.t / q.entra : 1); pa[1] = tempo; pa[2] = q.sem;
      pa[3] = q.a * clamp((q.dur - q.t) / q.sai, 0, 1); if (q.tipo === 2) pa[0] = Math.max(0, 1 - q.t / (q.esfria || 2.5));
      if (q.tipo === 7) { pa[0] = Math.min(1, q.t / q.dur); pa[1] = q.t * q.vel; pa[2] = q.forca * q.brando;
        R.set({ uCelC: F['circ' + q.selo] || [0, 0, 1, 1] }); }
      R.set({ uPlano: ag === null ? 0 : 1, uCtr: ct, uMed: md, uGiro: gi, uCorC: q.cor, uPa: pa, uModo: q.tipo }); gl.drawArrays(gl.TRIANGLES, 0, 36); }
      gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); }
    lote(vv.filter(q => q.ord === 0 && q.modo !== MODO.buraco).sort(por), 'mag_en'); lote(vv.filter(q => q.ord === 1).sort(por), 'mag_en', true);
    lote(vv.filter(q => q.ord === 2 && q.modo !== MODO.buraco).sort(por), 'mag_en'); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
    R.bind(4, gl.TEXTURE_2D, null); }

  // ---------- matrizes no mundo ----------
  // em pé, girada por yaw
  const pe = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => { const c = cos(yaw), s = sin(yaw);
    return [c * sx, 0, s * sz, x, 0, sy, 0, y, -s * sx, 0, c * sz, z]; };
  // -z do modelo aponta para d (unitário)
  const mirado = (x, y, z, d, giro = 0, sx = 1, sy = sx, sz = sx) => { let r = abs(d[1]) > .985 ? [1, 0, 0] : un([-d[2], 0, d[0]]), u = crz(r, d);
    if (giro) { const c = cos(giro), s = sin(giro), a = r;
    r = [a[0] * c + u[0] * s, a[1] * c + u[1] * s, a[2] * c + u[2] * s]; u = [u[0] * c - a[0] * s, u[1] * c - a[1] * s, u[2] * c - a[2] * s]; }
    return [r[0] * sx, u[0] * sy, -d[0] * sz, x, r[1] * sx, u[1] * sy, -d[1] * sz, y, r[2] * sx, u[2] * sy, -d[2] * sz, z]; };
  // y do modelo aponta para d (cristais tortos)
  const erguido = (x, y, z, d, giro, sx, sy, sz = sx) => { const r0 = un(crz(d, abs(d[1]) < .9 ? [0, 1, 0] : [cos(giro), 0, sin(giro)])), f0 = crz(r0, d),
      c = cos(giro), s = sin(giro),
    r = [r0[0] * c + f0[0] * s, r0[1] * c + f0[1] * s, r0[2] * c + f0[2] * s], f = crz(r, d);
    return [r[0] * sx, d[0] * sy, f[0] * sz, x, r[1] * sx, d[1] * sy, f[1] * sz, y, r[2] * sx, d[2] * sy, f[2] * sz, z]; };
  // virado para a câmera
  const cartaz = (x, y, z, s, giro = 0) => { const c0 = G.cam0; return mirado(x, y, z, un([x - c0[0], y - c0[1], z - c0[2]]), giro, s, s, s); };

  // ---------- corpos de luz: imagem residual do personagem e casca etérea sobre qualquer modelo com ossos ----------
  const V_FA = GL_HEAD + GL_OSSO + `out vec3 vP, vN, vO; void main(){ vP=osso(aP,1.); vN=normalize(osso(aS,0.)); vO=aP; vP+=vN*.012; gl_Position=uVP*vec4(vP,1.); }`;
  const F_FA = GL_HEAD + `in vec3 vP, vN, vO; out vec4 o; uniform vec4 uCorF, uParF; uniform float uTempo;` + GL_ENV +
    `
    // uParF: miolo cheio, subida (0..1 materializa de baixo para cima; >=2 = inteiro), altura, semente
    void main(){ vec3 N=normalize(vN), V=normalize(-vP), c=uCorF.rgb*uCorF.rgb; float fr=1.-abs(dot(N,V)), n=texture(uNoise,vO.xy*.22+vec2(uParF.w,-uTempo*.35)).r, f=pow(fr,1.7);
      float a=uParF.x+f*.75+smoothstep(.55,.62,n)*.22, sobe=1., bd=0.; if(uParF.y<2.){ float h=vO.y/uParF.z+(n-.5)*.22, k=uParF.y*1.25-.1; sobe=smoothstep(k,k-.03,h); bd=exp(-abs(h-k)*22.); }
      vec3 q=c*(uParF.x*1.2+f*2.6+smoothstep(.55,.62,n)*.5)+vec3(1.)*pow(fr,5.)*.7; q=q*sobe+(c*2.+1.2)*bd; a=clamp(a*sobe+bd,0.,1.)*uCorF.a; if(a<.01) discard; o=vec4(q*uCorF.a,a*.55); }`;
  Reg.programas.push(() => [[V_FA, F_FA]]);
  const fantasmas = [], cascas = [], mF = new Float32Array(576);
  // Copia a pose atual do corpo e deixa a imagem parada no ar, sumindo. o: { dx,dy,dz: desloca, cheio }
  function fantasma(ent, cor, dur = .45, o = {}) { const p = ent.pose || ent._pose; if (!p || !p.W || !G || (ent === G.player && !G.cam3)) return null;
    const n = p.m.ossos.length * 12, M = new Float64Array(n), c = G.cam0;
    for (let i = 0; i < n; i += 12) { for (let j = 0; j < 12; j++) M[i + j] = p.mats[i + j]; M[i + 3] += c[0] + (o.dx || 0); M[i + 7] += c[1] + (o.dy || 0);
      M[i + 11] += c[2] + (o.dz || 0); }
    if (fantasmas.length > 14) fantasmas.shift(); const q = { m: p.m, M, cor: corE(cor), t: 0, dur, cheio: o.cheio ?? .35, a: o.a ?? .8 }; fantasmas.push(q);
    return q; }
  // Casca de energia colada no corpo vivo neste quadro (chamar em todo quadro). k: 0..1 materializa, 2 = inteiro
  const casca = (ent, cor, a = .6, k = 2, cheio = .12) => { const p = ent.pose || ent._pose;
    if (p && p.W) cascas.push({ m: p.m, p, cor: corE(cor), a, k, cheio, h: (ent.h || 1.7) * 1.05 / (Array.isArray(ent.escala) ? 1 : ent.escala || 1) }); };
  function desenhaFantasmas(R, s) {
    if (!fantasmas.length && !cascas.length) return; const gl = R.gl, cam = s.cam; gl.bindFramebuffer(gl.FRAMEBUFFER, R.main.f); gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); R.use('mag_fa', { uTempo: tempo });
    const um = (m, cor, a, par) => { R.set({ uCorF: [cor[0], cor[1], cor[2], a], uParF: par });
      gl.uniform4fv(R.cur.u.uOss.l, mF, 0, Math.min(576, m.ossos.length * 12)); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
    for (const q of fantasmas) { const n = q.M.length; for (let i = 0; i < n; i++) mF[i] = q.M[i];
      for (let i = 0; i < n; i += 12) { mF[i + 3] = q.M[i + 3] - cam[0]; mF[i + 7] = q.M[i + 7] - cam[1];
      mF[i + 11] = q.M[i + 11] - cam[2]; } const k = 1 - q.t / q.dur; um(q.m, q.cor, q.a * k, [q.cheio * k, 2, 1, q.dur]); }
    for (const q of cascas) { mF.set(q.p.mats.subarray(0, Math.min(576, q.m.ossos.length * 12))); um(q.m, q.cor, q.a, [q.cheio, q.k, q.h, 1]); }
    cascas.length = 0; gl.bindVertexArray(null); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }

  // =====================================================================================================================
  // 2. PEÇAS DE JOGO: chão, alvos, dano, feitiços vivos, luz, sólidos, projéteis
  // =====================================================================================================================
  const firme = b => b > 0 && SOLID[b] === 1 && !FOFO[b], topoDe = (Y, b) => { const C = CAIXAS[b];
    return Y + (C ? Math.min(1, C.reduce((m, q) => Math.max(m, q[4]), 0)) : 1); };
  // Onde se pisa na coluna (x,z) a partir da altura y: desce até o primeiro sólido ou, se y caiu dentro da terra, sobe. Não atravessa teto, e a tona da
  // água ou da lava conta como chão
  function chao(x, z, y) { const W = G.world, X = Math.floor(x), Z = Math.floor(z), Y = Math.floor(y + .001); let b = W.get(X, Y, Z); if (b < 0) return y;
    if (firme(b)) { for (let i = 1; i < 5; i++) { const q = W.get(X, Y + i, Z);
        if (!firme(q)) return LIQ[Math.max(0, q)] ? tona(x, Y + i, z) ?? y : topoDe(Y + i - 1, b); b = q; } return y; }
    if (LIQ[b]) return tona(x, y, z) ?? y;
    for (let i = 1; i < 21; i++) { const q = W.get(X, Y - i, Z); if (q < 0) return y; if (LIQ[q]) return Y - i + .9; if (firme(q)) return topoDe(Y - i, q); }
    return y; }
  // Altura da superfície do líquido que cobre este ponto (ou que está logo abaixo dele); null em terra firme
  function tona(x, y, z) { const W = G.world, X = Math.floor(x), Z = Math.floor(z); let Y = Math.floor(y);
    if (!LIQ[Math.max(0, W.get(X, Y, Z))]) { Y = Math.floor(y - .35); if (!LIQ[Math.max(0, W.get(X, Y, Z))]) return null; }
    for (let i = 1; i < 7; i++) if (!LIQ[Math.max(0, W.get(X, Y + i, Z))]) return Y + i - .1; return null; }
  const meio = e => [e.x, e.y + (e.h || 1.7) * .55, e.z], noAlvo = a => a.hpMax !== undefined || a.def ? meio(a) : [a.x, a.y, a.z];
  const dirDe = q => q === G.player ? q.dir() : [-sin(q.yaw), 0, -cos(q.yaw)], ehJog = q => q === G.player;
  // Quem pode apanhar. Gente, montaria e bicho manso ficam fora das magias de área: só entram se o jogador mirou neles de propósito (presa) ou se já
  // estão brigando
  let presa = null; const manso = e => e.tipo === 'humano' || e.tipo === 'pip' || e.tipo === 'item' || !!e.veiculo || !!e.npc ||
    !!(e.def.guia || e.def.comp && e.def.comp.veiculo);
  const vale = (quem, e) => !e.morto && !e.fora && !e.oculto && !e.def.intocavel && hostil(quem, e) &&
    (e.time !== 'neutro' || !manso(e) && (e === presa || e.bravo > 0));
  // tudo que quem conjura pode ferir, a até r de um ponto (conta a largura do bicho)
  const inimigos = (quem, x, y, z, r) => { const L = []; for (const e of G.ents.list) { if (!vale(quem, e)) continue; const a = clamp(y, e.y, e.y + e.h) - y;
    if ((e.x - x) ** 2 + a * a + (e.z - z) ** 2 < (r + e.w * (+e.escala || 1)) ** 2) L.push(e); } const P = G.player;
    if (quem !== P && !P.morto && hostil(quem, P)) { const a = clamp(y, P.y, P.y + P.h) - y;
    if ((P.x - x) ** 2 + a * a + (P.z - z) ** 2 < (r + P.w) ** 2) L.push(P); } return L; };
  const amigos = (quem, r) => { const L = [quem], P = G.player, do_ = t => t === 'jogador' || t === 'aliado',
      meu = q => do_(quem.time) ? do_(q.time) : q.time === quem.time;
    for (const e of G.ents.list) if (e !== quem && !e.morto && !e.def.intocavel && e.tipo !== 'pip' && meu(e) &&
        (e.x - quem.x) ** 2 + (e.z - quem.z) ** 2 < r * r) L.push(e);
    if (quem !== P && do_(quem.time) && (P.x - quem.x) ** 2 + (P.z - quem.z) ** 2 < r * r) L.push(P); return L; };
  let atual = null;                                 // magia que está causando o dano (para saber se escala com ataque ou magia)
  /* Dano mágico. o: { k: empurrão, ky, de:[x,z] centro do empurrão, efeito:[chave, seg, força], magia: true|false, seco: não solta o efeito sorteado do elemento } */
  function fere(quem, e, dano, elem, o = {}) {
    if (!e || e.morto || quem && quem.remoto) return 0; let n = dano, crit = false;      // magia de amigo aqui é só imagem: quem fere é o jogo dele
    if (temRPG() && RPG.dano) { n = RPG.dano(quem, dano, elem, { magia: o.magia ?? (atual ? atual.ramo === 'arcano' || atual.ramo === 'pacto' : true),
            alvo: e }); crit = ehJog(quem) && !!RPG.critou; }
    else if (ehJog(quem)) { n = dano * (1 + (quem.nivel - 1) * .1); if (R_() < .08) { crit = true; n *= 1.6; } }
    const c = o.de || [quem.x, quem.z], dx = e.x - c[0], dz = e.z - c[1], l = hyp(dx, dz) || 1, k = o.k ?? 2,
      r = G.ents.fere(e, { dano: n, elem, de: quem, kx: dx / l * k, kz: dz / l * k, ky: o.ky || 0, crit, tipo: 'magia', semEfeito: o.seco });
    if (o.efeito && r > 0 && !e.morto) efeito(e, o.efeito[0], o.efeito[1], o.efeito[2], quem); return r; }
  const efeito = (e, k, seg, f = 1, de = null) => { if (temRPG() && RPG.efeito) return RPG.efeito(e, k, seg, f, de); return null; };
  const explode = (quem, x, y, z, r, dano, elem, o = {}) => { const L = inimigos(quem, x, y, z, r);
    for (const e of L) { const d = hyp(e.x - x, e.z - z), f = o.cheio ? 1 : 1 - .45 * clamp(d / (r + e.w), 0, 1);
      fere(quem, e, dano * f, elem, { de: [x, z], k: 5, ky: 4, ...o }); } return L; };
  function cura(e, n) { if (Juntos.encena) return 0; if (e.remoto) return Juntos.cura(e, n); if (ehJog(e)) return e.cura(n); const v = Math.min(n, e.hpMax - e.hp); if (v > 0) { e.hp += v; Bus.emit('curou', e, v); } return v; }
  const treme = (x, y, z, f) => { const P = G.player, d = hyp(P.x - x, P.y - y, P.z - z), k = f * clamp(1.15 - d / 42, 0, 1); if (k > .02) G.treme(k); };

  // tremor contínuo: mantém a câmera vibrando em `f` sem acumular
  const vibra = (x, y, z, f) => { if (!G.opt.tremor) return; const P = G.player, d = hyp(P.x - x, P.y - y, P.z - z);
    G.tremor = Math.max(G.tremor, f * clamp(1.15 - d / 42, 0, 1)); };

  // ---------- som: usa os efeitos de audio.js quando existirem; senão, toca uma versão sintetizada daqui ----------
  const VOZES = {                                   // [ruído: freq, q, dur, ganho, tipo, até] · [tom: de, até, dur, ganho, onda, atraso]
    fogo: [[[700, .5, .7, .5, 'lowpass', 2400], [2600, .7, .25, .2, 'bandpass', 900]], [[150, 60, .4, .22, 'triangle', 0]]],
    gelo: [[[5200, 2.5, .3, .22, 'bandpass', 7600]], [[1760, 2637, .25, .09, 'triangle', 0], [2349, 3520, .3, .07, 'sine', .05],
          [3136, 3140, .4, .05, 'sine', .1]]],
    raio: [[[3800, .4, .22, .5, 'highpass', 900], [260, .7, .6, .5, 'lowpass', 90]], [[900, 60, .16, .16, 'sawtooth', 0]]],
    vento: [[[900, 1.6, .4, .4, 'bandpass', 3200]], [[520, 1100, .18, .05, 'sine', 0]]],
      agua: [[[500, .7, .6, .5, 'lowpass', 1700]], [[300, 640, .2, .08, 'sine', 0]]],
    terra: [[[180, .8, .6, .9, 'lowpass', 70], [900, .8, .18, .3, 'bandpass', 300]], [[90, 38, .4, .4, 'triangle', 0]]],
    luz: [[[6000, 1, .4, .05, 'highpass', 8000]], [[784, 790, .5, .09, 'triangle', 0], [988, 992, .5, .08, 'triangle', .07],
          [1319, 1322, .7, .08, 'sine', .14]]],
    sombra: [[[240, 1.2, .8, .45, 'lowpass', 90]], [[196, 87, .7, .15, 'sawtooth', 0], [208, 92, .7, .1, 'sine', 0]]],
    eter: [[[3000, 1.2, .4, .1, 'bandpass', 6000]], [[587, 1175, .4, .09, 'triangle', 0], [880, 1760, .5, .06, 'sine', .06]]],
    vapor: [[[2400, .5, .5, .35, 'highpass', 1200]], [[220, 180, .1, .16, 'square', 0]]], fisico: [[[1500, 1, .15, .4, 'bandpass', 600]], []],
    conjura: [[], [[330, 660, .45, .05, 'triangle', 0], [495, 990, .5, .04, 'sine', .08]]],
      boom: [[[420, .5, 1.5, 1, 'lowpass', 45], [1500, .5, .4, .5, 'bandpass', 300]], [[95, 26, 1.1, .6, 'triangle', 0]]],
    nega: [[], [[210, 160, .12, .1, 'square', 0]]], corte: [[[4200, 1.6, .16, .4, 'bandpass', 1500]], [[1900, 700, .1, .06, 'sawtooth', 0]]] };
  let ultSom = {}; const ouviu = (n, min) => { if (tempo - (ultSom[n] ?? -9) < min) return true; ultSom[n] = tempo; return false; };
  function som(n, x, y, z, v = 1, p = 1) {
    if (ouviu(n, .05) || !G.snd) return; const S = G.snd, P = G.player, d = x === undefined ? 0 : hyp(P.x - x, P.y - y, P.z - z),
      g = v * clamp(1.1 - d / 46, 0, 1); if (g < .03) return; const nome = 'magia_' + n;
    if (Reg.som[nome] || (S.tem && S.tem(nome))) return void S.play(nome, { x, y, z, v, p });
    const q = VOZES[n] || VOZES[{ natureza: 'vento', cura: 'luz', veneno: 'agua', ruido: 'raio' }[n]] || VOZES.eter;
    try { if (S.noise) for (const [f, Q, dur, a, t, to] of q[0]) S.noise(f * p, Q, dur, a * g, t, to * p);
      if (S.tone) for (const [f, to, dur, a, t, dl] of q[1]) S.tone(f * p, to * p, dur, a * g, t, dl); } catch (e) {} }

  // ---------- feitiços vivos: passo(f, dt, k) a cada quadro, com k = t/dur ----------
  const vivos = []; const feitico = (dur, passo, o = {}) => { const f = { t: 0, dur, passo, ...o }; vivos.push(f); return f; };
  // fumaça de sombra que se abre e some depressa, para não tapar a luta
  const puff = (x, y, z, esc, n = 1) => { for (let i = 0; i < 9 * n; i++) { const a = R_() * TAU, v = e_(.8, 2.6) * esc;
      parte({ x: x + cos(a) * .2 * esc, y: y + e_(-.4, .4) * esc, z: z + sin(a) * .2 * esc, vx: cos(a) * v, vy: e_(.2, 1.4), vz: sin(a) * v,
            vida: e_(.22, .5), tam: .35 * esc, tam2: e_(.7, 1.1) * esc, cel: 'fumaca' + (i & 3), soma: 0, cor: [.30, .13, .48],
      cor2: [.12, .04, .24], giro: a, vgiro: e_(-2, 2), arrasto: 2, curva: 1, alfa: .85 });
      parte({ x, y, z, vx: cos(a) * v * 2, vy: e_(-1, 2.5), vz: sin(a) * v * 2, vida: e_(.3, .7), tam: e_(.08, .2) * esc, tam2: 0, cor: 'sombra', forca: 2.8,
        cel: 'losango', nucleo: .5, curva: 2, arrasto: 2 }); } };
  const espera = (seg, fn) => feitico(seg, () => {}, { fim: fn });
  const luzes = [], luz = (x, y, z, r, c, f = 1) => { luzes.push({ x, y, z, r, c: [c[0] * f, c[1] * f, c[2] * f] }); };
  const solidos = []; // modelos de verdade (pedra, metal) deste quadro: { k: chave em Reg.modelo, M, o }
  const solido = (k, M, o) => { solidos.push({ k, M, o: o || {} }); };
  // Efeito colado na câmera (primeira pessoa) nasce pequeno e cresce ao se afastar: o clarão da própria mão não pode cegar quem joga
  const rente = (x, y, z) => { const c = G.cam0, d = hyp(x - c[0], y - c[1], z - c[2]); return d > 3 ? 1 : Math.max(.2, d / 3); };
  const parte = o => { if (temFx()) Fx.parte(o); }, solta = (k, x, y, z, o) => { if (!temFx()) return; const r = rente(x, y, z);
    Fx.solta(k, x, y, z, r < 1 ? { ...o, esc: (o && o.esc || 1) * r, n: (o && o.n || 1) * (.4 + .6 * r) } : o); },
    onda = (x, y, z, o) => { if (temFx()) return Fx.onda(x, y, z, o && o.normal ? { ...o, raio: (o.raio ?? 5) * rente(x, y, z) }
        : tona(x, y, z) !== null ? { ...o, normal: [0, 1, 0] } : o); };
  const TIPOS = { arcano: 0, invoca: 1, engenho: 2, flor: 3 },
    // círculo mágico: deitado no chão é marca nossa, baixinha, que não pinta o corpo de quem está em cima; solto no ar é o de Fx
    circ = (x, y, z, o) => { if (!temFx()) return null; if (o.normal) return Fx.circulo(x, y, z, o);
      if (TIPOS[o.tipo] === undefined) { const t = tona(x, y, z); return t === null ? Fx.circulo(x, y, z, o) : naTona(x, t, z, o); }
      return (deita(x, y, z, o), solo('selo', x, y, z, { alt: 1.3, yaw: 0, sai: .12, ...o, selo: TIPOS[o.tipo] })); },
    // sobre a água o círculo de Fx não tem chão onde se projetar: vira um disco solto que boia na superfície
    naTona = (x, y, z, o) => { const s = o.segue; return Fx.circulo(x, y + .06, z, { ...o, tipo: o.tipo === 'aviso' || o.tipo === 'faixa' ? 'arcano' : o.tipo,
            normal: [0, 1, 0], segue: s ? { get x() { return s.x; }, get y() { return (tona(s.x, s.y + .3, s.z) ?? s.y) + .06; }, get z() { return s.z; } }
          : null }); },
    // a relva se deita sob os círculos de Fx: um deles, invisível, acompanha cada marca nossa
    deita = (x, y, z, o) => temFx() ? Fx.circulo(x, y, z, { tipo: 'arcano', raio: o.raio, dur: o.dur, segue: o.segue, forca: 0 }) : null,
      raioFx = (...a) => { if (temFx()) Fx.raio(...a); };
  const quantos = (n, dt) => { const k = n * dt * (temFx() && Fx.densidade || 1); return (k | 0) + (R_() < k % 1 ? 1 : 0); };
  // onda de choque que entorta a imagem
  const choque = (x, y, z, raio, dur = .45, cor = [1, 1, 1], n = null) => rente(x, y, z) < .34 ? null : feitico(dur,
      (f, dt, k) => { const r = raio * (.12 + .88 * sai(k));
      energia('quadro', 'distorce', n ? mirado(x, y, z, n, 0, r) : cartaz(x, y, z, r), cor, { a: 1 - k * k, k: (1 - k) * 1.4 }); });
  const halo = (x, y, z, s, cor, a = 1, k = 1, sem = 0) => energia('quadro', 'halo', cartaz(x, y, z, s * rente(x, y, z)), cor, { a, k, sem });
  // estouro de energia: clarão, linhas, lascas de luz e anel, sem fumaça (a de fogo é a 'explosao' de Fx)
  function fulgor(x, y, z, cor, esc = 1, o = {}) { const c = corE(cor);
    parte({ x, y, z, vida: .22, tam: 4.4 * esc, tam2: 5.4 * esc, cor: c, forca: 1.5, cel: 'brilho', nucleo: 1, curva: 4 });
    parte({ x, y, z, vida: .3, tam: 4.6 * esc, tam2: 7 * esc, cor: c, forca: 1.7, cel: 'explosao', giro: R_() * 6, curva: 4 });
    parte({ x, y, z, vida: .16, tam: 2.8 * esc, tam2: 3.4 * esc, cor: c, forca: 1.6, cel: 'impacto', nucleo: 1, giro: R_() * 6, curva: 4 });
    const n = (o.n ?? 1) * 26; for (let i = 0; i < n; i++) { const d = un([e_(-1, 1), e_(-.5, 1), e_(-1, 1)]), v = e_(3, 12) * Math.sqrt(esc),
        l = i % 3 === 0; parte({ x, y, z, vx: d[0] * v, vy: d[1] * v + 1.5, vz: d[2] * v, vida: l ? e_(.6, 1.3) : e_(.2, .5),
            tam: l ? e_(.12, .34) * esc : e_(.08, .15) * esc, tam2: .02, cor: i % 5 ? c : [1, .96, .9], forca: 2.4, cel: l ? 'losango' : 'faisca',
            estica: l ? 0 : .06, grav: l ? 8 : 3, arrasto: 2, vgiro: e_(-7, 7), nucleo: .8, curva: l ? 0 : 4 }); }
    if (o.onda !== false) onda(x, y, z, { raio: 4.6 * esc, cor: c.map(v => v * .8), dur: .45 });
    if (temFx()) Fx.luz(x, y, z, 12 * esc, [c[0] * 2.6, c[1] * 2.6, c[2] * 2.6], .5); }
  // solta o visual do impacto de um elemento
  const PRE = { fogo: 'fogo', gelo: 'gelo', raio: 'raio', vento: 'vento', agua: 'agua', terra: 'terra', luz: 'luz', sombra: 'sombra', eter: 'eter',
      natureza: 'folha', veneno: 'agua', ruido: 'estatica', vapor: 'vapor', fisico: 'impacto' };
  function estoura(elem, x, y, z, esc = 1, o = {}) { const c = corE(elem);
    solta(PRE[elem] || 'impacto', x, y, z, { esc, elem, n: o.n ?? 1, cor: elem === 'agua' || elem === 'terra' || elem === 'natureza' ||
          elem === 'fogo' ? undefined : c }); solta('impacto', x, y, z, { esc: esc * 1.1, elem, n: .7 });
    if (o.onda !== false && esc > .8) onda(x, y, z, { raio: 2.6 * esc, cor: c, dur: .4 });
    if (temFx()) Fx.luz(x, y, z, 5 + esc * 4, [c[0] * 2.4, c[1] * 2.4, c[2] * 2.4], .3); }

  // ---------- mira ----------
  const trava = () => { const t = typeof Combate !== 'undefined' && Combate ? Combate.trava : null; return t && !t.morto && !t.fora ? t : null; };
  // Para onde o jogador aponta: inimigo travado, inimigo perto do centro da tela, ou o bloco sob a mira. Sempre devolve também o chão embaixo
  function mira(alc = 40, livre = false) {
    const P = G.player, W = G.world, c = G.cam0, d = G.camDir, fora = G.cam3 ? hyp(c[0] - P.x, c[1] - P.y - P.eye, c[2] - P.z) : 0,
      h = W.ray(c[0], c[1], c[2], d[0], d[1], d[2], alc + fora, true); let e = livre ? null : trava();
    if (e && hyp(e.x - P.x, e.y - P.y, e.z - P.z) > alc * 1.15) e = null; const T0 = h ? h.t : alc + fora;
    if (!e && !livre) { let bd = .16; for (const q of G.ents.list) { const calmo = q.time === 'neutro' && !(q.bravo > 0);
        if (calmo ? q.morto || q.oculto || q.def.intocavel || manso(q) : !vale(P, q)) continue;
        const m = meio(q), v = [m[0] - c[0], m[1] - c[1], m[2] - c[2]], l = hyp(...v); if (l > alc + fora || l < fora * .6) continue;
      const cs = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l, a = Math.acos(clamp(cs, -1, 1)) - Math.atan(q.w * (+q.escala || 1) / l);
      if (a < bd && (!calmo || a < .004) && W.livre(P.x, P.y + P.eye, P.z, ...m)) { bd = a; e = q; } } }
    let x, y, z; if (e) [x, y, z] = meio(e); else { x = c[0] + d[0] * (T0 - .05); y = c[1] + d[1] * (T0 - .05); z = c[2] + d[2] * (T0 - .05);
      const dx = x - P.x, dz = z - P.z, l = hyp(dx, dz); if (l > alc) { x = P.x + dx / l * alc; z = P.z + dz / l * alc; } }
    return { x, y, z, e, chao: chao(x, z, e ? e.y + .5 : h && h.t < alc + fora ? y + .1 : Math.min(y, P.y + 6)) }; }
  const alvoDe = (quem, alvo, alc) => { if (alvo && alvo.x !== undefined) { if (alvo.chao !== undefined) return alvo; const p = noAlvo(alvo);
      return { x: p[0], y: p[1], z: p[2], e: alvo.hpMax !== undefined ? alvo : null, chao: chao(alvo.x, alvo.z, alvo.y + .5) }; }
    if (ehJog(quem)) return mira(alc); const e = quem.alvo && !quem.alvo.morto ? quem.alvo : G.ents.procura(quem, alc); if (e) return alvoDe(quem, e, alc);
    const d = dirDe(quem), x = quem.x + d[0] * alc * .5, z = quem.z + d[2] * alc * .5;
    return { x, y: quem.y + 1, z, e: null, chao: chao(x, z, quem.y) }; };
  // Ponta do cajado, mão direita ou frente do peito
  function mao(q) {
    const c = G.cam0, p = q.pose || q._pose; if (ehJog(q)) { if (!G.cam3 || !p || !p.W) { const d = q.dir(), r = [cos(q.yaw), 0, -sin(q.yaw)];
        return [q.x + d[0] * .7 + r[0] * .32, q.y + q.eye - .22 + d[1] * .7, q.z + d[2] * .7 + r[2] * .32]; }
      const a = q.arma; if (a && a.classe === 'cajado' && q.lamina) return q.lamina.ponta.slice(); }
    if (p && p.W && p.i) for (const o of ['maoD', 'arma', 'mao']) { const i = p.i(o);
      if (i >= 0) { const v = p.ponto(o, p.m.ossos[i].p); if (hyp(v[0] + c[0] - q.x, v[2] + c[2] - q.z) < 4) return [v[0] + c[0], v[1] + c[1], v[2] + c[2]]; }
      }
    const d = dirDe(q); return [q.x + d[0] * (q.w + .4), q.y + q.h * .65, q.z + d[2] * (q.w + .4)]; }
  const rumo = (a, b) => un([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);

  // ---------- projéteis mágicos ----------
  const projs = [];
  /* o: { de, p:[x,y,z], d:[x,y,z], vel, grav, vida, raio, guia (rad/s), alvo, perfura, atravessa: ignora blocos, desenha(p, dt), aoAcertar(p, e), aoFim(p, onde) } onde: 'bloco'|'tempo'|'ente' */
  function lancaP(o) { const p = { t: 0, vel: 20, grav: 0, vida: 3, raio: .4, guia: 0, ja: new Set(), x: o.p[0], y: o.p[1], z: o.p[2], dx: o.d[0], dy: o.d[1],
        dz: o.d[2], ...o }; projs.push(p); return p; }
  function andaP(p, dt) {
    p.t += dt; if (p.t > p.vida) return fimP(p, 'tempo'); if (p.passo) p.passo(p, dt); const a = p.alvo;
    if (a && p.guia && !(a.morto || a.fora)) { const m = noAlvo(a), d = rumo([p.x, p.y, p.z], m), k = Math.min(1, p.guia * dt),
        v = un([p.dx + (d[0] - p.dx) * k, p.dy + (d[1] - p.dy) * k, p.dz + (d[2] - p.dz) * k]); p.dx = v[0]; p.dy = v[1]; p.dz = v[2]; }
    if (p.grav) { let vx = p.dx * p.vel, vy = p.dy * p.vel - p.grav * dt, vz = p.dz * p.vel; p.vel = hyp(vx, vy, vz) || .01; p.dx = vx / p.vel;
      p.dy = vy / p.vel; p.dz = vz / p.vel; }
    let falta = p.vel * dt; if (!p.atravessa) { const h = G.world.ray(p.x, p.y, p.z, p.dx, p.dy, p.dz, falta + .05, true);
      if (h) { falta = Math.max(0, h.t - .03); p.bateu = h; } }
    // varre o caminho inteiro do quadro contra os corpos
    const ax = p.x, ay = p.y, az = p.z; p.x += p.dx * falta; p.y += p.dy * falta; p.z += p.dz * falta;
    if (p.aoAcertar) { const L = [], jog = !ehJog(p.de) && hostil(p.de, G.player) ? [G.player] : [], v2 = falta * falta;
      for (const E of [G.ents.list, jog]) for (const e of E) {
      if (p.ja.has(e) || (e === G.player ? e.morto : !vale(p.de, e))) continue; const es = +e.escala || 1, r = p.raio + e.w * es,
        k = v2 ? clamp(((e.x - ax) * p.dx + (e.z - az) * p.dz) * falta / v2, 0, 1) : 0, x = ax + p.dx * falta * k, y = ay + p.dy * falta * k,
        z = az + p.dz * falta * k; if ((e.x - x) ** 2 + (e.z - z) ** 2 < r * r && y > e.y - p.raio && y < e.y + e.h * es + p.raio) L.push([k, e, x, y, z]); }
        L.sort((q, w) => q[0] - w[0]);
      for (const [, e, x, y, z] of L) { p.ja.add(e); if (!p.perfura) { p.x = x; p.y = y; p.z = z; } p.aoAcertar(p, e); if (!p.perfura) return fimP(p, 'ente');
        } }
    if (p.bateu) return fimP(p, 'bloco'); if (p.desenha) p.desenha(p, dt); }
  const fimP = (p, onde) => { p.fora = true; if (p.aoFim) p.aoFim(p, onde); };
  // fita de luz atrás de algo que voa, sempre virada para a câmera
  function fita(chave, x, y, z, d, larg, cor, dur = .22) { if (!temFx()) return; const c = G.cam0, s = un(crz(d, [x - c[0], y - c[1], z - c[2]]));
    Fx.rastro(chave, [x - s[0] * larg, y - s[1] * larg, z - s[2] * larg], [x + s[0] * larg, y + s[1] * larg, z + s[2] * larg], { cor, dur }); }

  // ---------- registro ----------
  const apelido = k => String(k).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_(de|do|da|dos|das|a|ao|o)(?=_|$)/g,
      '').replace(/[^a-z0-9]/g, '').replace(/s$/, ''), APE = new Map();
  /* Registra uma magia. d: { nome, desc, elem, ramo, tipo, custo, recarga, tempo, dano, alc, area (raio mostrado no chão antes de soltar), faixa:[comp, larg], pose, selo (tipo do círculo), simb(g), usa(G, quem, alvo, poder) } */
  function magia(chave, d) { const m = Reg.magia[chave] = { chave, desc: '', custo: 10, recarga: 5, tempo: .4, tipo: 'projetil', alc: 32, ...d };
    m.icone = (g, tam) => pintaIcone(g, tam, chave); APE.set(apelido(chave), chave); APE.set(apelido(m.nome), chave); return m; }
  const def = k => { if (!k) return null; if (Reg.magia[k]) return Reg.magia[k]; const a = APE.get(apelido(k)); return a ? Reg.magia[a] : null; };

  // ---------- recarga e mana ----------
  const rec = new Map(); let sobre = 0;             // sobre: segundos de sobrecarga (recarga tripla, metade da mana)
  const recarga = k => { const d = def(k), r = d && rec.get(d.chave); return r ? clamp(r.t / r.dur, 0, 1) : 0; },
    faltaS = k => { const d = def(k), r = d && rec.get(d.chave); return r ? Math.max(0, r.t) : 0; };
  const custo = k => { const d = def(k); return !d ? 0 : G &&
      G.modo === 'criativo' ? 0 : Math.round((d.custo || 0) * (sobre > 0 && d.tipo !== 'suprema' ? .5 : 1)); };
  const pode = k => { const d = def(k); if (!d) return 'nenhuma'; if (recarga(k) > 0) return 'recarga'; if (G.player.mana < custo(k)) return 'mana';
    return d.pode ? d.pode(G.player) || '' : ''; };
  const botaRecarga = (d, k = 1) => { let t = d.recarga * k; if (temRPG() && RPG.at) t *= 1 - clamp(RPG.at.recarga || 0, 0, .8);
    if (G.modo === 'criativo') t = Criativo.op.semEspera ? 0 : Math.min(t, d.tipo === 'suprema' ? 4 : 1); rec.set(d.chave, { t, dur: Math.max(.05, t) }); };

  // ---------- tempo, câmera e quadro de destaque ----------
  let lentoT = 0, lentoK = 1, lentoOn = false, camFx = null, dentro = false, velozT = 0;
  // seg em tempo real
  const lento = (k, seg) => { if (typeof Combate !== 'undefined' && Combate && Combate.para) return void Combate.para(seg, k); lentoK = k;
    lentoT = Math.max(lentoT, seg); lentoOn = true; G.mult = k; };
  // câmera das supremas: recua, sobe e abre o campo sem tirar o controle do jogador
  const camera = (dur, o) => { camFx = { t: 0, dur, dist: 4, alto: 1.6, fov: 10, inclina: 0, ...o }; };
  function aplicaCamera(g, dt) {
    if (dentro) return null; const temV = velozT > 0; if (!camFx && !temV) return null; dentro = true; let V; try { V = g.camera(dt); }
    finally { dentro = false; } if (!V) return null; V = { ...V, cam: V.cam.slice() };
    if (temV) { V.fov = (V.fov ?? g.opt.fov) + 14 * Math.min(1, velozT * 5); V.veloz = Math.max(V.veloz || 0, Math.min(1, velozT * 6)); }
    if (!camFx || !g.cam3) return V;
    const c = camFx, k = sm(0, .45, c.t) * (1 - sm(c.dur - .7, c.dur, c.t)), d = [-sin(V.yaw), 0, -cos(V.yaw)], q = [-d[0] * c.dist, c.alto, -d[2] * c.dist],
      l = hyp(...q), u = q.map(v => v / l), h = g.world.ray(...V.cam, ...u, l + .5, true), L = (h ? Math.max(0, h.t - .5) : l) * k;
    for (let i = 0; i < 3; i++) V.cam[i] += u[i] * L; V.fov = (V.fov ?? g.opt.fov) + c.fov * k; V.pitch = clamp(V.pitch + c.inclina * k, -1.5, 1.5); return V;
    }
  // Corte de anime: faixa diagonal com o olhar de quem conjura e o nome da técnica
  let corteEl = null, corteT = 0, retratoC = { k: '', c: null };
  const CSS = `#magia-corte{position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden;opacity:0;visibility:hidden}
    #magia-corte.on{opacity:1;visibility:visible} #magia-corte .faixa{position:absolute;left:-12%;width:124%;height:min(34vh,300px);top:50%;
      transform:translateY(-50%) rotate(-7deg) scaleY(0);overflow:hidden;
    background:linear-gradient(90deg,rgba(8,10,34,.96),var(--c2) 46%,rgba(8,10,34,.96));border-block:3px solid var(--c1);
      box-shadow:0 0 46px -4px var(--c1)}
    #magia-corte .linhas{position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 11px,rgba(255,255,255,.13) 12px 13px,
      transparent 14px 23px);width:200%}
    #magia-corte canvas{position:absolute;left:50%;top:50%;height:235%;transform:translate(-86%,-47%) rotate(7deg);
      filter:drop-shadow(0 0 22px var(--c1))}
    #magia-corte .nome{position:absolute;left:52%;top:50%;transform:translate(0,-50%) rotate(7deg) skewX(-8deg);
      font:400 clamp(15px,var(--fs,5.4vw),84px)/1 "Reggae One",serif;color:#fff;white-space:nowrap;
    text-shadow:0 0 26px var(--c1),0 3px 0 rgba(8,10,34,.85);-webkit-text-stroke:1px rgba(8,10,34,.4)}
    #magia-corte .nome small{display:block;font:700 clamp(11px,1.25vw,18px)/1.4 "M PLUS Rounded 1c",sans-serif;letter-spacing:.32em;color:var(--c1)}
    #magia-corte.on .faixa{animation:mcFaixa 1.02s cubic-bezier(.2,.9,.2,1) both}
    #magia-corte.on canvas{animation:mcRosto 1.02s cubic-bezier(.1,.8,.3,1) both}
    #magia-corte.on .nome{animation:mcNome 1.02s cubic-bezier(.1,.8,.3,1) both} #magia-corte.on .linhas{animation:mcLinhas 1.02s linear both}
    @keyframes mcFaixa{0%{transform:translateY(-50%) rotate(-7deg) scaleY(0)}14%,
      82%{transform:translateY(-50%) rotate(-7deg) scaleY(1)}100%{transform:translateY(-50%) rotate(-7deg) scaleY(0)}}
    @keyframes mcRosto{0%{translate:-34% 0}20%{translate:0 0}82%{translate:4% 0}100%{translate:26% 0}}
    @keyframes mcNome{0%{translate:60% 0;opacity:0}22%{translate:0 0;opacity:1}82%{translate:-2.5% 0;opacity:1}100%{translate:-30% 0;opacity:0}}
    @keyframes mcLinhas{to{transform:translateX(-50%)}} @media (prefers-reduced-motion:reduce){#magia-corte.on *{animation-duration:.01s!important;
      animation-delay:0s!important}#magia-corte.on .faixa{animation:none;transform:translateY(-50%) rotate(-7deg)}}`;
  const hexC = c => '#' + c.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  function rostoCorte() { const P = G.player; if (typeof Personagem === 'undefined' || !Personagem.vivo) return null;
    const v = Personagem.visualJogador ? Personagem.visualJogador(P) : P.visual, k = JSON.stringify([v, 1]); if (retratoC.k === k) return retratoC.c;
    try { retratoC = { k, c: Personagem.vivo(v, 420, 420, { corte: 'rosto', expr: 'determinado', yaw: .3, zoom: .82 }) }; }
    catch (e) { retratoC = { k, c: null }; } return retratoC.c; }
  function corteAnime(d) {
    if (typeof document === 'undefined' || document.body.classList.contains('semhud')) return;
    if (!corteEl) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); corteEl = document.createElement('div');
      corteEl.id = 'magia-corte';
      corteEl.setAttribute('aria-hidden', 'true'); corteEl.innerHTML =
        '<div class="faixa"><i class="linhas"></i><span class="rosto"></span><b class="nome"></b></div>'; document.body.append(corteEl); }
    const c = corE(d.elem), r = rostoCorte(); corteEl.style.setProperty('--c1', hexC(c.map(v => v * .75 + .25)));
    corteEl.style.setProperty('--c2', hexC([c[0] * .42 + .04, c[1] * .34 + .03, c[2] * .42 + .12]));
    const s = corteEl.querySelector('.rosto'); s.textContent = ''; if (r) { r.setAttribute('style', ''); s.append(r); }
    const n = corteEl.querySelector('.nome'); n.textContent = d.nome; n.style.setProperty('--fs', Math.min(5.4, 74 / d.nome.length).toFixed(2) + 'vw');
    const q = document.createElement('small'); q.textContent = d.lema || 'TÉCNICA SUPREMA'; n.prepend(q);
    corteEl.classList.remove('on'); void corteEl.offsetWidth; corteEl.classList.add('on'); corteT = 1.02; }

  // ---------- conjuração ----------
  let C = null, fila = null, minhaAnim = null; const SLOT = { KeyR: 0, KeyF: 1, KeyZ: 2, KeyX: 3, KeyG: 4 }, chaveDaCasa = i => { const P = G.player;
    return i < 4 ? P.magias && P.magias[i] : P.suprema; };
  const SELO = { arcano: 'arcano', lamina: 'arcano', pacto: 'invoca', engenho: 'engenho', vento: 'flor' };
  // O que se vê enquanto alguém conjura: círculo no chão, círculo na frente da mão e o ar correndo para ela
  function visualConjura(quem, d, dur) {
    const c = corE(d.elem), sup = d.tipo === 'suprema', selo = d.selo || (d.elem === 'luz' ? 'flor' : SELO[d.ramo] || 'arcano'),
      esc = clamp((quem.h || 1.7) / 1.75, .8, 3) * (+quem.escala || 1), R = (sup ? 3.6 : d.tempo > .42 ? 1.9 : 1.35) * esc;
    if (!d.baixo) circ(quem.x, quem.y + .06, quem.z, { tipo: selo, raio: R, cor: c, dur: dur + .75, segue: quem });
    if (sup) circ(quem.x, quem.y + .06, quem.z, { tipo: selo, raio: R * 1.75, cor: c, dur: dur + .9, segue: quem, vel: -.6, forca: .55 });
    som('conjura', quem.x, quem.y, quem.z, .7, sup ? .7 : 1.1);
    const at = { x: 0, y: 0, z: 0 }, n = [0, 0, 1]; let q = null; const dist = .55 * esc;
    feitico(dur + .22, (f, dt) => { if (quem.morto || f.para || d.vale && f.t < dur && !d.vale()) { f.t = 99; if (q) q.fim(); return; } const m = mao(quem),
          dd = ehJog(quem) ? quem.dir() : dirDe(quem), k = clamp(f.t / dur, 0, 1); at.x = m[0] + dd[0] * dist; at.y = m[1] + dd[1] * dist;
        at.z = m[2] + dd[2] * dist;
      n[0] = dd[0]; n[1] = dd[1]; n[2] = dd[2]; if (!q && d.frente !== false && f.t < dur) q = circ(at.x, at.y, at.z,
          { tipo: selo, raio: (sup ? 1.25 : d.tipo === 'inimigo' ? .9 : .62) * esc, cor: c, dur: dur + .3, normal: n, segue: at, vel: 2 });
      if (f.t < dur) { halo(m[0], m[1], m[2], (.3 + .5 * k) * esc, c, .8, .4 + .5 * k); luz(m[0], m[1], m[2], 4 + 3 * k, c, 1.1 * k);
        for (let i = quantos(sup ? 60 : 34, dt); i > 0; i--) { const a = R_() * TAU, b = e_(-1, 1), r = e_(.8, sup ? 2.6 : 1.5) * esc,
            s = Math.sqrt(1 - b * b), v = e_(.22, .42), ox = cos(a) * s * r, oy = b * r, oz = sin(a) * s * r;
        parte({ x: m[0] + ox, y: m[1] + oy, z: m[2] + oz, vx: -ox / v, vy: -oy / v, vz: -oz / v, vida: v, tam: e_(.05, .11) * esc, tam2: .02, cor: c,
              forca: 2.6, cel: 'faisca', estica: .05, nucleo: 1, curva: 3 }); } } }, { d }); }
  function preparo(quem, d) { visualConjura(quem, d, d.tempo); Bus.emit('conjura', quem, d.chave, d.tempo); }
  // Solta a magia de verdade
  function dispara(quem, d, alvo, poder) { if (ehJog(quem)) presa = alvo && alvo.e && alvo.e.time === 'neutro' ? alvo.e : null; const a0 = atual; atual = d;
    let ok; try { ok = d.usa(G, quem, alvo, poder); } finally { atual = a0; } if (ok === false) return false; Bus.emit('magia', quem, d.chave, alvo, poder); return true; }
  // Magia de outro jogador (ou da criatura dele): a mesma cena, sem dano, sem cura e sem gastar nada
  const SEM_CENA = /^(torreta_vapor|automato_aliado|sobrecarga|pacto_.*)$/;
  function encena(quem, chave, alvo) { const d = def(chave); if (!d || !G || SEM_CENA.test(d.chave)) return; const a0 = atual; atual = d;
    try { d.usa(G, quem, alvo, 1); } catch (e) { console.warn('cena da magia ' + chave, e); } finally { atual = a0; } }
  const nega = (k, m) => { if (ouviu('neg' + m, .5)) return; som('nega'); Bus.emit('magia-negada', k, m); const d = def(k);
    if (m === 'mana') G.aviso('Mana insuficiente para ' + d.nome, 'aviso'); else if (m && m !== 'recarga' && m !== 'nenhuma') G.aviso(m, 'aviso'); };

  function lanca(quem, chave, alvo, poder) {
    if (typeof Game !== 'undefined' && quem instanceof Game) return lanca(chave, alvo, poder); const d = def(chave); if (!d || !quem || !G) return false;
    if (ehJog(quem)) { const m = pode(chave); if (m) { nega(chave, m); return false; } if (C && C.fase !== 'solta') return false; comeca(d, alvo, poder ?? 1);
      return true; }
    if (quem.morto || quem.conjurando) return false; const ni = quem.dano ? clamp(quem.dano / 16, .5, 5) : 1,
      k = poder ?? (quem.time === 'aliado' ? 1 : ni * .75), t = Math.max(.25, d.tempo * (quem.time === 'aliado' ? 1 : 1.35));
    quem.conjurando = { chave: d.chave, k: 0 }; visualConjura(quem, d, t); Bus.emit('conjura', quem, d.chave, t);
    feitico(t + .3, (f) => { const c = quem.conjurando; if (c) c.k = f.t / (t + .3);
        if (quem.anim && (!quem.anim.acao || quem.anim._mag)) { quem.anim._mag = 1; quem.anim.acao = d.pose || 'conjura';
          quem.anim.k = clamp(f.t < t ? f.t / t * .42 : .42 + (f.t - t) / .3 * .5, 0, 1); }
      if (f.t >= t && !f.foi) { f.foi = 1; if (!quem.morto && !quem.fora) dispara(quem, d, alvoDe(quem, alvo, d.alc), k); } },
        { fim: () => { quem.conjurando = null; if (quem.anim && quem.anim._mag) { quem.anim.acao = undefined; quem.anim.k = undefined; quem.anim._mag = 0; } }
      }); return true; }

  function comeca(d, alvo, poder, i) {
    const P = G.player; C = { d, chave: d.chave, fase: 'conjura', t: 0, alvo: alvo ? alvoDe(P, alvo, d.alc) : null, poder: poder ?? 1, i, vis: null };
    preparo(P, d); if (d.tipo === 'suprema') { corteAnime(d); lento(.22, .62); camera(d.tempo + (d.cena || 3), d.cam);
      P.invul = Math.max(P.invul, d.tempo + .3); } P.conjurando = true; }
  // Botão da casa i desceu: magia de área mostra onde vai cair enquanto o botão estiver apertado
  function aperta(i) {
    if (!G || G.state !== 'jogo' || G.player.morto) return false; const k = chaveDaCasa(i), d = def(k); if (!d) return false;
    if (d.antes && d.antes(G.player)) return true; const m = pode(k); if (m) { nega(k, m); return true; } if (C && C.fase === 'mira') cancela();
    if (C) { if (C.fase === 'solta' || C.t > C.d.tempo * .5) fila = { i, t: .45 }; return true; }
    if (d.area || d.faixa || d.mostra) { C = { d, chave: d.chave, fase: 'mira', t: 0, i, poder: 1, alvo: null, marca: null }; G.player.conjurando = true; }
    else comeca(d, null, 1, i); return true; }
  function soltaCasa(i) { if (C && C.fase === 'mira' && C.i === i) { const c = C; const a = c.alvo || miraArea(c.d); limpaMarca(c); C = null;
      const m = pode(c.chave); if (m) { G.player.conjurando = false; nega(c.chave, m); return; } comeca(c.d, a, 1, i); }
    if (fila && fila.i === i) fila.solto = true; }
  const limpaMarca = c => { if (c && c.deita) { c.deita.fim(); c.deita = null; } if (c && c.marca) { c.marca.dur = Math.min(c.marca.dur, c.marca.t + .18);
      c.marca.sai = .18; c.marca = null; } };
  function cancela() { if (!C) return false; limpaMarca(C); C = null; fila = null; G.player.conjurando = false;
    for (const f of vivos) if (f.d && f.t < f.dur) f.para = true; return true; }
  const miraArea = d => { const P = G.player, a = mira(d.alc, !d.gruda); if (a.e) { a.x = a.e.x; a.z = a.e.z; a.chao = chao(a.x, a.z, a.e.y + .5); }
    a.y = a.chao; const dx = a.x - P.x, dz = a.z - P.z; a.yaw = Math.atan2(-dx, -dz); a.d = hyp(dx, dz) > .4 ? un([dx, 0, dz]) : dirDe(P); return a; };
  function andaConjura(dt) {
    const P = G.player; if (fila) { fila.t -= dt; if (fila.t <= 0) fila = null;
      else if (!C) { const q = fila; fila = null; aperta(q.i); if (q.solto) soltaCasa(q.i); } } if (!C) return;
    if (P.morto || G.state !== 'jogo') return void cancela(); C.t += dt; const c = C, d = c.d;
    if (P.esq && c.fase !== 'solta') return void cancela();
    if (c.fase === 'mira') { const a = c.alvo = miraArea(d), co = corE(d.elem);
      if (d.faixa) { const y = P.y; if (!c.marca) c.marca = solo('faixa', P.x, y, P.z, { cor: co, comp: d.faixa[0], larg: d.faixa[1], dur: 1e9, sai: .2,
              alt: 3 }); const m = c.marca; m.x = P.x + a.d[0] * d.faixa[0] / 2; m.z = P.z + a.d[2] * d.faixa[0] / 2; m.y = y;
        m.yaw = Math.atan2(a.d[2], a.d[0]); }
      else if (d.mostra) d.mostra(G, P, a, c, dt); else { if (!c.marca) c.marca = solo('mira', a.x, a.chao, a.z,
            { cor: co, raio: d.area, dur: 1e9, sai: .2, alt: 1.6, yaw: 0 }); c.marca.x = a.x; c.marca.y = a.chao; c.marca.z = a.z;
        if (!c.deita) c.deita = deita(a.x, a.chao, a.z, { raio: d.area, dur: 1e9, segue: c.marca }); } pose(.17); return; }
    if (c.fase === 'conjura') { const k = clamp(c.t / d.tempo, 0, 1); pose(k * .42); if (d.durante) d.durante(P, k, dt); if (c.t < d.tempo) return;
      const a = c.alvo || mira(d.alc); if (!d.alcLivre && !d.area) { /* mira viva até soltar */ } const cu = custo(d.chave);
      if (dispara(P, d, a, c.poder)) { if (G.modo !== 'criativo') P.mana = Math.max(0, P.mana - cu); botaRecarga(d); }
      else if (d.falha) nega(d.chave, d.falha); c.fase = 'solta'; c.t = 0; return; }
    const D = d.rec || .38; pose(.42 + clamp(c.t / D, 0, 1) * .5); if (c.t >= D) { C = null; P.conjurando = false; } }
  // Pose do jogador: entra por cima do que combate.js preencheu; se ninguém preenche P.anim, monta uma leitura própria
  function pose(k) {
    const P = G.player, d = C.d; let a = P.anim; if (!a || !a.mov) { a = P.anim = minhaAnim = minhaAnim || {}; const v = P.spd ?? hyp(P.vx, P.vz);
      a.mov = P.fly ? 'voa' : P.swim ? 'nada' : !P.was && P.vy > 1.5 ? 'pula' : !P.was && P.vy < -4 ? 'cai' : v > .3 ? P.corre ? 'corre' : 'anda' : 'parado';
      a.vel = v; a.vy = P.vy; a.fase = P.andou || 0; a.olhaP = P.pitch * .8; a.olhaY = 0; }
    a.acao = minhaAcao.nome = d.pose || 'conjura'; a.k = minhaAcao.k = k;
    if (C.fase !== 'solta' && !P.fly) { const f = Math.exp(-dtq * (d.parado || d.tipo === 'suprema' ? 26 : 9)); P.vx *= f; P.vz *= f; } }
  let dtq = 0; const soltaPose = () => { const P = G.player; if (!C && minhaAnim && P.anim === minhaAnim) { P.anim = null; minhaAnim = null; } };

  // =====================================================================================================================
  // 3. PEÇAS PÚBLICAS: orbe, erupção, chuva, sopro e cadeia (também para inimigos)
  // =====================================================================================================================
  const lado = yaw => [cos(yaw), 0, -sin(yaw)], frente = yaw => [-sin(yaw), 0, -cos(yaw)], QUENTE = { fogo: 1, terra: 1, fisico: 1 }, FRIO = [0, 0, 0, 0],
    FRIO1 = [1, 0, 0, 0];
  // Desenho do que voa. p: x,y,z,dx,dy,dz,t,esc
  function corpoVoa(p, estilo, elem, c, esc, dt) {
    const d = [p.dx, p.dy, p.dz], { x, y, z } = p, nasc = Math.min(1, p.t * 9); esc *= rente(x, y, z);
    if (estilo === 'lanca') { const g = p.t * 9, f = QUENTE[elem] ? FRIO : FRIO1;
      energia('casco', 'casco', mirado(x, y, z, d, g, .40 * esc, .40 * esc, .72 * esc * nasc), c, { sem: p.sem, q: f });
      energia('casco', 'casco', mirado(x + d[0] * .2, y + d[1] * .2, z + d[2] * .2, d, -g, .20 * esc, .20 * esc, .50 * esc * nasc),
      [Math.min(1, c[0] + .3), Math.min(1, c[1] + .35), Math.min(1, c[2] + .25)], { sem: p.sem + 3, q: f }); halo(x, y, z, 1.5 * esc, c, .8);
      luz(x, y, z, 7, c, 1.7); fita(p, x - d[0] * .6 * esc, y - d[1] * .6 * esc, z - d[2] * .6 * esc, d, .16 * esc, c, .2);
      for (let i = quantos(46, dt); i > 0; i--) parte({ x: x - d[0] * R_(), y: y - d[1] * R_() + e_(-.1, .1), z: z - d[2] * R_(), vx: e_(-1, 1),
            vy: e_(-.4, 1.6), vz: e_(-1, 1), vida: e_(.3, .7), tam: e_(.08, .2) * esc, tam2: .02, cor: c, forca: 2.6,
            cel: elem === 'fogo' ? 'disco' : 'estrela', nucleo: 1, curva: 2 }); }
    else if (estilo === 'lasca') { energia('lasca', 'cristal', mirado(x, y, z, d, p.sem * 6 + p.t * 5, .13 * esc, .13 * esc, .72 * esc * nasc), c,
          { sem: p.sem, q: [.4, 0, 0, 0] }); fita(p, x - d[0] * .5, y - d[1] * .5, z - d[2] * .5, d, .13 * esc, c, .18); luz(x, y, z, 4, c, .7);
      for (let i = quantos(16, dt); i > 0; i--) parte({ x, y, z, vx: e_(-.6, .6), vy: e_(-.6, .3), vz: e_(-.6, .6), vida: e_(.3, .8), tam: e_(.06, .16),
            cor: [.8, .95, 1], forca: 1.8, cel: R_() < .5 ? 'floco' : 'brilho', vgiro: 3 }); }
    else if (estilo === 'espada' || estilo === 'flecha') { const s = esc * (estilo === 'espada' ? 1.15 : 1.2);
      energia(estilo, 'espectro', mirado(x, y, z, d, p.giro || 0, s, s, s), c, { sem: p.sem, k: 1, q: [.25, 0, 0, 0] }); halo(x, y, z, .8 * esc, c, .5);
      fita(p, x - d[0] * .4, y - d[1] * .4, z - d[2] * .4, d, .14 * esc, c, .2); luz(x, y, z, 4, c, .7); }
    else if (estilo === 'bala') { halo(x, y, z, .55 * esc, c, 1); fita(p, x, y, z, d, .07 * esc, c, .1); luz(x, y, z, 3.5, c, .8); }
    else { const esc2 = .42 * esc * nasc * (1 + .06 * sin(p.t * 21));
      energia('esfera', 'orbe', pe(x, y, z, p.t * 2, esc2), c, { sem: p.sem, q: elem === 'sombra' || elem === 'ruido' ? FRIO1 : FRIO });
      halo(x, y, z, 1.35 * esc, c, .85, .9, p.sem); luz(x, y, z, 6, c, 1.3); fita(p, x, y, z, d, .22 * esc, c, .24);
      for (let i = quantos(22, dt); i > 0; i--) parte({ x: x + e_(-.2, .2), y: y + e_(-.2, .2), z: z + e_(-.2, .2), vx: e_(-.5, .5), vy: e_(-.3, .7),
            vz: e_(-.5, .5), vida: e_(.3, .7), tam: e_(.07, .17) * esc, tam2: .01, cor: c, forca: 2.4, cel: elem === 'sombra' ? 'losango' : 'estrela',
            nucleo: 1, curva: 2 }); } }
  function orbe(o) { const elem = o.elem || 'eter', c = corE(o.cor || elem), esc = o.esc ?? clamp((o.raio ?? .4) / .4, .6, 2.6),
      d = o.dir ? un(o.dir) : dirDe(o.de); if (!o.quieto) som(elem, o.x, o.y, o.z, .7, 1.1);
    return lancaP({ de: o.de, p: [o.x, o.y, o.z], d, vel: o.vel ?? 18, raio: o.raio ?? .4, guia: o.guia || 0, alvo: o.alvo, grav: o.grav || 0,
          vida: o.vida ?? 4, perfura: o.perfura, atravessa: o.atravessa, sem: R_() * 9, giro: o.giro, mag: atual,
          desenha(p, dt) { corpoVoa(p, o.estilo || 'orbe', elem, c, esc, dt); },
      aoAcertar(p, e) { if (!o.area) { const a = atual; atual = p.mag;
          fere(o.de, e, o.dano ?? 10, elem, { k: o.k ?? 3, ky: o.ky || 0, efeito: o.efeito, de: [p.x - p.dx, p.z - p.dz] }); atual = a; }
        if (o.aoAcertar) o.aoAcertar(e, p); },
      aoFim(p, onde) { if (onde === 'tempo' && !o.area) { solta(PRE[elem] || 'impacto', p.x, p.y, p.z, { esc: .5, elem, n: .4 }); return; }
        if (o.area) { const a = atual; atual = p.mag; explode(o.de, p.x, p.y, p.z, o.area, o.dano ?? 10, elem, { efeito: o.efeito }); atual = a; }
        estoura(elem, p.x, p.y, p.z, o.area ? clamp(o.area / 2.4, .8, 2.6) : .6 * esc + .2, { n: o.area ? 1 : .6 });
        if (o.area) { som('boom', p.x, p.y, p.z, .5, 1.4); treme(p.x, p.y, p.z, .16 * o.area); } if (o.aoFim) o.aoFim(p, onde); } }); }
  // O que brota do chão em cada elemento. Devolve nada; vive sozinho
  function brota(elem, x, y, z, raio, c) {
    if (elem === 'gelo') cristais(x, y, z, raio, 1.5, 7 + raio * 2 | 0, c, 1.1); else if (elem === 'terra') espigao(x, y, z, raio * .62, 1.4);
    else if (elem === 'fogo') { solta('explosao', x, y + .6, z, { esc: raio * .28, n: .8 }); labareda(x, y, z, raio * .55, raio * 1.5, .7, c); }
    else if (elem === 'raio') for (let i = 0; i < 3; i++) raioFx(x + e_(-3, 3), y + 13, z + e_(-3, 3), x + e_(-.4, .4) * raio, y, z + e_(-.4, .4) * raio,
        { cor: c, larg: .2, dur: .3, galhos: 3 }); else if (elem === 'sombra' || elem === 'ruido') { labareda(x, y, z, raio * .7, raio * 1.3, .8, c, 1);
      solta('sombra', x, y + .6, z, { esc: raio * .6 }); }
    else { redemoinho(x, y, z, raio * .8, raio * 1.5, .7, c); } estoura(elem, x, y + .5, z, raio * .42); }
  const redemoinho = (x, y, z, r, h, dur, c, o = {}) => feitico(dur, (f, dt, k) => { const a = sm(0, .15, k) * sm(1, .6, k), g = .5 + .5 * sai(k);
      energia('tubo', 'vortice', pe(x, y, z, f.t * 3, r * g, h, r * g), c, { k: a, sem: f.s, q: [3, 1.6, 2.4, 0] });
      energia('tubo', 'vortice', pe(x, y, z, -f.t * 2, r * g * 1.35, h * .55, r * g * 1.35), c, { k: a * .7, sem: f.s + 2, q: [4, -1.2, -1.8, 0] }); },
      { s: R_() * 9, ...o });
  const labareda = (x, y, z, r, h, dur, c, fria) => feitico(dur, (f, dt, k) => { const a = sm(0, .12, k) * sm(1, .45, k);
      for (let i = 0; i < 3; i++) { const g = i * 1.05 + f.s; energia('chapa', fria ? 'chama' : 'chama', pe(x, y, z, g, r * 1.25, h * (.7 + .3 * a), 1), c,
            { k: a, sem: f.s + i, q: [0, r * 2.5, 1, 1] }); } luz(x, y + 1, z, r * 5, c, a * 1.4); }, { s: R_() * 9 });
  // moita de cristais de gelo que cresce, fica e estilhaça
  function cristais(x, y, z, r, alt, n, c, dur, o = {}) { const L = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + e_(-.3, .3), d = r * (i < n * .3 ? e_(0, .35) : e_(.5, 1)), px = x + cos(a) * d,
        pz = z + sin(a) * d, h = alt * e_(.55, 1.15) * (1.25 - d / r * .55), t = d / r * .55 + .08;
    L.push({ x: px, z: pz, y: chao(px, pz, y) - .12, d: un([cos(a) * t, 1, sin(a) * t]), h, l: h * e_(.13, .19), g: R_() * 6, at: d / r * .16 + R_() * .05,
          s: R_() * 9 }); }
    return feitico(dur + .25, (f, dt) => { const tr = f.t > dur - .25 ? .4 + .6 * abs(sin(f.t * 40)) : 0;
        for (const q of L) { const k = quica(clamp((f.t - q.at) / .2, 0, 1));
          if (f.t > q.at) energia('cristal', 'cristal', erguido(q.x, q.y, q.z, q.d, q.g, q.l * Math.min(1, k + .2), q.h * k), c,
              { sem: q.s, q: [Math.max(o.brilho || 0, tr * .7, 1 - (f.t - q.at) * 5), 0, 0, 0] }); }
      luz(x, y + 1, z, r * 3 + 3, c, .55); }, { fim() { for (const q of L) if (R_() < .6) solta('gelo', q.x, q.y + q.h * .5, q.z,
            { esc: .45 + q.h * .16, n: .45 }); som('gelo', x, y, z, .8, .8); if (o.fim) o.fim(); } }); }
  // moita de pedra que rompe o chão, na cor do próprio terreno
  function espigao(x, y, z, esc, dur, giro = R_() * TAU) { const W = G.world, b = W.em(x, y - .5, z), fu = W.em(x, y - 4.5, z),
      B = fu > 0 && !LIQ[fu] ? BLOCKS[fu] : b > 0 && BLOCKS[b], cb = (B && B.col || [150, 130, 120]).map(v => v / 255),
      pal = [0, cb.map(v => v * .62 + .16), cb.map((v, i) => v * .42 + [.07, .06, .12][i])];
    solta('terra', x, y, z, { esc: .8 * esc, n: .8, bloco: b > 0 && !LIQ[b] ? b : 2 }); som('terra', x, y, z, .55, e_(.9, 1.2));
    feitico(dur, f => { const s = quica(clamp(f.t / .16, 0, 1)) * sm(0, .3, dur - f.t);
        solido('mag_espinho', pe(x, y - .15 - (1 - s) * .8, z, giro, esc, esc * Math.max(.02, s), esc), { pal }); }); }
  /* Aviso no chão e, no fim, a erupção. aliado: quem recebe é amigo (não fere) */
  function erupcao(o) { const c = corE(o.cor || o.elem), r = o.raio ?? 3, at = o.atraso ?? .9, y = o.y ?? chao(o.x, o.z, o.de.y + 2), m = atual;
    circ(o.x, y + .05, o.z, { tipo: 'aviso', raio: r, cor: o.de && ehJog(o.de) ? c : [1, .32, .22], dur: at });
    circ(o.x, y + .05, o.z, { tipo: 'arcano', raio: r * .8, cor: c, dur: at + .5, forca: .8 });
    return espera(at, () => { const a = atual; atual = m; explode(o.de, o.x, y + .5, o.z, r, o.dano ?? 14, o.elem, { efeito: o.efeito, ky: 6 }); atual = a;
        brota(o.elem, o.x, y, o.z, r, c); som(o.elem, o.x, y, o.z, 1, .8); treme(o.x, y, o.z, .14 * r); if (o.fim) o.fim(); }); }
  function chuva(o) { const c = corE(o.cor || o.elem), n = o.n ?? 8, dur = o.dur ?? 2.4, R0 = o.raio ?? 7, rq = o.raioQueda ?? 1.7, m = atual,
      y0 = o.y ?? o.de.y; let feitos = 0; return feitico(dur,
        f => { while (feitos < n && f.t >= feitos / n * dur * .92) { feitos++; const a = R_() * TAU, d = Math.sqrt(R_()) * R0,
            L = o.mira && R_() < .4 ? inimigos(o.de, o.x, y0, o.z, R0 + 3) : [],
      e = L.length && L[R_() * L.length | 0], x = e ? e.x + e_(-.8, .8) : o.x + cos(a) * d, z = e ? e.z + e_(-.8, .8) : o.z + sin(a) * d,
        y = chao(x, z, y0 + 3); circ(x, y + .05, z, { tipo: 'aviso', raio: rq, cor: ehJog(o.de) ? c : [1, .32, .22], dur: .72 });
      espera(.38, () => lancaP({ de: o.de, p: [x - 2, y + 13, z - 1], d: un([2, -13, 1]), vel: 38, vida: 1, sem: R_() * 9,
              desenha(p, dt) { corpoVoa(p, o.estilo || (o.elem === 'gelo' ? 'lasca' : 'lanca'), o.elem, c, o.elem === 'gelo' ? 2 : 1.3, dt); },
              aoFim(p) { const q = atual; atual = m; explode(o.de, x, y + .4, z, rq, o.dano ?? 12, o.elem, { efeito: o.efeito }); atual = q;
        estoura(o.elem, x, y + .4, z, rq * .55); som(o.elem, x, y, z, .6); treme(x, y, z, .16); } })); } }); }
  // Sopro em cone, do jeito do elemento. boca e dir são funções, para acompanhar a cabeça de quem sopra
  function sopro(o) { const c = corE(o.cor || o.elem), alc = o.alc ?? 9, ab = o.abre ?? .42, dur = o.dur ?? 1.2, m = atual; let tic = 0;
    if (!o.so) som(o.elem, o.de.x, o.de.y, o.de.z, 1, .7);
    return feitico(dur, (f, dt) => { if (o.de.morto || o.de.fora) { f.t = 99; return; } const b = o.boca(), d = un(o.dir()),
          a = sm(0, .12, f.t) * sm(0, .15, dur - f.t), s = un(crz(d, [0, 1, 0])), u = crz(s, d), v = alc / .55;
      for (let i = quantos(o.elem === 'fogo' ? 95 : 80, dt); i > 0; i--) { const g = R_() * TAU, r = Math.sqrt(R_()) * Math.tan(ab),
          q = [0, 1, 2].map(j => (d[j] + (s[j] * cos(g) + u[j] * sin(g)) * r) * v * e_(.75, 1.1)), quente = o.elem === 'fogo';
        parte({ x: b[0], y: b[1], z: b[2], vx: q[0], vy: q[1], vz: q[2], vida: e_(.42, .62), tam: .25, tam2: alc * e_(.16, .26), cor: quente ? [1, 1, 1] : c,
        forca: quente ? 1.6 : 1.7, cel: quente ? 'chama' + (R_() * 4 | 0) : R_() < .55 ? 'fumaca' + (R_() * 4 | 0) : o.elem === 'gelo' ? 'floco' : 'brilho',
          soma: quente ? .55 : .35, arrasto: 1.5, giro: R_() * 6, vgiro: e_(-3, 3), curva: 1, alfa: .85 }); }
      for (let i = quantos(30, dt); i > 0; i--) { const r = Math.tan(ab) * .7,
          q = [0, 1, 2].map(j => (d[j] + (s[j] * e_(-r, r) + u[j] * e_(-r, r))) * v * 1.5);
        parte({ x: b[0], y: b[1], z: b[2], vx: q[0], vy: q[1], vz: q[2], vida: .4, tam: .12, tam2: .03, cor: c, forca: 3, cel: 'faisca', estica: .05,
              nucleo: 1, curva: 4 }); }
      halo(b[0], b[1], b[2], 2.2, c, a); luz(b[0] + d[0] * alc * .4, b[1] + d[1] * alc * .4, b[2] + d[2] * alc * .4, alc * 1.3, c, 1.6 * a); tic -= dt;
      if (tic <= 0 && !o.so) { tic = o.tic ?? .2; const q0 = atual; atual = m;
        for (const e of inimigos(o.de, b[0] + d[0] * alc * .5, b[1] + d[1] * alc * .5, b[2] + d[2] * alc * .5, alc * .62)) { const q = meio(e),
            w = [q[0] - b[0], q[1] - b[1], q[2] - b[2]], l = hyp(...w) || 1;
        if ((w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l > cos(ab + Math.atan(e.w * 1.2 / l)) && l < alc + e.w) fere(o.de, e, o.dano ?? 6, o.elem,
            { k: 1.2, efeito: o.efeito }); } atual = q0; } }); }
  // Relâmpago que pula de alvo em alvo
  function cadeia(o) { const c = corE(o.cor || o.elem || 'raio'), n = o.n ?? 5, sal = o.salto ?? 8, L = [];
    let p = o.origem(), e = o.alvo && !o.alvo.morto ? o.alvo : null, d = o.dano ?? 20; const ja = new Set(), m = atual;
    if (!e) L.push({ x: o.x, y: o.y, z: o.z, e: null });
    while (e && L.length < n) { ja.add(e); L.push({ e, d }); d *= o.cai ?? .86;
      const q = meio(e), prox = inimigos(o.de, q[0], q[1], q[2], sal).filter(w => !ja.has(w)).sort((a, b) => hyp(a.x - q[0], a.z - q[2]) - hyp(b.x - q[0],
            b.z - q[2])); e = prox[0]; }
    L.forEach((q, i) => espera(i * .075, () => { const f = i ? ponto(L[i - 1]) : o.origem(), t = ponto(q);
          if (q.e) { const a = atual; atual = m; fere(o.de, q.e, q.d, o.elem || 'raio', { k: 1.5, ky: 2.5, efeito: o.efeito }); atual = a; }
          solta('raio', t[0], t[1], t[2], { cor: c, esc: .8 }); halo(t[0], t[1], t[2], 2, c);  som('raio', t[0], t[1], t[2], .7, e_(1, 1.35));
      const cy = chao(t[0], t[2], t[1]); if (t[1] - cy < 4) for (let j = 0; j < 2; j++) { const a = R_() * TAU;
        raioFx(t[0], t[1], t[2], t[0] + cos(a) * e_(1, 2), cy + .05, t[2] + sin(a) * e_(1, 2), { cor: c, larg: .05, dur: .2, galhos: 1 }); }
      feitico(o.dur ?? .42, (g, dt) => { g.z -= dt; if (g.z > 0) return; g.z = .06; const a = i ? ponto(L[i - 1]) : o.origem(), b = ponto(q);
          raioFx(...a, ...b, { cor: c, larg: .13, dur: .13, galhos: 4 });
          if (R_() < .5) raioFx(...a, ...b, { cor: [1, 1, .95], larg: .06, dur: .1, galhos: 1, tremor: 1.6 });
          if (temFx()) Fx.luz(...b, 7, [c[0] * 2, c[1] * 2, c[2] * 2.4], .12); }, { z: 0 }); }));
    function ponto(q) { return q.e ? meio(q.e) : [q.x, q.y, q.z]; } return L; }
  // Puxa um corpo sem depender da vontade da IA
  function arrasta(e, dx, dy, dz) { if (e.time === 'chefe' || (e.def && e.def.peso === 0)) return;
    const W = G.world, k = e === G.player ? .5 : clamp(e.def && e.def.peso !== undefined ? .4 + e.def.peso * .6 : 1, .2, 1), nx = e.x + dx * k,
      nz = e.z + dz * k, ny = e.y + dy * k; if (dy && !W.hit(e.x, ny, e.z, e.w, e.h)) { e.y = ny; e.vy = Math.max(e.vy, 0); }
    if (!W.hit(nx, e.y, nz, e.w, e.h)) { e.x = nx; e.z = nz; } else if (!W.hit(nx, e.y + .6, nz, e.w, e.h)) { e.x = nx; e.y += .6; e.z = nz; } }
  // Golpe de uma ficha de bicho (js/modelos): devolve true se havia visual de magia para o tipo dele
  function golpe(e, g, alvo) { const el = g.elem || e.def.elem || 'sombra', a = alvoDe(e, alvo, g.alc || 16), m = mao(e), dano = g.dano ?? e.dano ?? 10,
      ef = { congela: ['gelo', 1.6, 2], lento: ['lento', 2.5, .4], veneno: ['veneno', 4, dano * .15] }[g.efeito];
    if (g.tipo === 'projetil') { const n = g.n || 1, le = g.leque ?? .16, d = rumo(m, [a.x, a.y, a.z]);
      for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * le, c = cos(t), s = sin(t);
        orbe({ de: e, x: m[0], y: m[1], z: m[2], dir: [d[0] * c + d[2] * s, d[1] + (g.parabola ? .35 : 0), -d[0] * s + d[2] * c], vel: g.vel || 14, elem: el,
              dano, raio: clamp((g.raio || .5) * .8, .3, 1.4), guia: g.guia ? 1.8 : 0, alvo: a.e, grav: g.parabola ? 14 : 0, efeito: ef, quieto: i > 0 }); }
      return true; }
    if (g.tipo === 'area') { const no = g.noalvo, d = dirDe(e), v = g.avante || 0;
      erupcao({ de: e, x: no ? a.x : e.x + d[0] * v, z: no ? a.z : e.z + d[2] * v, y: no ? a.chao : undefined, raio: g.raio || 3, elem: el, dano,
            atraso: no ? g.prep || .8 : .05, efeito: ef }); return true; }
    if (g.tipo === 'chuva') { chuva({ de: e, x: a.x, z: a.z, y: a.chao, raio: Math.max(4, (g.raio || 2) * 2.4), n: g.n || 7, dur: Math.max(1.4, g.dur || 2),
            elem: el, dano, raioQueda: g.raio || 1.7, mira: 1, efeito: ef }); return true; }
    if (g.tipo === 'sopro') { const bo = e.def.boca;
      sopro({ de: e, elem: el, alc: g.alc || 9, abre: g.abre || .4, dano: dano * .4, dur: g.dur || 1, efeito: ef,
            boca: () => { if (bo && e.pose && e.pose.W) { const q = e.pose.ponto(bo.osso, bo.p), c = G.cam0; return [q[0] + c[0], q[1] + c[1], q[2] + c[2]]; }
            return mao(e); }, dir: () => { const b = a.e && !a.e.morto ? meio(a.e) : [a.x, a.y, a.z], q = rumo([e.x, e.y + e.h * .7, e.z], b), f = dirDe(e);
            return [f[0], clamp(q[1], -.8, .6), f[2]]; } }); return true; }
    return false; }

  /* Inimigos: a IA (ia.js) escolhe, mira e causa o dano; aqui a conjuração, o sopro e a erupção ganham a mesma matéria das magias do jogador.
     Quem tem mãos ou olhos de feiticeiro desenha o círculo durante o preparo; o sopro sai da boca do modelo; a pancada elemental brota do chão. */
  const FEITICEIRO = /xama|cultista|lanterna|diabrete|olho|mago|bruxa|sacerdote/, conjuras = new Map();
  const ehFeitico = g => g.elem && !g.mun && !g.parabola && (g.tipo === 'projetil' || g.tipo === 'chuva' || g.tipo === 'area' && g.noalvo);
  function vigiaInimigos() {
    for (const e of G.ents.list) { const c = e.mente || e.menteR, g = c && !e.morto ? c.g : null, v = conjuras.get(e); if (!g) { if (v) conjuras.delete(e); continue; }
      if (v && v.g === g && c.gt >= v.t) { v.t = c.gt; continue; } conjuras.set(e, { g, t: c.gt });
      if (c.d2 > 1300 || !ehFeitico(g)) continue; const sab = FEITICEIRO.test(e.tipo) || FEITICEIRO.test(e.var || '') || e.def.comp && e.def.comp.magico;
      if (!sab && !e.voa) continue;
      visualConjura(e, { elem: g.elem, ramo: g.elem === 'sombra' ? 'pacto' : 'arcano', tipo: 'inimigo', tempo: .3,
            baixo: !/xama|cultista|mago|bruxa|sacerdote/.test(e.tipo + (e.var || '')), vale: () => !(e.mente || e.menteR) || (e.mente || e.menteR).g === g },
          Math.max(.2, g.prep - (c.gt || 0))); }
    if (conjuras.size > 60) for (const e of conjuras.keys()) if (e.fora || e.morto) conjuras.delete(e); }
  Bus.on('golpe-bicho', (e, g) => {
    const el = g.elem || (g.tipo === 'sopro' ? e.variante || e.def.elem : null); const M = e.mente || e.menteR; if (!G || !el || g.visual || !M || M.d2 > 2500) return;
    const p = M.p, c = corE(el), r = g.raio || 2.5;
    if (g.tipo === 'sopro') { const bo = e.def.boca, q = M.q;
      sopro({ so: 1, de: e, elem: el, alc: Math.min(18, g.alc), abre: g.linha ? .1 : (g.abre || .42) * .8, dur: g.dur,
            boca: () => { if (bo && e.pose && e.pose.W) { const v = e.pose.ponto(bo.osso, bo.p), k = G.cam0; return [v[0] + k[0], v[1] + k[1], v[2] + k[2]]; }
            const f = dirDe(e); return [e.x + f[0] * (e.w + .35), e.y + e.h * .72, e.z + f[2] * (e.w + .35)]; },
        dir: () => { const f = dirDe(e), v = q && !q.morto ? rumo([e.x, e.y + e.h * .7, e.z], meio(q)) : f; return [f[0], clamp(v[1], -.7, .45), f[2]]; } });
        return; }
    if (g.tipo !== 'area') return; if (g.noalvo && p) return void brota(g.elem, p[0], chao(p[0], p[2], p[1] + .6), p[2], r, c);
    const f = dirDe(e), a = g.avante ?? Math.min(1.4, e.w), x = e.x + f[0] * a, z = e.z + f[2] * a, y = chao(x, z, e.y + .6);
    if (g.elem === 'terra') { solo('rachadura', x, y, z, { raio: r, cor: c, dur: 4, sai: 1.5, entra: .04, esfria: 1.8 });
      for (let i = 0; i < 7; i++) { const w = i / 7 * TAU + R_();
        espera(i * .025, () => { const X = x + cos(w) * r * .7, Z = z + sin(w) * r * .7; espigao(X, chao(X, Z, y + .8), Z, .5 + r * .05, 1.1); }); } }
    else if (g.elem === 'raio' || g.elem === 'ruido') { solo('rachadura', x, y, z, { raio: r, cor: c, dur: 2.4, sai: 1, entra: .03, esfria: 1.2 });
      for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + R_() * .6;
        raioFx(e.x, e.y + e.h * .6, e.z, x + cos(w) * r, y + .06, z + sin(w) * r, { cor: c, larg: .1, dur: .28, galhos: 3 }); } }
    else brota(g.elem, x, y, z, r * .8, c); });

  // =====================================================================================================================
  // 4. CATÁLOGO
  // =====================================================================================================================
  const OURO = [1, .84, .42], RUB = [1, .3, .3];
  // ---------- arcano ----------
  magia('lanca_ignea', { nome: 'Lança Ígnea', elem: 'fogo', ramo: 'arcano', tipo: 'projetil', custo: 10, recarga: 2.2, tempo: .28, dano: 28, alc: 44,
        desc: 'Uma lança de fogo que persegue de leve o alvo e explode no impacto.',
    usa(G, q, a, p) { const m = mao(q), d = rumo(m, [a.x, a.y, a.z]), c = corE('fogo'); som('fogo', ...m, 1); solta('fogo', ...m, { esc: .7, dir: d, n: .7 });
      onda(...m, { raio: .85, cor: c, dur: .26, normal: d }); if (ehJog(q)) G.treme(.16);
      orbe({ de: q, x: m[0], y: m[1], z: m[2], dir: d, vel: 36, elem: 'fogo', dano: this.dano * p, area: 2.3, raio: .5, esc: 1.05, guia: a.e ? 4 : 0,
            alvo: a.e, vida: 2.2, estilo: 'lanca', quieto: 1, efeito: ['fogo', 3, this.dano * p * .14], aoFim(P) { choque(P.x, P.y, P.z, 3, .3, c);
            const y = chao(P.x, P.z, P.y); if (P.y - y < 1.6) solo('queimado', P.x, y, P.z, { raio: 2, cor: c, dur: 6, sai: 2 }); } }); } });

  magia('estilhaco_glacial', { nome: 'Estilhaço Glacial', elem: 'gelo', ramo: 'arcano', tipo: 'projetil', custo: 14, recarga: 5, tempo: .35, dano: 11,
        alc: 44, desc: 'Sete lascas de gelo se formam ao redor de você e disparam em sequência. Deixa os alvos lentos.',
    usa(G, q, a, p) { const c = corE('gelo'), n = 7, D = this.dano * p; som('gelo', q.x, q.y, q.z);
      for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) / ((n - 1) / 2), pos = () => { const r = lado(q.yaw), f = frente(q.yaw), an = t * 1.45;
          return [q.x + r[0] * sin(an) * 1.5 - f[0] * .25, q.y + 1.15 + cos(an) * 1.25, q.z + r[2] * sin(an) * 1.5 - f[2] * .25]; }, sem = R_() * 9;
      const T = .16 + (i % 2 ? n - i : i) * .055; let u = null;
      feitico(T, (f, dt, k) => { u = pos(); const v = a.e && !a.e.morto ? meio(a.e) : [a.x, a.y, a.z], d = rumo(u, v), s = quica(clamp(f.t / .15, 0, 1));
          energia('lasca', 'cristal', mirado(...u, d, sem + f.t * 3, .14 * s, .14 * s, .74 * s), c, { sem, q: [1.2 - f.t * 3, 0, 0, 0] });
          halo(...u, .8 * s, c, .6); },
        { fim() { const v = a.e && !a.e.morto ? meio(a.e) : [a.x + e_(-.4, .4), a.y + e_(-.3, .3), a.z + e_(-.4, .4)], d = rumo(u, v);
            som('gelo', ...u, .35, e_(1.2, 1.6)); onda(...u, { raio: .42, cor: c, dur: .18, normal: d });
            orbe({ de: q, x: u[0], y: u[1], z: u[2], dir: d, vel: 46, elem: 'gelo', dano: D, raio: .35, esc: 1.05, guia: 5, alvo: a.e, vida: 1.6,
                  estilo: 'lasca', quieto: 1, efeito: ['lento', 2.6, .4],
          aoFim(P, onde) { if (onde === 'bloco' && P.bateu) { const g = [P.dx, P.dy, P.dz], x = P.x, y = P.y, z = P.z;
              feitico(1.6, (f, dt, k) => energia('lasca', 'cristal', mirado(x, y, z, g, sem, .14, .14, .74), c, { sem, a: sm(1, .8, k), q: [.2, 0, 0, 0] }));
              } } }); } }); } } });

  magia('corrente_raios', { nome: 'Corrente de Raios', elem: 'raio', ramo: 'arcano', tipo: 'feixe', custo: 18, recarga: 6, tempo: .4, dano: 26, alc: 26,
        desc: 'O raio salta entre até seis inimigos próximos. Alvo congelado estilhaça.',
    usa(G, q, a, p) { const c = corE('raio'), m = mao(q); som('raio', ...m, 1); solta('raio', ...m, { esc: .9 }); if (ehJog(q)) G.treme(.3);
      cadeia({ de: q, origem: () => mao(q), alvo: a.e, x: a.x, y: a.y, z: a.z, n: 6, salto: 9, dano: this.dano * p, elem: 'raio', cor: c, dur: .46 }); } });

  magia('muralha_chamas', { nome: 'Muralha de Chamas', elem: 'fogo', ramo: 'arcano', tipo: 'area', custo: 22, recarga: 12, tempo: .5, dano: 9, alc: 24,
        area: 4.8, desc: 'Ergue uma parede de fogo de nove passos. Quem cruza queima.',
    usa(G, q, a, p) { const c = corE('fogo'), yaw = a.yaw ?? Math.atan2(q.x - a.x, q.z - a.z), r = lado(yaw), f = frente(yaw), N = 6, L = 1.6, S = [],
        D = this.dano * p, dur = 7, H = 3.6, me = this; for (let i = 0; i < N; i++) { const t = (i - (N - 1) / 2) * L, x = a.x + r[0] * t, z = a.z + r[2] * t;
        S.push({ x, z, y: chao(x, z, a.chao + 1), u: i * L }); }
      som('fogo', a.x, a.chao, a.z, 1.2, .7); treme(a.x, a.chao, a.z, .45); for (const s of S) { solta('fogo', s.x, s.y + .4, s.z, { esc: 1.5, n: .8 });
        solo('brasa', s.x, s.y, s.z, { raio: 1.7, cor: c, dur, sai: 1.2 }); } onda(a.x, a.chao + .1, a.z, { raio: 6, cor: c }); let tic = 0;
      feitico(dur, (F, dt) => { const k = sai(clamp(F.t / .35, 0, 1)) * sm(0, .9, dur - F.t);
          S.forEach((s, i) => { for (let j = 0; j < 3; j++) { const o = (j - 1) * .34;
                energia('chapa', 'chama', pe(s.x + f[0] * o, s.y - .1, s.z + f[2] * o, yaw, L / 2, H * (j === 1 ? 1 : .72) * (.55 + .45 * k), 1), c,
                    { k, sem: j * 1.7, q: [s.u, s.u + L, i === 0 ? 1 : 0, i === N - 1 ? 1 : 0], a: j === 1 ? 1 : .85 }); }
          if (i % 2) luz(s.x, s.y + 1.4, s.z, 10, c, 1.5 * k * (.9 + .1 * sin(F.t * 13 + i)));
          for (let n = quantos(6 * k, dt); n > 0; n--) parte({ x: s.x + r[0] * e_(-.8, .8), y: s.y + e_(.5, 2.6), z: s.z + r[2] * e_(-.8, .8),
                vx: e_(-.4, .4), vy: e_(1.5, 4), vz: e_(-.4, .4), vida: e_(.7, 1.6), tam: e_(.05, .12), tam2: .02, cor: [1, .75, .3], cor2: [1, .2, .04],
                forca: 4, cel: 'disco', curva: 2, vento: .8 });
        }); tic -= dt; if (tic <= 0 && k > .5) { tic = .45; atual = me;
        for (const e of inimigos(q, a.x, a.chao + 1, a.z, N * L / 2 + 1)) { const dx = e.x - a.x, dz = e.z - a.z, l = dx * r[0] + dz * r[2],
            n = dx * f[0] + dz * f[2]; if (abs(l) < N * L / 2 + e.w && abs(n) < 1.1 + e.w && e.y < a.chao + H) {
            fere(q, e, D, 'fogo', { k: 2.4, de: [a.x + r[0] * l - f[0] * Math.sign(n || 1), a.z + r[2] * l - f[2] * Math.sign(n || 1)],
                  efeito: ['fogo', 3, D * .5] }); efeito(e, 'lento', 1, .35, q); } } atual = null; } }); } });

  magia('prisao_gelo', { nome: 'Prisão de Gelo', elem: 'gelo', ramo: 'arcano', tipo: 'area', custo: 24, recarga: 14, tempo: .55, dano: 16, alc: 26, area: 4.4,
        gruda: 1, desc: 'Cristais brotam do chão e prendem todos na área. Ao fim, o gelo estoura.',
    usa(G, q, a, p) { const c = corE('gelo'), R = 4.4, dur = 3, D = this.dano * p, y = a.chao, me = this; som('gelo', a.x, y, a.z, 1.2, .7);
      treme(a.x, y, a.z, .4); solo('geada', a.x, y, a.z, { raio: R + 1.4, cor: c, dur: dur + 3, entra: .35, sai: 1.6, alt: 2.4 });
      onda(a.x, y + .1, a.z, { raio: R + 2, cor: c, dur: .5 });
      for (let i = 0; i < 4; i++) solta('neve', a.x + e_(-2, 2), y + 1, a.z + e_(-2, 2), { esc: 1.6 });
      const L = explode(q, a.x, y + .6, a.z, R, D, 'gelo', { cheio: 1, k: 0, ky: 0, seco: 1, efeito: ['gelo', dur, 2] });
      cristais(a.x, y, a.z, R, 2, 16, c, dur, { fim() { choque(a.x, y + 1, a.z, R * 1.5, .4, c); treme(a.x, y, a.z, .5); } });
      for (const e of L) { const w = e.w * (+e.escala || 1), h = e.h * (+e.escala || 1), x = e.x, z = e.z, ey = e.y,
          S = [0, 1, 2, 3, 4].map(i => ({ a: i / 5 * TAU + e_(-.3, .3), h: h * e_(.95, 1.4), s: R_() * 9 }));
        feitico(dur, (f, dt) => { const k = quica(clamp(f.t / .22, 0, 1)); if (!e.morto && e.time !== 'chefe') { e.x = x; e.z = z; }
          for (const s of S) energia('cristal', 'cristal', erguido(x + cos(s.a) * w * .8, ey - .15, z + sin(s.a) * w * .8,
                un([cos(s.a) * .16, 1, sin(s.a) * .16]), s.a, w * .46 + .12, s.h * k), c,
              { sem: s.s, a: .92, q: [1 - f.t * 3 + (f.t > dur - .25 ? .8 : 0), 0, 0, 0] }); },
        { fim() { solta('gelo', x, ey + h * .5, z, { esc: 1.1 }); if (!e.morto) { atual = me; fere(q, e, D * 2.4, 'gelo', { k: 1, ky: 4, seco: 1 });
              atual = null; } } }); } } });

  magia('esfera_sombria', { nome: 'Esfera Sombria', elem: 'sombra', ramo: 'arcano', tipo: 'projetil', custo: 20, recarga: 9, tempo: .5, dano: 7, alc: 30,
        desc: 'Um sol negro que avança devagar, arrasta quem está perto e implode.',
    usa(G, q, a, p) { const c = corE('sombra'), m = mao(q), d = rumo(m, [a.x, a.y, a.z]), D = this.dano * p, me = this; som('sombra', ...m, 1);
      puff(...m, .55, .7); onda(...m, { raio: 2, cor: c, dur: .35, normal: d }); let tic = 0;
      const P = lancaP({ de: q, p: [m[0] + d[0] * .6, m[1] + d[1] * .6, m[2] + d[2] * .6], d, vel: 9, vida: 2.9, raio: .2, guia: 1.6, alvo: a.e,
            sem: R_() * 9,
          // paira a um metro e meio do chão e estaciona em cima do alvo
          passo(P, dt) { const y = chao(P.x, P.z, P.y) + 1.55; if (P.y < y) { P.y += (y - P.y) * Math.min(1, dt * 7); P.dy = Math.max(0, P.dy); }
            const l = a.e && !a.e.morto ? hyp(a.e.x - P.x, a.e.z - P.z) : hyp(a.x - P.x, a.z - P.z); if (l < 1.6) P.parou = 1;
            P.vel = P.parou ? P.vel * Math.exp(-dt * 9) : 9; }, desenha(P, dt) { const s = quica(clamp(P.t / .3, 0, 1)) * (.92 + .05 * sin(P.t * 9));
            energia('esfera', 'orbe', pe(P.x, P.y, P.z, P.t, .86 * s), c, { sem: P.sem, q: FRIO1 }); halo(P.x, P.y, P.z, 3.4 * s, c, .9, .9, P.sem);
          energia('tubo', 'vortice', erguido(P.x, P.y, P.z, un([sin(P.t * 2) * .4, 1, cos(P.t * 2) * .4]), P.t * 4, 1.5 * s, .22), c,
              { k: .9, sem: 3, q: [2, .3, 3, 0] }); luz(P.x, P.y, P.z, 9, c, 1.4);
          if (P.y - chao(P.x, P.z, P.y) < 3) { if (!P.poca || P.poca.t > P.poca.dur - .3) P.poca = solo('sombra', 0, 0, 0,
                { raio: 1.9, cor: c, dur: 5, entra: .2, sai: .3, a: .75, yaw: 0 }); P.poca.x = P.x; P.poca.z = P.z; P.poca.y = chao(P.x, P.z, P.y); }
          for (let i = quantos(46, dt); i > 0; i--) { const g = R_() * TAU, r = e_(1.6, 3.4), h = e_(-1, 1);
            parte({ x: P.x + cos(g) * r, y: P.y + h, z: P.z + sin(g) * r, vx: -cos(g) * r * 2.4 - sin(g) * 3 + P.dx * P.vel, vy: -h * 2.4,
                  vz: -sin(g) * r * 2.4 + cos(g) * 3 + P.dz * P.vel, vida: .42, tam: e_(.08, .2), tam2: .02, cor: c, forca: 2.6,
                  cel: i % 3 ? 'faisca' : 'losango', estica: .05, nucleo: .6, curva: 3 }); }
          for (const e of inimigos(q, P.x, P.y, P.z, 5)) { const w = rumo([e.x, e.y + e.h * .5, e.z], [P.x, P.y, P.z]), l = hyp(e.x - P.x, e.z - P.z);
            if (l > .8) arrasta(e, w[0] * 5.5 * dt, l < 2 ? .8 * dt : 0, w[2] * 5.5 * dt); } tic -= dt;
          if (tic <= 0) { tic = .28; atual = me; for (const e of inimigos(q, P.x, P.y, P.z, 2.4)) { fere(q, e, D, 'sombra', { k: 0, seco: 1 });
              raioFx(P.x, P.y, P.z, ...meio(e), { cor: c, larg: .09, dur: .22, galhos: 2 }); } atual = null; } },
        aoFim(P) { if (P.poca) P.poca.dur = P.poca.t + .3; const { x, y, z } = P;
          feitico(.26, (f, dt, k) => { energia('esfera', 'orbe', pe(x, y, z, f.t * 9, .86 * (1 - k * .85)), c, { q: FRIO1 });
              halo(x, y, z, 4 * (1 - k), [1, .8, 1], k); }, { fim() { fulgor(x, y, z, c, 1.15); puff(x, y, z, 1.3, 1.3); choque(x, y, z, 6.5, .5, c);
                som('boom', x, y, z, .7, 1.2); som('sombra', x, y, z, .8, .7); treme(x, y, z, .5); atual = me;
                explode(q, x, y, z, 4, D * 6.5, 'sombra', { ky: 6 }); atual = null; } }); } }); } });

  magia('cura_luz', { nome: 'Cura de Luz', elem: 'luz', ramo: 'arcano', tipo: 'buff', custo: 24, recarga: 12, tempo: .6, alc: 8, selo: 'flor', frente: false,
        desc: 'Uma flor de luz se abre no chão, cura você e os aliados perto e continua regenerando.',
    usa(G, q, a, p) { const c = [1, .92, .55], v = [.55, 1, .62], { x, z } = q, y = q.y; som('luz', x, y, z, 1.1);
      for (const e of amigos(q, 7)) { cura(e, Math.round((e.hpMax || 100) * .3 * Math.min(1.6, .85 + p * .15)));
        efeito(e, 'regen', 6, (e.hpMax || 100) * .02); }
      if (temFx()) Fx.coluna(x, y, z, { raio: .62, alt: 12, cor: [.62, .52, .22], dur: 1.6, runas: false });
      circ(x, y + .06, z, { tipo: 'flor', raio: 5.4, cor: v, dur: 2.4 }); circ(x, y + .06, z, { tipo: 'flor', raio: 2.7, cor: c, dur: 2.2, vel: -1.4 });
      onda(x, y + .1, z, { raio: 7.5, cor: [.55, .62, .3], dur: .8 });
      feitico(1.9, (f, dt, k) => { const a = sm(0, .15, k) * sm(1, .55, k);
          for (const [r, h, t, v2] of [[1.15, 2.6, 1.7, 1.3], [1.7, 1.5, -1.3, -1]]) energia('tubo', 'vortice',
              pe(x, y + .1 + f.t * .5, z, f.t * v2, r, h, r), v2 > 0 ? [.75, .66, .3] : [.36, .7, .4], { k: a * .55, sem: r, q: [3, t, v2 * 1.3, 0] }); });
      for (let i = 0; i < 46; i++) { const g = R_() * TAU, r = e_(.4, 5);
        parte({ x: x + cos(g) * r, y: y + e_(0, .4), z: z + sin(g) * r, vx: -sin(g) * .9, vy: e_(.9, 3), vz: cos(g) * .9, vida: e_(1, 2.4), tam: e_(.14, .34),
              tam2: 0, cor: i % 3 ? c : v, forca: 2.2, cel: ['estrela', 'trevo', 'pena', 'petala'][i % 4], nucleo: i % 4 < 2 ? 1 : 0,
              soma: i % 4 < 2 ? 1 : .3, curva: i % 4 < 2 ? 2 : 0, arrasto: .7, giro: R_() * 6, vgiro: e_(-2, 2) }); }
      feitico(1.8, (f, dt, k) => luz(x, y + 1.4, z, 11, c, .8 * sm(1, .3, k))); } });

  magia('barreira_luz', { nome: 'Barreira de Luz', elem: 'luz', ramo: 'arcano', tipo: 'buff', custo: 26, recarga: 18, tempo: .45, alc: 8, selo: 'flor',
        dano: 8, desc: 'Uma cúpula de hexágonos absorve os golpes por oito segundos e empurra quem estiver colado.',
    usa(G, q, a, p) { const c = [1, .86, .48], dur = 8, cap = (q.hpMax || 100) * .5 * Math.min(2, .8 + p * .2),
        r = Math.max(1.75, q.h * 1.05) * (+q.escala || 1); som('luz', q.x, q.y, q.z, 1, .8); onda(q.x, q.y + .1, q.z, { raio: 5, cor: c });
      if (temFx()) Fx.coluna(q.x, q.y, q.z, { raio: r * .7, alt: 6, cor: c, dur: .7, runas: false });
      explode(q, q.x, q.y + .8, q.z, r + 1.4, this.dano * p, 'luz', { k: 11, ky: 4 }); if (q._cupula) q._cupula.t = q._cupula.dur;
      const ef = efeito(q, 'escudo', dur, cap, q), bate = [0, 1, 0, 9]; let vida = cap, f0 = ef ? ef.f : cap;
      const F = feitico(dur, (f, dt) => { if (q.morto || q.fora) { f.t = 99; return; } bate[3] += dt; const v = ef ? ef.f : vida;
          if (v < f0 - .5) { f0 = v; const d = f.de ? un([f.de.x - q.x, .5, f.de.z - q.z]) : un([e_(-1, 1), .6, e_(-1, 1)]); bate[0] = d[0]; bate[1] = d[1];
            bate[2] = d[2]; bate[3] = 0; som('luz', q.x, q.y, q.z, .5, 1.6); } if (ef && v <= 0 || !ef && vida <= 0) { f.quebra = 1; f.t = 99; return; }
        const k = clamp(f.t / .45, 0, 1), s = r * (1 + .012 * sin(f.t * 3)), some = sm(0, .35, dur - f.t);
        energia('geo', 'cupula', pe(q.x, q.y + q.h * .42, q.z, f.t * .12, s), c,
            { k: k * some, a: (.52 + .48 * sm(1.6, .5, f.t) + .3 * Math.exp(-bate[3] * 4)) * some, q: bate }); luz(q.x, q.y + 1.2, q.z, 7, c, .5 * some); },
        { fim() { if (q._cupula === F) q._cupula = null; if (F.quebra) { som('gelo', q.x, q.y, q.z, 1, .7); choque(q.x, q.y + 1, q.z, 4, .35, c);
              for (let i = 0; i < 40; i++) { const d = un([e_(-1, 1), e_(-.6, 1), e_(-1, 1)]);
                parte({ x: q.x + d[0] * r, y: q.y + .8 + d[1] * r, z: q.z + d[2] * r, vx: d[0] * e_(1, 5), vy: d[1] * 3 + 1.5, vz: d[2] * e_(1, 5),
                      vida: e_(.5, 1.1), tam: e_(.14, .34), cor: c, forca: 2, cel: 'losango', grav: 9, vgiro: e_(-7, 7), nucleo: .5 }); } } } });
      q._cupula = F; F.bateu = g => { F.de = g && g.de; if (!ef) vida -= g.dano; }; } });

  magia('espinhos_terra', { nome: 'Espinhos de Terra', elem: 'terra', ramo: 'arcano', tipo: 'area', custo: 16, recarga: 7, tempo: .45, dano: 32, alc: 15,
        faixa: [14, 3], pose: 'invoca', desc: 'O chão se abre em linha à sua frente e lança todos para o alto.',
    usa(G, q, a, p) { const d = a.d || un([a.x - q.x, 0, a.z - q.z]), D = this.dano * p, me = this, ja = new Set(), c = corE('terra');
      treme(q.x, q.y, q.z, .4); let y = q.y; solo('rachadura', q.x + d[0] * 7.5, q.y, q.z + d[2] * 7.5,
          { cor: [1, .62, .25], comp: 15, larg: 3.4, dur: 4, sai: 1.4, entra: .5, esfria: 2.6, yaw: Math.atan2(d[2], d[0]), alt: 3 });
      for (let i = 0; i < 9; i++) espera(.03 + i * .05, () => { const t = 1.9 + i * 1.5, lx = e_(-.35, .35) * (1 + i * .1), x = q0[0] + d[0] * t - d[2] * lx,
            z = q0[2] + d[2] * t + d[0] * lx; y = chao(x, z, y + 1); espigao(x, y, z, .92 + i * .085, 1.7, R_() * TAU); treme(x, y, z, .16);
          luz(x, y + .5, z, 5, c, 1); atual = me; for (const e of inimigos(q, x, y + .8, z, 1.75)) if (!ja.has(e)) { ja.add(e);
            fere(q, e, D, 'terra', { k: 1.5, ky: 10.5, de: [x, z] }); } atual = null; });
      const q0 = [q.x, q.y, q.z]; } });

  magia('meteoro', { nome: 'Meteoro', lema: 'SUPREMA DO ARCANO', elem: 'fogo', ramo: 'arcano', tipo: 'suprema', custo: 60, recarga: 75, tempo: 1.25,
        dano: 250, alc: 46, area: 8, gruda: 1, cena: 3.2, cam: { dist: 5.5, alto: 2.2, fov: 12, inclina: .13 },
        desc: 'Abre o céu e chama uma estrela morta sobre o campo de batalha.',
    durante(P, k) { }, usa(G, q, a, p) {
      const c = corE('fogo'), y = a.chao, D = this.dano * p, me = this, f = a.d || rumo([q.x, 0, q.z], [a.x, 0, a.z]), r = [-f[2], 0, f[0]],
        ini = [a.x + f[0] * 10 + r[0] * 16, y + 44, a.z + f[2] * 10 + r[2] * 16], T = 1.35;
      const marca = solo('mira', a.x, y, a.z, { raio: 8, cor: c, dur: T + .1, sai: .1, alt: 4, yaw: 0 });
      circ(a.x, y + .1, a.z, { tipo: 'arcano', raio: 9, cor: c, dur: T + .4, vel: 2 });
      for (let i = 0; i < 3; i++) espera(i * .12, () => circ(a.x + (ini[0] - a.x) * (.30 + i * .13), y + 44 * (.30 + i * .13),
            a.z + (ini[2] - a.z) * (.30 + i * .13), { tipo: i & 1 ? 'invoca' : 'arcano', raio: 6.5 + i * 2.2, cor: c, dur: T - .1 - i * .1,
              normal: rumo([a.x, y, a.z], ini), vel: i & 1 ? -2 : 2 })); som('sombra', a.x, y, a.z, 1, .5);
      espera(T * .35, () => som('fogo', a.x, y, a.z, 1.4, .4));
      const d = rumo(ini, [a.x, y, a.z]); feitico(T, (F, dt, k) => { const g = k * k * .82 + k * .18, x = lerp(ini[0], a.x, g), yy = lerp(ini[1], y + .8, g),
            z = lerp(ini[2], a.z, g), s = 2.3; solido('mag_meteoro', X34.sc(X34.rx(X34.ry(X34.at(x, yy, z), F.t * 2.4), F.t * 3.1), s, s, s));
          energia('casco', 'casco', mirado(x, yy, z, d, F.t * 2, s * 1.42, s * 1.42, s * 2.2), c, { sem: 1 });
          energia('casco', 'casco', mirado(x, yy, z, d, -F.t * 3, s * 1.85, s * 1.85, s * 3.4), [1, .30, .08], { sem: 4, a: .8 }); halo(x, yy, z, 11, c, .9);
          luz(x, Math.max(yy - 3, y + 3), z, 34, c, 1.2 + 2.6 * k); vibra(a.x, y, a.z, .25 + .4 * k);
          if (marca) marca.cor = [1, .42 + .3 * sin(F.t * 24), .1];
          for (let i = quantos(75, dt); i > 0; i--) { const b = R_() * 5;
            parte({ x: x - d[0] * b + e_(-1.4, 1.4), y: yy - d[1] * b + e_(-1.4, 1.4), z: z - d[2] * b + e_(-1.4, 1.4), vx: e_(-1.5, 1.5), vy: e_(-1, 2),
                  vz: e_(-1.5, 1.5), vida: e_(.6, 1.5), tam: e_(1.2, 2.2), tam2: 3.4, cel: 'fumaca' + (R_() * 4 | 0), soma: 0, cor: [.34, .24, .28],
                  cor2: [.16, .12, .2], giro: R_() * 6, vgiro: e_(-1, 1), curva: 1, alfa: .75 }); }
          for (let i = quantos(110, dt); i > 0; i--) { const b = R_() * 4;
            parte({ x: x - d[0] * b + e_(-2, 2), y: yy - d[1] * b + e_(-2, 2), z: z - d[2] * b + e_(-2, 2), vx: -d[0] * 9 + e_(-3, 3),
                  vy: -d[1] * 9 + e_(-3, 3), vz: -d[2] * 9 + e_(-3, 3), vida: e_(.4, 1.1), tam: e_(.14, .4), tam2: .03, cor: [1, .75, .3], cor2: [1, .2, .04],
                  forca: 4, cel: 'disco', curva: 2 }); } },
        { fim() { lento(.12, .16); treme(a.x, y, a.z, 1.6); G.treme(.7); som('boom', a.x, y, a.z, 2, .55); som('terra', a.x, y, a.z, 1.6, .5); atual = me;
            explode(q, a.x, y + 1, a.z, 8.5, D, 'fogo', { k: 13, ky: 12, efeito: ['fogo', 6, D * .04] }); atual = null;
            solta('explosao', a.x, y + 1.6, a.z, { esc: 2.7 }); solta('explosao', a.x, y + 5, a.z, { esc: 1.6, n: .8 });
            choque(a.x, y + 1, a.z, 21, .7, [1, .8, .5]);
          parte({ x: a.x, y: y + 2, z: a.z, vida: .34, tam: 34, tam2: 44, cor: [1, .85, .55], forca: 2.4, cel: 'brilho', nucleo: 1, curva: 4 });
          if (temFx()) { Fx.coluna(a.x, y, a.z, { raio: 3.4, alt: 26, cor: c, dur: 1.1, runas: false }); Fx.luz(a.x, y + 4, a.z, 42, [5, 2.6, 1], 1.1); }
          for (let i = 0; i < 3; i++) espera(i * .1, () => onda(a.x, y + .15, a.z, { raio: 13 + i * 4, cor: i ? [.55, .32, .2] : [.8, .34, .08], dur: .75 }));
          solo('rachadura', a.x, y, a.z, { raio: 9, cor: c, dur: 11, sai: 3, entra: .05, esfria: 9, alt: 4 });
          solo('queimado', a.x, y, a.z, { raio: 9.5, cor: c, dur: 13, sai: 4, entra: .05, alt: 4, esfria: 7 });
          solo('brasa', a.x, y, a.z, { raio: 5.5, cor: c, dur: 8, sai: 4, alt: 4 }); const b = G.world.em(a.x, y - .5, a.z);
          if (temFx()) for (let i = 0; i < 70; i++) { const g = R_() * TAU, v = e_(4, 15);
            Fx.estilhaco(a.x + cos(g) * 2, y + .4, a.z + sin(g) * 2, cos(g) * v, e_(7, 19), sin(g) * v, e_(.2, .75), b > 0 && !LIQ[b] ? b : 2, e_(1.2, 2.6));
            } for (let i = 0; i < 16; i++) { const g = i / 16 * TAU; solta('poeira', a.x + cos(g) * 5, y + .3, a.z + sin(g) * 5, { esc: 2.6, n: .7 }); }
          for (let i = 0; i < 9; i++) { const g = R_() * TAU, l = e_(2, 7), x = a.x + cos(g) * l, z = a.z + sin(g) * l;
            labareda(x, chao(x, z, y + 2), z, e_(.5, 1), e_(1.4, 2.6), e_(3, 6), c); } let tic = .5;
          feitico(5, (F, dt) => { tic -= dt; if (tic <= 0) { tic = .5; atual = me;
                for (const e of inimigos(q, a.x, y + .5, a.z, 6.5)) efeito(e, 'fogo', 2, D * .03, q); atual = null; } }); } }); } });

  // o céu escurece enquanto houver tempestade ou corte dimensional
  const ceuM = { k: 0, alvo: 0, raio: 0, noite: 0, noiteAlvo: 0 };
  magia('tempestade', { nome: 'Tempestade', lema: 'SUPREMA DO ARCANO', elem: 'raio', ramo: 'arcano', tipo: 'suprema', custo: 60, recarga: 80, tempo: 1.2,
        dano: 46, alc: 30, area: 13, gruda: 1, cena: 4.5, cam: { dist: 5, alto: 1.2, fov: 14, inclina: .16 },
        desc: 'Fecha o céu num redemoinho e faz chover relâmpagos por sete segundos.',
    usa(G, q, a, p) { const c = corE('raio'), az = [.62, .78, 1], y = a.chao, D = this.dano * p, me = this, dur = 7, H = 21, R = 13;
      let z = .5, fl = 0, fr = 0; som('vento', a.x, y, a.z, 1.4, .4); som('raio', a.x, y, a.z, 1, .4);
      circ(a.x, y + .1, a.z, { tipo: 'arcano', raio: R, cor: c, dur: dur, vel: .7, forca: .8 });
      circ(a.x, y + H - 2.5, a.z, { tipo: 'arcano', raio: 11, cor: az, dur: dur - .3, normal: [0, 1, 0], vel: -1 });
      const raioCai = (x, zz, forte) => { const yy = chao(x, zz, y + 2.5);
        raioFx(x + e_(-4, 4), y + H, zz + e_(-4, 4), x, yy, zz, { cor: az, larg: forte ? .55 : .26, dur: forte ? .6 : .34, galhos: forte ? 8 : 5 });
        raioFx(x + e_(-1, 1), y + H, zz + e_(-1, 1), x, yy, zz, { cor: c, larg: .12, dur: .24, galhos: 2 });
        solta('raio', x, yy + .5, zz, { esc: forte ? 2.6 : 1.6, cor: az }); onda(x, yy + .12, zz, { raio: forte ? 9 : 3.6, cor: az, dur: .4 });
        solo('rachadura', x, yy, zz, { raio: forte ? 5 : 2.1, cor: az, dur: 3, sai: 1.4, entra: .02, esfria: 1.6, alt: 2 });
        if (temFx()) Fx.luz(x, yy + 3, zz, forte ? 34 : 19, [2.2, 2.6, 4], .3); fl = 1; fr = clamp(hyp(x - a.x, zz - a.z) / 26, .05, .7);
        ceuM.raio = Math.max(ceuM.raio, forte ? 1 : .55); som('raio', x, yy, zz, forte ? 1.8 : 1, forte ? .5 : e_(.75, 1.15));
        treme(x, yy, zz, forte ? 1.1 : .34); atual = me; explode(q, x, yy + .6, zz, forte ? 6 : 2.4, forte ? D * 3.2 : D, 'raio', { ky: 4, k: 3 });
        atual = null; };
      feitico(dur, (f, dt, k) => { const cob = sm(0, 1.1, f.t) * sm(0, 1.1, dur - f.t); ceuM.alvo = Math.max(ceuM.alvo, cob); fl = Math.max(0, fl - dt * 5);
          energia('disco', 'nuvem', pe(a.x, y + H + 2.5, a.z, 0, 34, 1, 34), az, { k: cob, q: [fl * 1.4, fr, 0, 0] });
          energia('disco', 'nuvem', pe(a.x, y + H - .5, a.z, 1.9, 23, 1, 23), az, { k: cob, a: .8, sem: 2, q: [fl, fr, 0, 0] });
          energia('funil', 'vortice', pe(a.x, y + H - 9, a.z, f.t, 4.5, 9, 4.5), az, { k: cob * .55, sem: 5, q: [3, 2, 1.6, 0] });
          luz(a.x, y + H - 5, a.z, 30, az, .5 * cob + fl * 1.4);
          for (let i = quantos(190 * cob, dt); i > 0; i--) { const g = R_() * TAU, l = Math.sqrt(R_()) * R * 1.35;
            parte({ x: a.x + cos(g) * l, y: y + e_(8, 15), z: a.z + sin(g) * l, vx: 3, vy: -30, vz: 1, vida: .42, tam: .05, cor: [.7, .82, 1], forca: 1.3,
                  cel: 'risco', estica: .035, curva: 3, alfa: .6 }); }
          z -= dt; if (z <= 0 && f.t < dur - .7) { z = e_(.10, .24); const L = inimigos(q, a.x, y + 1, a.z, R + 2);
            if (L.length && R_() < .78) { const e = L[R_() * L.length | 0]; raioCai(e.x + e.vx * .1, e.z + e.vz * .1); }
            else { const g = R_() * TAU, l = Math.sqrt(R_()) * R; raioCai(a.x + cos(g) * l, a.z + sin(g) * l); } }
          if (!f.fimR && f.t > dur - .6) { f.fimR = 1; raioCai(a.x, a.z, 1); choque(a.x, y + 1.5, a.z, 14, .6, az); } }); } });

  magia('buraco_negro', { nome: 'Buraco Negro', lema: 'SUPREMA DO ARCANO', elem: 'sombra', ramo: 'arcano', tipo: 'suprema', custo: 70, recarga: 90,
        tempo: 1.3, dano: 12, alc: 32, area: 11, gruda: 1, cena: 5, cam: { dist: 5, alto: 1.8, fov: 10, inclina: .03 },
        desc: 'Rasga um ponto do mundo. A luz se dobra, tudo é tragado e então o vazio devolve o que comeu.',
    usa(G, q, a, p) { const c = [.62, .30, 1], y = a.chao, cy = y + 4.2, D = this.dano * p, me = this, dur = 4.6, R = 14, eixo = un([.28, 1, .22]);
      let tic = 0; som('sombra', a.x, cy, a.z, 1.5, .5); circ(a.x, y + .1, a.z, { tipo: 'invoca', raio: 10, cor: c, dur: dur, vel: 2 });
      solo('sombra', a.x, y, a.z, { raio: 9, cor: c, dur: dur + .2, entra: .7, sai: .3, alt: 4, a: .85 }); onda(a.x, cy, a.z, { raio: 9, cor: c, dur: .5 });
      feitico(dur, (f, dt) => { const k = sai(clamp(f.t / .7, 0, 1)) * (f.t > dur - .3 ? sm(0, .3, dur - f.t) : 1),
            s = 8.2 * (.25 + .75 * k) * (1 + .015 * sin(f.t * 7));
          energia('esfera', 'buraco', pe(a.x, cy, a.z, 0, s), c, { k, q: [eixo[0], eixo[1], eixo[2], 0] }); luz(a.x, cy, a.z, 22, c, 2 * k);
          ceuM.noiteAlvo = Math.max(ceuM.noiteAlvo, .55 * k); vibra(a.x, y, a.z, .34);
          for (let i = quantos(120 * k, dt); i > 0; i--) { const g = R_() * TAU, l = e_(5, 12), h = e_(-3.6, 3), v = e_(.6, 1);
            parte({ x: a.x + cos(g) * l, y: cy + h, z: a.z + sin(g) * l, vx: (-cos(g) * l * 1.05 - sin(g) * 7) / v, vy: -h / v,
                  vz: (-sin(g) * l * 1.05 + cos(g) * 7) / v, vida: v * .88, tam: e_(.08, .26), tam2: .02, cor: i % 4 ? c : [1, .75, .95], forca: 2.8,
                  cel: i % 3 ? 'faisca' : 'losango', estica: .05, nucleo: 1, curva: 3 }); }
          if (temFx() && R_() < dt * 22 * k) { const g = R_() * TAU, l = e_(4, 9), x = a.x + cos(g) * l, z = a.z + sin(g) * l, yy = chao(x, z, y + 3),
              b = G.world.em(x, yy - .5, z); Fx.estilhaco(x, yy + .2, z, -cos(g) * l * 1.2 - sin(g) * 4, 15 + e_(0, 4), -sin(g) * l * 1.2 + cos(g) * 4,
                e_(.15, .45), b > 0 && !LIQ[b] ? b : 2, .8); }
          for (const e of inimigos(q, a.x, cy, a.z, R)) { const dx = a.x - e.x, dz = a.z - e.z, l = hyp(dx, dz) || 1,
              v = (9 + 34 / Math.max(1.5, l)) * k * dt * .55;
            if (l > .7) arrasta(e, (dx / l - dz / l * .75) * v, l < 6 ? (cy - e.h * .5 - e.y) * 1.8 * dt * k : 0, (dz / l + dx / l * .75) * v);
            if (l < 6 && e.time !== 'chefe') { e.vy = 0; e.vx *= .8; e.vz *= .8; } }
          tic -= dt; if (tic <= 0) { tic = .3; atual = me; for (const e of inimigos(q, a.x, cy, a.z, 8)) fere(q, e, D, 'sombra', { k: 0, seco: 1 });
            atual = null; } },
        { fim() { const F = [.8, .55, 1]; feitico(.22, (f, dt, k) => halo(a.x, cy, a.z, 10 * (1 - k) + .5, [1, .9, 1], 1, 1),
                { fim() { lento(.14, .16); G.treme(.6); treme(a.x, y, a.z, 1.4); som('boom', a.x, y, a.z, 2, .7); som('eter', a.x, y, a.z, 1.4, .5);
                  atual = me; explode(q, a.x, cy - 1, a.z, 10, D * 16, 'sombra', { k: 14, ky: 9 }); atual = null; choque(a.x, cy, a.z, 24, .8, F);
                  fulgor(a.x, cy, a.z, c, 2.8, { n: 3 }); solta('eter', a.x, cy, a.z, { esc: 5, n: 4 });
            parte({ x: a.x, y: cy, z: a.z, vida: .36, tam: 30, tam2: 40, cor: F, forca: 2.3, cel: 'brilho', nucleo: 1, curva: 4 });
            if (temFx()) { Fx.luz(a.x, cy, a.z, 40, [3, 1.6, 5], 1); Fx.coluna(a.x, y, a.z, { raio: 2.2, alt: 30, cor: c, dur: 1, runas: false }); }
            onda(a.x, y + .15, a.z, { raio: 17, cor: c, dur: .8 }); onda(a.x, cy, a.z, { raio: 15, cor: F, dur: .6, normal: eixo });
            solo('rachadura', a.x, y, a.z, { raio: 8, cor: c, dur: 7, sai: 2.5, entra: .05, esfria: 5, alt: 4 }); } }); } }); } });

  // ---------- lâmina ----------
  magia('lamina_vento', { nome: 'Lâmina de Vento', elem: 'vento', ramo: 'lamina', tipo: 'projetil', custo: 12, recarga: 4, tempo: .2, dano: 17, alc: 24,
        pose: 'golpe2', desc: 'Três crescentes de vento atravessam todos que encontram pela frente.',
    usa(G, q, a, p) { const c = corE('vento'), o = [q.x, q.y + q.h * .62, q.z], d0 = rumo(o, [a.x, a.y, a.z]), D = this.dano * p, me = this;
      for (let i = 0; i < 3; i++) espera(i * .09, () => { const g = [0, .55, -.55][i], t = [0, .17, -.17][i],
            d = un([d0[0] * cos(t) + d0[2] * sin(t), d0[1], -d0[0] * sin(t) + d0[2] * cos(t)]), s = i ? 1.35 : 1.75, sem = R_() * 9,
            m = [q.x + d[0], q.y + q.h * .62, q.z + d[2]]; som('corte', ...m, .8, 1 + i * .12); som('vento', ...m, .6, 1.2);
        solta('vento', ...m, { esc: .7, n: .6, dir: d }); if (ehJog(q)) G.treme(.12);
        lancaP({ de: q, p: m, d, vel: 30, vida: .85, raio: 1.15, perfura: 1, desenha(P, dt) { const v = quica(clamp(P.t / .12, 0, 1)), k = sm(.85, .62, P.t);
              energia('crescente', 'crescente', mirado(P.x, P.y, P.z, d, g, s * v, s * v, s * v * .9), c, { k, sem });
              energia('crescente', 'crescente', mirado(P.x - d[0] * .5, P.y - d[1] * .5, P.z - d[2] * .5, d, g + .12, s * .82 * v, s * v, s * .8),
                  [.8, 1, .95], { k: k * .55, sem: sem + 3 });
            luz(P.x, P.y, P.z, 5, c, .8 * k); for (let j = quantos(60, dt); j > 0; j--) { const l = e_(-1, 1) * s;
              parte({ x: P.x + cos(g) * l * d[2] * -1, y: P.y + sin(g) * l, z: P.z + cos(g) * l * d[0], vx: d[0] * 7 + e_(-1, 1), vy: e_(-1, 1),
                    vz: d[2] * 7 + e_(-1, 1), vida: e_(.15, .4), tam: .1, tam2: 0, cor: c, forca: 1.8, cel: 'faisca', estica: .14, nucleo: 1, curva: 4 }); }
            const y = chao(P.x, P.z, P.y); if (P.y - y < 2 && R_() < dt * 26) solta(R_() < .5 ? 'folha' : 'poeira', P.x, y + .15, P.z, { n: .3, esc: .8 }); },
              aoAcertar(P, e) { const m0 = meio(e); atual = me; fere(q, e, D, 'vento', { k: 3.5, ky: 2 }); atual = null;
            if (temFx()) Fx.corte(...m0, { yaw: Math.atan2(-d[0], -d[2]), giro: g, raio: 1.3, cor: c, dur: .2, faiscas: 3 }); som('corte', ...m0, .5, 1.3); },
          aoFim(P, onde) { solta('vento', P.x, P.y, P.z, { esc: .8, n: .6 }); if (onde === 'bloco') solta('faisca', P.x, P.y, P.z, { n: .8 }); } }); }); } });

  magia('mil_laminas', { nome: 'Mil Lâminas', elem: 'luz', ramo: 'lamina', tipo: 'projetil', custo: 24, recarga: 11, tempo: .5, dano: 7, alc: 40,
        desc: 'Vinte e quatro espadas de luz se abrem em leque às suas costas e caem sobre o inimigo, uma após a outra.',
    usa(G, q, a, p) { const N = 24, D = this.dano * p; som('luz', q.x, q.y, q.z, 1, .8); som('corte', q.x, q.y, q.z, .8, .8);
      circ(q.x, q.y + 3.5, q.z, { tipo: 'arcano', raio: 1.5, cor: [.8, .62, .25], dur: 1.9, forca: .7, normal: dirDe(q),
            segue: { get x() { return q.x + frente(q.yaw)[0] * 1.6; }, get y() { return q.y + 3.5; }, get z() { return q.z + frente(q.yaw)[2] * 1.6; } } });
      for (let i = 0; i < N; i++) { const fil = i % 3, col = i / 3 | 0, t = (col - 3.5) / 3.5 + (fil - 1) * .06, sem = R_() * 9,
          T = .42 + ((i * 7) % N) * .048, c = i % 4 === 3 ? [.75, .88, 1] : OURO; let u, d;
        feitico(T, (f, dt) => { const r = lado(q.yaw), b = frente(q.yaw), an = t * 1.3, R = 2.15 + fil * .66;
            u = [q.x + r[0] * sin(an) * R + b[0] * (.9 - fil * .3), q.y + 1.15 + cos(an) * R * .84, q.z + r[2] * sin(an) * R + b[2] * (.9 - fil * .3)];
          const v = a.e && !a.e.morto ? meio(a.e) : [a.x, a.y, a.z], fora = un([r[0] * sin(an) , cos(an), r[2] * sin(an)]), dd = rumo(u, v),
            k = sm(.10, .34, f.t); d = un([lerp(fora[0], dd[0], k), lerp(fora[1], dd[1], k), lerp(fora[2], dd[2], k)]); const s = 1.12;
          energia('espada', 'espectro', mirado(...u, d, PI / 2 * (1 - k), s, s, s), c,
              { k: clamp(f.t / .22, 0, 1), sem, q: [.4 * sm(T - .1, T, f.t), 0, 0, 0] }); if (i % 5 === 0) luz(...u, 4, c, .5); },
        { fim() { if (q.morto) return; let e = a.e && !a.e.morto ? a.e : inimigos(q, a.x, a.y, a.z, 9)[0];
            const v = e ? meio(e) : [a.x + e_(-1.2, 1.2), a.y + e_(-.3, .5), a.z + e_(-1.2, 1.2)],
              g = rumo(u, [v[0] + e_(-.25, .25), v[1] + e_(-.25, .25), v[2] + e_(-.25, .25)]); som('corte', ...u, .4, e_(1.1, 1.5));
            onda(...u, { raio: .4, cor: c, dur: .16, normal: g });
          orbe({ de: q, x: u[0], y: u[1], z: u[2], dir: g, vel: 52, elem: 'luz', cor: c, dano: D, raio: .4, esc: .95, guia: 7, alvo: e, vida: 1.4,
                estilo: 'espada', quieto: 1, k: .8, aoFim(P, onde) { const h = [P.dx, P.dy, P.dz], x = P.x, y = P.y, z = P.z;
                if (onde === 'bloco') feitico(1.1, (f, dt, k) => energia('espada', 'espectro', mirado(x - h[0] * .3, y - h[1] * .3, z - h[2] * .3, h, 0, 1.1),
                      c, { sem, a: sm(1, .5, k), q: [.1, 0, 0, 0] })); } }); } }); } } });

  magia('grito_guerra', { nome: 'Grito de Guerra', elem: 'fogo', ramo: 'lamina', tipo: 'buff', custo: 18, recarga: 20, tempo: .35, alc: 10, dano: 6,
        pose: 'vitoria', frente: false, rec: .55, desc: 'Um brado que dá força ao grupo por doze segundos e assusta quem está perto.',
    usa(G, q, a, p) { const c = [1, .36, .16], { x, y, z } = q; som('boom', x, y, z, .7, 1.5); som('fogo', x, y, z, .9, .8);
      if (ehJog(q)) { G.treme(.75); velozT = .3; } else treme(x, y, z, .4); choque(x, y + 1.2, z, 8, .45, [.6, .25, .12]);
      for (let i = 0; i < 3; i++) espera(i * .11, () => { onda(x, y + .12 + i * .3, z, { raio: 9 - i, cor: i ? OURO : c, dur: .55 }); });
      if (temFx()) Fx.coluna(x, y, z, { raio: .8, alt: 7, cor: [.55, .18, .08], dur: .6, runas: false });
      solo('rachadura', x, y, z, { raio: 3.2, cor: c, dur: 3, sai: 1.2, entra: .05, esfria: 2, alt: .7 });
      for (const e of explode(q, x, y + .8, z, 9, this.dano * p, 'fisico', { k: 8, ky: 3 })) efeito(e, 'medo', 2.2, 1, q);
      for (const e of amigos(q, 12)) { efeito(e, 'forca', 12, .3); efeito(e, 'agilidade', 12, .12); solta('brasa', e.x, e.y + .6, e.z, { n: 2 });
        feitico(12, (f, dt) => { if (e.morto || e.fora) { f.t = 99; return; } const k = sm(0, .3, f.t) * sm(0, 1, 12 - f.t),
              s = (+e.escala || 1) * Math.max(.5, e.w * 1.9);
            for (let i = 0; i < 2; i++) energia('tubo', 'chama', pe(e.x, e.y - .05, e.z, f.t * (i ? -1.4 : 1.1) + i, s * (1 + i * .25), e.h * (1.05 - i * .3),
                  s * (1 + i * .25)), i ? OURO : c, { k: .52 * k, a: .5, sem: i * 3, q: [0, 5, 0, 0] });
        luz(e.x, e.y + 1, e.z, 5, c, .6 * k); if (R_() < dt * 9) parte({ x: e.x + e_(-.4, .4), y: e.y + e_(.1, 1.2), z: e.z + e_(-.4, .4), vx: 0,
              vy: e_(1.4, 3), vz: 0, vida: e_(.4, .9), tam: .09, tam2: .02, cor: [1, .7, .3], forca: 3.2, cel: 'disco', curva: 2 }); }); } } });

  magia('corte_dimensional', { nome: 'Corte Dimensional', lema: 'SUPREMA DA LÂMINA', elem: 'eter', ramo: 'lamina', tipo: 'suprema', custo: 55, recarga: 70,
        tempo: .75, dano: 17, alc: 18, area: 6, gruda: 1, pose: 'golpe3', cena: 2.9, cam: { dist: 1.6, alto: .7, fov: 8, inclina: .02 },
        desc: 'Você some. O espaço se parte em dezesseis cortes que ficam abertos por um instante e se fecham de uma só vez.',
    usa(G, q, a, p) { const c = [.66, .50, 1], y = a.chao, R = 5, N = 16, D = this.dano * p, me = this, jog = ehJog(q), cam = G.cam0,
        vo = un([a.x - cam[0], 0, a.z - cam[2]]); fantasma(q, c, .7, { cheio: .8 }); solta('eter', q.x, q.y + 1, q.z, { esc: 1.4 });
      choque(q.x, q.y + 1, q.z, 4, .35, c); som('corte', q.x, q.y, q.z, 1.2, .6); if (jog) { q.oculto = true; q.invul = Math.max(q.invul, 2.6); }
      const S = []; for (let i = 0; i < N; i++) { const g = R_() * TAU, l = Math.sqrt(R_()) * R * .8, x = a.x + cos(g) * l, z = a.z + sin(g) * l,
          h = y + e_(.9, 4), ro = (i & 1 ? 1 : -1) * e_(.12, 1.2), n = un([vo[0] + e_(-.5, .5), e_(-.25, .25), vo[2] + e_(-.5, .5)]);
        S.push({ x, y: h, z, n, ro, s: e_(3.4, 6.4), t: .12 + i * .062, sem: R_() }); }
      const fecha = .12 + N * .062 + .34; feitico(fecha + .5,
          (f, dt) => { ceuM.noiteAlvo = Math.max(ceuM.noiteAlvo, .85 * sm(0, .15, f.t) * sm(fecha + .4, fecha, f.t));
          S.forEach((s, i) => { if (f.t < s.t) return; if (!s.ja) { s.ja = 1; som('corte', s.x, s.y, s.z, .8, e_(.8, 1.5)); if (jog) G.treme(.14);
                parte({ x: s.x, y: s.y, z: s.z, vida: .12, tam: 1.8, tam2: 2.4, cor: c, forca: 1.6, cel: 'estrela', nucleo: 1, giro: s.ro, curva: 4 });
              atual = me; for (const e of inimigos(q, a.x, y + 1, a.z, R)) fere(q, e, D * .55, 'eter', { k: 0, seco: 1 }); atual = null;
              if (jog && i % 3 === 0) fantasma(q, c, .3, { dx: s.x - q.x, dy: 0, dz: s.z - q.z, cheio: .6 }); }
            const b = sai(clamp((f.t - s.t) / .10, 0, 1)), k = f.t < fecha ? b * (.62 + .1 * sin(f.t * 30 + i)) : Math.max(0, 1 - (f.t - fecha) / .12) * 1.6;
            if (k > 0) energia('quadro', 'rasgo', mirado(s.x, s.y, s.z, s.n, s.ro, s.s * b, s.s * .8, 1), c, { k, sem: s.sem }); });
          luz(a.x, y + 2, a.z, 16, c, 1.6 * sm(fecha + .5, fecha, f.t));
          for (const e of inimigos(q, a.x, y + 1, a.z, R)) if (f.t < fecha && e.time !== 'chefe') { e.vx = e.vz = 0; efeito(e, 'atordoado', .3, 1, q); }
          if (!f.foi && f.t >= fecha) { f.foi = 1; lento(.1, .2); G.treme(.9); treme(a.x, y, a.z, .8); som('boom', a.x, y, a.z, 1.4, 1.1);
            som('gelo', a.x, y, a.z, 1.3, .6); atual = me; explode(q, a.x, y + 1, a.z, R + 1, D * 9, 'eter', { cheio: 1, k: 7, ky: 7 }); atual = null;
            choque(a.x, y + 1.8, a.z, 13, .55, c); fulgor(a.x, y + 1.7, a.z, c, 1.7, { n: 2, onda: false });
            onda(a.x, y + .15, a.z, { raio: 12, cor: [.42, .3, .7], dur: .6 });
            solo('rachadura', a.x, y, a.z, { raio: 6, cor: c, dur: 6, sai: 2, entra: .03, esfria: 4, alt: 3 });
            for (let i = 0; i < 70; i++) { const d = un([e_(-1, 1), e_(-.4, 1), e_(-1, 1)]), v = e_(3, 13);
              parte({ x: a.x + d[0] * 2, y: y + 1.8 + d[1] * 2, z: a.z + d[2] * 2, vx: d[0] * v, vy: d[1] * v + 2, vz: d[2] * v, vida: e_(.5, 1.4),
                    tam: e_(.14, .5), cor: i % 3 ? c : [.8, .95, 1], forca: 2.2, cel: 'losango', grav: 10, arrasto: 1, vgiro: e_(-8, 8), giro: R_() * 6,
                    nucleo: .5 }); } if (jog) volta(q); } },
        { fim() { if (jog) q.oculto = false; } });
      // reaparece de costas para o estrago, embainhando a arma
      function volta(P) { P.oculto = false; const w = P.yaw + PI;
        feitico(1.1, () => { if (hyp(P.vx, P.vz) < .8 && !(P.acao && P.acao.golpe)) P.corpoYaw = w; }); C = null; P.conjurando = false;
        solta('eter', P.x, P.y + 1, P.z, { esc: 1.2 }); onda(P.x, P.y + .1, P.z, { raio: 2, cor: c, dur: .3 }); } } });

  // ---------- vento ----------
  const livreAte = (P, d, alc) => { const W = G.world; let x = P.x, y = P.y, z = P.z, l = 0;
    while (l < alc) { const nx = x + d[0] * .25, nz = z + d[2] * .25, ny = y + (d[1] || 0) * .25;
      if (!W.hit(nx, ny, nz, P.w, P.h)) { x = nx; y = ny; z = nz; } else if (!W.hit(nx, ny + 1.05, nz, P.w, P.h)) { x = nx; y = ny + 1.05; z = nz; }
      else break; l += .25; } return [x, y, z, l]; };
  magia('passo_vento', { nome: 'Passo do Vento', elem: 'vento', ramo: 'vento', tipo: 'movimento', custo: 10, recarga: 3.5, tempo: .04, dano: 12, alc: 10,
        frente: false, pose: 'esquiva', rec: .24, desc: 'Vira vento e reaparece dez passos adiante, cortando quem estiver no caminho.',
    usa(G, q, a, p) { const c = corE('vento'), jog = ehJog(q); let d = dirDe(q);
      if (jog) { const I = G.I || { x: 0, z: 0 }, l = hyp(I.x, I.z), s = sin(q.yaw), k = cos(q.yaw);
        d = l > .2 ? un([I.x * k + I.z * s, 0, -I.x * s + I.z * k]) : un([d[0], q.fly || !q.was ? clamp(d[1], -.4, .5) : 0, d[2]]); }
      else d = rumo([q.x, 0, q.z], [a.x, 0, a.z]);
      const o = [q.x, q.y, q.z], f = livreAte(q, d, 10), T = .13, me = this, ja = new Set(), D = this.dano * p, at = [0, 1, 0], ym = q.y + q.h * .5;
      som('vento', ...o, 1.1, 1.2); solta('vento', o[0], o[1] + 1, o[2], { esc: 1.2, dir: d }); fantasma(q, c, .55, { cheio: .7 });
      choque(o[0], ym, o[2], 2.6, .3, c, d); if (jog) { q.invul = Math.max(q.invul, .38); velozT = .3; }
      onda(o[0], ym, o[2], { raio: 2.2, cor: c, dur: .35, normal: d }); let g = 0;
      feitico(T, (F, dt, k) => { const s = sai(k); q.x = lerp(o[0], f[0], s); q.y = lerp(o[1], f[1], s); q.z = lerp(o[2], f[2], s); q.vx = q.vz = 0;
          q.vy = Math.max(q.vy, 0); if (s > g) { g += .24; fantasma(q, c, .4 + g * .2, { cheio: .35 }); } atual = me;
          for (const e of inimigos(q, q.x, q.y + .9, q.z, 1.5)) if (!ja.has(e)) { ja.add(e); fere(q, e, D, 'vento', { k: 2 });
            if (temFx()) Fx.corte(...meio(e), { yaw: Math.atan2(-d[0], -d[2]), giro: e_(-1, 1), raio: 1.4, cor: c, dur: .2 }); } atual = null; },
        { fim() { q.x = f[0]; q.y = f[1]; q.z = f[2]; if (jog && !q.fly) { q.vx = d[0] * 6; q.vz = d[2] * 6; q.vy = Math.max(q.vy, 0); }
            solta('vento', f[0], f[1] + 1, f[2], { esc: 1, dir: d }); solta('folha', f[0], f[1] + 1, f[2], { n: .9 });
            onda(f[0], f[1] + .1, f[2], { raio: 3, cor: c, dur: .4 }); } });
      const L = f[3], m = erguido(o[0], ym, o[2], d, 0, .55, L), n = erguido(o[0], ym, o[2], d, 1, .95, L);
      feitico(.42, (F, dt, k) => { energia('tubo', 'vortice', m, c, { k: sm(1, .2, k), sem: 1, q: [2, 3, 5, 0] });
          energia('tubo', 'vortice', n, [.85, 1, .95], { k: sm(1, .1, k) * .6, sem: 3, q: [3, -2, 4, 0] });
          luz(lerp(o[0], f[0], .5), ym, lerp(o[2], f[2], .5), 8, c, 1 - k); }); } });

  magia('chuva_flechas', { nome: 'Chuva de Flechas', elem: 'vento', ramo: 'vento', tipo: 'area', custo: 22, recarga: 11, tempo: .5, dano: 7, alc: 38,
        area: 5.5, gruda: 1, pose: 'golpe1', desc: 'Uma salva para o céu que volta como chuva sobre a área marcada.',
    usa(G, q, a, p) { const c = corE('vento'), y = a.chao, R = 5.5, D = this.dano * p, me = this, N = 54, dur = 2.5; som('vento', q.x, q.y, q.z, 1, 1.4);
      circ(q.x + frente(q.yaw)[0] * .5, q.y + 3, q.z + frente(q.yaw)[2] * .5, { tipo: 'flor', raio: 1.7, cor: c, dur: .9, normal: [0, 1, 0], vel: 3 });
      for (let i = 0; i < 12; i++) espera(i * .025, () => { const u = un([e_(-.14, .14), 1, e_(-.14, .14)]);
          lancaP({ de: q, p: [q.x, q.y + 1.7, q.z], d: u, vel: 60, vida: .5, atravessa: 1, sem: i, desenha(P, dt) { corpoVoa(P, 'flecha', 'vento', c, .8, dt);
                } }); });
      circ(a.x, y + .06, a.z, { tipo: 'flor', raio: R, cor: c, dur: dur + .9 });
      circ(a.x, y + 13, a.z, { tipo: 'flor', raio: R * .9, cor: c, dur: dur + .6, normal: [0, 1, 0], vel: -1.5 }); let n = 0, tic = .5;
      feitico(dur + .45, (f, dt) => { while (n < N && f.t > .42 + n / N * dur) { n++; const g = R_() * TAU, l = Math.sqrt(R_()) * R, x = a.x + cos(g) * l,
              z = a.z + sin(g) * l, d = un([.16, -1, .08]), sem = R_() * 9, yy = chao(x, z, y + 3);
            lancaP({ de: q, p: [x - .16 * 13, yy + 13, z - .08 * 13], d, vel: 46, vida: .6, sem,
                  desenha(P, dt) { corpoVoa(P, 'flecha', 'vento', c, 1.05, dt * .4); },
            aoFim(P) { if (n % 2) solta('vento', P.x, P.y + .1, P.z, { esc: .45, n: .5 }); else solta('faisca', P.x, P.y + .1, P.z, { cor: c, n: .8 });
              if (n % 3 === 0) { onda(P.x, P.y + .08, P.z, { raio: 1.1, cor: c, dur: .25 }); som('corte', P.x, P.y, P.z, .35, e_(1.2, 1.7)); }
              const px = P.x, py = P.y, pz = P.z; feitico(.9,
                  (h, t, k) => energia('flecha', 'espectro', mirado(px - d[0] * .45, py - d[1] * .45, pz - d[2] * .45, d, 0, 1.2), c,
                    { sem, a: sm(1, .4, k), q: [0, 0, 0, 0] })); } }); }
          luz(a.x, y + 3, a.z, 12, c, .9 * sm(0, .5, f.t) * sm(0, .5, dur + .4 - f.t)); tic -= dt;
          if (tic <= 0 && f.t > .6) { tic = .27; atual = me;
            for (const e of inimigos(q, a.x, y + 1, a.z, R)) fere(q, e, D, 'vento', { k: .4, de: [a.x, a.z] }); atual = null; treme(a.x, y, a.z, .12); } }); }
          });

  const marcados = new Set();
  magia('marca_cacador', { nome: 'Marca do Caçador', elem: 'natureza', ramo: 'vento', tipo: 'buff', custo: 12, recarga: 14, tempo: .28, alc: 48, dano: 10,
        falha: 'Aponte para um inimigo', desc: 'O alvo marcado sofre mais dano. Quando a marca se apaga, ela devolve parte de tudo o que você causou.',
    usa(G, q, a, p) { const e = a.e; if (!e) return false; const c = [.62, 1, .35], v = RUB, dur = 8, D = this.dano * p, me = this;
      som('eter', e.x, e.y, e.z, .9, 1.3); fere(q, e, D, 'natureza', { k: 0, seco: 1 }); efeito(e, 'marca', dur, .25, q);
      raioFx(...mao(q), ...meio(e), { cor: c, larg: .07, dur: .25, galhos: 0, tremor: .3 }); if (e._marcaV) e._marcaV.t = e._marcaV.dur;
      const h = e.h * (+e.escala || 1), r = Math.max(.75, e.w * 2.2 * (+e.escala || 1));
      const F = feitico(dur, (f, dt) => { if (e.morto || e.fora) { f.t = 99; return; } const k = quica(clamp(f.t / .3, 0, 1)),
            s = r * (1 + 2.4 * (1 - sai(clamp(f.t / .35, 0, 1)))), pl = 1 + .06 * sin(f.t * 5);
          energia('quadro', 'reticulo', cartaz(e.x, e.y + h * .55, e.z, s * 1.25 * pl), f.soma > 0 ? [1, .55, .3] : c, { k: k * .95, sem: 1 });
          energia('quadro', 'halo', cartaz(e.x, e.y + h + .55, e.z, .5), c, { a: .7 });
          if (!f.cir) f.cir = solo('mira', e.x, e.y, e.z, { raio: r * 1.35, cor: c, dur, segue: e, yaw: 0, alt: 1.2, a: .8 });
          luz(e.x, e.y + 1, e.z, 4, c, .5); },
        { soma: 0, fim() { marcados.delete(F); if (F.cir) F.cir.dur = Math.min(F.cir.dur, F.cir.t + .2); if (e._marcaV === F) e._marcaV = null;
            const n = F.soma * .35; if (n > 1 && !e.fora) { const m = meio(e); fulgor(...m, c, .8); solta('folha', ...m, { n: 2 }); choque(...m, 3.4, .35, c);
              som('eter', ...m, 1, .7); if (!e.morto) { const a0 = atual; atual = me;
                G.ents.fere(e, { dano: n, elem: 'natureza', de: q, tipo: 'magia', kx: 0, kz: 0, ky: 3, semEfeito: 1, marca: 1 }); atual = a0; } } } });
        F.e = e; F.q = q; e._marcaV = F; marcados.add(F); } });
  Bus.on('feriu', (e, g) => { for (const f of marcados) if (f.e === e && g.de === f.q && !g.marca) f.soma += g.dano; });

  magia('passo_sombrio', { nome: 'Passo Sombrio', elem: 'sombra', ramo: 'vento', tipo: 'movimento', custo: 16, recarga: 8, tempo: .12, dano: 44, alc: 20,
        frente: false, pose: 'golpe1', falha: 'Nenhum inimigo na mira', desc: 'Some na fumaça e surge atrás do alvo com um golpe certeiro.',
    usa(G, q, a, p) { const e = a.e; if (!e) return false; const c = corE('sombra'), W = G.world, es = +e.escala || 1, fr = frente(e.yaw || 0),
        dq = un([e.x - q.x, 0, e.z - q.z]); let pos = null;
      for (const d of [[-fr[0], -fr[2]], [dq[0], dq[2]], [dq[2], -dq[0]], [-dq[2], dq[0]], [-dq[0], -dq[2]]]) { const l = e.w * es + q.w + .75,
          x = e.x + d[0] * l, z = e.z + d[1] * l, y = chao(x, z, e.y + .6); if (abs(y - e.y) < 3 && !W.hit(x, y + .02, z, q.w, q.h)) { pos = [x, y + .02, z];
          break; } } if (!pos) return false;
      const nuvem = (x, y, z) => { puff(x, y + .8, z, 1.1); solo('sombra', x, y, z, { raio: 1.5, cor: c, dur: 1.2, sai: .7, entra: .08 }); };
      const D = this.dano * p, me = this, jog = ehJog(q); som('sombra', q.x, q.y, q.z, .9, 1.4); fantasma(q, c, .6, { cheio: .9 }); nuvem(q.x, q.y, q.z);
      const o = [q.x, q.y + 1, q.z]; q.x = pos[0]; q.y = pos[1]; q.z = pos[2]; q.vx = q.vy = q.vz = 0; const yaw = Math.atan2(-(e.x - q.x), -(e.z - q.z));
      q.yaw = yaw; if (jog) { q.invul = Math.max(q.invul, .5); q.corpoYaw = yaw; velozT = .18; }
      nuvem(...pos); for (let i = 1; i < 6; i++) puff(lerp(o[0], q.x, i / 6), lerp(o[1], q.y + 1, i / 6), lerp(o[2], q.z, i / 6), .6, .4);
      espera(.09, () => { if (e.morto) return; const m = meio(e); som('corte', ...m, 1.1, .8);
          if (temFx()) { Fx.corte(...m, { yaw, giro: .7, raio: 1.7 * Math.max(1, es * .8), cor: c, dur: .26 });
            Fx.corte(...m, { yaw, giro: -.8, raio: 1.9 * Math.max(1, es * .8), cor: [.85, .6, 1], dur: .3, sentido: -1 }); }
          solta('critico', ...m, { cor: c, n: .7 }); if (jog) { G.treme(.4); lento(.2, .07); } atual = me; fere(q, e, D, 'sombra', { k: 4, ky: 3 });
          atual = null; }); } });

  magia('salva_astral', { nome: 'Salva Astral', lema: 'SUPREMA DO VENTO', elem: 'eter', ramo: 'vento', tipo: 'suprema', custo: 60, recarga: 75, tempo: 1.15,
        dano: 13, alc: 60, cena: 4.4, cam: { dist: 5.5, alto: 2.4, fov: 13, inclina: -.05 },
        desc: 'Nove portas de luz se abrem às suas costas e disparam uma salva de estrelas que persegue tudo à frente.',
    usa(G, q, a, p) { const CC = [[.36, .62, 1], [.62, .34, 1], [1, .42, .80]], D = this.dano * p, dur = 3.6, N = 9, me = this, port = [];
      som('eter', q.x, q.y, q.z, 1.4, .7); const n = [0, 0, 1]; for (let i = 0; i < N; i++) { const t = (i - (N - 1) / 2) / ((N - 1) / 2), an = t * 1.35,
          al = i & 1 ? 1 : 0, o = { x: 0, y: 0, z: 0, an, al, i, c: CC[i % 3] }; port.push(o); }
      const lugar = o => { const r = lado(q.yaw), b = frente(q.yaw), R = 3.3 + o.al * 1.5; o.x = q.x + r[0] * sin(o.an) * R - b[0] * (1.3 + o.al * .5);
        o.y = q.y + 1.5 + cos(o.an) * R * .72 + .1 * sin(tempo * 2 + o.i); o.z = q.z + r[2] * sin(o.an) * R - b[2] * (1.3 + o.al * .5); };
      port.forEach((o, i) => { lugar(o); espera(i * .04,
              () => { circ(o.x, o.y, o.z, { tipo: i & 1 ? 'arcano' : 'flor', raio: i & 1 ? 1.05 : 1.35, cor: o.c, dur: dur + .3, normal: n, segue: o,
                    vel: i & 1 ? -2.4 : 2 }); som('luz', o.x, o.y, o.z, .3, 1 + i * .08); }); }); let z = .3, k0 = 0;
      const tiro = (o, e, forte) => { const v = e ? meio(e) : miraPt(), d = rumo([o.x, o.y, o.z], v),
          s = un([d[0] + e_(-.32, .32), d[1] + e_(-.05, .35), d[2] + e_(-.32, .32)]); halo(o.x, o.y, o.z, 1.5, o.c, .8);
        if (temFx() && k0 % 3 === 0) Fx.luz(o.x, o.y, o.z, 6, [o.c[0] * 2, o.c[1] * 2, o.c[2] * 2], .15);
        orbe({ de: q, x: o.x, y: o.y, z: o.z, dir: s, vel: forte ? 60 : 44, elem: 'eter', cor: o.c, dano: D * (forte ? 6 : 1), area: forte ? 4 : 1.5,
              raio: .35, esc: forte ? 2.4 : .95, guia: e ? 7 : 3.4, alvo: e || { x: v[0], y: v[1], z: v[2] }, vida: 2.2, estilo: 'lanca', quieto: 1, k: 1 });
        };
      let al = null; const miraPt = () => { if (ehJog(q)) { const m = al || mira(60); return [m.x + e_(-1.5, 1.5), m.y + e_(-.5, 1), m.z + e_(-1.5, 1.5)]; }
        return [a.x + e_(-1.5, 1.5), a.y, a.z + e_(-1.5, 1.5)]; };
      feitico(dur, (f, dt) => { if (q.morto) { f.t = 99; return; } const d = ehJog(q) ? q.dir() : dirDe(q); n[0] = d[0]; n[1] = d[1]; n[2] = d[2];
          for (const o of port) { lugar(o); if (f.t < dur - .2) halo(o.x, o.y, o.z, .8, o.c, .35); } al = ehJog(q) ? mira(60) : null;
          luz(q.x, q.y + 3, q.z, 12, CC[0], 1.1);
        z -= dt; while (z <= 0 && f.t < dur - .5) { z += .034; const o = port[k0++ % N], c = al && al.e ? al.e : null, m = al || a,
            L = inimigos(q, m.x, m.y, m.z, 11), e = c && R_() < .5 ? c : L.length ? L[R_() * L.length | 0] : c; tiro(o, e);
          if (k0 % 4 === 0) som('eter', o.x, o.y, o.z, .35, e_(1.2, 1.9)); if (ehJog(q) && k0 % 6 === 0) G.treme(.08); }
        if (!f.foi && f.t > dur - .32) { f.foi = 1; som('eter', q.x, q.y, q.z, 1.3, .6); if (ehJog(q)) G.treme(.6);
          const o = { x: q.x + d[0], y: q.y + 2.2, z: q.z + d[2], c: [1, .92, .8] };
          circ(o.x, o.y, o.z, { tipo: 'arcano', raio: 2.6, cor: o.c, dur: .6, normal: [d[0], d[1], d[2]] }); tiro(o, al && al.e, 1); } }); } });

  // ---------- modelos de verdade usados pelas magias ----------
  const LAT = 0xe0a850, LATE = 0xa8683a, COB = 0xc87848, FERR = 0x4a4660, ETER = [.35, 1, .95];
  // pedaço de rocha facetado: esfera amassada por ruído
  const rocha = (m, x, y, z, r, sem, cores, k = .28) => { const S = new Simplex(sem), P = [], I = [], CO = [], nu = 9, nv = 6;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const a = i / nu * TAU + j * .35, b = j / nv * PI,
        d = [sin(b) * cos(a), -cos(b), sin(b) * sin(a)], q = r * (1 + S.n3(d[0] * 1.3, d[1] * 1.3, d[2] * 1.3) * k);
      P.push([x + d[0] * q, y + d[1] * q, z + d[2] * q]);
      const t = clamp(d[1] * .5 + .5 + S.n3(d[0] * 3, d[1] * 3, d[2] * 3) * .25, 0, 1); CO.push(cores[0].map((v, c) => lerp(v, cores[1][c], t))); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; I.push(a, b + nu, b, a, a + nu, b + nu); }
      return m.remendo(P, I, { cores: CO, duro: 1 }); };
  Reg.modelo.mag_meteoro = () => { const m = new Malha(); m.cor(0xffffff, { contorno: .6 });
    rocha(m, 0, 0, 0, 1, 11, [[.10, .06, .12], [.34, .20, .22]], .34); const r = rngOf(4);
    for (let i = 0; i < 26; i++) { const a = r() * TAU, b = Math.acos(r() * 2 - 1), d = [sin(b) * cos(a), cos(b), sin(b) * sin(a)], k = .84 + r() * .12;
      m.cor(i % 3 ? [1, .45, .10] : [1, .82, .35], { emis: 1, contorno: 0 });
    m.esfera(d[0] * k, d[1] * k, d[2] * k, .10 + r() * .13, .10 + r() * .10, .10 + r() * .13, 6); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, b = Math.acos(r() * 2 - 1), d = [sin(b) * cos(a), cos(b), sin(b) * sin(a)];
    m.cor(0xffffff, { contorno: .6 }); rocha(m, d[0] * .8, d[1] * .8, d[2] * .8, .34 + r() * .2, 20 + i, [[.09, .05, .11], [.40, .24, .24]], .3); } return m;
    };
  // espinhos: slot 1 = pedra clara, slot 2 = pedra escura (a paleta vem do chão)
  Reg.modelo.mag_espinho = () => { const m = new Malha(), r = rngOf(9), S = [[0, 0, 0, 1, 2.35, .42]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * .5, t = .34 + r() * .22;
      S.push([cos(a) * .42, sin(a) * .42, t, 1, 1.1 + r() * .8, .20 + r() * .12, a]); }
    for (const [x, z, t, , h, w, a = 0] of S) { const n = 5, P = [], I = [], CO = [], dx = cos(a) * t, dz = sin(a) * t;
      for (const [y, k] of [[-.25, 1.1], [h * .35, .9], [h * .72, .5]]) for (let i = 0; i < n; i++) { const g = i / n * TAU + y * .5 + a,
          q = w * k * (.85 + r() * .3); P.push([x + dx * y + cos(g) * q, y, z + dz * y + sin(g) * q]); } P.push([x + dx * h * 1.05, h, z + dz * h * 1.05]);
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; I.push(p, q + n, q, p, p + n, q + n); }
      for (let i = 0; i < n; i++) I.push(2 * n + i, 3 * n, 2 * n + (i + 1) % n); m.cor(0xffffff, { slot: h > 1.9 ? 1 : 2 }); m.remendo(P, I, { duro: 1 }); }
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = .7 + r() * .35; m.cor(0xffffff, { slot: i & 1 ? 1 : 2 });
      rocha(m, cos(a) * d, .02, sin(a) * d, .11 + r() * .12, 40 + i, [[1, 1, 1], [1, 1, 1]]); } return m; };
  Reg.modelo.mag_bomba = () => { const m = new Malha(); m.cor(ETER, { emis: .9, contorno: .4 }); m.esfera(0, 0, 0, .15, .15, .15, 14);
    m.cor(LAT, { mat: 'metal' }); for (const a of [0, PI / 2]) m.em({ r: [0, a, 0] }, () => m.torno([[.165, -.03], [.185, -.02], [.185, .02], [.165, .03]], 0,
          0, 0, 18)); m.em({ r: [PI / 2, 0, 0] }, () => m.torno([[.165, -.03], [.185, -.02], [.185, .02], [.165, .03]], 0, 0, 0, 18));
    m.em({ r: [0, 0, PI / 2] }, () => m.torno([[.165, -.03], [.185, -.02], [.185, .02], [.165, .03]], 0, 0, 0, 18)); m.cor(LATE, { mat: 'metal' });
    m.cone(0, .16, 0, .06, .05, .07, 10); m.cor(COB, { mat: 'metal' }); m.tubo([[0, .22, 0], [.03, .28, 0], [.09, .29, .02]], .014, { seg: 6 });
    m.cor(0xff6a4a, { emis: 1, contorno: 0 }); m.esfera(.1, .29, .02, .022, .022, .022, 6); return m; };
  const roda = (m, r, e, n, buraco) => { const C = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * .84;
      C.push([cos(a) * q, sin(a) * q]); } m.extruda(C, e, 0, 0, 0, { chanfro: e * .3 }); return buraco; };
  // coroa dentada chata: raio de dentro r0, ponta dos dentes em r1
  const coroa = (m, r0, r1, e, n, c, fundo = .87) => { const P = [], I = [], N = n * 4;
    for (const z of [e / 2, -e / 2]) for (let i = 0; i < N; i++) { const a = i / N * TAU, q = i % 4 < 2 ? r1 : r1 * fundo;
      P.push([cos(a) * r0, sin(a) * r0, z], [cos(a) * q, sin(a) * q, z]); } const b = N * 2;
      for (let i = 0; i < N; i++) { const p = i * 2, q = (i + 1) % N * 2;
        I.push(p, p + 1, q + 1, p, q + 1, q, b + p, b + q + 1, b + p + 1, b + p, b + q, b + q + 1, p + 1, b + p + 1, b + q + 1, p + 1, b + q + 1, q + 1, p, q,
            b + q, p, b + q, b + p); } m.cor(c, { mat: 'metal' }); m.remendo(P, I, { duro: 1 }); };
  // auréola de latão da Sobrecarga: só o aro, para o corpo aparecer por dentro dela
  Reg.modelo.mag_aureola = () => { const m = new Malha(); coroa(m, .885, 1, .045, 30, LAT, .945); coroa(m, .855, .895, .075, 24, LATE, 1);
    m.cor(ETER, { emis: 1, contorno: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? .013 : .024;
      m.esfera(cos(a) * .925, sin(a) * .925, 0, l, l, .034, 6); } return m; };
  Reg.modelo.mag_engrenagem = () => { const m = new Malha(); m.osso('dentro', 'raiz', 0, 0, 0); coroa(m, .74, 1, .10, 16, LAT);
    for (let i = 0; i < 6; i++) m.em({ r: [0, 0, i / 6 * TAU] }, () => { m.cor(LATE, { mat: 'metal' }); m.caixa(0, .48, 0, .075, .56, .06, .02); });
    m.cor(LAT, { mat: 'metal' }); m.em({ r: [PI / 2, 0, 0] }, () => m.torno([[0, -.09], [.2, -.09], [.23, -.05], [.23, .05], [.2, .09], [0, .09]], 0, 0, 0,
          18)); m.cor(ETER, { emis: 1, contorno: 0 }); m.esfera(0, 0, 0, .13, .13, .13, 12);
    m.usa('dentro'); coroa(m, .40, .56, .07, 12, COB); m.cor(ETER, { emis: 1, contorno: 0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.esfera(cos(a) * .80, sin(a) * .80, 0, .035, .035, .065, 6); } return m; };
  // torreta: tripé, caldeira redonda com olho de vidro, cano duplo e chaminé
  Reg.modelo.mag_torreta = () => { const m = new Malha(); m.osso('gira', 'raiz', 0, .62, 0).osso('cabeca', 'gira', 0, .84, 0).osso('cano', 'cabeca', 0, .86,
        -.24).osso('valvula', 'cabeca', .3, .9, .02).osso('pressao', 'cabeca', 0, 1.02, .22); m.usa('raiz');
    for (let i = 0; i < 3; i++) m.em({ r: [0, i / 3 * TAU + PI, 0] }, () => { m.cor(FERR, { mat: 'metal' });
      m.capsula([0, .55, 0], [0, .3, -.32], .045, .04, 8); m.cor(LAT, { mat: 'metal' }); m.esfera(0, .3, -.32, .062, .062, .062, 10);
      m.cor(FERR, { mat: 'metal' }); m.capsula([0, .3, -.32], [0, .05, -.5], .04, .035, 8); m.cor(LATE, { mat: 'metal' });
      m.caixa(0, .03, -.52, .16, .06, .2, .025); }); m.cor(LATE, { mat: 'metal' }); m.torno([[.10, .46], [.16, .5], [.16, .58], [.12, .62]], 0, 0, 0, 16);
    m.usa('gira'); m.cor(LAT, { mat: 'metal' }); m.torno([[.12, .6], [.2, .63], [.2, .68], [.12, .7]], 0, 0, 0, 18); m.cor(FERR, { mat: 'metal' });
    for (const s of [-1, 1]) m.caixa(s * .27, .78, 0, .06, .26, .16, .02); m.usa('cabeca'); m.cor(COB, { mat: 'metal' });
    m.esfera(0, .88, .02, .25, .235, .27, 20); m.cor(LAT, { mat: 'metal' });
    m.em({ p: [0, .88, .02], r: [PI / 2, 0, 0] }, () => { m.torno([[.255, -.03], [.27, -.02], [.27, .02], [.255, .03]], 0, 0, 0, 22);
        m.torno([[.20, -.18], [.215, -.17], [.21, -.13], [.2, -.13]], 0, 0, 0, 20); }); m.cor(0x2a2440, { mat: 'metal' });
    m.em({ p: [0, .98, -.2], r: [PI / 2 - .35, 0, 0] }, () => m.torno([[0, -.03], [.095, -.03], [.105, 0], [.09, .03]], 0, 0, 0, 16));
    m.cor(ETER, { emis: 1, contorno: 0 });
    m.esfera(0, .988, -.218, .07, .07, .04, 14); m.cor(LATE, { mat: 'metal' }); m.cone(-.12, 1.06, .1, .055, .045, .2, 12);
    m.cone(-.12, 1.25, .1, .065, .07, .04, 12); m.usa('cano'); m.cor(FERR, { mat: 'metal' });
    for (const s of [-1, 1]) { m.em({ p: [s * .075, .82, -.2], r: [-PI / 2, 0, 0] },
          () => { m.torno([[.05, 0], [.055, .02], [.045, .06], [.045, .42], [.06, .44], [.06, .5], [.04, .5], [.03, .44]], 0, 0, 0, 12);
      m.cor(LAT, { mat: 'metal' }); m.torno([[.052, .18], [.058, .19], [.058, .22], [.052, .23]], 0, 0, 0, 12); m.cor(FERR, { mat: 'metal' }); }); }
      m.cor(LAT, { mat: 'metal' }); m.caixa(0, .82, -.28, .24, .13, .14, .03); m.usa('valvula'); m.cor(0xd8463a);
      m.em({ p: [.29, .9, .02], r: [0, 0, PI / 2] }, () => { m.torno([[.07, -.012], [.09, 0], [.07, .012]], 0, 0, 0, 16); m.caixa(0, 0, 0, .15, .015, .02);
      m.caixa(0, 0, 0, .02, .015, .15); });
    m.usa('pressao'); m.cor(0xf4ead0); m.em({ p: [0, 1.0, .235], r: [PI / 2 + .3, 0, 0] }, () => { m.cone(0, 0, 0, .075, .075, .02, 16);
        m.cor(LAT, { mat: 'metal' }); m.torno([[.075, -.01], [.09, 0], [.09, .03], [.075, .03]], 0, 0, 0, 16); }); return m; };

  // ---------- engenho ----------
  Reg.bicho.torreta_vapor = { nome: 'Torreta a vapor', modelo: 'mag_torreta', w: .42, h: 1.3, hp: 110, dano: 8, def: 8, vel: 0, time: 'aliado', peso: 0,
      som: 'vapor', invocado: 1, tMorte: .12, longe: 120, step: 0,
    ia(e, dt, G) { e.vida = (e.vida ?? 14) - dt; if (e.vida <= 0) return G.ents.mata(e, null); e.vx = e.vz = 0; G.ents.fisica(e, dt, false);
      e.busca = (e.busca || 0) - dt; if (e.busca <= 0 || !e.mirado || e.mirado.morto) { e.busca = .3;
        const L = inimigos(e, e.x, e.y + 1, e.z, 20).filter(q => G.world.livre(e.x, e.y + .95, e.z, ...meio(q)));
        L.sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z)); e.mirado = L[0] || null; }
      e.coice = Math.max(0, (e.coice || 0) - dt * 7); const t = e.mirado;
      if (!t) { e.gira = (e.gira ?? e.yaw) + dt * .8; e.cima = lerp(e.cima || 0, 0, dt * 3); return; } const m = meio(t),
        al = Math.atan2(-(m[0] - e.x), -(m[2] - e.z)); e.gira = (e.gira ?? e.yaw) + clamp(angDif(al, e.gira ?? e.yaw), -6 * dt, 6 * dt);
      e.cima = lerp(e.cima || 0, Math.atan2(m[1] - e.y - .85, hyp(m[0] - e.x, m[2] - e.z)), Math.min(1, dt * 9)); e.tiro = (e.tiro || .3) - dt;
      if (e.tiro <= 0 && abs(angDif(al, e.gira)) < .2) { e.tiro = sobre > 0 ? .14 : .3; e.lad = -(e.lad || 1); e.coice = 1; const f = frente(e.gira),
          r = lado(e.gira), c = cos(e.cima), p = [e.x + f[0] * .85 * c + r[0] * .075 * e.lad, e.y + .85 + sin(e.cima) * .8,
            e.z + f[2] * .85 * c + r[2] * .075 * e.lad], d = rumo(p, m); som('vapor', ...p, .5, e_(1.1, 1.4));
        solta('faisca', ...p, { dir: d, n: .7, cor: [1, .8, .4] }); halo(...p, 1.1, [1, .75, .35]);
        parte({ x: p[0], y: p[1], z: p[2], vx: d[0] * 2, vy: .8, vz: d[2] * 2, vida: .5, tam: .16, tam2: .6, cel: 'fumaca1', soma: 0, cor: [1, 1, 1],
              curva: 1, alfa: .7 });
        const a0 = atual; atual = Reg.magia.torreta_vapor;
        orbe({ de: e.dono || e, x: p[0], y: p[1], z: p[2], dir: d, vel: 46, elem: 'vapor', cor: [1, .72, .32], dano: e.dano, raio: .25, vida: 1,
              estilo: 'bala', quieto: 1, k: 1.2 }); atual = a0; } },
    anima(e, p, t) { const k = quica(clamp(e.idade / .4, 0, 1)), f = clamp((e.vida ?? 9) / .3, 0, 1); p.s('raiz', k * f, k * f, k * f);
      p.r('gira', 0, angDif(e.gira ?? e.yaw, e.yaw), 0).r('cabeca', e.cima || 0).t('cano', 0, 0, .14 * (e.coice || 0)).r('valvula', t * 3, 0, 0).t('cabeca',
          0, .008 * sin(t * 31), 0); },
    extra(e, R, cam, G) { if (R_() < .09) solta('vapor', e.x - .12, e.y + 1.3, e.z + .1, { n: .25, esc: .5 }); },
    morre(e) { solta('vapor', e.x, e.y + .7, e.z, { esc: 1.2, n: 2 }); solta('faisca', e.x, e.y + .8, e.z, { n: 2 }); som('vapor', e.x, e.y, e.z, 1, .7); } };
  const torretas = [];
  magia('torreta_vapor', { nome: 'Torreta a Vapor', elem: 'vapor', ramo: 'engenho', tipo: 'area', custo: 24, recarga: 16, tempo: .5, dano: 8, alc: 12,
        area: 1.2, desc: 'Monta uma torreta de latão que atira em quem se aproxima por catorze segundos. No máximo duas.',
    usa(G, q, a, p) { const c = [1, .78, .4], x = a.x, z = a.z, y = a.chao; circ(x, y + .06, z, { tipo: 'engenho', raio: 2.2, cor: c, dur: 1.8 });
      const e = G.ents.cria('torreta_vapor', x, y + .02, z, { yaw: q.yaw, dano: this.dano * p, dono: q, vida: 14, nivel: q.nivel || 1,
            time: q.time === 'jogador' ? 'aliado' : q.time }); if (!e) return false; e.hpMax = e.hp = 90 + 14 * (q.nivel || 1);
      for (let i = torretas.length - 1; i >= 0; i--) if (torretas[i].morto || torretas[i].fora) torretas.splice(i, 1); torretas.push(e);
      const minhas = torretas.filter(t => t.dono === q); if (minhas.length > 2) minhas[0].vida = 0;
      som('vapor', x, y, z, 1.1, .8); som('terra', x, y, z, .6, 1.3); solta('vapor', x, y + .3, z, { esc: 1.1, n: 1.6 });
      for (let i = 0; i < 18; i++) { const g = R_() * TAU;
        parte({ x, y: y + .4, z, vx: cos(g) * e_(1, 4), vy: e_(2, 5), vz: sin(g) * e_(1, 4), vida: e_(.4, .8), tam: e_(.05, .12), cor: [1, .8, .4],
              forca: 2.6, cel: 'faisca', estica: .05, grav: 11, nucleo: 1, curva: 4 }); } onda(x, y + .08, z, { raio: 2.6, cor: c }); treme(x, y, z, .2); }
      });

  // parábola que cai exatamente no alvo
  const arco = (o, a, t) => { const g = 20; return [(a[0] - o[0]) / t, (a[1] - o[1]) / t + g * t / 2, (a[2] - o[2]) / t]; };
  magia('bomba_eter', { nome: 'Bomba de Éter', elem: 'eter', ramo: 'engenho', tipo: 'area', custo: 16, recarga: 6, tempo: .26, dano: 46, alc: 26, area: 4.2,
        pose: 'golpe1', frente: false, desc: 'Uma granada de latão que suga o ar em volta e estoura em luz. Segure para ver o arco.',
    usa(G, q, a, p) { const c = [.45, .92, 1], m = mao(q), t = clamp(hyp(a.x - m[0], a.z - m[2]) / 17, .35, 1.3), v = arco(m, [a.x, a.chao + .2, a.z], t),
        l = hyp(...v), D = this.dano * p, me = this; som('vapor', ...m, .5, 1.5);
      lancaP({ de: q, p: m, d: un(v), vel: l, grav: 20, vida: t + .7, raio: .15, sem: R_() * 9, aoAcertar() {},
            desenha(P, dt) { solido('mag_bomba', X34.rx(X34.ry(X34.at(P.x, P.y, P.z), P.t * 7), P.t * 11)); halo(P.x, P.y, P.z, .9, c, .7);
            fita(P, P.x, P.y, P.z, [P.dx, P.dy, P.dz], .1, c, .22); luz(P.x, P.y, P.z, 5, c, 1); },
        aoFim(P) { const { x, y, z } = P; solo('mira', x, chao(x, z, y + .3), z, { raio: 4.2, cor: c, dur: .5, sai: .1, entra: .1, alt: 3, yaw: 0 });
          feitico(.46, (f, dt, k) => { solido('mag_bomba', X34.sc(X34.ry(X34.at(x, y + .12 + .5 * k, z), f.t * 22), 1 + .3 * k, 1 + .3 * k, 1 + .3 * k));
              halo(x, y + .3 + .4 * k, z, .8 + 1.6 * k, c, 1); luz(x, y + 1, z, 8, c, 1 + 2 * k);
              for (let i = quantos(90, dt); i > 0; i--) { const d = un([e_(-1, 1), e_(-.2, 1), e_(-1, 1)]), r = e_(2, 4);
                parte({ x: x + d[0] * r, y: y + d[1] * r, z: z + d[2] * r, vx: -d[0] * r * 3.4, vy: -d[1] * r * 3.4, vz: -d[2] * r * 3.4, vida: .28, tam: .12,
                      tam2: .02, cor: c, forca: 2.6, cel: 'faisca', estica: .05, nucleo: 1, curva: 3 }); }
              for (const e of inimigos(q, x, y, z, 5)) { const w = rumo([e.x, 0, e.z], [x, 0, z]);
                if (hyp(e.x - x, e.z - z) > .8) arrasta(e, w[0] * 5 * dt, 0, w[2] * 5 * dt); } },
                { fim() { const yy = y + .7; som('boom', x, y, z, .9, 1.4); som('eter', x, y, z, 1, .8); treme(x, y, z, .6); atual = me;
                explode(q, x, yy, z, 4.4, D, 'eter', { ky: 7, k: 6 }); atual = null; choque(x, yy, z, 7, .45, c); fulgor(x, yy, z, c, 1.25, { n: 1.4 });
                solta('eter', x, yy, z, { esc: 2.2, n: 1.6 });
                feitico(.4, (f, dt, k) => energia('esfera', 'orbe', pe(x, yy, z, f.t * 6, 4.2 * sai(k)), c, { k: (1 - k) * .55, sem: 2 }));
                solo('rachadura', x, chao(x, z, y + .4), z, { raio: 3, cor: c, dur: 4, sai: 1.5, entra: .03, esfria: 2.4 });
                for (let i = 0; i < 26; i++) { const g = R_() * TAU, v = e_(3, 9);
                  parte({ x, y: yy, z, vx: cos(g) * v, vy: e_(3, 9), vz: sin(g) * v, vida: e_(.6, 1.3), tam: e_(.14, .36), cor: c, forca: 2, cel: 'cristal',
                        soma: .3, grav: 14, vgiro: e_(-8, 8), colide: 1 }); } } }); } }); },
    mostra(G, P, a, C, dt) { const m = mao(P), t = clamp(hyp(a.x - m[0], a.z - m[2]) / 17, .35, 1.3), v = arco(m, [a.x, a.chao + .2, a.z], t),
        c = [.45, .92, 1]; if (!C.marca) C.marca = solo('mira', a.x, a.chao, a.z, { cor: c, raio: 4.2, dur: 1e9, sai: .2, alt: 3, yaw: 0 }); C.marca.x = a.x;
      C.marca.y = a.chao; C.marca.z = a.z; for (let i = 1; i < 16; i++) { const k = ((i + tempo * 5) % 16) / 16 * t;
        halo(m[0] + v[0] * k, m[1] + v[1] * k - 10 * k * k, m[2] + v[2] * k, .24, c, .95); } } });

  magia('automato_aliado', { nome: 'Autômato Aliado', elem: 'vapor', ramo: 'engenho', tipo: 'invoca', custo: 34, recarga: 30, tempo: .8, dano: 15, alc: 12,
        pose: 'invoca', frente: false, desc: 'Chama do céu um autômato de latão que luta ao seu lado por vinte e cinco segundos.',
    usa(G, q, a, p) { if (typeof Invoca === 'undefined' || !Invoca.chama) return false; const f = dirDe(q), x = q.x + f[0] * 3, z = q.z + f[2] * 3,
        y = chao(x, z, q.y + 1), c = [1, .74, .36]; circ(x, y + .06, z, { tipo: 'engenho', raio: 3, cor: c, dur: 2 }); som('vapor', x, y, z, 1, .6);
      feitico(.55, (F, dt, k) => { const h = 26 * (1 - k * k); halo(x, y + h + 1, z, 4, c, 1); luz(x, y + h, z, 14, c, 1.6);
          for (let i = quantos(80, dt); i > 0; i--) parte({ x: x + e_(-.5, .5), y: y + h + e_(0, 3), z: z + e_(-.5, .5), vx: e_(-1, 1), vy: 4, vz: e_(-1, 1),
                vida: e_(.4, 1), tam: .5, tam2: 1.7, cel: 'fumaca' + (R_() * 4 | 0), soma: 0, cor: [1, .98, .95], curva: 1, alfa: .8 }); },
        { fim() { const e = Invoca.chama('automato', q, { x, y, z, vida: 25, nome: 'Autômato aliado', casca: null, poder: p * 1.1, quieto: 1, extra: 1 });
            som('terra', x, y, z, 1.2, .7); som('vapor', x, y, z, 1.2, .8); treme(x, y, z, .7); onda(x, y + .1, z, { raio: 6, cor: c });
            choque(x, y + .6, z, 5, .35, c); solo('rachadura', x, y, z, { raio: 2.8, cor: c, dur: 5, sai: 2, entra: .03, esfria: 2 });
            solta('poeira', x, y, z, { esc: 2, n: 2 }); solta('vapor', x, y + .5, z, { esc: 1.8, n: 2.5 });
            explode(q, x, y + .5, z, 3, 20 * p, 'terra', { ky: 7 }); if (e) e.gira = 0; } }); } });

  let halosE = null;
  magia('sobrecarga', { nome: 'Sobrecarga', lema: 'SUPREMA DO ENGENHO', elem: 'raio', ramo: 'engenho', tipo: 'suprema', custo: 50, recarga: 85, tempo: 1.05,
        dano: 15, alc: 24, frente: false, cena: 2.6, cam: { dist: 3.4, alto: 1, fov: 9, inclina: 0 },
        desc: 'Engrenagens de éter giram às suas costas por doze segundos: magias recarregam três vezes mais rápido, custam metade e quatro olhos de latão fuzilam quem chegar perto.',
    usa(G, q, a, p) { const c = ETER, am = [1, .82, .38], dur = 12, D = this.dano * p, me = this, jog = ehJog(q);
      if (jog) { sobre = dur; for (const [k, r] of rec) if (def(k) && def(k).tipo !== 'suprema') r.t = 0; } if (halosE) halosE.t = halosE.dur;
      som('raio', q.x, q.y, q.z, 1.3, .5); som('vapor', q.x, q.y, q.z, 1.4, .6); G.treme(.7); choque(q.x, q.y + 1.1, q.z, 8, .5, [.15, .5, .48]);
      onda(q.x, q.y + .1, q.z, { raio: 10, cor: [.16, .6, .56] });
      circ(q.x, q.y + .06, q.z, { tipo: 'engenho', raio: 3, cor: am, dur: dur, segue: q, vel: 2.2, forca: .8 });
      if (temFx()) Fx.coluna(q.x, q.y, q.z, { raio: .9, alt: 12, cor: [.18, .55, .52], dur: 1 });
      for (let i = 0; i < 8; i++) { const g = i / 8 * TAU;
        raioFx(q.x, q.y + 1.2, q.z, q.x + cos(g) * 5, q.y + .1, q.z + sin(g) * 5, { cor: c, larg: .1, dur: .35, galhos: 3 }); }
      explode(q, q.x, q.y + 1, q.z, 6, D * 2, 'raio', { k: 9, ky: 5 }); efeito(q, 'agilidade', dur, .15); const pose = { zera: 0 }; let raios = .6;
      const O = [0, 1, 2, 3].map(i => ({ i, z: .4 + i * .12, x: q.x, y: q.y + 2, zz: q.z, f: 0 }));
      halosE = feitico(dur, (f, dt) => { if (q.morto) { f.t = 99; return; } const k = quica(clamp(f.t / .5, 0, 1)) * sm(0, .5, dur - f.t),
            b = frente(q.corpoYaw ?? q.yaw), r = lado(q.corpoYaw ?? q.yaw), y = q.y - (q.lift || 0), yaw = q.corpoYaw ?? q.yaw;
          const gr = (dx, dy, dz, s, v, fa) => { const M = X34.rz(X34.ry(X34.at(q.x + r[0] * dx - b[0] * dz, y + dy, q.z + r[2] * dx - b[2] * dz), yaw),
                f.t * v + fa);
            solido('mag_engrenagem', X34.sc(M, s * k, s * k, s * k), { dentro: -f.t * v * 2.4 }); };
            { const M = X34.rz(X34.ry(X34.at(q.x - b[0] * .55, y + 1.55, q.z - b[2] * .55), yaw), f.t * .7), s = 1.46 * k;
            solido('mag_aureola', X34.sc(M, s, s, s)); }
          // as engrenagens rodam presas por fora do aro, na proporção dos dentes, e deixam o corpo livre no meio
          for (const [a, s] of [[PI / 2, .44], [.80, .33], [PI - .80, .33], [-.10, .38], [PI + .10, .38]]) { const R1 = 1.40 + s;
            gr(cos(a) * R1, 1.55 + sin(a) * R1, .60, s, -.7 * 1.46 / s, a); } luz(q.x, y + 1.6, q.z, 9, c, .7 * k);
          for (const o of O) { const g = f.t * 1.6 + o.i / 4 * TAU, X = q.x + cos(g) * 1.9, Y = y + 2.1 + .25 * sin(f.t * 3 + o.i), Z = q.z + sin(g) * 1.9;
            o.x += (X - o.x) * Math.min(1, dt * 14); o.y += (Y - o.y) * Math.min(1, dt * 14); o.zz += (Z - o.zz) * Math.min(1, dt * 14);
            o.f = Math.max(0, o.f - dt * 5); energia('esfera', 'orbe', pe(o.x, o.y, o.zz, f.t * 3, (.17 + .06 * o.f) * k), c, { sem: o.i });
            solido('mag_engrenagem', X34.sc(X34.rz(X34.ry(X34.at(o.x, o.y, o.zz), -g), f.t * 5), .26 * k, .26 * k, .26 * k), { dentro: 0 });
            halo(o.x, o.y, o.zz, .42 + o.f * .7, c, .6);
            o.z -= dt; if (o.z <= 0 && f.t < dur - .4) { o.z = .5; const L = inimigos(q, q.x, q.y + 1, q.z, 17), e = L.length && L[R_() * L.length | 0];
              if (e) { const m = meio(e); o.f = 1; if (temFx()) Fx.feixe(o.x, o.y, o.zz, ...m, { cor: c, larg: .16, dur: .18 });
                solta('raio', ...m, { cor: c, esc: .7 }); som('raio', o.x, o.y, o.zz, .5, 1.7); atual = me; fere(q, e, D, 'raio', { k: 1 }); atual = null; } }
            }
          raios -= dt; if (raios <= 0) { raios = e_(.2, .5); const g = R_() * TAU, l = e_(1, 2.2), x = q.x + cos(g) * l, z = q.z + sin(g) * l;
            raioFx(q.x - b[0] * .6, y + 1.4, q.z - b[2] * .6, x, chao(x, z, y + 1), z, { cor: c, larg: .05, dur: .16, galhos: 2 }); }
          if (jog && G.cam3) casca(q, c, .16 * k, 2, .0); },
            { fim() { if (jog) sobre = 0; halosE = null; solta('vapor', q.x, q.y + 1.2, q.z, { esc: 1.6, n: 2 }); som('vapor', q.x, q.y, q.z, 1, .6); } }); }
          });

  // =====================================================================================================================
  // 5. ÍCONES: moldura de cantos cortados na cor do elemento e um símbolo claro. Unidade: quadro de 100×100 com origem no centro
  // =====================================================================================================================
  const SIMB = {}, ICO = new Map();
  { const P = (g, L, fecha = true) => { g.beginPath();
      L.forEach((p, i) => p.length === 2 ? (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])) : p.length === 4 ? g.quadraticCurveTo(...p) :
          g.bezierCurveTo(...p)); if (fecha) g.closePath(); }, F = (g, L) => { P(g, L); g.fill(); }, arco = (g, x, y, r, a = 0, b = TAU) => { g.beginPath();
      g.arc(x, y, r, a, b); };
    const som2 = g => { g.fillStyle = g.S.sombra; }, clara = g => { g.fillStyle = g.S.clara; }, linha = (g, w, c) => { g.lineWidth = w;
      g.strokeStyle = c || g.S.clara; g.stroke(); }, em = (g, x, y, r, s, fn) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); fn(); g.restore();
      };
    const chama = g => F(g, [[0, 26], [-24, 26, -22, 2, -11, -8], [-11, 2, -6, 3, -5, 2], [-10, -14, 2, -20, 2, -34], [6, -18, 20, -14, 19, 6],
          [20, 22, 10, 26, 0, 26]]), raio = g => F(g, [[7, -34], [-17, 5], [-3, 5], [-9, 34], [18, -8], [3, -8], [14, -34]]);
    const estrela4 = (g, r) => F(g, [[0, -r], [r * .13, -r * .13, r, 0], [r * .13, r * .13, 0, r], [-r * .13, r * .13, -r, 0], [-r * .13, -r * .13, 0, -r]]),
      espada = g => { F(g, [[0, -34], [5, -26], [4.4, 12], [-4.4, 12], [-5, -26]]); F(g, [[-13, 11], [13, 11], [11, 17], [-11, 17]]);
      F(g, [[-2.6, 17], [2.6, 17], [2.6, 29], [-2.6, 29]]); arco(g, 0, 32, 4); g.fill(); som2(g); F(g, [[0, -34], [5, -26], [4.4, 12], [0, 12]]); clara(g); };
    const engr = (g, r, n = 8) => { g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i - .5) / (n * 4) * TAU, q = i % 4 < 2 ? r : r * .78;
        g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); g.fill(); }, fura = (g, fn) => { g.save(); g.globalCompositeOperation = 'destination-out'; fn();
      g.restore(); };
    SIMB.lanca_ignea = g => { em(g, 0, 0, PI / 4, 1,
          () => { F(g, [[0, -42], [9, -20], [13, 0], [9, 16], [13, 40], [4, 26], [0, 42], [-4, 26], [-13, 40], [-9, 16], [-13, 0], [-9, -20]]); som2(g);
          F(g, [[0, -42], [9, -20], [13, 0], [9, 16], [13, 40], [4, 26], [0, 42]]); g.fillStyle = '#fff';
          F(g, [[0, -30], [4, -12], [3, 10], [0, 20], [-3, 10], [-4, -12]]); }); };
    SIMB.estilhaco_glacial = g => { for (const [x, y, s] of [[-15, -19, .74], [19, 15, .74], [0, 0, 1.12]]) em(g, x, y, PI / 4, s,
          () => { clara(g); F(g, [[0, -36], [9, -10], [7, 24], [0, 34], [-7, 24], [-9, -10]]); som2(g); F(g, [[0, -36], [9, -10], [7, 24], [0, 34], [2, -8]]);
          g.fillStyle = '#fff'; F(g, [[0, -36], [2, -8], [-9, -10]]); }); };
    SIMB.corrente_raios = g => { P(g, [[-36, 24], [-20, 2], [-14, 14], [2, -12], [8, 2], [20, -20], [24, -10], [36, -30]], false); g.lineJoin = 'miter';
      linha(g, 13, g.S.sombra); linha(g, 7.5); linha(g, 2.6, '#fff'); for (const [x, y, r] of [[-36, 24, 9], [2, -12, 7], [36, -30, 9]]) { clara(g);
        arco(g, x, y, r); g.fill(); g.fillStyle = '#fff'; arco(g, x, y, r * .5); g.fill(); } };
    SIMB.muralha_chamas = g => { em(g, -24, 6, 0, .72, () => { som2(g); chama(g); }); em(g, 24, 6, 0, .72, () => { som2(g); chama(g); });
      em(g, 0, -4, 0, 1.12, () => { clara(g); chama(g); }); g.fillStyle = '#fff'; em(g, 1, 9, 0, .52, () => chama(g)); clara(g);
      F(g, [[-40, 27], [40, 27], [36, 35], [-36, 35]]); };
    SIMB.prisao_gelo = g => { const c = (x, h, w, t) => { clara(g);
        F(g, [[x - w, 32], [x - w * .9 + t, -h + 14], [x + t * 1.5, -h], [x + w * .9 + t, -h + 14], [x + w, 32]]); som2(g);
        F(g, [[x + 1, 32], [x + t, -h + 18], [x + t * 1.5, -h], [x + w * .9 + t, -h + 14], [x + w, 32]]); }; c(-22, 14, 9, -7); c(22, 18, 9, 7);
      c(0, 38, 13, 0); g.fillStyle = '#fff'; F(g, [[-13, 32], [-11.7, -24], [0, -38], [-2, -18], [-5, 32]]); clara(g);
      F(g, [[-38, 30], [38, 30], [30, 38], [-30, 38]]); };
    SIMB.esfera_sombria = g => { clara(g); for (let i = 0; i < 3; i++) em(g, 0, 0, i / 3 * TAU, 1,
          () => F(g, [[0, -40], [34, -34, 34, -4], [24, -26, 2, -26], [-6, -30, 0, -40]])); g.fillStyle = '#0a0418'; arco(g, 0, 0, 22); g.fill();
      arco(g, 0, 0, 22); linha(g, 3.4); g.fillStyle = '#fff'; arco(g, -8, -9, 4); g.fill(); };
    SIMB.cura_luz = g => { for (let i = 0; i < 8; i++) em(g, 0, 0, i / 8 * TAU, 1,
          () => { i & 1 ? som2(g) : clara(g); F(g, [[0, -14], [11, -26, 0, -42], [-11, -26, 0, -14]]); }); clara(g); arco(g, 0, 0, 18); g.fill();
      g.fillStyle = g.S.fundo; F(g, [[-4, -12], [4, -12], [4, -4], [12, -4], [12, 4], [4, 4], [4, 12], [-4, 12], [-4, 4], [-12, 4], [-12, -4], [-4, -4]]); };
    SIMB.barreira_luz = g => { const hx = (x, y, r) => { g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(x + cos(i / 6 * TAU + PI / 6) * r, y + sin(i / 6 * TAU + PI / 6) * r); g.closePath(); }; g.globalAlpha = .4;
      hx(0, 0, 39); clara(g); g.fill(); g.globalAlpha = 1; hx(0, 0, 39); linha(g, 5);
      for (let i = 0; i < 6; i++) { hx(cos(i / 6 * TAU) * 19.5, sin(i / 6 * TAU) * 19.5, 10.4); linha(g, 2.6, g.S.sombra); } hx(0, 0, 11.4);
      g.fillStyle = '#fff'; g.fill(); };
    SIMB.espinhos_terra = g => { const c = (x, h, w, t) => { clara(g); F(g, [[x - w, 28], [x + t, -h], [x + w, 28]]); som2(g);
        F(g, [[x + w * .1, 28], [x + t, -h], [x + w, 28]]); }; c(-24, 8, 11, -6); c(25, 14, 11, 7); c(0, 40, 15, 2); clara(g);
      P(g, [[-42, 30], [-24, 27], [-12, 33], [4, 28], [18, 34], [42, 29], [36, 40], [-36, 40]]); g.fill(); };
    SIMB.meteoro = g => { for (const [t, w, l] of [[-15, 7, 50], [15, 7, 46], [0, 15, 64]]) em(g, -10, 12, PI / 4, 1,
          () => { t ? som2(g) : clara(g); F(g, [[t - w, 0], [t - w * .8, -l * .5, t + 4, -l], [t + w * .8, -l * .5, t + w, 0]]); }); clara(g);
      arco(g, -11, 13, 21); g.fill(); g.fillStyle = '#3a1826'; arco(g, -11, 13, 16); g.fill(); g.fillStyle = '#ffb648';
      for (const [x, y, r] of [[-17, 8, 4], [-6, 19, 3.4], [-4, 6, 2.4], [-17, 21, 2.4]]) { arco(g, x, y, r); g.fill(); } };
    SIMB.tempestade = g => { som2(g); for (const [x, y, r] of [[-20, -14, 15], [20, -14, 15], [0, -22, 19], [-34, -8, 8], [34, -8, 8]]) { arco(g, x, y, r);
        g.fill(); } F(g, [[-40, -10], [40, -10], [34, 0], [-34, 0]]); clara(g); em(g, 0, 14, 0, .82, () => raio(g)); em(g, -25, 14, 0, .42, () => raio(g));
      em(g, 26, 14, 0, .42, () => raio(g)); g.fillStyle = '#fff'; em(g, 0, 14, 0, .42, () => raio(g)); };
    SIMB.buraco_negro = g => { em(g, 0, 0, -.42, 1, () => { g.save(); g.scale(1, .34); arco(g, 0, 0, 38); linha(g, 14, g.S.sombra); g.restore(); clara(g);
          arco(g, 0, 0, 23); g.fill(); g.fillStyle = '#05020c'; arco(g, 0, 0, 18.5); g.fill(); g.save(); g.scale(1, .34); arco(g, 0, 0, 38, .0, PI);
          linha(g, 13); arco(g, 0, 0, 38, .1, PI - .1); linha(g, 5, '#fff'); g.restore(); }); };
    SIMB.lamina_vento = g => { const c = () => F(g, [[-34, 20], [-22, -32, 30, -34], [6, -20, -6, 6], [-14, 14, -34, 20]]); som2(g); em(g, 8, 14, 0, .95, c);
      clara(g); em(g, -2, -2, 0, 1, c); P(g, [[-14, 34], [12, 30, 34, 4]], false); linha(g, 4); };
    SIMB.mil_laminas = g => { for (const [a, s] of [[-.95, .72], [.95, .72], [-.48, .88], [.48, .88], [0, 1.04]]) em(g, sin(a) * 12, 10 - cos(a) * 8, a, s,
          () => { clara(g); espada(g); }); };
    SIMB.grito_guerra = g => { em(g, -8, 4, -.35, 1, () => { clara(g); F(g, [[-30, -5], [2, -8, 16, -24], [22, 0, 16, 24], [2, 8, -30, 5]]); som2(g);
          F(g, [[-30, 0], [2, 0, 18, 6], [18, 16, 16, 24], [2, 8, -30, 5]]); clara(g); F(g, [[-36, -8], [-28, -8], [-28, 8], [-36, 8]]); });
      for (const [r, w] of [[24, 5], [35, 4.4], [46, 3.6]]) { arco(g, -4, 2, r, -.85, .25); linha(g, w); } };
    SIMB.corte_dimensional = g => { em(g, 0, 0, PI / 4, 1, () => { clara(g); F(g, [[0, -46], [17, 0, 0, 46], [-17, 0, 0, -46]]); g.fillStyle = '#12062c';
          F(g, [[0, -34], [10, 0, 0, 34], [-10, 0, 0, -34]]); g.fillStyle = '#fff';
          for (const [x, y, r] of [[0, -14, 1.8], [3, 2, 1.4], [-3, 10, 1.6], [1, 20, 1.2]]) { arco(g, x, y, r); g.fill(); } });
      P(g, [[-34, -26], [34, 28]], false); linha(g, 3); P(g, [[-40, 6], [10, 34]], false); linha(g, 2, g.S.sombra); P(g, [[-6, -36], [38, -4]], false);
      linha(g, 2, g.S.sombra); };
    SIMB.passo_vento = g => { em(g, 4, 2, .12, 1.06,
          () => { clara(g); F(g, [[2, -36], [20, -36], [19, -6], [22, 4, 38, 8], [44, 12, 42, 22], [4, 22], [2, 6, 2, -36]]); som2(g);
          F(g, [[0, 24], [43, 24], [42, 30], [0, 30]]); F(g, [[2, -36], [20, -36], [19.6, -28], [2, -28]]);
          for (const [y, l, w] of [[-20, 40, 8], [-9, 33, 7], [1, 24, 6]]) { clara(g);
            F(g, [[6, y - w * .6], [-l * .5, y - w * 1.5, -l, y - w * 1.1], [-l * .5, y + w * .5, 6, y + w * .7]]); } });
      P(g, [[-42, 26], [-10, 30]], false); linha(g, 4, g.S.sombra); P(g, [[-34, 37], [-2, 39]], false); linha(g, 3.2, g.S.sombra); };
    SIMB.chuva_flechas = g => { for (const [x, y, s] of [[-22, -8, .84], [22, -4, .84], [0, 8, 1.06]]) em(g, x, y, .22, s,
          () => { x ? som2(g) : clara(g); F(g, [[0, 32], [-9, 14], [-2.4, 17], [-2.4, -26], [2.4, -26], [2.4, 17], [9, 14]]);
          F(g, [[0, -20], [-8, -28], [-8, -38], [0, -30], [8, -38], [8, -28]]); }); };
    SIMB.marca_cacador = g => { arco(g, 0, 0, 30); linha(g, 5); arco(g, 0, 0, 17); linha(g, 3, g.S.sombra); clara(g);
      for (let i = 0; i < 4; i++) em(g, 0, 0, i / 4 * TAU, 1, () => F(g, [[-5, -44], [5, -44], [0, -18]])); g.fillStyle = '#ff5a5a'; arco(g, 0, 0, 7);
      g.fill(); g.fillStyle = '#fff'; arco(g, 0, 0, 3); g.fill(); };
    SIMB.passo_sombrio = g => { som2(g); g.beginPath(); g.arc(-4, 0, 38, .9, TAU - .9); g.arc(10, 0, 32, TAU - 1.1, 1.1, true); g.closePath(); g.fill();
      em(g, 8, 0, .62, 1.05, () => { clara(g); F(g, [[0, -38], [7, -22], [5, 6], [-5, 6], [-7, -22]]); F(g, [[-15, 6], [15, 6], [10, 13], [-10, 13]]);
          F(g, [[-3, 13], [3, 13], [3, 30], [-3, 30]]); g.fillStyle = '#fff'; F(g, [[0, -38], [0, 6], [-5, 6], [-7, -22]]); }); };
    SIMB.salva_astral = g => { for (const [x, y, r, a, l] of [[20, -18, 17, -.7, 40], [-8, -28, 10, -.95, 26], [30, 12, 10, -.42, 32]]) {
          em(g, x, y, a, 1, () => { som2(g); F(g, [[0, -r * .4], [-l * .6, -2, -l * 1.3, 0], [-l * .6, 2, 0, r * .4]]); }); clara(g);
        em(g, x, y, .2, 1, () => estrela4(g, r)); } clara(g); arco(g, -24, 24, 13); linha(g, 3.4); arco(g, -24, 24, 7); linha(g, 2); };
    SIMB.torreta_vapor = g => { clara(g); F(g, [[-4, 6], [4, 6], [24, 38], [15, 38], [0, 17], [-15, 38], [-24, 38]]); arco(g, -4, -8, 19); g.fill();
      F(g, [[2, -16], [40, -20], [40, -9], [4, -3]]); som2(g); F(g, [[4, -10], [40, -14], [40, -9], [4, -3]]);
      F(g, [[-14, -40], [-4, -40], [-5, -24], [-13, -24]]); g.fillStyle = '#7ff6ee'; arco(g, -4, -8, 8); g.fill(); g.fillStyle = '#fff'; arco(g, -6, -10, 3);
      g.fill(); };
    SIMB.bomba_eter = g => { clara(g); arco(g, -3, 8, 27); g.fill(); g.fillStyle = '#7ff6ee'; arco(g, -3, 8, 17); g.fill(); g.fillStyle = g.S.fundo;
      F(g, [[-30, 5], [24, 5], [24, 11], [-30, 11]]); clara(g); em(g, 12, -16, .7, 1, () => F(g, [[-8, -8], [8, -8], [8, 4], [-8, 4]]));
      P(g, [[18, -22], [24, -36, 34, -30]], false); linha(g, 4); g.fillStyle = '#ffb04a'; em(g, 36, -30, .4, 1, () => estrela4(g, 11)); };
    SIMB.automato_aliado = g => { clara(g); F(g, [[-26, -16], [-20, -28, 0, -29], [20, -28, 26, -16], [28, 18], [18, 32], [-18, 32], [-28, 18]]); som2(g);
      F(g, [[-20, 14], [20, 14], [15, 27], [-15, 27]]); g.fillStyle = g.S.fundo;
      for (let i = -2; i < 3; i++) F(g, [[i * 6 - 1.4, 16], [i * 6 + 1.4, 16], [i * 6 + 1.4, 25], [i * 6 - 1.4, 25]]); arco(g, -11, -4, 9); g.fill();
      arco(g, 11, -4, 9); g.fill(); g.fillStyle = '#7ff6ee'; arco(g, -11, -4, 6); g.fill(); arco(g, 11, -4, 6); g.fill(); clara(g);
      F(g, [[-3, -29], [3, -29], [2, -40], [-2, -40]]); arco(g, 0, -42, 5); g.fill(); F(g, [[-36, -4], [-29, -6], [-29, 10], [-36, 8]]);
      F(g, [[36, -4], [29, -6], [29, 10], [36, 8]]); };
    SIMB.sobrecarga = g => { som2(g); engr(g, 40, 10); clara(g); arco(g, 0, 0, 25); g.fill(); g.fillStyle = g.S.fundo; arco(g, 0, 0, 21); g.fill();
      g.fillStyle = '#fff'; em(g, 0, 0, 0, .92, () => raio(g)); };
    // pacto
    SIMB.lobo_lunar = g => { som2(g); arco(g, 0, -4, 38); g.fill(); g.fillStyle = g.S.clara;
      F(g, [[-26, -38], [-8, -20], [8, -20], [26, -38], [27, -8], [36, 6], [22, 12], [14, 30], [0, 40], [-14, 30], [-22, 12], [-36, 6], [-27, -8]]);
      g.fillStyle = g.S.fundo; F(g, [[-20, -2], [-6, 6], [-9, 9], [-19, 4]]); F(g, [[20, -2], [6, 6], [9, 9], [19, 4]]); F(g, [[-6, 26], [6, 26], [0, 33]]);
      g.fillStyle = '#fff'; F(g, [[0, -18], [5, -8], [0, 0], [-5, -8]]); };
    SIMB.golem_runico = g => { clara(g); F(g, [[-18, -38], [18, -38], [23, -14], [14, -4], [-14, -4], [-23, -14]]);
      F(g, [[-38, -8], [-20, -2], [-17, 14], [-30, 24], [-42, 12]]); F(g, [[38, -8], [20, -2], [17, 14], [30, 24], [42, 12]]); som2(g);
      F(g, [[-15, 0], [15, 0], [18, 28], [8, 40], [-8, 40], [-18, 28]]); g.fillStyle = '#7ff6ee'; F(g, [[-14, -22], [-4, -20], [-5, -15], [-13, -16]]);
      F(g, [[14, -22], [4, -20], [5, -15], [13, -16]]); F(g, [[0, 7], [8, 18], [0, 30], [-8, 18]]); };
    SIMB.fenix = g => { for (const s of [-1, 1]) em(g, 0, 0, 0, 1,
          () => { g.scale(s, 1); clara(g); F(g, [[2, 0], [10, -22, 40, -36], [36, -20, 42, -16], [32, -8, 36, 0], [24, 2, 24, 10], [12, 12, 2, 14]]); som2(g);
          F(g, [[4, 6], [14, -6, 32, -18], [26, 0, 24, 10], [12, 12, 4, 12]]); }); clara(g);
      F(g, [[0, -30], [9, -22, 5, -8], [8, 8, 4, 18], [14, 30, 10, 42], [2, 34, 0, 26], [-2, 34, -10, 42], [-14, 30, -4, 18], [-8, 8, -5, -8],
            [-9, -22, 0, -30]]); g.fillStyle = '#fff'; F(g, [[0, -42], [5, -32], [0, -26], [-5, -32]]); };
    SIMB.serpente_mare = g => { g.lineCap = 'round'; P(g, [[-30, 32], [34, 40, 26, 14], [16, -6, -14, 2], [-34, -4, -14, -20]], false);
      linha(g, 15, g.S.sombra); P(g, [[-30, 32], [34, 40, 26, 14], [16, -6, -14, 2], [-34, -4, -14, -20]], false); linha(g, 9.5); clara(g);
      F(g, [[-20, -28], [-4, -42, 14, -36], [34, -28, 38, -16], [20, -10, 4, -10], [-16, -8, -20, -28]]);
      F(g, [[-12, -34], [-24, -44, -34, -40], [-26, -30, -14, -26]]); g.fillStyle = g.S.fundo; arco(g, 12, -26, 4); g.fill(); g.lineCap = 'butt'; };
    SIMB.cavaleiro_espectral = g => { clara(g); F(g, [[-22, 0], [-24, -34, 0, -36], [24, -34, 22, 0], [20, 26], [6, 36], [-6, 36], [-20, 26]]); som2(g);
      F(g, [[0, -36], [24, -34, 22, 0], [20, 26], [6, 36], [0, 36]]); g.fillStyle = g.S.fundo;
      F(g, [[-17, -6], [17, -6], [15, 3], [3, 3], [3, 26], [-3, 26], [-3, 3], [-15, 3]]); g.fillStyle = '#7ff6ee';
      F(g, [[-13, -4], [-4, -4], [-4, 1], [-12, 1]]); F(g, [[13, -4], [4, -4], [4, 1], [12, 1]]); clara(g);
      F(g, [[-2, -34], [-6, -48, 18, -46], [42, -42, 40, -14], [30, -30, 4, -32]]); };
    SIMB.dragao_ancestral = g => { clara(g); F(g, [[-40, 16], [-30, 2], [-12, -4], [-4, -18], [-22, -42], [6, -28], [14, -44], [20, -24], [36, -26],
            [28, -10], [40, 2], [28, 8], [30, 24], [14, 38], [10, 22], [-6, 24], [-26, 28], [-36, 24]]); som2(g);
      F(g, [[-26, 28], [-10, 14], [10, 12], [24, -2], [28, 8], [30, 24], [14, 38], [10, 22], [-6, 24]]); g.fillStyle = g.S.fundo;
      F(g, [[-6, 0], [8, -8], [6, 2], [-2, 4]]); g.fillStyle = '#fff'; arco(g, 3, -2, 1.9); g.fill(); g.fillStyle = g.S.fundo; arco(g, -33, 14, 2); g.fill();
      };
    SIMB._pacto = g => { clara(g); F(g, [[-22, -38], [22, -38], [28, -30], [28, 30], [22, 38], [-22, 38], [-28, 30], [-28, -30]]); g.fillStyle = g.S.fundo;
      F(g, [[-19, -32], [19, -32], [22, -28], [22, 28], [19, 32], [-19, 32], [-22, 28], [-22, -28]]); clara(g); em(g, 0, 0, 0, 1, () => estrela4(g, 19));
      arco(g, 0, 0, 13); linha(g, 2.4, g.S.sombra); };
    SIMB._ = g => { clara(g); estrela4(g, 36); g.fillStyle = '#fff'; estrela4(g, 16); };
  }
  function pintaIcone(g, tam, chave) {
    const d = def(chave) || {}, c = corE(d.elem || 'eter'), sup = d.tipo === 'suprema', S = tam / 100,
      h = (k, w = 0) => `rgb(${c.map(v => Math.round(clamp(v * k + w, 0, 1) * 255)).join()})`; g.save(); g.scale(S, S); g.translate(50, 50);
    g.lineJoin = 'round'; const q = 13, L = r => { const a = r, b = r - q * r / 48; g.beginPath();
      [[-b, -a], [b, -a], [a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b]].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); };
    L(48); let f = g.createLinearGradient(0, -50, 0, 50); f.addColorStop(0, h(.30, .06));
    f.addColorStop(1, `rgb(${[c[0] * .10 + .03, c[1] * .08 + .03, c[2] * .12 + .11].map(v => Math.round(v * 255)).join()})`); g.fillStyle = f; g.fill();
    g.save(); L(48); g.clip(); f = g.createRadialGradient(0, 4, 2, 0, 4, 52); f.addColorStop(0, h(.95, .12)); f.addColorStop(.5, h(.5, .04));
    f.addColorStop(1, 'rgba(8,8,30,0)');
    g.globalAlpha = .8; g.fillStyle = f; g.fillRect(-50, -50, 100, 100); g.globalAlpha = .16; g.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) { g.save(); g.rotate(i / 14 * TAU + .2); g.beginPath(); g.moveTo(-1.6 - (i % 3), -70); g.lineTo(1.6 + (i % 3), -70);
      g.lineTo(0, -18); g.fill(); g.restore(); } g.globalAlpha = 1; g.restore();
    // o símbolo é pintado à parte, para receber brilho e contorno escuro por inteiro
    const N = Math.max(8, Math.round(tam)), cv = document.createElement('canvas'); cv.width = cv.height = N; const s = cv.getContext('2d');
    s.scale(N / 100, N / 100); s.translate(50, 50); s.scale(.80, .80); s.lineJoin = 'round'; const cl = s.createLinearGradient(0, -44, 0, 44);
    cl.addColorStop(0, '#ffffff'); cl.addColorStop(.55, h(.38, .62)); cl.addColorStop(1, h(.7, .3)); const so = s.createLinearGradient(0, -44, 0, 44);
    so.addColorStop(0, h(.62, .28)); so.addColorStop(1, h(.72, .04));
    s.S = { clara: cl, sombra: so, fundo: `rgb(${[c[0] * .16 + .04, c[1] * .12 + .03, c[2] * .16 + .14].map(v => Math.round(v * 255)).join()})` };
    s.fillStyle = cl; (d.simb || SIMB[d.chave] || (d.pacto ? SIMB._pacto : SIMB._))(s); g.shadowColor = 'rgba(6,5,24,.9)'; g.shadowBlur = 5 * S;
    g.shadowOffsetY = 2 * S; g.drawImage(cv, -50, -50, 100, 100); g.shadowColor = h(1, .1); g.shadowBlur = 9 * S; g.shadowOffsetY = 0; g.globalAlpha = .75;
    g.globalCompositeOperation = 'destination-over'; g.globalCompositeOperation = 'source-over'; g.drawImage(cv, -50, -50, 100, 100);
    g.globalAlpha = 1; g.shadowBlur = 0; g.shadowColor = 'transparent'; L(46.5); g.lineWidth = 6; g.strokeStyle = 'rgba(8,8,30,.9)'; g.stroke(); L(46.5);
    f = g.createLinearGradient(-50, -50, 50, 50); if (sup) { f.addColorStop(0, '#fff3c4'); f.addColorStop(.45, '#f3b93f'); f.addColorStop(1, '#b8701c'); }
    else { f.addColorStop(0, h(.6, .4)); f.addColorStop(.5, h(.9, .1)); f.addColorStop(1, h(.55, .02)); } g.lineWidth = 3.6; g.strokeStyle = f; g.stroke();
    L(41.5); g.lineWidth = 1; g.strokeStyle = sup ? h(.8, .3) : 'rgba(243,207,122,.55)'; g.stroke();
    if (sup) for (const [x, y] of [[0, -46.5], [0, 46.5], [-46.5, 0], [46.5, 0]]) { g.save(); g.translate(x, y); g.rotate(PI / 4); g.fillStyle = '#2a1408';
      g.fillRect(-5, -5, 10, 10); g.fillStyle = h(.6, .4); g.fillRect(-3.4, -3.4, 6.8, 6.8); g.restore(); } g.restore(); }
  const icone = (k, tam = 96) => { const d = def(k); if (!d) return ''; const q = d.chave + tam; let u = ICO.get(q);
    if (!u) { const c = document.createElement('canvas'); c.width = c.height = tam; pintaIcone(c.getContext('2d'), tam, d.chave);
      ICO.set(q, u = c.toDataURL()); } return u; };

  // =====================================================================================================================
  // 6. SISTEMA
  // =====================================================================================================================
  const POSES = new Map(), L4 = [0, 0, 0, 1]; const poseDe = m => { let p = POSES.get(m); if (!p) POSES.set(m, p = new Pose(m)); return p; };
  function limpaTudo() { vivos.length = projs.length = solos.length = fantasmas.length = luzes.length = solidos.length = 0; nEn = 0; C = fila = null;
    marcados.clear(); conjuras.clear(); presa = null; torretas.length = 0; halosE = null; sobre = 0; camFx = null; velozT = 0;
    ceuM.k = ceuM.alvo = ceuM.raio = ceuM.noite = ceuM.noiteAlvo = 0; if (lentoOn && G) { G.mult = 1; lentoOn = false; lentoT = 0; }
    if (G && G.player) { G.player.oculto = false; G.player.conjurando = false; } }
  Bus.on('estado', s => { if (s !== 'jogo' && C && C.fase !== 'solta') cancela(); });
  Reg.sistema.push({ nome: 'magia', ordem: 66,
    inicia(g) { G = g; g.R.P.mag_fa = g.R.prog(V_FA, F_FA); preparaGL(g.R); g.R.ganchos.fx.push(desenhaFantasmas); }, pronto() { confereNos(); },
    novo(g) { G = g; limpaTudo(); rec.clear(); if (!temRPG()) { const P = g.player;
        P.magias = P.magias || ['lanca_ignea', 'corrente_raios', 'prisao_gelo', 'muralha_chamas']; P.suprema = P.suprema || 'meteoro'; } },
      saiDim() { limpaTudo(); },
    tecla(g, k) { if (g.state !== 'jogo') return false; if (C && C.fase === 'mira' && k === 'Escape') return cancela(); const i = SLOT[k];
      if (i === undefined || (typeof Veiculos !== 'undefined' && Veiculos && Veiculos.atual)) return false; return aperta(i); },
      soltaTecla(g, k) { if (SLOT[k] !== undefined) soltaCasa(SLOT[k]); },
    rato(g, b, desce) { if (desce && C && C.fase === 'mira') { if (b === 2) cancela(); else soltaCasa(C.i); return true; } return false; },
    atualiza(g, dt) { G = g; tempo += dt; dtq = dt; nEn = 0; luzes.length = solidos.length = 0; const P = g.player;
      if (sobre > 0) sobre = Math.max(0, sobre - dt); for (const [k, r] of rec) { r.t -= dt * (sobre > 0 ? 3 : 1); if (r.t <= 0) rec.delete(k); }
      if (!temRPG() && P.mana < P.manaMax) P.mana = Math.min(P.manaMax, P.mana + dt * 5);
      ceuM.alvo = ceuM.noiteAlvo = 0; andaConjura(dt); soltaPose(); for (let i = 0; i < projs.length; i++) andaP(projs[i], dt); let j = 0;
      for (const p of projs) if (!p.fora) projs[j++] = p; projs.length = j;
      const n = vivos.length; for (let i = 0; i < n; i++) { const f = vivos[i]; f.t += dt; if (f.t < f.dur) try { f.passo(f, dt, f.t / f.dur); }
        catch (e) { console.error('feitiço', e); f.t = f.dur; } if (f.t >= f.dur && !f.fora) { f.fora = true; if (f.fim) try { f.fim(); }
          catch (e) { console.error('fim do feitiço', e); } } } j = 0; for (const f of vivos) if (!f.fora) vivos[j++] = f; vivos.length = j; vigiaInimigos();
      for (const L of [solos, fantasmas]) { j = 0; for (const q of L) { q.t += dt; if (q.t < q.dur) L[j++] = q; } L.length = j; }
      ceuM.k += (ceuM.alvo - ceuM.k) * Math.min(1, dt * 3); ceuM.noite += (ceuM.noiteAlvo - ceuM.noite) * Math.min(1, dt * 9);
      ceuM.raio = Math.max(0, ceuM.raio - dt * 5); if (camFx && (camFx.t += dt) > camFx.dur) camFx = null; velozT = Math.max(0, velozT - dt);
      if (Invoca_) Invoca_(dt); },
    ceu(g, s) { const k = ceuM.k, n = ceuM.noite; if (k > .01) { s.nuvens = lerp(s.nuvens ?? .5, 1.2, k); s.sun = s.sun.map(v => v * (1 - .72 * k));
        s.amb = s.amb.map((v, i) => v * (1 - [.42, .36, .22][i] * k));
        for (const c of ['zen', 'mei', 'hor', 'opo']) if (s[c]) s[c] = s[c].map((v, i) => v * (1 - [.66, .60, .46][i] * k));
        s.relampago = Math.max(s.relampago || 0, ceuM.raio * .7); s.molhado = Math.max(s.molhado || 0, .7 * k); }
      if (n > .01) { s.sun = s.sun.map((v, i) => v * (1 - [.80, .82, .62][i] * n)); s.amb = s.amb.map((v, i) => v * (1 - [.62, .68, .36][i] * n));
        for (const c of ['zen', 'mei', 'hor', 'opo', 'nad']) if (s[c]) s[c] = s[c].map((v, i) => lerp(v, [.045, .015, .13][i], .88 * n));
        s.nuvens = lerp(s.nuvens ?? .5, .2, n); } },
    camera: aplicaCamera, devagar: aquece,
    desenha(g, R, cam) { for (const q of luzes) g.pl.push(q); for (const q of solidos) { const m = R.malha(q.k), p = poseDe(m), M = q.M, B = M.slice();
        B[3] -= cam[0]; B[7] -= cam[1]; B[11] -= cam[2]; p.zera(); if (q.o.dentro !== undefined) p.r('dentro', 0, 0, q.o.dentro); p.montaM(B);
        const l = g.world.light(M[3], M[7] + .6, M[11]).slice(); R.desenha(m, p.mats, { luz: l, pal: q.o.pal, traco: q.o.traco ?? .8, flash: q.o.flash }); }
      },
    hud(g, dt) { if (lentoT > 0) { lentoT -= dt; g.mult = lentoK; if (lentoT <= 0) { g.mult = 1; lentoOn = false; } }
      if (corteT > 0) { corteT -= dt; if (corteT <= 0 && corteEl) corteEl.classList.remove('on'); } } });
  // Roda entre combate (45) e jogador (46): durante a conjuração o corpo se vira para a mira e o golpe da arma fica travado
  const minhaAcao = { nome: 'conjura', k: 0, magia: true }; let travei = false;
  Reg.sistema.push({ nome: 'magia-corpo', ordem: 45.5, atualiza(g) { const P = g.player, on = !!C && !P.esq && !P.animDono && !P.montado,
          tr = on && C.fase !== 'solta'; if (on) { minhaAcao.nome = C.d.pose || 'conjura'; P.acao = minhaAcao; P.focoYaw = P.yaw; }
        else if (P.acao === minhaAcao) { P.acao = null; P.focoYaw = null; }
    if (tr && !g.semAcao) { g.semAcao = true; travei = true; } else if (!tr && travei) { g.semAcao = false; travei = false; }
    if (tr && travei) g.md = g.rd = false; } });
  /* Aquecimento: os modelos e o retrato das magias que estão nas teclas são montados num momento parado (menu, carga, pausa na caminhada),
     um por vez, para que a primeira conjuração não engasgue no meio da luta */
  const PESADOS = { meteoro: ['mag_meteoro'], sobrecarga: ['mag_engrenagem', 'mag_aureola'], torreta_vapor: ['mag_torreta'], bomba_eter: ['mag_bomba'],
      espinhos_terra: ['mag_espinho'], golem_runico: ['golem_runico', 'mag_espinho'] }, falhos = new Set();
  function aquece(g) {
    const P = g.player, lutando = typeof Combate !== 'undefined' && Combate && Combate.emLuta;
    if (C || g.state === 'titulo' || g.state === 'cena' || g.state === 'jogo' && g.ready && (lutando || (P.spd || 0) > .3)) return;
    for (const k of [P.suprema, ...(P.magias || [])]) { const d = def(k); if (!d) continue;
      const b = Reg.bicho[d.pacto || (d.chave === 'automato_aliado' ? 'automato' : d.chave)],
        L = PESADOS[d.chave] || (b && typeof b.modelo === 'string' ? [b.modelo] : []);
      for (const m of L) if (Reg.modelo[m] && !g.R.gm.has(m) && !falhos.has(m)) { try { g.R.malha(m); }
        catch (e) { falhos.add(m); console.error('modelo ' + m, e); } return; } }
    if (P.suprema) rostoCorte(); }
  let Invoca_ = null; const comInvoca = fn => { Invoca_ = fn; };
  // Nós da árvore que apontam para uma magia escrita de outro jeito passam a apontar para a certa
  function confereNos() { for (const k in Reg.no) { const m = Reg.no[k].magia; if (m && !Reg.magia[m]) { const d = def(m); if (d) Reg.no[k].magia = d.chave;
        else console.warn('nó ' + k + ' pede uma magia que não existe: ' + m); } } }

  return { lanca, recarga, falta: faltaS, pode, custo, def, icone, pintaIcone, mira, aperta, solta: soltaCasa, cancela, encena, visualConjura, registra: magia, orbe, erupcao, chuva,
      sopro, cadeia, golpe, fere, cura, efeito, fantasma, treme, casca, som, choque,
    get estado() { return C ? { chave: C.chave, fase: C.fase, k: C.fase === 'conjura' ? clamp(C.t / C.d.tempo, 0, 1) : 0 } : null; },
      get sobrecarga() { return sobre; },
    // peças internas, para invocacao.js
    k: { feitico, espera, energia, solo, halo, luz, parte, solta, onda, circ, raioFx, choque, solido, pe, mirado, erguido, cartaz, chao, tona, vale, meio,
        dirDe, magia, fere, efeito, cura, alvoDe, corteAnime_: corteAnime, vento: s => { velozT = Math.max(velozT, s); }, get casa() { return C ? C.i : -1; },
        inimigos, amigos, explode, rumo, frente, lado, arrasta, estoura, fulgor, vibra, puff, brota, labareda, redemoinho, cristais, espigao, fantasma, casca,
        som, treme, corE, quantos, mao, comInvoca, camera, lento, corteAnime, solidoPose: poseDe, vivos, projs, solos, get nEnergia() { return nEn; } } };
})();
