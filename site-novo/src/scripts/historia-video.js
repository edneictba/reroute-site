/* Vídeo "ASSISTA À MINHA HISTÓRIA" (/historia/): sem autoplay por padrão.
   Com ?play=1 tenta iniciar sozinho; se o navegador bloquear, mantém o botão de play. */
(function () {
  var box = document.querySelector('[data-historia-video]');
  if (!box) return;
  var video = box.querySelector('video');
  var btn = box.querySelector('.founder-video__play');
  if (!video || !btn) return;

  function start() {
    video.setAttribute('controls', '');
    video.preload = 'auto';
    box.classList.add('is-playing');
    var p;
    try { p = video.play(); } catch (e) { p = null; }
    if (p && p.catch) {
      p.catch(function () {
        box.classList.remove('is-playing');
        video.removeAttribute('controls');
      });
    }
  }

  btn.addEventListener('click', function () { start(); video.focus({ preventScroll: true }); });
  video.addEventListener('ended', function () {
    box.classList.remove('is-playing');
    video.removeAttribute('controls');
    video.currentTime = 0;
  });

  var params = new URLSearchParams(window.location.search);
  if (params.get('play') === '1') {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    start();
  }
})();
