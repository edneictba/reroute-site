// Reuse the official pure component generator; do not load tracking/storage scripts.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
export function buildCalculatorCta(root) {
  const file = path.join(root, 'scripts/lancamento-cta.js');
  const context = { module: { exports: {} }, require: createRequire(file) };
  vm.runInNewContext(fs.readFileSync(file, 'utf8') + '\nmodule.exports.calculatorBand = bandHtml; module.exports.calculatorCss = CSS; module.exports.calculatorButton = BUTTON;', context);
  const dictionary = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'site-novo/src/scripts/i18n-site-dict.js'), 'utf8'), dictionary);
  const dict = dictionary.window.REROUTE_I18N_DICT;
  const html = context.module.exports.calculatorBand('calculadoras');
  if (!html.includes('href="/lancamento/app#planos"')) throw new Error('Review official prelaunch CTA destination.');
  const bands = { pt: html };
  for (const [lang, index] of [['en', 0], ['es', 1]]) {
    bands[lang] = html.replace(/>([^<>]+)</g, (all, text) => {
      const translated = text.trim() === context.module.exports.calculatorButton.pt ? context.module.exports.calculatorButton[lang] : dict[text.trim()]?.[index];
      return translated ? `>${text.replace(text.trim(), translated)}<` : all;
    });
  }
  fs.writeFileSync(path.join(root, 'calculadoras/modules/official-cta.mjs'), `// Generated from scripts/lancamento-cta.js and the official dictionary.\nexport const bands = ${JSON.stringify(bands)};\n`);
  fs.writeFileSync(path.join(root, 'calculadoras/official-cta.css'), fs.readFileSync(path.join(root, 'site-novo/src/styles/cta-comercial.css'), 'utf8') + '\n' + context.module.exports.calculatorCss);
}

