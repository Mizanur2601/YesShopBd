/* ===== boot.js — Firebase "siteConfig" (admin panel থেকে সেভ করা) → config এর উপর বসিয়ে তারপর সাইট চালু =====
   Firebase বন্ধ থাকলে বা পাওয়া না গেলে js/config.js এর ডিফল্টেই সাইট চলে। */
(function () {
  'use strict';
  var C = window.BOOKMARKO_CONFIG, F = C.firebase || {}, CACHE = 'yes_siteconfig_v1';
  var APP = ['js/app.js', 'js/qrcode.js', 'js/hero-fix.js'];
  var BNUM = '০১২৩৪৫৬৭৮৯';
  var isObj = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var hex = function (x) { return /^#[0-9a-f]{6}$/i.test(x || '') ? x : null; };
  var LIVE = window.__LIVE = {};

  /* ---------- merge ---------- */
  var DOM_KEYS = ['theme', 'sections', 'heads', 'steps'];
  function merge(sc) {
    Object.keys(sc || {}).forEach(function (k) {
      if (k.charAt(0) === '_' || k === 'firebase') return;
      var v; try { v = JSON.parse(sc[k]); } catch (e) { return; }
      if (v === null || v === undefined) return;
      if (DOM_KEYS.indexOf(k) >= 0) { LIVE[k] = v; return; }
      if (isObj(v) && isObj(C[k]) && k !== 'coupons') C[k] = Object.assign({}, C[k], v); else C[k] = v;
    });
  }

  /* ---------- DOM-level overrides ---------- */
  function title2html(t) { return esc(t).replace(/\{\{(.*?)\}\}/g, '<em>$1</em>'); }
  function early() {
    var th = LIVE.theme;
    if (th) {
      var r = document.documentElement.style, p = hex(th.primary), a = hex(th.accent), d = hex(th.dark);
      if (p) ['--ind', '--teak', '--org', '--red'].forEach(function (v) { r.setProperty(v, p); });
      if (a) ['--cy', '--oak', '--gold'].forEach(function (v) { r.setProperty(v, a); });
      if (d) ['--navy', '--navy2', '--walnut'].forEach(function (v) { r.setProperty(v, d); });
      if (p || a) {
        var P = p || '#2d1fc0', A = a || '#32cae8';
        r.setProperty('--grad', 'linear-gradient(135deg,' + P + ' 0%,color-mix(in srgb,' + P + ' 75%,' + A + ') 55%,' + A + ' 100%)');
      }
      var tc = document.querySelector('meta[name=theme-color]'); if (tc && (d || p)) tc.content = d || p;
    }
    var hd = LIVE.heads;
    if (isObj(hd)) Object.keys(hd).forEach(function (id) {
      var sec = document.getElementById(id), h = hd[id]; if (!sec || !isObj(h)) return;
      var box = sec.querySelector('.sec-head'); if (!box) return;
      var ey = box.querySelector('.eyebrow'); if (ey && h.eyebrow != null) ey.textContent = h.eyebrow;
      var h2 = box.querySelector('h2'); if (h2 && h.title && id !== 'products') h2.innerHTML = title2html(h.title);
      if (h.sub != null) {
        var p = box.querySelector('p');
        if (h.sub === '') { if (p) p.remove(); }
        else if (p) p.textContent = h.sub; else { p = document.createElement('p'); p.textContent = h.sub; box.appendChild(p); }
      }
    });
    if (Array.isArray(LIVE.steps)) {
      var g = document.querySelector('#steps .steps-grid');
      if (g) g.innerHTML = LIVE.steps.map(function (s, i) { return '<div class="step reveal"><i>' + String(i + 1).replace(/\d/g, function (d) { return BNUM[d]; }) + '</i><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div>'; }).join('');
    }
    var b = C.brand || {};
    var md = document.querySelector('meta[name=description]'); if (md && b.description) md.content = b.description;
    var og = document.querySelector('meta[property="og:title"]'); if (og && b.name) og.content = b.name + (b.tagline ? ' — ' + b.tagline : '');
  }
  function late() { // app চালু হওয়ার পর section দেখানো/লুকানো
    var s = LIVE.sections; if (!isObj(s)) return;
    Object.keys(s).forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      if (s[id] === false) el.style.display = 'none'; else if (el.style.display === 'none') el.style.display = '';
    });
  }

  /* ---------- load app scripts in order ---------- */
  function start(sc) {
    try { if (sc) merge(sc); early(); } catch (e) { console.error('siteConfig', e); }
    (function next(i) {
      if (i >= APP.length) { try { late(); } catch (e) { } return; }
      var s = document.createElement('script'); s.src = APP[i];
      s.onload = s.onerror = function () { next(i + 1); };
      document.body.appendChild(s);
    })(0);
  }

  if (!F.databaseURL || !/^https:\/\//.test(F.databaseURL)) return start(null);
  var done = false, cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { }
  function fin(sc, fresh) {
    if (done) return; done = true; clearTimeout(timer);
    if (fresh) { try { localStorage.setItem(CACHE, JSON.stringify(sc)); } catch (e) { } }
    start(sc || cached);
  }
  var timer = setTimeout(function () { fin(null, false); }, 3000);
  fetch(F.databaseURL.replace(/\/+$/, '') + '/siteConfig.json')
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (j) { fin(j || {}, true); }, function () { fin(null, false); });
})();
