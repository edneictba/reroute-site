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

## Site oficial — prévia local, 16/12/2026
Codex responsável, branch codex/site-oficial-preview, worktree D:/REROUTE/Site/reroute-site-oficial-preview, base origin/main 53aaea2. Claude Site confirmou ausência de sobreposição na home/CSS novo. Home orientada ao aplicativo, preços previstos 19,90/mês e 99/ano, 72 horas e e-book com condições pendentes. Formulário original preservado. Capturas e vídeo reservados sem telas fictícias. Catálogo em ebooks/index.html. Exclusão recuperada da fonte indicada pelo Mobile, somente para prévia. Política atual preservada.
Mobile informou que a política publicada não cobre dados de saúde, prazos não aprovados, exclusão manual por e-mail e cobrança desligada. Revalidar matriz Data Safety contra AAB 55, política proposta e operadores antes do lançamento. Entrega do e-book e regras do trial pendentes. GET produtivo de /excluir-conta retornou 404 nesta execução.
Prévia loopback na porta 4186, APIs isoladas pelo preview-landing.js. Build executado. Novas páginas copiadas manualmente ao dist nesta primeira prévia; integrar lista de build antes de release, coordenando scripts/build.js com Claude. Sem commit, push ou deploy. Revisão visual e traduções da nova copy pendentes.

Marco de segurança de 16/12/2026 registrado em docs/MARCO-SITE-01.md. Deploy e commit confirmados por Vercel/GitHub. Tag apenas proposta. Limites funcionais e trabalhos locais documentados. Sem publicação ou alteração de main.

## Consolidação autorizada em 16/12/2026
Tag anotada MARCO-SITE-01 publicada e resolução remota conferida em 53aaea26b2b2623184315a32eb7db19556d68076. Main preservada. Backup independente em C:/Users/Ednei/REROUTE-BACKUPS/MARCO-SITE-01-20261216, 3591 arquivos, seis worktrees, manifesto SHA-256 e repository.bundle validado. Recuperação detalhada em RECUPERACAO.md no backup. Manifesto SHA256 BEE2B515A36E44E041B29529B59A63A738BD6DD4E72B6630FB953591074E1B82. Segredos e arquivos ignorados excluídos. Restauração funcional completa não executada. Sem deploy. Esta anotação foi acrescentada após o snapshot e copiada separadamente para fechamento-documental no backup.

## Dados empresariais e pendências para aprovação — 16/12/2026
Decisão do proprietário: e-book permanece vendido separadamente pela Kiwify e também será benefício da assinatura REROUTE. Entrega, elegibilidade durante 72h e acesso após cancelamento aguardam definição.

Comprovante recuperado em D:/REROUTE/Documentos/CNPJ.pdf, uma página digitalizada, inspecionada visualmente. SHA256 1C6C6F35AE61EEBB3401ED920B9D727A39F6DC68952C77C5EA79AB3BDDA80D80. Emitido em 07/07/2026 às 23:59:21. Não houve consulta atual à Receita nem prova documental do envio deste mesmo arquivo ao D-U-N-S.
Nome empresarial no documento: REROUTE - TECNOLOGIA DE NAVEGACAO HUMANA LTDA.
CNPJ 67.892.806/0001-02. Endereço: Rua Primo Lourenço Tosin, 420, complemento CASA 01 BLOCO MORADAS VERDE VALE C, Novo Mundo, Curitiba/PR, CEP 81.050-290, Brasil. E-mail empresarial contato@reroute.com.br. Documento original preservado fora do repositório público.

Pendências para aprovação jurídica e do proprietário, sem prazos definidos:
- Revisar política do aplicativo, dados de saúde, bases legais e consentimentos, operadores, transferências internacionais e direitos dos titulares.
- Aprovar retenção por categoria, finalidade e marco inicial, incluindo saúde, perfil, logs, consentimentos, compras, registros fiscais, backups e comprovação de uso das 72h.
- Validar minimização/desidentificação, restrição de acesso, ciclo de backups, exceções à exclusão e procedimento manual com verificação de titularidade.
- Aprovar canal operacional de atendimento, responsabilidades e prazos somente após validação.
- Revisar termos comerciais, renovação/cancelamento, experiência inicial, benefício do e-book e compra independente pela Kiwify.
- Confirmar compatibilidade da política e Data Safety com o AAB atual e revisar conteúdo educativo com responsáveis profissionais.
Fontes encaminhadas pelo Mobile: LANCAMENTO-04-PROCEDIMENTO-EXCLUSAO.md, LANCAMENTO-05-POLITICA-PRIVACIDADE.md e LANCAMENTO-06-REVISAO-JURIDICA.md. Registro de pendências, sem parecer jurídico.
Implementação segue suspensa. Marco 01 e produção preservados. Somente este registro documental foi acrescentado.

## Prévia cinematográfica — continuação autorizada
Recursos instalados no ambiente separado C:/Users/Ednei/REROUTE-BACKUPS/visual-preview-tools: three, gsap, react, react-dom e @react-three/fiber. Skills frontend-design e impeccable instaladas no Codex. A cena usa Three.js direto e GSAP/ScrollTrigger; React Three Fiber está disponível, sem integração nesta versão.
Fontes preservadas em previews/ensaio-3d e cópia servida em dist/ensaio-3d. Aparelhos 3D arredondados, espaços reservados sem interfaces fictícias, câmera por scroll, partículas, rotas e luzes. Prévia http://localhost:4186/ensaio-3d/. Capturas reais não bloqueiam a evolução visual. Nenhuma nova solicitação ao Mobile nesta etapa.
Inspeção visual desktop e 390x844; sem overflow horizontal em 390. Ajustados UV das telas e aviso de API depreciada. Homologação de desempenho, WebGL indisponível e demais larguras pendente. Sem commit/push/deploy.

Prévia 3D evoluída com cabeçalho fixo de vidro, aparelhos ampliados, halos aditivos, anéis e trajetória luminosa com marcador sincronizado ao scroll. Verificado header fixo após 1500px desktop, sem overflow desktop/390px, console sem entradas. Fontes em previews/ensaio-3d. Sem alterações de funis, publicação ou Mobile.

Historia do fundador recuperada do MARCO-SITE-01 nas previas ensaio-3d e pagina-antiga. Texto, aviso e foto praia preservados; foto frontal substituida pelo anexo WhatsApp 2026-12-17 16.14.32 (9).png, copia founder-current-20261217.png. Imagens carregadas em ambas as rotas, 1200px praia e 985px nova. Original enviado preservado. Nova versao com sombras/profundidade e entrada GSAP existente. Somente localhost, sem commit/push/deploy.

## Captação permanente na prévia futurista
Formulário original reaproveitado uma única vez, mesmos IDs, endpoint /api/register-lead, scripts institucionais de validação, telefone, Turnstile, consentimento e analytics. Texto local adaptado para novidades/conteúdos/atualizações/link do app, com finalidade explícita. Telefone continua obrigatório por contrato existente. Lojas sem URL fictícia; Google Play previsto como download direto independente do formulário e App Store futura. E-book aponta /caneta.
Backend, dados e scripts originais intactos. Preview usa fixtures do servidor de revisão e não grava contatos reais. Texto PT nesta etapa; demais idiomas pendentes.
E-mail automático futuro: proprietário deve fornecer/validar URL oficial após publicação, aprovar finalidade e template transacional com Mobile/Site, então autorizar ajuste no template existente. Preservar RPC, anti-spam, consentimento, UTMs, comportamento idempotente e envio apenas conforme resultado atual. Não alegar entrega real nesta prévia. Verificar tratamento de duplicatas antes de prometer envio do link a todos os cadastros, pois fluxo atual não reenvia para contato já existente.
Conferidos formulário único, endpoint e botão no browser, console sem erros. Nenhuma submissão real, alteração de backend, commit, push ou deploy.

Módulo Para quem é importado integralmente de MARCO-SITE-01, antes da História. Comparação literal passou normalizando apenas caminho de imagem. Seis cartões, arte audience-glp1.png e avisos originais preservados. CSS restrito a #para-quem, profundidade hover e entrada suave existente. Browser 1366/390 sem overflow. Localhost ativo; sem publicação.

Seis capturas reais enviadas pelo proprietário no ZIP REROUTE-Capturas-App.zip integradas sem edição, em assets/app-capturas. Procedência e hashes em docs/acervo-lancamento/capturas-recebidas.json. Não afirmar AAB55 sem metadado. Cada tela em cena legível com moldura e rotação GSAP; texturas reais também nos smartphones WebGL. Previa anterior preservada em /ensaio-3d-antes-capturas/. Modulos aprovados comparados literalmente, sem diferenças. Desktop1366/mobile390 sem overflow; console sem erros. Sem publicação.

Novo ensaio isolado /experiencia-3d/, fontes previews/experiencia-3d. Tres grupos Three independentes com metal e ambiente de reflexao PMREM, bordas/espessura/botoes, capturas sem alteracao. GSAP camera e poses individuais por scroll; sete capturas distribuidas nas fases. Abertura reservada pois nao fornecida. Adaptador VideoTexture preparado sem video ficticio. Previa ensaio-3d preservada. Desktop1366 e mobile390 revisados, header mobile corrigido. Sem commit/push/deploy.

Revisão Sombra de 18/12 concluída em 19/12: origem conta de teste confirmada por Ednei, AAB desconhecido. Trajeto retirado. Hero hidratação com CTA e apoio claro, sem dados de emagrecimento em destaque. Sem aparelhos de fundo nas cenas; benefícios específicos e legendas locais; aplicações só registros/datas/histórico e aviso de não prescrição/definição de dose. Recaptura de status sinalizada. Para quem é, história, planos e cadastro preservados por comparação literal. Evidências E:/CLAUDE/ENTREGAS/evidencias-ensaio-3d-20261218-revisao-sombra, ZIPs desktop/mobile com SHA256 conferido. Sem commit/push/publicação.

## Ajustes pontuais após conferência visual — 19/12/2026
Textos da apresentação restritos à área livre no desktop; composição mobile mantém texto/CTA acima do aparelho sem mudar tamanho dos smartphones, tipografia, fundo, rotas ou iluminação. Aviso presentation-caption está no fluxo normal abaixo da apresentação, sem faixa fixa. Legendas locais das capturas preservadas.
Inspeção visual em 1366x900 e 390x844 sem sobreposição e sem overflow. Comparação literal confirmou Para quem é, História, Planos e cadastro preservados.
Sete arquivos reais originais preservados em assets/app-capturas. Seis cenas ativas, incluindo Minhas aplicações. Trajeto continua retirado conforme revisão Sombra, aguardando captura sem acesso à medicação/assessoria jurídica. Nenhuma alteração nos valores ou conteúdo das imagens.
Sem commit, push ou publicação.

---

## Abertura 3D v2 — smartphones realistas + transição para o Destino (19/12/2026, Claude)

Missão assumida integralmente pelo Claude após esgotar a franquia do Codex (autorizado pelo proprietário, opção 1). **Sem commit, push ou deploy.**

- **Backup integral antes da mudança:** `D:\REROUTE\Site\backups\ensaio-3d-versao-codex-20261219\` (tree/ + SHA256SUMS.txt, 0 falhas).
- **Arquivo alterado de verdade:** `previews/ensaio-3d/scene.js` (+ cópia idêntica em `dist/ensaio-3d/scene.js`): o bloco final "Abertura e Destino compartilham o mesmo aparelho…" foi reescrito. `style.css` teve uma única mudança: `#app-tela-0>.continuous-destination img{visibility:hidden}` → `opacity:0` (mantém o alt acessível). `index.html` e `contact-preview.js` inalterados.
- **O que o v2 faz:** ambiente de estúdio (PMREM com softboxes), moldura de titânio extrudada com chanfros, vidro frontal, botões laterais, grades USB-C/alto-falante, sombras de contato, reflexo "sheen"; tela = captura real com máscara de cantos arredondados (razão preservada, sem corte/esticamento); entrada automática dos 3 aparelhos; respiração suave; no scroll o aparelho Destino interpola para a posição exata da figura de `#app-tela-0` com dolly de câmera, os demais recuam; `window.REROUTE_HERO_TRANSITION` mantida (captureCount 3, models, transition, intro). `prefers-reduced-motion`: trio estático.
- **Testes:** gravador determinístico (`rec.cjs`, relógio falso, CDP) em 1366×768 e 390×844: 0 erros de console, sem overflow horizontal. Também 1920×1080, 1024×768, 768×1024, 360×640, 412×915 (0 erros; overflow de 797px em 768 é preexistente, da seção fundador).
- **Auditoria independente (subagente que não escreveu o código):** previews==dist; demais arquivos idênticos ao backup; razão das capturas preservada; sem achados de severidade alta. Pendências médias/baixas conhecidas: sem try/catch/fallback se o Three falhar após a linha ~109 (Destino fica sem imagem); resize por barra de endereço no mobile pode recalcular layout durante o scroll; alternância `transparent`/`needsUpdate` pode causar engasgo de 1 quadro; quase tela vazia entre abertura e Destino no mobile (≈ 3º quadro); laços de render antigos mortos e sem dispose; legenda "Recaptura pendente antes da publicação" ainda visível (já existia; remover antes de publicar). Desempenho medido só em headless por software (não representa GPU real).
- **Evidências:** `D:\REROUTE\Site\evidencias-abertura-v2-20261219\` (vídeos antes/depois desktop e mobile, comparativos, outros tamanhos).
- Proveniência das capturas: "capturas da versão atual informada pelo Ednei, ZIP sem identificação do número do AAB".

### Robustez da abertura 3D — 19/12/2026 (Claude, somente /ensaio-3d/)
Escopo confirmado pelo proprietário: trabalho exclusivo em `previews/ensaio-3d` (cópia em `dist/ensaio-3d`), endereço http://127.0.0.1:4186/ensaio-3d/. Não alterados: `index.html` da raiz, checkout main, landing publicada, /caneta, /ebook, Flutter.
- `scene.js`: bloco da abertura envolvido em `try/catch`; em falha, a figura do Destino volta à imagem estática (remove `continuous-destination`, restaura opacidade) e há `console.warn`.
- `scene.js`: `resize` só recalcula o layout se a largura mudar ou a altura variar >140 px (evita tremor por barra de endereço no mobile).
- Backup anterior a esta rodada: `E:\CLAUDE\TEMP\claude20\scene.js.pre-robustez`. Testes 1366×768 e 390×844: 0 erros de console, sem overflow, transição inalterada.
- Pendências restantes: traduções ES/EN da copy nova; WebGL indisponível no topo do arquivo (renderer) sem fallback testado; troca `transparent`/`needsUpdate` (engasgo de 1 quadro); espaço vazio mobile entre abertura e Destino; links reais de Google Play/App Store; integrar páginas ao `scripts/build.js`; itens comerciais/jurídicos dependem do proprietário. Sem commit/push/deploy.

### Composição compacta do trio e legendas removidas — 19/12/2026 (Claude, somente /ensaio-3d/)
- `scene.js`: apenas as `poses` iniciais mudaram (dx ±.33, h .93/1/.93, yaw .40/.22/.10, pitch/roll suaves, z -.5/.7/-.5) para um conjunto sobreposto e compacto; animação, materiais e transição intactos. Backup: `E:\CLAUDE\TEMP\claude20\scene.js.pre-composicao`.
- `index.html`: removidas as seis `<figcaption>` (nome da tela + "Capturas reais do app…") abaixo das capturas. Aviso único permanece em `.presentation-caption`, logo após a abertura. Imagens, alts, dimensões e animações inalterados. Sem commit/push/deploy.

### Centralização/responsividade das cenas do app — 19/12/2026 (Claude, somente /ensaio-3d/)
- `style.css`: bloco final `@media(min-width:701px)` limita as cenas `.app-showcase` a contêiner de 1180 px centralizado (padding lateral `max(6vw,(100%-1180px)/2)`), duas colunas iguais, `column-gap:clamp(32px,5vw,88px)`, texto até 520 px e aparelho centralizados em suas colunas; alternância esquerda/direita preservada. Backup: `E:\CLAUDE\TEMP\claude20\style.css.pre-layout`.
- Testado 1366/1920/2560 × zoom 75/90/100/125/150 (zoom emulado por viewport ÷ zoom + DPR): 0 erros, sem overflow; transição 3D usa o retângulo vivo da figura e continua encaixando. Evidências em `evidencias-abertura-v2-20261219/layout-zoom/`.

### Planos, Biblioteca, Download e História — contêiner unificado (19/12/2026, Claude, somente /ensaio-3d/)
- `style.css` (final do arquivo): blocos `@media(min-width:701px)` aplicam às quatro seções o mesmo contêiner de 1180 px centralizado, padding vertical proporcional, `min-height:min(100svh,900px)`, colunas iguais e gap proporcional; Planos centralizado (preços e condições intactos); Biblioteca com vídeo ampliado a 122% (≥1101 px) e título reduzido; Download com arte e formulário de 500 px cada; História sem alterar a sobreposição das fotos, com compensação do transbordo da foto secundária (≤1100 e ≤700 px). Backup: `E:\CLAUDE\TEMP\claude20\style.css.pre-secoes`.
- Validação: 1366/1920/2560 × zoom 75/90/100/125/150 (zoom emulado por viewport÷zoom + DPR, equivalente ao zoom do navegador para o layout) e 320/375/390/430: sem erro de console e sem overflow; margens esquerda/direita simétricas (Biblioteca difere por causa da margem transparente do vídeo). Evidências em `evidencias-abertura-v2-20261219/secoes-planos-biblioteca-download-historia/`.

## Transição abertura → Destino, correção pós-análise dos vídeos (19/12/2026, Claude)
- Somente `previews/ensaio-3d/scene.js` (cópia em `dist/ensaio-3d/`). Backup: `E:\CLAUDE\TEMP\claude20\scene.js.pre-transicao2`.
- Trajetória do Destino: o alvo vertical passou a ser a posição FINAL do aparelho (`fy + scrollY - transitionST.end`), fixa durante a transição; depois do fim da transição acompanha a rolagem (`follow`). Elimina a queda para fora da tela.
- Aviso `.presentation-caption`: opacidade 1→0 nos primeiros 5% da transição (continua no DOM e visível em repouso); não cruza mais o aparelho.
- Secundários: fade como conjunto único com pré-passe de profundidade por aparelho (`ensurePrepass`/`orderFade`), sem moldura translúcida.
- Mobile (≤700px): durante a transição o canvas sobe de camada (z-index 3, pointer-events none) para o aparelho passar à frente do texto do Destino.
- Vídeos novos em `evidencias-abertura-v2-20261219\transicao\`; versão anterior em `transicao-anterior\`.
- Mobile (≤700px), ajuste final: os filhos de `#app-tela-0 .app-story` ficam atenuados (opacidade 1→0,1) só enquanto o retângulo do aparelho do Destino se sobrepõe ao texto, e voltam a 100% sem sobreposição. Aplicado nos filhos porque o GSAP (`gsap.from(section>div, opacity .15)`) escreve na própria `.app-story`. Desktop não é tocado. Backup: `scene.js.pre-titulo-mobile`.

## ✅ Transição abertura → Destino: APROVADA (19/12/2026, Ednei)
Etapa visual encerrada. Estado aprovado e a preservar sem novos refinamentos, salvo falha visual concreta:
- composição inicial dos três smartphones;
- trajetória do aparelho do Destino (desktop e mobile) e comportamento inverso ao subir;
- fade dos aparelhos secundários como conjunto único;
- aviso "Capturas reais…" (some nos primeiros 5% da transição);
- tratamento do título do Destino no mobile (atenuado só durante a sobreposição);
- as quatro seções corrigidas em responsividade (Planos, Biblioteca, Download, História).
Arquivo de referência: `previews/ensaio-3d/scene.js` (cópia idêntica em `dist/ensaio-3d/`). Sem commit, push ou deploy. Próxima etapa: aguardar orientação do proprietário.

## Mobile: espaço vazio entre a abertura e o Destino (20/12/2026)
- Causa: `main>section:first-child` no mobile tinha `min-height:1020px` (regra do Codex) + `padding-bottom:430px`, deixando a abertura 220–440px mais alta que a tela (hero 1020–1038px contra viewports de 640–932px).
- Correção mínima (final de `style.css`, só ≤700px): `min-height:100svh; padding-bottom:44px`. Hero passa a medir 100svh (652px em 320×640, onde o conteúdo exige mais). Desktop, scene.js e demais seções intactos. Backup: `style.css.pre-vazio-mobile`.
- Evidências: `evidencias-abertura-v2-20261219\mobile-espaco-vazio\`.

## ✅ Mobile: espaço vazio entre abertura e Destino — RESOLVIDO e APROVADO (Ednei)
Solução a preservar exatamente: somente `@media(max-width:700px)` com `main>section:first-child{min-height:100svh;padding-bottom:44px}` (final de `previews/ensaio-3d/style.css`, cópia em `dist/ensaio-3d/`). Sem alterações em `scene.js` nem no desktop.
- O ritmo um pouco mais rápido da transição no mobile (menos rolagem) foi aceito; não compensar.
- Preservados: composição inicial, transição aprovada, tratamento do título no mobile, quatro seções centralizadas.
- Sem novas alterações nessa área sem falha visual concreta. Sem commit, push ou deploy.

## Etapa 01 — Fechamento técnico (21/12/2026, Claude) — aguardando aprovação
Escopo autorizado e executado só em `previews/ensaio-3d/` (cópias em `dist/ensaio-3d/`). Backups: `E:\CLAUDE\TEMP\claude20\bk-etapa1\{index.html,scene.js,style.css}`. Sem commit/push/deploy; `index.html` da raiz, Flutter, Supabase e site oficial intocados.
1. **Fallback WebGL**: antes, `new THREE.WebGLRenderer` (scene.js:5) ficava fora de qualquer `try`; sem WebGL lançava exceção e a abertura ficava vazia (o `catch` final só restaurava a imagem do Destino). Agora: detecção `webglOK`; se falhar (ou a cena lançar erro, ou `webglcontextlost`), `activateFallback()` adiciona `html.no-webgl`, esconde o canvas e mostra `.hero-fallback` (três capturas reais em moldura CSS, escalonadas; desktop à direita do texto, mobile abaixo). Com WebGL ativo o comportamento é o mesmo.
2. **Link "Acompanhar o lançamento"**: `/#cadastro-topo` → `#cadastro-topo`.
3. **Metadados** (index.html do preview): título comercial (igual ao da home), meta description, Open Graph/Twitter (imagem `og-reroute-portal-v4.png`), favicons oficiais (`/assets/icons/*`), `robots noindex,nofollow`. Canonical e og:url omitidos de propósito na prévia — na publicação trocar para `index,follow` e adicionar `canonical https://www.reroute.com.br/`.
4. **Imagens** (WebP q96, originais preservados em `assets/images/`; novas em `previews/ensaio-3d/img/`, usadas via `srcset` no próprio `<img>`; `src` PNG segue como alternativa): founder-current 2020→232 KB, audience-glp1 1893→299 KB, ebook-contact-art 1889→293 KB, logo 581→54 KB (640 px, sem perdas, com alpha). Peso total da rolagem completa 12,1→6,8 MB.
5. **Alvos de toque (≤700px)**: zona invisível de 44px via `::after` em header a, "Explore a proposta", `.plans a`, `.book a`, `.form-privacy a`, link de cookies. Aparência inalterada.
6. **Diagnóstico (sem alterar infraestrutura)**: ver relatório da etapa — `/api/admin/session` 401 é sonda de `analytics.js` (`hasAdminSession`); o analytics próprio não depende de consentimento.
Pendências desta etapa: Turnstile e envio real não testáveis na prévia; decisões comerciais/jurídicas, rodapé e download real seguem para etapas futuras.

## Integração definitiva do site comercial (21/12/2026) — aguardando aprovação visual

Sem commit, push ou deploy. Nada em produção, Supabase, e-mail ou app Flutter foi tocado. Downloads e envios reais seguem desativados.

### Arquitetura
- Home oficial continua em `/` (`index.html`, "site oficial" em andamento do Codex; só o cabeçalho foi trocado).
- Landing 3D cinematográfica agora é a página do aplicativo em **`/app/`** (fonte em `app/`). `previews/ensaio-3d` e `dist/ensaio-3d` ficam intactos como referência aprovada.
- Em produção `vercel.json` tem `cleanUrls:true, trailingSlash:false`: `/app/` redireciona para `/app`, por isso a página usa URLs absolutas `/app/...` para CSS/JS/imagens.
- `/app` estava livre (sem diretório, rewrite ou redirect prévios).

### Menu integrado (idêntico em ambas as páginas)
Início `/` · O aplicativo `/app/` · Planos `/app/#planos` · Biblioteca `/app/#biblioteca` · História `/app/#historia` · **Baixar app** (destaque em gradiente) `/app/#cadastro-topo`.
- Classes próprias `.rr-nav*` e atributos `data-rr-*` para não colidir com o i18n antigo (`.nav-links`, `.nav-cta`…) nem com `script.js`.
- ≤980px: hambúrguer 44px com painel; ≤560px o seletor de idioma sai da barra (a home estava lotada e escondia o hambúrguer); ≤380px o CTA da barra some (está no painel).
- `aria-current` por rota; na `/app/` um scrollspy marca Planos/Biblioteca/História.
- Menu em PT apenas; ES/EN pendentes. Seletor de idioma existe só na home.

### Arquivos
Criados: `src/styles/site-nav.css`, `src/scripts/site-nav.js`, `app/` (cópia de `previews/ensaio-3d` com URLs absolutas, `id="biblioteca"` e novo cabeçalho).
Modificados: `index.html` (cabeçalho + link CSS/JS + espaçador), `scripts/build.js` (`app` em `entries`; `site-nav.js`, `site-oficial.css`, `site-nav.css` em `publicSourceEntries`). O build NÃO foi executado (apaga `dist/`, que contém cópias manuais).
Copiados manualmente a `dist/`: `app/`, `src/styles/site-nav.css`, `src/styles/site-oficial.css`, `src/scripts/site-nav.js`, `index.html`.
Backup do build: `E:\CLAUDE\TEMP\claude20\build.js.pre-app`.

### Testes (local, 127.0.0.1:4186)
- Rotas 200: `/`, `/app/`, `/app`, CSS/JS do menu.
- Cliques: home→O aplicativo, app→Início, Planos, História, Baixar app (âncoras resolvem; `aria-current` correto).
- 320/390/430 e 1366: sem overflow horizontal; menu mobile abre/fecha.
- Console: apenas Turnstile bloqueado pela CSP do servidor de preview e 401 de `/api/admin/session` (já diagnosticados).
- Evidências: `D:\REROUTE\Site\evidencias-abertura-v2-20261219\integracao-menu\`.

### Menu secundário dos módulos (avaliação, não implementado)
Recomendação: não colocar segundo menu fixo na abertura cinematográfica. Se desejado depois, um índice lateral discreto de pontos (só desktop, visível após a abertura) reaproveitando o scrollspy atual. No mobile, nada.

### Fluxo de download (apenas mapeamento)
Visitante → Baixar app → formulário → Supabase → e-mail com link oficial → Google Play. Reaproveitar: formulário `#waitlistForm` (`contact-preview.js`, intl-tel-input), `POST /api/register-lead`, RPC `register_public_lead`, Turnstile, Resend (`server/`), painel `/admin`. Botão "Baixar direto pelo Google Play" segue desativado. `noindex` mantido.

### Impedimentos / pendências
Sem link real do Google Play; Turnstile e envio real não testáveis localmente; textos comerciais inconsistentes (planos "em definição", e-book); imagem das canetas GLP-1 precisa de revisão legal; sem rodapé/dados da empresa; analytics próprio sem gate de consentimento; ES/EN do menu; home do Codex ainda com placeholders. Aguardar aprovação visual antes de adaptar formulário definitivo e e-mail.

## Ajuste da página /app/ — remoção de seções (21/12/2026) — aguardando aprovação

Removidas de `app/index.html` (e `dist/app/`): seção "Para quem é / O REROUTE foi criado para quem..." (3 cards, imagem das canetas, bloco de acompanhamento profissional) e "História do fundador" (2 fotos). Arquivos de imagem originais preservados; `/ensaio-3d/` intacto (referência). Backups: `E:\CLAUDE\TEMP\claude20\app-index.pre-remocao.html` e `app-style.pre-remocao.css`. CSS órfão (`.founder*`, `.audience*`, `#historia`) deixado em `app/style.css` por segurança.
- Avisos legais preservados em bloco `#avisos` no fim da página (`.rr-legal`): não prescreve medicamentos, não substitui acompanhamento profissional, GLP-1 é decisão com profissionais de saúde, dados de demonstração/sem promessa de resultado.
- Menu "História" passou a apontar `/#historia` (home e /app/). **A home oficial ainda NÃO tem âncora `#historia` nem seção de história** (verificado); o link hoje cai no topo da home. Conteúdo da home não foi alterado — pendente criar a seção/âncora ou definir outro destino.
- Validação: 1366 e 390 sem overflow; `#para-quem`, `#historia` e imagens removidas ausentes; `/app/`, `/`, `/ensaio-3d/` 200. Evidências: `evidencias-abertura-v2-20261219\ajuste-remocao-secoes\`.

## Padronização da arte do e-book ao lado dos formulários (21/12/2026) — aguardando aprovação

A home agora usa, ao lado do formulário, a mesma arte do `/app/`: `ebook-contact-art-20261218` (sem o botão "ACESSO IMEDIATO"), 1128×1394, sem recorte nem nova arte. Alterados só `<source srcset>`, `<img src>` e `alt` desse bloco em `index.html` (e cópia em `dist/index.html`). `ebook-home-acesso-imediato.png/.webp` (com botão) permanecem em `assets/images/` para materiais comerciais do e-book. Formulários, espaçamentos e demais seções intactos. Observação: o WebP da arte vive em `/app/img/` (não há cópia em `assets/images/`).

## Biblioteca animada transferida do /app/ para a home (21/12/2026) — aguardando aprovação

- Home: a seção estática `#ebooks` (capa + "Ver e-books") foi substituída pela Biblioteca animada (`section.rr-biblioteca#biblioteca`): mesmo vídeo `assets/ebook/anim/reroute-ebook-livro-3d.webm/.mp4` + poster, mesmos textos. Estilo novo isolado em `src/styles/biblioteca-animada.css` (valores copiados do computado da versão aprovada; breakpoints 700/1100), registrado em `scripts/build.js`. Animação NÃO recriada. Mantidos os links `/caneta` e `/ebooks/` (este segundo adicionado em linha secundária para preservar o link existente).
- `/app/`: seção Biblioteca removida; Planos encosta direto no Cadastro (sem espaço vazio). Demais animações intactas. CSS `.book*` órfão deixado em `app/style.css`.
- Menu: "Biblioteca" → `/#biblioteca` na home e no `/app/` (testado clique a partir do `/app/`).
- `/ensaio-3d/` não alterado. Validação: 1366, 820, 390 sem overflow; vídeo reproduz ao entrar na tela. Não validado por comparação de pixel frame a frame com a referência. Evidências: `evidencias-abertura-v2-20261219\biblioteca-na-home\`.

## Conferência consolidada das solicitações (21/12/2026) — aguardando aprovação visual

Verificado no ambiente local (127.0.0.1:4186): remoção de "Para quem é" e "História do fundador" no `/app/` (feita); avisos legais em `#avisos` (feito); Biblioteca animada na home e removida do `/app/` (feito); arte do e-book sem "ACESSO IMEDIATO" na home, igual ao `/app/` (feito); `/ensaio-3d/` idêntico à referência (cmp). PENDENTE: destino do menu "História" (a home não tem seção/âncora `#historia`; link `/#historia` cai no topo). Formulário/e-mail definitivos NÃO iniciados. Capturas: `evidencias-abertura-v2-20261219\aprovacao-final-paginas\`.

## "Para quem é" e "História do fundador" transferidas para a home (21/12/2026) — aguardando aprovação

Blocos HTML copiados sem alteração da referência aprovada (backup pré-remoção do `/app/`) e inseridos na home antes de `#planos` (ids `para-quem` e `historia`, sem duplicatas; a home não tinha versões antigas). Estilo: `src/styles/secoes-para-quem-historia.css`, extraído automaticamente das regras `#para-quem`/`#historia` de `previews/ensaio-3d/style.css` (50 regras, incluindo media queries), registrado em `scripts/build.js` e copiado a `dist/`. `/app/` sem as duas seções (já removidas), menu "História" → `/#historia` agora resolve. `/ensaio-3d/` intacto. Capturas: `evidencias-abertura-v2-20261219\secoes-na-home\`.

## APROVADO — Arte do e-book sem "ACESSO IMEDIATO" nos dois formulários (21/12/2026)

Aprovação do proprietário: a arte `ebook-contact-art-20261218` (1128×1394, sem o botão "ACESSO IMEDIATO") é a versão oficial ao lado dos formulários da home (`/`) e do `/app/`. Conferência visual em 390 px (home e `/app/`): arte íntegra, proporções preservadas, sem corte nem overflow. Capturas: `evidencias-abertura-v2-20261219\arte-ebook-formularios\`.
- **Não modificar mais essa arte** nos formulários.
- A versão com botão (`assets/images/ebook-home-acesso-imediato.png/.webp`, e `ebook-home-capa-reroute.*`) fica preservada para futuras campanhas comerciais do e-book; não usar nos formulários.

## Decisão aprovada: História exclusivamente na home — conclusão (21/12/2026)

A História do fundador vive só na home (`#historia`), junto com "Para quem é" (`#para-quem`), ambas copiadas sem alteração da referência `/ensaio-3d/` (ver seção anterior). Reverificado: 1 ocorrência de cada id, 6 cards, sem conteúdo antigo equivalente (`#ebooks` e arte com botão ausentes), Biblioteca animada e arte aprovada dos formulários preservadas. Menu "História" → `/#historia` testado por clique na home e no `/app/`, desktop (1366) e mobile (390 com menu aberto), todos chegando à seção, sem overflow. `/app/` não alterado nesta etapa; `/ensaio-3d/` idêntico (cmp). Sem traduções, recursos novos nem mudanças no formulário. Aguardando aprovação visual da home.

## Fechamento comercial — formulário de solicitação do link de download (21/12/2026) — aguardando aprovação

Escopo: adaptar o cadastro de pré-lançamento para "Receba o link para download" na home e no `/app/`. Sem commit/push/deploy; sem migração; sem e-mail real; download real NÃO habilitado.

### Diagnóstico da infraestrutura (o que foi reaproveitado)
- Formulário `#waitlistForm` + `src/scripts/script.js` (validação, intl-tel-input → E.164, Turnstile `interaction-only`, modal/mensagem): reaproveitado sem mudança de lógica; acrescentado só o campo `source`. O `/app/` já carregava o mesmo `script.js`; `app/contact-preview.js` (que sobrescrevia textos) deixou de ser necessário e foi retirado da página (arquivo mantido em `app/`, sem uso).
- `POST /api/register-lead` → origem/host, payload estrito, Turnstile (action `waitlist_registration`, mantida por compatibilidade), RPC `register_public_lead` (service role), Resend: reaproveitados. Tabela `leads` (name, email, whatsapp, created_at; e-mail único normalizado), rate limit no banco (5/IP/15 min, 3/e-mail/24 h), RLS sem acesso público: reaproveitados sem alteração.
- Painel `/admin` (leads, export CSV): lê a mesma tabela; solicitações de download continuam aparecendo (nome, e-mail, WhatsApp, data) e contam nas métricas.

### Mudanças
- Formulários (home e `/app/`): mesmos campos (nome, e-mail, WhatsApp com país/DDD), título "Receba o link para download", texto "Preencha seus dados e receba no seu e-mail o link para baixar o REROUTE.", botão "Quero baixar o REROUTE", finalidade da coleta explícita e aviso de que não há marketing sem autorização separada (não há opt-in embutido). Arte do e-book sem botão preservada. Referências de pré-lançamento removidas dos formulários, CTAs relacionados (hero, planos, FAQ), meta descrições OG/Twitter e modal de sucesso. No `/app/` foram reexibidos descrição, nota do WhatsApp e aviso de privacidade (estavam ocultos por CSS) — única mudança visual.
- i18n: chaves `form.*` e `modal.*` atualizadas em PT, ES e EN (somente o necessário para não restar texto de lista de espera).
- Backend: `source` opcional (`site|home|app`) no payload; `server/download-config.js` (link via `REROUTE_APP_DOWNLOAD_URL`, só `https://play.google.com/...`; sem valor válido → HTTP 503 antes de registrar ou enviar, falha fechada); `sendDownloadLinkEmail` em `server/resend-client.js`; e-mail enviado para contato novo OU repetido (antes só para novo), com idempotência por 15 min; falha no e-mail → HTTP 502 (visitante pode tentar de novo; rate limit existente protege). Componentes de e-mail (`header/footer/layout`) ganharam parâmetros opcionais com os valores antigos como padrão (e-mail de boas-vindas inalterado).
- E-mail: `src/emails/templates/download-link-email.js` (assunto "Seu link para baixar o REROUTE"; botão "Baixar o REROUTE pelo Google Play"; sem menção a lista de espera/marketing). Logo: derivado redimensionado da marca atual em `assets/email/logo-reroute-email-560.png`. `.env.example` documenta `REROUTE_APP_DOWNLOAD_URL`.
- Testes: `scripts/email-system-smoke-test.js` atualizado ao novo comportamento (repetido reenvia; origem; link inválido; falha de e-mail; textos dos formulários); `scripts/download-flow-simulation.js` (servidor local com Turnstile/Supabase/Resend simulados).

### Validação
Smoke test e lint passam; 25/25 cenários de navegador simulados (home e `/app/`, desktop 1366 e mobile 390): sucesso, dados inválidos, repetido, Turnstile inválido, falha de e-mail, falha de banco, rate limit, sem overflow. `production-readiness-test` falha apenas por hash do JSON-LD (CRLF deste checkout; o conteúdo bate com o HEAD) e `admin/analytics` smoke não rodam por falta de `node_modules` no worktree — ambos independentes desta mudança. Evidências: `evidencias-abertura-v2-20261219\formulario-download\`.

### Pendências para homologação real (exigem autorização)
1. Definir `REROUTE_APP_DOWNLOAD_URL` na Vercel (link oficial do Google Play; não inventado).
2. Migração (não aplicada): em `leads` registrar origem (`source`), finalidade (`purpose`/`download_requested_at`), `marketing_opt_in boolean default false` e contagem/data do último pedido; RPC `register_public_lead` com esses parâmetros. Hoje a origem só vai como tag no Resend e o banco não distingue pedido de download de antigo cadastro de lista de espera.
3. Painel `/admin`: trocar rótulos "Lista de espera"/"Leads" e, após a migração, mostrar origem e filtrar; hoje repetições não aparecem (não há nova linha).
4. Teste real em preview Vercel com Turnstile real, Supabase de homologação e Resend (domínio/remetente), e revisão da Política de Privacidade (finalidade "envio do link de download").
5. Remover/ativar o botão "Baixar direto pelo Google Play" do `/app/` (hoje desativado) e a nota "Prévia".

## Menu: itens "Para quem é" e "Por que existe" (21/12/2026) — aguardando aprovação

Ordem definitiva (home e `/app/`): Início | O aplicativo | Para quem é (`/#para-quem`) | Por que existe (`/#por-que-existe`) | Planos | Biblioteca | História | Baixar app. Seletor de idioma (só home), destaque do "Baixar app" e menu responsivo preservados.
- **Âncora `#por-que-existe`:** existia na home original (HEAD; seção "Quando a vida muda — Saber aonde chegar é só o começo.", `section.pain`), mas NÃO existe na home atual (a reescrita "site oficial" a removeu). Nenhum conteúdo foi criado/restaurado: o link hoje cai no topo da home. Aguarda decisão (restaurar a seção original ou retirar o item).
- Ajustes de CSS para caber: compactação dos links até 1260 px; menu hambúrguer passou de ≤980 para ≤1180 px (`site-nav.js` idem); painel com rolagem interna em telas baixas; botão da barra realmente oculto ≤380 px (regra anterior não tinha efeito); removida a borda inferior herdada do CSS do `/app/` nos itens do painel.
- Validação (home e `/app/`): 21 larguras de 320 a 1920 px, incluindo equivalentes a zoom 110% (1242) e 125% (1093) de 1366 e 1280: sem sobreposição, sem corte, sem rolagem horizontal. Cliques em Para quem é testados a partir das duas páginas. Capturas: `evidencias-abertura-v2-20261219\menu-itens-adicionais\`.

## Auditoria comparativa `/conheca` × home × `/app/` (21/12/2026) — somente diagnóstico

Relatório completo em `docs/AUDITORIA-CONHECA.md`. Resumo: todo o conteúdo de `/conheca` (proposta Destino/Rota/Execução/Acompanhamento/Recalcular, Método ROTA, Human Navigation System com mapa, tour de 6 telas) vive em `<template>` inertes na home e não é exibido; rodapé institucional completo já está visível só na home (falta no `/app/`); "Por que existe" foi perdida na reescrita. Carrossel/modal, instruções de acesso pelo navegador e "Começar gratuitamente" são antigos/redundantes. Nada foi alterado; `/conheca` preservada (o build dela depende desses blocos na home).

## CTAs comerciais (Home e /app/) — 21/12/2026 — preview, aguardando aprovação visual

- Chamada principal: "Chega de procrastinar." + "Seu processo de emagrecimento começa com uma decisão." + botão "COMECE JÁ →" (faixa `#comece-ja` na home, antes do formulário; faixa equivalente em `/app/`). Hero da home também usa "COMECE JÁ →".
- Distribuição: hero (COMECE JÁ); #aplicativo "Iniciar minha rota"; #demonstracao "Transforme sua intenção em ação"; #para-quem "Quero começar agora"; #historia "Dê o primeiro passo"; #suporte "Chega de adiar"; /app/: "Iniciar minha rota" antes dos planos + faixa principal.
- Todos levam a `#cadastro-topo` (formulário do link de download). Botões de planos, biblioteca/e-book, navegação e o submit do formulário não foram alterados.
- CSS novo: `src/styles/cta-comercial.css` (pulso suave, anel verde animado na borda, seta em movimento; `prefers-reduced-motion` desativa). Registrado em `scripts/build.js` (build não executado); copiado manualmente para `dist/`.
- Verificação: 320/390/430/768/1366 px nas duas páginas sem overflow horizontal; capturas em `evidencias-abertura-v2-20261219/ctas-comerciais/`. Sem commit/push/deploy.

## Banner A Rota da Caneta na abertura da Home — 21/12/2026 — preview, aguardando aprovação visual

- `index.html`: o `.media-reserve` do hero foi substituído por `<figure class="rr-hero-banner">` com `assets/images/ebook-contact-art-20261218.png` (arte aprovada, sem botão; 1128×1394, proporção preservada).
- `src/styles/hero-banner.css` (novo, registrado em `scripts/build.js`, copiado a `dist/`): sem moldura tracejada, brilho verde/azul suave nas bordas, largura máx. 470 px (400 px ≤860 px, abaixo do texto/CTA).
- Textos, menu, CTA COMECE JÁ, demais seções e `/app/` intactos. Capturas em `evidencias-abertura-v2-20261219/hero-banner-caneta/`. Sem overflow em 320–1920 px. Sem commit/push/deploy.

## Validação conjunta (CTAs + banner + 3D + build) — 21/12/2026 — preview, aguardando aprovação

- Build completo (`node scripts/build.js`) executado com sucesso; dist anterior salvo antes. O build apaga `dist/` e removeu páginas copiadas manualmente (`ensaio-3d`, `ensaio-3d-antes-capturas`, `experiencia-3d`, `ebooks`, `pagina-antiga`, `excluir-conta.html`): restauradas do backup. Demais arquivos do dist saíram idênticos à cópia manual (exceto `app/contact-preview.js`, não carregado).
- Cliques: 16/16 CTAs (home 6, /app/ 2, em 1366 e 320 px) levam a `#cadastro-topo` com o formulário visível.
- /app/ (abertura 3D, 1 canvas, sem exceção JS) e /ensaio-3d/ (referência) verificados em 1366 e 320 px; sem overflow. Erros de console só do Turnstile externo e `/api/admin/session` 401 (API isolada no preview).
- Evidências: `evidencias-abertura-v2-20261219/validacao-conjunta/` e `hero-banner-caneta/`. Sem commit/push/deploy.

## Página /para-quem/ — 21/12/2026 — preview, aguardando aprovação

- Nova página `para-quem/index.html` (copiada a `dist/para-quem/`; `'para-quem'` adicionado às entradas de `scripts/build.js`, build não executado após isso). Seção "Para quem é" copiada integralmente da Home (título, subtítulo, 6 cards, imagem central, avisos, CTA); a seção original **permanece na Home** até decisão posterior.
- `src/styles/pagina-para-quem.css` (novo): só reduz o padding superior para a página começar pelo título.
- Menu "Para quem é" → `/para-quem/` na Home e em `/app/` (demais itens inalterados). Rodapé da Home reaproveitado com caminhos absolutos. CTA "Quero começar agora" → `/app/#cadastro-topo` (formulário de download).
- Página com `noindex` enquanto em preview (remover ao publicar). Sem commit/push/deploy.

## Página /por-que-existe/ — 21/12/2026 — preview, aguardando aprovação

- Conteúdo original recuperado do HEAD (`git show HEAD:index.html`, seção `#por-que-existe`, classes `.pain-*` já presentes em `style.css`; i18n PT/ES/EN já mapeado). Sem reescrita.
- Nova página `por-que-existe/index.html` + `src/styles/pagina-por-que-existe.css` (só espaçamento e posição do CTA). Duas colunas no desktop (grid original), uma coluna ≤860 px. CTA `COMECE JÁ →` → `/app/#cadastro-topo`.
- Menu "Por que existe" → `/por-que-existe/` em Home, `/app/`, `/para-quem/` e na nova página. `scripts/build.js`: entradas `para-quem` e `por-que-existe` e os dois CSS registrados (a entrada `para-quem` anterior não havia sido gravada; corrigido). Build completo não reexecutado; dist copiado à mão. Home não recebeu a seção de volta (decisão pendente). `noindex` no preview. Sem commit/push/deploy.

## Remoção da seção "Para quem é" da Home — 21/12/2026 (aprovado pelo proprietário; preview)

- Removida a `<section id="para-quem">` (com o CTA "Quero começar agora") de `index.html`; o conteúdo permanece em `/para-quem/`. Backup: `E:\CLAUDE\TEMP\claude20\index.pre-remove-para-quem.html`. A seção "Por que existe" não existia na Home (só em `/por-que-existe/`). Build completo reexecutado (páginas manuais restauradas do backup) e lint ok. Sem commit/push/deploy.

## Auditoria do preview de lançamento — 21/12/2026 (somente diagnóstico; decisão em 22/12/2026)

- Diagnóstico completo, tabela de recomendações (manter/resumir/transferir/complementar/remover), proposta de Home curta, estrutura de menu e as **5 decisões pendentes** estão em `docs/AUDITORIA-PREVIEW-LANCAMENTO.md`.
- Decisões pendentes: (1) estado de venda do e-book/checkout Kiwify; (2) formulário único na Home; (3) planos só em `/app/` ou resumo na Home; (4) História como página própria; (5) destino de `/conheca`.
- **Nenhuma recomendação foi executada.** Estado do preview ao encerrar o dia: Home sem a seção "Para quem é" (aprovado); páginas `/para-quem/` e `/por-que-existe/` criadas (noindex); CTAs COMECE JÁ e banner da Caneta aplicados; menu com os dois novos links; `dist/` sincronizado após build completo (páginas manuais restauradas). Backups em `E:\CLAUDE\TEMP\claude20\` (`dist-pre-build*`, `index.pre-remove-para-quem.html`). Evidências em `D:\REROUTE\Site\evidencias-abertura-v2-20261219\`. Sem commit, push ou deploy.

## Reorganização da arquitetura do site de lançamento — 22/12/2026 (aprovada pelo proprietário; preview, sem commit/push/deploy)

Decisões aprovadas: Home curta com 1 formulário; planos completos só em `/app/#planos` (resumo na Home); História em página própria; `/conheca` migrada para `/por-que-existe/` com 301; checkout do e-book permanece ativo (links Kiwify e UTMs preservados); Biblioteca permanece na Home; rodapé entra no `/app/`. Backup anterior à reorganização: `E:\CLAUDE\TEMP\claude20\bk-reorg\` (index, app, conheca, sitemap, build.js, vercel.json, dist).

- **Home** (`index.html`): hero · `#aplicativo` (CTA "Iniciar minha rota" → `/app/`) · `#historia` (resumo: 2 primeiras frases + fotos + aviso; link "Conhecer a história completa" → `/historia/`) · `#planos` (resumo + "Ver planos e valores" → `/app/#planos`; tabela removida) · `#biblioteca` · faixa COMECE JÁ · formulário único · FAQ · rodapé. Removidos: `#demonstracao` (placeholders), CTAs "Transforme sua intenção em ação" e "Chega de adiar", botões duplicados dos planos, os 3 `<template>` do `/conheca` e o modal de demonstração sem gatilho. Link da arte ao lado do formulário agora relativo (`/caneta`).
- **`/app/`**: sem formulário (nem a arte/botão "Baixar direto"/nota "Prévia local" desse bloco) e sem o CTA "Iniciar minha rota" antes dos planos; faixa COMECE JÁ e botão dos planos → `/#cadastro-topo`; rodapé institucional adicionado (`src/styles/rodape-app.css`); Turnstile e intl-tel-input removidos (sem form).
- **`/historia/`** (nova): seção completa da História (textos/fotos originais) + "Dê o primeiro passo" → `/#cadastro-topo`.
- **`/por-que-existe/`**: seção original + A proposta REROUTE (5 cards) + Método ROTA + Human Navigation System (mapa) migrados dos templates do `/conheca`; COMECE JÁ ao final. Descartados: carrossel/tour, "Disponível agora", "Começar gratuitamente", nav/hero antigos.
- **Menu** (todas as páginas): História → `/historia/`; Baixar app → `/#cadastro-topo`; demais itens inalterados. `/para-quem/` com CTA → `/#cadastro-topo`.
- **`/conheca`**: `vercel.json` ganhou redirect 301 `/conheca` e `/conheca/` → `/por-que-existe`; removida de `scripts/build.js` (entrada + geração a partir dos templates) e do `sitemap.xml`; `scripts/preview-landing.js` espelha o 301. Pasta-fonte `conheca/` preservada no repositório (não apagada). `dist/conheca` não existe mais.
- `src/scripts/i18n.js`: seletores da História (`> span`, `> p:not(.rr-cta-row):not(.founder-summary)`) para não sobrescrever o CTA/resumo; ES/EN dos textos novos seguem pendentes.
- `scripts/email-system-smoke-test.js`: formulário só na Home; `/app/` não pode ter form e aponta para `/#cadastro-topo`.
- Build completo executado; páginas manuais (`ensaio-3d`, `ensaio-3d-antes-capturas`, `experiencia-3d`, `ebooks`, `pagina-antiga`, `excluir-conta.html`) restauradas do backup. Lint e smoke test passam. O harness `sim-browser` (E:\CLAUDE\TEMP\claude20) ainda testa o formulário do `/app/`: obsoleto.
- E-book: nenhum link/CTA de compra alterado (`/caneta` 1 e `/ebook` 4 botões → Kiwify). Evidências: `evidencias-abertura-v2-20261219\reorganizacao\`. `noindex` mantido nas páginas novas.

## Remoção das seções `#demonstracao` e `#aplicativo` da Home — 22/12/2026 (solicitado pelo proprietário; preview)

- `#demonstracao` já havia saído na reorganização. Em seguida foi removida a `<section id="aplicativo">` ("O APLICATIVO", "Uma jornada que cabe na vida real.", 3 cards, CTA "Iniciar minha rota"). Home agora: hero · `#historia` · `#planos` · `#biblioteca` · faixa COMECE JÁ · formulário · FAQ · rodapé. Backup: `E:\CLAUDE\TEMP\claude20\index.pre-remove-aplicativo.html`.
- Único ajuste adicional: o link do hero "Conhecer a proposta ↓" apontava para `#aplicativo` (âncora removida); passou a apontar para `/app/`. `/app/`, menu, abertura 3D e demais seções intactos. `dist/index.html` copiado (build não reexecutado). Lint e smoke test passam. Sem commit/push/deploy.

## Respiro entre fotos e texto — História do fundador na Home — 22/12/2026 (preview)

- `src/styles/secoes-para-quem-historia.css` (cópia em `dist/`; backup `E:\CLAUDE\TEMP\claude20\secoes-css.pre-respiro`): regra final `@media(min-width:1101px){body:not(.page-historia) #historia>.founder-grid{grid-template-columns:44.55% minmax(0,1fr);column-gap:calc(5.7% + 56px)}}`. A foto secundária transborda ~12,7% da coluna das fotos; o gap compensa e deixa ~56 px livres (medido: 56 px em 1101, 1280, 1366, 1536 e 1920). Sobreposição, tamanho das fotos, alinhamento e textos inalterados. ≤1100 px (coluna única) e mobile não são afetados; `/historia/` não foi alterada. Sem commit/push/deploy.

## Faixa compacta no lugar dos planos na Home — 22/12/2026 (preview)

- `index.html`: a seção `#planos` da Home (título, textos, nota e "Ver planos e valores") foi substituída por `<section class="rr-cta-strip">` com "Chega de procrastinar." à esquerda e "COMECE JÁ →" (`.rr-cta-main`, pulso/anel/seta) à direita → `#cadastro-topo` (formulário). Mobile: empilhado e centralizado. Estilos em `src/styles/cta-comercial.css` (`.rr-cta-strip*`, cópia em `dist/`). Backups: `E:\CLAUDE\TEMP\claude20\index.pre-faixa-planos.html` e `cta-comercial.pre-faixa.css`. `/app/#planos` e condições comerciais intactos. Menu "Planos" continua → `/app/#planos`. Observação: a Home agora tem duas chamadas "Chega de procrastinar" (esta faixa e a faixa grande antes do formulário). Sem commit/push/deploy.

## Remoção do bloco "Avisos importantes" — 22/12/2026 (solicitado pelo proprietário; preview)

- O bloco `#avisos` (`.rr-legal`) existia **somente em `/app/`** (a Home não o possui; confirmado por busca no código e no HTML servido). Foi removido de `app/index.html` (cópia em `dist/app/`; backup `E:\CLAUDE\TEMP\claude20\app-index.pre-remove-avisos.html`). Faixa COMECE JÁ → rodapé sem espaço vazio. Regra `.rr-legal` em `app/style.css` ficou órfã (não removida). Avisos preservados em: rodapé (propriedade intelectual/marcas/links legais), `/para-quem/` (não substitui orientação; GLP-1 pertence a profissionais), nota da História, legenda "Capturas reais… dados de demonstração" na abertura de `/app/`, Política/Termos/Aviso Legal. Sem commit/push/deploy.

## Nota discreta no rodapé de /app/ — 22/12/2026 (confirmado pelo proprietário; preview)

- Remoção do bloco "Avisos importantes" de `/app/` confirmada; não restaurar nem criar outra faixa de avisos. Acrescentada uma linha no rodapé de `/app/` (primeira linha do `footer-bottom`, classe `footer-health-note`, `src/styles/rodape-app.css`): "O REROUTE auxilia na organização da rotina e não substitui o acompanhamento de profissionais de saúde." Avisos de medicamentos/GLP-1 permanecem em `/para-quem/` e nos documentos legais. Backup: `E:\CLAUDE\TEMP\claude20\app-index.pre-nota-rodape.html`. Sem commit/push/deploy.

## Banner clicável e faixa "Chega de procrastinar." — 22/12/2026
- Home: banner de entrada (A Rota da Caneta) envolvido em link `#cadastro-topo` (`.rr-hero-banner__link`, hover com brilho, só hover:hover); arte intacta. Analytics `cta_banner_caneta_cadastro`.
- Home: faixa `rr-cta-strip` excluída; bloco `#comece-ja` (título, texto, COMECE JÁ) movido para acima da Biblioteca, sem duplicar. `.rr-cta-band:has(+ .rr-biblioteca){padding-bottom:36px}` em cta-comercial.css.
- Backups: index.pre-banner-link.html, hero-banner.pre-link.css, index.pre-move-band.html em E:\CLAUDE\TEMP\claude20. Sem commit/push/deploy.

## Vídeo na História do fundador (Home) — 22/12/2026
- Home `#historia`: texto/título/CTA à direita removidos; mantidos kicker, nota de resultados e as duas fotos. Vídeo 9:16 (720x1280, H.264, 5,2 MB, otimizado do original de 40 MB) em `assets/historia/` + poster webp. Botão "ASSISTA À MINHA HISTÓRIA" → `src/scripts/historia-video.js` (sem autoplay, controles nativos ao clicar). Script registrado em build.js. `/historia/` NÃO alterada.
- Backups: index.pre-historia-video.html, secoes-css.pre-video, build.pre-video.js. Sem commit/push/deploy.

## Vídeo movido para /historia/ — 22/12/2026
- Home `#historia` restaurada (fotos, título, resumo, nota); CTA agora "ASSISTA À MINHA HISTÓRIA ▶" → `/historia/?play=1#video-historia`. Sem vídeo na Home.
- `/historia/`: composição fotos + vídeo 9:16 (id `video-historia`); texto removido. Menu "História" → `/historia/` (pausado). Com `?play=1` o script rola até o vídeo e tenta `play()`; se bloqueado, mantém o botão. Mídia única em `assets/historia/`.
- Backups: historia-index.pre-video.html, historia-video.pre-play.js, secoes-css.pre-move-video em E:\CLAUDE\TEMP\claude20. Sem commit/push/deploy.

## Novo menu e duas ofertas do e-book — 22/12/2026
- Menu (.rr-nav em Home, /app/, /para-quem/, /por-que-existe/, /historia/): Início · O aplicativo · Mais informações ▾ (Para quem é /para-quem/, Por que existe /por-que-existe/, História do fundador /historia/) · E-book (/ebook) · COMECE JÁ (/#cadastro-topo, barra e painel mobile). Dropdown: clique/toque, Enter/Espaço, setas, Esc, clique fora; no mobile vira lista recuada no painel. Arquivos: site-nav.css/js.
- /ebook: seção #oferta reorganizada em duas ofertas (novo src/styles/ebook-ofertas.css, registrado no build.js): "Comprar somente o e-book" R$ 29,90 → Kiwify F6MJakF (data-purchase-cta preservado, UTMs via ebook.js); "Assinar o REROUTE" R$ 19,90 por mês, destaque, botão → /app/#planos (sem checkout de assinatura; cobrança segue desativada). Demais seções do e-book intactas. A página /ebook mantém o cabeçalho próprio (sem .rr-nav).
- Periodicidade: R$ 19,90 mensal conforme decisão do proprietário de 16/12/2026 e planos em /app/#planos (R$ 99 anual, 72 h); não aplicado em backend/Play.
- Backups: E:\CLAUDE\TEMP\claude20\bk-menu\. Sem commit/push/deploy; Supabase, RLS, Flutter e cobrança intocados.
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         
## Ajuste de SEO — 22/12/2026
- /app/: não havia canonical real; a referência a "/" era um comentário "PRÉVIA" no HTML. Agora: canonical e og:url https://www.reroute.com.br/app, robots index,follow, título próprio ("O aplicativo REROUTE | ...") em title/og:title/twitter:title.
- Removido noindex de /app, /para-quem, /por-que-existe, /historia. /ebook e /caneta sem meta robots (padrão index).
- Páginas legais: canonical apontava para reroutehns.com.br (domínio antigo); corrigido para https://www.reroute.com.br/<página> (URL limpa, cleanUrls).
- sitemap.xml: 9 URLs (/, /app, /para-quem, /por-que-existe, /historia, /ebook, 3 legais); /caneta fora até decisão sobre duplicação com /ebook. lastmod 2026-12-21 (data real das páginas do preview) e datas git das legais.
- Pendências: decidir /caneta x /ebook (mesmo H1/tema; /caneta fina e sem canonical para /ebook); páginas para-quem/por-que-existe/historia sem <h1>; /ebooks/ sem canonical/description.
- INCIDENTE: cópias dist-pre-build3/4 (feitas com cp -r) saíram zeradas e foram usadas para restaurar as páginas manuais; refeito a partir de dist-pre-build2 (validado contra bk-reorg/dist por md5) com fs.copyFileSync; dist sem arquivos zerados. Cópias corrompidas removidas. Backups SEO: bk-seo.

## Três idiomas (PT-BR / EN / ES) — 21/12/2026 (preview, sem commit/push/deploy)

- Tradutor genérico `src/scripts/i18n-site.js` + dicionário gerado `src/scripts/i18n-site-dict.js` (657 entradas PT→EN/ES) traduz textos, alt/aria/placeholder/title, `<title>` e metas nas páginas fora da Home; a Home segue usando `i18n.js`. Registrados em `scripts/build.js`.
- Seletor de idioma em todas as páginas (barra, painel mobile ≤560 px ou flutuante nas páginas sem cabeçalho). Idioma persiste via `localStorage` (`reroute-language`) entre páginas e recargas.
- `i18n.js`: título/metas só são aplicados na Home (antes sobrescrevia todas as páginas).
- `excluir-conta.html`: CSP meta liberou scripts/estilos `'self'`.
- Avisos (`data-show-lang="en,es"`): e-book/Caneta só em português; vídeo em português; páginas legais = tradução de cortesia (revisão jurídica pendente).
- Pendências: artes com texto em PT (banner hero/`ebook-contact-art`, OG images, visuais do e-book, `audience-glp1.png`), vídeos (Caneta e fundador) sem EN/ES, SEO sem URLs/hreflang por idioma.
- Para regenerar o dicionário: editar traduções e rodar o gerador (fora do repo, em E:\CLAUDE\TEMP\claude20).

### Três idiomas — Etapa 02 (21/12/2026, preview, sem commit/push/deploy)
- **Decisão do proprietário:** imagens, banners, capas, artes e capturas do app ficam **exatamente como estão** em qualquer idioma. Nenhuma arte traduzida será produzida; originais intactos. A tradução cobre apenas textos, menus, botões, formulários e demais elementos textuais. O inventário de artes (`docs/TRADUCAO-ARTES-INVENTARIO.md` e a pasta `D:\REROUTE\Site\entrega-traducao-artes-20261221`, só cópias) está marcado como **CANCELADO**, apenas registro informativo.
- **Legendas VTT** (PT/EN/ES) para o vídeo da Caneta (`caneta/video-apresentacao-pagina-v4.{pt,en,es}.vtt`) e do fundador (`assets/historia/reroute-historia-fundador.{pt,en,es}.vtt`). MP4 originais intocados. `<track>` adicionados às duas tags `<video>`; `i18n-site.js` (`syncTracks`) liga a legenda do idioma ativo em EN/ES e desliga em PT. Transcrição feita com faster-whisper (modelo small, local) e revisada no texto; **precisa de conferência humana ouvindo o áudio** (números: ~200 páginas, 33 capítulos, 114 referências, R$ 29,90, 3x no cartão — a fala do vídeo repete as ofertas da página; enquanto a venda do e-book estiver pendente de revisão profissional, avaliar manter ou não essas falas/legendas). Nota "Vídeo em português, com legendas." em `/historia`.
- **SEO sem mudança visual:** `<h1 class="sr-only">` em `/para-quem`, `/por-que-existe`, `/historia` (traduzido em EN/ES); `/ebooks/` ganhou `description` e `canonical` (`https://www.reroute.com.br/ebooks`). Canonical de `/caneta` **não alterado**. Proposta de SEO internacional (hreflang, `/en/`, `/es/`) em `docs/PROPOSTA-SEO-INTERNACIONAL.md` — apenas proposta.
- **Seletor flutuante** (`.rr-lang-float`) passou a ficar no fluxo da página (antes cobria o título em /caneta no mobile).
- `scripts/preview-landing.js`: tipos MIME `.vtt`/`.mp4`.
- **Validação:** 12 páginas × PT/EN/ES × 1366/768/390 px (108 capturas + checagem automática de estouro/corte): sem rolagem horizontal em nenhuma; formulário (placeholders, erros de validação, modal de confirmação — modal aberto manualmente, sem envio) traduzido em EN/ES; idioma persiste ao navegar (testado Home→/historia em ES). Pendência pré-existente (também em PT): em 768 px a colagem de fotos do fundador (`.founder-photo-slot`) na Home e em `/historia` ultrapassa a borda direita e cobre o rótulo "HISTÓRIA DO FUNDADOR". Não alterado (layout aprovado).

### ENCERRAMENTO da frente de site/idiomas — 21/12/2026 (etapa 02 aprovada localmente)
Estado: aprovado só no preview local; sem commit/push/deploy. Nenhum arquivo, pasta de entrega, vídeo, legenda ou tradução foi apagado (inclui `D:\REROUTE\Site\entrega-traducao-artes-20261221`, marcada como cancelada, apenas informativa). Também em `/ebook`: removido o menu secundário (Conteúdo/Experiência/Dúvidas/Quero meu guia), sem faixa vazia.

Pendências para revisão futura (nenhuma será executada sem nova autorização):
1. Legendas VTT: conferir ouvindo o áudio; decidir se as falas de preço/parcelamento/números do vídeo da Caneta permanecem enquanto a venda do e-book depende de revisão profissional.
2. Páginas legais EN/ES são tradução de cortesia: revisão jurídica.
3. Revisão nativa EN/ES das traduções (dicionário de 661 entradas).
4. Layout a 768 px: colagem de fotos do fundador (Home e `/historia`) ultrapassa a borda direita e cobre o rótulo "HISTÓRIA DO FUNDADOR" (existe também em PT).
5. Tradução "Reflection"/"Change course" (passos 4 e 5 de `/por-que-existe`) menos fiel que "Tracking"/"Recalculate".
6. Remetente exibido no modal de confirmação (`contato@reroute.com.br`) diverge do AGENTS.md (`boasvindas@email.reroute.com.br`).
7. SEO: duplicidade `/caneta` × `/ebook` (canonical de `/caneta` inalterado); proposta de SEO internacional (hreflang, `/en/`, `/es/`) em `docs/PROPOSTA-SEO-INTERNACIONAL.md`, não implementada; og:image `og-reroute-portal-v4.png` é 512×512.
8. Imagens/artes/capturas permanecem em PT por decisão do proprietário (nada a produzir).
9. Antes de qualquer publicação: rodar build completo, restaurar páginas manuais (de `E:\CLAUDE\TEMP\claude20\dist-pre-build2`, com copyFileSync, nunca `cp -r`), `zscan`, lint e smoke tests.

### Encerramento do dia — 21/12/2026 (registro do Claude Code; sem alteração de arquivos do site)
- **Site congelado no estado atual** (preview local): três idiomas PT-BR/EN/ES implementados; imagens, banners, capas e capturas originais preservadas; nada commitado, publicado ou implantado. Branch `codex/site-oficial-preview` `53aaea2`, 120 entradas locais (1 D, 32 M, 87 ?), 0 staged; índice `024F4169…AEBF1`.
- **F-02 (exclusão de conta):** correção local no preview (`scripts/build.js` com `'excluir-conta.html'` em `entries`, canonical `https://www.reroute.com.br/excluir-conta`, link "Excluir minha conta" nos rodapés e na política, seção 9, chave i18n `footer.deleteAccount`). Produção `/excluir-conta` segue 404 até publicação autorizada. Publicar exige coordenação (mesmos arquivos têm edições não commitadas do agente do site) e decisão do proprietário sobre prazos de retenção/atendimento (não definidos).
- Servidor local `scripts/preview-landing.js` foi encerrado ao fim do dia; para retomar: `node scripts/preview-landing.js`.
- Pendências do site: as listadas acima (legendas, revisão jurídica EN/ES, layout 768 px, SEO). Relatório consolidado do dia: `D:\REROUTE\MOBILE\docs\ENCERRAMENTO-DIA-20261221.md`.
- Prioridades de amanhã (todo o projeto): 1) segurança; 2) missões comerciais; 3) homologação; 4) candidato definitivo. O site só volta a ser editado com ordem expressa.

### Publicação em /lancamento/ — 22/12/2026 (autorizada pelo proprietário)
- Branch `release/lancamento` (base `origin/main` 53aaea2). Nada da home oficial foi alterado; ver `docs/LANCAMENTO.md`.
- Fontes novos em `site-novo/`; `scripts/build-lancamento.js` gera `dist/lancamento/` (caminhos reescritos para `/lancamento/`, falha se houver referência quebrada). `vercel.json`: `X-Robots-Tag: noindex, nofollow` em `/lancamento/*`.
- Fora desta publicação, de propósito: backend do fluxo "link de download" (`api/register-lead.js`, `server/*`, e-mails), `/conheca` redirect, sitemap/robots, `dist/` versionado. Formulário usa a API de produção atual (o campo `source` é removido no build porque a API só aceita 4 campos).
- A troca da home oficial depende de nova autorização.

## Diretriz do proprietário — finalidade do ambiente /lancamento/ (23/12/2026)

`https://www.reroute.com.br/lancamento/` é o **ambiente de homologação online**: o proprietário envia o link a pessoas selecionadas para testar página, navegação, formulários, vídeos, botões e toda a experiência antes do lançamento definitivo. Não é preciso rediscutir essa finalidade.

- O preview local aprovado é a referência do ambiente de lançamento.
- Quando o proprietário autorizar a publicação, publicar **todas** as alterações aprovadas, sem exceção. Não substituir textos ou decisões comerciais por versões anteriores e não excluir alterações por decisão própria.
- Garantir que as funcionalidades estejam operacionais, e não apenas visualmente corretas.
- Se uma funcionalidade depender de integração ou alteração de backend, identificar a pendência e apresentar a solução ao proprietário para autorização (não alterar o backend sem ela).
- Preservar `noindex, nofollow` em /lancamento/, a Home oficial e os demais ambientes de produção.
- Fluxo: `site-novo/` (overlay) + `scripts/build-lancamento.js`; PR e merge na `main`; Vercel publica. Registrar o commit de produção anterior para rollback.

Estado em 23/12/2026: publicação integral do preview em /lancamento/, incluindo o CTA de cadastro "Receba o link para download" / "Quero baixar o REROUTE". Pendência técnica: o backend de produção ainda envia apenas o e-mail de boas-vindas (sem link de download); o código que alinha isso está só no preview local e aguarda autorização.

### CTA final padronizado em /lancamento/ (23/12/2026)

Componente único em `scripts/lancamento-cta.js`, aplicado pelo build (`scripts/build-lancamento.js`) a TODAS as páginas de `dist/lancamento/` — não há cópia manual de HTML e o formulário/consentimento não são duplicados. Fonte única de textos, destino e flag.
- Bloco "Chega de procrastinar." + subtítulo + botão antes do rodapé (ou depois de `</main>` nas páginas sem rodapé). O bloco antigo de /app é removido pelo build.
- Destino: `/lancamento?origem=<página>#registrar-interesse` (na Home, `#registrar-interesse`). O id `registrar-interesse` é criado no card do formulário da Home pelo build. `?origem=` fica só na URL: o formulário e o backend não leem nem gravam esse parâmetro (decisão pendente do fundador).
- Rótulos (PT/EN/ES, via `cta-final.js` gerado): cabeçalho "Registrar interesse", botões/planos "Registrar meu interesse". Flag `APP_PUBLISHED` (false): ao publicar o app, trocar para `true` e rodar o build para voltar a "COMECE JÁ"/"Começar agora".
- Linha do plano: "72 horas de experiência inicial · E-book para assinantes".

Atualização (23/12/2026, mesmo dia): por decisão do fundador, TODOS os botões de CTA do /lancamento/ dizem "COMECE JÁ" (PT) / "GET STARTED" (EN) / "COMIENZA YA" (ES): cabeçalho, herói, bloco final e planos. A âncora é a que já existe, `#cadastro-topo` (não há id novo). Ao chegar por `#cadastro-topo` ou `?origem=`, `cta-final.js` reaproveita o clique do banner (`signup-banner-focus.js`): foco em "Seu nome" com `preventScroll`, rolagem só se preciso e destaque. Abertura normal de /lancamento não rola nem foca.

Correção de escopo (23/12/2026, ordem do fundador "Claude 03"): o bloco "Chega de procrastinar." + botão "COMECE JÁ →" existe SOMENTE em /app (já existia), /para-quem (antes do rodapé), /por-que-existe ("Mais informações": o botão solto virou o bloco completo), /historia (logo abaixo do card vídeo+fotos) e /ebook (depois de "Perguntas frequentes"). Cabeçalho, botões "Começar agora" dos planos e a linha "72 horas… E-book incluso" voltaram a ser os originais (não mexer). Destino único: `/lancamento#cadastro-topo`; ao chegar pelo bloco, `cta-final.js` reaproveita o clique do banner (foco em "Seu nome") e faz `select()`. Sem `?origem=`. Configuração em `scripts/lancamento-cta.js` (PLACEMENTS).

/para-quem (23/12/2026, ordem do fundador): removidos do último card a frase "O REROUTE apoia a organização da rotina e não substitui orientação médica, nutricional ou de educação física." e o botão "Quero começar agora →" (era exclusivo desta página). Mantidos "Organizar a jornada é diferente de prescrever um tratamento.", "O REROUTE não prescreve medicamentos…", os cards 04–06 e o bloco "Chega de procrastinar.". Avisos de saúde equivalentes continuam em /aviso-legal, /termos-de-uso, /app (página + rodapé) e /ebook. Mesma remoção aplicada ao preview local (para-quem/index.html e dist) para não regredir em snapshots futuros.

## 24/12/2026 — Cards comerciais do e-book em três colunas (/lancamento/ebook e /lancamento/caneta)

- Fonte única: `site-novo/src/scripts/commercial-offers.js` (usada por `/ebook` e `/caneta`) + `site-novo/src/styles/ebook-ofertas.css`.
- Seção `#oferta` de `/ebook`: mantido só o título "A Rota da Caneta"; removidos o subtítulo e a lista de itens (194 páginas, 33 capítulos… 114 referências) com os ícones de confirmação.
- Três cards lado a lado (empilhados no celular, mesma ordem): e-book avulso (R$ 29,90, link Kiwify e condições preservados), Plano mensal e Plano anual (ambos "Em breve", botão para `/app/#planos`). Botões na mesma altura.
- Preços dos planos mantidos nos valores oficiais já registrados: R$ 19,90 mensais e R$ 99,00 por ano. O pedido original citava R$ 19,99 / R$ 99,99; se for essa a decisão, é uma troca de duas strings em `commercial-offers.js`.
- Páginas oficiais `/ebook` e `/caneta` (fora de `/lancamento`) não foram alteradas.
- Rollback: `git revert <merge desta entrega>` ou voltar `site-novo/ebook/index.html`, `site-novo/src/scripts/commercial-offers.js`, `site-novo/src/styles/ebook-ofertas.css` ao commit anterior (`741fe18`).

## 24/12/2026 — Textos do banner de entrada (Home de /lancamento)

- Removida a frase superior "REROUTE · SEU PRÓXIMO PASSO". Título: "Emagrecer é o objetivo." (branco) + "Nós organizamos a sua rota." (verde). Frase de apoio: "Você não precisa de mais força de vontade. Precisa de rota." Subtítulo: "Proteína, água, treino e peso organizados todo dia, sem planilha e sem culpa." Botão: "Começar agora →" (destino `#cadastro-topo`, analytics e animações preservados). Traduções EN/ES no dicionário.
- Arquivos: `site-novo/index.html`, `site-novo/src/styles/site-oficial.css`, `site-novo/src/scripts/i18n-site-dict.js`. A Home oficial não possui esse banner e não foi alterada.
- Rollback: `git revert` do merge desta entrega (base `27c9311`).

## 24/12/2026 — Preços oficiais confirmados pelo fundador

- Plano mensal R$ 19,99; plano anual R$ 99,99; e-book avulso R$ 29,90 (inalterado). Corrigidos em `site-novo/app/index.html` (cards de planos de `/lancamento/app`) e `site-novo/src/scripts/commercial-offers.js` (cards compartilhados de `/lancamento/ebook` e `/lancamento/caneta`). Nenhuma outra página pública apresentava esses planos. Sem mudança de condições, links, botões ou layout; app, backend e Google Play não foram tocados.
- Entradas anteriores deste documento que citam R$ 19,90 / R$ 99,00 são históricas.
- Rollback: `git revert` do merge desta entrega (base `390cd1c`).

## 24/12/2026 — Aviso de idioma removido da seção de preços do e-book

- Removida a frase "O guia A Rota da Caneta está disponível, por enquanto, apenas em português." (visível só em EN/ES) de `site-novo/ebook/index.html` (entre o título e os cards) e de `site-novo/caneta/index.html` (mesma frase acima dos cards). EN, ES e PT têm agora a mesma estrutura: título e, logo abaixo, os três cards. Demais textos, preços, botões e funcionalidades intactos.
- Rollback: `git revert` do merge desta entrega (base `ee92930`).

## 24/12/2026 — Nova seção de planos em /lancamento/app (padrão compartilhável)

- Seção `#planos` reformulada: "Oferta exclusiva de lançamento" / "Escolha seu plano e comece sua rota."; dois cards (Plano mensal R$ 19,99 e Plano anual R$ 99,99 com selo "58% de economia" e "Equivalente a R$ 8,33/mês"), cinco benefícios com ícone de confirmação, botão "Começar agora →", linha discreta "Cancelamento direto pela Google Play." Sem selo "Em breve", sem preço riscado ou contagem regressiva. PT/EN/ES no dicionário.
- Estilos reutilizáveis em `site-novo/src/styles/plan-cards.css` (classes `.rr-plans`, `.rr-plan*`), mesma identidade dos cards do e-book; os cards do e-book NÃO foram alterados nesta etapa.
- Botões: mantido o destino atual (`/#cadastro-topo`, cadastro). O link oficial do app na Google Play ainda NÃO foi informado: os botões levam `data-store-link="pendente"` para trocar o destino quando o link for confirmado (nenhum endereço foi inventado).
- Frase "Apps parecidos cobram R$ 59,90 a R$ 79,90 por mês": não comprovada, omitida. Pesquisa em `docs/PESQUISA-PRECOS-MERCADO-APP.md`.
- Removida a linha "72 horas de experiência inicial · E-book incluso" (agora "72 horas de experiência inicial." entre os benefícios).
- Rollback: `git revert` do merge desta entrega (base `b3f1fd5`... ver git log).

## 24/12/2026 — Padronização dos vídeos de /ebook e /caneta

- Verificado antes: NÃO estava executada nem publicada (`/ebook` tinha autoplay mudo com botão próprio e `/caneta` usava controles nativos).
- Agora os dois vídeos usam o padrão do vídeo da história do fundador: poster com play centralizado, vídeo pausado (sem autoplay, `preload="none"`), clique inicia com áudio ativado e exibe os controles nativos; ao terminar volta ao poster. Componente reutilizável `[data-rr-video]`: `site-novo/src/scripts/rr-video-player.js` e `site-novo/src/styles/rr-video-player.css`. Mantidos `?play=1` e o clique vindo do livro da Home (tenta iniciar com áudio; se o navegador bloquear, permanece o play).
- `ebook-presentation.js` ficou só com o clique do livro da Home. `/historia` não foi alterada.
- Rollback: `git revert` do merge desta entrega (base `35cfb82`).

## 24/12/2026 — Nova capa do Reels de /lancamento/ebook

- Poster do vídeo de `/lancamento/ebook` trocado pela foto enviada pelo fundador (941×1671, proporção 9:16, sem filtros, recortes ou textos; convertida para WebP qualidade 90): `site-novo/assets/ebook/reels-capa-fundador.webp`. A capa comercial do e-book (`capa-holograma-final.webp`), o vídeo e o player não foram alterados; `/lancamento/caneta` continua com a capa anterior.
- Rollback: `git revert` do merge desta entrega (base `1cf4afe`).

## 24/12/2026 — Vídeo da história do fundador: só o play, sem texto

- Removido o texto "ASSISTA À MINHA HISTÓRIA" abaixo do play em `/lancamento/historia` (o botão mantém `aria-label="Assistir à minha história"`). Play centralizado exatamente, como nos Reels de `/ebook` e `/caneta`. Título "HISTÓRIA DO FUNDADOR", capa e funcionamento do vídeo preservados. O botão de texto "ASSISTA À MINHA HISTÓRIA" da Home (link para `/historia`) é outro elemento e não foi alterado.
- Arquivos: `site-novo/historia/index.html`, `site-novo/src/styles/secoes-para-quem-historia.css`.
- Rollback: `git revert` do merge desta entrega (base `c4a0383`).

## 25/12/2026 — Páginas jurídicas padronizadas e equilíbrio tipográfico (/lancamento) — commit local

- Páginas jurídicas (`politica-de-privacidade`, `termos-de-uso`, `aviso-legal`, `excluir-conta`) passam a usar estrutura compartilhada: parciais em `site-novo/src/partials/` (head, cabeçalho, rodapé) injetados no build por `scripts/lancamento-legal.js` e estilos em `site-novo/src/styles/legal-shell.css`. Logomarca atual (`logo-reroute-neon.png`), botão "← Voltar ao site" (volta a `/lancamento`), rodapé com os 5 links centralizados e "Preferências de cookies" funcional (carrega `meta-pixel-consent.js`). Textos jurídicos NÃO foram alterados; só dois links do rodapé interno de `excluir-conta` deixaram de apontar para o site oficial.
- Equilíbrio tipográfico global: `site-novo/src/styles/typography-balance.css` (`text-wrap: balance` em títulos/subtítulos, `pretty` em parágrafos), linkado em todas as páginas pelo build. Em navegadores sem suporte o comportamento volta ao padrão (sem quebra de layout).
- Minutas jurídicas NÃO incluídas (ficam em `D:\REROUTE\Site\minutas-juridicas-lancamento`, fora do repositório). F-02 não executada. Sem push/PR/publicação.
- Rollback: `git revert` do commit desta entrega.

## 25/12/2026 — Home de lançamento: formulário, Biblioteca REROUTE e CTA — commit local

- Formulário de cadastro: removidas as frases de código do país/DDD e "Leva menos de 30 segundos"; aviso único "Usaremos seus dados para enviar o link de download e entrar em contato sobre sua solicitação. Consulte nossa Política de Privacidade." (PT/EN/ES, link preservado). Lógica de cadastro, integrações e consentimento intactas.
- CTA de download: "e-mail" protegido contra quebra no hífen e "o link para baixar o REROUTE." mantido junto (2ª linha quando a largura permite); em EN/ES o parágrafo usa balance.
- Biblioteca REROUTE: novo título, descrição e destaque "Incluso na assinatura REROUTE." (PT/EN/ES); arte e botão preservados; botão traduzido ("WATCH A ROTA DA CANETA" / "VER A ROTA DA CANETA").
- Pendente de decisão: ~47 títulos/parágrafos com `<br>` manual ainda deixam palavra final isolada em alguns tamanhos (lista no relatório da sessão).
- Rollback: `git revert` do commit desta entrega.

## 25/12/2026 — Cabeçalho recolhido e componente compartilhado (/lancamento)

- Cabeçalho único em `site-novo/src/partials/site-header.html`, injetado no build (`scripts/lancamento-legal.js › applySiteHeader`, marcador `<!--@site-header-->`) nas seis páginas de lançamento (Home, app, ebook, historia, para-quem, por-que-existe). Alterar o menu = editar só esse parcial.
- Ordem padrão do menu: Início, O aplicativo, E-book, Mais informações (suspenso, por último) — desktop e menu expandido, PT/EN/ES.
- Desktop (>1180px) preservado. Até 1180px: barra única com logomarca | "O aplicativo" | ☰ Menu; idioma e COMECE JÁ dentro do menu; fundo sólido. Logomarca volta à Home de lançamento.
- Rótulos de acessibilidade do botão traduzidos (Open/Close menu; Abrir/Cerrar menú) em `site-nav.js`.
- Landing oficial da raiz, minutas jurídicas, F-02 e backend NÃO foram tocados.
- Rollback: `git revert` do commit/merge do PR desta entrega.

## 25/12/2026 — Botão "Voltar" das páginas jurídicas (/lancamento)

- Botão de retorno das quatro páginas jurídicas passa a ser só "Voltar" (EN "Back", ES "Volver"), sem seta, no componente compartilhado (`site-novo/src/partials/legal-header.html`, `legal-shell.css`). Hover/foco/toque: fundo com iluminação azul, borda azul neon e brilho suave (transição 0,3 s). Destino: Home de lançamento. Textos jurídicos e demais elementos inalterados.
- Rollback: `git revert` do merge do PR desta entrega.

## 25/12/2026 — Analytics e dashboard do lançamento (SITE 03) — LOCAL, aprovado com complementos, aguardando autorização de commit/publicação

- Branch local `feat/analytics-lancamento` (base `origin/main` `7bd5f1c`), sem commit/push. Relatório completo: `docs/ANALYTICS-LANCAMENTO.md`.
- Decisões do proprietário: Analytics próprio só com cookies aceitos (sem rastreamento alternativo); Meta Pixel/Metricool SUSPENSOS em `/ebook`, `/ebooks` e `/caneta` (nada de URL/evento), `autoConfig=false` nas demais; acesso interno marcável em `/lancamento/acesso-interno` (nunca por resolução de tela); filtros reversíveis; indeterminados visíveis; **sem migração, DELETE ou alteração de estrutura do banco**.
- Prévia local do dashboard com dados sintéticos: `D:\REROUTE\Site\iniciar-preview-dashboard.cmd` → http://127.0.0.1:4187/ . Preview do site: porta 4186.
- Rollback: `git revert` do commit desta entrega.

### 25/12/2026 — SITE 03, complementos (local, sem commit)
- Filtro reversível de testes ampliado para 22/12 (93 eventos); classificação só na leitura; "Tudo" reverte.
- Pixel/Metricool suspensos também em Home, /app, /para-quem (além de e-books/caneta), provado no navegador (0 fbq/0 requisições). /historia, /por-que-existe e legais ainda ativos — decisão pendente.
- Minuta do banner de cookies em `docs/ANALYTICS-BANNER-COOKIES-MINUTA.md` (não aplicada). Aguardando conferência do dashboard local para autorizar commit/push/PR/publicação.

## 25/12/2026 — Analytics e dashboard: PUBLICADO (SITE 03)
- **Concluído:** PR #22 (`feat/analytics-lancamento`, commit `ae4f87d`) mergeado na `main`; commit de produção **`c8636e7`**; deploy Vercel de produção "reroute-site" com sucesso. Validado em produção (navegador controlado, APIs/Meta/Kiwify bloqueados, sem leads reais): consentimento (0 eventos sem aceite/recusa), CTAs, formulário (simulado), vídeos, UTM, acesso interno, Meta suspensa em Home/App/Para quem/e-books/caneta; dashboard protegido (302/401).
- **Pendências registradas:**
  1. Validação **autenticada** do dashboard em produção (cards Audiência/Site/Campanhas) — depende de login do proprietário.
  2. Exclusão (filtro) dos acessos históricos **internos**: informar o ID `reroute_analytics_visitor` do navegador do proprietário → `ANALYTICS_EXCLUDED_VISITOR_IDS` (variável na Vercel, só o proprietário configura). Nada é apagado.
  3. **Revisão jurídica**: minuta do banner de cookies (`docs/ANALYTICS-BANNER-COOKIES-MINUTA.md`) e ajustes correspondentes na Política de Privacidade — não aplicados.
  4. **Classificação dos 2 eventos de robôs** de 22/12 (Android 412×732), não incluídos no filtro.
- **Falha de teste CRLF/LF — CORRIGIDA em 26/12 (`production-readiness-test.js` normaliza CRLF→LF antes do hash):** `scripts/production-readiness-test.js` ("Hash CSP do JSON-LD esta desatualizado") falha em checkouts Windows com `core.autocrlf=true`, porque o `index.html` vem com CRLF e o SHA-256 do JSON-LD muda; o `vercel.json` guarda o hash do conteúdo LF (o do repositório). Com o `index.html` em LF o teste passa. Não é regressão do Analytics. Correção sugerida: normalizar `\r\n`→`\n` antes do hash no teste (ou `.gitattributes` com `eol=lf`).
- Os dados históricos do Analytics foram preservados; classificação só na leitura.

### 25/12/2026 — Preparação: suspensão do Pixel/Metricool nas demais páginas (branch `chore/analytics-pos-publicacao`, local, não publicada)
- Pixel/Metricool também suspensos em `/historia`, `/por-que-existe`, política, termos, aviso legal e excluir conta (mesmo sinal de emagrecimento/saúde). O Analytics próprio segue ativo com consentimento. `referrer=origin` nessas páginas. Para reativar: remover da lista `SENSITIVE_PAGES`, com aprovação. Aguarda autorização para publicar.

### 25/12/2026 — Metricool removido (decisão comercial)
- Removidos de `src/scripts/meta-pixel-consent.js` e `site-novo/src/scripts/meta-pixel-consent.js` o carregador do tracker, o ID do script e o hash; removido `tracker.metricool.com` do CSP em `vercel.json`; minuta de cookies sem Metricool. Teste `analytics-launch-test.js` impede a volta. Nenhuma ferramenta substituta; Analytics próprio, dashboard, histórico, Meta Pixel (restrições) e Clarity (desativado) preservados. Conta externa do Metricool não foi alterada (se houver, o encerramento é decisão do proprietário). Publicação aguarda autorização.

## 26/12/2026 — Nova direção comercial: site apresenta o produto e leva direto à instalação (SITE 03) — branch `feat/direcao-app-direto`, LOCAL, não publicada
- Escopo separado da publicação do Analytics (PR #22 / `c8636e7`). Documento principal: `docs/CONTRATO-DESTINOS-COMERCIAIS.md` (inventário, intenções, modos, contrato com o Mobile, pendências).
- Configuração central: `site-novo/src/scripts/commercial-links.js` (`CONFIG.mode`, `stores.android`, `stores.ios`, `desktop`). Modo padrão **prelaunch** (nada muda para o visitante); `launch` só com autorização e com URLs oficiais (nenhum link fictício; sem loja configurada o botão fica no destino atual).
- Botões com `data-commercial-intent` (download/trial/monthly/annual) + `data-commercial-position`; cards "Assinar mensal" / "Assinar anual" (R$ 19,99 / R$ 99,99) e botão independente "Experimentar grátis por 72 horas"; textos PT/EN/ES. Checkout do e-book, vídeos e demais conteúdos intactos. Formulários continuam funcionando.
- Analytics: `cta_click` com `kind=commercial_intent` (intent, position, destination, mode); dashboard com seção "Intenções comerciais". Clique ≠ instalação/lead/assinatura. Sem migração de banco. Conversões confirmadas pelo app: contrato proposto, não implementado (exige banco → autorização).
- Metricool removido de todo o código/CSP/minutas (decisão comercial); Meta Pixel (restrições), Clarity (desativado) e Analytics próprio preservados.
