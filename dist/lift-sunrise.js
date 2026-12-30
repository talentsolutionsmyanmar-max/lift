(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const sessionKey = 'lift.brand.sunrise.v2';
  try {
    if (sessionStorage.getItem(sessionKey)) return;
  } catch {
    // A blocked tab store must not hide or replay the wordmark.
    return;
  }

  const root = document.documentElement;
  const pending = 'lift-sunrise-pending';
  const playing = 'lift-sunrise-playing';
  let observer;
  let fallback;
  let finished = false;
  let found = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(fallback);
    observer?.disconnect();
    reducedMotion.removeEventListener('change', finish);
    root.classList.remove(pending, playing);
  };

  const ready = async (mark, img) => {
    // This clock starts when the real brand is present, not while the parser,
    // stylesheet or another deferred script is still finishing.
    fallback = window.setTimeout(finish, 4000);
    try {
      await img.decode();
    } catch {
      finish();
      return;
    }
    if (finished || reducedMotion.matches) return finish();
    requestAnimationFrame(() => {
      if (finished || reducedMotion.matches || !mark.getClientRects().length) return finish();
      const dot = mark.querySelector('.lift-sunrise-dot');
      if (!dot) return finish();
      dot.addEventListener('animationstart', () => {
        if (finished) return;
        try {
          sessionStorage.setItem(sessionKey, '1');
        } catch { /* The animation already started; leave the static mark. */ }
      }, {once: true});
      dot.addEventListener('animationend', finish, {once: true});
      root.classList.add(playing);
      root.classList.remove(pending);
      window.clearTimeout(fallback);
      fallback = window.setTimeout(finish, 800);
    });
  };

  const findBrand = () => {
    if (finished || found) return;
    const mark = [...document.querySelectorAll('.lift-sunrise')]
      .find(node => node.getClientRects().length && node.querySelector('img'));
    if (!mark) return;
    found = true;
    observer.disconnect();
    ready(mark, mark.querySelector('img'));
  };

  root.classList.add(pending);
  reducedMotion.addEventListener('change', finish, {once: true});
  observer = new MutationObserver(findBrand);
  observer.observe(root, {childList: true, subtree: true});
  findBrand();
  document.addEventListener('DOMContentLoaded', () => {
    findBrand();
    if (!found) finish();
  }, {once: true});
})();
