// O palco contado à sala: o convidado sabe se está no ar, e quem opera sabe quem saiu do palco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanearPalco, type PalcoDaSala, type PessoaDaSala } from '../../src/lib/sala/malha.ts';
import {
  avisoDeSaida,
  leituraDaLigacao,
  leituraDaSituacao,
  leituraDoLugar,
  lugarDoConvidado,
  presencaNoPrograma,
  presencasDoPrograma,
  situacaoDoConvidado,
} from '../../src/lib/sala/palco.ts';

const pessoa = (parte: Partial<PessoaDaSala>): PessoaDaSala => ({
  id: 'x',
  nome: 'Ana',
  anfitriao: false,
  mudo: false,
  semVideo: false,
  ligacao: 'ligada',
  camera: null,
  tela: null,
  palco: null,
  ...parte,
});
const palco = (parte: Partial<PalcoDaSala> = {}): PalcoDaSala => ({ noPalco: [], noPrograma: [], soVoz: [], silenciados: [], aoVivo: false, gravando: false, ...parte });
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
  assert.deepEqual(p, { noPalco: ['a'], noPrograma: [], soVoz: [], silenciados: [], aoVivo: false, gravando: true });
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
  assert.equal(direto?.frase, 'Estava no programa, ao vivo. O programa segue só com você.');
  assert.match(avisoDeSaida({ ...base, direto: true, ficaramNoPalco: 1 })?.frase ?? '', /segue com quem ficou/);
  assert.match(avisoDeSaida({ ...base, direto: false, aoVivo: false })?.frase ?? '', /^Estava no programa\. O programa mostra "Saiu da sala" no lugar de Ana até o próximo corte\.$/);
  assert.match(avisoDeSaida({ ...base, estavaNoPrograma: false, direto: false })?.frase ?? '', /fora do programa/);
});

test('o cartão diz quando o público só ouve, só vê, ou não recebe quem está no palco', () => {
  const retrato = (parte: Partial<PalcoDaSala>) => palco(parte);
  assert.equal(lugarDoConvidado('eu', retrato({})), 'conversa');
  assert.equal(lugarDoConvidado('eu', retrato({ noPalco: ['eu'], noPrograma: ['eu'] })), 'no-programa');
  assert.equal(lugarDoConvidado('eu', retrato({ noPalco: ['eu'], noPrograma: ['eu'], soVoz: ['eu'] })), 'so-a-voz');
  assert.equal(lugarDoConvidado('eu', retrato({ noPalco: ['eu'], noPrograma: ['eu'], silenciados: ['eu'] })), 'sem-som');
  assert.equal(lugarDoConvidado('eu', retrato({ noPalco: ['eu'], noPrograma: ['outro'] })), 'fora-do-programa');
  // Mesa de corte: saiu do palco, mas o programa só muda no corte
  assert.equal(lugarDoConvidado('eu', retrato({ noPrograma: ['eu'] })), 'ate-o-corte');
  assert.equal(leituraDoLugar('so-a-voz', true).tom, 'aviso');
  assert.match(leituraDoLugar('fora-do-programa', false).frase, /corte/);
});

test('na cena que mostra só a tela os convidados são ouvidos; silenciado ali, não está no programa', () => {
  assert.deepEqual(presencasDoPrograma(['a', 'b'], true, ['b']), { noPrograma: ['a', 'b'], soVoz: [] });
  assert.deepEqual(presencasDoPrograma(['a', 'b'], false, ['b']), { noPrograma: ['a'], soVoz: ['a'] });
});

test('o convidado sabe se o público o vê, o ouve, ou os dois', () => {
  const no = (parte: Partial<PalcoDaSala>) => presencaNoPrograma('eu', [anfitriao(palco({ noPrograma: ['eu'], ...parte }))]);
  assert.deepEqual(no({}), { visto: true, ouvido: true });
  assert.deepEqual(no({ soVoz: ['eu'] }), { visto: false, ouvido: true });
  assert.deepEqual(no({ silenciados: ['eu'] }), { visto: true, ouvido: false });
  assert.match(leituraDaSituacao('no-ar', no({ soVoz: ['eu'] })).frase, /ouvindo você, mas não vê/);
  assert.match(leituraDaSituacao('no-ar', no({ silenciados: ['eu'] })).frase, /vendo você, mas não ouve/);
  assert.match(leituraDaSituacao('no-ar', no({})).frase, /vendo e ouvindo/);
});

test('sem ligação com quem opera, a página não diz "no ar" nem "bastidor"', () => {
  const noAr = palco({ noPrograma: ['eu'], aoVivo: true });
  assert.equal(situacaoDoConvidado('eu', [{ ...anfitriao(noAr), ligacao: 'conectando' }]), 'conectando');
  assert.equal(situacaoDoConvidado('eu', [{ ...anfitriao(noAr), ligacao: 'falhou' }]), 'sem-ligacao');
  // Duas abas de quem opera: basta uma ligada
  assert.equal(situacaoDoConvidado('eu', [{ ...anfitriao(null), ligacao: 'falhou' }, { ...anfitriao(noAr), id: 'h2' }]), 'no-ar');
  assert.equal(leituraDaLigacao('ligada'), null);
  assert.equal(leituraDaLigacao('falhou')?.palavra, 'Sem conexão');
});
