// Isekai Sandbox — worker do horizonte: amostra o mundo distante e reduz as cidades a blocos grandes, sem travar a página.
'use strict';
importScripts('base.js', 'ruido.js', 'blocos.js', 'atlas.js', 'obra.js', 'gerador.js', 'lista-obras.js');
for (const f of OBRAS_JS) try { importScripts('obras/' + f); } catch (e) { console.error('horizonte: obras/' + f, e && e.message); }
importScripts('horizonte.js');
const nuc = new Reg.HorizonteNucleo((m, t) => postMessage(m, t || [])), mc = new MessageChannel(); let on = false;
// entre um ladrilho e outro volta ao laço de mensagens, para obedecer logo a uma troca de mundo
const loop = () => { if (nuc.passo()) mc.port2.postMessage(0); else on = false; };
mc.port1.onmessage = loop;
onmessage = e => { nuc.msg(e.data); if (!on) { on = true; mc.port2.postMessage(0); } };
