(() => {
  'use strict';
  const page = location.pathname.replace(/\/$/, '');
  if (!['/caneta', '/ebook'].includes(page) || window.__rerouteCommercialAnalytics) return;
  window.__rerouteCommercialAnalytics = true;
  const once = new Set();
  const consent = () => window.REROUTE_MARKETING?.getConsent()?.status === 'accepted';
  const device = () => innerWidth < 768 ? 'mobile' : innerWidth < 1100 ? 'tablet' : 'desktop';
  const clarityProjectId = 'zspfh6wjnk';
  // Terms 1(b)(ii): obtain Microsoft clarification for these health-related pages.
  const clarityPolicyApproved = false;
  let clarityStarted = false, clarityStopped = false;
  const enableClarity = () => {
    if (!clarityPolicyApproved || !consent() || clarityStarted || clarityStopped) return;
    // Masking DOM text does not mask URLs. Fail closed on query/referrer parameters.
    if (location.search || location.hash) return;
    try { if (document.referrer && new URL(document.referrer).search) return; } catch { return; }
    if (window.clarity || document.getElementById('reroute-commercial-clarity')) return;
    document.documentElement.setAttribute('data-clarity-mask', 'true');
    if (document.querySelector('[data-clarity-unmask]')) return;
    clarityStarted = true;
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(Array.from(arguments)); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    window.clarity('set', 'funnel_page', page);
    window.clarity('set', 'device_class', device());
    const script = document.createElement('script');
    script.id = 'reroute-commercial-clarity';
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/' + clarityProjectId;
    document.head.appendChild(script);
  };
  const syncClarity = () => {
    if (clarityStarted && !consent() && !clarityStopped) {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      window.clarity('stop');
      clarityStopped = true;
    }
    enableClarity();
  };
  let ids, adminCheck;
  const firstParty = async (name) => {
    const eventName = name === 'ViewContent' ? 'page_view' : name === 'CommercialCheckoutClick' || name === 'GuideDetailsClick' ? 'cta_click' : name.startsWith('CommercialScroll') ? 'scroll_depth' : name.startsWith('CommercialTime') ? 'page_duration' : null;
    if (!eventName || !consent() || typeof window.fetch !== 'function') return;
    try {
      if (localStorage.getItem('reroute_analytics_opt_out') === 'true' || document.cookie.includes('reroute_analytics_opt_out=true')) return;
      adminCheck ||= window.fetch('/api/admin/session', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok).catch(() => true);
      if (await adminCheck || !consent()) return;
      if (!ids) {
        const key = 'reroute_commercial_session';
        let sessionId = sessionStorage.getItem(key);
        if (!/^[0-9a-f-]{36}$/i.test(sessionId || '')) { sessionId = crypto.randomUUID(); sessionStorage.setItem(key, sessionId); }
        ids = { sessionId, visitorId: sessionId };
      }
      const rawSource = new URLSearchParams(location.search).get('utm_source') || '';
      const source = /^(instagram|facebook|meta|google|linkedin|email)$/i.test(rawSource) ? rawSource.toLowerCase() : 'other';
      await window.fetch('/api/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'same-origin', body: JSON.stringify({
        ...ids, eventName, pagePath: page, deviceType: device(), screenWidth: innerWidth, screenHeight: innerHeight,
        occurredAt: new Date().toISOString(), utmSource: source,
        durationSeconds: eventName === 'page_duration' ? Number(name.replace('CommercialTime', '')) : null,
        scrollPercent: eventName === 'scroll_depth' ? Number(name.replace('CommercialScroll', '')) : null,
        eventData: { name, funnel: 'digital-guide' }
      }) });
    } catch { /* Measurement must never block reading or checkout. */ }
  };
  // Enable only after Web Analytics is provisioned in the REROUTE project.
  const vercelEnabled = document.currentScript?.dataset.vercelEnabled === 'true';
  const enableVercel = () => {
    if (!vercelEnabled || !consent() || document.getElementById('reroute-commercial-vercel')) return;
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va('beforeSend', (event) => {
      if (!consent()) return null;
      const clean = new URL(event.url, location.origin);
      if (!['/caneta', '/ebook'].includes(clean.pathname.replace(/\/$/, ''))) return null;
      return { ...event, url: clean.origin + clean.pathname };
    });
    const script = document.createElement('script');
    script.id = 'reroute-commercial-vercel';
    script.src = '/_vercel/insights/script.js';
    script.defer = true;
    document.head.appendChild(script);
  };
  // No contact fields, free text, raw UTMs, referrer URLs or health information.
  const send = (name, standard = false) => {
    if (!consent() || once.has(name)) return;
    once.add(name);
    void firstParty(name);
    const data = { page, device: device(), content_ids: ['rr-digital-guide'], content_type: 'product' };
    if (typeof window.fbq === 'function') window.fbq(standard ? 'track' : 'trackCustom', name, data);
    // Vercel custom events require a paid plan; do not request them on the free setup.
    if (clarityStarted && !clarityStopped) window.clarity('event', name);
    window.dispatchEvent(new CustomEvent('reroute:commercial-event', { detail: { name, page, device: device() } }));
  };
  const view = () => { syncClarity(); enableVercel(); send('ViewContent', true); }; // Existing consent adapter owns Meta PageView.
  view();
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('[data-cookie-accept]')) view();
    const link = event.target.closest('a');
    if (!link) return;
    let target;
    try { target = new URL(link.href); } catch { return; }
    if (target.origin === 'https://pay.kiwify.com.br' && target.pathname === '/F6MJakF') {
      send('CommercialCheckoutClick');
      send('InitiateCheckout', true);
    } else if (page === '/caneta' && target.origin === location.origin && target.pathname.replace(/\/$/, '') === '/ebook') {
      send('GuideDetailsClick');
    }
  });
  window.addEventListener('scroll', () => {
    const height = document.documentElement.scrollHeight - innerHeight;
    if (height <= 0) return;
    for (const n of [25, 50, 75, 90]) if (scrollY / height * 100 >= n) send(`CommercialScroll${n}`);
  }, { passive: true });
  let activeSeconds = 0, last = performance.now();
  window.setInterval(() => {
    const now = performance.now();
    if (consent() && document.visibilityState === 'visible') activeSeconds += Math.min((now - last) / 1000, 5);
    last = now;
    view();
    for (const n of [30, 60, 120]) if (activeSeconds >= n) send(`CommercialTime${n}`);
  }, 1000);
  const video = page === '/caneta' ? document.querySelector('video') : null;
  if (video) {
    let previousPlayed = 0, eligiblePlayed = 0;
    video.addEventListener('playing', () => send('CommercialVideoStart'));
    const progress = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      let played = 0;
      for (let i = 0; i < video.played.length; i++) played += video.played.end(i) - video.played.start(i);
      if (consent()) eligiblePlayed += Math.max(played - previousPlayed, 0);
      previousPlayed = played;
      for (const n of [25, 50, 75]) if (eligiblePlayed / video.duration * 100 >= n) send(`CommercialVideo${n}`);
      if (video.ended && eligiblePlayed / video.duration >= .95) send('CommercialVideoComplete');
    };
    video.addEventListener('timeupdate', progress);
    video.addEventListener('ended', progress);
  }
})();
