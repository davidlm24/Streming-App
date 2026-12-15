// Os canais durante a live: o que a tela diz de cada um, e quando "conectando" vira "sem resposta".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONECTANDO_NORMAL_MS, acoesDoCanal, duracaoCurta, leituraDoCanal, mudarCanal, resumoDosCanais, type CanalDaLive } from '../../src/lib/canaisDaLive.ts';

const T0 = 1_000_000;
const canal = (parte: Partial<CanalDaLive> = {}): CanalDaLive => ({ id: 'a', nome: 'YouTube', estado: 'conectando', desde: T0, ...parte });

test('conectando é normal no começo, e vira "sem resposta" depois do prazo, sem evento do motor', () => {
  assert.equal(leituraDoCanal(canal(), T0 + 3000).palavra, 'conectando');
  assert.equal(leituraDoCanal(canal(), T0 + 3000).tom, 'esperando');
  const tarde = leituraDoCanal(canal(), T0 + CONECTANDO_NORMAL_MS + 1000);
  assert.equal(tarde.palavra, 'sem resposta');
  assert.equal(tarde.tom, 'atencao');
  assert.match(tarde.frase, /Tentando há 16 s/);
});

test('o motivo do motor aparece na hora, mesmo antes do prazo', () => {
  const l = leituraDoCanal(canal({ detalhe: 'O canal recusou a chave de transmissão.' }), T0 + 2000);
  assert.equal(l.palavra, 'sem resposta');
  assert.match(l.frase, /^O canal recusou a chave de transmissão\./);
});

test('religando e caído dizem o porquê e, no caído, o que fazer', () => {
  const religando = leituraDoCanal(canal({ estado: 'reconectando', detalhe: 'A conexão com o canal caiu.' }), T0 + 65_000);
  assert.equal(religando.palavra, 'religando');
  assert.match(religando.frase, /Religando há 1 min 5 s/);
  const caiu = leituraDoCanal(canal({ estado: 'falhou', detalhe: 'O servidor do canal não respondeu em 20 s.' }), T0);
  assert.equal(caiu.palavra, 'caiu');
  assert.equal(caiu.tom, 'falha');
  assert.match(caiu.frase, /não respondeu em 20 s\. O servidor parou de tentar\. "Tentar de novo"/);
  assert.match(caiu.frase, /corrija em Canais/);
});

test('no ar conta o tempo; o "desde" só reinicia quando o estado muda', () => {
  const noAr = mudarCanal(canal(), 'no-ar', undefined, T0 + 4000);
  assert.equal(noAr.desde, T0 + 4000);
  assert.equal(noAr.detalhe, undefined);
  assert.equal(leituraDoCanal(noAr, T0 + 4000 + 600_000).frase, 'Recebendo a live há 10 min.');
  // O mesmo estado com um motivo novo guarda o motivo e o relógio
  const c = mudarCanal(canal(), 'conectando', 'O servidor do canal não respondeu.', T0 + 9000);
  assert.equal(c.desde, T0);
  assert.equal(c.detalhe, 'O servidor do canal não respondeu.');
});

test('o resumo conta no ar e com problema', () => {
  const canais = [
    canal({ id: '1', estado: 'no-ar' }),
    canal({ id: '2', estado: 'conectando' }),
    canal({ id: '3', estado: 'falhou' }),
  ];
  assert.deepEqual(resumoDosCanais(canais, T0 + 1000), { noAr: 1, total: 3, comProblema: 1 });
  assert.deepEqual(resumoDosCanais(canais, T0 + CONECTANDO_NORMAL_MS), { noAr: 1, total: 3, comProblema: 2 });
});

test('tentar de novo só no caído; tirar em qualquer ativo, menos o último', () => {
  const noAr = canal({ id: '1', estado: 'no-ar' });
  const religando = canal({ id: '2', estado: 'reconectando' });
  const caido = canal({ id: '3', estado: 'falhou' });
  const fora = canal({ id: '4', estado: 'parado' });
  const todos = [noAr, religando, caido, fora];
  assert.deepEqual(acoesDoCanal(caido, todos), { tentarDeNovo: true, tirar: false });
  assert.deepEqual(acoesDoCanal(religando, todos), { tentarDeNovo: false, tirar: true });
  assert.deepEqual(acoesDoCanal(noAr, todos), { tentarDeNovo: false, tirar: true });
  assert.deepEqual(acoesDoCanal(fora, todos), { tentarDeNovo: false, tirar: false });
  // O último ativo não sai por aqui: sair dele é encerrar a live
  assert.deepEqual(acoesDoCanal(noAr, [noAr, caido, fora]), { tentarDeNovo: false, tirar: false });
});

test('fora da live diz o motivo e que os outros seguem', () => {
  const l = leituraDoCanal(canal({ estado: 'parado', detalhe: 'Tirado desta live.' }), T0);
  assert.equal(l.palavra, 'fora da live');
  assert.equal(l.frase, 'Tirado desta live. Os outros canais seguem.');
});

test('duração curta', () => {
  assert.equal(duracaoCurta(0), '0 s');
  assert.equal(duracaoCurta(59_999), '59 s');
  assert.equal(duracaoCurta(60_000), '1 min');
  assert.equal(duracaoCurta(125_000), '2 min 5 s');
  assert.equal(duracaoCurta(-5), '0 s');
});
