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

})();
