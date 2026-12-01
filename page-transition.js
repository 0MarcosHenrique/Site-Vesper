// Shared by the home and stock pages. Ordinary links remain usable if this script fails.
const transitionRoot = document.documentElement;
const transitionKey = 'vesper-page-transition';
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let navigationStarted = false;

try { sessionStorage.removeItem(transitionKey); } catch { /* Navigation still works. */ }
if (transitionRoot.classList.contains('transition-arrival')) {
  if (motionPreference.matches) {
    transitionRoot.classList.remove('transition-arrival');
  } else {
    requestAnimationFrame(() => {
      transitionRoot.classList.add('transition-revealing');
      window.setTimeout(() => transitionRoot.classList.remove('transition-arrival', 'transition-revealing'), 320);
    });
  }
}

document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (navigationStarted || motionPreference.matches || !document.querySelector('.page-transition')) return;
  if (link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

  const destination = new URL(link.href, window.location.href);
  const canonicalPath = path => path.replace(/\/index\.html$/, '/');
  const samePage = canonicalPath(destination.pathname) === canonicalPath(window.location.pathname) && destination.search === window.location.search;
  if (samePage) return;
  if (!['http:', 'https:'].includes(destination.protocol) || destination.origin !== window.location.origin) return;
  if (!destination.pathname.endsWith('/') && !destination.pathname.endsWith('.html')) return;

  event.preventDefault();
  navigationStarted = true;
  transitionRoot.classList.add('transition-leaving');
  window.setTimeout(() => {
    try { sessionStorage.setItem(transitionKey, destination.pathname + destination.search); } catch { /* Navigation still works. */ }
    window.location.assign(destination.href);
  }, 600);
});

window.addEventListener('pageshow', () => {
  navigationStarted = false;
  transitionRoot.classList.remove('transition-leaving');
});
