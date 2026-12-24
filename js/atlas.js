// Isekai Sandbox — atlas: dimensões, biomas, reinos e lugares fixos. Dados puros, usados pela página e pelos workers.
'use strict';
const DIMS = [
  { key: 'auren', nome: 'Auren', grav: 1, mar: SEA },
  { key: 'abismo', nome: 'Abismo Rubro', grav: 1, mar: 40, fechado: 1 },     // submundo com teto e mares de lava
  { key: 'astral', nome: 'Mar Astral', grav: .55, mar: 0 },                  // ilhas soltas entre estrelas
  { key: 'eco', nome: 'Eco da Cidade', grav: 1, mar: 0 },                    // cidade neon lembrada pelo Rei sem Nome
  { key: 'palco', nome: 'Palco de testes', grav: 1, mar: 0 },                // plano liso, só para testes
];
const DIM = {}; DIMS.forEach((d, i) => DIM[d.key] = i);

// Biomas de Auren. tint: cor da relva 0..15 (ver RAMP); os demais campos são usados por gerador, clima, música e nascimento de bichos.
const BIOMAS = [
  { key: 'campos', nome: 'Campos de Alvorada', tint: 7 },
  { key: 'cerejeiras', nome: 'Vale das Cerejeiras', tint: 6 },
  { key: 'lume', nome: 'Floresta-Lume', tint: 12 },
  { key: 'outono', nome: 'Bosque Rubro', tint: 2 },
  { key: 'dunas', nome: 'Dunas de Miragem', tint: 1 },
  { key: 'canion', nome: 'Cânion de Cobre', tint: 0 },
  { key: 'boreal', nome: 'Planície Boreal', tint: 14 },
  { key: 'geleiras', nome: 'Picos de Cristal', tint: 15 },
  { key: 'pantano', nome: 'Pântano das Lanternas', tint: 10 },
  { key: 'brasas', nome: 'Terras de Brasa', tint: 1 },
  { key: 'costa', nome: 'Costa Safira', tint: 5 },
  { key: 'umbral', nome: 'Terras Umbrais', tint: 13 },
  { key: 'pilares', nome: 'Pilares do Vento', tint: 9 },
  { key: 'cristal', nome: 'Jardins de Cristal', tint: 11 },
  // biomas das outras dimensões
  { key: 'abismo', nome: 'Abismo Rubro', tint: 0 }, { key: 'floresta_rubra', nome: 'Floresta de Fungos', tint: 0 }, { key: 'ossario', nome: 'Ossário', tint: 0 },
  { key: 'astral', nome: 'Mar Astral', tint: 12 }, { key: 'eco', nome: 'Eco da Cidade', tint: 5 }, { key: 'palco', nome: 'Palco', tint: 7 },
];
const BIO = {}; BIOMAS.forEach((b, i) => BIO[b.key] = i);
// Gradiente da relva: 6 cores-chave espalhadas pelos índices 0..15
const RAMP = [[226, 184, 92], [204, 208, 92], [136, 208, 92], [78, 196, 104], [60, 178, 140], [118, 190, 186]];
const rampAt = t => { const q = Math.min(Math.max(t / 15, 0), .9999) * 5, i = q | 0, k = q - i; return RAMP[i].map((v, j) => v + (RAMP[i + 1][j] - v) * k); };

const REINOS = {
  solaria: { nome: 'Reino de Solária', cor: 0x3060ce, cor2: 0xffd24a, governa: 'rainha_helia', capital: 'alvorada' },
  hana: { nome: 'Província de Hanamori', cor: 0xd6323e, cor2: 0xffd7e4, governa: 'daimyo_ren', capital: 'hanamori' },
  sylva: { nome: 'Bosque de Sylvaren', cor: 0x349660, cor2: 0x8ff5d8, governa: 'anciao_thaliel', capital: 'folhalta' },
  nivea: { nome: 'Reino de Nívea', cor: 0x96d2fa, cor2: 0xffffff, governa: 'rei_ivarr', capital: 'cristalia' },
  forja: { nome: 'União de Brasaforja', cor: 0xc87832, cor2: 0x66d0d8, governa: 'mestra_octavia', capital: 'engrena' },
  miragem: { nome: 'Sultanato de Miragem', cor: 0xfabe46, cor2: 0x2896c8, governa: 'sultana_zahira', capital: 'safira' },
  zefira: { nome: 'Ilhas de Zéfira', cor: 0x9ad8ff, cor2: 0xfff0b0, governa: 'capita_alba', capital: 'zefira' },
};

// Lugares fixos de cada mundo. A posição gira com a semente; a distância não muda.
// plano: o terreno é aplainado nesse raio. y: altura do chão da obra (gerador decide quando falta).
const Atlas = {
  // ang em graus, dist em blocos
  base: [
    { key: 'alvorada', nome: 'Alvorada', sub: 'Capital de Solária', reino: 'solaria', bioma: 'campos', ang: 0, dist: 0, r: 118, plano: 104 },
    { key: 'hanamori', nome: 'Hanamori', sub: 'Capital das cerejeiras', reino: 'hana', bioma: 'cerejeiras', ang: 20, dist: 820, r: 100, plano: 86 },
    { key: 'folhalta', nome: 'Folhalta', sub: 'Cidade na Grande Árvore', reino: 'sylva', bioma: 'lume', ang: 78, dist: 900, r: 100, plano: 84 },
    { key: 'cristalia', nome: 'Cristália', sub: 'Capital de Nívea', reino: 'nivea', bioma: 'boreal', ang: 135, dist: 1000, r: 100, plano: 86 },
    { key: 'engrena', nome: 'Engrena', sub: 'Capital a vapor de Brasaforja', reino: 'forja', bioma: 'canion', ang: 195, dist: 900, r: 110, plano: 94 },
    { key: 'safira', nome: 'Safira', sub: 'Oásis de Miragem', reino: 'miragem', bioma: 'dunas', ang: 250, dist: 880, r: 100, plano: 86 },
    { key: 'zefira', nome: 'Zéfira', sub: 'Cidade nas nuvens', reino: 'zefira', bioma: 'pilares', ang: 312, dist: 640, r: 96, y: 176, aereo: 1 },
    { key: 'cidadela_umbral', nome: 'Cidadela Umbral', sub: 'Trono do Rei sem Nome', bioma: 'umbral', ang: 292, dist: 1500, r: 96, plano: 84 },
    // arenas dos guardiões dos selos
    { key: 'arena_colosso', nome: 'Ruínas do Colosso', bioma: 'campos', ang: 180, dist: 420, r: 40, plano: 34 },
    { key: 'arena_oni', nome: 'Portão do Oni', bioma: 'outono', ang: 36, dist: 1180, r: 40, plano: 34 },
    { key: 'arena_rainha', nome: 'Jardim da Rainha Espinho', bioma: 'pantano', ang: 96, dist: 1260, r: 40, plano: 34 },
    { key: 'arena_dragao', nome: 'Ninho de Skaldrun', bioma: 'geleiras', ang: 140, dist: 1420, r: 44, plano: 36 },
    { key: 'arena_tita', nome: 'Fundição Abandonada', bioma: 'brasas', ang: 204, dist: 1280, r: 44, plano: 36 },
    { key: 'arena_devorador', nome: 'Mar de Areia', bioma: 'dunas', ang: 256, dist: 1240, r: 44, plano: 36 },
    // portais para as outras dimensões
    { key: 'portao_abismo', nome: 'Portão do Abismo', bioma: 'brasas', ang: 226, dist: 1360, r: 24, plano: 18 },
    { key: 'portao_astral', nome: 'Portão Astral', bioma: 'cristal', ang: 330, dist: 1080, r: 24, plano: 18 },
  ],
  abismo: [
    { key: 'chegada_abismo', nome: 'Portão do Abismo', bioma: 'abismo', ang: 0, dist: 0, r: 24, plano: 18, y: 60 },
    { key: 'fortaleza_carmesim', nome: 'Fortaleza Carmesim', bioma: 'abismo', ang: 40, dist: 420, r: 60, plano: 50, y: 64 },
  ],
  astral: [
    { key: 'chegada_astral', nome: 'Cais das Estrelas', bioma: 'astral', ang: 0, dist: 0, r: 40, y: 120 },
    { key: 'santuario_astral', nome: 'Santuário de Nerine', bioma: 'astral', ang: 90, dist: 360, r: 50, y: 130 },
  ],
  eco: [
    { key: 'chegada_eco', nome: 'Última Estação', bioma: 'eco', ang: 0, dist: 0, r: 40, y: 60 },
    { key: 'torre_eco', nome: 'Torre do Rei sem Nome', bioma: 'eco', ang: 0, dist: 300, r: 48, y: 60 },
  ],
  cache: new Map(),
  lugares(seed, dim = 0) {
    const k = seed + ':' + dim; let l = this.cache.get(k); if (l) return l;
    const giro = dim === 0 ? (hash3(seed | 0, 17, 3, 5) % 360) : 0, src = dim === 0 ? this.base : dim === 1 ? this.abismo : dim === 2 ? this.astral : dim === 3 ? this.eco : [];
    l = src.map(p => { const a = (p.ang + giro) * Math.PI / 180; return { ...p, obra: p.key, x: Math.round(Math.cos(a) * p.dist), z: Math.round(Math.sin(a) * p.dist), seed: hash3(seed | 0, strSeed(p.key), 9, 1) }; });
    this.cache.set(k, l); return l;
  },
  lugar(seed, key) { for (let d = 0; d < 4; d++) { const p = this.lugares(seed, d).find(q => q.key === key); if (p) return { ...p, dim: d }; } return null; },
};
