# Auditoria comercial, visual e estrutural do preview de lançamento — 21/12/2026

Somente diagnóstico. Nenhuma alteração foi executada. Nenhuma recomendação foi aplicada. Base: leitura do código-fonte do worktree `reroute-site-oficial-preview` (branch `codex/site-oficial-preview`); sem novo conjunto de capturas. Decisão prevista para 22/12/2026.

## 1. Mapa de páginas e seções
| Página | Seções existentes |
|---|---|
| Home `/` | Abertura (título, COMECE JÁ, banner da Caneta) · `#aplicativo` · `#demonstracao` · `#historia` · `#planos` · `#biblioteca` · faixa `#comece-ja` · `#cadastro-topo` (formulário) · `#suporte` (FAQ) · modal de sucesso · rodapé |
| `/app/` | Abertura 3D · 6 telas (`#app-tela-0..6`) · `#planos` · faixa COMECE JÁ · `#cadastro-topo` (formulário) · `#avisos`. Sem rodapé. |
| `/para-quem/` | Seção "Para quem é" completa + rodapé (noindex) |
| `/por-que-existe/` | Seção "Quando a vida muda" + COMECE JÁ + rodapé (noindex) |
| `/conheca` | Casca vazia preenchida pelo build a partir de `<template>`s escondidos na Home; sem menu novo, rodapé nem formulário |
| `/ebook`, `/caneta`, `/ebooks` | Três páginas para o mesmo produto, menu e rodapé próprios (fora do padrão novo) |
| Institucionais | politica-de-privacidade, termos-de-uso, aviso-legal, excluir-conta |

## 2. Duplicações
- Planos idênticos na Home e em `/app/#planos` (R$ 19,90 mensal; R$ 99 anual; 72 h; e-book). Home tem 2 botões "Quero baixar o REROUTE" nos planos; `/app/` tem 1.
- Faixa "Chega de procrastinar" + COMECE JÁ idêntica na Home e em `/app/`.
- Formulário de download duplicado (Home e `/app/`), mesmo copy e mesmo envio.
- Arte `ebook-contact-art` usada 3 vezes (hero da Home, formulário da Home, formulário de `/app/`).
- Biblioteca na Home × `/ebook` × `/caneta` × `/ebooks`: o mesmo produto em 4 lugares.
- 3 placeholders "espaço reservado" em `#demonstracao` da Home, enquanto `/app/` já tem capturas reais.
- Avisos legais repetidos (`/app/#avisos`, `/para-quem/`, História, rodapé) — aceitável, falta padrão.
- "Baixar app" duplicado no cabeçalho (barra + painel mobile).

## 3. Problemas e riscos encontrados
- Placeholders visíveis na Home (3) — não podem ir ao ar.
- `/app/` exibe "Baixar direto pelo Google Play. Prévia local. Links de download e envios reais desativados." — texto de teste em página comercial.
- Checkout Kiwify (`pay.kiwify.com.br/F6MJakF`) presente no código de `/ebook`, `/caneta` e `src/scripts/ebook.js` neste worktree; a nota anterior do projeto dizia venda suspensa aguardando revisão profissional. Confirmar estado oficial antes de qualquer publicação.
- Conteúdo "escondido" na Home: `#suporte` carrega, em templates, Proposta REROUTE, Disponível agora, Método ROTA e Experiência (alimentam `/conheca`).
- `/app/` sem rodapé; `/conheca`, `/ebook`, `/caneta`, `/ebooks` com menu antigo ou sem menu.
- `noindex` em `/app/`, `/para-quem/`, `/por-que-existe/` (correto no preview; remover na publicação). Sitemap lista só Home, legais e `/conheca/`.
- Ordem das seções da Home não corresponde à ordem do menu.
- ES/EN: menu, CTAs e páginas novas só em português.
- Política de Privacidade ainda não cobre explicitamente o fluxo "receber link de download".

## 4. Informações comerciais que faltam
Prova de produto (capturas reais na Home) · credibilidade institucional em uma linha · plataformas/compatibilidade (Android/iOS, quando) · "como funciona" em 3 a 5 passos (hoje escondido) · o que cada plano inclui, cancelamento e política das 72 h · FAQ comercial curto (é gratuito? serve a quem usa GLP-1? posso cancelar? onde ficam meus dados?) · canal de contato/suporte visível.

## 5. CTAs excessivos ou repetidos
Home: ~11 pontos de conversão para um único destino (COMECE JÁ hero e faixa, 5 secundários, 2 nos planos, 2 da biblioteca, "Baixar app", envio). Recomendação: 3 (abertura, meio, faixa final). Os CTAs da série de frases perdem sentido quando as seções saírem.

## 6. Formulários duplicados
2 (Home e `/app/`). Recomendação: um só, na Home; demais páginas apontam para `/#cadastro-topo`. Hoje "Baixar app" leva a `/app/#cadastro-topo`, então a escolha altera o destino de todos os CTAs.

## 7. Aproveitável de `/conheca`
Proposta REROUTE (Destino · Rota · Execução · Acompanhamento · Recalcular) · Método ROTA (Reconhecer, Observar, Traçar, Agir) · Experiência em 6 passos (demonstração interativa) · "Disponível agora" (entrada por e-mail/Google; validar se ainda é verdade). `/conheca` em si: redirecionar ou virar página enxuta.

## 8. Institucional a preservar
CNPJ 67.892.806/0001-02, razão social, "Fundada em 2026", Curitiba · Paraná · Brasil, propriedade intelectual, marcas (REROUTE™, Human Navigation System™, HNS™, Método ROTA™), Política de Privacidade, Termos de Uso, Aviso Legal, Preferências de cookies, exclusão de conta, avisos "não prescreve medicamentos / não substitui acompanhamento profissional / resultados individuais variam".

## 9. Proposta de Home curta e comercial
1. Abertura (título, COMECE JÁ, banner da Caneta). 2. Como funciona (3 a 5 passos). 3. Aplicativo em imagens reais (3 capturas de `/app/`, link "Conhecer o aplicativo"). 4. Planos (resumo de uma linha ou só em `/app/`). 5. Faixa "Chega de procrastinar" + formulário único. 6. FAQ curto (4 a 5 itens) + rodapé.
Sai da Home: `#demonstracao`, `#historia`, `#biblioteca` (vira link para `/caneta`), `#aplicativo` (vira passo 2), templates escondidos.

## 10. Estrutura definitiva proposta (menu)
Início `/` · O aplicativo `/app/` · Para quem é `/para-quem/` · Por que existe `/por-que-existe/` · Planos `/app/#planos` · Biblioteca `/caneta` (e `/ebooks` como índice) · História `/historia/` (página própria) · Baixar app `/#cadastro-topo`.

## Tabela de recomendações
| Página | Seção | Finalidade | Recomendação |
|---|---|---|---|
| Home | Abertura + banner | Promessa e entrada | Manter |
| Home | `#aplicativo` | Resumo da jornada | Resumir (virar "Como funciona") |
| Home | `#demonstracao` (placeholders) | Mostrar o app | Remover e complementar com 3 capturas reais |
| Home | `#historia` | Credibilidade do fundador | Transferir para `/historia/` (1 linha de chamada na Home) |
| Home | `#planos` | Preço | Resumir ou remover (manter em `/app/`) |
| Home | `#biblioteca` | Venda do e-book | Resumir; transferir detalhe para `/caneta` |
| Home | Faixa COMECE JÁ | Conversão | Manter |
| Home | Formulário | Captura do lead | Manter (único) |
| Home | `#suporte` FAQ | Dúvidas | Complementar (FAQ comercial 4–5 itens) |
| Home | Templates escondidos | Alimentam `/conheca` | Transferir para página própria, depois remover |
| Home | CTAs secundários (5) | Repetição | Remover quase todos (ficam 3 CTAs) |
| Home | Rodapé | Institucional | Manter |
| `/app/` | Abertura 3D e 6 telas | Mostrar o produto | Manter |
| `/app/` | Planos | Preço | Manter (fonte única) |
| `/app/` | Faixa + formulário | Conversão | Remover formulário; apontar para a Home |
| `/app/` | Aviso "Prévia local…" | Texto de teste | Remover |
| `/app/` | `#avisos` | Aviso legal | Manter |
| `/app/` | Rodapé | Institucional | Complementar |
| `/para-quem/` | Seção completa | Segmentação | Manter; complementar com CTA principal |
| `/por-que-existe/` | Seção completa | Motivação | Manter |
| `/conheca` | Casca vazia | Página antiga | Transferir conteúdo útil; remover (redirecionar) |
| `/ebook` · `/caneta` · `/ebooks` | Produto Caneta | Venda do e-book | Resumir: unificar e padronizar menu/rodapé |
| Todas | Menu e rodapé | Navegação | Complementar (padronizar em `/ebook`, `/caneta`, `/conheca`) |
| Todas | ES/EN | Idiomas | Complementar (decisão futura) |
| Institucionais | Privacidade, Termos, Aviso, Exclusão | Jurídico | Manter; complementar a Privacidade |

## Cinco decisões pendentes (para 22/12/2026)
1. Estado oficial de venda do e-book: checkout Kiwify ativo ou suspenso?
2. Formulário único na Home, com `/app/` apontando para ele?
3. Planos só em `/app/`, ou resumo também na Home?
4. História do fundador vira página própria (`/historia/`)?
5. `/conheca`: redirecionar, ou página enxuta com Proposta e Método ROTA?

## Outras pendências herdadas (não decididas)
`REROUTE_APP_DOWNLOAD_URL` e migração de DB (source/purpose/marketing_opt_in); rótulos/coluna de origem no admin; teste real com Turnstile/Supabase/Resend; ES/EN do menu e CTAs; consent gate de analytics; dados institucionais no rodapé de `/app/`; revisão jurídica da imagem das canetas GLP-1; remover `noindex` e registrar novas rotas no sitemap na publicação.

**Nada desta auditoria foi executado.** Sem commit, push ou publicação.
