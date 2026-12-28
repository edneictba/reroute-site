/*
 * Gera dist/lancamento/ — a versão de lançamento do site, publicada em
 * https://www.reroute.com.br/lancamento/ sem tocar na home oficial.
 *
 * Entrada : dist/ (saída do build oficial) + site-novo/ (fontes da versão nova, mesmo caminho relativo da raiz).
 * Saída   : dist/lancamento/ com todos os caminhos absolutos reescritos para /lancamento/...
 * Regras  : só prefixa caminhos que existem dentro do pacote novo; /api/* e arquivos grandes
 *           (vídeos) continuam apontando para a raiz oficial. Nunca altera arquivos fora de dist/lancamento/.
 * Execução: chamado ao final de scripts/build.js (ou `node scripts/build-lancamento.js`).
 */
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const overlayDir = path.join(rootDir, 'site-novo');
const outDir = path.join(distDir, 'lancamento');
const BASE = '/lancamento';
const SITE = 'https://www.reroute.com.br';
const MAX_COPY_BYTES = 8 * 1024 * 1024; // arquivos maiores continuam servidos pela raiz oficial
const SHARED_DIRS = ['calculadoras', 'assets', 'src', 'caneta', 'ebook', 'ebooks', 'historia', 'app', 'para-quem', 'por-que-existe'];
const SKIP_TRANSFORM = new Set(['i18n-site-dict.js']);

const stripPrefix = "/^\\/lancamento(?=\\/|$)/";
const patches = [
  {
    file: "src/scripts/site-nav.js",
    from: "\`/calculadoras${language",
    to: "\`/lancamento/calculadoras${language",
    count: 1 // o link do menu era reescrito em runtime para a raiz (404)
  },
  {
    file: "calculadoras/modules/template.mjs",
    from: "\`/calculadoras${kind",
    to: "\`/lancamento/calculadoras${kind",
    count: 1 // link "Todas as calculadoras" / troca de idioma montados em template literal
  },
  {
    file: "calculadoras/modules/template.mjs",
    from: "src=\"/calculadoras/assets/",
    to: "src=\"/lancamento/calculadoras/assets/",
    count: 1
  },
  {
    file: "calculadoras/modules/template.mjs",
    from: "reroute.com.br/calculadoras${kind",
    to: "reroute.com.br/lancamento/calculadoras${kind",
    count: 1
  },
  {
    file: 'src/scripts/script.js',
    from: ", source: form.dataset.source || 'site' }",
    to: ' }',
    count: 1 // a API de produção só aceita name, email, whatsapp e turnstileToken
  },
  {
    file: 'src/scripts/i18n.js',
    from: 'location.pathname',
    to: `(location.pathname.replace(${stripPrefix}, '') || '/')`,
    count: 2
  },
  {
    file: 'src/scripts/i18n.js',
    from: "'assets/images/cadastro-reroute-primeiros-acessos",
    to: "'/lancamento/assets/images/cadastro-reroute-primeiros-acessos",
    count: 3 // caminhos relativos ao documento quebrariam em /lancamento (sem barra final)
  },
  {
    file: 'src/scripts/i18n-site.js',
    from: 'location.pathname',
    to: `(location.pathname.replace(${stripPrefix}, '') || '/')`,
    count: 2
  },
  {
    file: 'src/scripts/site-nav.js',
    from: "location.pathname.replace(/\\/index\\.html$/, '')",
    to: `location.pathname.replace(${stripPrefix}, '').replace(/\\/index\\.html$/, '')`,
    count: 1
  },
  {
    file: 'src/scripts/site-nav.js',
    from: "u.pathname.replace(/\\/+$/, '')",
    to: `u.pathname.replace(${stripPrefix}, '').replace(/\\/+$/, '')`,
    count: 1
  }
];
// Arquivos cujos literais '/caneta', '/app'... são comparações de caminho (não URLs): não passam pela regex genérica.
const PATH_LOGIC_FILES = new Set(['src/scripts/site-nav.js', 'caneta/commercial-analytics.js']);

const rel = (p) => path.relative(outDir, p).split(path.sep).join('/');
const errors = [];

function copyTree(src, dst, { limit = false, log = [] } = {}) {
  if (!fs.existsSync(src)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    if (path.resolve(src) === outDir) return;
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) copyTree(path.join(src, name), path.join(dst, name), { limit, log });
    return;
  }
  if (limit && st.size > MAX_COPY_BYTES) {
    log.push(`${path.relative(distDir, src).split(path.sep).join('/')} (${(st.size / 1048576).toFixed(1)} MB)`);
    return;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function listFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, out); else out.push(p);
  }
  return out;
}

function resolves(urlPath) {
  const isDirRef = urlPath.split(/[?#]/)[0].endsWith('/');
  const clean = urlPath.split(/[?#]/)[0].replace(/^\/+/, '').replace(/\/+$/, '');
  if (!clean) return false;
  const abs = path.join(outDir, clean);
  if (fs.existsSync(abs)) {
    const st = fs.statSync(abs);
    // referência terminada em "/" (prefixo de caminho montado em JS) basta que a pasta exista
    return st.isFile() || fs.existsSync(path.join(abs, 'index.html')) || (isDirRef && st.isDirectory());
  }
  return fs.existsSync(`${abs}.html`);
}

function prefixPath(p, { allowIndexHtml }) {
  // p começa com "/" (ex.: "/assets/x.png?v=1#a")
  const clean = p.split(/[?#]/)[0];
  if (clean === '/' || clean === '') return p;
  if (!allowIndexHtml && /^\/index\.html$/.test(clean)) return p;
  if (clean.startsWith(`${BASE}/`) || clean === BASE) return p;
  return resolves(clean) ? BASE + p : p;
}

function transformText(text, ext, file) {
  const allowIndexHtml = ext === '.html';
  // 1) URLs entre aspas/parênteses começando com "/"
  text = text.replace(/(["'`(])(\/(?!\/)[^"'`)\s<>]*)/g, (m, q, p) => q + prefixPath(p, { allowIndexHtml }));
  if (ext === '.html') {
    // 1b) URLs relativas (ex.: "assets/x.png", "index.html", "../app/"): viram absolutas em /lancamento
    //     porque /lancamento (sem barra final, trailingSlash=false) mudaria a base dos relativos.
    const dir = path.posix.dirname(file) === '.' ? '' : path.posix.dirname(file);
    text = text.replace(/(\b(?:href|src|poster|data-src)=)(["'])([^"'#?][^"']*)\2/g, (m, a, q, v) => {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(v)) return m;
      const joined = path.posix.normalize(path.posix.join('/', dir, v));
      const clean = joined.split(/[?#]/)[0];
      const target = clean === '/index.html' ? '/' : clean;
      if (target !== '/' && !resolves(clean)) {
        // não existe no pacote novo: se existir na raiz oficial, aponta para lá de forma absoluta
        return fs.existsSync(path.join(distDir, clean.replace(/^\/+/, ''))) ? a + q + joined + q : m;
      }
      const out = target === '/' ? BASE + '/' + joined.slice(clean.length) : BASE + joined;
      return a + q + out + q;
    });
    // 2) href para a raiz ("/", "/#x", "/?x")
    text = text.replace(/(\bhref=)(["'])\/(?=["'#?])/g, `$1$2${BASE}/`);
    // 3) srcset / imagesrcset: lista "url descritor, url descritor"
    text = text.replace(/(\b(?:image)?srcset=)(["'])([^"']*)\2/g, (m, a, q, list) => {
      const fixed = list.split(',').map((item) => {
        const t = item.trim();
        if (!t.startsWith('/')) return item;
        const [u, ...rest] = t.split(/\s+/);
        return ` ${[prefixPath(u, { allowIndexHtml: true }), ...rest].join(' ')}`;
      }).join(',').trim();
      return `${a}${q}${fixed}${q}`;
    });
    // 4) URLs absolutas do domínio oficial que existem no pacote novo (canonical, og:url, og:image, JSON-LD)
    text = text.replace(/https:\/\/www\.reroute\.com\.br(\/[^"'\s<>)]*)?/g, (m, p) => {
      if (!p || p === '/') return `${SITE}${BASE}/`;
      return resolves(p) ? `${SITE}${BASE}${p}` : m;
    });
  }
  return text;
}

// Versionamento por conteúdo: CSS/JS referenciados pelo HTML ganham ?v=<hash do arquivo final>.
// Motivo: o edge/navegador guarda CSS e JS por até 4 h (max-age=14400) e os arquivos têm URL fixa;
// um HTML novo (max-age=0) podia combinar com CSS/JS antigos em cache. Com hash, qualquer mudança
// no arquivo muda a URL. Substitui os ?v= manuais (que nunca mudavam). runtime-config.js fica de fora
// (tem regra própria de cache no vercel.json).
function versionAssets() {
  const crypto = require('crypto');
  const cache = new Map();
  const hashOf = (urlPath) => {
    if (cache.has(urlPath)) return cache.get(urlPath);
    const abs = path.join(outDir, urlPath.slice(BASE.length + 1));
    const h = fs.existsSync(abs) && fs.statSync(abs).isFile()
      ? crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex').slice(0, 10)
      : null;
    cache.set(urlPath, h);
    return h;
  };
  let changed = 0;
  const re = new RegExp('(\\b(?:href|src)=)(["\'])(' + BASE + '/[^"\'?#]+\\.(?:css|js))(?:\\?[^"\'#]*)?\\2', 'g');
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html') continue;
    const before = fs.readFileSync(file, 'utf8');
    const after = before.replace(re, (m, a, q, p) => {
      if (/\/runtime-config\.js$/.test(p)) return m;
      const h = hashOf(p);
      return h ? a + q + p + '?v=' + h + q : m;
    });
    if (after !== before) { fs.writeFileSync(file, after); changed++; }
  }
  return changed;
}

function run() {
  if (!fs.existsSync(distDir)) throw new Error('dist/ não existe: rode o build oficial antes.');
  if (!fs.existsSync(overlayDir)) throw new Error('site-novo/ não encontrado.');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // Base compartilhada (assets, scripts e estilos oficiais já gerados em dist/), sem arquivos grandes.
  const skippedBig = [];
  for (const name of SHARED_DIRS) copyTree(path.join(distDir, name), path.join(outDir, name), { limit: true, log: skippedBig });
  // Sobreposição: a versão nova prevalece.
  copyTree(overlayDir, outDir);
  // runtime-config.js sempre vem do build oficial (chave pública do Turnstile etc.).
  copyTree(path.join(distDir, 'src/scripts/runtime-config.js'), path.join(outDir, 'src/scripts/runtime-config.js'));
  // Remove páginas oficiais que não fazem parte da versão nova.
  const keepHtmlDirs = new Set(fs.readdirSync(overlayDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));
  for (const name of ['ebook', 'ebooks', 'caneta', 'historia', 'app', 'para-quem', 'por-que-existe']) {
    if (!keepHtmlDirs.has(name) && fs.existsSync(path.join(outDir, name, 'index.html'))) fs.rmSync(path.join(outDir, name, 'index.html'));
  }

  // Estrutura compartilhada das páginas jurídicas (cabeçalho, rodapé, estilos)
  require('./lancamento-legal').applyLegalShell({ outDir, overlayDir, errors });
  require('./lancamento-legal').applySiteHeader({ outDir, overlayDir, errors });
  require('./lancamento-legal').applySiteFooter({ outDir, overlayDir, errors });
  require('./lancamento-legal').applyFooterStyle({ outDir, listFiles, errors });
  require('./lancamento-legal').cleanPartials({ outDir });
  require('./lancamento-legal').applyTypography({ outDir, listFiles, errors });
  require('./lancamento-legal').applyAnalytics({ outDir, listFiles, errors });

  // Destinos e textos comerciais (config/commercial-*.json): precisa existir antes da reescrita de caminhos.
  const commercial = require('./lancamento-commercial').applyCommercial({ rootDir: path.join(__dirname, '..'), outDir, errors });
  console.log('Comercial:', JSON.stringify(commercial));

  // Patches explícitos
  for (const p of patches) {
    const target = path.join(outDir, p.file);
    if (!fs.existsSync(target)) { errors.push(`patch: arquivo ausente ${p.file}`); continue; }
    const src = fs.readFileSync(target, 'utf8');
    const found = src.split(p.from).length - 1;
    if (found !== p.count) { errors.push(`patch: ${p.file} esperava ${p.count} ocorrência(s) de "${p.from}", achou ${found}`); continue; }
    fs.writeFileSync(target, src.split(p.from).join(p.to));
  }

  // Reescrita de caminhos
  for (const file of listFiles(outDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!['.html', '.css', '.js', '.mjs', '.webmanifest'].includes(ext)) continue;
    const r = rel(file);
    if (SKIP_TRANSFORM.has(path.basename(file)) || PATH_LOGIC_FILES.has(r)) continue;
    if (r.startsWith('app/vendor/')) continue;
    const before = fs.readFileSync(file, 'utf8');
    const after = transformText(before, ext, r);
    if (after !== before) fs.writeFileSync(file, after);
  }

  // Rodapé único: as calculadoras usam o mesmo arquivo da logomarca das demais páginas (idêntico em todas as rotas).
  for (const file of listFiles(path.join(outDir, 'calculadoras'))) {
    if (!['.html', '.mjs'].includes(path.extname(file).toLowerCase())) continue;
    const text = fs.readFileSync(file, 'utf8');
    // Aceita o caminho com ou sem o prefixo /lancamento (o ambiente da Vercel entrega o arquivo sem prefixo).
    const unified = text.replace(/(?:\/lancamento)?\/calculadoras\/assets\/footer-reroute-horizontal\.png/g, `${BASE}/assets/images/footer-reroute-horizontal.png`);
    if (unified !== text) fs.writeFileSync(file, unified);
  }

  const ctaReport = require('./lancamento-cta').applyFinalCta({ outDir, listFiles, rel, errors });
  for (const c of ctaReport) console.log('CTA final:', JSON.stringify(c));

  const versioned = versionAssets();

  // Verificação: toda referência local de HTML/CSS precisa existir
  const missing = [];
  const checkRef = (from, ref) => {
    if (!ref.startsWith('/') || ref.startsWith('//')) return;
    const clean = ref.split(/[?#]/)[0];
    if (!clean || clean === '/') return;
    if (clean.startsWith(`${BASE}/`) || clean === BASE) {
      const inner = clean.slice(BASE.length) || '/';
      if (inner === '/' || resolves(inner)) return;
      missing.push(`${from} -> ${ref}`);
      return;
    }
    if (clean.startsWith('/api/')) return;
    const official = path.join(distDir, clean.replace(/^\/+/, ''));
    if (fs.existsSync(official)) return; // aponta para a raiz oficial de propósito (arquivos grandes)
    missing.push(`${from} -> ${ref}`);
  };
  for (const file of listFiles(outDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!['.html', '.css'].includes(ext)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const re = ext === '.html'
      ? /\b(?:href|src|poster|action|data-src)=["']([^"']+)["']/g
      : /url\(\s*["']?([^"')]+)["']?\s*\)/g;
    for (const m of text.matchAll(re)) checkRef(rel(file), m[1]);
  }
  if (missing.length) errors.push(`referências sem destino (${missing.length}):\n  ${[...new Set(missing)].slice(0, 40).join('\n  ')}`);

  const legalRoot = require('./lancamento-legal-root').emitLegalRoot({ rootDir: path.join(__dirname, '..'), distDir, errors });
  console.log(legalRoot.skipped ? 'Páginas jurídicas na raiz: desligado (config/legal-root-publication.json), nada emitido.' : `Páginas jurídicas na raiz: ${legalRoot.emitted.map((e) => e.url).join(', ')}`);

  // Calculadoras só existem dentro de /lancamento nesta etapa: não publicar a cópia da raiz.
  fs.rmSync(path.join(distDir, 'calculadoras'), { recursive: true, force: true });

  const total = listFiles(outDir).length;
  console.log(`Lancamento: ${versioned} páginas com CSS/JS versionados por hash.`);
  console.log(`Lancamento: ${total} arquivos em dist/lancamento/ (grandes mantidos na raiz: ${skippedBig.join(', ') || 'nenhum'}).`);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
    throw new Error('build-lancamento falhou');
  }
}

module.exports = { run };
if (require.main === module) run();
