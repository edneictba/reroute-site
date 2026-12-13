(() => {
  'use strict';
  const checkout = document.getElementById('checkout');
  const destination = new URL('https://pay.kiwify.com.br/F6MJakF');
  const params = new URLSearchParams(location.search);
  // Only campaign identifiers: never forward arbitrary parameters or contact data.
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const value = params.get(key);
    if (value && value.length <= 160 && /^[\p{L}\p{N} _.,~+%-]+$/u.test(value)) {
      destination.searchParams.set(key, value);
    }
  }
  checkout.href = destination.href;
  const details = document.querySelector('.caneta-details');
  if (details) {
    const guide = new URL('https://www.reroute.com.br/ebook');
    guide.search = destination.search;
    details.href = guide.href;
  }

  // Existing first-party analytics records pagePath=/caneta and the named CTA.
  // Consent-gated Meta events are commercial, never Lead or Purchase.
  let viewSent = false;
  const commercialEvent = (name) => {
    if (window.REROUTE_MARKETING?.getConsent()?.status !== 'accepted' || typeof window.fbq !== 'function') return false;
    window.fbq('trackCustom', name, { content_name: 'A Rota da Caneta', content_category: 'guia_digital', page_path: '/caneta' });
    return true;
  };
  const trackView = () => { if (!viewSent) viewSent = commercialEvent('CanetaView'); };
  trackView();
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-cookie-accept]')) trackView();
  });
  checkout.addEventListener('click', () => commercialEvent('CanetaCheckoutClick'));
})();
