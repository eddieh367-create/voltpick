(function () {
  var nav = document.querySelector('.site-nav');
  var btn = nav && nav.querySelector('.nav-toggle');
  var menu = nav && nav.querySelector('.nav-links');
  if (!btn || !menu) return;
  document.documentElement.classList.add('nav-js');
  function set(open) {
    nav.classList.toggle('nav-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('nav-open')); });
  menu.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a')) set(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('nav-open')) { set(false); btn.focus(); }
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 900) set(false); });
})();
