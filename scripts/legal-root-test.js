'use strict';
// Teste da publicação isolada das páginas jurídicas na raiz (config/legal-root-publication.json) e dos textos jurídicos.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { emitLegalRoot, readConfig } = require('./lancamento-legal-root');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
assert.ok(fs.existsSync(path.join(distDir, 'lancamento/excluir-conta.html')), 'rode npm run build antes');

// 1) Desligado por padrão: não emite nada
const cfg = readConfig(rootDir);
const off = emitLegalRoot({ rootDir, distDir, config: { enabled: false, textsApproved: false } });
assert.equal(off.skipped, true);
if (!cfg.enabled) {
  for (const f of ['privacidade.html']) assert.ok(!fs.existsSync(path.join(distDir, f)), `${f} não pode existir na raiz enquanto desligado`);
}

// 2) Ligado, mas textos não aprovados: erro explícito (não publica marca de homologação)
const errs = [];
emitLegalRoot({ rootDir, distDir, errors: errs, config: { enabled: true, textsApproved: false }, targetDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lr-')) });
// Páginas que ainda tiverem a marca de homologação não podem ir para a raiz; páginas já definitivas não geram erro.
assert.ok(errs.every((e) => /homologação/.test(e)), 'erro inesperado ao emitir sem aprovação: ' + errs.join(' | '));
const withDraft = ['politica-de-privacidade.html', 'termos-de-uso.html', 'aviso-legal.html', 'politica-de-cookies.html', 'excluir-conta.html'].filter((f) => /data-legal-draft/.test(fs.readFileSync(path.join(distDir, 'lancamento', f), 'utf8')));
assert.equal(errs.length, withDraft.length, 'cada página com marca de homologação deve gerar erro');

// 3) Ligado e aprovado (em diretório temporário; dist real não é tocado)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-'));
const homeBefore = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const e2 = [];
const res = emitLegalRoot({ rootDir, distDir, errors: e2, config: { enabled: true, textsApproved: true }, targetDir: tmp });
assert.deepEqual(e2, []);
const urls = res.emitted.map((e) => e.url).sort();
assert.deepEqual(urls, ['/aviso-legal', '/excluir-conta', '/politica-de-cookies', '/politica-de-privacidade', '/privacidade', '/termos-de-uso']);
assert.ok(!fs.existsSync(path.join(tmp, 'index.html')), 'Home não pode ser emitida');
assert.equal(fs.readFileSync(path.join(distDir, 'index.html'), 'utf8'), homeBefore, 'Home oficial inalterada');
for (const f of fs.readdirSync(tmp)) {
  const h = fs.readFileSync(path.join(tmp, f), 'utf8');
  assert.ok(!/data-legal-draft/.test(h), `${f}: marca de homologação removida`);
  assert.ok(!/(?:href|src)="\/lancamento\/(?:politica-de-privacidade|termos-de-uso|aviso-legal|politica-de-cookies|excluir-conta)/.test(h), `${f}: links jurídicos apontam para a raiz`);
  assert.ok(!/href="\/lancamento\/"/.test(h), `${f}: "Voltar" aponta para a Home da raiz`);
}
const priv = fs.readFileSync(path.join(tmp, 'privacidade.html'), 'utf8');
assert.equal(priv, fs.readFileSync(path.join(tmp, 'politica-de-privacidade.html'), 'utf8'), '/privacidade e /politica-de-privacidade têm o mesmo conteúdo');
assert.match(priv, /rel="canonical" href="https:\/\/www\.reroute\.com\.br\/privacidade"/);
assert.match(priv, /id="cookies-e-meta-pixel"/, 'âncora usada pelo banner de cookies');
assert.match(priv, /id="exclusao-de-conta"/);
assert.match(fs.readFileSync(path.join(tmp, 'excluir-conta.html'), 'utf8'), /rel="canonical" href="https:\/\/www\.reroute\.com\.br\/excluir-conta"/);
assert.match(fs.readFileSync(path.join(tmp, 'excluir-conta.html'), 'utf8'), /mailto:contato@reroute\.com\.br/, 'exclusão tem canal real (e-mail)');

// 4) Conteúdo jurídico: nada que o produto/backend não sustente
const text = (f) => fs.readFileSync(path.join(distDir, 'lancamento', f), 'utf8').replace(/<[^>]+>/g, ' ');
for (const f of ['politica-de-privacidade.html', 'termos-de-uso.html', 'aviso-legal.html', 'politica-de-cookies.html', 'excluir-conta.html']) {
  const t = text(f);
  assert.ok(!/inteligência artificial/i.test(t), `${f}: não afirma IA`);
  assert.ok(!/lista de espera/i.test(t), `${f}: sem "lista de espera"`);
  assert.ok(!/19,90|99,00/.test(t), `${f}: sem preços divergentes`);
  // Prazo único proposto (15 dias corridos) depende de aprovação do dono/jurídico; qualquer outro prazo é recusado.
  assert.ok(!/em até (?!15 dias corridos)\d+ dias|em \d+ dias úteis|prazo de \d+/i.test(t), `${f}: não inventa prazos`);
  assert.ok(!/(?<!não )garantimos (resultado|emagrecimento)/i.test(t), `${f}: sem garantia de resultado`);
}
assert.match(text('termos-de-uso.html'), /72 horas/);
assert.match(text('termos-de-uso.html'), /Google Play/);
assert.match(text('aviso-legal.html'), /não substitui/i);

// 5) E-mail de boas-vindas sem lista de espera / reserva
const { renderWelcomeEmail } = require('../src/emails/templates/welcome-email');
const mail = renderWelcomeEmail({ firstName: 'Ana' });
const all = mail.subject + mail.preheader + mail.html + mail.text;
assert.ok(!/lista de espera|lugar (est[áa]|na lista)|convidad|beta fechado|vaga na lista/i.test(all), 'e-mail sem promessa de lista/vaga/convite');
assert.match(mail.text, /ainda não está disponível/);
console.log('legal-root-test: OK');
