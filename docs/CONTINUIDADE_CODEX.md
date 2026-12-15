# Continuidade Codex — REROUTE Landing Page

Estado conferido em 18/11/2026. Documento de continuidade, não aceite funcional nem autorização de publicação. Ler também o AGENTS.md inteiro. Esta execução alterou somente documentação; não executou builds, testes, formulários, commit, push ou deploy.

## 1. Identidade e estado verificável

| Item | Evidência atual |
|---|---|
| Pasta oficial | `D:\REROUTE\Site\reroute-site` |
| GitHub | https://github.com/edneictba/reroute-site — repositório público |
| Branch local | `main` |
| HEAD local | `90fded83dffc5ad83582bfa67375be2cfbbbb682` |
| Referência local origin/main | Mesmo commit; está desatualizada em relação ao servidor |
| main remoto consultado | `b6095abeaab39d281677a309c39f567ba57b35af` |
| Comparação remota | Remoto sete commits à frente, zero atrás; não foi feito fetch/pull |
| Worktrees locais | Uma, na pasta oficial |
| Estado anterior a estes documentos | Sem alterações locais reportadas por git status |
| Produção oficial | https://www.reroute.com.br/ |
| Domínio sem www | Redireciona para www; ambos verificados na Vercel |
| Vercel | Projeto `reroute-site`, equipe `rerouteapp`, Node 24.x, frontend sem framework |
| Deployment de produção mais recente consultado | `dpl_B2qXQANLnz6EByt53gzdDftMA4zV`, READY, 03/11/2026 14:56:53 America/Sao_Paulo |

A consulta pública retornou HTTP 200 para a landing, robots.txt e sitemap.xml. A Vercel não forneceu SHA Git no deployment mais recente: **não está comprovado que a produção corresponda exatamente ao HEAD local ou ao main remoto**. Um deployment anterior está associado ao commit remoto citado; isso não estabelece a origem do deployment mais recente.

**Risco imediato:** desenvolver/publicar a partir do checkout antigo pode perder mudanças já publicadas. Antes de qualquer próxima mudança funcional, comparar a base com o remoto e obter autorização para sincronizar o checkout. Não fazer pull, checkout, reset ou substituir arquivos automaticamente para resolver esta diferença.

Os sete commits remotos acrescentam imagem de campanha, ajuste de analytics admin, novos logos de cabeçalho/rodapé, rodapé institucional, cache de CSS e tracking Metricool consentido. Arquivos envolvidos: `assets/admin/admin-app-analytics.js`, `assets/email/conheca-reroute.jpg`, `assets/images/footer-reroute-logo.png`, `assets/images/logo-reroute-neon.png`, `index.html`, `server/admin/analytics-template.js`, `src/scripts/meta-pixel-consent.js`, `src/styles/style.css` e `vercel.json`. Não trazer de volta versões anteriores desses arquivos por acidente.

Branches/PRs: somente a branch e o worktree locais acima foram confirmados. Não foi levantado um inventário completo de PRs ou branches remotas; não presumir inexistência. Nenhum PR foi criado nesta execução.

## 2. Arquitetura e estrutura

HTML, CSS e JavaScript estáticos; funções Node serverless na Vercel. Não há React/Next no frontend. `package.json` chama o projeto de `reroute-hns-landing`; esse nome histórico não muda a pasta/domínio oficiais.

| Área | Fontes e responsabilidade |
|---|---|
| Landing | `index.html`, `src/styles/style.css`, `src/scripts/`, `assets/` |
| Conteúdo institucional | `conheca/`, páginas legais na raiz |
| Templates de email | `src/emails/`, `server/resend-client.js` |
| Funções públicas | `api/register-lead.js`, `api/analytics.js`, lógica em `server/` |
| Admin | `admin/`, `api/admin-*.js`, `server/admin/` |
| Portal | `portal/`, configuração própria `vercel.portal.json` |
| Contratos SQL | `supabase/`; presença do arquivo não comprova aplicação no servidor |
| Build e verificações | `scripts/`, `package.json`, lockfiles |
| Documentação | `docs/adr/`, `docs/portal/`, `docs/planejamento/` |

Dependências declaradas incluem `@supabase/supabase-js` 2.111.0 e `write-excel-file` ^4.1.1. Existem package-lock.json e pnpm-lock.yaml; não remover nem atualizar dependências apenas para documentação.

`dist/` e `dist-portal/` são saídas geradas. Não editar runtime-config ou HTML gerado como fonte. `scripts/build.js` recria dist; `scripts/vercel-build.js` decide entre landing e portal por identidade do projeto/URL Vercel e pode substituir dist pelo resultado do portal. Não executar build para descobrir o contexto.

A pasta pai `D:\REROUTE\Site` não é o repositório oficial e contém materiais antigos e leads: não usar como raiz de build nem vasculhar dados pessoais. REROUTE Mobile e Olivercast estão fora desta tarefa e não devem ser alterados.

## 3. Páginas, componentes e funcionalidades

Superfície pública: `/`, `/conheca/`, `/politica-de-privacidade.html`, `/termos-de-uso.html`, `/aviso-legal.html`; robots/sitemap e manifesto. A landing inclui hero/cadastro, por que existe, público, funcionamento, organização, método ROTA, apresentação ilustrativa, história, HNS e CTA Conheça.

Componentes existentes: navegação responsiva, cabeçalho com scroll, animações de entrada, seletor de idioma, formulário de lista de espera, telefone internacional, modal de retorno e links legais. O tour é apresentação ilustrativa: não declarar que demonstra a versão atual do aplicativo.

Há **três idiomas: PT, ES e EN**, implementados por `src/scripts/i18n-bootstrap.js` e `i18n.js`. Preservar chaves e troca de idioma ao alterar textos; imagens promocionais não se tornam traduzidas automaticamente.

Portal de investidor e admin compartilham o repositório, mas são superfícies separadas. Admin possui login, dashboard, leads, analytics, usuários, feedbacks, exportação e configurações. Não confundir cadastro de lead com criação de conta autenticada do aplicativo ou acesso ao portal/admin.

## 4. Cadastro, integrações e segurança

Caminho atual de cadastro no código: `waitlistForm` → `src/scripts/script.js` → POST `/api/register-lead` → `server/lead-registration.js` → RPC `register_public_lead` → retorno genérico. Nome, email e telefone são validados; telefone normalizado em E.164; payload restrito e limitado a 8 KiB. Há verificação de método, Content-Type, origem/host e Cloudflare Turnstile no servidor, incluindo hostname esperado. O RPC distingue criação, existência e rate limit.

Somente criação nova aciona `server/resend-client.js` e o template de boas-vindas. O envio usa chave idempotente derivada do email normalizado e timeout; falha do email não desfaz o cadastro nem comprova entrega. Não reenviar email ou inserir leads reais para um teste documental.

Admin usa Supabase Auth, consulta de usuário admin ativo, rate limit/auditoria e cookies HttpOnly, SameSite=Strict, Secure em produção. Não inferir MFA ou políticas produtivas não verificadas. SQL/RLS foi observado apenas no código; não houve leitura de dados nem auditoria de privilégios em produção.

Integrações: Supabase (leads/portal/admin), Resend (boas-vindas), Turnstile (antibot), analytics próprios e Meta por consentimento; Metricool consentido foi adicionado no remoto e ainda não está no checkout local. Não carregar tracking antes do consentimento nem enviar contatos ou conteúdo sensível em eventos/logs.

Configuração: consultar nomes em `.env.example`, nunca copiar valores reais para documentação. Variáveis de serviço, segredo Turnstile, email, auditoria e rate limit pertencem ao servidor. Chaves públicas/site key têm finalidade distinta; nunca converter service role em configuração do navegador. Este repositório é público: não incluir `.env`, cookies, sessões, exportações de leads, tokens ou credenciais em commits/evidências.

`vercel.json` contém CSP, HSTS e outras proteções, cache restritivo para runtime-config/admin e noindex de áreas privadas. Não relaxar esses controles para corrigir integração sem análise específica. Não alterar RLS ou reintroduzir INSERT anônimo com base em um texto histórico do AGENTS.

## 5. Identidade visual e responsividade

Referência de design: `docs/planejamento/03-identidade-visual.md`, fontes atuais e arte publicada. Tema escuro navy, painéis arredondados, azul/ciano e verde/mint; tokens locais incluem #020617, #07111f, #0b1220, #1687ff, #22d3ee, #22c55e e #9fffc2. Container máximo 1180 px; fonte de sistema com Segoe UI/Roboto/Inter/Arial. Não redesenhar, reescrever ou distorcer o logo nem alterar fotos/copy aprovada ou alegações clínicas por iniciativa do agente.

**Logo vigente observado na produção:** cabeçalho `assets/images/logo-reroute-neon.png`, rodapé `assets/images/footer-reroute-logo.png`. Esses arquivos estão no main remoto. O checkout local antigo ainda referencia `logo-reroute-hns-640.png` e `logo-reroute-redonda.png`. O guia histórico não autoriza regredir para essas artes. Confirmar a base antes de trabalhar na marca.

CSS possui media queries de desktop/mobile, incluindo 1100, 900, 860, 820, 767, 640, 520, 420, 390 e 360 px, landscape e reduced-motion. Commits locais `1de8bb9` e `1fd9100` corrigiram hero mobile em coluna única e regra conflitante: preservar. A existência dessas regras não é aceite visual atual. Nenhuma captura ou navegação responsiva foi testada nesta tarefa.

Próxima validação visual autorizada deve conferir menu, hero, telefone/formulário, tour, história, rodapé e consentimento em desktop e mobile, incluindo larguras estreitas, sem enviar cadastro real automaticamente.

## 6. Vercel e publicação

Dois projetos compartilham o repo: `reroute-site` (landing, domínio www) e `reroute-portal` (portal.reroute.com.br). Não publicar portal com build da landing nem o inverso. A configuração local da landing usa `node scripts/vercel-build.js`, output dist e rewrites de API/admin; a do portal tem saída dist-portal. Não modificar portal em uma tarefa de landing.

Não existe vínculo local `.vercel/project.json` neste checkout. Não executar link/pull/login/deploy por suposição: isso pode criar arquivos ou baixar segredos. Identificar explicitamente equipe e projeto antes de qualquer ação futura autorizada. O AGENTS histórico descreve deploy automático ligado à main; por isso push/merge deve ser tratado como ação de publicação potencial, nunca mera etapa automática de documentação.

Domínio canônico atual www.reroute.com.br está correto na landing observada, robots e sitemap; a advertência histórica de canonical reroutehns.com.br não representa o estado conferido. Não houve verificação atual de plano/cobrança Vercel. A ausência de SHA no deployment mais recente impede declarar igualdade entre código e produção.

## 7. Validação, problemas conhecidos e pendências

Implementado no código: páginas institucionais, três idiomas, cadastro protegido, email idempotente, admin, analytics e separação de build portal/landing. Observado em produção nesta tarefa: HTTP 200, canonical www, logos novos, robots/sitemap e headers CSP/HSTS. Isso não comprova envio de email, gravação de lead, autenticação administrativa ou comportamento completo de formulário.

Comandos existentes para uso futuro conforme escopo: `npm run lint`, `npm run test:production` (email, admin, analytics, Meta consent, readiness) e `npm run test:portal-production`. `npm run dev` executa build local antes do servidor estático; não equivale por si só às funções serverless reais. Nesta tarefa nenhum teste foi executado e não há novo PASS funcional.

Pendências comprovadas:
- Checkout sete commits atrás: risco principal antes de editar/publicar.
- AGENTS tem orientações históricas sobre domínio, dois idiomas, INSERT público e push obrigatório que precisam ser interpretadas pelo adendo atual.
- `docs/email-system.md` descreve fluxo antigo com gravação direta e `/api/send-welcome-email`; o caminho atual é `/api/register-lead`. Não restaurar endpoint antigo com base nessa documentação.
- Auditoria `docs/landing-aquisicao-auditoria.md` e planejamento são referências históricas, não lista automaticamente atualizada de defeitos.
- Não há aceite responsivo/formulário/integrações renovado nesta execução.

Alterações locais desta entrega: somente adendo em AGENTS.md e este documento novo, não publicados. Nenhuma modificação funcional anterior foi encontrada pelo status inicial. Como não houve commit/push, novas clones/worktrees não herdarão automaticamente estes documentos; devem lê-los na pasta oficial ou receber cópia documental autorizada.

## 8. Retomada por Codex no Orca

1. Abrir a pasta oficial, ler AGENTS.md completo e este arquivo antes de editar. Não usar o diretório Mobile atualmente aberto como raiz do site.
2. Conferir somente leitura: raiz Git, branch, HEAD, status, worktrees e diferenças locais. Usar `GIT_OPTIONAL_LOCKS=0` em verificações para evitar atualização opcional do índice. Não descartar diffs.
3. Resolver a diferença conhecida com o remoto somente quando houver autorização para atualizar a base. Preservar este adendo e mudanças remotas de marca/tracking.
4. Escolher a superfície correta e uma tarefa concreta autorizada. Não repetir inventário global, instalar framework ou reconstruir funcionalidades existentes.
5. Verificar comportamento afetado e registrar limite da evidência (estático, local, preview ou produção). Teste de formulário pode criar lead/email; requer escopo e dados autorizados.
6. Commit/push/deploy, consultas de dados pessoais, migrações e configuração produtiva não são autorizados por este documento. Não modificar Mobile ou Olivercast.

No ambiente desta execução o comando `orca` não estava disponível no PATH; nenhuma configuração/worktree Orca foi alterada. Em uma sessão Orca, seguir a skill orca-cli: resolver ORCA_CLI_COMMAND quando fornecido, orca-dev se ORCA_DEV_REPO_ROOT aplicável, ou orca no Windows; carregar `skills get orca-cli --json` antes de operar. Não inventar comandos nem abrir um runtime paralelo para compensar a ausência do CLI. A continuidade principal está nos arquivos do repo, não em histórico de chat ou resultados de agentes inacessíveis.

Prioridade recomendada: atualizar a base com autorização, preservar a marca/consentimento remotos, executar validações direcionadas da alteração solicitada e então corrigir documentação histórica no escopo aprovado. Nenhum defeito funcional novo foi declarado corrigido nesta entrega.

## Fontes consultadas

AGENTS.md original; package.json; configurações Vercel; scripts de build; index.html; CSS e scripts i18n/cadastro/analytics; funções register-lead e admin; lógica de cadastro e email; documentação de identidade, aquisição e email; Git local, ls-remote e comparação GitHub; metadados de projeto/deployments/domínios Vercel; GET público da landing, robots e sitemap. Nenhum segredo, lead, conta privada ou dado do aplicativo foi coletado.

## Verificação final desta entrega

O status final mostrou somente AGENTS.md modificado e este documento não rastreado; HEAD e branch permaneceram iguais e git diff --cached não mostrou alterações preparadas. O hash físico de .git/index variou entre as leituras (030E771C… para F20D2D7C…), apesar de as consultas desta execução usarem GIT_OPTIONAL_LOCKS=0. A origem dessa variação não foi determinada; não foi feita restauração nem escrita deliberada no índice. Portanto, não há comprovação de identidade byte a byte do índice durante todo o intervalo. O conteúdo original de AGENTS.md foi verificado e preservado integralmente como prefixo, com adendo ao final.

---

## Adendo LP-EBOOK — publicação e homologação (13/12/2026)

Continuidade assumida pelo Claude após o limite do Codex. Substitui o estado "sem commit/deploy" acima para a página `/ebook` e a arte da home.

### Recuperação
- O Codex deixou tudo **não commitado** (nenhum commit/deploy prévio). A base local estava 7 commits atrás do remoto; foi sincronizada com `git merge --ff-only origin/main` (b6095ab, logos novos + Metricool preservados). Nada do trabalho local foi descartado.
- Confirmado no código/navegador: capa holográfica oficial (hash idêntico ao arquivo da V1.6), logos publicados (`assets/images/logo-reroute-neon.png`, `footer-reroute-logo.png`), preço R$ 29,90, números 194/33/24/114/12/16, halter inteiro, responsivo.
- Removidos de `assets/ebook/` os artefatos obsoletos: logos antigos, capa anterior, `cover-real.webp`, imagens não usadas.

### Commits e deploys (produção, projeto `reroute-site`, todos READY)
| Commit | Conteúdo | Deployment |
|---|---|---|
| 78e5ebc | Página `/ebook`, assets, arte promocional da home (WebP + PNG), build | dpl_HFNxBx7Can57NmNxBnNmbzVjoTTD |
| 2852e8f | canonical/OG/Twitter + imagem de compartilhamento; capa/ilustrações em WebP | dpl_7H6TCerPYWBvNg5ELgTNnrfxZE43 |
| 9356ed1 | Proporção da arte da home em tablet (sem max-height) | dpl_9hvjFaDTkk6DcJ2mCveQPdV6MwHM |
| a2c3c83 | Botões de compra habilitados com checkout oficial (autorizado pelo proprietário) | dpl_8c8bLmgSHnKbrSMfe15UM6m1X9x4 |

### Alterações
- Home: arte antiga à esquerda do formulário substituída por `assets/images/ebook-home-capa-reroute.(webp|png)`, inteira clicável → `https://www.reroute.com.br/ebook` (mesma aba), brilho discreto no hover, sem distorção. A arte anterior (`cadastro-reroute-primeiros-acessos*.png`) permanece em `assets/images/` para reuso. Formulário, i18n e integrações intactos. **Pendência:** a arte é só em português; ES/EN agora veem a mesma arte (o troca-arte por idioma em `i18n.js` ficou inerte, sem alteração do arquivo).
- `/ebook`: botões do cabeçalho, hero, oferta e barra mobile → `https://pay.kiwify.com.br/F6MJakF`; oferta com "QUERO MEU GUIA DIGITAL"; textos "Vendas ainda não disponíveis" e "Produto indisponível" removidos; gradiente azul/verde preservado. Link de texto "kit completo" continua âncora interna.
- Fonte oficial da capa: `D:\REROUTE\EBOOK-A-ROTA-DA-CANETA\V1.6\03-FONTES-EDITAVEIS\projeto\assets\Capa-A-Rota-da-Caneta-HOLOGRAMA-FINAL.png` (cópia em `assets/ebook/`; originais do e-book não alterados).

### Testes
- Local: `npm run build` e `npm run lint` sem erros (antes de cada push).
- Produção (Chrome headless + CDP, 320/375/390/430/768/1024/1920 px): sem overflow horizontal, sem imagem quebrada; link da arte → /ebook confirmado; 5 botões de `/ebook` com href correto e gradiente; mensagens de indisponibilidade ausentes; preço R$ 29,90; `/` e `/ebook` HTTP 200; checkout Kiwify responde 200 (GET apenas).
- Segurança: nenhum PDF/ZIP/leitor completo publicado (`/ebook.pdf`, `/assets/ebook.zip` etc. 404). Apenas capturas limitadas de amostra em `assets/ebook/`.
- Capturas: `previews/final/` (local) e `previews/prod/` (produção). `previews/` não foi versionado.

### Console (pré-existente, fora do escopo)
- Beacon do Cloudflare Insights bloqueado pela CSP em todas as páginas; 401 em `/api/admin/session` na home; meta `apple-mobile-web-app-capable` obsoleta. Nenhum erro causado pelas alterações.

### Pendências
- Não foi realizada compra/pagamento de teste, nem envio de formulário real (efeitos reais). Ativação de vendas na Kiwify é externa e não foi alterada por este trabalho.
- Aprovação profissional (médica/nutricional/jurídica) continua pendente; rodapé do `/ebook` mantém o aviso. Leitor online protegido pendente. `sitemap.xml` não inclui `/ebook`.
- `AGENTS.md` (adendo do Codex), `docs/LP-EBOOK-02-auditoria.md`, `docs/superpowers/`, `previews/`, scripts `ebook-*` e `dist/` seguem locais/não versionados por não pertencerem à publicação.

## Funil comercial /caneta e /ebook — dezembro de 2026

- Barra de consentimento compacta em `/caneta` publicada em `c92e05b` (94 px mobile, 62 px desktop). Não refazer. Pendência JSON-LD/CSP registrada em `docs/PENDENCIA-JSONLD-CSP.md`, ainda sem correção.
- Ajuste 2: o site **não dispara mais `InitiateCheckout`** (removido de `caneta/commercial-analytics.js`, clique no checkout Kiwify). O evento fica a cargo do rastreamento do próprio checkout, evitando duplicidade. Preservados: Meta Pixel, PageView, ViewContent, CommercialCheckoutClick (Pixel, Clarity e first-party), Vercel Analytics, UTMs, link `https://pay.kiwify.com.br/F6MJakF` e consentimento. `scripts/commercial-analytics-test.cjs` exige 0 `InitiateCheckout` e 1 `CommercialCheckoutClick`.
- Não reintroduzir `InitiateCheckout` no site sem decisão do proprietário.
- Clarity segue desativado (`clarityPolicyApproved = false`) até esclarecer os termos. O plano Vercel Hobby é restrito a uso não comercial: decisão sobre Pro pendente.
- Beacon do Cloudflare Insights é injetado na borda antes do consentimento (bloqueado pela CSP); desligar só no painel do Cloudflare, se desejado.
