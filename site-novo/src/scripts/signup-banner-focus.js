(() => {
  const banner = document.querySelector('#cadastro-topo .signup-artwork-link');
  const name = document.querySelector('#cadastro-topo #nome');
  if (!banner || !name) return;
  banner.removeAttribute('href');
  banner.removeAttribute('target');
  let timer;
  const clear = () => { clearTimeout(timer); name.classList.remove('signup-name-highlight'); };
  const activate = event => {
    event.preventDefault();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rect = name.getBoundingClientRect();
    const nav = document.querySelector('.rr-nav');
    const top = nav ? nav.getBoundingClientRect().bottom + 16 : 16;
    name.focus({ preventScroll: true });
    if (rect.top < top || rect.bottom > innerHeight - 24) {
      name.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'center' });
    }
    clear();
    name.classList.add('signup-name-highlight');
    timer = setTimeout(clear, 3500);
  };
  banner.addEventListener('click', activate);
  banner.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') activate(event);
  });
  name.addEventListener('input', clear);
  name.addEventListener('blur', clear);
})();
