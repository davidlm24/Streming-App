// A vitrine de planos descreve o que o código aplica: os números das frases
// são os mesmos dos campos que decidem, e nada é vendido como exclusivo se
// toda conta já usa.
//
// Uso: `npm run test:cliente`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANS } from '../../src/lib/plans.ts';

test('os números de cada plano são os que o código aplica', () => {
  for (const plano of PLANS) {
    const texto = plano.features.join('\n');
    assert.match(texto, new RegExp(`até ${plano.destinosSimultaneos} canais`), plano.id);
    assert.match(texto, new RegExp(`Até ${plano.participantes} pessoas`), plano.id);
    if (plano.horasDeTransmissao) assert.match(texto, new RegExp(`^${plano.horasDeTransmissao} horas .* por mês$`, 'm'), plano.id);
    assert.equal(/RTMP/.test(texto), plano.rtmpProprio, plano.id);
  }
});

test('nenhum plano vende o que toda conta já tem, nem a falta de uma marca que não existe', () => {
  for (const plano of PLANS.filter((p) => p.id !== 'Free Trial')) {
    assert.doesNotMatch(plano.features.join('\n'), /1080p|teleprompter|marca d'água|Compartilhamento de tela|Vendas/i, plano.id);
  }
});
