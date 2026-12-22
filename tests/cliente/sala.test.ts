// A grade do palco e o token da sala: o que dá para conferir sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_PADRAO, CENAS, FONTE_TELA, lugarDoCanto, mostraPessoas } from '../../src/lib/cenas.ts';
import { ALTURA_DO_PALCO, LARGURA_DO_PALCO, caixasComConvidados, caixasDaGrade, type Caixa } from '../../src/lib/palco/medidas.ts';
import { TOKEN_DE_SALA, acertoDoToken, novoTokenDeSala } from '../../src/lib/sala/token.ts';

test('a grade dá uma caixa 16:9 por pessoa, dentro do palco e sem sobreposição', () => {
  for (let n = 1; n <= 12; n++) {
    const caixas = caixasDaGrade(n);
    assert.equal(caixas.length, n, `${n} pessoas`);
    for (const c of caixas) {
      assert.ok(c.x >= -0.01 && c.y >= -0.01 && c.x + c.w <= LARGURA_DO_PALCO + 0.01 && c.y + c.h <= ALTURA_DO_PALCO + 0.01, `${n}: dentro do palco`);
      assert.ok(Math.abs(c.w / c.h - 16 / 9) < 0.01, `${n}: 16:9`);
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = caixas[i];
        const b = caixas[j];
        const separadas = a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
        assert.ok(separadas, `${n}: as caixas ${i} e ${j} não se cobrem`);
      }
  }
});

test('uma pessoa fica com o palco inteiro; duas, lado a lado do mesmo tamanho', () => {
  assert.deepEqual(caixasDaGrade(1), [{ x: 0, y: 0, w: LARGURA_DO_PALCO, h: ALTURA_DO_PALCO }]);
  const [a, b] = caixasDaGrade(2);
  assert.equal(Math.round(a.w), Math.round(b.w));
  assert.equal(a.y, b.y);
  assert.ok(a.x < b.x);
});

test('a última fileira incompleta fica centrada, como no Meet', () => {
  const tres = caixasDaGrade(3);
  const sozinha = tres[2];
  const centro = sozinha.x + sozinha.w / 2;
  assert.ok(Math.abs(centro - LARGURA_DO_PALCO / 2) < 1, `centro em ${centro}`);
});

test('o token da sala é imprevisível e tem a forma que a rota aceita', () => {
  const a = novoTokenDeSala();
  const b = novoTokenDeSala();
  assert.ok(TOKEN_DE_SALA.test(a) && TOKEN_DE_SALA.test(b));
  assert.notEqual(a, b);
  assert.equal(TOKEN_DE_SALA.test('abc'), false);
  assert.equal(TOKEN_DE_SALA.test(`${a.slice(0, 31)}G`), false, 'nada fora de hex');
});

const dentro = (c: Caixa) => c.x >= -0.01 && c.y >= -0.01 && c.x + c.w <= LARGURA_DO_PALCO + 0.01 && c.y + c.h <= ALTURA_DO_PALCO + 0.01;
const separadas = (a: Caixa, b: Caixa) => a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;

test('toda cena com gente mostra todos os convidados, dentro do palco e sem cobrir ninguém', () => {
  for (const cena of CENAS.filter((c) => mostraPessoas(c.fontes))) {
    const temTela = cena.fontes.includes(FONTE_TELA);
    for (let n = 1; n <= 11; n++) {
      const { tela, pessoas, emCard } = caixasComConvidados(cena.layout, { temTela, convidados: n, card: CARD_PADRAO });
      assert.equal(pessoas.length, n + 1, `${cena.nome}, ${n}: quem opera e os convidados`);
      assert.equal(tela !== null, temTela, `${cena.nome}: a tela`);
      for (const c of pessoas) assert.ok(dentro(c) && c.w > 60, `${cena.nome}, ${n}: dentro do palco e legível`);
      pessoas.forEach((a, i) => pessoas.slice(i + 1).forEach((b) => assert.ok(separadas(a, b), `${cena.nome}, ${n}: ninguém cobre ninguém`)));
      if (tela && !emCard) for (const c of pessoas) assert.ok(separadas(c, tela), `${cena.nome}, ${n}: a tela fica livre`);
    }
  }
});

test('os cards dos convidados cabem em qualquer canto, tamanho e formato do card de quem opera', () => {
  for (const formato of ['rounded', 'compact', 'circle'] as const)
    for (const escala of [0.6, 1, 1.8])
      for (const canto of ['cima-esquerda', 'cima-direita', 'baixo-esquerda', 'baixo-direita'] as const) {
        const base = { ...CARD_PADRAO, formato, escala };
        const card = { ...base, ...lugarDoCanto(base, canto) };
        for (const n of [1, 3, 7, 11]) {
          const { pessoas } = caixasComConvidados('picture-in-picture', { temTela: true, convidados: n, card });
          assert.equal(pessoas.length, n + 1, `${formato} ${escala} ${canto} ${n}`);
          assert.ok(pessoas.every(dentro), `${formato} ${escala} ${canto} ${n}: dentro do palco`);
          pessoas.forEach((a, i) => pessoas.slice(i + 1).forEach((b) => assert.ok(separadas(a, b), `${formato} ${escala} ${canto} ${n}: separados`)));
        }
      }
});

test('o link da sala é o da conta: este navegador segue o dela, ou grava o seu quando ela não tem', () => {
  assert.equal(acertoDoToken('a', 'a', true), 'nada');
  assert.equal(acertoDoToken('b', 'a', true), 'seguir-a-conta');
  assert.equal(acertoDoToken('b', 'a', false), 'seguir-a-conta');
  assert.equal(acertoDoToken(null, 'a', true), 'gravar-na-conta');
  // Antes de o banco responder, "sem link" não é resposta: gravar apagaria o de outro computador
  assert.equal(acertoDoToken(null, 'a', false), 'nada');
});
