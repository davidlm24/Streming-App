// O que o painel e o estúdio dizem antes de entrar ao vivo. As regras são
// puras e as mesmas nos dois lugares: é aqui que se garante que uma conta sem
// plano não ouve "Pronto para entrar ao vivo", e que permissão dada não passa
// por aparelho presente.
//
// Uso: `npm run test:cliente`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impedimentoDoAr, linhaDaTransmissao, linhaDosAparelhos, type SituacaoDoAr } from '../../src/lib/prontidao.ts';

const pronta: SituacaoDoAr = { transmissaoDisponivel: true, contaSemPlano: false, canaisProntos: 2, algumLigado: true };

test('com motor, plano e canais, nada impede e o painel diz pronto', () => {
  assert.equal(impedimentoDoAr(pronta), null);
  const linha = linhaDaTransmissao(pronta);
  assert.equal(linha.ok, true);
  assert.match(linha.frase, /Pronto para entrar ao vivo em 2 canais/);
});

test('conta sem plano: o estúdio impede e o painel não diz pronto', () => {
  const semPlano = { ...pronta, contaSemPlano: true };
  assert.match(impedimentoDoAr(semPlano) ?? '', /sem um plano ativo/);
  const linha = linhaDaTransmissao(semPlano);
  assert.equal(linha.ok, false);
  assert.equal(linha.acao, 'planos');
  assert.doesNotMatch(linha.frase, /Pronto/);
  // Ensaiar e gravar continuam: a frase diz isso
  assert.match(linha.frase, /ensaia e grava/);
});

test('sem plano também enquanto o servidor não respondeu se transmite', () => {
  const semPlano = { ...pronta, transmissaoDisponivel: null, contaSemPlano: true };
  assert.match(impedimentoDoAr(semPlano) ?? '', /sem um plano ativo/);
  assert.equal(linhaDaTransmissao(semPlano).ok, false);
});

test('o motor ausente vem antes do plano, e o plano antes dos canais', () => {
  const tudoFalta: SituacaoDoAr = { transmissaoDisponivel: false, contaSemPlano: true, canaisProntos: 0, algumLigado: false };
  assert.match(impedimentoDoAr(tudoFalta) ?? '', /não está configurada/);
  assert.match(impedimentoDoAr({ ...tudoFalta, transmissaoDisponivel: true }) ?? '', /sem um plano ativo/);
  assert.match(impedimentoDoAr({ ...tudoFalta, transmissaoDisponivel: true, contaSemPlano: false }) ?? '', /Nenhum canal ligado/);
  assert.match(
    impedimentoDoAr({ ...tudoFalta, transmissaoDisponivel: true, contaSemPlano: false, algumLigado: true }) ?? '',
    /Falta o servidor ou a chave/,
  );
});

test('permissão liberada sem câmera nem microfone não é "liberados"', () => {
  const linha = linhaDosAparelhos('liberada', { camera: false, microfone: false });
  assert.equal(linha?.ok, false);
  assert.match(linha?.frase ?? '', /Nenhuma câmera nem microfone/);
  assert.match(linhaDosAparelhos('liberada', { camera: false, microfone: true })?.frase ?? '', /Nenhuma câmera/);
  assert.match(linhaDosAparelhos('liberada', { camera: true, microfone: false })?.frase ?? '', /Nenhum microfone/);
});

test('com os dois aparelhos presentes, liberados', () => {
  const linha = linhaDosAparelhos('liberada', { camera: true, microfone: true });
  assert.deepEqual(linha, { ok: true, frase: 'Câmera e microfone liberados neste navegador.' });
});

test('sem a lista de aparelhos, a linha fala só da permissão', () => {
  assert.match(linhaDosAparelhos('liberada', null)?.frase ?? '', /permitidos/);
});

test('antes da permissão, a falta de aparelhos não é afirmada', () => {
  // Alguns navegadores escondem a lista antes da permissão: a ausência seria engano
  assert.match(linhaDosAparelhos('a-pedir', { camera: false, microfone: false })?.frase ?? '', /vai pedir permissão/);
  assert.match(linhaDosAparelhos('bloqueada', { camera: false, microfone: false })?.frase ?? '', /bloqueados/);
  assert.equal(linhaDosAparelhos('desconhecida', { camera: false, microfone: false }), null);
});
