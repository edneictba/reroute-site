/* Fonte unica dos cards comerciais de /ebook e /caneta. */
(() => {
 const html = "<div class=\"ebook-offers\"><article class=\"ebook-offer-card\" aria-labelledby=\"oferta-ebook\"><p class=\"ebook-offer-label\">Comprar somente o e-book</p><h3 id=\"oferta-ebook\">A Rota da Caneta</h3><div class=\"ebook-offer-price\"><strong>R$ 29,90</strong></div><p class=\"ebook-offer-fine\">R$ 29,90 à vista. 2x de R$ 15,74 (total R$ 31,48) ou 3x de R$ 10,67 (total R$ 32,01). Parcelamento com acréscimo. Garantia legal de 7 dias. Acesso vitalício após a confirmação do pagamento.</p><a class=\"ebook-btn ebook-btn-ghost\" href=\"https://pay.kiwify.com.br/F6MJakF\" rel=\"noopener\" data-purchase-cta>COMPRAR E-BOOK</a></article><article class=\"ebook-offer-card ebook-offer-card--featured\" aria-labelledby=\"oferta-mensal\"><span class=\"ebook-offer-badge\">Em breve</span><p class=\"ebook-offer-label\">Plano mensal</p><h3 id=\"oferta-mensal\">Assine o REROUTE e ganhe&nbsp;o&nbsp;<span class=\"nw\">e-book.</span></h3><div class=\"ebook-offer-price\"><strong>R$ 19,99</strong><span>mensais</span></div><a class=\"ebook-btn\" href=\"/app/#planos\" data-commercial-intent=\"monthly\" data-commercial-position=\"ebook_card_mensal\">ASSINAR O REROUTE</a></article><article class=\"ebook-offer-card ebook-offer-card--featured\" aria-labelledby=\"oferta-anual\"><span class=\"ebook-offer-badge\">Em breve</span><p class=\"ebook-offer-label\">Plano anual</p><h3 id=\"oferta-anual\">Assine o REROUTE e ganhe&nbsp;o&nbsp;<span class=\"nw\">e-book.</span></h3><div class=\"ebook-offer-price\"><strong>R$ 99,99</strong><span>por ano</span></div><a class=\"ebook-btn\" href=\"/app/#planos\" data-commercial-intent=\"annual\" data-commercial-position=\"ebook_card_anual\">ASSINAR O REROUTE</a></article></div>";
 document.querySelectorAll('[data-commercial-offers]').forEach(host => {
 host.innerHTML = html;
 if (document.body.classList.contains('caneta-page')) {
 const buy = host.querySelector('[data-purchase-cta]');
 buy.id = 'checkout';
 buy.dataset.analyticsName = 'caneta_checkout_click';
 }
 const checkout = document.getElementById('checkout');
 if (checkout) document.addEventListener('DOMContentLoaded', () => { host.querySelector('[data-purchase-cta]').href = checkout.href; }, { once: true });
 });
})();
