(() => {
  const box = document.querySelector('.ebook-anim');
  if (!box) return;
  const video = document.getElementById('ebook-anim-video');
  const poster = document.getElementById('ebook-anim-poster');
  const base = '/assets/ebook/anim/reroute-ebook-livro-3d';
  const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  const alpha = !safari && !!video.canPlayType('video/webm; codecs="vp9"');
  if (!alpha) { box.classList.add('is-flat'); poster.src = base + '-poster-fundo-navy.webp'; }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = navigator.connection?.saveData;
  let visible = false, loaded = false;
  const update = () => {
    if (!loaded || !visible || document.hidden || motion.matches || saveData) {
      video.pause();
      if (motion.matches || saveData) poster.style.visibility = 'visible';
      return;
    }
    video.play().catch(() => { poster.style.visibility = 'visible'; });
  };
  video.addEventListener('playing', () => { poster.style.visibility = 'hidden'; });
  video.addEventListener('error', () => { poster.style.visibility = 'visible'; video.hidden = true; });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener?.('change', update);
  if (motion.matches || saveData || !('IntersectionObserver' in window)) return;
  const load = () => {
    if (loaded || motion.matches || saveData) return;
    loaded = true;
    video.muted = true;
    video.src = base + (alpha ? '.webm' : '.mp4');
    video.hidden = false;
    video.load();
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      update();
    }, { threshold: .15 }).observe(box);
  };
  const idle = () => (window.requestIdleCallback || (fn => setTimeout(fn, 200)))(load);
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
})();
