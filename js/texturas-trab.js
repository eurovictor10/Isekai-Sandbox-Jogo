// Isekai Sandbox — worker das texturas: recebe uma lista de nomes, pinta e devolve cada camada assim que fica pronta.
'use strict';
importScripts('base.js', 'ruido.js', 'blocos.js', 'texturas-pintor.js');
onmessage = e => { for (const n of e.data) { const d = Pintor.pinta(n); postMessage({ n, c: d.c, m: d.m }, [d.c.buffer, d.m.buffer]); } };
