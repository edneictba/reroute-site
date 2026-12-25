/* Player padrão dos vídeos ([data-rr-video]): inicia pausado, play centralizado, áudio ativado ao clicar.
   Mesmo comportamento do vídeo da história (/historia). Com ?play=1 ou vindo de um clique do site
   (sessionStorage 'reroute_ebook_audio_intent') tenta iniciar com áudio; se o navegador bloquear, mantém o play. */
(function () {
  var intentKey = 'reroute_ebook_audio_intent';
  document.querySelectorAll('[data-rr-video]').forEach(function (box) {
    var video = box.querySelector('video');
    var btn = box.querySelector('.rr-video__play');
    if (!video || !btn) return;

    function start() {
      video.setAttribute('controls', '');
      video.preload = 'auto';
      video.muted = false;
      video.volume = 1;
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

    var fromClick = false;
    try {
      var ts = Number(sessionStorage.getItem(intentKey));
      sessionStorage.removeItem(intentKey);
      fromClick = ts > 0 && Date.now() - ts >= 0 && Date.now() - ts < 30000;
    } catch (e) { /* Entrada direta: permanece pausado. */ }
    var requested = new URLSearchParams(window.location.search).get('play') === '1';
    if (requested) {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    if (requested || fromClick) start();
  });
})();
