// Quem recebe a live comparado com o plano do webinar, e a agenda em grupos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Destination } from '../../src/types.ts';
import { assinaturaDosDestinos, fraseDaDivergencia, resumoDosDestinos } from '../../src/lib/destinos.ts';
import { JANELA_DA_LIVE_MS, contagem, organizarAgenda } from '../../src/lib/agenda.ts';

const canal = (p: Partial<Destination> & { id: string; platform: string }): Destination => ({
  name: '', avatarUrl: '', selected: true, streamUrl: 'rtmp://servidor/app', streamKey: 'chave-1234', ...p,
});

test('sem plano, só a lista de quem recebe', () => {
  const r = resumoDosDestinos([canal({ id: 'a', platform: 'youtube', name: 'Doces' }), canal({ id: 'b', platform: 'twitch', selected: false })]);
  assert.equal(r.temPlano, false);
  assert.equal(r.confere, true);
  assert.deepEqual(r.recebem, [{ id: 'a', plataforma: 'youtube', nome: 'Doces' }]);
  assert.equal(fraseDaDivergencia(r), null);
});

test('planejado e sem chave falta; ligado fora do plano sobra', () => {
  const canais = [
    canal({ id: 'yt', platform: 'youtube', name: 'Doces da Marina' }),
    canal({ id: 'fb', platform: 'facebook', name: 'Marina', streamKey: '' }),
    canal({ id: 'tw', platform: 'twitch', name: 'Loja' }),
  ];
  const r = resumoDosDestinos(canais, ['YouTube', 'Facebook']);
  assert.equal(r.confere, false);
  assert.deepEqual(r.recebem.map((x) => x.id), ['yt', 'tw']);
  assert.deepEqual(r.faltando, [{ plataforma: 'facebook', nomePlanejado: 'Facebook', motivo: 'incompleto', detalhe: 'sem chave', canalId: 'fb' }]);
  assert.deepEqual(r.extras.map((x) => x.id), ['tw']);
  assert.equal(fraseDaDivergencia(r), 'Facebook estava no plano e não vai receber: sem chave. Loja não estava no plano e vai receber.');
});

test('desligado, não conectado, e duas contas da mesma plataforma', () => {
  const canais = [
    canal({ id: 'yt1', platform: 'youtube', name: 'Canal A' }),
    canal({ id: 'yt2', platform: 'youtube', name: 'Canal B' }),
    canal({ id: 'fb', platform: 'facebook', selected: false }),
  ];
  const r = resumoDosDestinos(canais, ['YouTube', 'Facebook', 'Twitch']);
  assert.deepEqual(r.recebem.map((x) => x.nome), ['Canal A', 'Canal B']);
  assert.deepEqual(r.faltando.map((f) => [f.plataforma, f.motivo]), [['facebook', 'desligado'], ['twitch', 'nao-conectado']]);
  assert.equal(r.extras.length, 0);
});

test('nome antigo desconhecido fica como está, sem palpite', () => {
  const r = resumoDosDestinos([canal({ id: 'yt', platform: 'youtube' })], ['YouTube', 'Rádio da Vila']);
  assert.deepEqual(r.desconhecidas, ['Rádio da Vila']);
  assert.equal(r.confere, false);
  assert.match(fraseDaDivergencia(r) ?? '', /"Rádio da Vila"/);
});

test('a assinatura muda com a chave e com quem entra, e não guarda a chave', () => {
  const base = [canal({ id: 'a', platform: 'youtube', streamKey: 'segredo-abcdef' })];
  const a = assinaturaDosDestinos(base);
  assert.equal(a, assinaturaDosDestinos([...base, canal({ id: 'b', platform: 'twitch', selected: false })]));
  assert.notEqual(a, assinaturaDosDestinos([canal({ id: 'a', platform: 'youtube', streamKey: 'segredo-abcdeg' })]));
  assert.notEqual(a, assinaturaDosDestinos([...base, canal({ id: 'b', platform: 'twitch' })]));
  assert.ok(!a.includes('segredo-abcdef'));
});

const H = 60 * 60 * 1000;
const AGORA = Date.parse('2026-12-16T20:00:00Z');
const w = (id: string, quando?: number) => ({ id, startsAt: quando === undefined ? undefined : new Date(quando).toISOString() });

test('a próxima é a mais cedo que não passou, não a mais antiga da lista', () => {
  const a = organizarAgenda([w('setembro', AGORA - 90 * 24 * H), w('amanha', AGORA + 24 * H), w('hoje', AGORA + 2 * H)], AGORA);
  assert.equal(a.proxima?.id, 'hoje');
  assert.deepEqual(a.proximos.map((x) => x.id), ['amanha']);
  assert.deepEqual(a.anteriores.map((x) => x.id), ['setembro']);
});

test('a que começou há pouco continua sendo a próxima; depois da janela vai para as anteriores', () => {
  assert.equal(organizarAgenda([w('agora', AGORA - H)], AGORA).proxima?.id, 'agora');
  assert.equal(organizarAgenda([w('agora', AGORA - H)], AGORA).proximaComecou, true);
  const passada = organizarAgenda([w('antes', AGORA - JANELA_DA_LIVE_MS - 1)], AGORA);
  assert.equal(passada.proxima, undefined);
  assert.deepEqual(passada.anteriores.map((x) => x.id), ['antes']);
});

test('sem data: grupo próprio; vira a próxima só sem nenhuma datada pela frente', () => {
  const comDatada = organizarAgenda([w('livre'), w('futura', AGORA + H)], AGORA);
  assert.equal(comDatada.proxima?.id, 'futura');
  assert.deepEqual(comDatada.semData.map((x) => x.id), ['livre']);
  const so = organizarAgenda([w('livre'), w('velha', AGORA - 100 * H)], AGORA);
  assert.equal(so.proxima?.id, 'livre');
  assert.equal(so.proximaSemData, true);
});

test('contagem', () => {
  assert.equal(contagem(new Date(AGORA + 2 * H + 14 * 60_000).toISOString(), AGORA), 'Começa em 2 h 14 min');
  assert.equal(contagem(new Date(AGORA + 8 * 60_000).toISOString(), AGORA), 'Começa em 8 min');
  assert.equal(contagem(new Date(AGORA - 12 * 60_000).toISOString(), AGORA), 'Começou há 12 min');
  assert.equal(contagem(new Date(AGORA + 30 * H).toISOString(), AGORA), null);
  assert.equal(contagem(undefined, AGORA), null);
});
