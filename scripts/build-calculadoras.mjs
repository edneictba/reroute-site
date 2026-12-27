import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildFooter } from './calculadoras-footer.mjs';
import { buildCalculatorCta } from './calculadoras-cta.mjs';
import { officialHeader, headerStyles, headerScripts, headerBootstrap } from './calculadoras-header.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'calculadoras');
fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
buildFooter(root);
buildCalculatorCta(root);
const { content, metadata, canonical, breadcrumbs } = await import('../calculadoras/modules/template.mjs');
const config = JSON.parse(fs.readFileSync(path.join(dir, 'commercial.json'), 'utf8'));
if (config.downloadEnabled !== false) throw new Error('Ativacao comercial nao autorizada neste build.');
fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
fs.copyFileSync(path.join(root, 'assets/images/logo-reroute-neon.png'), path.join(dir, 'assets/logo-reroute-neon.png'));
const artwork = [
  [path.join(root, 'assets/ebook/proteina.webp'), 'proteina-oficial.webp'],
  [fs.existsSync('E:/REROUTE/MOBILE-COMERCIAL/assets/hidratacao-neon.png') ? 'E:/REROUTE/MOBILE-COMERCIAL/assets/hidratacao-neon.png' : path.join(root, 'calculadoras/assets/hidratacao-oficial.png'), 'hidratacao-oficial.png'],
  [path.join(root, 'assets/ebook/perfil.webp'), 'perfil-oficial.webp'],
  [path.join(root, 'site-novo/assets/images/site-navigation-bg.svg'), 'site-navigation-bg.svg']
];
const artworkProof = artwork.map(([source, name]) => {
  const target = path.join(dir, 'assets', name);
  fs.copyFileSync(source, target);
  const input = fs.readFileSync(source), output = fs.readFileSync(target);
  if (!input.equals(output)) throw new Error('Arte oficial alterada.');
  return { source, output: `calculadoras/assets/${name}`, bytes: output.length,
    sha256: crypto.createHash('sha256').update(output).digest('hex'), identicalBytes: true };
});
fs.mkdirSync(path.join(root, 'docs/calculadoras/evidencias/complemento'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/calculadoras/evidencias/complemento/artes-oficiais.json'), `${JSON.stringify(artworkProof, null, 2)}\n`);
for (const kind of ['hub', 'proteina', 'agua', 'imc']) {
  const meta = metadata(kind), url = canonical(kind);
  const json = JSON.stringify(breadcrumbs(kind)).replaceAll('<', '\\u003c');
  const hash = crypto.createHash('sha256').update(json).digest('base64');
  const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-${hash}'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"><title>${meta.title}</title><meta name="description" content="${escape(meta.description)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="REROUTE"><meta property="og:title" content="${meta.title}"><meta property="og:description" content="${escape(meta.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="https://www.reroute.com.br/assets/images/logo-reroute-neon.png"><meta property="og:locale" content="pt_BR"><script src="${headerBootstrap}"></script>${headerStyles.map((href) => `<link rel="stylesheet" href="${href}">`).join('')}<link rel="stylesheet" href="/calculadoras/style.css"><link rel="stylesheet" href="/calculadoras/official-finish.css"><link rel="stylesheet" href="/calculadoras/official-footer.css"><link rel="stylesheet" href="/calculadoras/official-cta.css"><script type="application/ld+json">${json}</script>${headerScripts.map((src) => `<script src="${src}" defer></script>`).join('')}<script type="module" src="/calculadoras/modules/app.mjs"></script></head><body data-kind="${kind}">${officialHeader(root)}<div id="surface" data-i18n-skip>${content(kind)}</div></body></html>\n`;
  const target = kind === 'hub' ? dir : path.join(dir, kind);
  if (!html.includes(officialHeader(root)) || html.includes('<header class="header">')) {
    throw new Error('Regressao: calculadoras devem usar exclusivamente o cabecalho oficial compartilhado.');
  }
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, 'index.html'), html);
}
console.log('Build calculadoras: 4 paginas, somente arquivos novos; sem sitemap, scripts globais ou publicacao.');

