# Versão de lançamento — /lancamento/

Publicação do site novo em **https://www.reroute.com.br/lancamento/** sem alterar a home oficial.

## Como funciona
- `site-novo/` guarda **somente os arquivos novos ou modificados** do site novo, com o mesmo caminho relativo da raiz (HTML das páginas, `app/`, `src/scripts/*`, `src/styles/*`, capturas do app, vídeo/legendas da história, legendas da Caneta).
- `scripts/build.js` gera o site oficial como sempre e, no fim, chama `scripts/build-lancamento.js`.
- `build-lancamento.js` monta `dist/lancamento/` = assets/scripts/estilos oficiais já gerados em `dist/` + sobreposição de `site-novo/`, e reescreve todos os caminhos para `/lancamento/...`:
  - só prefixa caminhos que existem dentro do pacote; `/api/*` e arquivos grandes (vídeo da Caneta, 76 MB) continuam apontando para a raiz oficial;
  - caminhos relativos viram absolutos (necessário porque `trailingSlash=false` serve `/lancamento` sem barra final);
  - canonical/og:url das páginas apontam para `/lancamento/...`;
  - patches explícitos e verificados por contagem (o build falha se mudarem): detecção de página atual (`location.pathname`) ignora o prefixo; `script.js` não envia o campo `source` (a API de produção só aceita `name`, `email`, `whatsapp`, `turnstileToken`);
  - o build **falha** se alguma referência de HTML/CSS ficar sem destino.
- `vercel.json`: cabeçalho `X-Robots-Tag: noindex, nofollow` em `/lancamento/*` enquanto a troca da home não for autorizada.

## O que NÃO foi alterado
Home oficial (`/`), `/caneta`, `/ebook`, páginas legais oficiais, `api/`, `server/`, e-mails, Supabase, RLS, portal e admin. Nenhum arquivo oficial foi tocado: tudo vive em `site-novo/` e `dist/lancamento/`.

## Pendência de backend (não incluída de propósito)
O fluxo "link de download por e-mail" desenvolvido no preview (`api/register-lead.js`, `server/download-config.js`, `resend-client`) **não** faz parte desta publicação: ele falha fechado sem `REROUTE_APP_DOWNLOAD_URL`. Os formulários de `/lancamento/` usam a API de produção existente (cadastro do lead + e-mail de boas-vindas). Os textos da página prometem "link para baixar o REROUTE por e-mail": alinhar antes de trocar a home.

## Troca da home (futura, depende de autorização)
Promover o conteúdo de `site-novo/` para a raiz exige: sobrepor os arquivos na raiz, remover o prefixo no build e rever sitemap/canonicals/redirects. Não faz parte desta entrega.

## Atualização 23/12/2026 — cadastro e planos

- `/lancamento/app`: preços em dois cards (plano mensal e anual), botões "Começar agora →" para o cadastro; nota de que o app ainda não está no Google Play e de que quem assinar ganha o e-book.
- Home: removidos "Conhecer a proposta ↓" e a frase abaixo do botão; botão da Biblioteca em destaque; cadastro agora comunica registro de interesse e lançamento previsto (sem prometer download imediato), em PT, EN e ES.
- Back-end inalterado: a API de produção continua aceitando só `email, name, turnstileToken, whatsapp` e enviando o e-mail de boas-vindas.
