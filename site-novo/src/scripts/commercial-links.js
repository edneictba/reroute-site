/* Destinos comerciais centralizados do REROUTE (/lancamento).
 *
 * Todo botão comercial declara só a INTENÇÃO (data-commercial-intent) e a POSIÇÃO (data-commercial-position):
 *   download  → baixar / experiência gratuita     trial   → experimentar grátis por 72 horas
 *   monthly   → assinatura mensal                 annual  → assinatura anual
 * Este arquivo decide para onde cada intenção vai, a partir de config/commercial-config.json (fonte única, ver
 * docs/CHECKLIST-ATIVACAO-COMERCIAL.md). Para o lançamento oficial basta editar aquele JSON (com autorização do proprietário).
 *
 * MODOS
 *   prelaunch  (padrão) — nada muda para o visitante: cada botão mantém seu destino atual (formulário/planos).
 *   launch              — o botão vai direto à loja do sistema do visitante, preservando intenção, página, posição e UTMs.
 *                         Se a loja daquela plataforma NÃO estiver configurada, o botão continua no destino de pré-lançamento
 *                         (nunca há link fictício nem loja indisponível).
 * Contrato com o app: docs/CONTRATO-DESTINOS-COMERCIAIS.md.
 * Cliques são INTENÇÃO (evento cta_click, kind=commercial_intent): não equivalem a instalação, lead ou assinatura.
 */
(() => {
  'use strict';

  // Fonte única: config/commercial-config.json (gerada no build em commercial-config.js). Valores padrão = pré-lançamento.
  const injected = window.REROUTE_COMMERCIAL_CONFIG || {};
  const CONFIG = {
    mode: injected.mode === 'launch' ? 'launch' : 'prelaunch',
    stores: { android: String(injected.stores?.android || ''), ios: String(injected.stores?.ios || '') },
    desktop: ['auto', 'chooser', 'direct'].includes(injected.desktop) ? injected.desktop : 'auto'
  };

  const INTENTS = ['download', 'trial', 'monthly', 'annual'];
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const ACQUISITION_KEY = 'reroute_analytics_acquisition';
  const PREVIEW_KEY = 'reroute_commercial_preview';

  // Somente fora do domínio oficial (preview/testes) é possível simular o modo launch com URLs de teste.
  const isOfficialHost = /(^|\.)reroute\.com\.br$/i.test(location.hostname);
  const preview = (() => {
    if (isOfficialHost) return null;
    try { return JSON.parse(window.localStorage.getItem(PREVIEW_KEY) || 'null'); } catch { return null; }
  })();
  const config = preview && typeof preview === 'object' ? { ...CONFIG, ...preview, stores: { ...CONFIG.stores, ...(preview.stores || {}) } } : CONFIG;

  const platform = () => {
    const ua = navigator.userAgent || '';
    if (/android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    return 'desktop';
  };

  const storeFor = (name) => {
    const url = String(config.stores?.[name] || '').trim();
    return /^https:\/\/(play\.google\.com|apps\.apple\.com)\//i.test(url) ? url : '';
  };

  const availableStores = () => ['android', 'ios'].filter((name) => storeFor(name));

  const pickStore = () => {
    const current = platform();
    if (current === 'android' || current === 'ios') return storeFor(current) ? current : '';
    const list = availableStores();
    return list.length ? list[0] : '';
  };

  // Desktop: com 2 lojas mostra as opções (auto/chooser); com 1 loja abre direto (auto/direct) para não criar etapa extra.
  const desktopChooser = () => platform() === 'desktop' && (config.desktop === 'chooser' ? availableStores().length >= 1 : (config.desktop === 'auto' && availableStores().length >= 2));

  const cleanValue = (value) => {
    const text = String(value || '').trim().slice(0, 100);
    if (!text || /[@"'<>]/.test(text) || /\d{8,}/.test(text)) return '';
    return text;
  };

  // Campanha disponível (UTMs da URL atual ou da aquisição da sessão). Nunca dados pessoais.
  const campaign = () => {
    const out = {};
    const read = (get) => { for (const key of UTM_KEYS) { const v = cleanValue(get(key)); if (v && !out[key]) out[key] = v; } };
    try { const params = new URLSearchParams(location.search); read((key) => params.get(key)); } catch { /* ignora */ }
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(ACQUISITION_KEY) || 'null');
      const utm = saved && (saved.utm || saved);
      if (utm && typeof utm === 'object') read((key) => utm[key] || utm[key.replace('utm_', '')]);
    } catch { /* ignora */ }
    return out;
  };

  const pageName = () => (location.pathname.replace(/^\/lancamento(?=\/|$)/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/home').replace(/^\//, '').replace(/\//g, '_') || 'home';

  const buildStoreUrl = (store, intent, position) => {
    const url = new URL(storeFor(store));
    const attribution = { ...campaign(), rr_intent: intent, rr_page: pageName(), rr_pos: String(position || 'n/d').slice(0, 40) };
    if (store === 'android') {
      // Google Play: o parâmetro "referrer" é entregue ao app na instalação (Install Referrer).
      url.searchParams.set('referrer', new URLSearchParams(attribution).toString());
    } else {
      // App Store: token de campanha (ct) — limite de 100 caracteres, sem dados pessoais.
      url.searchParams.set('ct', `${intent}_${pageName()}_${attribution.rr_pos}`.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 100));
    }
    return url.toString();
  };

  const resolve = (intent, position) => {
    if (!INTENTS.includes(intent)) return { destination: 'form', href: '' };
    if (config.mode !== 'launch') return { destination: 'form', href: '' };
    if (desktopChooser()) return { destination: 'chooser', href: '' };
    // iPhone/iPad sem App Store configurada (lançamento Android primeiro): aviso + formulário de interesse, nunca loja inexistente.
    if (platform() === 'ios' && !storeFor('ios') && storeFor('android')) return { destination: 'ios_pending', href: '' };
    const store = pickStore();
    if (!store) return { destination: 'form', href: '' };
    return { destination: store, href: buildStoreUrl(store, intent, position), newTab: platform() === 'desktop' };
  };

  const apply = (el) => {
    if (!el.hasAttribute('data-commercial-origin')) el.setAttribute('data-commercial-origin', el.getAttribute('href') || '');
    const result = resolve(el.getAttribute('data-commercial-intent'), el.getAttribute('data-commercial-position'));
    el.setAttribute('data-commercial-destination', result.destination);
    if (result.href) {
      el.setAttribute('href', result.href);
      if (result.newTab) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); }
    } else {
      el.setAttribute('href', el.getAttribute('data-commercial-origin'));
      if (el.getAttribute('data-commercial-newtab') !== '1') { el.removeAttribute('target'); }
    }
  };

  const applyAll = () => document.querySelectorAll('[data-commercial-intent]').forEach(apply);

  /* ---------- seletor de loja no desktop (somente modo launch com 2+ lojas, ou config desktop=chooser) ---------- */
  const COPY = {
    pt: { title: 'Baixe o REROUTE', text: 'Escolha onde instalar. Não precisa de cadastro.', android: 'Google Play', ios: 'App Store', close: 'Fechar', iosTitle: 'Em breve no iPhone', iosText: 'O REROUTE para iPhone ainda não está disponível.', iosAction: 'Receber novidades' },
    en: { title: 'Download REROUTE', text: 'Choose where to install it. No sign-up needed.', android: 'Google Play', ios: 'App Store', close: 'Close', iosTitle: 'Coming soon to iPhone', iosText: 'REROUTE for iPhone is not available yet.', iosAction: 'Get updates' },
    es: { title: 'Descarga REROUTE', text: 'Elige dónde instalarla. No necesitas registro.', android: 'Google Play', ios: 'App Store', close: 'Cerrar', iosTitle: 'Próximamente en iPhone', iosText: 'REROUTE para iPhone aún no está disponible.', iosAction: 'Recibir novedades' }
  };
  const language = () => {
    let saved = '';
    try { saved = window.localStorage.getItem('reroute-language') || ''; } catch { /* ignora */ }
    const code = (saved || document.documentElement.lang || 'pt').slice(0, 2).toLowerCase();
    return COPY[code] ? code : 'pt';
  };
  const STYLE = '.rr-store-chooser{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(2,8,20,.72);padding:20px}' +
    '.rr-store-chooser__box{position:relative;box-sizing:border-box;width:min(440px,100%);padding:30px 28px 26px;border:1px solid rgba(115,221,201,.35);border-radius:22px;background:#07142a;color:#fff;text-align:center;box-shadow:0 30px 90px rgba(0,0,0,.55);font-family:inherit}' +
    '.rr-store-chooser__box h2{margin:0 0 8px;font-size:26px;line-height:1.15}.rr-store-chooser__box p{margin:0 0 20px;color:#b9c7dd;font-size:15px;line-height:1.45}' +
    '.rr-store-chooser__links{display:grid;gap:12px}.rr-store-chooser__links a{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:999px;color:#fff;font-weight:850;text-decoration:none;background:linear-gradient(135deg,#1687ff,#22c55e)}' +
    '.rr-store-chooser__links a:hover,.rr-store-chooser__links a:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '.rr-store-chooser__close{position:absolute;top:10px;right:14px;border:0;background:none;color:#b9c7dd;font-size:28px;line-height:1;cursor:pointer}';
  let chooserEl = null;
  let lastFocus = null;
  const closeChooser = () => { if (chooserEl) { chooserEl.remove(); chooserEl = null; if (lastFocus && lastFocus.focus) lastFocus.focus(); } };
  const openChooser = (trigger, kind) => {
    closeChooser();
    lastFocus = trigger;
    const intent = trigger.getAttribute('data-commercial-intent');
    const position = trigger.getAttribute('data-commercial-position') || '';
    const t = COPY[language()];
    if (!document.getElementById('rr-store-chooser-style')) {
      const style = document.createElement('style');
      style.id = 'rr-store-chooser-style';
      style.textContent = STYLE;
      document.head.appendChild(style);
    }
    const wrap = document.createElement('div');
    wrap.className = 'rr-store-chooser';
    wrap.innerHTML = '<div class="rr-store-chooser__box" role="dialog" aria-modal="true" aria-labelledby="rr-store-chooser-title"><button type="button" class="rr-store-chooser__close" aria-label=""></button><h2 id="rr-store-chooser-title"></h2><p></p><div class="rr-store-chooser__links"></div></div>';
    const pending = kind === 'ios_pending';
    wrap.querySelector('h2').textContent = pending ? t.iosTitle : t.title;
    wrap.querySelector('p').textContent = pending ? t.iosText : t.text;
    wrap.querySelector('.rr-store-chooser__close').setAttribute('aria-label', t.close);
    wrap.querySelector('.rr-store-chooser__close').textContent = '×';
    const links = wrap.querySelector('.rr-store-chooser__links');
    if (pending) {
      const a = document.createElement('a');
      a.href = trigger.getAttribute('data-commercial-origin') || '#';
      a.textContent = t.iosAction;
      a.setAttribute('data-commercial-intent', intent);
      a.setAttribute('data-commercial-position', (position + '_ios_aviso').slice(0, 40));
      a.setAttribute('data-commercial-destination', 'form');
      a.setAttribute('data-commercial-origin', trigger.getAttribute('data-commercial-origin') || '');
      a.addEventListener('click', closeChooser);
      links.appendChild(a);
    }
    for (const store of pending ? [] : availableStores()) {
      const a = document.createElement('a');
      a.href = buildStoreUrl(store, intent, position);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = t[store];
      a.setAttribute('data-commercial-intent', intent);
      a.setAttribute('data-commercial-position', (position + '_seletor').slice(0, 40));
      a.setAttribute('data-commercial-destination', store);
      a.setAttribute('data-commercial-origin', trigger.getAttribute('data-commercial-origin') || '');
      links.appendChild(a);
    }
    wrap.addEventListener('click', (event) => { if (event.target === wrap || event.target.closest('.rr-store-chooser__close')) closeChooser(); });
    wrap.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeChooser(); });
    document.body.appendChild(wrap);
    chooserEl = wrap;
    const first = wrap.querySelector('a');
    if (first) first.focus();
  };

  window.REROUTE_COMMERCIAL = Object.freeze({
    mode: () => (config.mode === 'launch' && availableStores().length ? 'launch' : 'prelaunch'),
    configuredMode: () => config.mode,
    platform,
    resolve,
    refresh: applyAll
  });

  // Marca o modo efetivo no <html> para textos por modo (CSS .rr-only-prelaunch / .rr-only-launch).
  document.documentElement.setAttribute('data-commercial-mode', window.REROUTE_COMMERCIAL.mode());
  document.dispatchEvent(new CustomEvent('reroute:commercialmode'));

  // Atualiza o destino imediatamente antes do clique (UTMs/sessão mais recentes) e depois de trocas de idioma.
  document.addEventListener('click', (event) => {
    const el = event.target instanceof Element ? event.target.closest('a[data-commercial-intent]') : null;
    if (!el) return;
    apply(el);
    const destination = el.getAttribute('data-commercial-destination');
    if (destination === 'chooser' || destination === 'ios_pending') { event.preventDefault(); openChooser(el, destination); }
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyAll, { once: true });
  else applyAll();
})();
