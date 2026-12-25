/**
 * As contas do portão de contraste, sem ler arquivo nem imprimir nada: quem
 * chama passa o texto do CSS ou os tokens já lidos. O portão
 * (scripts/contrast-gate.mjs) guarda os pares; aqui fica o que os testes
 * (tests/cliente/portaoDeContraste.test.ts) conseguem provar sozinhos.
 */

// ── colorimetria ──────────────────────────────────────────────────────────
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
};
export const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/**
 * O cinza de uma dada luminância. Um teto como 0.019 raramente cai num cinza de
 * 8 bits exato: arredonda para CIMA, para o fundo medido nunca ser mais escuro
 * do que o teto permite. Fora de 0 a 1 não é luminância: null.
 */
export const corDaLuminancia = (y) => {
  if (!(y >= 0 && y <= 1)) return null;
  for (let v = 0; v < 255; v++) {
    const cinza = hexDe([v, v, v]);
    if (luminance(cinza) >= y) return cinza;
  }
  return '#FFFFFF';
};

// ── parsing ───────────────────────────────────────────────────────────────
const semComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '');

/** Extrai um bloco `selector { ... }` de nível superior pelo seu seletor. */
export function block(css, startPattern) {
  const i = css.search(startPattern);
  if (i === -1) return null;
  const open = css.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < css.length; j++) {
    if (css[j] === '{') depth++;
    else if (css[j] === '}' && --depth === 0) return css.slice(open + 1, j);
  }
  return null;
}

export const decls = (text) => {
  const out = {};
  if (!text) return out;
  // Sem os comentários: um comentário com "--surface: …" dentro do bloco
  // sobrescrevia o valor real, e os pares dele eram pulados sem aviso.
  text = semComentarios(text);
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = m[2].trim();
  return out;
};

/**
 * Lê os escopos do CSS e devolve, para cada um, os tokens que valem ali: as
 * primitivas do @theme, por cima delas o escopo de que ele herda, e por cima
 * de tudo o que ele mesmo declara.
 *
 * `definicoes`: { nome: { seletor: RegExp, herda?: nome } }. Um escopo cujo
 * bloco não existe (ou está vazio) volta em `ausentes`, e não em `tokens`.
 */
export function lerEscopos(css, definicoes) {
  const primitivas = decls(block(css, /@theme\s*\{/));
  const proprios = {};
  for (const [nome, { seletor }] of Object.entries(definicoes)) proprios[nome] = decls(block(css, seletor));

  const mesclar = (nome, caminho = []) => {
    if (!definicoes[nome]) throw new Error(`escopo sem definição: ${nome}`);
    if (caminho.includes(nome)) throw new Error(`herança em círculo: ${[...caminho, nome].join(' > ')}`);
    const { herda } = definicoes[nome];
    return { ...(herda ? mesclar(herda, [...caminho, nome]) : primitivas), ...proprios[nome] };
  };

  const tokens = {};
  const ausentes = [];
  for (const nome of Object.keys(definicoes)) {
    if (Object.keys(proprios[nome]).length) tokens[nome] = mesclar(nome);
    else ausentes.push(nome);
  }
  return { tokens, ausentes };
}

/** Resolve um valor de token até um hexadecimal, seguindo var(). */
export function resolve(value, tokens, depth = 0) {
  if (!value || depth > 10) return null;
  const v = value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toUpperCase();
  const m = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  if (!m) return null;
  return resolve(tokens[m[1]], tokens, depth + 1);
}

// As duas formas que o CSS aceita, cada uma com o seu separador: só espaços (e a
// barra antes da opacidade) ou só vírgulas. A mistura das duas, como
// `rgb(30 30 36, 0.66)`, o navegador recusa e o fundo fica transparente: medir
// essa cor seria aprovar um tom que a tela não pinta.
const NUM = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const RGB_COM_ESPACOS = new RegExp(String.raw`^rgba?\(\s*${NUM}\s+${NUM}\s+${NUM}\s*(?:/\s*${NUM}\s*)?\)$`);
const RGB_COM_VIRGULAS = new RegExp(String.raw`^rgba?\(\s*${NUM}\s*,\s*${NUM}\s*,\s*${NUM}\s*(?:,\s*${NUM}\s*)?\)$`);

/** O mesmo, com a opacidade: [r, g, b, a]. Só lê `rgb()` e hexadecimal, de propósito. */
export const rgbaDe = (value, tokens, depth = 0) => {
  if (!value || depth > 10) return null;
  const v = value.trim();
  const m = v.match(RGB_COM_ESPACOS) ?? v.match(RGB_COM_VIRGULAS);
  if (m) {
    const [r, g, b, a] = [m[1], m[2], m[3], m[4] ?? 1].map(Number);
    // Fora da faixa é erro de digitação (66 no lugar de 0.66), não uma cor
    return Math.max(r, g, b) > 255 || a > 1 ? null : [r, g, b, a];
  }
  // Um tom cheio (o console v5 usa um hex no lugar do translúcido) cobre a superfície
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  if (ref) return rgbaDe(tokens[ref[1]], tokens, depth + 1);
  return null;
};

const numeroDe = (value, tokens, depth = 0) => {
  if (!value || depth > 10) return null;
  const v = value.trim();
  if (/^(\d+\.?\d*|\.\d+)$/.test(v)) return Number(v);
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  return ref ? numeroDe(tokens[ref[1]], tokens, depth + 1) : null;
};

/** `--token = valor cru`, seguindo os var(): o que uma falha precisa dizer para ser corrigida. */
export const valorCru = (nome, tokens, depth = 0) => {
  const valor = tokens[nome];
  const ref = depth < 10 ? valor?.match(/^var\(\s*(--[\w-]+)\s*\)$/) : null;
  return `${nome} = ${ref ? valorCru(ref[1], tokens, depth + 1) : valor ?? '(não existe)'}`;
};

// ── composição ────────────────────────────────────────────────────────────
/** Empilha camadas [r, g, b, a], da de baixo para a de cima, sobre um fundo opaco. */
export const compor = (camadas, fundo) =>
  camadas.reduce((base, [r, g, b, a]) => [r, g, b].map((c, i) => c * a + base[i] * (1 - a)), fundo.slice(0, 3));

export const hexDe = (rgb, arredondar = Math.round) =>
  '#' + rgb.map((c) => arredondar(c).toString(16).padStart(2, '0')).join('').toUpperCase();

export const misturar = (tom, fundo) => hexDe(compor([tom], rgbaDe(fundo, {})));

// ── o manifesto v6 ────────────────────────────────────────────────────────
// Uma ilha ou um vidro não tem UMA cor: tem a do fundo mais escuro e a do mais
// claro que podem estar atrás. A mistura por opacidade é monótona em cada canal,
// então tudo o que a tela pode mostrar fica entre as duas, e medir os dois
// extremos basta. O extremo escuro arredonda para baixo e o claro para cima; a
// folga do epsilon impede que o resto do ponto flutuante valha um degrau.
const paraBaixo = (c) => Math.floor(c + 1e-6);
const paraCima = (c) => Math.ceil(c - 1e-6);

/** Um fundo nomeado vira { escuro, claro }, ou os erros que o impediram. */
function lerFundo(nome, { min, teto, max, brilho }, tokens) {
  const erros = [];
  const ler = (token, leitor, oQue) => {
    const valor = leitor(tokens[token], tokens);
    if (valor === null) erros.push(`fundo ${nome}: ${valorCru(token, tokens)} não vira ${oQue}`);
    return valor;
  };
  const opaca = (value) => {
    const cor = rgbaDe(value, tokens);
    return cor && cor[3] === 1 ? cor : null;
  };
  const escuro = ler(min, opaca, 'cor opaca');
  let claro;
  if (teto) {
    // A sala: o mais claro é um teto de luminância, não uma cor.
    claro = ler(teto, (value) => rgbaDe(corDaLuminancia(numeroDe(value, tokens) ?? NaN), tokens), 'luminância de 0 a 1');
  } else {
    // A imagem atrás do vidro: o branco, depois do último passo do filtro.
    const cor = ler(max, opaca, 'cor opaca');
    const fator = ler(brilho, (value) => numeroDe(value, tokens), 'número');
    claro = cor && fator !== null ? cor.slice(0, 3).map((c) => Math.min(255, c * fator)) : null;
  }
  return { erros, escuro, claro };
}

/**
 * Uma superfície vira a lista das cores em que uma tinta pode pousar nela.
 * `paradas` são as paradas do degradê (uma, se não houver degradê), e cada
 * parada é uma pilha de tokens, de baixo para cima. As cores entre duas paradas
 * não entram: a curva do sRGB é convexa, então o meio do degradê nunca é mais
 * claro do que a parada mais clara, que é a que decide para tinta clara.
 */
function lerSuperficie(nome, { paradas, sobre, gemeo }, fundos, tokens) {
  const erros = [];
  const falha = (texto) => { erros.push(`superfície ${nome}: ${texto}`); return null; };
  const pilha = (camadas) => {
    const cores = camadas.map((token) => rgbaDe(tokens[token], tokens)
      ?? falha(`${valorCru(token, tokens)} não vira cor`));
    return cores.includes(null) ? null : cores;
  };
  const solida = (camadas, oQue) => {
    const cores = pilha(camadas);
    if (!cores) return null;
    if (cores[0]?.[3] !== 1) return falha(`${oQue} não é opaco (${camadas.map((t) => valorCru(t, tokens)).join(', ')})`);
    return hexDe(compor(cores, [0, 0, 0]));
  };

  const casos = [];
  for (const camadas of paradas) {
    const rotulo = paradas.length > 1 ? ` ${camadas[0]}` : '';
    if (!sobre) {
      const cor = solida(camadas, 'o preenchimento');
      if (cor) casos.push({ caso: `sólida${rotulo}`, cor });
      continue;
    }
    const cores = pilha(camadas);
    const fundo = fundos[sobre];
    if (!fundo) { falha(`o fundo "${sobre}" não foi declarado`); continue; }
    if (!cores || !fundo.escuro || !fundo.claro) continue;
    casos.push({ caso: `mais escura${rotulo}`, cor: hexDe(compor(cores, fundo.escuro), paraBaixo) });
    casos.push({ caso: `mais clara${rotulo}`, cor: hexDe(compor(cores, fundo.claro), paraCima) });
  }
  let solido = null;
  if (sobre) {
    if (gemeo) solido = solida(gemeo, 'o gêmeo sólido');
    else falha('translúcida e sem gêmeo sólido');
  }
  return { erros, casos, gemeo: solido };
}

/**
 * Mede os pares declarados em cada estado da superfície. Nada é pulado: o que
 * não vira cor volta em `erros`, com o nome do token e o valor cru.
 *
 * `manifesto`: {
 *   fundos:      { nome: { min, teto } | { min, max, brilho } },
 *   superficies: { nome: { paradas: [[token, …], …], sobre?, gemeo?: [token, …] } },
 *   pares:       [[tinta, [superfície, …], mínimo, motivo], …],
 * }
 */
export function verificarManifesto(tokens, { fundos, superficies, pares }) {
  const rows = [];
  const erros = [];
  const lidos = {};
  for (const [nome, fundo] of Object.entries(fundos)) {
    lidos[nome] = lerFundo(nome, fundo, tokens);
    erros.push(...lidos[nome].erros);
  }
  const prontas = {};
  for (const [nome, superficie] of Object.entries(superficies)) {
    prontas[nome] = lerSuperficie(nome, superficie, lidos, tokens);
    erros.push(...prontas[nome].erros);
  }

  for (const [ink, onde, min, porque] of pares) {
    const fg = resolve(tokens[ink], tokens);
    if (!fg) { erros.push(`tinta ${valorCru(ink, tokens)} não vira cor (${porque})`); continue; }
    for (const surf of onde) {
      if (!prontas[surf]) { erros.push(`${ink} × ${surf}: superfície não declarada (${porque})`); continue; }
      const { casos, gemeo } = prontas[surf];
      const medir = (caso, bg) => {
        const r = ratio(fg, bg);
        rows.push({ ink, surf, caso, fg, bg, r, ok: r >= min, min, porque });
      };
      for (const { caso, cor } of casos) medir(caso, cor);
      if (gemeo) medir('gêmeo sólido', gemeo);
      // Uma tinta de luminância entre os extremos some em algum ponto do
      // caminho, mesmo que os dois extremos passem.
      const ys = casos.map(({ cor }) => luminance(cor));
      const y = luminance(fg);
      if (ys.length > 1 && y >= Math.min(...ys) && y <= Math.max(...ys)) {
        erros.push(`${ink} × ${surf}: a luminância da tinta (${y.toFixed(3)}) cai entre a mais escura (${Math.min(...ys).toFixed(3)}) e a mais clara (${Math.max(...ys).toFixed(3)}) da superfície (${porque})`);
      }
    }
  }
  return { rows, erros };
}

// ── as afirmações da luz de palco ─────────────────────────────────────────
export const TETO_DA_SALA = 0.019;

/** O que os pares supõem e nenhum par prova. Devolve os erros. */
export function afirmarLuzDePalco(css, tokens) {
  const erros = [];

  // 1. O teto da sala.
  const teto = numeroDe(tokens['--luz-teto'], tokens);
  const sala = corDaLuminancia(teto ?? NaN);
  if (!sala) erros.push(`${valorCru('--luz-teto', tokens)} não é uma luminância de 0 a 1`);
  else if (teto > TETO_DA_SALA) erros.push(`${valorCru('--luz-teto', tokens)} passa do teto da sala, ${TETO_DA_SALA}`);

  // 2. A moldura do ar contra a sala nesse teto.
  const ar = resolve(tokens['--color-sig'], tokens);
  if (!ar) erros.push(`${valorCru('--color-sig', tokens)} não vira cor`);
  else if (sala && ratio(ar, sala) < 3) {
    erros.push(`--color-sig ${ar} contra a sala no teto ${sala}: ${ratio(ar, sala).toFixed(2)}:1  (mínimo 3)`);
  }

  // 3. O brightness() é o último passo do filtro: só assim o branco atrás do
  // vidro tem um máximo conhecido, que é o que o fundo "imagem" supõe.
  const expandir = (texto, depth = 0) => (depth > 10 ? texto
    : texto.replace(/var\(\s*(--[\w-]+)\s*\)/g, (tudo, nome) => (tokens[nome] ? expandir(tokens[nome], depth + 1) : tudo)));
  for (const [, valor] of semComentarios(css).matchAll(/backdrop-filter\s*:\s*([^;{}]+)/g)) {
    // Só as funções do primeiro nível: um calc() dentro do brightness() não é outro passo
    let passos = expandir(valor);
    // Um var() que sobra o portão não sabe ler. Se o token não existe, o navegador
    // joga a declaração inteira fora e o vidro fica sem filtro nenhum.
    if (passos.includes('var(')) {
      erros.push(`backdrop-filter: ${valor.trim()}: sobra um var() que o portão não resolve (${passos.trim()})`);
      continue;
    }
    while (/\([^()]*\([^()]*\)/.test(passos)) passos = passos.replace(/(\([^()]*)\([^()]*\)/g, '$1');
    const funcoes = [...passos.matchAll(/([a-z-]+)\(/g)].map((m) => m[1]);
    if (funcoes.includes('brightness') && funcoes.at(-1) !== 'brightness') {
      erros.push(`backdrop-filter: ${valor.trim()}: brightness() tem de ser o último passo`);
    }
  }
  return erros;
}

const REGRA_DO_VIDRO = ':root[data-material="vidro"] .vidro';

/**
 * Os corpos das regras com exatamente este seletor que valem sempre: soltas ou
 * dentro de um @layer. A que está num @supports ou num @media só vale às vezes,
 * e é pulada. `css` já vem sem comentários.
 */
function corposDaRegra(css, seletor) {
  const corpos = [];
  const pais = [];
  let inicio = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === ';') inicio = i + 1;
    else if (css[i] === '}') { pais.pop(); inicio = i + 1; }
    else if (css[i] === '{') {
      const preludio = css.slice(inicio, i).trim().replace(/\s+/g, ' ');
      if (preludio === seletor && pais.every((pai) => pai.startsWith('@layer'))) corpos.push(css.slice(i + 1, css.indexOf('}', i)));
      pais.push(preludio);
      inicio = i + 1;
    }
  }
  return corpos;
}

/**
 * O fundo "imagem" supõe que o branco atrás do vidro chega multiplicado por
 * --vidro-brilho, e a superfície "vidro" supõe o tom --vidro-tom por cima. Aqui
 * se prova que a regra do vidro usa mesmo os dois: sem o brightness(), a nota
 * sobre um slide branco cai para 2,3:1 e nenhum par percebe. Devolve os erros.
 */
export function afirmarVidro(css) {
  const corpos = corposDaRegra(semComentarios(css), REGRA_DO_VIDRO);
  if (!corpos.length) return [`a regra ${REGRA_DO_VIDRO} não existe solta (fora de @supports e @media)`];
  const erros = [];
  // Uma regra só: uma segunda, mais abaixo, trocaria o fundo ou o filtro, e os
  // pares seguiriam medindo a primeira.
  if (corpos.length > 1) erros.push(`a regra ${REGRA_DO_VIDRO} aparece ${corpos.length} vezes fora de @supports e @media, e tem de ser uma só`);
  const declaracoes = corpos[0].split(';')
    .map((decl) => decl.match(/^\s*([\w-]+)\s*:\s*([\s\S]*?)\s*$/))
    .filter(Boolean);
  const diz = (lista, propriedade) => (lista.length ? lista.map((m) => `${m[1]}: ${m[2]}`).join('; ') : `${propriedade}: (não existe)`);
  // E uma declaração só de cada: a segunda, um background-color ou um
  // !important antes dela mudam o que a tela pinta sem mudar o que se lê aqui.
  const fundos = declaracoes.filter((m) => /^background(-color|-image)?$/.test(m[1]));
  if (fundos.length !== 1 || fundos[0][1] !== 'background' || fundos[0][2] !== 'var(--vidro-tom)') {
    erros.push(`${REGRA_DO_VIDRO}: ${diz(fundos, 'background')}, e os pares medem var(--vidro-tom), numa declaração só`);
  }
  const filtros = declaracoes.filter((m) => m[1] === 'backdrop-filter');
  if (filtros.length !== 1 || !/(?:^|[\s)])brightness\(\s*var\(\s*--vidro-brilho\s*\)\s*\)$/.test(filtros[0][2])) {
    erros.push(`${REGRA_DO_VIDRO}: ${diz(filtros, 'backdrop-filter')}, e o último passo tem de ser brightness(var(--vidro-brilho)), numa declaração só`);
  }
  return erros;
}

/**
 * lerEscopos só lê o primeiro bloco de cada escopo. Um destes tokens declarado
 * de novo noutra regra valeria na tela sem que nenhum par o medisse: cada um é
 * declarado uma vez só no arquivo inteiro. Devolve os erros.
 */
export function afirmarDeclaracaoUnica(css, nomes) {
  const texto = semComentarios(css);
  return nomes.flatMap((nome) => {
    const valores = [...texto.matchAll(new RegExp(`(?<![\\w-])${nome}\\s*:\\s*([^;{}]+)`, 'g'))].map((m) => m[1].trim());
    if (valores.length === 1) return [];
    return [`${nome} é declarado ${valores.length} vezes${valores.length ? ` (${valores.join(' · ')})` : ''}, e tem de ser uma só: os pares só medem a do console`];
  });
}
