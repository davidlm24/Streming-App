import type { ReactNode } from 'react';
import { FileText, Shield } from 'lucide-react';
import { EMAIL_DE_CONTATO, linkDeContato } from '../lib/contato';
import { getPlan } from '../lib/plans';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface LegalModalProps {
  isOpen: boolean;
  type: 'terms' | 'privacy';
  onClose: () => void;
}

/*
 * Os Termos e a Política de privacidade.
 *
 * O texto de antes era de outro produto: oferecia vídeo sob demanda,
 * hospedagem e players, citava a Stripe e o Google Cloud, e não falava das
 * chaves de transmissão, dos arquivos enviados nem dos convidados. Cada frase
 * daqui descreve o que o código faz hoje. Quem mudar o que a conta guarda, um
 * fornecedor ou a sala muda o texto e a data junto.
 */
const ATUALIZADO = 'Atualizado em dezembro de 2026';
const DIAS_DE_TESTE = getPlan('Free Trial')?.diasDeTeste ?? 30;

function Secao({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold text-[var(--ink-hi)]">
        {n}. {titulo}
      </h3>
      {children}
    </section>
  );
}

function Lista({ itens }: { itens: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-[var(--ink-dim)]">
      {itens.map((item, i) => (
        <li key={i} className="text-pretty">
          {item}
        </li>
      ))}
    </ul>
  );
}

function Email() {
  return (
    <a href={linkDeContato()} className="text-[var(--ink-hi)] underline decoration-[var(--line-ctl)] underline-offset-4 hover:decoration-[var(--ink-hi)]">
      {EMAIL_DE_CONTATO}
    </a>
  );
}

function Privacidade() {
  return (
    <>
      <p>
        Esta política diz quais dados o PwStreamer usa, para quê, por quais empresas eles passam e como pedir para ver, corrigir ou apagar os
        seus. Vale para quem tem conta e para quem entra numa live como convidado.
      </p>

      <Secao n={1} titulo="Quem é responsável">
        <p>
          O PwStreamer é um serviço da PW Stream Online, responsável pelos dados da sua conta. Para qualquer assunto de privacidade, escreva para <Email />.
        </p>
      </Secao>

      <Secao n={2} titulo="O que fica guardado na sua conta">
        <Lista
          itens={[
            'O nome, o e-mail e a foto da sua conta Google, que chegam quando você entra. A senha do Google não passa por aqui.',
            'O seu plano e as datas do teste grátis.',
            'Os webinars que você agenda e os roteiros e notas do teleprompter.',
            'Os canais que você conecta: o nome, o servidor e a chave de transmissão. A chave fica guardada para você não digitar de novo a cada live, e no app só a sua conta a lê.',
            'O link da sua sala de convidados, os banners, os letreiros e as cores do estúdio.',
            'Os logos, os fundos e os clipes de vídeo que você envia.',
            'O histórico das suas lives: título, horários, para quais canais foi e as falhas. A chave de transmissão não entra nesse histórico.',
          ]}
        />
      </Secao>

      <Secao n={3} titulo="O que passa por aqui e não fica guardado">
        <Lista
          itens={[
            'A live. A imagem e o som do programa passam pelo nosso servidor de transmissão, que os envia aos canais que você escolheu. Não guardamos uma gravação. Cada canal guarda ou não a live pelas regras dele.',
            'A gravação que você faz no estúdio. É um arquivo baixado no seu computador.',
            'Os slides em PDF. São abertos no seu navegador e não são enviados à sua conta. O que você mostra no programa vai para a live.',
          ]}
        />
      </Secao>

      <Secao n={4} titulo="Se você é convidado de uma live">
        <Lista
          itens={[
            'Você entra pelo link, sem conta, e informa só um nome. O nome, a câmera e o microfone são usados na chamada, e nós não os guardamos.',
            'Quem está na sala vê e ouve você, mesmo antes de você ir ao ar. O som e a imagem vão direto de um navegador para o outro, ou por um servidor de passagem quando a rede exige. Numa ligação direta, um participante pode descobrir o endereço IP do outro.',
            'Quando quem apresenta põe você no palco, a sua imagem e a sua voz vão para a live. Elas podem ficar nos canais dessa pessoa e na gravação dela. Para tirá-las de lá, fale com quem convidou você.',
          ]}
        />
      </Secao>

      <Secao n={5} titulo="O que fica no seu navegador">
        <p>
          Guardamos no navegador a sua sessão, as preferências do estúdio e cópias dos dados e dos arquivos da conta, para o app abrir mais
          rápido. As cópias da conta são apagadas quando você sai dela. Não usamos cookies de publicidade nem ferramentas que medem a sua navegação.
        </p>
      </Secao>

      <Secao n={6} titulo="Para que usamos os dados">
        <Lista
          itens={[
            'Para abrir a sua conta, guardar o seu trabalho e fazer as suas lives.',
            'Para aplicar os limites do teste e dos planos.',
            'Para dar suporte e administrar o serviço. Nossa equipe vê o nome, o e-mail e o plano das contas.',
            'Para proteger o serviço contra abuso e cumprir a lei.',
          ]}
        />
        <p>Não vendemos os seus dados nem os usamos para publicidade.</p>
      </Secao>

      <Secao n={7} titulo="Por quais empresas os dados passam">
        <Lista
          itens={[
            'Google: a entrada na conta, as fontes de texto do site e a descoberta da ligação entre participantes de uma sala.',
            'Supabase: o banco de dados, os arquivos enviados e os avisos da sala de convidados, como quem entrou.',
            'Vercel: o site e as respostas do app.',
            'Fly.io: o servidor que envia a live aos canais.',
            'Cloudflare: a ligação entre os participantes de uma sala.',
            'Os canais que você conecta, como o YouTube e o Facebook, que recebem a live.',
          ]}
        />
        <p>
          Para funcionar, esses serviços recebem dados técnicos do acesso, como o endereço IP, o navegador e o horário. Alguns deles tratam dados fora do
          Brasil. Também entregamos dados a autoridades quando a lei obriga.
        </p>
      </Secao>

      <Secao n={8} titulo="Por quanto tempo">
        <p>
          Os dados ficam guardados enquanto a sua conta existir. Os webinars, os canais e os arquivos saem quando você os exclui no app. Ainda não há um
          botão para excluir a conta inteira: escreva para <Email /> e nós a excluímos, com o histórico das lives. Só mantemos o que a lei obrigar.
        </p>
      </Secao>

      <Secao n={9} titulo="Os seus direitos">
        <p>
          A Lei Geral de Proteção de Dados (LGPD) dá a você o direito de confirmar se tratamos os seus dados, ver, corrigir, levar para outro serviço e
          apagar esses dados, saber com quem são compartilhados e retirar um consentimento. Escreva para <Email /> com o e-mail da sua conta. Se a
          resposta não resolver, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </Secao>

      <Secao n={10} titulo="Segurança">
        <p>
          O app usa conexões criptografadas, e cada conta só lê os próprios dados. Nenhum serviço na internet é totalmente imune a falhas. Se você achar que
          alguém viu uma chave de transmissão sua, gere outra na plataforma do canal e troque-a aqui.
        </p>
      </Secao>

      <Secao n={11} titulo="Mudanças nesta política">
        <p>Quando esta política mudar, a nova versão aparece aqui, com a data no alto.</p>
      </Secao>
    </>
  );
}

function Termos() {
  return (
    <>
      <p>
        Estes termos valem entre você e a PW Stream Online, que oferece o PwStreamer. Ao criar uma conta ou usar o serviço, você os aceita. Se não
        concordar, não use o PwStreamer.
      </p>

      <Secao n={1} titulo="O serviço">
        <p>
          O PwStreamer é um estúdio de webinars e lives que funciona no navegador. Nele você agenda webinars, monta cenas com câmera, tela, slides e
          clipes, recebe convidados por um link, mostra gráficos e ofertas com QR code, grava no seu computador e envia a live aos canais que você conecta.
        </p>
        <p>
          O público assiste nesses canais, como o YouTube e o Facebook. O PwStreamer não tem uma página para assistir à live, não inscreve participantes,
          não guarda a gravação e não processa as vendas das suas ofertas.
        </p>
      </Secao>

      <Secao n={2} titulo="A sua conta">
        <p>
          Você entra com uma conta Google. Mantenha essa conta segura e use dados verdadeiros: o que é feito com a sua conta é responsabilidade sua. As
          chaves de transmissão que você guarda aqui permitem transmitir nos seus canais, então não as mostre a ninguém.
        </p>
      </Secao>

      <Secao n={3} titulo="Teste grátis e planos">
        <p>
          O teste grátis dura {DIAS_DE_TESTE} dias, sem cartão. Depois dele, o estúdio continua abrindo para montar cenas e gravar no seu computador, mas
          entrar ao vivo pede um plano.
        </p>
        <p>
          Hoje os planos pagos ainda não estão à venda e nenhuma cobrança é feita. Quando a assinatura abrir, você verá o preço e as condições antes de
          pagar, e nada será cobrado sem você assinar.
        </p>
      </Secao>

      <Secao n={4} titulo="O seu conteúdo">
        <p>
          O que você envia e transmite continua sendo seu. Nós só usamos esse conteúdo para prestar o serviço. Você responde por ele e garante que tem os
          direitos e as autorizações necessários, como os de músicas, imagens e marcas.
        </p>
        <p>Não use o PwStreamer para conteúdo que:</p>
        <Lista
          itens={[
            'seja ilegal, fraudulento ou enganoso;',
            'incite ódio, violência ou discriminação;',
            'ofenda a honra ou exponha a intimidade de alguém;',
            'viole direitos autorais, marcas ou segredos de outras pessoas;',
            'explore ou ponha em risco crianças e adolescentes;',
            'espalhe vírus ou programas maliciosos.',
          ]}
        />
      </Secao>

      <Secao n={5} titulo="Os seus convidados">
        <p>
          Avise quem você convida de que a imagem e a voz podem ir ao ar e ser gravadas, e só ponha no palco quem concordou. Quem tem o link da sala
          consegue entrar nela até você gerar outro.
        </p>
      </Secao>

      <Secao n={6} titulo="Os canais que recebem a live">
        <p>
          YouTube, Facebook e os outros canais têm regras próprias, e você precisa cumpri-las. Eles podem recusar, interromper ou apagar uma live, e isso
          não depende de nós.
        </p>
      </Secao>

      <Secao n={7} titulo="Uso adequado">
        <p>Não tente acessar contas ou dados de outras pessoas, burlar os limites dos planos, sobrecarregar o serviço ou explorar falhas de segurança.</p>
      </Secao>

      <Secao n={8} titulo="Disponibilidade">
        <p>
          Trabalhamos para o serviço ficar no ar, mas não garantimos que ele funcione sem interrupção. Uma live também depende da sua internet, do seu
          computador, dos nossos fornecedores e dos canais. Ensaie antes e, se a live for importante, grave uma cópia no seu computador.
        </p>
      </Secao>

      <Secao n={9} titulo="Suspensão e fim da conta">
        <p>
          Podemos suspender ou encerrar uma conta que descumpra estes termos, cometa fraude ou ponha o serviço em risco. Você pode parar de usar o
          PwStreamer quando quiser e pedir a exclusão da conta em <Email />.
        </p>
      </Secao>

      <Secao n={10} titulo="Responsabilidade">
        <p>
          Na medida em que a lei permite, a PW Stream Online não responde por perdas indiretas, como vendas ou audiência que você deixou de ter, nem por
          falhas da sua internet, dos canais ou de outros serviços. Nada nestes termos tira direitos que a lei dá a você, como os do Código de Defesa do
          Consumidor.
        </p>
      </Secao>

      <Secao n={11} titulo="Mudanças nestes termos">
        <p>Quando estes termos mudarem, a nova versão aparece aqui, com a data no alto. Se você não concordar com a mudança, pode pedir a exclusão da conta.</p>
      </Secao>

      <Secao n={12} titulo="Lei e contato">
        <p>
          Valem as leis do Brasil. Para tirar dúvidas sobre estes termos, escreva para <Email />.
        </p>
      </Secao>
    </>
  );
}

export function LegalModal({ isOpen, type, onClose }: LegalModalProps) {
  const privacidade = type === 'privacy';
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      icon={privacidade ? <Shield size={18} aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}
      title={privacidade ? 'Política de privacidade' : 'Termos de uso'}
      description={ATUALIZADO}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="select-text space-y-7 text-sm leading-relaxed text-[var(--ink)]">{privacidade ? <Privacidade /> : <Termos />}</div>
    </Modal>
  );
}
