# Minuta — texto do banner de cookies (NÃO APLICADA)

> Rascunho para revisão jurídica. Nada neste arquivo foi publicado ou colocado no código. Textos legais exigem aprovação do proprietário; prazos de retenção, bases legais e responsáveis **não** foram inventados e estão marcados como pendentes.

## Por que mudar
Texto atual (`src/scripts/meta-pixel-consent.js`): "usamos cookies de marketing para mensurar visitas e cadastros e **melhorar nossos anúncios**" e botão "Aceitar cookies de marketing". Hoje o aceite também liga o **Analytics próprio** (visitas, páginas, cliques, formulários, vídeos), e o Pixel/Metricool estão **suspensos** em Home, App, Para quem, e-books e caneta. O texto fala de anúncios onde não há anúncio; a minuta descreve a finalidade real.

## Finalidades reais (com consentimento)
1. **Medição própria**: visitas, páginas, origem (UTM), cliques em botões, etapas do formulário, reprodução de vídeo. Identificador anônimo de visitante/sessão; sem nome, e-mail ou telefone.
2. **Publicidade (Meta Pixel / Metricool)**: somente nas páginas em que estiver ativo (hoje: /historia, /por-que-existe e páginas legais, salvo decisão de suspender).
3. **Estatística do Vercel**: apenas /ebook e /caneta.
Sempre ativo, sem consentimento: Cloudflare Turnstile (segurança do formulário).

## Texto do banner (compacto)
**PT** — "Com sua autorização, usamos cookies para medir como o site é usado (páginas visitadas, cliques, formulários e vídeos) e, em algumas páginas, para mensurar anúncios. Não usamos esses dados para identificar você. Em páginas sobre saúde e emagrecimento não compartilhamos dados com plataformas de anúncios. O site funciona normalmente se você recusar." Botões: **Recusar** · **Aceitar**. Link: Política de Privacidade.

**ES** — "Con tu autorización, usamos cookies para medir cómo se usa el sitio (páginas visitadas, clics, formularios y videos) y, en algunas páginas, para medir anuncios. No usamos estos datos para identificarte. En páginas sobre salud y adelgazamiento no compartimos datos con plataformas de anuncios. El sitio funciona normalmente si los rechazas." Botones: **Rechazar** · **Aceptar**.

**EN** — "With your permission, we use cookies to measure how the site is used (pages viewed, clicks, forms and videos) and, on some pages, to measure ads. We do not use this data to identify you. On pages about health and weight loss we do not share data with advertising platforms. The site works normally if you decline." Buttons: **Reject** · **Accept**.

## Painel de preferências (texto longo)
- Título: "Preferências de cookies" (mantido).
- Aceito: "Medição do site ativada. Você pode revogar quando quiser." / Recusado: "Medição desativada. Você pode alterar quando quiser."
- Botões: "Recusar cookies não essenciais" (mantido) · "Aceitar cookies de medição" (substitui "marketing").

## Ajustes correspondentes na Política de Privacidade (pendentes de aprovação)
- Listar as finalidades acima e os terceiros: Cloudflare (Turnstile), Meta/Metricool (quando ativos), Vercel.
- Retenção dos eventos de analytics: **[definir]**. Base legal: consentimento (a confirmar pelo jurídico). Contato/encarregado: **[definir]**.
- Afirmar "não compartilhamos dados em páginas de saúde" só depois de a suspensão estar publicada e aprovada.

## Como aplicar (quando aprovado)
Alterar apenas `COPY`/banner em `site-novo/src/scripts/meta-pixel-consent.js` (overlay do lançamento), rebuild, validar PT/ES/EN em 320–1920 px. A chave de consentimento (`reroute_marketing_consent`, versão `2026-08-16`) deve ter a versão incrementada para repetir a pergunta.
