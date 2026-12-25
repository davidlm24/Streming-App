// Quando o estúdio pode ser de vidro, e o que o faz voltar ao sólido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { materialDoEstudio, type CondicoesDoMaterial } from '../../src/lib/materialDoEstudio.ts';

const TUDO_CERTO: CondicoesDoMaterial = { telaLarga: true, menosTransparencia: false, maisContraste: false, perdendoQuadros: false };

test('o vidro vale quando a tela é larga e nada pede o contrário', () => {
  assert.equal(materialDoEstudio(TUDO_CERTO), 'vidro');
});

test('cada condição, sozinha, basta para o sólido', () => {
  assert.equal(materialDoEstudio({ ...TUDO_CERTO, telaLarga: false }), 'solido');
  assert.equal(materialDoEstudio({ ...TUDO_CERTO, menosTransparencia: true }), 'solido');
  assert.equal(materialDoEstudio({ ...TUDO_CERTO, maisContraste: true }), 'solido');
  assert.equal(materialDoEstudio({ ...TUDO_CERTO, perdendoQuadros: true }), 'solido');
});

test('das dezesseis combinações, só uma dá vidro', () => {
  const simOuNao = [true, false];
  const deVidro: CondicoesDoMaterial[] = [];
  for (const telaLarga of simOuNao)
    for (const menosTransparencia of simOuNao)
      for (const maisContraste of simOuNao)
        for (const perdendoQuadros of simOuNao) {
          const condicoes = { telaLarga, menosTransparencia, maisContraste, perdendoQuadros };
          if (materialDoEstudio(condicoes) === 'vidro') deVidro.push(condicoes);
        }
  assert.deepEqual(deVidro, [TUDO_CERTO]);
});
