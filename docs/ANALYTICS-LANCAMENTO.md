# Analytics do site de lançamento — correção local (SITE 03)

Estado: **implementado e validado localmente; NÃO commitado, NÃO publicado.** Base: `origin/main` `7bd5f1c`; branch local `feat/analytics-lancamento` (worktree `reroute-site-lancamento`). Nada foi alterado em produção, no banco (sem migração, sem DELETE), em credenciais, identificadores ou configurações externas (Meta, Vercel, Supabase).

## 1. O que mudou

| Área | Arquivos | Efeito |
|---|---|---|
| Coletor do lançamento | `site-novo/src/scripts/analytics.js` (novo; sobrepõe o oficial só em `/lancamento`) | Só com cookies aceitos; todas as páginas; CTAs; formulário; vídeos; UTM; acesso interno |
| Páginas comerciais | `site-novo/caneta/commercial-analytics.js` | Sem envio first-party próprio (o coletor único envia) e **sem nenhum evento à Meta** |
| Meta/Metricool | `site-novo/src/scripts/meta-pixel-consent.js` (cópia ajustada) | **Suspenso** em `/ebook`, `/ebooks`, `/caneta`; `autoConfig=false` nas demais |
| Referrer | `scripts/lancamento-legal.js › applyAnalytics` | `<meta name="referrer" content="origin">` nas 3 páginas sensíveis |
| Injeção | `scripts/lancamento-legal.js`, `scripts/build-lancamento.js` | Coletor em todas as páginas HTML (jurídicas e `/ebooks` inclusive) |
| Acesso interno | `site-novo/acesso-interno.html` + `src/scripts/acesso-interno.js` | Página `/lancamento/acesso-interno` (noindex) para marcar/desmarcar o navegador |
| Formulário | `site-novo/src/scripts/script.js` | Dois eventos sem payload (tentativa, erro); cadastro inalterado |
| API | `api/analytics.js`, `server/analytics-event.js` | Ignora (204) navegadores automatizados; descarta UTM com cara de dado pessoal |
| Dashboard | `server/admin/analytics-data.js`, `analytics-exclusions.js`, `handlers/analytics.js`, `analytics-template.js`, `assets/admin/admin-analytics.js` | Site, audiência, funil, taxas, páginas, campanhas, vídeos, formulário, qualidade |
| Prévia do dashboard | `scripts/analytics-dashboard-preview.js` | Mesmo código, dados **sintéticos**, porta 4187 |
| Testes | `scripts/analytics-launch-test.js` (no `test:production`), smoke test ajustado | §7 |

Não alterados: site oficial (inclui `src/scripts/analytics.js`, `meta-pixel-consent.js` e `caneta/commercial-analytics.js` da raiz), visual, textos comerciais (inclusive o texto do banner de cookies), documentos jurídicos, app, banco, credenciais.

## 2. Modelo de dados (sem alterar o banco)

A tabela tem `CHECK` nos nomes de evento; os tipos novos reutilizam nomes existentes e se distinguem em `event_data`:

| Evento de negócio | `event_name` | `event_data` |
|---|---|---|
| Visita | `page_view` | `site` (`launch`/`official`), `collector:'launch-v2'`, `internal:true` se marcado |
| CTA / menu / cabeçalho / planos / Biblioteca / rodapé / checkout | `cta_click` | `kind:'cta'`, `name`, `target` (sem query), `area` |
| Formulário visto / iniciado | `form_open` / `form_start` | `form:'waitlist'` |
| Envio tentado / erro | `cta_click` | `kind:'form_attempt'` / `'form_error'` |
| **Cadastro concluído (API confirmou)** | `form_submit` | `stage:'success'` |
| Abandono | `form_abandon` | `form:'waitlist'` |
| Vídeo | `cta_click` | `kind:'video'`, `video`, `action` (`start`,`25`,`50`,`75`,`complete`) |

- Oficial × lançamento: pelo `page_path` (`/lancamento…`) e `event_data.site`. Linhas antigas de `/ebook` e `/caneta` (sem prefixo) já misturavam as versões e são lidas como "oficial".
- Intenção ≠ conversão: **intenção** = visitante que clicou em CTA que leva ao cadastro (`#cadastro-topo`, `COMECE JÁ`, planos, hero…); **conversão** = `form_submit` confirmado pela API. O funil exibe "Clicou no CTA (intenção)" e "Cadastro concluído" separadamente, com taxas próprias.
- Histórico e estrutura do dashboard preservados.

## 3. Consentimento
O Analytics próprio do lançamento **só envia e só grava identificadores com `accepted`**. Sem decisão ou recusado: 0 eventos e 0 cookie/storage de analytics. Revogar apaga os identificadores. **Nenhum rastreamento alternativo** foi criado.

> **Atualização 25/12 (decisão comercial): o Metricool foi removido do REROUTE** (site oficial e lançamento: script, ID, CSP e referências). Onde este documento citar Metricool, leia como histórico. O Analytics próprio, o dashboard, o Meta Pixel (com as restrições) e o Clarity (desativado) permanecem. Nenhuma ferramenta substituta foi contratada; dados históricos e contas externas não foram tocados.

## 4. Meta Pixel / Metricool — suspensão
**Regra aplicada (25/12): sem prova de conformidade com as regras vigentes da Meta, o Pixel fica suspenso.**
- **Suspensas (Pixel + Metricool não carregam; 0 scripts, 0 `fbq`, 0 requisições Meta/Metricool, mesmo após aceitar cookies):** Home `/`, `/app`, `/para-quem`, `/ebook`, `/ebooks`, `/caneta`. `Lead` desativado nelas. O Analytics próprio continua (com consentimento). Lista = constante `SENSITIVE_PAGES` em `site-novo/src/scripts/meta-pixel-consent.js`.
- **Avaliação do conteúdo (sinais diretos e indiretos de saúde):**

| Página | Sinais encontrados | Situação |
|---|---|---|
| Home | título "Emagrecer é o objetivo…", descrição "foco inicial em emagrecimento", formulário de cadastro (o evento `Lead` indica interesse em emagrecer) | suspensa |
| /app | título "Organize sua rotina de emagrecimento", seção "Déficit calórico e acompanhamento GLP-1", medicamentos, saúde, calorias | suspensa |
| /para-quem | GLP-1, medicamentos, saúde, emagrecimento como objetivo | suspensa |
| /ebook, /ebooks, /caneta | caneta/GLP-1, emagrecimento | suspensas |
| /historia, /por-que-existe | "emagrecimento" em título, descrição e corpo | **Pixel ainda ativo** (fora do escopo pedido; mesmo risco — §8) |
| Políticas/termos | menção a "dados de saúde" | **Pixel ainda ativo** (§8) |

- Nas páginas em que o Pixel continua: `fbq('set','autoConfig',false)` antes do `init` (sem coleta automática de cliques/metadados). Nas suspensas, `<meta name="referrer" content="origin">` evita enviar a URL temática como referrer (Kiwify, Google Play).
- **Capacidade de anunciar preservada:** código e ID do Pixel intactos; nada alterado na Meta. Anúncios podem rodar sem Pixel nessas páginas, medidos por UTM + Analytics próprio (campanhas e conversões no dashboard). Reativar = remover a página de `SENSITIVE_PAGES`, só após validar as regras vigentes ou com orientação da Meta.
- Dataset 653689209335433 (leitura): `enable_automatic_matching:false`.
- Fontes consultadas são secundárias ([resumo dos Business Tools Terms](https://conductatlas.com/platform/meta/meta-business-tools-terms/provision/CA-P-063758/prohibition-on-sharing-sensitive-health-and-financial-information/); [análise jurídica](https://foleyhoag.com/news-and-insights/blogs/security-privacy-and-the-law/2025/january/meta-s-new-advertising-rules-key-considerations-for-health-and-wellness-businesses/)); o texto vigente da Meta não foi obtido diretamente, portanto a conformidade **não foi comprovada**.

### Outras ferramentas externas
| Ferramenta | Onde / quando | Risco |
|---|---|---|
| Cloudflare Turnstile | formulário da Home, sem consentimento (antispam) | recebe IP/navegador, não o conteúdo do formulário; essencial; citar na política |
| Meta Pixel / Metricool | páginas não suspensas, só com aceite | ver tabela acima |
| Vercel Web Analytics | /ebook, /caneta, só com aceite | caminho da URL vai à Vercel (processadora) |
| Microsoft Clarity | **desativado** | nenhum |
| Kiwify, Google Play | links de saída | referrer limitado à origem nas páginas sensíveis |
| Supabase | só no servidor (`/api/register-lead`) | o navegador não o chama |
| jsDelivr | permitido no CSP, não usado | nenhum hoje |
Sem Google Fonts, GTM, YouTube ou CDNs de terceiros em execução.

## 5. Acessos internos, automatizados e indeterminados
Categorias (classificadas **na leitura**, nada é apagado; `server/admin/analytics-exclusions.js`):
- **Interno**: navegador marcado em `/lancamento/acesso-interno` (ou `?rr_internal=on` / `off`): os eventos continuam gravados com `internal:true`; ou lista `ANALYTICS_EXCLUDED_VISITOR_IDS` (variável que só você configura na Vercel; nenhum ID de pessoa fica no código). **Resolução de tela nunca classifica ninguém como interno.**
- **Automatizado**: `event_data.test`, ou impressão digital impossível para visitante real, na janela 23–25/12/2026 (Windows+Chrome com "tela" 800×600/390×844/390×800/320×600/320×800; 1024×10000; Chrome 800×600 em Linux/Other; Android en-US 412×732). Daqui em diante a API já descarta navegadores headless.
- **Indeterminado** (fica visível, rotulado): sem user-agent (páginas comerciais antigas) e Chrome 1920×1080 en-US/Linux.
- **Real**: o resto.

Dashboard → seletor **Audiência**: Comercial (padrão: reais + indeterminados), Somente reais, Somente indeterminados, Somente internos, Somente testes e robôs, Tudo. O painel "Audiência" mostra eventos, visitantes, sessões e visitas de cada categoria e as regras aplicadas. Reverter = escolher "Tudo" ou remover a regra.

Contagens exatas (consulta somente-leitura em 25/12 ~02:30 BRT; janela 23/12 00:00 a 25/12 23:59 BRT; 2.117 eventos lidos — inclui tráfego novo desde o primeiro levantamento, que tinha 2.056):

| Categoria | Eventos | Page views | Visitantes | Sessões |
|---|---:|---:|---:|---:|
| Automatizado — headless Windows | **942** | 413 | 41 | 43 |
| Automatizado — robôs/verificadores | **11** | 6 | 6 | 6 |
| Indeterminado — Chrome 1920×1080 ambíguo (visível) | 3 | 2 | 2 | 2 |
| Indeterminado — sem user-agent (visível) | 175 | 65 | 12 | 12 |
| Real (inclui seu navegador 3440×1440 — centenas de eventos — enquanto não marcado como interno) | 986 | 208 | 4 | 15 |

**Verificação de falsos positivos:** nenhuma linha com referrer externo (Facebook), UTM de campanha, Android, iOS ou macOS caiu em "automatizado"; os 5 eventos "headless com referrer" têm referrer `www.reroute.com.br` (navegação interna dos meus testes).
**Ampliação (25/12):** a regra headless Windows cobre agora **22/12 a 25/12** (consulta somente-leitura: 22/12 = **93 eventos / 43 page views / 4 visitantes / 4 sessões**, 0 com referrer ou UTM, 0 cadastros). Total headless: 93 + 942 = **1.035 eventos**. Nada apagado ou alterado: a classificação é só na leitura; "Tudo" no seletor Audiência reverte. A regra de robôs também casa 2 eventos Android 412×732 em 22/12, **não** incluídos (pedido só os 93).
**Seu navegador histórico:** para tirá-lo do "real" use a página `acesso-interno` daqui em diante; para o histórico, informe o ID (`reroute_analytics_visitor` no seu navegador) via `ANALYTICS_EXCLUDED_VISITOR_IDS`.

## 6. Dashboard (`/admin/analytics`)
Preserva a estrutura. Novos: filtro **Site** (oficial, lançamento ou ambos) e **Audiência**; cards de visitantes, **sessões**, intenção e cadastros concluídos; funil com intenção × conversão; **taxas** (intenção, formulário visto, início, tentativa, conclusão, conversão, conclusão ÷ intenção); comparativo oficial × lançamento; campanhas (UTM); **desempenho das páginas** (visitas, visitantes, sessões, tempo médio, rolagem ≥75%, cliques, cadastros); cliques por botão e área; formulário por etapa; **vídeos com retenção** (50%, 75%, conclusão); qualidade da audiência. `page_view` repetido em < 2 s é ignorado.

## 7. Validação
Ambiente controlado (Chrome local no preview `127.0.0.1:4186`; Meta, Metricool, Clarity, Vercel, Supabase, Kiwify e APIs de produção **bloqueados**; fetch/beacon interceptados). Nenhum evento chegou à produção; nenhum lead foi criado.

| Item | Resultado |
|---|---|
| 12 páginas × (sem decisão / recusado / aceito) | Sem decisão e recusado: 0 eventos, 0 identificadores. Aceito: `page_view` + scroll em todas, `site=launch` |
| Meta/Metricool em `/ebook`, `/ebooks`, `/caneta` | 0 `fbq`, 0 script, 0 requisição a Meta/Metricool/Clarity; Home/App/História/Privacidade: `set autoConfig false` → `consent` → `init` → `PageView` |
| Aceite/revogação | Aceite → `page_view` + identificadores; revogação → 0 eventos e identificadores apagados |
| CTAs | COMECE JÁ, logo, menu, Biblioteca, hero, rodapé, plano do App, checkout Kiwify (ebook e caneta), Voltar, rodapé jurídico |
| Formulário | Aberto, iniciado, tentativa, erro e sucesso (**eventos simulados; sem envio real**); sem dados digitados no payload |
| **Vídeos — reprodução completa real** | `/historia` (55 s), `/ebook` e `/caneta` (84 s), a 4×: `start`, `25`, `50`, `75`, `complete` — um de cada, sem duplicata. Vídeo decorativo em loop ignorado |
| UTM | 5 parâmetros preservados na navegação (`/`→`/app`); `fbclid` e e-mail não propagados; UTM com e-mail/telefone descartada |
| Acesso interno | Página marca/desmarca; navegador marcado envia `internal:true` e deixa de enviar ao desmarcar; `navigator.webdriver` → 0 eventos |
| Dashboard (prévia 4187, dados sintéticos) | Filtros Site e Audiência (6 combinações), 1366 e 390 px sem overflow nem erro de JS; categorias, taxas, páginas, campanhas, vídeos e comparativo preenchidos |
| Filtros × visitantes reais | Regras testadas contra as combinações reais do banco (somente leitura) e em testes unitários: celulares reais, referrer Facebook, iOS e telas de monitor não são afetados |
| Lint, smoke test do Analytics, `analytics-launch-test`, `meta-pixel-consent-test` | PASS |

**Pendente / não testado:** envio real ao `/api/analytics` e leitura no dashboard de produção (só após o deploy); Meta Pixel e Metricool reais (só comportamento local); Vercel Web Analytics (lógica inalterada, script bloqueado no teste); cadastro real de lead (proibido); vídeos em aparelhos móveis reais; CSP de produção (a página `acesso-interno` usa script externo por causa dela).

## 8. Decisões que dependem de você (status em 25/12: Analytics PUBLICADO — PR #22, produção c8636e7; ver CONTINUIDADE_CODEX)
1. /historia, /por-que-existe e páginas legais têm o mesmo sinal de emagrecimento/saúde e ainda carregam o Pixel (com consentimento). Sugiro suspender também até validar com a Meta.
2. Informar o ID do seu navegador histórico (ou aceitar que o histórico fique em "reais"); daqui em diante use `acesso-interno`.
3. Texto do banner de cookies: minuta em `docs/ANALYTICS-BANNER-COOKIES-MINUTA.md` (não aplicada; exige aprovação jurídica).
4. Os 2 eventos de robôs de 22/12 (Android 412×732): incluir ou não.

## 9. Rollback
`git revert` do commit. Classificação só na leitura: nada a desfazer no banco.
