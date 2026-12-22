// O palco contado à sala: o convidado sabe se está no ar, e quem opera sabe quem saiu do palco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanearPalco, type PalcoDaSala, type PessoaDaSala } from '../../src/lib/sala/malha.ts';
import { avisoDeSaida, leituraDoLugar, lugarDoConvidado, situacaoDoConvidado } from '../../src/lib/sala/palco.ts';

const pessoa = (parte: Partial<PessoaDaSala>): PessoaDaSala => ({
  id: 'x',
  nome: 'Ana',
  anfitriao: false,
  mudo: false,
  semVideo: false,
  camera: null,
  tela: null,
  palco: null,
  ...parte,
});
const palco = (parte: Partial<PalcoDaSala> = {}): PalcoDaSala => ({ noPalco: [], noPrograma: [], aoVivo: false, gravando: false, ...parte });
const anfitriao = (p: PalcoDaSala | null) => pessoa({ id: 'h', nome: 'Quem opera', anfitriao: true, palco: p });

test('sem quem opera, ou com uma versão que não conta o palco, o convidado não ouve um palpite', () => {
  assert.equal(situacaoDoConvidado('eu', []), 'sem-anfitriao');
  assert.equal(situacaoDoConvidado('eu', [pessoa({ id: 'outro' })]), 'sem-anfitriao');
  assert.equal(situacaoDoConvidado('eu', [anfitriao(null)]), 'desconhecida');
});

test('bastidor, palco, programa, gravando e no ar', () => {
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco())]), 'bastidor');
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco({ noPalco: ['eu'] }))]), 'no-palco');
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco({ noPalco: ['eu'], noPrograma: ['eu'] }))]), 'no-programa');
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco({ noPrograma: ['eu'], gravando: true }))]), 'gravando');
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco({ noPrograma: ['eu'], aoVivo: true, gravando: true }))]), 'no-ar');
  // A live no ar sem o convidado no programa: ele segue no bastidor
  assert.equal(situacaoDoConvidado('eu', [anfitriao(palco({ noPrograma: ['outro'], aoVivo: true }))]), 'bastidor');
});

test('duas abas de quem opera: vale a que mais expõe o convidado', () => {
  const pessoas = [anfitriao(palco()), pessoa({ id: 'h2', anfitriao: true, palco: palco({ noPrograma: ['eu'], aoVivo: true }) })];
  assert.equal(situacaoDoConvidado('eu', pessoas), 'no-ar');
});

test('o palco que chega de outro navegador é saneado', () => {
  assert.equal(sanearPalco(null), null);
  assert.equal(sanearPalco('no ar'), null);
  const p = sanearPalco({ noPalco: ['a', 7, '', 'x'.repeat(65)], noPrograma: 'a', aoVivo: 'sim', gravando: true });
  assert.deepEqual(p, { noPalco: ['a'], noPrograma: [], aoVivo: false, gravando: true });
  const muitos = sanearPalco({ noPalco: Array.from({ length: 40 }, (_, i) => `id${i}`) });
  assert.ok(muitos && muitos.noPalco.length <= 16);
});

test('a saída de quem estava no bastidor não rende aviso', () => {
  assert.equal(avisoDeSaida({ nome: 'Ana', estavaNoPalco: false, estavaNoPrograma: false, direto: true, ficaramNoPalco: 0, aoVivo: true }), null);
});

test('a saída de quem estava no programa diz o que o programa mostra agora', () => {
  const base = { nome: 'Ana', estavaNoPalco: true, estavaNoPrograma: true, ficaramNoPalco: 0, aoVivo: true };
  const direto = avisoDeSaida({ ...base, direto: true });
  assert.equal(direto?.titulo, 'Ana saiu da sala');
  assert.equal(direto?.frase, 'Estava no programa, ao vivo. O programa voltou para a sua câmera.');
  assert.match(avisoDeSaida({ ...base, direto: true, ficaramNoPalco: 1 })?.frase ?? '', /segue na Grade com quem ficou/);
  assert.match(avisoDeSaida({ ...base, direto: false, aoVivo: false })?.frase ?? '', /^Estava no programa\. O programa mostra "Saiu da sala" no lugar de Ana até o próximo corte\.$/);
  assert.match(avisoDeSaida({ ...base, estavaNoPrograma: false, direto: false })?.frase ?? '', /fora do programa/);
});

test('estar no palco não é estar no programa: o cartão diz quando a cena esconde o convidado', () => {
  assert.equal(lugarDoConvidado('eu', [], []), 'conversa');
  assert.equal(lugarDoConvidado('eu', ['eu'], ['eu']), 'no-programa');
  assert.equal(lugarDoConvidado('eu', ['eu'], ['outro']), 'fora-do-programa');
  // Mesa de corte: saiu do palco, mas o programa só muda no corte
  assert.equal(lugarDoConvidado('eu', [], ['eu']), 'ate-o-corte');
  const fora = leituraDoLugar('fora-do-programa', true);
  assert.equal(fora.tom, 'aviso');
  assert.match(fora.frase, /não aparece nem é ouvido.*cena Grade/);
  assert.match(leituraDoLugar('fora-do-programa', false).frase, /corte/);
});
