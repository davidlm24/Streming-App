// O que o estúdio diz quando a internet não dá conta e quando a live cai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALMA_MS, FILA_BOA_BYTES, FILA_INSTAVEL_BYTES, FILA_MAXIMA_BYTES, VigiaDaSubida } from '../../src/lib/palco/filaDaSubida.ts';
import { fraseDaQueda, tituloDaQueda } from '../../src/lib/quedaDaLive.ts';

test('o aviso vem bem antes do limite que derruba a live', () => {
  assert.ok(FILA_INSTAVEL_BYTES * 3 <= FILA_MAXIMA_BYTES);
  const vigia = new VigiaDaSubida();
  assert.equal(vigia.medir(0, 0), 'boa');
  assert.equal(vigia.medir(FILA_INSTAVEL_BYTES - 1, 500), 'boa');
  assert.equal(vigia.medir(FILA_INSTAVEL_BYTES, 1000), 'instavel');
});

test('o aviso não pisca: só sai com a fila baixa por um tempo seguido', () => {
  const vigia = new VigiaDaSubida();
  vigia.medir(FILA_INSTAVEL_BYTES, 0);
  assert.equal(vigia.medir(0, 1000), 'instavel');
  // Subiu acima do baixo no meio da espera: conta de novo
  assert.equal(vigia.medir(FILA_BOA_BYTES + 1, 3000), 'instavel');
  assert.equal(vigia.medir(0, 4000), 'instavel');
  assert.equal(vigia.medir(0, 4000 + CALMA_MS - 1), 'instavel');
  assert.equal(vigia.medir(0, 4000 + CALMA_MS), 'boa');
});

test('a queda diz a hora, o motivo, o tempo no ar e a tentativa de voltar', () => {
  const queda = { em: new Date(2026, 11, 22, 14, 32).getTime(), motivo: 'A conexão com o servidor caiu.', duracaoS: 65 };
  assert.equal(tituloDaQueda(queda), 'A transmissão caiu às 14:32');
  const frase = fraseDaQueda(queda);
  assert.match(frase, /caiu às 14:32, depois de .*1:05 no ar\. A conexão com o servidor caiu\. Os canais não estão recebendo a live\.$/);
  assert.match(fraseDaQueda(queda, 'O servidor não respondeu.'), /A tentativa de voltar não entrou: O servidor não respondeu\.$/);
  // Nenhum canal chegou a receber: não houve tempo no ar para dizer
  assert.doesNotMatch(fraseDaQueda({ ...queda, duracaoS: 0 }), /no ar/);
});
