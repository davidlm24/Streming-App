// O portão de contraste (scripts/contrast-gate.mjs) é o que impede uma cor
// ilegível de entrar. Aqui se prova que ele reprova quando deve: a superfície
// translúcida é medida nos dois extremos e no gêmeo sólido, e o que não vira cor
// é falha, nunca um par a menos na conta.
//
// Uso: `npm run test:cliente`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  afirmarDeclaracaoUnica, afirmarLuzDePalco, afirmarVidro, compor, corDaLuminancia, hexDe, lerEscopos, luminance, ratio,
  resolve, rgbaDe, verificarManifesto,
} from '../../scripts/lib/contraste.mjs';

const PORTAO = fileURLToPath(new URL('../../scripts/contrast-gate.mjs', import.meta.url));
const CSS_REAL = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8');

const TOKENS = {
  '--poco': '#060607',
  '--luz-teto': '0.019',
  '--vidro-brilho': '0.42',
  '--preto': '#000000',
  '--branco': '#FFFFFF',
  '--ilha': 'rgb(44 44 52 / 0.38)',
  '--ilha-solida': '#1B1B1E',
  '--vidro': 'rgb(30 30 36 / 0.66)',
  '--vidro-solido': '#26262B',
  '--tinta': '#AAAAAD',
  '--color-sig': '#D91F2D',
};
const MANIFESTO = {
  fundos: {
    sala: { min: '--poco', teto: '--luz-teto' },
    imagem: { min: '--preto', max: '--branco', brilho: '--vidro-brilho' },
  },
  superficies: {
    ilha: { paradas: [['--ilha']], sobre: 'sala', gemeo: ['--ilha-solida'] },
    vidro: { paradas: [['--vidro']], sobre: 'imagem', gemeo: ['--vidro-solido'] },
  },
  pares: [['--tinta', ['ilha', 'vidro'], 4.5, 'texto de apoio']],
};
const medir = (troca: Record<string, string>) => verificarManifesto({ ...TOKENS, ...troca }, MANIFESTO);
/** Os casos reprovados, como "superfície caso". */
const reprovados = (r: ReturnType<typeof medir>) => r.rows.filter((row) => !row.ok).map((row) => `${row.surf} ${row.caso}`);

/** Roda o portão de verdade sobre um CSS, numa pasta temporária. */
const rodar = (css: string) => {
  const pasta = mkdtempSync(join(tmpdir(), 'portao-'));
  try {
    mkdirSync(join(pasta, 'src'));
    writeFileSync(join(pasta, 'src', 'index.css'), css);
    const r = spawnSync(process.execPath, [PORTAO], { cwd: pasta, encoding: 'utf8' });
    return { codigo: r.status, saida: r.stdout + r.stderr };
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
};
/** O CSS real com um token do console trocado. */
const comNoConsole = (token: string, valor: string) => {
  const inicio = CSS_REAL.search(/^\[data-surface="console"\]\s*\{/m);
  const antes = CSS_REAL.slice(0, inicio);
  const depois = CSS_REAL.slice(inicio);
  const trocado = depois.replace(new RegExp(`(\\s${token}:\\s*)[^;]+;`), `$1${valor};`);
  assert.notEqual(trocado, depois, `${token} não está no escopo do console`);
  return antes + trocado;
};

/** O CSS real com um trecho trocado. O trecho tem de estar lá, uma vez só. */
const comTrecho = (de: string, para: string) => {
  assert.equal(CSS_REAL.split(de).length, 2, `"${de}" não aparece uma vez só no index.css`);
  return CSS_REAL.replace(de, () => para);
};

test('a razão do preto com o branco é 21, o valor publicado', () => {
  assert.equal(ratio('#000000', '#FFFFFF'), 21);
  assert.equal(ratio('#FFFFFF', '#000000'), 21);
});

test('só as duas formas que o CSS aceita são cor: espaços ou vírgulas, nunca as duas', () => {
  for (const [valor, cor] of [
    ['rgb(30 30 36)', [30, 30, 36, 1]],
    ['rgb(30 30 36 / 0.66)', [30, 30, 36, 0.66]],
    ['rgb(30 30 36/.66)', [30, 30, 36, 0.66]],
    ['rgb(30, 30, 36)', [30, 30, 36, 1]],
    ['rgba(30,30,36,0.66)', [30, 30, 36, 0.66]],
    ['rgb(255 255 255 / 1)', [255, 255, 255, 1]],
  ] as [string, number[]][]) {
    assert.deepEqual(rgbaDe(valor, {}), cor, valor);
  }
  for (const valor of [
    'rgb(30 30 36, 0.66)', 'rgba(30, 30, 36 / 0.66)', 'rgb(30, 30 36 / 0.66)', 'rgb(30 30, 36)', 'rgb(30 30 36 0.66)',
    'rgb(300 30 36)', 'rgb(30, 30, 256)', 'rgb(30 30 36 / 66)', 'rgb(30, 30, 36, 1.1)', 'rgb(1.2.3 30 36)',
  ]) {
    assert.equal(rgbaDe(valor, {}), null, valor);
  }
});

test('a pilha é misturada de baixo para cima sobre o fundo', () => {
  const cor = (valor: string) => rgbaDe(valor, {})!;
  assert.equal(hexDe(compor([], [6, 6, 7])), '#060607');
  assert.equal(hexDe(compor([cor('rgb(255 255 255 / 0.5)')], [0, 0, 0])), '#808080');
  // A camada opaca de cima cobre tudo; a mesma, embaixo, é coberta em parte
  assert.equal(hexDe(compor([cor('rgb(255 255 255 / 0.5)'), cor('#102030')], [0, 0, 0])), '#102030');
  assert.equal(hexDe(compor([cor('#000000'), cor('rgb(255 255 255 / 0.5)')], [255, 0, 0])), '#808080');
});

test('a luminância vira um cinza arredondado para cima', () => {
  assert.equal(corDaLuminancia(0), '#000000');
  assert.equal(corDaLuminancia(1), '#FFFFFF');
  assert.equal(corDaLuminancia(0.019), '#262626');
  assert.ok(luminance('#262626') >= 0.019 && luminance('#252525') < 0.019);
  for (const fora of [-0.1, 1.1, Number.NaN]) assert.equal(corDaLuminancia(fora), null, String(fora));
});

test('a superfície translúcida é medida na composição mais escura, na mais clara e no gêmeo', () => {
  const { rows, erros } = medir({});
  assert.deepEqual(erros, []);
  assert.deepEqual(rows.map((row) => [row.surf, row.caso, row.bg, row.ok]), [
    ['ilha', 'mais escura', '#141418', true],
    ['ilha', 'mais clara', '#29292C', true],
    ['ilha', 'gêmeo sólido', '#1B1B1E', true],
    ['vidro', 'mais escura', '#131317', true],
    ['vidro', 'mais clara', '#39393D', true],
    ['vidro', 'gêmeo sólido', '#26262B', true],
  ]);
});

test('o par que só passa no fundo escuro reprova no claro', () => {
  assert.deepEqual(reprovados(medir({ '--vidro-brilho': '0.8' })), ['vidro mais clara']);
});

test('tinta escura reprova no fundo escuro, mesmo passando no claro', () => {
  const r = verificarManifesto(
    { '--preto': '#000000', '--branco': '#FFFFFF', '--um': '1', '--papel': 'rgb(255 255 255 / 0.4)', '--tinta': '#101010' },
    {
      fundos: { foto: { min: '--preto', max: '--branco', brilho: '--um' } },
      superficies: { papel: { paradas: [['--papel']], sobre: 'foto', gemeo: ['--branco'] } },
      pares: [['--tinta', ['papel'], 4.5, 'texto']],
    },
  );
  assert.deepEqual(reprovados(r), ['papel mais escura']);
});

test('o gêmeo sólido ruim reprova, mesmo com o vidro passando', () => {
  assert.deepEqual(reprovados(medir({ '--vidro-solido': '#6C6C6F' })), ['vidro gêmeo sólido']);
});

test('no degradê, a parada ruim reprova mesmo com a outra passando, e é nomeada', () => {
  const r = verificarManifesto(
    { '--topo': '#2C2D32', '--base': '#6C6C6F', '--tinta': '#AAAAAD' },
    { fundos: {}, superficies: { tecla: { paradas: [['--topo'], ['--base']] } }, pares: [['--tinta', ['tecla'], 4.5, 'rótulo']] },
  );
  assert.deepEqual(r.erros, []);
  assert.deepEqual(r.rows.map((row) => [row.caso, row.ok]), [['sólida --topo', true], ['sólida --base', false]]);
  assert.deepEqual(reprovados(r), ['tecla sólida --base']);
});

test('superfície que não vira cor reprova com o token e o valor cru, não é pulada', () => {
  for (const valor of ['color-mix(in srgb, red, blue)', 'oklch(0.3 0.01 286)', '#1B1B1E80', 'rgb(44 44 52 / 38%)', 'rgb(44 44 52, 0.38)', 'rgb(44 44 520 / 0.38)']) {
    const { erros } = medir({ '--ilha': valor });
    assert.equal(erros.length, 1, valor);
    assert.ok(erros[0].includes(`--ilha = ${valor}`), erros[0]);
  }
  // Seguindo os var() até onde o valor deixa de existir
  assert.match(medir({ '--ilha': 'var(--nada)' }).erros[0], /--ilha = --nada = \(não existe\) não vira cor/);
});

test('tinta, gêmeo e fundo que não viram cor também reprovam', () => {
  const casos: [Record<string, string>, RegExp][] = [
    [{ '--tinta': 'rgb(255 255 255 / 0.6)' }, /tinta --tinta = rgb\(255 255 255 \/ 0\.6\) não vira cor/],
    [{ '--ilha-solida': 'rgb(27 27 30 / 0.9)' }, /ilha: o gêmeo sólido não é opaco/],
    [{ '--poco': 'transparent' }, /fundo sala: --poco = transparent/],
    [{ '--luz-teto': 'alto' }, /fundo sala: --luz-teto = alto/],
    [{ '--vidro-brilho': '42%' }, /fundo imagem: --vidro-brilho = 42%/],
  ];
  for (const [troca, esperado] of casos) {
    const { erros } = medir(troca);
    assert.equal(erros.length, 1, String(esperado));
    assert.match(erros[0], esperado);
  }
});

test('declaração errada no manifesto reprova em vez de sumir', () => {
  const com = (superficies: object, onde: string) => verificarManifesto(TOKENS, { ...MANIFESTO, superficies, pares: [['--tinta', [onde], 4.5, 'texto']] }).erros;
  assert.match(com({}, 'menu')[0], /menu: superfície não declarada/);
  assert.match(com({ ilha: { paradas: [['--ilha']], sobre: 'sala' } }, 'ilha')[0], /sem gêmeo sólido/);
  assert.match(com({ ilha: { paradas: [['--ilha']], sobre: 'rua', gemeo: ['--ilha-solida'] } }, 'ilha')[0], /"rua" não foi declarado/);
  assert.match(com({ ilha: { paradas: [['--ilha']] } }, 'ilha')[0], /não é opaco/);
});

test('tinta entre a composição mais escura e a mais clara reprova, mesmo passando nos dois extremos', () => {
  const { rows, erros } = verificarManifesto(
    { '--preto': '#000000', '--branco': '#FFFFFF', '--um': '1', '--quase-nada': 'rgb(0 0 0 / 0)', '--cinza': '#757575' },
    {
      fundos: { foto: { min: '--preto', max: '--branco', brilho: '--um' } },
      superficies: { janela: { paradas: [['--quase-nada']], sobre: 'foto', gemeo: ['--branco'] } },
      pares: [['--cinza', ['janela'], 4.5, 'legenda']],
    },
  );
  assert.ok(rows.every((row) => row.ok), 'os dois extremos passam sozinhos');
  assert.equal(erros.length, 1);
  assert.match(erros[0], /--cinza × janela: a luminância da tinta/);
});

test('o escopo herda do que ele declara, e não direto da raiz', () => {
  const css = `
@theme { --color-n-1: #111111; --color-n-2: #222222; }
:root { --bg: var(--color-n-1); --ink: #EEEEEE; --line: #333333; }
.console { --bg: var(--color-n-2); /* --bg: #ABCDEF; */ --ink: #DDDDDD; }
.palco { --ink: #CCCCCC; }
`;
  const { tokens, ausentes } = lerEscopos(css, {
    raiz: { seletor: /^:root\s*\{/m },
    console: { seletor: /^\.console\s*\{/m, herda: 'raiz' },
    palco: { seletor: /^\.palco\s*\{/m, herda: 'console' },
    papel: { seletor: /^\.papel\s*\{/m, herda: 'raiz' },
  });
  const cor = (escopo: string, token: string) => resolve(tokens[escopo][token], tokens[escopo]);
  assert.equal(cor('raiz', '--bg'), '#111111');
  assert.equal(cor('console', '--bg'), '#222222');
  assert.equal(cor('palco', '--bg'), '#222222', 'do console, e não da raiz');
  assert.equal(cor('palco', '--line'), '#333333', 'da raiz, através do console');
  assert.equal(cor('palco', '--ink'), '#CCCCCC');
  assert.deepEqual(ausentes, ['papel']);
  assert.throws(() => lerEscopos('.a { --x: 1; }', { a: { seletor: /^\.a/, herda: 'b' }, b: { seletor: /^\.b/, herda: 'a' } }), /herança em círculo/);
});

test('o teto da luz passa até 0,019 e reprova acima', () => {
  const afirmar = (teto: string) => afirmarLuzDePalco('', { ...TOKENS, '--luz-teto': teto });
  assert.deepEqual(afirmar('0.019'), []);
  assert.deepEqual(afirmar('0.012'), []);
  assert.match(afirmar('0.0191')[0], /passa do teto da sala/);
  assert.match(afirmar('var(--nada)')[0], /--luz-teto/);
});

test('a moldura do ar precisa de 3:1 contra a sala no teto', () => {
  const afirmar = (ar: string) => afirmarLuzDePalco('', { ...TOKENS, '--color-sig': ar });
  assert.deepEqual(afirmar('#D91F2D'), []);
  assert.match(afirmar('#A81622')[0], /--color-sig #A81622 contra a sala no teto #262626/);
  assert.match(afirmar('red')[0], /--color-sig = red não vira cor/);
});

test('o brightness() tem de ser o último passo do backdrop-filter', () => {
  const afirmar = (css: string) => afirmarLuzDePalco(css, { ...TOKENS, '--trocado': 'brightness(0.42) blur(22px)' });
  assert.deepEqual(afirmar('.vidro { backdrop-filter: blur(22px) saturate(1.5) brightness(var(--vidro-brilho)); }'), []);
  assert.deepEqual(afirmar('.vidro { backdrop-filter: blur(22px) brightness(calc(0.4 + 0.02)); }'), []);
  assert.deepEqual(afirmar('.a { backdrop-filter: blur(3px); } .b { filter: brightness(1.1) blur(2px); }'), []);
  assert.deepEqual(afirmar('/* backdrop-filter: brightness(0.4) blur(2px); */'), []);
  assert.equal(afirmar('.vidro { backdrop-filter: brightness(var(--vidro-brilho)) blur(22px); }').length, 1);
  assert.equal(afirmar('.vidro { backdrop-filter: var(--trocado) }').length, 1);
});

test('um backdrop-filter com um token que não existe reprova', () => {
  const erros = afirmarLuzDePalco('.vidro { backdrop-filter: blur(22px) brightness(var(--luz-nova)); }', TOKENS);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /sobra um var\(\) que o portão não resolve .*--luz-nova/);
  // Declarado na própria regra também não é lido aqui, e por isso não passa calado
  assert.equal(afirmarLuzDePalco('.vidro { --f: brightness(0.42) blur(2px); backdrop-filter: var(--f); }', TOKENS).length, 1);
});

test('a regra do vidro tem de usar o tom e o brilho que os pares medem', () => {
  const vidro = (corpo: string) => `@layer components { :root[data-material="vidro"] .vidro { ${corpo} } }`;
  const TOM = 'background: var(--vidro-tom);';
  const FILTRO = 'backdrop-filter: blur(22px) saturate(1.5) brightness(var(--vidro-brilho));';
  assert.deepEqual(afirmarVidro(vidro(TOM + FILTRO)), []);
  assert.deepEqual(afirmarVidro(CSS_REAL), []);
  const casos: [string, RegExp][] = [
    [`${TOM} backdrop-filter: blur(22px) saturate(1.5);`, /backdrop-filter: blur\(22px\) saturate\(1\.5\), e o último passo/],
    [TOM, /backdrop-filter: \(não existe\)/],
    [`${TOM} backdrop-filter: blur(22px) brightness(0.9);`, /backdrop-filter: blur\(22px\) brightness\(0\.9\)/],
    [`${TOM} backdrop-filter: blur(22px) brightness(var(--luz-nova));`, /brightness\(var\(--luz-nova\)\)/],
    [`background: rgb(30 30 36 / 0.1); ${FILTRO}`, /background: rgb\(30 30 36 \/ 0\.1\), e os pares medem/],
    // A segunda declaração é a que vale
    [`${TOM} ${FILTRO} background: transparent;`, /background: transparent/],
  ];
  for (const [corpo, esperado] of casos) {
    const erros = afirmarVidro(vidro(corpo));
    assert.equal(erros.length, 1, corpo);
    assert.match(erros[0], esperado);
  }
  // A regra de quem não tem desfoque é sólida de propósito, e não faz as vezes da outra
  const semDesfoque = '@supports not (backdrop-filter: blur(1px)) { :root[data-material="vidro"] .vidro { background: var(--vidro-solido); } }';
  assert.deepEqual(afirmarVidro(semDesfoque + vidro(TOM + FILTRO)), []);
  assert.match(afirmarVidro(semDesfoque)[0], /não existe solta \(fora de @supports e @media\)/);
  // O que muda a tela sem mudar a declaração que se lê: a forma longa depois, um
  // !important antes, um segundo filtro, e a mesma regra repetida mais abaixo
  const disfarces: [string, RegExp][] = [
    [vidro(`${TOM} ${FILTRO} background-color: rgb(30 30 36 / 0.1);`), /background: var\(--vidro-tom\); background-color: rgb\(30 30 36 \/ 0\.1\), e os pares medem/],
    [vidro(`background: rgb(30 30 36 / 0.1) !important; ${TOM} ${FILTRO}`), /background: rgb\(30 30 36 \/ 0\.1\) !important; background: var\(--vidro-tom\), e os pares medem/],
    [vidro(`${TOM} ${FILTRO} backdrop-filter: none;`), /backdrop-filter: none, e o último passo/],
    [vidro(TOM + FILTRO) + vidro('background: transparent; backdrop-filter: none;'), /aparece 2 vezes fora de @supports e @media/],
  ];
  for (const [css, esperado] of disfarces) {
    const erros = afirmarVidro(css);
    assert.equal(erros.length, 1, css);
    assert.match(erros[0], esperado);
  }
});

test('um token do v6 é declarado uma vez só no arquivo', () => {
  const css = `
[data-surface="console"] { --realce: rgb(255 255 255 / 0.05); --realce-2: rgb(255 255 255 / 0.085); /* --realce: #000000; */ }
.linha { background: var(--realce); }
`;
  assert.deepEqual(afirmarDeclaracaoUnica(css, ['--realce', '--realce-2']), []);
  const erros = afirmarDeclaracaoUnica(`${css}:root[data-material="vidro"] { --realce: rgb(255 255 255 / 0.5) }`, ['--realce', '--realce-2']);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /^--realce é declarado 2 vezes \(rgb\(255 255 255 \/ 0\.05\) · rgb\(255 255 255 \/ 0\.5\)\)/);
  assert.match(afirmarDeclaracaoUnica(css, ['--poco'])[0], /^--poco é declarado 0 vezes/);
});

test('o portão reprova o vidro sem proteção, a cor inválida e o token declarado de novo', () => {
  const filtro = 'backdrop-filter: blur(22px) saturate(1.5) brightness(var(--vidro-brilho));';
  for (const [css, esperado] of [
    [comTrecho(filtro, 'backdrop-filter: blur(22px) saturate(1.5);'), /FALHA .*\.vidro: backdrop-filter: blur\(22px\) saturate\(1\.5\), e o último passo/],
    [comTrecho(filtro, ''), /FALHA .*\.vidro: backdrop-filter: \(não existe\)/],
    [comNoConsole('--vidro-tom', 'rgb(30 30 36, 0.66)'), /FALHA .*--vidro-tom = rgb\(30 30 36, 0\.66\) não vira cor/],
    [`${CSS_REAL}\n:root[data-material="vidro"] { --vidro-brilho: 1; }\n`, /FALHA {2}--vidro-brilho é declarado 2 vezes \(0\.42 · 1\)/],
  ] as [string, RegExp][]) {
    const { codigo, saida } = rodar(css);
    assert.equal(codigo, 1, String(esperado));
    assert.match(saida, esperado);
  }
});

// A lista do portão (TOKENS_SO_DO_V6) é escrita à mão, e esta é a cópia que a
// vigia: um token que saia de lá sem sair daqui perde a guarda, e este teste diz.
const SO_DO_V6 = [
  '--poco', '--luz-teto', '--vidro-tom', '--vidro-solido', '--vidro-brilho',
  '--ilha-fina', '--ilha-densa', '--ilha-solida', '--realce', '--realce-2',
  '--tecla-topo', '--tecla-base', '--acao-topo', '--acao-base',
  '--lancar-de', '--lancar-meio', '--lancar-para',
  '--perda-fundo', '--perda-fundo-2', '--ar-luz',
];

test('cada token que só o v6 tem reprova se for declarado de novo', () => {
  const deNovo = SO_DO_V6.map((token) => `${token}: 0;`).join(' ');
  const { codigo, saida } = rodar(`${CSS_REAL}\n:root[data-material="vidro"] { ${deNovo} }\n`);
  assert.equal(codigo, 1);
  for (const token of SO_DO_V6) assert.match(saida, new RegExp(`FALHA {2}${token} é declarado 2 vezes`), token);
});

// Os números 225 e 17 são uma guarda: um par que some da conta em silêncio foi
// o defeito que se corrigiu aqui. Ao somar ou aposentar um par de antes do v6,
// mude-os de propósito. Os pares do manifesto v6 são contados à parte.
test('o src/index.css real passa, com os 225 pares de antes do v6', () => {
  const { codigo, saida } = rodar(CSS_REAL);
  assert.match(saida, /\n {2}225 pares verificados · 0 falha\(s\)\n/);
  assert.match(saida, /Sistema v6, luz de palco[\s\S]*pares por uso, \d+ medidas · 0 falha\(s\)/);
  assert.equal(codigo, 0, saida);
});

// Os 17: a mesma guarda, mudada de propósito junto com as listas de pares
test('uma superfície do console que fica translúcida reprova os 17 pares dela pelo nome', () => {
  const { codigo, saida } = rodar(comNoConsole('--surface', 'rgb(44 44 52 / 0.38)'));
  assert.equal(codigo, 1);
  const linhas = saida.split('\n').filter((linha) => linha.includes('! par sem valor'));
  assert.equal(linhas.length, 17);
  assert.ok(linhas.every((linha) => linha.includes('--surface = rgb(44 44 52 / 0.38)')), saida);
  for (const par of ['--ink-lo × --surface', '--sel-line × --surface', '--ok × --ok-fill sobre --surface', '--line-ctl × --surface', '--acento × --surface']) {
    assert.ok(linhas.some((linha) => linha.includes(`${par} (console`)), par);
  }
});

test('mudar um token do v6 para pior reprova o portão', () => {
  for (const [token, valor, esperado] of [
    ['--vidro-brilho', '0.9', /FALHA {2}--ink-lo\s+on vidro \(mais clara\)/],
    ['--luz-teto', '0.05', /--luz-teto = 0\.05 passa do teto da sala/],
    ['--ilha-solida', 'oklch(0.2 0 0)', /superfície ilha: --ilha-solida = oklch\(0\.2 0 0\) não vira cor/],
  ] as [string, string, RegExp][]) {
    const { codigo, saida } = rodar(comNoConsole(token, valor));
    assert.equal(codigo, 1, token);
    assert.match(saida, esperado);
    assert.match(saida, /\d+ pares verificados · 0 falha/, token);
  }
});
