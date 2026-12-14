const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'caneta/caneta.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'caneta/index.html'), 'utf8');

const run = (query, consent) => {
  const calls = [], events = {}, clicks = {};
  const link = { href: '', addEventListener: (name, fn) => { clicks[name] = fn; } };
  const context = {
    URL, URLSearchParams,
    location: { search: query },
    document: { getElementById: () => link, querySelector: () => null, addEventListener: (name, fn) => { events[name] = fn; } },
    window: { REROUTE_MARKETING: { getConsent: () => ({ status: consent }) }, fbq: (...args) => calls.push(args) },
    Element: class {}
  };
  vm.runInNewContext(script, context);
  clicks.click?.();
  return { link, calls };
};

const accepted = run('?utm_source=instagram&utm_medium=paid_social&utm_campaign=caneta%20lan%C3%A7amento&utm_content=video-1&utm_term=guia&email=private%40example.com&redirect=https://evil.example', 'accepted');
const url = new URL(accepted.link.href);
assert.equal(url.origin, 'https://pay.kiwify.com.br');
assert.equal(url.pathname, '/F6MJakF');
assert.equal(url.searchParams.get('utm_campaign'), 'caneta lançamento');
assert.equal(url.searchParams.size, 5);
assert.equal(url.searchParams.has('email'), false);
assert.equal(url.searchParams.has('redirect'), false);
assert.deepEqual(accepted.calls, []); // Commercial events are owned by the shared adapter.
assert(accepted.calls.every(args => args[0] === 'trackCustom'));
assert.equal(run('', 'rejected').calls.length, 0);
assert.equal(run('', undefined).calls.length, 0);
assert.equal(run('?utm_source=private%40example.com&utm_medium=%0Aunsafe&utm_campaign=' + 'x'.repeat(161), 'rejected').link.href, 'https://pay.kiwify.com.br/F6MJakF');
assert.equal((html.match(/<details>/g) || []).length, 3);
assert.equal((html.match(/id="checkout"/g) || []).length, 1);
assert(html.includes('href="https://www.reroute.com.br/ebook"'));
assert(!/<form\b/.test(html));
assert(!/\bautoplay\b/.test(html));
assert(html.includes('preload="metadata"'));
assert(html.includes('/src/scripts/meta-pixel-consent.js'));
assert(html.includes('/caneta/commercial-analytics.js'));
assert(!html.includes('/src/scripts/analytics.js')); // One consent-gated commercial collector.
console.log('Caneta: UTMs seguras, checkout fixo, consentimento, eventos comerciais sem Lead/Purchase e estrutura PASS.');
