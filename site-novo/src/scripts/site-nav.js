/* Cabeçalho integrado REROUTE: menu móvel, página atual e seção atual (/app/). Sem dependências. */
(() => {
  const nav = document.querySelector('[data-rr-nav]');
  if (!nav) return;
  const toggle = nav.querySelector('[data-rr-toggle]');
  const links = [...nav.querySelectorAll('.rr-nav__links a')];
  const path = location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
  const norm = (href) => { const u = new URL(href, location.origin); return { path: u.pathname.replace(/\/+$/, '') || '/', hash: u.hash }; };

  // Rótulos de acessibilidade do botão (PT/EN/ES), acompanhando o idioma escolhido.
  const LABELS = { pt: ['Abrir menu', 'Fechar menu'], en: ['Open menu', 'Close menu'], es: ['Abrir menú', 'Cerrar menú'] };
  const lang = () => {
    const l = String(window.rerouteI18n?.getLanguage?.() || document.documentElement.lang || 'pt').toLowerCase();
    return l.startsWith('es') ? 'es' : l.startsWith('en') ? 'en' : 'pt';
  };
  const labelToggle = () => toggle?.setAttribute('aria-label', LABELS[lang()][nav.classList.contains('is-open') ? 1 : 0]);
  window.addEventListener('reroute:languagechange', labelToggle);
  setTimeout(labelToggle, 0);
  const calculatorLink = nav.querySelector('[data-rr-calculators]');
  const updateCalculatorLink = () => {
    const language = lang();
    calculatorLink?.setAttribute('href', `/calculadoras${language === 'pt' ? '' : `?lang=${language}`}`);
  };
  window.addEventListener('reroute:languagechange', updateCalculatorLink);
  setTimeout(updateCalculatorLink, 0);
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    labelToggle();
  };
  toggle?.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  links.forEach((a) => a.addEventListener('click', () => { setOpen(false); setDd(false); }));

  // Menu suspenso "Mais informações": clique/toque, teclado (Enter/Espaço, setas, Esc) e clique fora.
  const dd = nav.querySelector('[data-rr-dd]');
  const ddBtn = dd?.querySelector('[data-rr-dd-btn]');
  const ddLinks = dd ? [...dd.querySelectorAll('.rr-nav__dd-menu a')] : [];
  function setDd(open) {
    if (!dd) return;
    dd.classList.toggle('is-open', open);
    ddBtn?.setAttribute('aria-expanded', String(open));
    if (open) requestAnimationFrame(positionDropdown);
  }
  function positionDropdown() {
    const menu = dd?.querySelector('.rr-nav__dd-menu');
    if (!menu || !dd.classList.contains('is-open')) return;
    menu.style.translate = '0px 0px';
    const rect = menu.getBoundingClientRect();
    const shift = rect.left < 12 ? 12 - rect.left : rect.right > innerWidth - 12 ? innerWidth - 12 - rect.right : 0;
    menu.style.translate = `${shift}px 0px`;
  }
  window.addEventListener('resize', positionDropdown);
  window.addEventListener('reroute:languagechange', () => requestAnimationFrame(positionDropdown));
  ddBtn?.addEventListener('click', () => setDd(!dd.classList.contains('is-open')));
  ddBtn?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setDd(true); ddLinks[0]?.focus(); }
  });
  ddLinks.forEach((a, i) => a.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); ddLinks[(i + 1) % ddLinks.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ddLinks[(i - 1 + ddLinks.length) % ddLinks.length].focus(); }
  }));
  dd?.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) setDd(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dd?.classList.contains('is-open')) { setDd(false); ddBtn?.focus(); } });
  document.addEventListener('click', (e) => { if (dd && !dd.contains(e.target)) setDd(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle?.focus(); } });
  document.addEventListener('click', (e) => { if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false); });
  matchMedia('(min-width:1181px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });

  const mark = (target) => { links.forEach((a) => (a === target ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); dd?.classList.toggle('is-current', !!target && dd.contains(target)); };
  const pageLink = (p) => links.find((a) => { const n = norm(a.getAttribute('href')); return !n.hash && n.path === p; });
  mark(pageLink(path));
  // Subpáginas das calculadoras (/calculadoras/proteina, /agua, /imc) mantêm "Calculadoras" como página ativa.
  if (path.startsWith('/calculadoras/')) mark(nav.querySelector('[data-rr-calculators]'));
  if (path === '/app') nav.querySelector('.rr-nav__app')?.setAttribute('aria-current', 'page');

  // Na página do aplicativo: destaca a seção que cruza o centro da tela (Planos, Biblioteca, História, Baixar app).
  if (path === '/app') {
    const spy = links.map((a) => ({ a, n: norm(a.getAttribute('href')) })).filter((x) => x.n.hash && x.n.path === '/app' && !x.a.classList.contains('rr-nav__cta'))
      .map((x) => ({ a: x.a, el: document.querySelector(x.n.hash) })).filter((x) => x.el);
    const base = pageLink('/app');
    if ('IntersectionObserver' in window && spy.length) {
      const visible = new Set();
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target)));
        const hit = spy.find((s) => visible.has(s.el));
        mark(hit ? hit.a : base);
      }, { rootMargin: '-45% 0px -50% 0px' });
      spy.forEach((s) => io.observe(s.el));
    }
  }
})();
