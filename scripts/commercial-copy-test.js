/* Testa a configuração comercial central e os textos de lançamento SEM ativar nada:
 * o modo launch é simulado em uma cópia temporária com URLs de teste (nunca vão para o dist nem para o repositório). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { applyCommercial, readConfig, flexRegex } = require('./lancamento-commercial');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist', 'lancamento');
assert.ok(fs.existsSync(dist), 'rode npm run build antes');

// 1) Configuração real do repositório: pré-lançamento (URL oficial da Play pré-configurada, sem App Store, sem links fictícios).
const real = readConfig(root);
assert.equal(real.mode, 'launch');
assert.equal(real.stores.android, 'https://play.google.com/store/apps/details?id=br.com.reroute.app');
assert.equal(real.stores.ios, '');
assert.equal(real.active, true, 'modo lançamento autorizado ativo');
assert.match(fs.readFileSync(path.join(dist, 'src/scripts/commercial-config.js'), 'utf8'), /"mode":"launch","stores":\{"android":"https:\/\/play\.google\.com\/store\/apps\/details\?id=br\.com\.reroute\.app","ios":""\}/);

// 2) Validação: só lojas oficiais.
assert.throws(() => readConfig(root, { mode: 'launch', stores: { android: 'https://exemplo.com/falso' } }), /inválida/);
assert.throws(() => readConfig(root, { mode: 'launch', stores: { ios: 'http://apps.apple.com/x' } }), /inválida/);
assert.equal(readConfig(root, { mode: 'launch', stores: {} }).active, false, 'launch sem loja continua pré-lançamento');

// 3) Deck de textos em sincronia com o site atual (todo "from" existe no dist) e aplicação em cópia temporária.
const deck = JSON.parse(fs.readFileSync(path.join(root, 'config/commercial-copy-launch.json'), 'utf8'));
for (const item of deck.replace) assert.ok(flexRegex(item.from).test(fs.readFileSync(path.join(root, 'site-novo', item.file), 'utf8')), `texto ausente em ${item.file}: ${item.from.slice(0, 50)}`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-commercial-'));
try {
  for (const f of ['index.html', 'app/index.html', 'src/scripts/i18n.js', 'src/scripts/i18n-site-dict.js', 'src/scripts/commercial-offers.js']) {
    fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
    fs.copyFileSync(path.join(root, 'site-novo', f), path.join(tmp, f));
  }
  fs.mkdirSync(path.join(tmp, 'src/scripts'), { recursive: true });
  const errors = [];
  const result = applyCommercial({ rootDir: root, outDir: tmp, errors, configOverride: { mode: 'launch', stores: { android: 'https://play.google.com/store/apps/details?id=teste.somente.no.teste' } } });
  assert.deepEqual(errors, []);
  assert.equal(result.active, true);
  const home = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');
  assert.ok(!home.includes('Receba o link para download') && !home.includes('receba no seu e'), 'home sem exigência de e-mail para baixar');
  assert.ok(home.includes('É opcional e não precisa preencher para baixar.'));
  assert.ok(home.includes('Quer receber novidades do REROUTE?'));
  assert.ok(home.includes('Quero receber novidades'));
  const i18n = fs.readFileSync(path.join(tmp, 'src/scripts/i18n.js'), 'utf8');
  for (const [key, v] of Object.entries(deck.i18nKeys)) for (const lang of ['pt', 'es', 'en']) assert.ok(i18n.includes(String(v[lang]).replace(/'/g, "\\'")), `i18n ${key}/${lang}`);
  assert.ok(!/Receba o link|Recibe el enlace|get the link/i.test(i18n.match(/form\.conversionText':[^\n]*/g).join('')), 'conversionText sem link por e-mail');
  assert.ok(!fs.readFileSync(path.join(tmp, 'src/scripts/commercial-offers.js'), 'utf8').includes('Em breve'));
  assert.ok(fs.readFileSync(path.join(tmp, 'src/scripts/i18n-site-dict.js'), 'utf8').includes('"Disponível no app"'));
  assert.match(fs.readFileSync(path.join(tmp, 'src/scripts/commercial-config.js'), 'utf8'), /"mode":"launch"/);
  // JS gerado continua válido
  new Function(fs.readFileSync(path.join(tmp, 'src/scripts/i18n.js'), 'utf8').replace(/^const /m, 'var '));
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// 4) Nada de loja fictícia em lugar nenhum do código publicado.
const links = fs.readFileSync(path.join(root, 'site-novo/src/scripts/commercial-links.js'), 'utf8');
assert.ok(!/https:\/\/(play\.google\.com\/store\/apps\/details\?id=[a-z]|apps\.apple\.com\/[a-z]{2}\/app\/[a-z])/i.test(links.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'sem URL de loja fictícia');
console.log('Comercial: configuração central, deck de lançamento e fallback de pré-lançamento — PASS');
