# Proposta — SEO internacional do site REROUTE (PT-BR / EN / ES)

Status: **apenas proposta**. Nada aqui foi implementado. Não altera URLs, canonicals nem `vercel.json` sem autorização do proprietário.

## Situação atual
- A troca de idioma é feita no navegador (`i18n.js` + `i18n-site.js`), na **mesma URL**. O HTML servido é sempre português.
- Buscadores e pré-visualizações sociais (WhatsApp, Meta, LinkedIn) leem só o PT: título, descrição, `og:image` e `<h1>` não existem em EN/ES para quem não executa JavaScript.
- `<html lang>` muda para `en`/`es` só depois do JS.
- Sem `hreflang`. Canonicals são sem barra final (`/app`, `/ebook`), coerentes com `cleanUrls`.

## Opção recomendada — subdiretórios por idioma
| Idioma | URL da Home | Exemplo de página interna |
|---|---|---|
| PT-BR (padrão, sem prefixo) | `https://www.reroute.com.br/` | `/app`, `/para-quem` |
| EN | `https://www.reroute.com.br/en/` | `/en/app`, `/en/para-quem`* |
| ES | `https://www.reroute.com.br/es/` | `/es/app`, `/es/para-quem`* |

\* Slugs traduzidos são opcionais (`/en/who-its-for`, `/es/para-quien`). Manter os slugs em PT reduz o trabalho e o risco de redirecionamentos; slugs traduzidos ajudam o SEO local. Decisão do proprietário.

Motivos: um único domínio acumula autoridade; é o padrão mais simples de operar na Vercel; permite `hreflang` e `og:*` corretos por idioma.

Alternativas descartadas por ora: subdomínios (`en.reroute.com.br`, divide autoridade e exige mais DNS/projetos Vercel) e parâmetro `?lang=` (não é indexável de forma confiável).

## Implementação técnica (quando autorizada)
1. **Geração estática no build** (`scripts/build.js`): para cada página-fonte, gerar `dist/en/...` e `dist/es/...` aplicando o dicionário já existente (`i18n-site-dict.js` + `i18n.js`) no HTML, para que o texto traduzido já venha no servidor. O JS atual continua para a troca instantânea.
2. **`<html lang>` correto** em cada versão (`pt-BR`, `en`, `es`) e `data-lang-fixed` para que o JS não sobrescreva o idioma da URL.
3. **hreflang** em cada página (`<link rel="alternate">` no `<head>`, todas as páginas listando todas as variantes, inclusive a si mesma):
```html
<link rel="alternate" hreflang="pt-BR" href="https://www.reroute.com.br/app">
<link rel="alternate" hreflang="en"    href="https://www.reroute.com.br/en/app">
<link rel="alternate" hreflang="es"    href="https://www.reroute.com.br/es/app">
<link rel="alternate" hreflang="x-default" href="https://www.reroute.com.br/app">
```
4. **Canonical autorreferente** em cada idioma (nunca apontar EN/ES para a versão PT).
5. **sitemap.xml** com `xhtml:link` alternates por URL (ou três sitemaps).
6. **Metadados por idioma**: `title`, `description`, `og:title/description/url/locale` (`pt_BR`, `en_US`, `es_ES`), `og:locale:alternate`.
7. **Imagens**: permanecem as mesmas em todos os idiomas (decisão do proprietário); só metadados de texto mudam por idioma.
8. **Seletor de idioma** passa a ser link (`<a href="/en/...">`), com `localStorage` apenas lembrando a preferência.
9. **Redirecionamento por Accept-Language**: não recomendado como automático (prejudica indexação e usuários); no máximo um aviso discreto sugerindo o idioma. Se for usado, nunca para o robô de busca e sempre com 302.
10. **Páginas legais**: manter a versão PT como autoritativa; EN/ES com a nota de "tradução de cortesia" e `canonical` próprio. Revisão jurídica antes de indexar.
11. **E-book / Caneta**: enquanto o guia existir só em PT, as páginas EN/ES devem continuar avisando isso; avaliar `noindex` nas versões EN/ES de `/caneta` e `/ebook` para evitar páginas que vendem um produto em outro idioma sem entrega traduzida.
12. **Vercel**: nenhuma regra nova é obrigatória (rotas estáticas). Se houver slugs traduzidos, adicionar redirects 301 dos caminhos antigos.

## Riscos e cuidados
- Mudança de arquitetura de URL afeta analytics (Meta Pixel / Metricool): configurar eventos por idioma sem enviar dado pessoal.
- Duplicidade `/caneta` × `/ebook`: resolver antes (decisão pendente; recomendação anterior: canonical de `/caneta` → `/ebook`). **Não alterado.**
- Qualidade: tradução automática sem revisão pode ser tratada como conteúdo de baixa qualidade; recomenda-se revisão nativa de EN e ES antes de indexar.
- `/admin`, `/api` e o portal ficam fora do escopo (noindex/sem tradução).

## Ordem sugerida
1. Aprovar estrutura de URL e slugs.
2. Produzir artes OG/hero em EN/ES e revisar traduções.
3. Implementar geração estática + hreflang + sitemap no preview.
4. Validar com Rich Results/hreflang checker e no Search Console (propriedade de domínio).
5. Só então publicar.
