# MARCO-SITE-01 — proposta de recuperação
Conferência em 16/12/2026. Registro local, sem criação de tag ou publicação.

## Referência confirmada
- GitHub main: 53aaea26b2b2623184315a32eb7db19556d68076.
- Projeto Vercel reroute-site, prj_VVxZ3lrCa6wl1B8pzgU5ifSaXZG7.
- Deploy ativo: dpl_AbSoYehne9CM6FNkJyHKYFmmsyLu, READY, target production, source git.
- URL imutável: https://reroute-site-gwbq4s1zq-rerouteapp.vercel.app.
- Alias confirmados pela Vercel: www.reroute.com.br e reroute.com.br.
- Metadado githubCommitSha do deploy corresponde ao commit acima.
- Tag proposta MARCO-SITE-01 apontando exatamente para esse SHA. Nenhuma tag criada.

## Evidências e limites
GET público 200 em /, /ebook, /caneta, política, termos, robots, sitemap, script comercial e consentimento. Checkout https://pay.kiwify.com.br/F6MJakF respondeu 200.
Script comercial publicado coincide com o blob Git após normalização CRLF. Script de consentimento publicado coincide linha a linha com o arquivo gerado pelo build desta base (253 linhas); o fonte Git passa por processamento de build.
Testes scripts/commercial-analytics-test.cjs, caneta-page-test.js e meta-pixel-consent-test.js passaram. Verificam consentimento, UTMs, checkout fixo, evento comercial e contrato de payload da API com simulação. Não comprovam gravação atual no Supabase, recepção Meta/Metricool, entrega Resend, funcionamento de Turnstile nem pagamento. Nenhuma compra ou submissão real.
Não houve nova homologação visual integral das páginas comerciais. /excluir-conta estava 404 na conferência anterior. Falha preexistente de hash CSP JSON-LD está registrada em docs/PENDENCIA-JSONLD-CSP.md.

## Trabalhos locais preservados
Consultados somente por leitura:
- D:/REROUTE/Site/reroute-site, main f3ddd5b: ebook, build, scripts/CSS, caneta não rastreada, documentação e dist.
- E:/CLAUDE/TEMP/dev-tools/reroute-consent-bar, 53aaea2: redesenho comercial não publicado em caneta, ebook, CSS e testes, além de arte e dist.
- D:/REROUTE/Site/reroute-site-caneta-consent-1215, c92e05b: ajuste comercial/teste local e dist.
- D:/REROUTE/Site/reroute-site-oficial-preview, branch codex/site-oficial-preview, 53aaea2: nova home, CSS, catálogo, exclusão e continuidade.
Nenhum desses trabalhos foi descartado ou mesclado. Existência no disco e status Git foram conferidos. Alterações não commitadas dependem desses discos; não há backup independente novo nem comprovação de identidade com snapshots anteriores. Não registrar segredos em backups ou evidências.

## Restauração após autorização expressa
1. Conferir novamente aliases, deploy ativo, SHA, worktrees e diffs. Preservar trabalhos locais e validar compatibilidade de ambiente e backend.
2. Para recuperar rapidamente a versão pública, selecionar o deploy dpl_AbSoYehne9CM6FNkJyHKYFmmsyLu no projeto reroute-site da Vercel e executar a ação de rollback/promoção oferecida pelo painel. Confirmar os domínios oficiais após a operação.
3. Alternativamente criar nova worktree a partir do SHA completo acima ou da tag aprovada, instalar pelo lockfile e executar build/lint e testes aplicáveis. Publicar somente após autorização. Não usar o checkout principal antigo como origem.
4. Conferir /, /ebook, /caneta, preços, destino Kiwify, UTMs, consentimento e integrações, além do SHA do deploy restaurado.
5. Não executar reset, clean, stash, push forçado ou sobrescrita de main para restaurar. Restaurar um deploy não restaura banco, e-mails, configurações externas ou Kiwify.
6. Quando autorizado, criar tag anotada MARCO-SITE-01 no SHA completo, conferir git show e publicar apenas essa tag com git push origin refs/tags/MARCO-SITE-01. Criação local também aguarda aprovação.

Localhost da prévia continua respondendo 200 em http://localhost:4186/. Alteração desta missão limitada à documentação nesta worktree.

## Consolidação autorizada em 16/12/2026
Tag anotada MARCO-SITE-01 publicada e resolução remota conferida em 53aaea26b2b2623184315a32eb7db19556d68076. Main preservada. Backup independente em C:/Users/Ednei/REROUTE-BACKUPS/MARCO-SITE-01-20261216, 3591 arquivos, seis worktrees, manifesto SHA-256 e repository.bundle validado. Recuperação detalhada em RECUPERACAO.md no backup. Manifesto SHA256 BEE2B515A36E44E041B29529B59A63A738BD6DD4E72B6630FB953591074E1B82. Segredos e arquivos ignorados excluídos. Restauração funcional completa não executada. Sem deploy. Esta anotação foi acrescentada após o snapshot e copiada separadamente para fechamento-documental no backup.
