/* Destinos comerciais centralizados do REROUTE (/lancamento).
 *
 * Todo botão comercial declara só a INTENÇÃO (data-commercial-intent) e a POSIÇÃO (data-commercial-position):
 *   download  → baixar / experiência gratuita     trial   → experimentar grátis por 72 horas
 *   monthly   → assinatura mensal                 annual  → assinatura anual
 * Este arquivo decide para onde cada intenção vai. Para o lançamento oficial basta editar ESTE bloco de configuração
 * (com autorização do proprietário) — nenhum botão precisa ser alterado.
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

  const CONFIG = {
    mode: 'prelaunch',            // 'prelaunch' | 'launch'  ← mudar somente com autorização do proprietário
    stores: {
      android: '',                // URL oficial da Google Play (https://play.google.com/store/apps/details?id=...)
      ios: ''                     // URL oficial da App Store (https://apps.apple.com/...)
    },
    desktop: 'android'            // loja aberta em nova aba no computador: 'android' | 'ios' (cai na outra se faltar)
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

  const pickStore = () => {
    const current = platform();
    if (current === 'android' || current === 'ios') return storeFor(current) ? current : '';
    const first = config.desktop === 'ios' ? 'ios' : 'android';
    const second = first === 'ios' ? 'android' : 'ios';
    return storeFor(first) ? first : (storeFor(second) ? second : '');
  };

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

  window.REROUTE_COMMERCIAL = Object.freeze({
    mode: () => (config.mode === 'launch' && pickStore() ? 'launch' : 'prelaunch'),
    configuredMode: () => config.mode,
    platform,
    resolve,
    refresh: applyAll
  });

  // Atualiza o destino imediatamente antes do clique (UTMs/sessão mais recentes) e depois de trocas de idioma.
  document.addEventListener('click', (event) => {
    const el = event.target instanceof Element ? event.target.closest('a[data-commercial-intent]') : null;
    if (el) apply(el);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyAll, { once: true });
  else applyAll();
})();
