// Isekai Sandbox — worker que gera, ilumina e malha os chunks sem travar a página.
'use strict';
importScripts('base.js', 'ruido.js', 'blocos.js', 'atlas.js', 'obra.js', 'gerador.js', 'lista-obras.js', 'nucleo.js');
for (const f of OBRAS_JS) try { importScripts('obras/' + f); } catch (e) { console.error('obras/' + f, e && e.message); }
const core = new Core((m, t) => postMessage(m, t || [])), mc = new MessageChannel(); let on = false;
const loop = () => { const t = performance.now(); let more = true; while (more && performance.now() - t < 10) more = core.tick(); if (more) mc.port2.postMessage(0); else on = false; };
mc.port1.onmessage = loop;
onmessage = e => { core.msg(e.data); if (!on) { on = true; mc.port2.postMessage(0); } };
