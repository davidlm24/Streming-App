// Quando o estúdio dá o programa por atrasado, e o que não conta como atraso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QPS_DO_PALCO } from '../../src/lib/palco/medidas.ts';
import {
  AQUECIMENTO_MS,
  JANELA_MS,
  JANELAS_RUINS_SEGUIDAS,
  PARADA_MS,
  PARTE_ATRASADA,
  QUADRO_ATRASADO_MS,
  SONO_MS,
  TEMPO_ATRASADO,
  VigiaDosQuadros,
} from '../../src/lib/palco/vigiaDosQuadros.ts';

/** O intervalo normal numa tela: o primeiro tique que o laço aceita (o portão de `quadro()`, no compositor). */
const normalEm = (hz: number) => Math.ceil((1000 / QPS_DO_PALCO - 1) / (1000 / hz)) * (1000 / hz);
/** Intervalos inteiros, para as janelas fecharem em 1000 ms exatos: um normal e um atrasado. */
const BOM = 40;
const LENTO = 100;

/** Um laço de mentira: o tempo é o que os quadros somam. */
function lacoDeTeste() {
  const vigia = new VigiaDosQuadros();
  let agora = 1000;
  const quadro = (intervalo: number) => vigia.medir(intervalo, (agora += intervalo));
  const durante = (ms: number, intervalo: number) => {
    const fim = agora + ms;
    while (agora < fim - 0.001) quadro(intervalo);
    return vigia.sobCarga;
  };
  /** O primeiro quadro, de onde o aquecimento conta, e o aquecimento inteiro, até o último quadro sem julgar. */
  const aquecer = () => {
    quadro(BOM);
    durante(AQUECIMENTO_MS - BOM, BOM);
    vigia.ignorarProximo();
    quadro(BOM);
  };
  return { vigia, quadro, durante, aquecer };
}

test('o começo do estúdio não é julgado, por mais lento que seja', () => {
  const { vigia, quadro, durante } = lacoDeTeste();
  quadro(LENTO);
  assert.equal(durante(AQUECIMENTO_MS - LENTO, LENTO), false);
  assert.equal(vigia.quadros, 0);
  assert.equal(vigia.atrasados, 0);
  // Passado o aquecimento, a mesma lentidão conta, e só a partir daqui
  assert.equal(durante(JANELAS_RUINS_SEGUIDAS * JANELA_MS - LENTO, LENTO), false);
  assert.equal(durante(LENTO, LENTO), true);
});

test('uma tela sem problema não é dada por atrasada em 24, 50, 60, 75, 90, 100, 120, 144, 165 e 240 Hz', () => {
  assert.ok(Math.abs(normalEm(60) - 33.33) < 0.01);
  assert.ok(Math.abs(normalEm(75) - 40) < 0.01);
  for (const hz of [24, 50, 60, 75, 90, 100, 120, 144, 165, 240]) {
    const { vigia, durante } = lacoDeTeste();
    assert.equal(durante(30_000, normalEm(hz)), false, `${hz} Hz`);
    assert.ok(vigia.quadros > 0, `${hz} Hz`);
    assert.equal(vigia.atrasados, 0, `${hz} Hz`);
  }
});

test('o limite aceito: em 40 e 64 Hz a tela sem problema acaba em sobrecarga', () => {
  // O portão de 30 qps do laço estica o intervalo normal delas para além dos 45 ms
  assert.ok(Math.abs(normalEm(40) - 50) < 0.01);
  assert.ok(Math.abs(normalEm(64) - 46.88) < 0.01);
  for (const hz of [40, 64]) {
    const { vigia, durante } = lacoDeTeste();
    assert.equal(durante(AQUECIMENTO_MS + JANELAS_RUINS_SEGUIDAS * JANELA_MS - 100, normalEm(hz)), false, `${hz} Hz`);
    assert.equal(durante(500, normalEm(hz)), true, `${hz} Hz`);
    // Todo quadro conta como atrasado: ali esse total não diz nada
    assert.equal(vigia.atrasados, vigia.quadros, `${hz} Hz`);
    assert.ok(vigia.quadros / (vigia.tempoMs / 1000) < 22, `${hz} Hz`);
  }
});

test('em 120 Hz, um tique perdido em todo quadro dá zero atrasados: a queda para 24 quadros por segundo se lê em quadros / tempoMs', () => {
  const { vigia, durante, aquecer } = lacoDeTeste();
  aquecer();
  assert.equal(durante(30_000, 5 * (1000 / 120)), false);
  assert.equal(vigia.atrasados, 0);
  assert.ok(Math.abs(vigia.quadros / (vigia.tempoMs / 1000) - 24) < 0.01);
});

test('um tique perdido conta como atraso em 50, 60, 75 e 100 Hz', () => {
  for (const hz of [50, 60, 75, 100]) {
    const { vigia, quadro, aquecer } = lacoDeTeste();
    aquecer();
    quadro(normalEm(hz));
    assert.equal(vigia.atrasados, 0, `${hz} Hz`);
    quadro(normalEm(hz) + 1000 / hz);
    assert.equal(vigia.atrasados, 1, `${hz} Hz`);
    assert.equal(vigia.sobCarga, false, `${hz} Hz`);
  }
  // O limite fica longe dos 50 ms do tique perdido em 60 Hz: arredondar não decide
  assert.equal(QUADRO_ATRASADO_MS, 45);
});

test('três janelas ruins em seguida são sobrecarga; duas não', () => {
  const { durante, aquecer } = lacoDeTeste();
  aquecer();
  assert.equal(durante(2 * JANELA_MS, LENTO), false);
  assert.equal(durante(JANELA_MS - LENTO, LENTO), false);
  assert.equal(durante(LENTO, LENTO), true);
});

test('uma janela boa no meio recomeça a conta', () => {
  const { durante, aquecer } = lacoDeTeste();
  aquecer();
  durante(2 * JANELA_MS, LENTO);
  durante(JANELA_MS, BOM);
  assert.equal(durante(2 * JANELA_MS, LENTO), false);
  assert.equal(durante(JANELA_MS, LENTO), true);
});

test('a janela é ruim pela parte atrasada, a partir de um quinto dos quadros', () => {
  // Quatro quadros normais e um de 60 ms: 200 ms, um quinto dos quadros e menos
  // de um terço do tempo. Só a conta de quadros faz desta janela uma janela ruim
  assert.ok(60 / 200 < TEMPO_ATRASADO);
  const umQuinto = lacoDeTeste();
  umQuinto.aquecer();
  for (let i = 0; i < 5 * JANELAS_RUINS_SEGUIDAS; i++) [35, 35, 35, 35, 60].forEach(umQuinto.quadro);
  assert.equal(umQuinto.vigia.atrasados / umQuinto.vigia.quadros, PARTE_ATRASADA);
  assert.equal(umQuinto.vigia.sobCarga, true);
  // Nove normais e um de 140 ms: 500 ms, um décimo atrasado, por dez segundos
  const umDecimo = lacoDeTeste();
  umDecimo.aquecer();
  for (let i = 0; i < 20; i++) [BOM, BOM, BOM, BOM, BOM, BOM, BOM, BOM, BOM, 140].forEach(umDecimo.quadro);
  assert.equal(umDecimo.vigia.sobCarga, false);
});

test('a janela também é ruim pelo tempo: poucos quadros que seguram a imagem', () => {
  // Um quadro atrasado e quinze bons, por segundo: longe de um quinto dos quadros
  assert.ok(1 / 16 < PARTE_ATRASADA);
  const congela = lacoDeTeste();
  congela.aquecer();
  for (let i = 0; i < JANELAS_RUINS_SEGUIDAS + 1; i++) [500, ...Array<number>(15).fill(normalEm(60))].forEach(congela.quadro);
  assert.equal(congela.vigia.sobCarga, true);
  // Dos dois lados do terço, em janelas de 1000 ms exatos
  assert.ok(280 < JANELA_MS * TEMPO_ATRASADO && 400 > JANELA_MS * TEMPO_ATRASADO);
  const abaixo = lacoDeTeste();
  abaixo.aquecer();
  for (let i = 0; i < 60; i++) [280, ...Array<number>(18).fill(BOM)].forEach(abaixo.quadro);
  assert.equal(abaixo.vigia.sobCarga, false);
  const acima = lacoDeTeste();
  acima.aquecer();
  for (let i = 0; i < JANELAS_RUINS_SEGUIDAS; i++) [400, ...Array<number>(15).fill(BOM)].forEach(acima.quadro);
  assert.equal(acima.vigia.sobCarga, true);
  // O terço é do tempo que a janela durou de verdade, não de um segundo: os
  // mesmos 400 ms fechando uma janela de 1360 ms ficam abaixo dele
  assert.ok(400 > JANELA_MS * TEMPO_ATRASADO && 400 < 1360 * TEMPO_ATRASADO);
  const janelaLonga = lacoDeTeste();
  janelaLonga.aquecer();
  for (let i = 0; i < 30; i++) [...Array<number>(24).fill(BOM), 400].forEach(janelaLonga.quadro);
  assert.equal(janelaLonga.vigia.sobCarga, false);
});

test('um tropeço de 150 ms por segundo não é sobrecarga', () => {
  const { vigia, quadro, aquecer } = lacoDeTeste();
  aquecer();
  for (let i = 0; i < 60; i++) [150, ...Array<number>(26).fill(normalEm(60))].forEach(quadro);
  assert.equal(vigia.atrasados, 60);
  assert.equal(vigia.sobCarga, false);
});

test('a sobrecarga não volta atrás sozinha: só com o compositor solto', () => {
  const { vigia, durante, aquecer } = lacoDeTeste();
  aquecer();
  durante(JANELAS_RUINS_SEGUIDAS * JANELA_MS, LENTO);
  assert.equal(durante(60_000, BOM), true);
  vigia.ignorarProximo();
  assert.equal(durante(PARADA_MS + BOM, PARADA_MS + BOM), true);
  vigia.zerar();
  assert.equal(vigia.sobCarga, false);
  // E o aquecimento vale de novo
  assert.equal(durante(AQUECIMENTO_MS - LENTO, LENTO), false);
  assert.equal(vigia.quadros, 0);
});

test('o intervalo ignorado não conta, e as janelas de antes dele não emendam nas de depois', () => {
  const { vigia, quadro, durante, aquecer } = lacoDeTeste();
  aquecer();
  durante(2 * JANELA_MS, LENTO);
  const { quadros, atrasados } = vigia;
  // A aba voltou depois de um minuto escondida
  vigia.ignorarProximo();
  assert.equal(quadro(60_000), false);
  assert.deepEqual([vigia.quadros, vigia.atrasados, vigia.piorIntervaloMs], [quadros, atrasados, LENTO]);
  assert.equal(durante(2 * JANELA_MS, LENTO), false);
  // Só um intervalo é ignorado
  assert.equal(durante(JANELA_MS, LENTO), true);
});

test('uma parada de 1 a 5 s vale uma janela ruim: sozinha não acusa, três em seguida ou uma depois de duas ruins acusam', () => {
  const sozinha = lacoDeTeste();
  sozinha.aquecer();
  assert.equal(sozinha.quadro(3000), false);
  assert.equal(sozinha.durante(60_000, BOM), false);

  for (const parada of [PARADA_MS + 1, 3000, SONO_MS]) {
    const seguidas = lacoDeTeste();
    seguidas.aquecer();
    assert.equal(seguidas.quadro(parada), false, `${parada} ms`);
    assert.equal(seguidas.quadro(parada), false, `${parada} ms`);
    assert.equal(seguidas.quadro(parada), true, `${parada} ms`);
  }

  const depoisDeDuas = lacoDeTeste();
  depoisDeDuas.aquecer();
  assert.equal(depoisDeDuas.durante(2 * JANELA_MS, LENTO), false);
  assert.equal(depoisDeDuas.quadro(3000), true);

  // A parada fecha a janela e abre outra: meio segundo de quadros bons entre
  // duas paradas não chega a fechar uma janela boa, e a conta segue
  const comMeioSegundo = lacoDeTeste();
  comMeioSegundo.aquecer();
  for (let i = 0; i < JANELAS_RUINS_SEGUIDAS; i++) [1200, ...Array<number>(12).fill(BOM)].forEach(comMeioSegundo.quadro);
  assert.equal(comMeioSegundo.vigia.sobCarga, true);

  // Uma janela boa entre as paradas recomeça a conta, como entre janelas ruins
  const comFolga = lacoDeTeste();
  comFolga.aquecer();
  for (let i = 0; i < 10; i++) {
    comFolga.quadro(3000);
    comFolga.durante(JANELA_MS, BOM);
  }
  assert.equal(comFolga.vigia.sobCarga, false);
});

test('o sono, acima de 5 s, recomeça a contagem: as ruins de antes não emendam nas de depois', () => {
  const { quadro, durante, aquecer } = lacoDeTeste();
  aquecer();
  assert.equal(durante(2 * JANELA_MS, LENTO), false);
  assert.equal(quadro(SONO_MS + 1), false);
  assert.equal(durante(2 * JANELA_MS, LENTO), false);
  assert.equal(quadro(3_600_000), false);
  assert.equal(durante(JANELA_MS, LENTO), false);
  // E dormir várias vezes seguidas não acusa nada
  for (let i = 0; i < 10; i++) assert.equal(quadro(SONO_MS + 1), false);
});

test('os totais somam os quadros julgados, os atrasados, o pior intervalo e o tempo deles', () => {
  const { vigia, quadro, aquecer } = lacoDeTeste();
  aquecer();
  assert.deepEqual([vigia.quadros, vigia.atrasados, vigia.piorIntervaloMs, vigia.tempoMs], [0, 0, 0, 0]);
  [BOM, 50, BOM, 120, 45].forEach(quadro);
  assert.deepEqual([vigia.quadros, vigia.atrasados, vigia.piorIntervaloMs, vigia.tempoMs], [5, 2, 120, 295]);
  // A parada aparece para quem mede
  quadro(3000);
  assert.deepEqual([vigia.quadros, vigia.atrasados, vigia.piorIntervaloMs, vigia.tempoMs], [6, 3, 3000, 3295]);
  // O intervalo ignorado fica de fora do tempo também, e o zerar() apaga tudo
  vigia.ignorarProximo();
  quadro(700);
  assert.equal(vigia.tempoMs, 3295);
  vigia.zerar();
  assert.deepEqual([vigia.quadros, vigia.atrasados, vigia.piorIntervaloMs, vigia.tempoMs], [0, 0, 0, 0]);
});
