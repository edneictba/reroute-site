/* Tradutor geral do site (PT/EN/ES): traduz textos, atributos e metadados por dicionário PT→idioma.
   Usa o idioma salvo em localStorage ('reroute-language') e reage a 'reroute:languagechange'. */
(() => {
  const dict = window.REROUTE_I18N_DICT || {};
  const idx = { en: 0, es: 1 };
  const ATTRS = ['alt', 'aria-label', 'placeholder', 'title'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE', 'CODE']);
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const nodeOrig = new WeakMap();
  const attrOrig = new WeakMap();
  const metaOrig = {};
  let lang = 'pt';
  let busy = false;

  const lookup = (pt, l) => {
    const hit = dict[pt];
    return hit && idx[l] !== undefined ? hit[idx[l]] : null;
  };

  const doText = (node, l) => {
    const parent = node.parentElement;
    if (!parent || SKIP.has(parent.tagName) || parent.closest('[data-i18n-skip]')) return;
    let orig = nodeOrig.get(node);
    const current = node.nodeValue;
    if (orig === undefined) {
      if (!norm(current)) return;
      orig = current;
      if (l === 'pt') { if (!dict[norm(current)]) return; nodeOrig.set(node, orig); return; }
      if (!dict[norm(current)]) return;
      nodeOrig.set(node, orig);
    }
    if (l === 'pt') { if (current !== orig) node.nodeValue = orig; return; }
    const t = lookup(norm(orig), l);
    if (t == null) return;
    const lead = orig.match(/^\s*/)[0];
    const trail = orig.match(/\s*$/)[0];
    const next = lead + t + trail;
    if (current !== next) node.nodeValue = next;
  };

  const doAttrs = (el, l) => {
    for (const a of ATTRS) {
      if (!el.hasAttribute || !el.hasAttribute(a)) continue;
      let store = attrOrig.get(el);
      const cur = el.getAttribute(a);
      let orig = store && store[a];
      if (orig === undefined) {
        if (!dict[norm(cur)]) continue;
        if (!store) { store = {}; attrOrig.set(el, store); }
        store[a] = orig = cur;
      }
      if (l === 'pt') { if (cur !== orig) el.setAttribute(a, orig); continue; }
      const t = lookup(norm(orig), l);
      if (t != null && cur !== t) el.setAttribute(a, t);
    }
  };

  const walk = (root, l) => {
    const base = root.nodeType === 1 || root.nodeType === 11 ? root : root.parentElement;
    if (!base) return;
    if (root.nodeType === 3) { doText(root, l); return; }
    if (root.nodeType === 1) doAttrs(root, l);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) doText(n, l);
    if (root.querySelectorAll) root.querySelectorAll('[alt],[aria-label],[placeholder],[title]').forEach((el) => doAttrs(el, l));
  };

  const metaSelectors = [
    ['meta[name="description"]', 'content'], ['meta[property="og:title"]', 'content'], ['meta[property="og:description"]', 'content'],
    ['meta[name="twitter:title"]', 'content'], ['meta[name="twitter:description"]', 'content'], ['meta[property="og:image:alt"]', 'content']
  ];
  const doMeta = (l) => {
    const home = location.pathname === '/' || location.pathname === '/index.html';
    if (!home) {
      if (metaOrig.title === undefined) metaOrig.title = document.title;
      const t = l === 'pt' ? metaOrig.title : (lookup(norm(metaOrig.title), l) || metaOrig.title);
      document.title = t;
    }
    metaSelectors.forEach(([sel, attr], i) => {
      const el = document.querySelector(sel);
      if (!el) return;
      if (metaOrig[i] === undefined) metaOrig[i] = el.getAttribute(attr);
      if (home && /description|og:title|twitter:title/.test(sel)) return; // Home: tratada por i18n.js
      const orig = metaOrig[i];
      const t = l === 'pt' ? orig : (lookup(norm(orig), l) || orig);
      el.setAttribute(attr, t);
    });
  };

  const doLangOnly = (l) => {
    document.querySelectorAll('[data-show-lang]').forEach((el) => {
      el.hidden = !el.dataset.showLang.split(',').includes(l);
    });
    // Âncora que aponta para um bloco de outro idioma (ex.: #exclusao-de-conta): vai para o equivalente `<idioma>-<id>`.
    const hash = decodeURIComponent((location.hash || '').slice(1));
    if (hash) {
      const target = document.getElementById(hash);
      if (target && target.closest('[data-show-lang][hidden]')) {
        const alt = document.getElementById(l + '-' + hash);
        if (alt) alt.scrollIntoView();
      }
    }
  };

  const syncTracks = (l) => {
    const code = String(l || 'pt').slice(0, 2);
    document.querySelectorAll('video').forEach((v) => {
      Array.from(v.textTracks || []).forEach((t) => {
        const on = code !== 'pt' && String(t.language || '').slice(0, 2) === code;
        const want = on ? 'showing' : 'disabled';
        if (t.mode !== want) t.mode = want;
      });
    });
  };

  const apply = (l) => {
    lang = l || (window.rerouteI18n && window.rerouteI18n.getLanguage()) || 'pt';
    busy = true;
    try { walk(document.body, lang); doMeta(lang); doLangOnly(lang); syncTracks(lang); } finally { busy = false; }
  };

  let queued = false;
  const observer = new MutationObserver((muts) => {
    if (busy || lang === 'pt' && !muts.length) return;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      busy = true;
      try { muts.forEach((m) => m.addedNodes.forEach((n) => walk(n, lang))); } finally { busy = false; }
    });
  });

  const start = () => {
    apply();
    observer.observe(document.body, { childList: true, subtree: true });
  };
  window.addEventListener('reroute:languagechange', (e) => apply(e.detail && e.detail.language));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.rerouteSiteI18n = { apply };
})();
