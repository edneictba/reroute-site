# Pendência registrada — hash CSP do JSON-LD (14/12/2026)

`node scripts/production-readiness-test.js` falha na `origin/main` (3b1f83c) com "Hash CSP do JSON-LD esta desatualizado."
- Já falhava antes da missão da barra de consentimento: `index.html` e `vercel.json` não foram alterados nela.
- JSON-LD é bloco de dados (`application/ld+json`), não script executável; o CSP não o bloqueia na prática. O risco é só o teste/verificação desatualizado.
- **Não corrigido de propósito** (fora do escopo). Corrigir em missão própria: recalcular o hash do JSON-LD de `index.html` e atualizar o `script-src` em `vercel.json` (ou ajustar o teste), com autorização.
