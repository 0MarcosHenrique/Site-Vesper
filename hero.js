// Progressive enhancement: without JS the cars remain visible and stationary.
const hero = document.querySelector('.hero');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (hero && !reducedMotion.matches) {
  hero.classList.add('is-loading');
  const images = [...hero.querySelectorAll('img')];
  Promise.allSettled(images.map(image => image.decode())).then(() => {
    hero.classList.remove('is-loading');
    if (!reducedMotion.matches) hero.classList.add('is-ready');
  });
  // Changing the accessibility preference also finishes the reveal permanently.
  reducedMotion.addEventListener('change', event => {
    if (event.matches) hero.classList.remove('is-loading', 'is-ready');
  });
}
