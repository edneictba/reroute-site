(() => {
  const intentKey = 'reroute_ebook_audio_intent';
  const rememberClick = () => {
    try { sessionStorage.setItem(intentKey, String(Date.now())); } catch { /* Storage optional. */ }
  };
  const video = document.querySelector('.ebook-presentation');
  if (video) {
    const play = document.createElement('button');
    play.className = 'ebook-presentation-play';
    play.textContent = 'Reproduzir apresentação ▶';
    play.hidden = true;
    video.after(play);
    const update = () => {
      play.textContent = video.paused ? 'Reproduzir apresentação ▶' : 'Ativar áudio';
      play.hidden = !video.paused && !video.muted && video.volume > 0;
    };
    const start = async (withAudio) => {
      video.controls = true;
      video.preload = 'auto';
      video.muted = !withAudio;
      try { await video.play(); }
      catch {
        video.muted = true;
        try { await video.play(); } catch { /* Native controls and play button remain available. */ }
      }
      update();
    };
    let fromClick = false;
    try {
      const timestamp = Number(sessionStorage.getItem(intentKey));
      sessionStorage.removeItem(intentKey);
      fromClick = timestamp > 0 && Date.now() - timestamp >= 0 && Date.now() - timestamp < 30000;
    } catch { /* Direct entry defaults to muted playback. */ }
    play.addEventListener('click', () => { if (!video.volume) video.volume = 1; start(true); });
    video.addEventListener('playing', update);
    video.addEventListener('pause', update);
    video.addEventListener('volumechange', update);
    const requestedPlay = new URLSearchParams(location.search).get('play') === '1';
    if (requestedPlay) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      video.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
    start(requestedPlay || fromClick);
  }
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
