(() => {
  // Configuração preparada; não navegar ao checkout enquanto as vendas estiverem bloqueadas.
  const commerce = Object.freeze({ checkoutUrl: 'https://pay.kiwify.com.br/F6MJakF', enabled: false });
  document.querySelectorAll('[data-purchase-cta]').forEach((control) => {
    control.dataset.checkoutUrl = commerce.checkoutUrl;
    control.dataset.salesEnabled = String(commerce.enabled);
    if (control.tagName === 'BUTTON') control.disabled = !commerce.enabled;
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
