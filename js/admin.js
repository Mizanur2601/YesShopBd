/* ===== YES SHOP BD — admin.js =====
   Firebase Auth + Realtime Database।
   ডাটা: /orders/{orderNo}  (গ্রাহক সাইট থেকে লেখে, শুধু admin পড়তে পারে)
         /stock/{productId}_{variantIndex}  (সবাই পড়তে পারে, শুধু admin লিখতে পারে)
   কনফার্ম/শিপড/ডেলিভারড হলে স্টক কমে; বাতিল/রিটার্ন/নতুন এ ফিরলে স্টক ফেরত আসে। */
(function () {
  'use strict';
  var C = window.BOOKMARKO_CONFIG || {}, F = C.firebase || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var BN = '০১২৩৪৫৬৭৮৯';
  var bn = function (n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); };
  var money = function (n) { return '৳' + bn(Math.round(n || 0).toLocaleString('en-US')); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmtDate = function (ts) { return ts ? new Date(ts).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'; };

  var ST = {
    received:  { l: 'নতুন',      c: 'st-new'  },
    confirmed: { l: 'কনফার্ম',   c: 'st-conf' },
    shipped:   { l: 'শিপড',      c: 'st-ship' },
    delivered: { l: 'ডেলিভারড',  c: 'st-del'  },
    cancelled: { l: 'বাতিল',     c: 'st-can'  },
    returned:  { l: 'রিটার্ন',    c: 'st-ret'  }
  };
  var ORDER_KEYS = ['received', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
  var DEDUCT = ['confirmed', 'shipped', 'delivered'];   // এই স্ট্যাটাসে স্টক কাটা থাকে ও টাকা "কনফার্ম" ধরা হয়
  var LOW = 5;

  /* ---------- setup guard ---------- */
  var ADM = window.ADM = { render: {}, ready: false };
  if (!F.apiKey || !F.databaseURL || !window.firebase) { $('#setup').hidden = false; return; }
  firebase.initializeApp(F);
  var auth = firebase.auth(), db = firebase.database();
  var storage = null; try { if (F.storageBucket && firebase.storage) storage = firebase.storage(); } catch (e) { }

  /* ---------- state ---------- */
  var orders = {}, stock = {}, draft = {}, period = 'all', busy = {}, first = true, tab = 'dash';
  var siteRaw = {}, siteTs = 0;   // Firebase siteConfig (admin এর সেভ করা, parse করা)
  var TABS = ['dash', 'orders', 'stock', 'products', 'site'];

  /* ---------- catalog helpers (js/config.js থেকে) ---------- */
  function variantsOf(p) { return (p.variants && p.variants.length) ? p.variants : [{ name: '', price: p.price, stock: p.stock }]; }
  var isObj = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };
  var clone = function (x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); };
  function parseSite(raw) { var o = {}; Object.keys(raw || {}).forEach(function (k) { if (k.charAt(0) === '_') return; try { o[k] = JSON.parse(raw[k]); } catch (e) { } }); return o; }
  function eff(key) { // সেভ করা মান; না থাকলে config.js এর ডিফল্ট
    var d = C[key], v = siteRaw[key];
    if (v === undefined || v === null) return clone(d);
    if (isObj(v) && isObj(d) && key !== 'coupons') return Object.assign({}, clone(d), v);
    return v;
  }
  var CAT = [];
  function rebuildCat() { CAT = (eff('products') || []).map(function (p) { return { id: p.id, title: p.title, variants: variantsOf(p) }; }); }
  rebuildCat();
  function cfgStock(key) {
    var i = key.lastIndexOf('_'), id = key.slice(0, i), vi = +key.slice(i + 1);
    var p = CAT.filter(function (x) { return x.id === id; })[0];
    var v = p && p.variants[vi]; return v && v.stock != null ? +v.stock : 99;
  }
  function liveStock(key) { return typeof stock[key] === 'number' ? stock[key] : cfgStock(key); }
  function itemKey(it) {
    if (it.vi != null) return it.id + '_' + it.vi;
    var p = CAT.filter(function (x) { return x.id === it.id; })[0], vi = 0;
    if (p) p.variants.forEach(function (v, i) { if ((v.name || '') === (it.variant || '')) vi = i; });
    return it.id + '_' + vi;
  }
  function itemsOf(o) { var a = o.items || []; return Array.isArray(a) ? a : Object.keys(a).map(function (k) { return a[k]; }); }
  function level(n) { return n <= 0 ? 'out' : n <= LOW ? 'low' : 'ok'; }
  var LVL = { ok: 'আছে', low: 'কম', out: 'শেষ' };

  /* ---------- toast ---------- */
  var tt; function toast(m, t) { var e = $('#toast'); e.textContent = m; e.className = 'toast on ' + (t || ''); clearTimeout(tt); tt = setTimeout(function () { e.className = 'toast'; }, 3200); }

  /* ---------- auth ---------- */
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault(); $('#lgErr').textContent = ''; var b = $('#lgBtn'); b.disabled = true; b.textContent = 'অপেক্ষা করুন…';
    auth.signInWithEmailAndPassword($('#lgEmail').value.trim(), $('#lgPass').value).catch(function (err) {
      var m = { 'auth/invalid-credential': 'ইমেইল বা পাসওয়ার্ড ভুল।', 'auth/wrong-password': 'ইমেইল বা পাসওয়ার্ড ভুল।', 'auth/user-not-found': 'ইমেইল বা পাসওয়ার্ড ভুল।', 'auth/too-many-requests': 'অনেকবার চেষ্টা হয়েছে, একটু পরে আবার চেষ্টা করুন।' }[err.code];
      $('#lgErr').textContent = m || ('লগইন হয়নি: ' + (err.code || err.message));
    }).then(function () { b.disabled = false; b.textContent = 'লগইন'; });
  });
  $('#logoutBtn').addEventListener('click', function () { auth.signOut(); });

  var refs = [];
  auth.onAuthStateChanged(function (u) {
    refs.forEach(function (r) { r.off(); }); refs = [];
    if (!u) { $('#app').hidden = true; $('#login').hidden = false; orders = {}; stock = {}; first = true; return; }
    $('#login').hidden = true; $('#app').hidden = false; $('#banner').hidden = true;
    var ro = db.ref('orders'), rs = db.ref('stock'), rc = db.ref('siteConfig'); refs = [ro, rs, rc];
    rc.on('value', function (s) { var v = s.val() || {}; siteTs = v._ts || 0; siteRaw = parseSite(v); rebuildCat(); renderAll(); if (ADM.onSite) ADM.onSite(); });
    ro.on('value', function (s) {
      var prev = orders; orders = s.val() || {};
      if (!first) Object.keys(orders).forEach(function (k) { if (!prev[k] && orders[k].status === 'received') toast('নতুন অর্ডার: ' + k + ' • ' + money(orders[k].total), 'good'); });
      first = false; renderAll();
    }, function (err) {
      var b = $('#banner'); b.hidden = false;
      b.textContent = 'অর্ডার পড়া যাচ্ছে না (' + (err.code || err.message) + ')। Firebase Rules এ আপনার Admin UID বসানো হয়েছে কিনা দেখুন।';
    });
    rs.on('value', function (s) { stock = s.val() || {}; renderAll(); });
  });

  /* ---------- tabs / period ---------- */
  function setTab(t) {
    tab = t;
    $$('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); });
    TABS.forEach(function (x) { var e = $('#tab-' + x); if (e) e.hidden = x !== t; });
    $('#periodBar').hidden = ['stock', 'products', 'site'].indexOf(t) >= 0;
    try { history.replaceState(null, '', '#' + t); } catch (e) { }
    renderAll();
  }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) setTab(b.dataset.tab); });
  $('#periodBar').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return; period = b.dataset.p;
    $$('#periodBar button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderAll();
  });
  var h = (location.hash || '').slice(1); if (TABS.indexOf(h) >= 0) setTimeout(function () { setTab(h); }, 0);

  /* ---------- data helpers ---------- */
  function list() { return Object.keys(orders).map(function (k) { var o = orders[k]; o.no = o.no || k; o.status = o.status || 'received'; return o; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); }
  function inPeriod(o) {
    if (period === 'all') return true;
    var d = new Date(); d.setHours(0, 0, 0, 0);
    if (period === '7') d.setDate(d.getDate() - 6); else if (period === '30') d.setDate(d.getDate() - 29);
    return (o.ts || 0) >= d.getTime();
  }
  function sum(a) { return a.reduce(function (n, o) { return n + (+o.total || 0); }, 0); }

  /* ---------- render: dashboard ---------- */
  function renderDash() {
    var L = list().filter(inPeriod);
    var by = {}; ORDER_KEYS.forEach(function (k) { by[k] = L.filter(function (o) { return o.status === k; }); });
    var conf = L.filter(function (o) { return DEDUCT.indexOf(o.status) >= 0; });
    var lost = by.cancelled.concat(by.returned);
    $('#kpi').innerHTML =
      kpi('c1', 'মোট অর্ডার', bn(L.length), 'সব স্ট্যাটাস মিলিয়ে') +
      kpi('c2', 'নতুন (কনফার্মের অপেক্ষায়)', bn(by.received.length), money(sum(by.received))) +
      kpi('c3', 'কনফার্ম অর্ডার', bn(conf.length), 'কনফার্ম + শিপড + ডেলিভারড') +
      kpi('c3', 'কনফার্ম অর্ডারের টাকা', money(sum(conf)), 'ডেলিভারি চার্জসহ') +
      kpi('c4', 'ডেলিভারড (হাতে পাওয়া)', money(sum(by.delivered)), bn(by.delivered.length) + 'টি অর্ডার') +
      kpi('c5', 'বাতিল / রিটার্ন', bn(lost.length), money(sum(lost)) + ' হারানো') +
      kpi('c6', 'গড় অর্ডার ভ্যালু', money(conf.length ? sum(conf) / conf.length : 0), 'কনফার্ম অর্ডারের');

    /* 14-day chart (period এর উপর নির্ভর করে না) */
    var days = [], now = new Date(); now.setHours(0, 0, 0, 0);
    for (var i = 13; i >= 0; i--) { var d = new Date(now); d.setDate(d.getDate() - i); days.push({ t: d.getTime(), n: d.getDate(), v: 0, c: 0 }); }
    list().forEach(function (o) {
      if (DEDUCT.indexOf(o.status) < 0) return;
      var od = new Date(o.ts || 0); od.setHours(0, 0, 0, 0);
      days.forEach(function (x) { if (x.t === od.getTime()) { x.v += +o.total || 0; x.c++; } });
    });
    var mx = Math.max.apply(null, days.map(function (x) { return x.v; }).concat([1]));
    $('#chart').innerHTML = days.map(function (x) {
      return '<div class="cb" title="' + esc(money(x.v)) + ' • ' + bn(x.c) + 'টি"><i>' + (x.c ? bn(x.c) : '') + '</i><div class="bar1" style="height:' + Math.max(2, Math.round(x.v / mx * 120)) + 'px"></div><span>' + bn(x.n) + '</span></div>';
    }).join('');

    /* stock summary */
    var rows = []; CAT.forEach(function (p) { p.variants.forEach(function (v, i) { var k = p.id + '_' + i, n = liveStock(k); rows.push({ t: p.title + (v.name ? ' — ' + v.name : ''), n: n, l: level(n) }); }); });
    var cnt = { ok: 0, low: 0, out: 0 }; rows.forEach(function (r) { cnt[r.l]++; });
    var units = rows.reduce(function (a, r) { return a + r.n; }, 0);
    var alert = rows.filter(function (r) { return r.l !== 'ok'; }).sort(function (a, b) { return a.n - b.n; }).slice(0, 8);
    $('#stockSum').innerHTML =
      '<div class="rowl"><span>মোট আইটেম (ভ্যারিয়েন্টসহ)</span><b>' + bn(rows.length) + '</b></div>' +
      '<div class="rowl"><span>মোট স্টক পিস</span><b>' + bn(units) + '</b></div>' +
      '<div class="rowl"><span>স্টকে আছে</span><b>' + bn(cnt.ok) + '</b></div>' +
      '<div class="rowl"><span>কম (≤' + bn(LOW) + ')</span><b>' + bn(cnt.low) + '</b></div>' +
      '<div class="rowl"><span>শেষ</span><b>' + bn(cnt.out) + '</b></div>' +
      (alert.length ? '<h2 style="margin-top:12px;font-size:14px">⚠ স্টক কম / শেষ</h2>' + alert.map(function (r) { return '<div class="rowl"><span>' + esc(r.t) + '</span><span class="pill lvl-' + r.l + '">' + (r.n <= 0 ? 'শেষ' : bn(r.n) + 'টি') + '</span></div>'; }).join('') : '');

    /* top products */
    var agg = {};
    L.filter(function (o) { return ['cancelled', 'returned'].indexOf(o.status) < 0; }).forEach(function (o) {
      itemsOf(o).forEach(function (it) {
        var k = itemKey(it), a = agg[k] || (agg[k] = { t: it.title + (it.variant ? ' — ' + it.variant : ''), q: 0, v: 0 });
        a.q += +it.qty || 0; a.v += +it.line || (+it.price || 0) * (+it.qty || 0);
      });
    });
    var top = Object.keys(agg).map(function (k) { return agg[k]; }).sort(function (a, b) { return b.q - a.q; }).slice(0, 6);
    $('#topProd').innerHTML = top.length ? top.map(function (a) { return '<div class="rowl"><span>' + esc(a.t) + '</span><span><b>' + bn(a.q) + 'টি</b> <small class="muted">' + money(a.v) + '</small></span></div>'; }).join('') : '<div class="empty">এই সময়ে কোনো বিক্রি নেই</div>';

    /* status breakdown */
    $('#stBreak').innerHTML = ORDER_KEYS.map(function (k) { return '<div class="rowl"><span class="pill ' + ST[k].c + '">' + ST[k].l + '</span><span><b>' + bn(by[k].length) + '</b> <small class="muted">' + money(sum(by[k])) + '</small></span></div>'; }).join('');
  }
  function kpi(c, t, v, s) { return '<div class="k ' + c + '"><small>' + esc(t) + '</small><b>' + esc(v) + '</b><em>' + esc(s || '') + '</em></div>'; }

  /* ---------- render: orders ---------- */
  function filteredOrders() {
    var q = ($('#oSearch').value || '').trim().toLowerCase(), st = $('#oStatus').value;
    return list().filter(inPeriod).filter(function (o) {
      if (st && o.status !== st) return false;
      if (!q) return true;
      var c = o.cust || {};
      return (o.no + ' ' + (c.name || '') + ' ' + (c.phone || '')).toLowerCase().indexOf(q) >= 0;
    });
  }
  function renderOrders() {
    var sel = $('#oStatus'); if (!sel.options.length) sel.innerHTML = '<option value="">সব স্ট্যাটাস</option>' + ORDER_KEYS.map(function (k) { return '<option value="' + k + '">' + ST[k].l + '</option>'; }).join('');
    var L = filteredOrders(), newN = list().filter(function (o) { return o.status === 'received'; }).length;
    var bd = $('#newBadge'); bd.hidden = !newN; bd.textContent = bn(newN);
    $('#orderList').innerHTML = L.length ? L.slice(0, 300).map(function (o) {
      var c = o.cust || {}, its = itemsOf(o).map(function (i) { return i.title + (i.variant ? ' (' + i.variant + ')' : '') + ' ×' + bn(i.qty); }).join(', ');
      return '<div class="oc' + (o.status === 'received' ? ' new' : '') + '" data-no="' + esc(o.no) + '"><div class="oc-t"><b>' + esc(o.no) + '</b><span class="pill ' + (ST[o.status] || ST.received).c + '">' + (ST[o.status] || ST.received).l + '</span></div>' +
        '<div>' + esc(c.name) + ' • ' + esc(c.phone) + ' • ' + esc(c.district) + '</div><small>' + esc(its) + '</small>' +
        '<div class="oc-b"><small>' + esc(fmtDate(o.ts)) + ' • ' + esc(o.payName || '') + '</small><b>' + money(o.total) + '</b></div></div>';
    }).join('') : '<div class="empty">কোনো অর্ডার পাওয়া যায়নি</div>';
  }
  $('#oSearch').addEventListener('input', renderOrders);
  $('#oStatus').addEventListener('change', renderOrders);
  $('#orderList').addEventListener('click', function (e) { var c = e.target.closest('[data-no]'); if (c) openModal(c.dataset.no); });

  /* ---------- order modal ---------- */
  var openNo = null;
  function integrity(o) {
    var w = [], its = itemsOf(o), calc = its.reduce(function (n, i) { return n + (+i.price || 0) * (+i.qty || 0); }, 0);
    if (calc !== +o.sub) w.push('আইটেমের যোগফল (' + money(calc) + ') সাবটোটালের (' + money(o.sub) + ') সাথে মেলেনি।');
    its.forEach(function (i) {
      var p = CAT.filter(function (x) { return x.id === i.id; })[0], k = itemKey(i), vi = +k.slice(k.lastIndexOf('_') + 1), v = p && p.variants[vi];
      if (!p) w.push('"' + i.title + '" এখন ক্যাটালগে নেই।'); else if (v && +v.price !== +i.price) w.push('"' + i.title + '" এর দাম এখন ' + money(v.price) + ', অর্ডারে ' + money(i.price) + '।');
    });
    return w;
  }
  function openModal(no) {
    var o = orders[no]; if (!o) return; openNo = no; var c = o.cust || {}, st = o.status || 'received', its = itemsOf(o), w = integrity(o);
    var ph = String(c.phone || '').replace(/\D/g, '');
    $('#mBody').innerHTML =
      '<h3>' + esc(o.no) + '</h3><span class="pill ' + (ST[st] || ST.received).c + '">' + (ST[st] || ST.received).l + '</span> <small class="muted">' + esc(fmtDate(o.ts)) + '</small>' +
      (w.length ? '<div class="warnbox">⚠ ' + w.map(esc).join('<br>⚠ ') + '</div>' : '') +
      '<div class="kv"><span>নাম</span><b>' + esc(c.name) + '</b><span>ফোন</span><b>' + esc(c.phone) + '</b>' +
      '<span>জেলা / থানা</span><b>' + esc(c.district) + ' / ' + esc(c.upazila) + '</b><span>ঠিকানা</span><b>' + esc(c.address) + '</b>' +
      (c.email ? '<span>ইমেইল</span><b>' + esc(c.email) + '</b>' : '') + (c.note ? '<span>নোট</span><b>' + esc(c.note) + '</b>' : '') +
      '<span>পেমেন্ট</span><b>' + esc(o.payName) + (o.trx ? ' • TrxID: ' + esc(o.trx) : '') + '</b></div>' +
      '<div class="links"><a href="tel:' + esc(ph) + '">📞 কল</a><a href="https://wa.me/88' + esc(ph) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
      '<div class="its">' + its.map(function (i) {
        var k = itemKey(i); return '<div class="rowl"><span>' + esc(i.title) + (i.variant ? ' <small class="muted">(' + esc(i.variant) + ')</small>' : '') + ' × ' + bn(i.qty) + '<br><small class="muted">স্টক এখন: ' + bn(liveStock(k)) + '</small></span><b>' + money(i.line) + '</b></div>';
      }).join('') +
      '<div class="rowl tot"><span>সাবটোটাল</span><b>' + money(o.sub) + '</b></div>' + (o.disc ? '<div class="rowl tot"><span>কুপন (' + esc(o.coupon) + ')</span><b>−' + money(o.disc) + '</b></div>' : '') +
      '<div class="rowl tot"><span>ডেলিভারি</span><b>' + (o.ship ? money(o.ship) : 'ফ্রি') + '</b></div><div class="rowl tot"><span><b>সর্বমোট</b></span><b>' + money(o.total) + '</b></div></div>' +
      '<div class="acts">' + [['confirmed', 'ok', 'কনফার্ম করুন'], ['shipped', 'info', 'শিপড'], ['delivered', 'ok', 'ডেলিভারড'], ['cancelled', 'bad', 'বাতিল'], ['returned', 'warn', 'রিটার্ন'], ['received', 'ghost', 'নতুন এ ফেরান']].map(function (a) {
        return '<button class="btn ' + (a[1] === 'ghost' ? 'ghost' : a[1]) + ' sm" data-st="' + a[0] + '"' + (st === a[0] || busy[no] ? ' disabled' : '') + '>' + a[2] + '</button>';
      }).join('') + '</div>' +
      '<p class="hint" style="margin-top:10px">' + (o.stockDeducted ? '✔ এই অর্ডারের স্টক কাটা হয়েছে।' : 'স্টক এখনো কাটা হয়নি (কনফার্ম করলে কাটবে)।') + '</p>';
    $('#modal').hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeModal() { $('#modal').hidden = true; openNo = null; document.body.style.overflow = ''; }
  $('#mClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  $('#mBody').addEventListener('click', function (e) { var b = e.target.closest('button[data-st]'); if (b && openNo) setStatus(openNo, b.dataset.st); });

  /* ---------- status change + stock logic ---------- */
  function adjustStock(items, sign) {
    var tally = {}; // একই আইটেম একাধিকবার থাকলে একসাথে
    items.forEach(function (it) { var k = itemKey(it); tally[k] = (tally[k] || 0) + (+it.qty || 0); });
    return Promise.all(Object.keys(tally).map(function (k) {
      return db.ref('stock/' + k).transaction(function (cur) {
        if (cur === null || cur === undefined) cur = cfgStock(k);
        return Math.max(0, cur + sign * tally[k]);
      });
    }));
  }
  function setStatus(no, st) {
    var o = orders[no]; if (!o || busy[no]) return;
    var wasD = !!o.stockDeducted, wantD = DEDUCT.indexOf(st) >= 0, its = itemsOf(o);
    if (wantD && !wasD) {
      var short = its.filter(function (i) { return liveStock(itemKey(i)) < (+i.qty || 0); });
      if (short.length && !confirm('স্টক কম আছে: ' + short.map(function (i) { return i.title + ' (আছে ' + liveStock(itemKey(i)) + ', লাগবে ' + i.qty + ')'; }).join(', ') + '\nতবুও কনফার্ম করবেন?')) return;
    }
    if (['cancelled', 'returned'].indexOf(st) >= 0 && !confirm('অর্ডার "' + (ST[st].l) + '" করবেন?')) return;
    busy[no] = true; if (openNo === no) openModal(no);
    var p = Promise.resolve();
    if (wantD && !wasD) p = adjustStock(its, -1); else if (!wantD && wasD) p = adjustStock(its, +1);
    p.then(function () { return db.ref('orders/' + no).update({ status: st, statusAt: Date.now(), stockDeducted: wantD }); })
      .then(function () { toast(no + ' → ' + ST[st].l, 'good'); })
      .catch(function (err) { toast('সেভ হয়নি: ' + (err.code || err.message), 'bad'); })
      .then(function () { delete busy[no]; if (openNo === no) openModal(no); });
  }

  /* ---------- render: stock ---------- */
  function renderStock() {
    var h = '<thead><tr><th>পণ্য / ভ্যারিয়েন্ট</th><th class="cfg">কনফিগ</th><th>লাইভ স্টক</th><th>অবস্থা</th><th></th></tr></thead><tbody>';
    CAT.forEach(function (p) {
      h += '<tr class="ph"><td colspan="5">' + esc(p.title) + '</td></tr>';
      p.variants.forEach(function (v, i) {
        var k = p.id + '_' + i, live = liveStock(k), val = draft[k] != null ? draft[k] : live, lv = level(live);
        h += '<tr><td>' + esc(v.name || 'স্ট্যান্ডার্ড') + '</td><td class="muted cfg">' + bn(cfgStock(k)) + '</td>' +
          '<td><input class="stk' + (draft[k] != null && +draft[k] !== live ? ' dirty' : '') + '" type="number" min="0" inputmode="numeric" data-k="' + esc(k) + '" value="' + esc(val) + '"></td>' +
          '<td><span class="pill lvl-' + lv + '">' + LVL[lv] + '</span>' + (typeof stock[k] !== 'number' ? ' <small class="muted">(Firebase এ নেই)</small>' : '') + '</td>' +
          '<td><button class="btn ghost sm" data-save="' + esc(k) + '">সেভ</button></td></tr>';
      });
    });
    $('#stockTbl').innerHTML = h + '</tbody>';
  }
  $('#stockTbl').addEventListener('input', function (e) {
    var i = e.target.closest('input[data-k]'); if (!i) return; draft[i.dataset.k] = i.value; i.classList.toggle('dirty', +i.value !== liveStock(i.dataset.k));
  });
  $('#stockTbl').addEventListener('click', function (e) { var b = e.target.closest('[data-save]'); if (b) saveStock([b.dataset.save]); });
  $('#saveAllStock').addEventListener('click', function () { saveStock(Object.keys(draft)); });
  function saveStock(keys) {
    var up = {}; keys.forEach(function (k) { var n = parseInt(draft[k], 10); if (draft[k] != null && !isNaN(n) && n >= 0 && n !== liveStock(k)) up['stock/' + k] = n; });
    if (!Object.keys(up).length) { toast('কোনো পরিবর্তন নেই'); return; }
    db.ref().update(up).then(function () { keys.forEach(function (k) { delete draft[k]; }); toast(bn(Object.keys(up).length) + 'টি স্টক সেভ হয়েছে', 'good'); })
      .catch(function (err) { toast('সেভ হয়নি: ' + (err.code || err.message), 'bad'); });
  }
  $('#seedStock').addEventListener('click', function () {
    var up = {}; CAT.forEach(function (p) { p.variants.forEach(function (v, i) { var k = p.id + '_' + i; if (typeof stock[k] !== 'number') up['stock/' + k] = cfgStock(k); }); });
    if (!Object.keys(up).length) { toast('সব স্টক আগে থেকেই Firebase এ আছে'); return; }
    db.ref().update(up).then(function () { toast('স্টক চালু হয়েছে', 'good'); }).catch(function (err) { toast('হয়নি: ' + (err.code || err.message), 'bad'); });
  });

  /* ---------- CSV ---------- */
  $('#csvBtn').addEventListener('click', function () {
    var L = filteredOrders(); if (!L.length) { toast('এক্সপোর্ট করার মতো অর্ডার নেই'); return; }
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = [['অর্ডার নং', 'তারিখ', 'নাম', 'ফোন', 'জেলা', 'থানা', 'ঠিকানা', 'পণ্য', 'সাবটোটাল', 'ছাড়', 'ডেলিভারি', 'সর্বমোট', 'পেমেন্ট', 'TrxID', 'স্ট্যাটাস']];
    L.forEach(function (o) { var c = o.cust || {}; rows.push([o.no, new Date(o.ts || 0).toLocaleString('en-GB'), c.name, c.phone, c.district, c.upazila, c.address, itemsOf(o).map(function (i) { return i.title + (i.variant ? ' (' + i.variant + ')' : '') + ' x' + i.qty; }).join(' | '), o.sub, o.disc || 0, o.ship || 0, o.total, o.payName, o.trx || '', (ST[o.status] || ST.received).l]); });
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'orders-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  });

  /* ---------- admin-site.js এর জন্য shared API ---------- */
  Object.assign(ADM, { ready: true, C: C, F: F, db: db, storage: storage, $: $, $$: $$, esc: esc, bn: bn, money: money, toast: toast, eff: eff, clone: clone, isObj: isObj,
    site: function () { return siteRaw; }, siteTs: function () { return siteTs; }, stock: function () { return stock; }, liveStock: liveStock, cfgStock: cfgStock, variantsOf: variantsOf, level: level, LVL: LVL, renderAll: renderAll });

  /* ---------- render all ---------- */
  function renderAll() {
    if (tab === 'dash') renderDash();
    if (ADM.render[tab]) ADM.render[tab]();
    renderOrders();
    if (tab === 'stock') { var ae = document.activeElement; if (!(ae && ae.classList && ae.classList.contains('stk'))) renderStock(); }
    if (openNo && !$('#modal').hidden && !busy[openNo]) openModal(openNo);
  }
})();
