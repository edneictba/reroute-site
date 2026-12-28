// Read the official component and styles at every build; never load site tracking code.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
export function buildFooter(root) {
  const source = fs.readFileSync(path.join(root, 'site-novo/src/partials/site-footer.html'), 'utf8'); // fonte única do rodapé
  const match = source.match(/<footer class="footer">[\s\S]*?<\/footer>/);
  if (!match || !match[0].includes('footer-grid')) throw new Error('Official complete footer missing');
  const html = match[0].replace(/href="\/?((?:politica-de-privacidade|termos-de-uso|aviso-legal|excluir-conta)\.html)"/g, 'href="/lancamento/$1"');
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'site-novo/src/scripts/i18n-site-dict.js'), 'utf8'), context);
  const dict = context.window.REROUTE_I18N_DICT;
  const NOTE = 'O REROUTE auxilia na organização da rotina e não substitui o acompanhamento de profissionais de saúde.';
  const footers = { pt: html };
  for (const [lang, index] of [['en', 0], ['es', 1]]) {
    footers[lang] = html.replace(/>([^<>]+)</g, (all, text) => {
      const translated = dict[text.trim()]?.[index];
      return translated ? `>${text.replace(text.trim(), translated)}<` : all;
    }).replace(/aria-label="([^"]+)"/g, (all, text) => `aria-label="${dict[text]?.[index] || text}"`);
  }
  // Aviso de saúde específico das calculadoras: fora do rodapé padrão, logo acima dele.
  footers.pt = `<p class="rr-page-notice">${NOTE}</p>\n` + footers.pt;
  for (const [lang, index] of [['en', 0], ['es', 1]]) footers[lang] = `<p class="rr-page-notice">${dict[NOTE]?.[index] || NOTE}</p>\n` + footers[lang];
  fs.writeFileSync(path.join(root, 'calculadoras/modules/official-footer.mjs'), `// Generated from the official app footer and shared dictionary.\nexport const footers = ${JSON.stringify(footers)};\n`);
  const css = fs.readFileSync(path.join(root, 'site-novo/src/styles/style.css'), 'utf8');
  function select(input) {
    let output = '', start = 0;
    while (start < input.length) {
      const open = input.indexOf('{', start); if (open < 0) break;
      let depth = 1, close = open + 1;
      while (close < input.length && depth) { if (input[close] === '{') depth++; if (input[close] === '}') depth--; close++; }
      const head = input.slice(start, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      const body = input.slice(open + 1, close - 1);
      if (head.startsWith('@media')) { const nested = select(body); if (nested) output += `${head}{${nested}}\n`; }
      else {
        const selectors = head.split(',').map(s => s.trim()).filter(s => /(?:\.footer|\.legal-links|\.cookie-preferences-link)/.test(s));
        if (selectors.length) output += `${selectors.join(',')}{${body}}\n`;
      }
      start = close;
    }
    return output;
  }
  const reset = '.footer{display:block;width:100%;margin:0;--max:1180px;--muted:rgba(226,232,240,.82);--line:rgba(255,255,255,.12);font-size:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Inter,Arial,sans-serif}.footer .container{width:min(var(--max),calc(100% - 48px));margin-left:auto;margin-right:auto}.footer img{max-width:100%;height:auto}.footer a{color:inherit;text-decoration:none}.footer .footer-location{font-weight:900;color:var(--mint)}';
  fs.writeFileSync(path.join(root, 'calculadoras/official-footer.css'), `/* Generated from official shared stylesheet; footer rules only. */\n${reset}\n${select(css)}\n.footer-dialog{max-width:min(560px,calc(100% - 32px));padding:28px;color:#fff;background:#07111f;border:1px solid #29404d;border-radius:24px}.footer-dialog::backdrop{background:#000a}.footer-dialog button{min-height:44px;padding:10px 24px;border:1px solid #73ddc96b;border-radius:99px;color:#fff;background:linear-gradient(110deg,#147cdb,#128c68);cursor:pointer}\n\n${fs.readFileSync(path.join(root, 'site-novo/src/styles/rodape-aviso.css'), 'utf8')}`);
  fs.copyFileSync(path.join(root, 'site-novo/assets/images/footer-reroute-horizontal.png'), path.join(root, 'calculadoras/assets/footer-reroute-horizontal.png'));
  // Keep the exact official artwork; give standalone pages a calculator-local asset URL.
  const modulePath = path.join(root, 'calculadoras/modules/official-footer.mjs');
  fs.writeFileSync(modulePath, fs.readFileSync(modulePath, 'utf8').replaceAll('/assets/images/footer-reroute-horizontal.png', '/calculadoras/assets/footer-reroute-horizontal.png'));
}
