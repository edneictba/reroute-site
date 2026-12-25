# Destinos comerciais do site — inventário, configuração central e contrato com o Mobile

Branch: `feat/direcao-app-direto` (local, **não publicada**). Responsável: agente 03 (site). Contrato a validar com 01/02 (Mobile).

## 1. Intenções e botões

Todo botão comercial declara `data-commercial-intent` (`download` | `trial` | `monthly` | `annual`) e `data-commercial-position`. O destino é decidido em **um único arquivo**: `site-novo/src/scripts/commercial-links.js` (bloco `CONFIG`).

| Intenção | Botões |
|---|---|
| `download` (baixar / experiência gratuita) | "COMECE JÁ" do cabeçalho (menu e barra, todas as páginas), banner da Home, faixa final de /app, CTAs finais de /para-quem, /por-que-existe, /historia, /ebook |
| `trial` (experimentar grátis 72 h) | "Começar agora" do hero da Home; novo botão independente "Experimentar grátis por 72 horas" (/app, abaixo dos cards) |
| `monthly` | card "Assinar mensal" (/app, R$ 19,99/mês); card de plano mensal do e-book (/ebook, /caneta) |
| `annual` | card "Assinar anual" (/app, R$ 99,99/ano); card de plano anual do e-book (/ebook, /caneta) |

**Preservados sem alteração:** checkout do e-book (Kiwify `F6MJakF`), vídeos, "ASSISTA À MINHA HISTÓRIA", Biblioteca, conteúdos, menu de navegação, "Conheça os planos", links legais e "Gerenciar assinaturas na Google Play". Inventário completo e reproduzível: `node scripts/commercial-inventory.js` (lê o `dist/lancamento`; os cards de e-book são montados por `commercial-offers.js` em tempo de execução). PT/EN/ES: textos novos no dicionário `i18n-site-dict.js`.

Cards de assinatura: layout, benefícios, identidade e preços mantidos; só os rótulos passaram de "Começar agora →" para "Assinar mensal" / "Assinar anual". O site **não comunica cobrança imediata**; a contratação é confirmada dentro do app pelo sistema oficial de pagamento (Google Play).

## 2. Modos (controlados, reversíveis, dependem de autorização)

`CONFIG.mode`:
- **`prelaunch` (padrão, em vigor):** nada muda para o visitante — cada botão mantém o destino atual (formulário/planos). Formulários continuam captando interessados. Nenhum visitante é enviado a loja indisponível.
- **`launch`:** botão vai direto à loja do sistema do visitante. Se a loja da plataforma **não** estiver configurada, o botão continua no destino de pré-lançamento (sem link fictício). O cadastro pelo site vira opcional (formulários preservados para campanhas).

**Transição para o lançamento oficial** = editar 3 valores em `CONFIG` (`mode`, `stores.android`, `stores.ios`), build e publicação — com autorização do proprietário. **Reverter** = voltar `mode` para `prelaunch`. URLs aceitas só em `https://play.google.com/` e `https://apps.apple.com/`. Para testes, fora de `reroute.com.br`, é possível simular o modo launch via `localStorage.reroute_commercial_preview` (nunca vale na produção).

## 3. Comportamento por plataforma (modo `launch`)

| Plataforma | Destino | Observação |
|---|---|---|
| Android | `stores.android` na mesma aba | A Play abre o app se instalado ("Abrir") |
| iOS | `stores.ios` na mesma aba | App Store abre o app se instalado |
| Desktop | loja em nova aba (`CONFIG.desktop`, padrão Android; cai na outra se faltar) | — |

## 4. Contrato de atribuição (site → loja → app)

Sem dados pessoais nem de saúde. Só campanha e intenção:
- **Google Play:** `…&referrer=<urlencoded>` com `utm_source, utm_medium, utm_campaign, utm_content, utm_term` (os disponíveis, sanitizados: descartam `@`, 8+ dígitos, aspas), `rr_intent` (download|trial|monthly|annual), `rr_page` (home, app, ebook…), `rr_pos` (header, hero, plano_mensal, band_final…). O app lê via **Install Referrer API**.
- **App Store:** token de campanha `ct=<intent>_<page>_<pos>` (≤ 100 caracteres, `[A-Za-z0-9_-]`). UTMs completas não cabem no link da App Store; o `ct` leva intenção/origem.
- **A pedir ao Mobile (01/02):** (a) ler `rr_intent`/`rr_page`/`rr_pos`/`utm_*` do Install Referrer e do `ct`; (b) abrir o fluxo correto (`trial` → início da experiência de 72 h; `monthly`/`annual` → tela de planos com o plano pré-selecionado, confirmação **somente** pelo sistema de pagamento do app); (c) **abertura direta quando instalado** por link universal `https://www.reroute.com.br/abrir?intent=…` exige App Links/Universal Links: o app informa `package` + fingerprint SHA-256 (Android) e Team ID + bundle (iOS) para o site publicar `/.well-known/assetlinks.json` e `apple-app-site-association` — **não implementado** (depende do app e de autorização).

## 5. Analytics (reaproveitado) — sem confundir clique com conversão

Evento do banco `cta_click` com `event_data.kind = 'commercial_intent'` (nenhuma migração): `intent`, `position`, `destination` (`form` | `android` | `ios`), `mode`, `name`, `area`, `target` (destino de pré-lançamento, mantém a classificação histórica), página (`page_path`), UTMs/campanha (colunas já existentes). Só com consentimento de cookies; filtros de acesso interno/teste, privacidade e histórico preservados. Dashboard: seção "Intenções comerciais (cliques ≠ instalações, leads ou assinaturas)" — por intenção (cliques e visitantes), por destino e por posição/página. **Cadastro voluntário pelo site** = `form_submit` com `stage: success` (já existente, separado).

**Conversões confirmadas pelo app (futuro):** instalação, início de teste e assinatura devem chegar por canal próprio do app/servidor (não por clique no site) e casar por `rr_*`/UTM do referrer. Isso exige um endpoint/tabela novos (o CHECK atual de `analytics_events.event_name` não permite novos nomes) → **fora do escopo; precisa de autorização para alterar banco**. Nada disso foi implementado.

## 6. Pendências para o lançamento
1. URLs oficiais Google Play / App Store (não existem; nenhum link fictício foi criado).
2. Autorização do proprietário para virar `mode: 'launch'`.
3. Textos que ainda falam de lista de espera/e-mail com link ("Receba o link… no seu e-mail", FAQ "Quando posso assinar ou baixar?", "O app ainda não está no Google Play", selo "Em breve" nos cards de e-book, texto do formulário) — revisar para o modo `launch`; são textos comerciais/legais e **não foram alterados**.
4. Política de privacidade e banner de cookies (minuta existente) — revisão jurídica.
5. Contrato de atribuição validado com o Mobile; links universais (se desejados).
6. Canal de conversões do app (endpoint/tabela) — decisão e autorização.
7. Testar em dispositivos reais (Android/iOS) com as URLs oficiais antes de publicar.
