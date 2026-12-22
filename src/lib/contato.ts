/**
 * O e-mail público do PwStreamer: o do botão "Falar com a gente", dos Termos
 * e da Política de privacidade. Um lugar só, para os três não discordarem.
 * O domínio precisa receber e-mail (registro MX): sem isso, os pedidos de
 * quem quer um plano e os de privacidade não chegam a ninguém.
 */
export const EMAIL_DE_CONTATO = 'contact@pwstreamer.com';

/** O endereço que abre o programa de e-mail da pessoa, com o assunto escrito. */
export const linkDeContato = (assunto?: string) =>
  `mailto:${EMAIL_DE_CONTATO}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ''}`;
