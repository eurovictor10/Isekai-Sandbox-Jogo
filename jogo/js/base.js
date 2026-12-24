// Isekai Sandbox — registros e barramento de eventos. É o primeiro script: roda na página e nos workers.
'use strict';
// Cada módulo se registra aqui; ninguém precisa editar o arquivo do outro para acrescentar conteúdo.
const Reg = {
  obra: {},      // construções: { r, faz(o, ctx), nasce? }            (obra.js, js/obras/*)
  modelo: {},    // modelos 3D: () => Malha                            (malha.js, js/modelos/*)
  bicho: {},     // tudo que se mexe: definição e animação             (ents.js)
  item: {},      // itens por chave (preenchido por itens.js)
  magia: {},     // feitiços e golpes
  no: {},        // nós da árvore de habilidades
  npc: {},       // personagens com nome
  dialogo: {},   // árvores de conversa
  missao: {},    // missões
  veiculo: {},   // veículos e montarias
  chefe: {},     // roteiros de chefe
  receita: [],   // receitas de fabricação
  som: {},       // efeitos sonoros por nome
  tela: {},      // telas de menu: { abre(G, arg), fecha(G), html }
  programas: [], // () => [[vértice, fragmento], ...]: programas de vídeo que módulos usam; compilam em segundo plano na carga
  sistema: [],   // sistemas do jogo (ver docs/CONTRATO.md)
};
const Bus = {
  m: new Map(),
  on(ev, fn) { let l = this.m.get(ev); if (!l) this.m.set(ev, l = []); l.push(fn); return fn; },
  off(ev, fn) { const l = this.m.get(ev), i = l ? l.indexOf(fn) : -1; if (i >= 0) l.splice(i, 1); },
  emit(ev, ...a) { const l = this.m.get(ev); if (l) for (const f of l.slice()) try { f(...a); } catch (e) { console.error('evento ' + ev, e); } },
};
