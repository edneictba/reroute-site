(() => {
  const checkout = new URL('https://pay.kiwify.com.br/F6MJakF');
  const params = new URLSearchParams(location.search);
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem('reroute_analytics_acquisition') || '{}') || {}; } catch { /* Storage is optional. */ }
  const keys = { utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign', utm_content: 'utmContent', utm_term: 'utmTerm' };
  for (const [key, storedKey] of Object.entries(keys)) {
    const value = params.has(key) ? params.get(key) : saved[storedKey];
    if (typeof value === 'string' && value.length <= 160 && /^[\p{L}\p{N} _.,~+%-]+$/u.test(value)) checkout.searchParams.set(key, value);
  }
  document.querySelectorAll('[data-purchase-cta]').forEach((control) => {
    control.href = checkout.href;
  });
  const tabs = [...document.querySelectorAll('[data-sample]')];
  const sample = document.querySelector('.real-sample');
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
      sample.src = '/assets/ebook/' + tab.dataset.sample;
      sample.alt = 'Amostra real: ' + tab.textContent;
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus(); tabs[next].click();
    });
  });
  const nav = document.querySelector('.ebook-nav');
  const updateNav = () => nav?.classList.toggle('is-scrolled', window.scrollY > 24);
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });
})();
