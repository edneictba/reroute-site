/* Movimento discreto do fundo continuo, sem alterar o fluxo do conteudo. */
(() => {
 const root = document.documentElement;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let frame = 0, current = 0;
 const target = () => reduced.matches ? 0 : -72 * scrollY / Math.max(1, root.scrollHeight - innerHeight);
 const tick = () => {
  const next = target();
  current += (next - current) * .12;
  root.style.setProperty('--route-drift', current.toFixed(2) + 'px');
  if (Math.abs(next - current) > .05) frame = requestAnimationFrame(tick);
  else frame = 0;
 };
 const update = () => { if (!frame) frame = requestAnimationFrame(tick); };
 addEventListener('scroll', update, { passive: true });
 addEventListener('resize', update, { passive: true });
 reduced.addEventListener('change', update);
 update();
})();
