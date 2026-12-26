/* Aplica a configuração comercial central (config/commercial-config.json) ao /lancamento:
 *  - gera src/scripts/commercial-config.js (lido por commercial-links.js em tempo de execução);
 *  - se mode=launch COM ao menos uma loja válida, aplica os textos de lançamento (config/commercial-copy-launch.json).
 * No pré-lançamento (padrão) nenhum texto muda. Sem links fictícios: lojas só aceitam Google Play / App Store. */
const fs = require('fs');
const path = require('path');

// Espaços do texto de origem casam com espaço comum ou NBSP (o HTML do site usa &nbsp; em alguns pontos).
const flexRegex = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[ \u00a0]'), 'g');
const STORE_RE = { android: /^https:\/\/play\.google\.com\//i, ios: /^https:\/\/apps\.apple\.com\//i };

function readConfig(rootDir, override) {
  const config = override || JSON.parse(fs.readFileSync(path.join(rootDir, 'config/commercial-config.json'), 'utf8'));
  const stores = {};
  for (const name of ['android', 'ios']) {
    const url = String(config.stores?.[name] || '').trim();
    stores[name] = STORE_RE[name].test(url) ? url : '';
    if (url && !stores[name]) throw new Error(`commercial-config: URL de loja inválida para ${name} (somente a loja oficial é aceita)`);
  }
  const requested = config.mode === 'launch' ? 'launch' : 'prelaunch';
  const active = requested === 'launch' && Boolean(stores.android || stores.ios);
  return { mode: requested, stores, desktop: ['auto', 'chooser', 'direct'].includes(config.desktop) ? config.desktop : 'auto', active };
}

function applyCommercial({ rootDir, outDir, errors, configOverride }) {
  const cfg = readConfig(rootDir, configOverride);
  const publicConfig = { mode: cfg.mode, stores: cfg.stores, desktop: cfg.desktop };
  fs.writeFileSync(path.join(outDir, 'src/scripts/commercial-config.js'), `window.REROUTE_COMMERCIAL_CONFIG=${JSON.stringify(publicConfig)};\n`);
  if (!cfg.active) return { mode: cfg.mode, active: false, replaced: 0 };

  const deck = JSON.parse(fs.readFileSync(path.join(rootDir, 'config/commercial-copy-launch.json'), 'utf8'));
  let replaced = 0;
  const read = (file) => (fs.existsSync(path.join(outDir, file)) ? fs.readFileSync(path.join(outDir, file), 'utf8') : null);
  const write = (file, text) => fs.writeFileSync(path.join(outDir, file), text);
  for (const item of deck.replace || []) {
    const src = read(item.file);
    if (src === null) { errors.push(`commercial-copy: arquivo ausente ${item.file}`); continue; }
    if (!flexRegex(item.from).test(src)) { errors.push(`commercial-copy: texto não encontrado em ${item.file}: "${item.from.slice(0, 60)}"`); continue; }
    write(item.file, src.replace(flexRegex(item.from), () => item.to));
    replaced++;
  }
  // chaves do i18n.js por idioma (blocos pt/es/en)
  const i18nFile = 'src/scripts/i18n.js';
  let i18n = read(i18nFile);
  if (i18n !== null) {
    const blocks = { pt: [/\n  pt: \{/, /\n  es: \{/], es: [/\n  es: \{/, /\n  en: \{/], en: [/\n  en: \{/, /\nconst textBindings/] };
    for (const [key, values] of Object.entries(deck.i18nKeys || {})) {
      for (const lang of ['pt', 'es', 'en']) {
        const [startRe, endRe] = blocks[lang];
        const start = i18n.search(startRe);
        const end = i18n.slice(start + 1).search(endRe) + start + 1;
        const block = i18n.slice(start, end);
        const keyRe = new RegExp(`('${key.replace('.', '\\.')}':\\s*)'(?:[^'\\\\]|\\\\.)*'`);
        if (!keyRe.test(block)) { errors.push(`commercial-copy: chave ${key} ausente em ${lang}`); continue; }
        const next = block.replace(keyRe, (_, head) => `${head}'${String(values[lang]).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
        i18n = i18n.slice(0, start) + next + i18n.slice(end);
        replaced++;
      }
    }
    write(i18nFile, i18n);
  }
  // dicionário PT→EN/ES para os textos novos
  const dictFile = 'src/scripts/i18n-site-dict.js';
  const dict = read(dictFile);
  if (dict !== null && deck.dict) {
    const entries = Object.entries(deck.dict).map(([pt, [en, es]]) => `${JSON.stringify(pt)}:${JSON.stringify([en, es])}`).join(',');
    write(dictFile, dict.replace('window.REROUTE_I18N_DICT={', `window.REROUTE_I18N_DICT={${entries},`));
  }
  return { mode: cfg.mode, active: true, replaced };
}

module.exports = { applyCommercial, readConfig, flexRegex };
