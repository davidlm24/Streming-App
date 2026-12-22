// Nomes no programa, atalhos, "Repor como estava" e os endereços das telas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etiquetaDoNome, alturaDaEtiqueta, nomeParaOAr } from '../../src/lib/palco/nomes.ts';
import { ALTURA_DO_PALCO, LARGURA_DO_PALCO, caixasComConvidados } from '../../src/lib/palco/medidas.ts';
import { CARD_PADRAO } from '../../src/lib/cenas.ts';
import { acaoDaTecla, type TeclaApertada } from '../../src/lib/atalhosDoEstudio.ts';
import { fraseDoUltimo, retratoDoPrograma, sanearUltimo, type UltimoEstudio } from '../../src/lib/ultimoEstudio.ts';
import { graficosVazios, relogioParado } from '../../src/lib/graficos.ts';
import { enderecoDaTela, telaDoEndereco, tituloDaTela } from '../../src/lib/enderecos.ts';

test('a etiqueta fica dentro da caixa da pessoa em todas as cenas e quantidades', () => {
  for (const layout of ['1-cam', 'dual', 'screen-share', 'camera-em-destaque', 'picture-in-picture'] as const) {
    for (let convidados = 1; convidados <= 11; convidados++) {
      for (const formato of ['rounded', 'compact', 'circle'] as const) {
        const { pessoas, emCard } = caixasComConvidados(layout, { temTela: layout !== '1-cam', convidados, card: { ...CARD_PADRAO, formato } });
        for (const caixa of pessoas) {
          const e = etiquetaDoNome(caixa, { comTicker: false, redonda: emCard && formato === 'circle' });
          if (!e) continue;
          const esquerda = e.centrada ? e.x - e.larguraMaxima / 2 : e.x;
          assert.ok(esquerda >= caixa.x && esquerda + e.larguraMaxima <= caixa.x + caixa.w + 0.01, `${layout} ${convidados}`);
          assert.ok(e.base <= caixa.y + caixa.h && e.base - alturaDaEtiqueta(e.px) >= caixa.y, `${layout} ${convidados}`);
          assert.ok(e.px >= 13);
        }
      }
    }
  }
});

test('a etiqueta sobe acima do ticker, e some numa caixa pequena demais', () => {
  const inteira = { x: 0, y: 0, w: LARGURA_DO_PALCO, h: ALTURA_DO_PALCO };
  const semTicker = etiquetaDoNome(inteira, { comTicker: false, redonda: false })!;
  const comTicker = etiquetaDoNome(inteira, { comTicker: true, redonda: false })!;
  assert.ok(comTicker.base < semTicker.base);
  assert.ok(comTicker.base <= ALTURA_DO_PALCO * 0.935);
  assert.equal(etiquetaDoNome({ x: 0, y: 0, w: 90, h: 50 }, { comTicker: false, redonda: false }), null);
});

test('o nome vai ao ar limpo e com tamanho máximo', () => {
  assert.equal(nomeParaOAr('  Ana\n  Souza '), 'Ana Souza');
  assert.equal(nomeParaOAr('Ana\u202Eazuos\u200B'), 'Ana azuos');
  const longo = nomeParaOAr('A'.repeat(60));
  assert.equal(Array.from(longo).length, 32);
  assert.ok(longo.endsWith('…'));
  assert.equal(nomeParaOAr('José Ávila'), 'José Ávila');
});

const tecla = (parte: Partial<TeclaApertada>): TeclaApertada => ({ key: '', code: '', altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, ...parte });
const ligadas = { letras: true, cenas: 6 };

test('M, V e Alt + número; nada com outras teclas junto, nem com a tecla segurada', () => {
  assert.deepEqual(acaoDaTecla(tecla({ key: 'm' }), ligadas), { tipo: 'microfone' });
  assert.deepEqual(acaoDaTecla(tecla({ key: 'V' }), ligadas), { tipo: 'camera' });
  assert.deepEqual(acaoDaTecla(tecla({ key: '¡', code: 'Digit1', altKey: true }), ligadas), { tipo: 'cena', indice: 0 });
  assert.equal(acaoDaTecla(tecla({ key: '7', code: 'Digit7', altKey: true }), ligadas), null);
  assert.equal(acaoDaTecla(tecla({ key: '1', code: 'Digit1' }), ligadas), null);
  assert.equal(acaoDaTecla(tecla({ key: 'v', ctrlKey: true }), ligadas), null);
  assert.equal(acaoDaTecla(tecla({ key: '1', code: 'Digit1', altKey: true, ctrlKey: true }), ligadas), null);
  assert.equal(acaoDaTecla(tecla({ key: 'm', repeat: true }), ligadas), null);
});

test('as letras desligadas não agem; as cenas seguem', () => {
  const semLetras = { letras: false, cenas: 6 };
  assert.equal(acaoDaTecla(tecla({ key: 'm' }), semLetras), null);
  assert.deepEqual(acaoDaTecla(tecla({ code: 'Digit2', altKey: true }), semLetras), { tipo: 'cena', indice: 1 });
});

const AGORA = 1_800_000_000_000;
const ultimo = (parte: Partial<UltimoEstudio> = {}): UltimoEstudio => ({ em: AGORA, webinarId: null, cenaId: 'cena-camera', bannerId: 'b1', tickerId: null, cronometro: null, oferta: false, ...parte });

test('o programa como o estúdio abre não gera retrato; o resto sim', () => {
  assert.equal(retratoDoPrograma({ sceneId: 'cena-camera', graficos: graficosVazios() }, relogioParado(300), null, AGORA), null);
  const comCena = retratoDoPrograma({ sceneId: 'cena-tela', graficos: graficosVazios() }, relogioParado(300), 'w1', AGORA);
  assert.equal(comCena?.cenaId, 'cena-tela');
  assert.equal(comCena?.webinarId, 'w1');
});

test('só volta o que é recente, do mesmo webinar e bem formado', () => {
  const ida = JSON.parse(JSON.stringify(ultimo({ cronometro: { titulo: 'Começa em', relogio: { duracao: 300, fimEm: AGORA + 60_000, restante: 300 } } })));
  assert.deepEqual(sanearUltimo(ida, null, AGORA + 1000), ida);
  assert.equal(sanearUltimo(ida, 'w1', AGORA), null);
  assert.equal(sanearUltimo(ida, null, AGORA + 13 * 3600_000), null);
  assert.equal(sanearUltimo({ em: AGORA, webinarId: null, cenaId: 'cena-grade' }, null, AGORA), null);
  assert.equal(sanearUltimo('lixo', null, AGORA), null);
  assert.equal(sanearUltimo({ ...ida, cronometro: { relogio: { duracao: 'x' } } }, null, AGORA)?.cronometro, null);
});

test('a frase diz o que volta, e que a cena com tela espera por ela', () => {
  assert.equal(fraseDoUltimo(ultimo({ tickerId: 't', oferta: true }), false), 'Da última vez, o programa tinha o banner, o letreiro e a oferta.');
  assert.equal(fraseDoUltimo(ultimo({ bannerId: null, cenaId: 'cena-tela' }), false), 'A cena “Só a tela” volta quando você compartilhar a tela.');
  assert.equal(fraseDoUltimo(ultimo({ bannerId: null, cenaId: 'cena-tela' }), true), 'Da última vez, o programa tinha a cena “Só a tela”.');
});

test('cada tela tem um endereço que volta para ela, e um título próprio', () => {
  const visoes = ['dashboard', 'studio', 'webinars', 'channels', 'settings', 'billing', 'profile', 'super-admin'] as const;
  for (const v of visoes) assert.deepEqual(telaDoEndereco(enderecoDaTela(v)), { visao: v, webinarId: null });
  assert.equal(new Set(visoes.map((v) => tituloDaTela(v))).size, visoes.length);
  assert.deepEqual(telaDoEndereco(enderecoDaTela('studio', 'abc-123')), { visao: 'studio', webinarId: 'abc-123' });
  assert.deepEqual(telaDoEndereco('/canais/'), { visao: 'channels', webinarId: null });
  assert.equal(telaDoEndereco('/nao-existe'), null);
  assert.equal(telaDoEndereco('/sala/abc'), null);
  assert.equal(tituloDaTela('studio', 'Aula 3'), 'Aula 3 · Estúdio · PwStreamer');
});
