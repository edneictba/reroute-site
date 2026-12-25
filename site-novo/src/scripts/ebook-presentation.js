(() => {
  const intentKey = 'reroute_ebook_audio_intent';
  const rememberClick = () => {
    try { sessionStorage.setItem(intentKey, String(Date.now())); } catch { /* Storage optional. */ }
  };
  const book = document.querySelector('#biblioteca .library-book-animation');
  if (book) {
    book.tabIndex = 0;
    book.setAttribute('role', 'link');
    book.setAttribute('aria-label', 'Conhecer A Rota da Caneta');
    book.style.cursor = 'pointer';
    const open = () => { rememberClick(); location.href = '/ebook/?play=1'; };
    book.addEventListener('click', open);
    book.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  }
  if (book) document.querySelectorAll('a[href="/ebook/"],a[href="/ebook"]').forEach(link => {
    link.addEventListener('click', rememberClick);
  });
})();
