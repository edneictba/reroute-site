const { renderEmailLayout } = require('../components/email-layout');
const { renderEmailHeader } = require('../components/email-header');
const { renderEmailButton } = require('../components/email-button');
const { renderEmailFooter } = require('../components/email-footer');
const { escapeHtml } = require('../utils/escape-html');

const SUBJECT = 'Recebemos seu interesse no REROUTE';
const PREHEADER = 'Registramos seu interesse. Veja o que acontece agora.';

const normalizeSiteUrl = (siteUrl = 'https://www.reroute.com.br') => String(siteUrl || 'https://www.reroute.com.br').replace(/\/+$/, '');

const renderStatusRow = ({ color, label, status }) => `
  <tr>
    <td style="padding: 10px 0; border-bottom: 1px solid #25344A;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td width="22" valign="top"><span style="display: inline-block; width: 13px; height: 13px; border: 2px solid ${color}; border-radius: 50%;"></span></td>
          <td style="font-family: Arial, Helvetica, sans-serif; color: #FFFFFF; font-size: 14px; line-height: 20px;">${label}</td>
          <td align="right" style="font-family: Arial, Helvetica, sans-serif; color: ${color}; font-size: 11px; line-height: 20px; font-weight: 700;">${status}</td>
        </tr>
      </table>
    </td>
  </tr>
`;

const renderNextStep = ({ number, text }) => `
  <td width="25%" valign="top" style="padding: 12px 10px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td align="center" style="padding-bottom: 12px;">
          <span style="display: inline-block; width: 48px; height: 48px; border: 1px solid #25344A; border-radius: 50%; color: #8BEA32; font-family: Arial, Helvetica, sans-serif; font-size: 18px; line-height: 48px; font-weight: 700; text-align: center;">${number}</span>
        </td>
      </tr>
      <tr>
        <td align="center" style="font-family: Arial, Helvetica, sans-serif; color: #FFFFFF; font-size: 14px; line-height: 21px;">${text}</td>
      </tr>
    </table>
  </td>
`;

const renderWelcomeEmail = ({ firstName = '', siteUrl = 'https://www.reroute.com.br' } = {}) => {
  const safeSiteUrl = normalizeSiteUrl(siteUrl);
  const logoUrl = `${safeSiteUrl}/assets/images/logo-reroute-hns-640.png`;
  const mapUrl = `${safeSiteUrl}/assets/images/hns-world-map-960.jpg`;
  const greeting = firstName ? `Olá, ${escapeHtml(firstName)}!` : 'Olá!';

  const children = `
    ${renderEmailHeader({ logoUrl })}
    <tr>
      <td style="padding: 0 28px 18px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#071122" style="background: #071122; border: 1px solid #25344A; border-radius: 18px;">
          <tr>
            <td style="padding: 30px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="top" style="font-family: Arial, Helvetica, sans-serif; color: #FFFFFF;">
                    <h1 style="margin: 0 0 10px; font-size: 30px; line-height: 36px; letter-spacing: -0.02em;">Recebemos seu interesse.</h1>
                    <p style="margin: 0 0 24px; color: #8BEA32; font-size: 19px; line-height: 26px; font-weight: 700;">${greeting}</p>
                    <p style="margin: 0 0 14px; color: #FFFFFF; font-size: 16px; line-height: 25px;">Obrigado por registrar seu interesse no REROUTE.</p>
                    <p style="margin: 0 0 14px; color: #FFFFFF; font-size: 16px; line-height: 25px;">O REROUTE é um aplicativo para quem busca emagrecer e quer organizar alimentação, hidratação e registros da própria jornada.</p>
                    <p style="margin: 0 0 16px; color: #FFFFFF; font-size: 16px; line-height: 25px;">Este e-mail confirma o registro do seu interesse. O cadastro é opcional e não é necessário para acessar o aplicativo.</p>
                    <p style="margin: 0; color: #8BEA32; font-size: 16px; line-height: 24px; font-weight: 700;">O aplicativo ainda não está disponível para download. Não há vaga, convite ou acesso antecipado associado a este cadastro.</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 24px;">
                    <img src="${mapUrl}" width="520" alt="Mapa digital do Human Navigation System com rotas em azul e verde" style="display: block; width: 100%; max-width: 520px; height: auto; border: 0; border-radius: 14px;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 0 28px 18px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#071122" style="background: #071122; border: 1px solid #25344A; border-radius: 18px;">
          <tr>
            <td style="padding: 24px;">
              <h2 style="margin: 0 0 12px; color: #8BEA32; font-family: Arial, Helvetica, sans-serif; font-size: 22px; line-height: 28px;">O que acontece agora?</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  ${renderNextStep({ number: '1', text: 'Registramos seu interesse.' })}
                  ${renderNextStep({ number: '2', text: 'Podemos entrar em contato sobre o REROUTE pelos dados que você informou.' })}
                  ${renderNextStep({ number: '3', text: 'Para corrigir ou excluir seus dados, escreva para contato@reroute.com.br.' })}
                  ${renderNextStep({ number: '4', text: 'Quando o aplicativo estiver disponível, a informação estará em www.reroute.com.br.' })}
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 0 28px 18px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#091525" style="background: #091525; border: 1px solid #25344A; border-radius: 18px;">
          <tr>
            <td align="center" style="padding: 26px 24px;">
              <p style="margin: 0 0 20px; font-family: Arial, Helvetica, sans-serif; font-size: 24px; line-height: 32px; font-weight: 700;">
                <span style="color: #16B8FF;">Você define o destino.</span><br />
                <span style="color: #FFFFFF;">O REROUTE recalcula a rota quando a vida muda,</span><br />
                <span style="color: #8BEA32;">para que você continue avançando.</span>
              </p>
              ${renderEmailButton({ href: safeSiteUrl, label: 'Conhecer o aplicativo' })}
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 0 28px 8px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td width="100%" valign="top" style="padding: 0 0 12px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#071122" style="background: #071122; border: 1px solid #25344A; border-radius: 18px;">
                <tr>
                  <td style="padding: 22px; font-family: Arial, Helvetica, sans-serif;">
                    <h2 style="margin: 0 0 14px; color: #8BEA32; font-size: 21px; line-height: 27px;">O que é o REROUTE?</h2>
                    <p style="margin: 0 0 12px; color: #FFFFFF; font-size: 15px; line-height: 23px;">O REROUTE reúne, em um só lugar, os registros de alimentação, hidratação, atividade e medidas da sua jornada.</p>
                    <p style="margin: 0 0 12px; color: #FFFFFF; font-size: 15px; line-height: 23px;">Ele mostra referências calculadas a partir do que você registra.</p>
                    <p style="margin: 0; color: #FFFFFF; font-size: 15px; line-height: 23px;">Não substitui orientação de médicos ou nutricionistas.</p>
                  </td>
                </tr>
              </table>
            </td>
                      </tr>
        </table>
      </td>
    </tr>
    ${renderEmailFooter({ siteUrl: safeSiteUrl })}
    <!-- Um mecanismo real de unsubscribe será obrigatório antes do envio de campanhas recorrentes de marketing. Este e-mail é transacional e confirma o registro de interesse. -->
  `;

  return {
    subject: SUBJECT,
    preheader: PREHEADER,
    html: renderEmailLayout({ preheader: PREHEADER, children }),
    text: [
      SUBJECT,
      '',
      `${greeting}`,
      'Registramos seu interesse no REROUTE. O cadastro é opcional e não é necessário para acessar o aplicativo.',
      'O aplicativo ainda não está disponível para download. Não há vaga, convite ou acesso antecipado associado a este cadastro.',
      'Para corrigir ou excluir seus dados: contato@reroute.com.br',
      safeSiteUrl
    ].join('\n')
  };
};

module.exports = {
  PREHEADER,
  SUBJECT,
  renderWelcomeEmail
};
