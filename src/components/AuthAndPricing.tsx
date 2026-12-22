import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { LegalModal } from './LegalModals';
import { PublicHeader, type SecaoDoInicio, type VisaoPublica } from './PublicHeader';
import { ErroAoEntrar, formasDeEntrar, loginWithGoogle, loginWithEmail, registerWithEmail, type FalhaAoEntrar } from '../lib/dadosDaConta';
import { entradaAutomaticaDesligada, religarEntradaAutomatica } from '../lib/loginDeDesenvolvimento';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

import { InicioPublico } from './InicioPublico';
import { limiteDeCanaisLigados } from '../lib/plans';

/** Vite remove o ramo inteiro no build de produção. */
const IS_DEV = import.meta.env.DEV;

/** O título de cada tela, que recebe o foco quando a tela troca. */
/** O título de cada seção que o cabeçalho alcança: recebe o foco depois da rolagem. */
const TITULO_DA_SECAO: Record<SecaoDoInicio, string> = {
  produto: 'inicio-titulo',
  recursos: 'canais-titulo',
  planos: 'inicio-planos',
};

const TITULO_DA_VISAO: Record<VisaoPublica, string> = {
  landing: 'inicio-titulo',
  login: 'entrar-titulo',
  register: 'criar-conta-titulo',
};

/** O "G" do Google fica nas cores dele: é o que as regras da marca pedem num botão de entrar com Google. */
function LogoDoGoogle() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"/>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
      <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 10.8 0 12s.7 2.3 1.9 4.7l3.7-2.9z"/>
      <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
    </svg>
  );
}

/**
 * A frase de cada falha ao entrar, pelo motivo que dadosDaConta dá. Antes a
 * tela mostrava a mensagem crua do Firebase ("Firebase: Error
 * (auth/popup-blocked).").
 */
const FRASE_DA_FALHA_AO_ENTRAR: Record<FalhaAoEntrar, string> = {
  'google-desligado': 'O login com Google ainda não está ligado neste ambiente.',
  credenciais: 'E-mail ou senha inválidos.',
  'ja-existe': 'Este e-mail já possui uma conta.',
  'confirmar-email': 'Enviamos um e-mail de confirmação. Confirme o endereço e entre de novo.',
  'sem-conexao': 'Sem conexão agora. Confira a internet e tente de novo.',
  outra: 'Não deu para entrar. Tente de novo.',
};

const fraseDaFalha = (err: unknown) => {
  const motivo = err instanceof ErroAoEntrar ? err.motivo : 'outra';
  // A página carregou, então a internet de quem visita costuma estar bem: sem
  // resposta com o navegador on-line, quem não respondeu foi o serviço de login
  if (motivo === 'sem-conexao' && typeof navigator !== 'undefined' && navigator.onLine !== false) {
    return 'O serviço de login não respondeu. Tente de novo em instantes.';
  }
  return FRASE_DA_FALHA_AO_ENTRAR[motivo];
};

interface AuthAndPricingProps {
  onAuthSuccess: (user: {
    email: string;
    name: string;
    plan: 'Standard' | 'Professional' | 'Business' | 'Free Trial';
    isExpired: boolean;
    trialDays: number;
    role?: 'super-admin' | 'admin' | 'client';
  }) => void;
  initialView?: VisaoPublica;
}

/**
 * O site público: o início (com os planos), entrar e criar conta.
 *
 * Saíram a página de preços em inglês ("Upgrade to grow and engage your
 * audience", com "Garantia de reembolso de 7 dias" e "Fale conosco" que não
 * levava a lugar nenhum) e o checkout, que dava o plano pago sem cobrar: um
 * formulário de cartão, um PayPal de teste que pedia a senha da pessoa e um
 * PIX com chave de mentira. Os planos agora são a lista do app, e a
 * assinatura é dita como "em breve", como dentro do app.
 */
/** De que tela a pessoa saiu para o Google. O navegador vai embora e volta numa página nova. */
const TELA_DO_GOOGLE = 'pwstream_tela_do_google';
const guardarTela = (tela: VisaoPublica) => {
  try {
    sessionStorage.setItem(TELA_DO_GOOGLE, tela);
  } catch {
    /* sem o armazenamento, a volta cai na tela de entrar */
  }
};
const tirarTela = (): VisaoPublica | null => {
  try {
    const tela = sessionStorage.getItem(TELA_DO_GOOGLE);
    sessionStorage.removeItem(TELA_DO_GOOGLE);
    return tela === 'login' || tela === 'register' ? tela : null;
  } catch {
    return null;
  }
};

export function AuthAndPricing({ onAuthSuccess, initialView = 'landing' }: AuthAndPricingProps) {
  const [view, setView] = useState<VisaoPublica>(initialView);

  // Legal Modal States
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy'>('terms');
  const abrirDocumento = (tipo: 'terms' | 'privacy') => {
    setLegalModalType(tipo);
    setLegalModalOpen(true);
  };

  // Auth inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authError, setAuthError] = useState('');
  // Nem o login nem o cadastro tinham estado pendente: dava para enviar o
  // formulario varias vezes sem nenhum retorno visual.
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [entrandoComGoogle, setEntrandoComGoogle] = useState(false);

  // O formulário de e-mail e senha é de desenvolvimento, mas o projeto do
  // Supabase é quem decide se aceita e-mail: o de produção só aceita Google.
  // Apontando o app local para ele, o formulário aparecia e toda tentativa
  // dava "Não deu para entrar. Tente de novo.", sem dizer por quê. Começa
  // escondido: mostrar um formulário que não funciona é pior do que esperar.
  const [aceitaEmail, setAceitaEmail] = useState(false);
  useEffect(() => {
    if (!IS_DEV) return;
    let valendo = true;
    formasDeEntrar()
      .then((formas) => {
        if (valendo) setAceitaEmail(formas.email);
      })
      .catch(() => {
        /* sem os ajustes, o formulário fica escondido e o Google diz o que houve */
      });
    return () => {
      valendo = false;
    };
  }, []);

  // O navegador sai para o Google e volta com a sessão, que o App recebe. O
  // botão fica em espera até a página trocar.
  const handleGoogleLogin = async () => {
    if (entrandoComGoogle) return;
    setAuthError('');
    setEntrandoComGoogle(true);
    guardarTela(view);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Google Sign-In Error:', err);
      setAuthError(fraseDaFalha(err));
      setEntrandoComGoogle(false);
      tirarTela();
    }
  };

  // De volta do Google sem sessão (a pessoa cancelou, ou o login foi recusado):
  // a tela de onde ela saiu diz, e o endereço perde os parâmetros do erro. Quem
  // volta pelo botão do navegador não traz erro: só volta para a mesma tela
  useEffect(() => {
    const busca = new URLSearchParams(window.location.search);
    const fragmento = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (!busca.has('error') && !fragmento.has('error')) {
      const [navegacao] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      const tela = navegacao?.type === 'back_forward' ? tirarTela() : null;
      if (tela) setView(tela);
      return;
    }
    setView(tirarTela() ?? 'login');
    setAuthError('Não deu para entrar com o Google. Tente de novo.');
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  // O navegador pode devolver a página como ela estava, com o botão em espera
  useEffect(() => {
    const aoVoltar = (e: PageTransitionEvent) => {
      if (e.persisted) setEntrandoComGoogle(false);
    };
    window.addEventListener('pageshow', aoVoltar);
    return () => window.removeEventListener('pageshow', aoVoltar);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    // E-mail e senha autenticam no Supabase (antes o formulário só conferia se
    // os campos estavam preenchidos, e qualquer senha entrava).
    // Seguem só em desenvolvimento: uma conta por e-mail nasce com o e-mail
    // não verificado, e as regras do banco e o servidor só reconhecem dono e
    // admin por e-mail verificado. Em produção, entra-se pelo Google.
    if (!IS_DEV) return;
    if (isSubmittingAuth) return;
    if (!email || !password) {
      setAuthError('Por favor, preencha todos os campos.');
      return;
    }
    setIsSubmittingAuth(true);
    try {
      setAuthError('');
      onAuthSuccess(await loginWithEmail(email, password));
    } catch (err: any) {
      setAuthError(fraseDaFalha(err));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    // Mesma regra de handleLogin: cadastro real no Supabase, só em desenvolvimento.
    if (!IS_DEV) return;
    if (isSubmittingAuth) return;
    if (!email || !password || !name) {
      setAuthError('Por favor, preencha todos os campos.');
      return;
    }
    setIsSubmittingAuth(true);
    try {
      setAuthError('');
      onAuthSuccess(await registerWithEmail(email, password, name));
    } catch (err: any) {
      setAuthError(fraseDaFalha(err));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Trocar de tela leva ao topo e põe o foco no título da nova tela; "Planos"
  // leva à seção de planos do início. Compara com a tela anterior (e não com
  // "primeira vez"): no StrictMode o efeito roda duas vezes ao montar, e a
  // segunda punha o foco no título do início logo ao abrir o site.
  const telaAnterior = useRef(view);
  const secaoDepois = useRef<SecaoDoInicio | null>(null);

  // O início vem num pedaço à parte: logo depois de trocar de tela, o título
  // ainda pode não existir. Espera alguns quadros por ele antes de desistir.
  const quandoExistir = (id: string, fazer: (el: HTMLElement) => void) => {
    let quadros = 0;
    const tentar = () => {
      const el = document.getElementById(id);
      if (el) fazer(el);
      else if (quadros++ < 180) requestAnimationFrame(tentar);
    };
    tentar();
  };

  const mostrarSecao = (secao: SecaoDoInicio) =>
    quandoExistir(TITULO_DA_SECAO[secao], (titulo) => {
      const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      titulo.closest('section')?.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
      titulo.focus({ preventScroll: true });
    });

  const irPara = (destino: VisaoPublica) => {
    setAuthError('');
    setView(destino);
  };

  const irASecao = (secao: SecaoDoInicio) => {
    if (view === 'landing') {
      mostrarSecao(secao);
      return;
    }
    secaoDepois.current = secao;
    irPara('landing');
  };

  useEffect(() => {
    if (telaAnterior.current === view) return;
    telaAnterior.current = view;
    if (secaoDepois.current) {
      const secao = secaoDepois.current;
      secaoDepois.current = null;
      mostrarSecao(secao);
      return;
    }
    window.scrollTo(0, 0);
    quandoExistir(TITULO_DA_VISAO[view], (titulo) => titulo.focus({ preventScroll: true }));
  }, [view]);

  // As falhas ficam acima do botão do Google, que é a ação da tela.
  const avisos = (
    <>
      {authError && (
        <p role="alert" className="mb-5 flex items-start gap-2 text-pretty text-sm text-[var(--ink-hi)]">
          <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--sig-texto)]" />
          <span>{authError}</span>
        </p>
      )}
    </>
  );

  const classeDoCampo = 'mt-2 h-11 w-full rounded-xl border px-3 text-sm';
  // Sistema v4: o que se faz na tela mora num cartão, sob o título
  const classeDoCartao = 'mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6';
  const classeDoRotulo = 'block text-sm font-medium text-[var(--ink-hi)]';

  return (
    <div className="fundo-pontos flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]" id="auth-pricing-panel">
      <PublicHeader atual={view} onNavegar={irPara} onSecao={irASecao} />

      {view === 'landing' && <InicioPublico onCriarConta={() => irPara('register')} onEntrar={() => irPara('login')} />}

      {view === 'login' && (
        <main className="flex-1">
          <div className="mx-auto max-w-sm px-4 pb-24 pt-12 sm:pt-16">
            <h1 id="entrar-titulo" tabIndex={-1} className="text-3xl font-semibold tracking-tight text-[var(--ink-hi)]">
              Entrar
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-lo)]">Com a conta Google do seu cadastro.</p>

            <div className={classeDoCartao}>
              {avisos}

              <Button
                variant="ghost"
                onClick={handleGoogleLogin}
                loading={entrandoComGoogle}
                icon={<LogoDoGoogle />}
                className="min-h-11 w-full"
              >
                Entrar com Google
              </Button>
              <p className="mt-3 text-pretty text-xs text-[var(--ink-lo)]">
                Se essa conta Google ainda não tem cadastro, uma conta nova é criada, e você aceita os{' '}
                <AcaoDeTexto tamanho="xs" sublinhada onClick={() => abrirDocumento('terms')}>
                  Termos de uso
                </AcaoDeTexto>{' '}
                e a{' '}
                <AcaoDeTexto tamanho="xs" sublinhada onClick={() => abrirDocumento('privacy')}>
                  Política de privacidade
                </AcaoDeTexto>
                .
              </p>

              {entradaAutomaticaDesligada() && (
                <p className="mt-6 text-xs text-[var(--ink-lo)]">
                  Você saiu, então a entrada automática de desenvolvimento está desligada.{' '}
                  <AcaoDeTexto
                    sublinhada
                    onClick={() => {
                      religarEntradaAutomatica();
                      window.location.replace('/');
                    }}
                  >
                    Religar
                  </AcaoDeTexto>
                </p>
              )}

              {IS_DEV && aceitaEmail && (
                <form onSubmit={handleLogin} className="mt-6 border-t border-[var(--line)] pt-6">
                  <p className="text-xs text-[var(--ink-lo)]">Só em desenvolvimento: e-mail e senha.</p>
                  <div className="mt-4 space-y-5">
                    <div>
                      <label htmlFor="entrar-email" className={classeDoRotulo}>E-mail</label>
                      <input
                        id="entrar-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={classeDoCampo}
                      />
                    </div>
                    <div>
                      <label htmlFor="entrar-senha" className={classeDoRotulo}>Senha</label>
                      <input
                        id="entrar-senha"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={classeDoCampo}
                      />
                    </div>
                  </div>
                  <Button type="submit" loading={isSubmittingAuth} className="mt-6 w-full">
                    Entrar
                  </Button>
                </form>
              )}
            </div>

            <p className="mt-8 text-sm text-[var(--ink-lo)]">
              Ainda não tem conta?{' '}
              <AcaoDeTexto sublinhada onClick={() => irPara('register')}>
                Criar conta
              </AcaoDeTexto>
            </p>
          </div>
        </main>
      )}

      {view === 'register' && (
        <main className="flex-1">
          <div className="mx-auto max-w-sm px-4 pb-24 pt-12 sm:pt-16">
            <h1 id="criar-conta-titulo" tabIndex={-1} className="text-3xl font-semibold tracking-tight text-[var(--ink-hi)]">
              Criar conta
            </h1>
            <p className="mt-2 text-pretty text-sm text-[var(--ink-lo)]">
              30&nbsp;dias grátis, sem cartão. No teste, a live vai para até {limiteDeCanaisLigados('Free Trial')}&nbsp;canais ao mesmo tempo.
            </p>
            <p className="mt-2 text-pretty text-sm text-[var(--ink-lo)] md:hidden">Para entrar ao vivo, você vai precisar de um computador.</p>

            <div className={classeDoCartao}>
              {avisos}

              <Button
                variant="ghost"
                onClick={handleGoogleLogin}
                loading={entrandoComGoogle}
                icon={<LogoDoGoogle />}
                className="min-h-11 w-full"
              >
                Criar conta com Google
              </Button>
              <p className="mt-3 text-pretty text-xs text-[var(--ink-lo)]">
                Ao criar a conta, você aceita os{' '}
                <AcaoDeTexto tamanho="xs" sublinhada onClick={() => abrirDocumento('terms')}>
                  Termos de uso
                </AcaoDeTexto>{' '}
                e a{' '}
                <AcaoDeTexto tamanho="xs" sublinhada onClick={() => abrirDocumento('privacy')}>
                  Política de privacidade
                </AcaoDeTexto>
                .
              </p>

              {IS_DEV && aceitaEmail && (
                <form onSubmit={handleRegister} className="mt-6 border-t border-[var(--line)] pt-6">
                  <p className="text-xs text-[var(--ink-lo)]">Só em desenvolvimento: nome, e-mail e senha.</p>
                  <div className="mt-4 space-y-5">
                    <div>
                      <label htmlFor="criar-nome" className={classeDoRotulo}>Nome</label>
                      <input
                        id="criar-nome"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={classeDoCampo}
                      />
                    </div>
                    <div>
                      <label htmlFor="criar-email" className={classeDoRotulo}>E-mail</label>
                      <input
                        id="criar-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={classeDoCampo}
                      />
                    </div>
                    <div>
                      <label htmlFor="criar-senha" className={classeDoRotulo}>Senha</label>
                      <input
                        id="criar-senha"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={classeDoCampo}
                      />
                    </div>
                  </div>
                  <Button type="submit" loading={isSubmittingAuth} className="mt-6 w-full">
                    Criar conta <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                </form>
              )}
            </div>

            <p className="mt-8 text-sm text-[var(--ink-lo)]">
              Já tem conta?{' '}
              <AcaoDeTexto sublinhada onClick={() => irPara('login')}>
                Entrar
              </AcaoDeTexto>
            </p>
          </div>
        </main>
      )}

      {/* O mesmo rodapé do app */}
      <footer className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-xs text-[var(--ink-lo)] sm:px-6">
          <p>© {new Date().getFullYear()} PW Stream Online</p>
          <div className="flex gap-5">
            <AcaoDeTexto tamanho="xs" onClick={() => abrirDocumento('terms')}>
              Termos de uso
            </AcaoDeTexto>
            <AcaoDeTexto tamanho="xs" onClick={() => abrirDocumento('privacy')}>
              Privacidade
            </AcaoDeTexto>
          </div>
        </div>
      </footer>

      <LegalModal isOpen={legalModalOpen} type={legalModalType} onClose={() => setLegalModalOpen(false)} />
    </div>
  );
}
