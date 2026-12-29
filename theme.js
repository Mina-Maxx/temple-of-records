// Runs in the head so a saved light or dark choice is in place before the first paint.
(function () {
  try {
    var t = localStorage.getItem('tor-theme');
    if (t) document.documentElement.classList.toggle('light-mode', t === 'light');
  } catch (e) { /* storage blocked: the site default stays */ }
})();
