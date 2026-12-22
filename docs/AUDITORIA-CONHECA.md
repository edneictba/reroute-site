# Auditoria comparativa: `/conheca` × nova home × `/app/` (21/12/2026)

Somente diagnóstico. Nenhum arquivo foi alterado ou excluído (incluindo `conheca/`, imagens e scripts). Sem commit/push/deploy.

## 1. Como `/conheca` funciona hoje
`conheca/index.html` (6 KB) é só uma casca com marcadores (`<!-- REROUTE_PRODUCT_TOUR -->`, `_METHOD_SECTIONS`, `_HNS_SECTION`, `_FOOTER`, `_DEMO_MODAL`). O `scripts/build.js` preenche esses marcadores extraindo, do `index.html` da raiz, três `<template>` (`conheca-reroute-product-tour`, `-method-sections`, `-hns-section`), o `<footer class="footer">` e o `.demo-modal`. Consequência: **todo o conteúdo de `/conheca` vive hoje em blocos inertes dentro da home** (templates não são exibidos) e **o build de `/conheca` quebra se esses blocos forem removidos da home**. A página também carrega `i18n`, `script.js`, `analytics` e `meta-pixel-consent`, e está no `sitemap.xml`.

## 2. Inventário e situação (aproveitado? onde?)
| Conteúdo | Origem | Home visível | `/app/` | Situação |
|---|---|---|---|---|
| **A proposta REROUTE — Destino, Rota, Execução, Acompanhamento, Recalcular** (5 cards numerados) | template `method-sections` (`#como-funciona`) | não | não | **Não aproveitado** |
| **Método ROTA** — R Reconhecer a realidade · O Observar sem julgamento · T Traçar uma nova rota · A Agir no próximo passo | template (`#metodo-rota`) | não (só no rodapé como marca "Método ROTA™") | não | **Não aproveitado** |
| **Human Navigation System** — "Mais do que um aplicativo: um sistema de navegação para objetivos" + mapa global (`hns-world-map-640/960/1280` em webp/jpg/png) | template (`#hns`) | não (o nome HNS aparece em textos soltos) | não | **Não aproveitado** (o mapa só é usado no e-mail antigo de boas-vindas) |
| "O que organiza" / "Disponível agora" (acesso pelo navegador, e-mail, Google, "Já tem conta?") | template (`#o-que-organiza`) | não | não | **Desatualizado** (ver §3) |
| Carrossel "Conheça a ideia por trás da experiência" (6 telas) + modal de demonstração interativa | template `product-tour` + `.demo-modal` + trecho de `script.js` (carrossel e modal) | modal presente no HTML, sem gatilho visível | não | **Redundante/antigo** (ver §3) |
| **Rodapé institucional**: CNPJ 67.892.806/0001-02, Fundada em 2026, Curitiba • PR • Brasil, Propriedade intelectual, Marcas (REROUTE™, HNS™, Método ROTA™, Human Navigation System™), links Política de Privacidade / Termos de Uso / Aviso Legal, Preferências de cookies, "Criadores do HNS", selo, copyright | `<footer class="footer">` | **sim, completo** | **não existe** | Aproveitado na home; **falta no `/app/`** |
| Política de Privacidade, Termos de Uso, Aviso Legal, Exclusão de conta | `*.html` na raiz | links no rodapé | só a Política, dentro do formulário | Páginas existem; `/app/` não as expõe |
| "Por que existe" (seção "Quando a vida muda — Saber aonde chegar é só o começo", 4 pontos "Sem culpa…") | HEAD da home (`#por-que-existe`) | **removida** na reescrita "site oficial" | não | **Perdida** (item de menu sem destino) |
| Traduções ES/EN dos blocos acima | `i18n.js` (≈100 chaves: `process.`, `organizes.`, `rota.`, `hns.`, `tour.`, `demo.`, `footer.`, `conheca.`) | — | — | Existem; reaproveitáveis |
| Hero, nav, CTA final e meta de `/conheca` | `conheca/index.html` | — | — | Redundantes (nav antigo, logo HNS antigo, "Começar gratuitamente") |

## 3. Antigo, desatualizado ou redundante (recomendo não reaproveitar)
1. **Carrossel/tour com 6 telas** (`assets/images/reroute-em-acao/01–06-1.png`, ≈10,5 MB no total, 1,6–2,5 MB cada): são ilustrações conceituais com outros objetivos ("Melhorar minhas finanças", "Criar um negócio") e usuário fictício, não as telas atuais do app. O próprio modal avisa "Ilustração da proposta, não uma tela da versão atual". O `/app/` já mostra capturas reais (`assets/app-capturas/`). Também são o risco de comunicação do produto como "multi-objetivo" hoje.
2. **Modal de demonstração interativa e scripts do carrossel** (≈170 linhas de `script.js` + CSS): só servem ao tour.
3. **Instruções de acesso pelo navegador** ("Acesso pelo navegador", "Entrada por e-mail", "Entrada com Google", "Experiência inicial gratuita", "Já tem conta?"): contradizem o fluxo atual (download pelo Google Play) e os planos (72 h grátis + assinatura).
4. **"Começar gratuitamente"** (nav, hero, CTA final, botão do modal; e `conheca.final.body`: "A experiência inicial já está disponível e é gratuita"): substituir por "Baixar app"/"Quero baixar o REROUTE".
5. **Marca antiga** no cabeçalho de `/conheca` (`logo-reroute-hns-*.png`), proibida como marca vigente.
6. Menu próprio de `/conheca` ("Em ação", "A proposta REROUTE", "Voltar para a página principal"): substituído pelo menu integrado.
7. Textos "Disponível agora"/"já pode acontecer" e a seção "A experiência inicial gratuita está no aplicativo".

## 4. Proposta de distribuição (sem duplicar)
**Princípio:** home = identidade, conceito e confiança institucional; `/app/` = produto (capturas reais, módulos, planos, download). Cada conteúdo mora em um só lugar.

**Home (ordem sugerida, alinhada ao menu):** hero → *Para quem é* (`#para-quem`) → ***Por que existe*** (restaurar `#por-que-existe`, conteúdo original) → **A proposta REROUTE** (Destino · Rota · Execução · Acompanhamento · Recalcular, `#como-funciona`, só os 5 cards, sem o bloco "Disponível agora") → **Método ROTA** (`#metodo-rota`) → **Human Navigation System com o mapa global** (`#hns`) → Planos → Biblioteca → História → cadastro/download → FAQ → **rodapé completo**. Todos como seções visíveis com os textos/CSS já existentes e traduções ES/EN já prontas. Dentro do item de menu "Por que existe" ficam as subâncoras (proposta, ROTA, HNS); não são necessários novos itens de menu.

**`/app/`:** manter só produto. Acrescentar o **mesmo rodapé institucional** (componente único, com links de Privacidade/Termos/Aviso Legal/cookies) e, no máximo, um link discreto "Conheça o Método ROTA" para `/#metodo-rota`. Não repetir conceitos. Observação: os módulos do app usam as palavras Destino/Rota/Trajeto; manter o texto conceitual só na home evita confundir "conceito" com "tela".

**Descartar (não migrar):** carrossel e 6 imagens, modal de demonstração + scripts/CSS, bloco "Disponível agora", CTAs "Começar gratuitamente", nav e hero antigos de `/conheca`.

**Destino de `/conheca`** (decisão sua): (a) 301 para `/#por-que-existe` (recomendado, mantém SEO e links externos) e remover do sitemap, ou (b) manter como página própria enxuta reaproveitando as mesmas seções. **Antes de qualquer remoção:** ajustar `scripts/build.js` (hoje exige os templates, o rodapé e o modal na home), atualizar `sitemap.xml`, e migrar/limpar as chaves i18n `conheca.*`, `tour.*`, `demo.*`.

## 5. Pendências e riscos a decidir
- Restaurar "Por que existe" (item de menu hoje sem destino).
- Atualizar Política de Privacidade (finalidade "envio do link de download") e revisar menções a "teste/acesso" nas páginas legais.
- `/app/` sem rodapé/dados da empresa (bloqueador comercial já listado).
- Peso: ao descartar o tour, saem ≈10,5 MB de imagens do build de `/conheca`; o mapa HNS usa webp 205 KB (1280).
- Ordem das seções da home hoje difere da ordem do menu (reordenar quando aprovado).
