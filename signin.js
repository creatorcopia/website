/* Creatorcopia sign-in, through VeriLink.
   Paste the VeriLink client ID between the quotes to turn sign-in on. Empty means off.
   The client ID is public and safe to share. Never put a client secret in this file. */
(function () {
  var CLIENT_ID = 'vl_HZodjQgGgXYqVnkV87NZYS_o';

  if (!CLIENT_ID) return;
  var $ = function (i) { return document.getElementById(i); };
  var box = $('signin'), returning = /[?&](code|error)=/.test(location.search), loaded = false;
  if (!box) return;

  var soon = document.querySelector('.soon');
  if (soon) soon.textContent = soon.textContent.replace('Sign-in, downloads and', 'Downloads and');
  box.hidden = false;

  function show() {
    var u = window.VeriLink && window.VeriLink.getUser && window.VeriLink.getUser();
    $('si-t').textContent = u ? 'Welcome, ' + (u.given_name || u.name || u.email) : 'Sign in with VeriLink';
    $('si-p').textContent = u
      ? 'Your name and email are kept in this browser only. Creatorcopia has no copy. You stay signed in for about an hour.'
      : 'No password. VeriLink emails you a link. Everything here still works without signing in.';
    $('si-take').hidden = !u;
    if (u) $('si-m').textContent = '';
  }

  function load() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement('script');
    s.src = 'https://app.veri-link.com/static/verilink-widget.js';
    s.setAttribute('data-client-id', CLIENT_ID);
    s.setAttribute('data-container', '#si-btn');
    s.onload = function () {
      show();
      window.VeriLink.onLogin(function () {
        if (returning) { returning = false; location.hash = '#creator'; }
        show();
      });
      if (returning) setTimeout(function () {
        if (!returning) return;
        returning = false;
        location.hash = '#creator';
        $('si-m').textContent = "Sign-in didn't finish. Please try again in this same browser.";
      }, 8000);
    };
    s.onerror = function () { loaded = false; $('si-m').textContent = 'VeriLink could not be reached. Please try again in a minute.'; };
    document.head.appendChild(s);
  }

  /* leaving is part of signing in: the file uses standard OpenID Connect names */
  $('si-take').onclick = function () {
    var u = window.VeriLink.getUser();
    if (!u) return show();
    var f = { exported: new Date().toISOString(), from: 'https://creatorcopia.com', identity: { iss: 'https://app.veri-link.com', sub: u.sub, email: u.email, name: u.name, given_name: u.given_name, family_name: u.family_name } };
    var a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(f, null, 2)], { type: 'application/json' }));
    a.href = url; a.download = 'my-creatorcopia-identity.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    $('si-m').textContent = 'Saved to your downloads.';
  };

  $('si-btn').addEventListener('click', function () { setTimeout(show, 50); });
  var page = function () { if (location.hash === '#creator') load(); };
  addEventListener('hashchange', page);
  if (returning) load(); else page();
})();
