/* Vídeos decorativos em loop (Biblioteca): só baixam/tocam quando chegam perto da tela e nunca com "reduzir movimento". */
(() => {
  const videos = document.querySelectorAll('video[data-lazy-autoplay]');
  if (!videos.length) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = (video) => {
    if (reduce) return;
    video.preload = 'auto';
    const play = video.play();
    if (play && typeof play.catch === 'function') play.catch(() => {});
  };
  if (!('IntersectionObserver' in window)) { videos.forEach(start); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target;
      if (entry.isIntersecting) start(video);
      else if (!video.paused) video.pause();
    });
  }, { rootMargin: '250px 0px' });
  videos.forEach((video) => io.observe(video));
})();
