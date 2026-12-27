'use strict';
/* Homologação LOCAL do modo lançamento (clique real nos botões → Google Play).
 * Gera uma CÓPIA de dist/lancamento FORA do repositório, com o modo "launch" aplicado (destinos + textos de lançamento),
 * lida do mesmo config/commercial-config.json. NÃO altera config, dist/ nem o repositório: o build e a produção
 * continuam em prelaunch. Servir com o servidor de preview usando a variável PREVIEW_OVERLAY (ver
 * D:\REROUTE\Site\iniciar-preview-lancamento.cmd). Uso: node scripts/preview-launch-overlay.js [pastaDeSaida]
 */
const fs = require('fs');
const path = require('path');
const { applyCommercial } = require('./lancamento-commercial');

const rootDir = path.join(__dirname, '..');
const src = path.join(rootDir, 'dist', 'lancamento');
const out = path.resolve(process.argv[2] || 'E:/CLAUDE/TEMP/preview-launch/lancamento');
const rel = path.relative(rootDir, out);
if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error('A saída do preview de lançamento deve ficar FORA do repositório.');
if (!fs.existsSync(src)) throw new Error('rode npm run build antes');

const cfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'config/commercial-config.json'), 'utf8'));
if (!/^https:\/\/play\.google\.com\//.test(cfg.stores?.android || '')) throw new Error('config/commercial-config.json sem URL da Google Play');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const errors = [];
const res = applyCommercial({ rootDir, outDir: out, errors, configOverride: { ...cfg, mode: 'launch' } });
if (errors.length) throw new Error('copy de lançamento:\n' + errors.join('\n'));

const BADGE = '<div style="position:fixed;left:8px;top:8px;z-index:2147483647;pointer-events:none;background:#7c2d12;color:#fff;font:600 11px/1.3 system-ui,sans-serif;padding:4px 8px;border-radius:999px;opacity:.92">PREVIEW LOCAL · modo lançamento simulado · destinos reais na Google Play</div>';
let pages = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) { const h = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, h.includes('</body>') ? h.replace('</body>', () => BADGE + '</body>') : h); pages++; }
  }
})(out);
console.log(`Preview de lançamento (local): ${JSON.stringify(res)} · ${pages} páginas · ${out}`);
console.log(`Destino Android: ${cfg.stores.android}`);
