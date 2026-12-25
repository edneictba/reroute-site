/* Página utilitária /acesso-interno: marca/desmarca este navegador como interno (ver analytics.js). */
(() => {
  'use strict';
  const status = document.getElementById('status');
  const paint = () => {
    const api = window.REROUTE_ANALYTICS;
    const on = Boolean(api && api.isInternal());
    status.dataset.on = String(on);
    status.textContent = on ? 'Este navegador está marcado como INTERNO' : 'Este navegador NÃO está marcado (conta como público)';
  };
  const set = (value) => { if (window.REROUTE_ANALYTICS) window.REROUTE_ANALYTICS.setInternal(value); paint(); };
  document.getElementById('mark').addEventListener('click', () => set(true));
  document.getElementById('unmark').addEventListener('click', () => set(false));
  paint();
})();
