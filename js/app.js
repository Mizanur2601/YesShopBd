/* ===== BOOKMARKO — app.js =====
   সব content js/config.js থেকে আসে। এখানে শুধু logic। */
(function () {
  'use strict';
  var C = window.BOOKMARKO_CONFIG;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  if (!C || !Array.isArray(C.products)) {
    document.body.innerHTML = '<div style="padding:60px 20px;text-align:center;font-family:sans-serif"><h2>কনফিগারেশন লোড হয়নি</h2><p>js/config.js ফাইলটি ঠিকভাবে যুক্ত আছে কি না দেখুন।</p><button onclick="location.reload()" style="margin-top:16px;padding:12px 24px;border-radius:12px;border:0;background:#8a4b22;color:#fff;font-size:16px;cursor:pointer">আবার চেষ্টা করুন</button></div>';
    return;
  }

  /* ---------- helpers ---------- */
  var BNUM = '০১২৩৪৫৬৭৮৯';
  var bn = function (n) { return String(n).replace(/\d/g, function (d) { return BNUM[d]; }); };
  var CUR = C.brand.currency || '৳';
  var money = function (n) { return CUR + bn(Math.round(n).toLocaleString('en-US')); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  var ic = function (n, c) { return '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var K = { cart: 'bookmarko_cart_v1', coupon: 'bookmarko_coupon_v1', zone: 'bookmarko_zone_v1', viewed: 'bookmarko_viewed_v1', orders: 'bookmarko_orders_v1', cust: 'bookmarko_cust_v1', news: 'bookmarko_news_v1' };

  /* ---------- products ---------- */
  var PRODUCTS = C.products.map(function (p) {
    var variants = (p.variants && p.variants.length) ? p.variants : [{ name: '', price: p.price, oldPrice: p.oldPrice, stock: p.stock }];
    variants = variants.map(function (v) { return { name: v.name || '', price: +v.price || 0, oldPrice: +v.oldPrice || 0, stock: v.stock == null ? 99 : +v.stock }; });
    return Object.assign({}, p, { variants: variants, variantLabel: p.variantLabel || 'ভার্সন', images: p.images || [], badges: p.badges || [], specs: p.specs || [], colors: p.colors || ['#7c3aed', '#06b6d4'] });
  });
  var getP = function (id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; };
  var defV = function (p) { // cheapest in-stock variant index
    var best = -1;
    p.variants.forEach(function (v, i) { if (v.stock > 0 && (best < 0 || v.price < p.variants[best].price)) best = i; });
    return best < 0 ? 0 : best;
  };
  var inStock = function (p) { return p.variants.some(function (v) { return v.stock > 0; }); };
  var pct = function (v) { return v.oldPrice > v.price ? Math.round((1 - v.price / v.oldPrice) * 100) : 0; };

  /* ---------- state ---------- */
  var S = { spv: {},
    cart: store.get(K.cart, []),
    coupon: store.get(K.coupon, ''),
    zone: store.get(K.zone, 'in'),
    cat: 'all', q: '', sort: 'default',
    compare: [],
    viewed: store.get(K.viewed, []),
    pm: { id: null, v: 0, qty: 1, img: 0 },
    couponMsg: null, couponDraft: ''
  };
  S.cart = S.cart.filter(function (i) { return i && getP(i.id) && getP(i.id).variants[i.v]; });

  /* ---------- cover / media ---------- */
  function coverHTML(p, i) {
    var st = 'style="--c1:' + esc(p.colors[0]) + ';--c2:' + esc(p.colors[1]) + '"';
    var dv = p.variants[defV(p)];
    if (i === 1) {
      return '<div class="cover back" ' + st + '><div class="cover-spine"></div><div class="cover-in"><b>' + esc(p.title) + '</b><p>' + esc((p.desc || '').slice(0, 96)) + '…</p><em>' + money(dv.price) + '</em></div></div>';
    }
    if (i === 2) {
      var li = p.specs.slice(0, 4).map(function (s) { return '<li><span>' + esc(s[0]) + '</span><b>' + esc(s[1]) + '</b></li>'; }).join('');
      return '<div class="cover info" ' + st + '><div class="cover-spine"></div><div class="cover-in"><b>' + esc(p.title) + '</b><ul>' + li + '</ul><span>' + esc(p.author) + '</span></div></div>';
    }
    return '<div class="cover" ' + st + '><div class="cover-spine"></div><div class="cover-in"><small>' + esc(p.category) + '</small><b>' + esc(p.title) + '</b><span>' + esc(p.author) + '</span></div><i class="cover-mark">' + ic('sparkle') + '</i></div>';
  }
  function media(p, i) {
    i = i || 0;
    if (p.images[i]) return '<img class="media-img" src="' + esc(p.images[i]) + '" alt="' + esc(p.title) + '" loading="lazy" onerror="BM.imgFail(this,\'' + esc(p.id) + '\',' + i + ')">';
    return coverHTML(p, i);
  }
  window.BM = { imgFail: function (el, id, i) { var p = getP(id); if (p) el.outerHTML = coverHTML(p, i); } };

  /* ---------- WhatsApp ---------- */
  var WA = String(C.contact.whatsapp || '').replace(/\D/g, '');
  var waOK = /^\d{10,15}$/.test(WA);
  var waLink = function (text) { return waOK ? 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text || '') : '#'; };

  /* ---------- toast ---------- */
  function toast(msg, type) {
    var t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.innerHTML = ic(type === 'warn' ? 'info' : 'check') + '<span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 2600);
  }

  /* ---------- panels ---------- */
  var PANELS = {
    menu: ['#menuOverlay', '#mobileDrawer'], cart: ['#cartOverlay', '#cartDrawer'], search: ['#searchOverlay'],
    product: ['#productModal'], checkout: ['#checkoutModal'], confirm: ['#confirmModal'], compare: ['#compareModal'],
    track: ['#trackModal'], policy: ['#policyModal'], lightbox: ['#lightbox']
  };
  function isOpen(n) { return $(PANELS[n][PANELS[n].length - 1]).classList.contains('on'); }
  function setP(n, on) {
    PANELS[n].forEach(function (s) { var e = $(s); e.classList.toggle('on', on); e.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    document.body.classList.toggle('lock', Object.keys(PANELS).some(isOpen));
  }
  function closeP(n) { setP(n, false); }
  function openP(n) {
    Object.keys(PANELS).forEach(function (k) { if (k !== n && !(n === 'lightbox' && k === 'product')) setP(k, false); });
    setP(n, true);
    if (n === 'search') setTimeout(function () { $('#searchInput').focus(); }, 60);
  }

  /* ---------- logo ---------- */
  function logoHTML(light) {
    return '<span class="logo-mark"><img src="' + esc(C.brand.logo || 'img/logo.png') + '" alt="" onerror="this.parentElement.classList.add(\'noimg\');this.remove()"><b class="logo-fallback">Y</b></span><span class="logo-text"><b>' + esc(C.brand.name) + '</b><small>' + esc(C.brand.tagline) + '</small></span>';
  }

  /* ---------- static sections ---------- */
  var NL = C.navLabels || {};
  var NAV = [['home', NL.home || 'হোম'], ['spotlight', NL.spotlight || 'বিশেষ পণ্য'], ['products', NL.products || 'সব পণ্য'], ['why', NL.why || 'কেন আমরা'], ['faq', NL.faq || 'জিজ্ঞাসা']];

  function renderStatic() {
    var ct = C.contact;
    document.title = C.brand.name + ' — ' + C.brand.tagline;
    $('#announceText').innerHTML = ic('truck') + ' ' + esc(C.announcement || '');
    $('#announceText').style.display = 'inline-flex'; $('#announceText').style.gap = '8px'; $('#announceText').style.alignItems = 'center';
    $('#announcePhone').textContent = ct.phone; $('#announcePhone').href = 'tel:' + ct.phone.replace(/[^\d+]/g, '');
    $('#logoLink').innerHTML = logoHTML(); $('#drawerLogo').innerHTML = logoHTML();
    $('#navLinks').innerHTML = NAV.map(function (n) { return '<a href="#' + n[0] + '" data-spy="' + n[0] + '">' + n[1] + '</a>'; }).join('');
    $('#drawerNav').innerHTML = NAV.map(function (n) { return '<a href="#' + n[0] + '" data-close="menu">' + n[1] + ic('arrow') + '</a>'; }).join('') +
      '<a href="#faq" data-close="menu">সাধারণ জিজ্ঞাসা' + ic('arrow') + '</a><a href="#" data-open="track" data-close="menu">অর্ডার ট্র্যাকিং' + ic('arrow') + '</a>';
    $('#drawerFoot').innerHTML = '<a class="btn btn-wa btn-block" data-wa href="' + waLink('আসসালামু আলাইকুম, আমি ' + C.brand.name + ' সম্পর্কে জানতে চাই।') + '" target="_blank" rel="noopener">' + ic('chat') + 'WhatsApp এ কথা বলুন</a><a class="btn btn-outline btn-block" href="tel:' + esc(ct.phone.replace(/[^\d+]/g, '')) + '">' + ic('phone') + esc(ct.phone) + '</a>';

    /* hero */
    var h = C.hero;
    $('#heroBadge').textContent = h.badge;
    $('#heroTitle').innerHTML = esc(h.titleBefore) + ' <em>' + esc(h.titleHighlight) + '</em> ' + esc(h.titleAfter);
    $('#heroText').textContent = h.text;
    $('#heroCta1').innerHTML = esc(h.primaryCta) + ic('arrow');
    $('#heroCta2').lastElementChild.textContent = h.secondaryCta;
    $('#miniTrust').innerHTML = h.miniTrust.map(function (m) { return '<div><span>' + ic(m.icon) + '</span>' + esc(m.text) + '</div>'; }).join('');

    /* trust */
    $('#trustGrid').innerHTML = C.trust.map(function (t) {
      return '<div class="t-card"><div class="ico ' + esc(t.color) + '">' + ic(t.icon) + '</div><h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p></div>';
    }).join('');

    /* why */
    $('#whyGrid').innerHTML = C.why.map(function (w) {
      return '<div class="w-card reveal"><div class="ico">' + ic(w.icon) + '</div><h3>' + esc(w.title) + '</h3><p>' + esc(w.text) + '</p></div>';
    }).join('');

    /* payment */
    $('#payGrid').innerHTML = C.payments.map(function (p) {
      return '<div class="pay-card reveal' + (p.id === 'cod' ? ' cod' : '') + '"><div class="pay-logo pay-logo-img"><img src="' + esc(p.logo) + '" alt=""></div><h3>' + esc(p.name) + '</h3><p>' + esc(p.sub) + '</p></div>';
    }).join('');
    var d = C.delivery;
    $('#delivCards').innerHTML =
      '<div class="dc">' + ic('clock') + '<div><b>ডেলিভারি সময়</b><span>' + esc(d.estimate) + '</span></div></div>' +
      '<div class="dc">' + ic('truck') + '<div><b>ডেলিভারি চার্জ</b><span>ঢাকায় ' + money(d.insideDhaka) + ' • ঢাকার বাইরে ' + money(d.outsideDhaka) + '</span></div></div>' +
      '<div class="dc">' + ic('gift') + '<div><b>' + (d.freeOver > 0 ? 'ফ্রি ডেলিভারি' : 'ক্যাশ অন ডেলিভারি') + '</b><span>' + (d.freeOver > 0 ? money(d.freeOver) + ' বা তার বেশি অর্ডারে' : 'সারা বাংলাদেশে') + '</span></div></div>';

    /* about */
    $('#aboutTitle').textContent = C.about.title;
    $('#aboutText').innerHTML = C.about.paragraphs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    $('#aboutStats').innerHTML = C.about.stats.map(function (s) { return '<div class="stat"><b>' + esc(s.value) + '</b><span>' + esc(s.label) + '</span></div>'; }).join('');

    /* reviews */
    if (C.reviews && C.reviews.length) {
      $('#reviewGrid').innerHTML = C.reviews.map(function (r) {
        var st = '★★★★★'.slice(0, Math.max(1, Math.min(5, r.rating || 5))) + '☆☆☆☆☆'.slice(0, 5 - Math.max(1, Math.min(5, r.rating || 5)));
        return '<article class="rv reveal"><div class="stars" aria-label="' + (r.rating || 5) + ' স্টার">' + st + '</div><p>' + esc(r.text) + '</p><footer><span class="av">' + esc((r.name || '?').charAt(0)) + '</span><div><b>' + esc(r.name) + '</b><small>' + esc([r.location, r.date].filter(Boolean).join(' • ')) + '</small></div></footer></article>';
      }).join('');
    } else {
      $('#reviewGrid').innerHTML = '<div class="rv-empty reveal"><div class="ico">' + ic('sparkle') + '</div><h3>প্রথম রিভিউটি আপনার হোক</h3><p>এখনও কোনো রিভিউ প্রকাশিত হয়নি। পণ্য পেয়ে থাকলে আপনার অভিজ্ঞতা আমাদের জানান—আমরা যাচাই করে এখানে প্রকাশ করব।</p><a class="btn btn-primary" data-wa href="' + waLink('আসসালামু আলাইকুম, আমি ' + C.brand.name + ' থেকে পণ্য কিনেছি। আমার অভিজ্ঞতা:\n') + '" target="_blank" rel="noopener">' + ic('chat') + 'অভিজ্ঞতা শেয়ার করুন</a></div>';
    }

    /* faq */
    $('#faqList').innerHTML = C.faq.map(function (f, i) {
      return '<div class="acc-i reveal"><button class="acc-q" aria-expanded="false" aria-controls="fa' + i + '" data-act="faq">' + esc(f.q) + ic('plus') + '</button><div class="acc-a" id="fa' + i + '"><div><p>' + esc(f.a) + '</p></div></div></div>';
    }).join('');

    /* cta */
    $('#ctaTitle').textContent = C.cta.title; $('#ctaText').textContent = C.cta.text; $('#ctaBtn').textContent = C.cta.button;
    var ctaWa = $('#ctaWa'); ctaWa.href = waLink('আসসালামু আলাইকুম, আমি পণ্য অর্ডার করতে চাই।'); ctaWa.setAttribute('data-wa', '');

    /* contact */
    $('#contactGrid').innerHTML =
      '<a class="c-card reveal" href="tel:' + esc(ct.phone.replace(/[^\d+]/g, '')) + '"><div class="ico indigo">' + ic('phone') + '</div><b>ফোন</b><span>' + esc(ct.phone) + '</span></a>' +
      '<a class="c-card reveal" data-wa href="' + waLink('আসসালামু আলাইকুম') + '" target="_blank" rel="noopener"><div class="ico green">' + ic('chat') + '</div><b>WhatsApp</b><span>সরাসরি মেসেজ করুন</span></a>' +
      (ct.email ? '<a class=\"c-card reveal\" href=\"mailto:' + esc(ct.email) + '"><div class="ico orange">' + ic('mail') + '</div><b>ইমেইল</b><span>' + esc(ct.email) + '</span></a>' : '') +
      '<div class="c-card reveal"><div class="ico dark">' + ic('pin') + '</div><b>ঠিকানা</b><span>' + esc(ct.address) + '<br>' + esc(ct.hours) + '</span></div>';

    /* header/floating whatsapp */
    ['#headerWa', '#fabWa'].forEach(function (s) { var e = $(s); e.href = waLink('আসসালামু আলাইকুম, আমি ' + C.brand.name + ' সম্পর্কে জানতে চাই।'); e.setAttribute('data-wa', ''); });

    renderOffer();
    renderReviewOffer();
    renderShots();
    renderFooter();
  }

  /* ---------- offer ---------- */
  var cdTimer = null;
  function renderShots() {
    var a = C.reviewShots || [], sec = $('#shotsSec'); if (!sec) return;
    if (!a.length) { sec.hidden = true; return; }
    $('#shotGrid').innerHTML = a.map(function (src, i) { return '<button type="button" class="shot" data-act="shot" data-i="' + i + '" aria-label="রিভিউ ' + bn(i + 1) + '"><img src="' + esc(src) + '" alt="ক্রেতার রিভিউ ' + bn(i + 1) + '" loading="lazy"></button>'; }).join('');
    sec.hidden = false;
  }
  function renderReviewOffer() {
    $('#reviewOffer').innerHTML = '<div class="ico">' + ic('sparkle') + '</div><div><h3>রিভিউ দিন, পরের অর্ডারে ৫% ছাড় পান</h3><p>প্রথম অর্ডার হাতে পাওয়ার পর আপনার রিভিউ দিন—আমরা WhatsApp এ আপনাকে ৫% ছাড়ের কুপন পাঠিয়ে দেব, যা পরের অর্ডারে ব্যবহার করা যাবে।</p></div><div class="offer-side"><a class="btn btn-wa" data-wa href="' + waLink('আসসালামু আলাইকুম, আমি ' + C.brand.name + ' থেকে প্রথম অর্ডার পেয়েছি। আমার রিভিউ:\n') + '" target="_blank" rel="noopener">' + ic('chat') + 'রিভিউ দিন</a></div>';
  }
  function renderOffer() {
    var o = C.offer; if (!o || !o.enabled) return;
    var end = o.endsAt ? new Date(o.endsAt).getTime() : null;
    if (end && isNaN(end)) end = null;
    if (end && end <= Date.now()) return; // মেয়াদ শেষ — দেখাবে না
    var code = o.code && C.coupons[o.code] ? o.code : '';
    $('#offerBox').innerHTML = '<div class="ico">' + ic('gift') + '</div><div><h3>' + esc(o.title) + '</h3><p>' + esc(o.text) + '</p></div><div class="offer-side">' +
      (end ? '<div class="cd" id="cd"></div>' : '') +
      (code ? '<div class="code"><span>' + esc(code) + '</span><button data-act="copy-code" data-code="' + esc(code) + '">' + ic('copy') + 'কপি</button></div>' : '') + '</div>';
    $('#offerWrap').hidden = false;
    if (end) {
      var tick = function () {
        var s = Math.max(0, Math.floor((end - Date.now()) / 1000));
        if (!s) { clearInterval(cdTimer); $('#offerWrap').hidden = true; return; }
        var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
        $('#cd').innerHTML = [[dd, 'দিন'], [hh, 'ঘণ্টা'], [mm, 'মিনিট'], [ss, 'সেকেন্ড']].map(function (x) { return '<div><b>' + bn(String(x[0]).padStart(2, '0')) + '</b><small>' + x[1] + '</small></div>'; }).join('');
      };
      tick(); cdTimer = setInterval(tick, 1000);
    }
  }

  /* ---------- footer ---------- */
  function renderFooter() {
    var ct = C.contact, so = C.social;
    var socIcons = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok']]
      .filter(function (s) { return so[s[0]]; })
      .map(function (s) { return '<a href="' + esc(so[s[0]]) + '" target="_blank" rel="noopener" aria-label="' + s[1] + '">' + ic(s[0]) + '</a>'; }).join('');
    var pol = C.policies;
    $('#footerGrid').innerHTML =
      '<div class="f-col f-about"><a href="#home" class="logo logo-foot light">' + logoHTML() + '</a><p>' + esc(C.brand.description) + '</p><div class="socials">' + socIcons + '</div></div>' +
      '<div class="f-col"><h4>দ্রুত নেভিগেশন</h4><ul>' +
      [['home', 'হোম'], ['products', 'সব পণ্য'], ['faq', 'জিজ্ঞাসা'], ['reviews', 'ক্রেতাদের রিভিউ']].map(function (n) { return '<li><a href="#' + n[0] + '">' + n[1] + '</a></li>'; }).join('') + '</ul></div>' +
      '<div class="f-col"><h4>কাস্টমার সাপোর্ট</h4><ul><li><a href="#faq">সাধারণ জিজ্ঞাসা (FAQ)</a></li><li><button data-open="track">অর্ডার ট্র্যাকিং</button></li>' +
      ['delivery', 'return', 'privacy', 'terms'].filter(function (k) { return pol[k]; }).map(function (k) { return '<li><button data-open="policy:' + k + '">' + esc(pol[k].title) + '</button></li>'; }).join('') + '</ul></div>' +
      '<div class="f-col f-contactcol"><h4>যোগাযোগের তথ্য</h4><ul class="f-contact">' +
      '<li>' + ic('phone') + '<a href="tel:' + esc(ct.phone.replace(/[^\d+]/g, '')) + '">' + esc(ct.phone) + '</a></li>' +
      '<li>' + ic('chat') + '<a data-wa href="' + waLink('আসসালামু আলাইকুম') + '" target="_blank" rel="noopener">WhatsApp এ মেসেজ</a></li>' +
      (ct.email ? '<li>' + ic('mail') + '<a href=\"mailto:' + esc(ct.email) + '\">' + esc(ct.email) + '</a></li>' : '') +
      '<li>' + ic('pin') + '<span>' + esc(ct.address) + '</span></li>' +
      '<li>' + ic('clock') + '<span>' + esc(ct.hours) + '</span></li></ul></div>';

    $('#footerBottom').innerHTML =
      '<div>© ' + bn(new Date().getFullYear()) + ' ' + esc(C.brand.name) + '. সর্বস্বত্ব সংরক্ষিত (All Rights Reserved).</div>' +
      '<div class="fb-pay">' + C.payments.map(function (p) { return '<span class="pchip pchip-logo" title="' + esc(p.name) + '"><img src="' + esc(p.logo) + '" alt="' + esc(p.name) + '"></span>'; }).join('') + '</div>' +
      '<div class="fb-cod">' + ic('truck') + 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি</div>' +
      '<button class="fb-top" data-act="top">' + ic('up') + 'উপরে যান</button>';

    var n = C.newsletter;
    if (n && n.enabled) {
      $('#newsBox').hidden = false;
      $('#newsBox').innerHTML = '<div><h3>' + esc(n.title) + '</h3><p>' + esc(n.text) + '</p></div><form id="newsForm" novalidate><input type="email" id="newsEmail" placeholder="আপনার ইমেইল" aria-label="ইমেইল" required><button class="btn btn-primary" type="submit">সাবস্ক্রাইব</button></form>';
    }
  }

  /* ---------- products listing ---------- */
  function categories() {
    var set = []; PRODUCTS.forEach(function (p) { if (set.indexOf(p.category) < 0) set.push(p.category); });
    var order = C.categoryOrder || [];
    return set.sort(function (a, b) { var ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  }
  function renderChips() {
    var items = [['all', 'সব পণ্য']];
    if (PRODUCTS.some(function (p) { return p.featured; })) items.push(['__featured', 'ফিচার্ড']);
    if (PRODUCTS.some(function (p) { return p.badges.indexOf('best') > -1; })) items.push(['__best', 'বেস্টসেলার']);
    if (PRODUCTS.some(function (p) { return p.badges.indexOf('new') > -1; })) items.push(['__new', 'নতুন']);
    categories().forEach(function (c) { items.push([c, c]); });
    $('#chips').innerHTML = items.map(function (c) { return '<button class="chip' + (S.cat === c[0] ? ' on' : '') + '" role="tab" aria-selected="' + (S.cat === c[0]) + '" data-act="chip" data-cat="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join('');
  }
  function filtered() {
    var q = S.q.trim().toLowerCase();
    var list = PRODUCTS.filter(function (p) {
      if (S.cat === '__featured' && !p.featured) return false;
      if (S.cat === '__best' && p.badges.indexOf('best') < 0) return false;
      if (S.cat === '__new' && p.badges.indexOf('new') < 0) return false;
      if (S.cat !== 'all' && S.cat.indexOf('__') !== 0 && p.category !== S.cat) return false;
      if (q && (p.title + ' ' + p.author + ' ' + p.category).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var pr = function (p) { return p.variants[defV(p)].price; };
    if (S.sort === 'low') list.sort(function (a, b) { return pr(a) - pr(b); });
    else if (S.sort === 'high') list.sort(function (a, b) { return pr(b) - pr(a); });
    else if (S.sort === 'name') list.sort(function (a, b) { return a.title.localeCompare(b.title, 'bn'); });
    return list;
  }
  function stockHTML(v, bar) {
    if (v.stock <= 0) return '<div class="stock none"><i></i>স্টক শেষ</div>';
    var low = v.stock <= 10;
    var w = Math.min(100, Math.round(v.stock / 30 * 100));
    return '<div class="stock' + (low ? ' low' : '') + '"><i></i>' + (low ? 'মাত্র ' + bn(v.stock) + 'টি বাকি' : 'স্টকে আছে') + '</div>' + (bar ? '<div class="sbar' + (low ? ' low' : '') + '"><i style="width:' + Math.max(8, w) + '%"></i></div>' : '');
  }
  function badgesHTML(p, v) {
    var b = '';
    if (!inStock(p)) b += '<span class="bdg out">স্টক শেষ</span>';
    if (p.badges.indexOf('new') > -1) b += '<span class="bdg new">নতুন</span>';
    if (p.badges.indexOf('best') > -1) b += '<span class="bdg best">বেস্টসেলার</span>';
    var d = pct(v); if (d) b += '<span class="bdg off">−' + bn(d) + '%</span>';
    return b;
  }
  function priceHTML(p) {
    var v = p.variants[defV(p)];
    var multi = p.variants.length > 1 && p.variants.some(function (x) { return x.price !== v.price; });
    return '<div class="price"><b>' + (multi ? '<small style="font:600 13px var(--f);color:var(--muted)">শুরু </small>' : '') + money(v.price) + '</b>' + (v.oldPrice > v.price ? '<s>' + money(v.oldPrice) + '</s>' : '') + '</div>';
  }
  function cardHTML(p) {
    var v = p.variants[defV(p)], out = !inStock(p);
    return '<article class="pcard">' +
      '<div class="pmedia" data-act="open" data-id="' + esc(p.id) + '"><div class="badges">' + badgesHTML(p, v) + '</div>' +
      '<label class="cmp" data-stop title="তুলনা করুন"><input type="checkbox" data-cmp="' + esc(p.id) + '"' + (S.compare.indexOf(p.id) > -1 ? ' checked' : '') + '><span>তুলনা</span></label>' +
      media(p, 0) + '</div>' +
      '<div class="pinfo"><span class="pcat">' + esc(p.category) + '</span><h3 class="ptitle" data-act="open" data-id="' + esc(p.id) + '">' + esc(p.title) + '</h3><div class="pauthor">' + esc(p.author) + '</div>' +
      stockHTML(v, true) + priceHTML(p) +
      '<div class="pact"><button class="btn btn-primary" data-act="add" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + ic('cart') + (out ? 'স্টক শেষ' : 'কার্টে যোগ') + '</button><button class="btn btn-soft" data-act="open" data-id="' + esc(p.id) + '" aria-label="বিস্তারিত দেখুন">' + ic('zoom') + '</button></div></div></article>';
  }
  function renderProducts() {
    $('#prodCount').textContent = 'সকল পণ্য';
    var list = filtered();
    $('#productGrid').innerHTML = list.length ? list.map(cardHTML).join('') :
      '<div class="empty"><div class="ico">' + ic('search') + '</div><h3>কোনো পণ্য পাওয়া যায়নি</h3><p>অন্য নাম বা ক্যাটাগরি দিয়ে চেষ্টা করুন।</p><button class="btn btn-primary" data-act="reset">সব পণ্য দেখুন</button></div>';
  }
  function renderFeatured() {
    var f = PRODUCTS.filter(function (p) { return p.featured; }).slice(0, 4);
    if (!f.length) { $('#featuredSec').hidden = true; return; }
    $('#featRow').innerHTML = f.map(function (p) {
      var v = p.variants[defV(p)];
      return '<article class="feat reveal"><div data-act="open" data-id="' + esc(p.id) + '" style="cursor:pointer">' + media(p, 0) + '</div><div><span class="pcat">' + esc(p.category) + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p>' + priceHTML(p) +
        '<div class="pact" style="grid-template-columns:auto auto;justify-content:start"><button class="btn btn-primary" data-act="add" data-id="' + esc(p.id) + '"' + (inStock(p) ? '' : ' disabled') + '>' + ic('cart') + 'কার্টে যোগ</button><button class="btn btn-soft" data-act="open" data-id="' + esc(p.id) + '">বিস্তারিত</button></div></div></article>';
    }).join('');
  }
  function renderRecent() {
    var list = S.viewed.map(getP).filter(Boolean);
    $('#recentSec').hidden = !list.length;
    if (!list.length) return;
    $('#recentRow').innerHTML = list.map(function (p) { return '<div class="mini" data-act="open" data-id="' + esc(p.id) + '">' + media(p, 0) + '<b>' + esc(p.title) + '</b><span>' + money(p.variants[defV(p)].price) + '</span></div>'; }).join('');
  }


  /* ---------- spotlight (main products) ---------- */
  function renderSpotlight() {
    var box = $('#spotRows'); if (!box) return;
    var list = PRODUCTS.filter(function (p) { return p.spot; }); if (!list.length) { var s = $('#spotlight'); if (s) s.hidden = true; return; }
    box.innerHTML = list.map(function (p, i) {
      var v = p.variants[defV(p)], out = !inStock(p);
      var pts = (p.points || []).map(function (t) { return '<li>' + ic('check') + '<span>' + esc(t) + '</span></li>'; }).join('');
      var sp = p.specs.map(function (s) { return '<div><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b></div>'; }).join('');
      var thumbsH = p.images.length > 1 ? '<div class="sp-thumbs">' + p.images.map(function (x, k) { return '<button type="button" class="sp-th' + (k === 0 ? ' on' : '') + '" data-act="spotimg" data-id="' + esc(p.id) + '" data-i="' + k + '" aria-label="ছবি ' + bn(k + 1) + '">' + media(p, k) + '</button>'; }).join('') + '</div>' : '';
      var varsH = p.variants.length > 1 ? '<div class="spot-vars"><span>' + esc(p.variantLabel) + ':</span>' + p.variants.map(function (x, k) { return '<button type="button" class="svar' + (k === defV(p) ? ' on' : '') + '" data-act="spotv" data-id="' + esc(p.id) + '" data-i="' + k + '"' + (x.stock > 0 ? '' : ' disabled') + '><b>' + esc(x.name) + '</b><small>' + money(x.price) + '</small></button>'; }).join('') + '</div>' : '';
      var priceH = '<div class="sp-price"><b>' + money(v.price) + '</b>' + (v.oldPrice > v.price ? '<s>' + money(v.oldPrice) + '</s><em>' + bn(Math.round((1 - v.price / v.oldPrice) * 100)) + '% ছাড়</em>' : '') + '<small>' + (p.variants.length > 1 ? esc(v.name) : 'প্রতি পিস') + '</small></div>';
      return '<article class="spot' + (i % 2 ? ' flip' : '') + ' reveal" data-pid="' + esc(p.id) + '"><div class="spot-img" data-act="open" data-id="' + esc(p.id) + '">' + media(p, 0) + thumbsH + '</div>' +
        '<div class="spot-body"><span class="eyebrow">' + (i === 0 ? 'BEST SELLER' : 'NEW ARRIVAL') + '</span><h3>' + esc(p.title) + '</h3><p class="spot-sub">' + esc(p.author) + '</p><p class="spot-desc">' + esc(p.desc) + '</p>' +
        '<ul class="spot-pts">' + pts + '</ul><div class="spot-specs">' + sp + '</div>' + varsH + priceH +
        '<div class="spot-act"><button class="btn btn-primary btn-lg" data-act="sbuy" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + ic('bolt') + (out ? 'স্টক শেষ' : 'এখনই অর্ডার করুন') + '</button><button class="btn btn-outline btn-lg" data-act="sadd" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + ic('cart') + 'কার্টে যোগ</button></div></div></article>';
    }).join('');
  }


  function spotImg(id, i) { var p = getP(id), art = document.querySelector('.spot[data-pid="' + id + '"]'); if (!p || !art || !p.images[i]) return; var m = art.querySelector('.spot-img .media-img'); if (m) m.src = p.images[i]; $$('.sp-th', art).forEach(function (b, k) { b.classList.toggle('on', k === i); }); }
  function spotPick(id, i) { var p = getP(id); if (!p || !p.variants[i]) return; S.spv[id] = i; var art = document.querySelector('.spot[data-pid="' + id + '"]'); if (!art) return; $$('.svar', art).forEach(function (b, k) { b.classList.toggle('on', k === i); }); var v = p.variants[i]; art.querySelector('.sp-price').innerHTML = '<b>' + money(v.price) + '</b>' + (v.oldPrice > v.price ? '<s>' + money(v.oldPrice) + '</s>' : '') + '<small>' + esc(v.name) + '</small>'; }
  function renderDuo() {
    var hg = document.querySelector('.hero-grid'); if (!hg || $('#heroDuo')) return;
    var list = PRODUCTS.filter(function (p) { return p.spot && p.images && p.images[0]; });
    hg.insertAdjacentHTML('afterend', '<div class="duo" id="heroDuo">' + list.map(function (p, i) {
      var v = p.variants[defV(p)];
      return '<figure><div class="ph" data-act="open" data-id="' + esc(p.id) + '"><img src="' + esc(p.images[0]) + '" alt="' + esc(p.title) + '"></div><figcaption><div><small>0' + (i + 1) + ' — ' + esc(p.category) + '</small><b>' + esc(p.title) + '</b></div><div class="dp"><strong>' + (p.variants.length > 1 ? 'শুরু ' : '') + money(v.price) + '</strong><button class="btn btn-primary" data-act="buy" data-id="' + esc(p.id) + '">অর্ডার করুন</button></div></figcaption></figure>';
    }).join('') + '</div>');
    var t = '<span>ক্যাশ অন ডেলিভারি</span><span>সারা বাংলাদেশে হোম ডেলিভারি</span><span>প্রাকৃতিক ও মানসম্পন্ন পণ্য</span><span>নিরাপদ প্যাকেজিং</span><span>WhatsApp এ অর্ডার</span>';
    document.getElementById('announce').insertAdjacentHTML('afterbegin', '<div class="ticker"><div class="tk">' + t + t + t + t + '</div></div>');
  }

  /* ---------- hero showcase ---------- */
  var heroIdx = 0, heroTimer = null;
  function heroList() { var f = PRODUCTS.filter(function (p) { return p.featured; }); return (f.length ? f : PRODUCTS).slice(0, 3); }
  function rng(q) { var a = q.variants.map(function (x) { return x.price; }), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return lo === hi ? money(lo) : money(lo) + ' - ' + money(hi); }
  function renderHero() {
    var list = heroList(); if (!list.length) return;
    heroIdx = heroIdx % list.length;
    var p = list[heroIdx], v = p.variants[defV(p)];
    $('#heroShow').innerHTML = '<div class="hs-stage" data-act="open" data-id="' + esc(p.id) + '" style="cursor:pointer"><span class="hs-tag"><i></i>' + esc(p.title) + ' • ' + money(v.price) + '</span>' + media(p, 0) + '</div>' +
      '<div class="hs-tabs">' + list.map(function (q, i) { var qv = q.variants[defV(q)]; return '<button class="hs-tab' + (i === heroIdx ? ' on' : '') + '" data-act="hero" data-i="' + i + '">' + media(q, 0) + '<span><b>' + esc(q.title) + '</b><small>' + rng(q) + '</small></span></button>'; }).join('') + '</div>';
  }

  /* ---------- cart ---------- */
  function lines() {
    return S.cart.map(function (i) {
      var p = getP(i.id), v = p.variants[i.v];
      return { key: i.id + '|' + i.v, p: p, v: v, vi: i.v, qty: i.qty, line: v.price * i.qty };
    });
  }
  function couponResult(sub) {
    var code = S.coupon, c = code && C.coupons[code];
    if (!c) return { disc: 0, msg: null };
    if (sub < (c.min || 0)) return { disc: 0, msg: { t: 'bad', s: 'এই কুপনের জন্য ন্যূনতম ' + money(c.min) + ' এর অর্ডার প্রয়োজন।' } };
    var d = c.type === 'percent' ? sub * c.value / 100 : c.value;
    if (c.max) d = Math.min(d, c.max);
    d = Math.min(Math.round(d), sub);
    return { disc: d, msg: { t: 'ok', s: '"' + code + '" প্রয়োগ হয়েছে — ' + (c.label || '') } };
  }
  function totals() {
    var ls = lines(), sub = ls.reduce(function (a, l) { return a + l.line; }, 0);
    var cr = couponResult(sub), after = sub - cr.disc, d = C.delivery;
    var base = S.zone === 'in' ? d.insideDhaka : d.outsideDhaka;
    var free = d.freeOver > 0 && after >= d.freeOver;
    var ship = ls.length ? (free ? 0 : base) : 0;
    return { ls: ls, count: ls.reduce(function (a, l) { return a + l.qty; }, 0), sub: sub, disc: cr.disc, cmsg: cr.msg, ship: ship, base: base, free: free && ls.length > 0, total: after + ship, after: after };
  }
  function saveCart() { store.set(K.cart, S.cart); store.set(K.coupon, S.coupon); store.set(K.zone, S.zone); }
  function addToCart(id, vi, qty) {
    var p = getP(id); if (!p) return false;
    vi = vi == null ? defV(p) : vi;
    var v = p.variants[vi]; if (!v || v.stock <= 0) { toast('দুঃখিত, এই পণ্যটি এখন স্টকে নেই।', 'warn'); return false; }
    var ex = S.cart.filter(function (i) { return i.id === id && i.v === vi; })[0];
    var want = (ex ? ex.qty : 0) + (qty || 1);
    if (want > v.stock) { want = v.stock; toast('সর্বোচ্চ ' + bn(v.stock) + 'টি অর্ডার করা যাবে।', 'warn'); }
    if (ex) ex.qty = want; else S.cart.push({ id: id, v: vi, qty: want });
    saveCart(); renderCartUI(); bump();
    return true;
  }
  function bump() { var b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  function setQty(key, delta) {
    var parts = key.split('|'), it = S.cart.filter(function (i) { return i.id === parts[0] && i.v === +parts[1]; })[0]; if (!it) return;
    var max = getP(it.id).variants[it.v].stock, n = it.qty + delta;
    if (n > max) { toast('সর্বোচ্চ ' + bn(max) + 'টি পাওয়া যাবে।', 'warn'); n = max; }
    if (n <= 0) return removeLine(key);
    it.qty = n; saveCart(); renderCartUI();
  }
  function removeLine(key) { var parts = key.split('|'); S.cart = S.cart.filter(function (i) { return !(i.id === parts[0] && i.v === +parts[1]); }); saveCart(); renderCartUI(); }

  function renderCartUI() {
    var t = totals();
    $('#cartCount').textContent = bn(t.count);
    $('#cartHeadCount').textContent = t.count ? '(' + bn(t.count) + 'টি)' : '';
    /* body */
    if (!t.ls.length) {
      $('#cartBody').innerHTML = '<div class="cart-empty"><div class="ico">' + ic('cart') + '</div><h3>আপনার কার্ট খালি</h3><p>পছন্দের পণ্য বেছে নিয়ে কার্টে যোগ করুন।</p><button class="btn btn-primary" data-act="shop">' + ic('cart') + 'পণ্য দেখুন</button></div>';
      $('#cartFoot').innerHTML = '';
    } else {
      $('#cartBody').innerHTML = t.ls.map(function (l) {
        return '<div class="ci"><div data-act="open" data-id="' + esc(l.p.id) + '" style="cursor:pointer">' + media(l.p, 0) + '</div><div class="ci-mid"><div><b>' + esc(l.p.title) + '</b><small>' + (l.v.name ? esc(l.v.name) + ' • ' : '') + money(l.v.price) + '</small></div>' +
          '<div class="qty"><button data-act="qty" data-key="' + esc(l.key) + '" data-d="-1" aria-label="কমান">' + ic('minus') + '</button><span>' + bn(l.qty) + '</span><button data-act="qty" data-key="' + esc(l.key) + '" data-d="1" aria-label="বাড়ান">' + ic('plus') + '</button></div></div>' +
          '<div class="ci-side"><b>' + money(l.line) + '</b><button class="rm" data-act="rm" data-key="' + esc(l.key) + '">' + ic('trash') + 'মুছুন</button></div></div>';
      }).join('') + '<button class="cart-clear" data-act="clear">' + ic('trash') + 'কার্ট খালি করুন</button>';
      $('#cartFoot').innerHTML = cartFootHTML(t);
    }
    /* mobile bar */
    $('#mbarTotal').textContent = money(t.total);
    $('#mbarLabel').textContent = t.count ? 'অর্ডার করুন (' + bn(t.count) + ')' : 'পণ্য দেখুন';
    renderCoSummary();
  }
  function cartFootHTML(t) {
    var d = C.delivery, c = S.coupon && C.coupons[S.coupon];
    var fb = '';
    if (d.freeOver > 0) {
      fb = t.free ? '<div class="freebar" style="color:var(--grn);font-weight:600">🎉 অভিনন্দন! আপনি ফ্রি ডেলিভারি পাচ্ছেন।</div>' :
        '<div class="freebar">আরও <b>' + money(d.freeOver - t.after) + '</b> কিনলে ডেলিভারি ফ্রি<div class="sbar"><i style="width:' + Math.min(100, Math.round(t.after / d.freeOver * 100)) + '%"></i></div></div>';
    }
    return fb +
      '<div class="coupon"><input class="inp" id="couponInput" placeholder="কুপন কোড" value="' + esc(c ? S.coupon : S.couponDraft) + '" ' + (c ? 'readonly' : '') + ' aria-label="কুপন কোড">' + (c ? '<button class="btn btn-outline" data-act="coupon-rm">বাদ দিন</button>' : '<button class="btn btn-soft" data-act="coupon-apply">প্রয়োগ</button>') + '</div>' +
      (t.cmsg ? '<div class="cmsg ' + t.cmsg.t + '">' + esc(t.cmsg.s) + '</div>' : (S.couponMsg ? '<div class="cmsg ' + S.couponMsg.t + '">' + esc(S.couponMsg.s) + '</div>' : '')) +
      '<div class="zone"><label><input type="radio" name="zone" value="in"' + (S.zone === 'in' ? ' checked' : '') + '>ঢাকার ভিতরে</label><label><input type="radio" name="zone" value="out"' + (S.zone === 'out' ? ' checked' : '') + '>ঢাকার বাইরে</label></div>' +
      '<div class="sum"><div><span>সাবটোটাল</span><span>' + money(t.sub) + '</span></div>' + (t.disc ? '<div class="disc"><span>কুপন ছাড়</span><span>−' + money(t.disc) + '</span></div>' : '') +
      '<div><span>ডেলিভারি চার্জ</span><span>' + (t.free ? '<s style="color:#94a3b8">' + money(t.base) + '</s> ফ্রি' : money(t.ship)) + '</span></div><div class="tot"><span>সর্বমোট</span><b>' + money(t.total) + '</b></div></div>' +
      '<button class="btn btn-primary btn-lg btn-block" data-act="checkout">অর্ডার করুন ' + ic('arrow') + '</button>';
  }

  /* ---------- product modal ---------- */
  function openProduct(id) {
    var p = getP(id); if (!p) return;
    S.pm = { id: id, v: defV(p), qty: 1, img: 0 };
    S.viewed = [id].concat(S.viewed.filter(function (x) { return x !== id; })).slice(0, 8); store.set(K.viewed, S.viewed);
    renderProductBody(); openP('product'); renderRecent();
    $('#productModal .modal-card').scrollTop = 0;
  }
  function renderProductBody() {
    var p = getP(S.pm.id), v = p.variants[S.pm.v], gc = p.images.length || 3;
    if (S.pm.qty > v.stock) S.pm.qty = Math.max(1, v.stock);
    var thumbs = ''; for (var i = 0; i < gc; i++) thumbs += '<button class="thumb' + (i === S.pm.img ? ' on' : '') + '" data-act="gal" data-i="' + i + '" aria-label="ছবি ' + bn(i + 1) + '">' + media(p, i) + '</button>';
    var variants = (p.variants.length > 1) ? '<div class="lbl">' + esc(p.variantLabel) + ' নির্বাচন করুন</div><div class="opts">' + p.variants.map(function (x, i) {
      return '<button class="opt' + (i === S.pm.v ? ' on' : '') + '" data-act="variant" data-i="' + i + '"' + (x.stock <= 0 ? ' disabled' : '') + '>' + esc(x.name) + '<small>' + (x.stock <= 0 ? 'স্টক শেষ' : money(x.price)) + '</small></button>';
    }).join('') + '</div>' : '';
    var rel = PRODUCTS.filter(function (x) { return x.id !== p.id && x.category === p.category; });
    if (rel.length < 4) rel = rel.concat(PRODUCTS.filter(function (x) { return x.id !== p.id && x.category !== p.category; }));
    rel = rel.slice(0, 4);
    var out = v.stock <= 0;
    var waMsg = 'আসসালামু আলাইকুম, আমি "' + p.title + '" পণ্যটি সম্পর্কে জানতে চাই।';
    $('#productBody').innerHTML = '<div class="pm"><div class="gal"><div class="gal-main" data-act="lightbox"><div class="badges">' + badgesHTML(p, v) + '</div><div class="zoomable">' + media(p, S.pm.img) + '</div><span class="zbadge">' + ic('zoom') + 'জুম করুন</span></div><div class="thumbs">' + thumbs + '</div></div>' +
      '<div class="pd"><span class="pcat">' + esc(p.category) + '</span><h2>' + esc(p.title) + '</h2><div class="pauthor">উপাদান: ' + esc(p.author) + '</div>' +
      '<div class="bigprice"><b>' + money(v.price) + '</b>' + (v.oldPrice > v.price ? '<s>' + money(v.oldPrice) + '</s><span class="bdg off">−' + bn(pct(v)) + '%</span>' : '') + '</div>' + stockHTML(v, true) +
      '<p class="desc">' + esc(p.desc) + '</p>' + variants +
      '<div class="specs">' + p.specs.map(function (s) { return '<div class="spec"><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="buyrow"><div><div class="lbl" style="margin:0 0 6px">পরিমাণ</div><div class="qty"><button data-act="pqty" data-d="-1" aria-label="কমান"' + (out ? ' disabled' : '') + '>' + ic('minus') + '</button><span>' + bn(S.pm.qty) + '</span><button data-act="pqty" data-d="1" aria-label="বাড়ান"' + (out ? ' disabled' : '') + '>' + ic('plus') + '</button></div></div><div style="text-align:right"><small style="color:var(--muted)">মোট</small><div class="tot">' + money(v.price * S.pm.qty) + '</div></div></div>' +
      '<div class="buybtns"><button class="btn btn-soft btn-lg" data-act="padd"' + (out ? ' disabled' : '') + '>' + ic('cart') + 'কার্টে যোগ করুন</button><button class="btn btn-primary btn-lg" data-act="porder"' + (out ? ' disabled' : '') + '>' + ic('bolt') + 'সরাসরি অর্ডার</button></div>' +
      '<a class="btn btn-outline btn-block" style="margin-top:10px" data-wa href="' + waLink(waMsg) + '" target="_blank" rel="noopener">' + ic('chat') + 'এই পণ্য সম্পর্কে জানতে WhatsApp</a></div>' +
      '<div class="rel"><h4>সম্পর্কিত পণ্য</h4><div class="scroll-row">' + rel.map(function (x) { return '<div class="mini" data-act="open" data-id="' + esc(x.id) + '">' + media(x, 0) + '<b>' + esc(x.title) + '</b><span>' + money(x.variants[defV(x)].price) + '</span></div>'; }).join('') + '</div></div></div>';
  }

  /* ---------- search overlay ---------- */
  function renderSearch() {
    var q = $('#searchInput').value.trim().toLowerCase(), box = $('#searchResults');
    var list = q ? PRODUCTS.filter(function (p) { return (p.title + ' ' + p.author + ' ' + p.category).toLowerCase().indexOf(q) > -1; }) : PRODUCTS.filter(function (p) { return p.featured; }).slice(0, 5);
    if (!list.length) { box.innerHTML = '<div class="sr-note">"' + esc($('#searchInput').value) + '" নামে কোনো পণ্য পাওয়া যায়নি।</div>'; return; }
    box.innerHTML = (q ? '' : '<div class="sr-note" style="padding:8px 10px;text-align:left;font-weight:600">জনপ্রিয় পণ্য</div>') + list.map(function (p) {
      return '<button class="sr" data-act="open" data-id="' + esc(p.id) + '">' + media(p, 0) + '<span style="color:inherit;font:inherit"><b>' + esc(p.title) + '</b><small>' + esc(p.author) + ' • ' + esc(p.category) + '</small></span><span>' + money(p.variants[defV(p)].price) + '</span></button>';
    }).join('');
  }

  /* ---------- compare ---------- */
  function renderCompareTray() {
    var n = S.compare.length, tray = $('#compareTray');
    tray.hidden = !n;
    if (!n) return;
    tray.innerHTML = '<span>' + ic('compare') + ' ' + bn(n) + 'টি নির্বাচিত</span><button class="btn btn-primary" data-act="cmp-open"' + (n < 2 ? ' disabled' : '') + '>তুলনা করুন</button><button class="icon-btn" style="background:rgba(255,255,255,.12);color:#fff;width:40px;height:40px" data-act="cmp-clear" aria-label="মুছুন">' + ic('x') + '</button>';
  }
  function openCompare() {
    var list = S.compare.map(getP).filter(Boolean);
    if (list.length < 2) { toast('তুলনার জন্য কমপক্ষে ২টি পণ্য বেছে নিন।', 'warn'); return; }
    var labels = []; list.forEach(function (p) { p.specs.forEach(function (s) { if (labels.indexOf(s[0]) < 0) labels.push(s[0]); }); });
    var row = function (h, fn) { return '<tr><th>' + h + '</th>' + list.map(function (p) { return '<td>' + fn(p) + '</td>'; }).join('') + '</tr>'; };
    $('#compareBody').innerHTML = '<h2 style="padding-right:44px">পণ্য তুলনা</h2><div class="cmp-wrap"><table class="cmp-t">' +
      row('পণ্য', function (p) { return media(p, 0) + '<b style="display:block;margin-top:8px">' + esc(p.title) + '</b>'; }) +
      row('উপাদান', function (p) { return esc(p.author); }) + row('ক্যাটাগরি', function (p) { return esc(p.category); }) +
      row('দাম', function (p) { var v = p.variants[defV(p)]; return '<b style="color:var(--ind)">' + money(v.price) + '</b>' + (v.oldPrice > v.price ? ' <s style="color:#94a3b8">' + money(v.oldPrice) + '</s>' : ''); }) +
      labels.map(function (l) { return row(esc(l), function (p) { var s = p.specs.filter(function (x) { return x[0] === l; })[0]; return s ? esc(s[1]) : '—'; }); }).join('') +
      row('অবস্থা', function (p) { return inStock(p) ? '<span style="color:var(--grn);font-weight:600">স্টকে আছে</span>' : '<span style="color:var(--red);font-weight:600">স্টক শেষ</span>'; }) +
      row('', function (p) { return '<button class="btn btn-primary" data-act="add" data-id="' + esc(p.id) + '"' + (inStock(p) ? '' : ' disabled') + '>' + ic('cart') + 'কার্টে যোগ</button>'; }) +
      '</table></div>';
    openP('compare');
  }

  /* ---------- checkout ---------- */
  function checkoutSummaryHTML(t) {
    return '<h3>অর্ডার সামারি</h3><div class="co-items">' + t.ls.map(function (l) { return '<div class="co-item"><div class="co-thumb">' + media(l.p, 0) + '</div><div class="co-info"><b>' + esc(l.p.title) + '</b><small>' + bn(l.qty) + ' × ' + money(l.v.price) + '</small><ul class="co-det">' + prodDetails(l.p, l.v).map(function (d) { return '<li><span>' + esc(d[0]) + '</span><b>' + esc(d[1]) + '</b></li>'; }).join('') + '</ul></div><b class="co-line">' + money(l.line) + '</b></div>'; }).join('') + '</div>' +
      '<div class="sum"><div><span>সাবটোটাল</span><span>' + money(t.sub) + '</span></div>' + (t.disc ? '<div class="disc"><span>কুপন ছাড়</span><span>−' + money(t.disc) + '</span></div>' : '') +
      '<div><span>ডেলিভারি (' + (S.zone === 'in' ? 'ঢাকার ভিতরে' : 'ঢাকার বাইরে') + ')</span><span>' + (t.free ? 'ফ্রি' : money(t.ship)) + '</span></div><div class="tot"><span>সর্বমোট</span><b>' + money(t.total) + '</b></div></div>';
  }
  function renderCoSummary() { var e = $('#coSummary'); if (e && isOpen('checkout')) { var t = totals(); if (t.ls.length) e.innerHTML = checkoutSummaryHTML(t); } }
  function openCheckout() {
    var t = totals();
    if (!t.ls.length) { toast('আগে কার্টে পণ্য যোগ করুন।', 'warn'); openP('cart'); return; }
    var cu = store.get(K.cust, {});
    var pays = C.payments.map(function (p, i) { return '<label class="payopt"><input type="radio" name="pay" value="' + esc(p.id) + '"' + (i === 0 ? ' checked' : '') + '><img class="plogo" src="' + esc(p.logo) + '" alt="">' + esc(p.name) + '</label>'; }).join('');
    $('#checkoutBody').innerHTML = '<form class="co" id="coForm" novalidate><div class="co-head"><h2>চেকআউট</h2><p>সঠিক তথ্য দিন—আমরা ফোনে/WhatsApp এ কনফার্ম করব।</p><div class="co-badges"><span>🔒 নিরাপদ অর্ডার</span><span>🚚 সারা দেশে ডেলিভারি</span><span>💵 ক্যাশ অন ডেলিভারি</span></div></div><div class="co-main"><section class="co-sec"><h4 class="co-h"><b>১</b>ডেলিভারি তথ্য</h4><div class="fg">' +
      '<div class="fg2"><div class="fl"><label for="coName">আপনার নাম <span class="req">*</span></label><input class="inp" id="coName" name="name" autocomplete="name" value="' + esc(cu.name || '') + '" placeholder="পূর্ণ নাম"><div class="err">সঠিক নাম লিখুন (কমপক্ষে ২ অক্ষর)</div></div>' +
      '<div class="fl"><label for="coPhone">মোবাইল নম্বর <span class="req">*</span></label><input class="inp" id="coPhone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" value="' + esc(cu.phone || '') + '" placeholder="01XXXXXXXXX"><div class="err">সঠিক বাংলাদেশি মোবাইল নম্বর দিন (১১ ডিজিট)</div></div></div>' +
      '<div class="fl"><label for="coEmail">ইমেইল (ঐচ্ছিক)</label><input class="inp" id="coEmail" name="email" type="email" autocomplete="email" value="' + esc(cu.email || '') + '" placeholder="example@gmail.com"><div class="err">সঠিক ইমেইল ঠিকানা দিন</div></div>' +
      '<div class="fg2"><div class="fl"><label for="coDist">জেলা <span class="req">*</span></label><select id="coDist" name="district"></select><div class="err">জেলা নির্বাচন করুন</div></div>' +
      '<div class="fl"><label for="coThana">থানা / উপজেলা <span class="req">*</span></label><select id="coThana" name="thana"></select><div class="err">থানা/উপজেলা নির্বাচন করুন</div></div></div>' +
      '<div class="fl"><label for="coAddr">সম্পূর্ণ ঠিকানা <span class="req">*</span></label><textarea class="inp" id="coAddr" name="address" autocomplete="street-address" placeholder="বাসা/রোড/এলাকা/থানা">' + esc(cu.address || '') + '</textarea><div class="err">সম্পূর্ণ ঠিকানা লিখুন (কমপক্ষে ৮ অক্ষর)</div></div>' +
      '<div class="fl"><label for="coNote">নোট (ঐচ্ছিক)</label><input class="inp" id="coNote" name="note" placeholder="যেমন: বিকালে ডেলিভারি দিন"></div>' +
      '</div></section><section class="co-sec"><h4 class="co-h"><b>২</b>পেমেন্ট মাধ্যম</h4><div class="fg"><div class="payopts">' + pays + '</div>' +
      '<div id="manualBox" class="manual" hidden></div>' +
      '<div class="fl" id="trxWrap" hidden><label for="coTrx">ট্রানজেকশন আইডি <span class="req">*</span></label><input class="inp" id="coTrx" name="trx" placeholder="যেমন: 9AB3XYZ12" autocomplete="off"><div class="err">ট্রানজেকশন আইডি দিন (কমপক্ষে ৬ অক্ষর)</div></div>' +
      '</div></section></div>' +
      '<aside class="co-sum" id="coSummary">' + checkoutSummaryHTML(t) + '</aside>' +
      '<div class="co-act"><button class="btn btn-primary btn-lg btn-block" type="submit" id="coSubmit">অর্ডার কনফার্ম করুন ' + ic('check') + '</button><small>অর্ডার কনফার্ম করলে আমরা আপনাকে ফোন বা WhatsApp এ যোগাযোগ করব।</small></div></form>';
    openP('checkout');
    initCombo('coDist'); initCombo('coThana');
    setLoc(cu.district, cu.upazila);
    if (cu.district) onDistrictChange(cu.district);
    onPayChange();
  }
var locationData = {
  "ঢাকা":{
    "ঢাকা":["আদাবর","আশুলিয়া","বাড্ডা","বংশাল","ক্যান্টনমেন্ট","চকবাজার","দারুস সালাম","ডেমরা","ধানমন্ডি","ধামরাই","দোহার","গেন্ডারিয়া","গুলশান","হাজারীবাগ","হেমায়েতপুর","কদমতলী","কামরাঙ্গীরচর","কেরানীগঞ্জ","খিলগাঁও","খিলক্ষেত","কোতোয়ালি","লালবাগ","মিরপুর","মোহাম্মদপুর","মতিঝিল","নবাবগঞ্জ","নিউ মার্কেট","পল্লবী","পল্টন","রমনা","সাভার","শাহজাহানপুর","শ্যামপুর","সূত্রাপুর","তেজগাঁও","উত্তরা","উত্তর খান","দক্ষিণ খান","ওয়ারী"],
    "গাজীপুর":["গাজীপুর সদর","কালীগঞ্জ","কাপাসিয়া","শ্রীপুর","টঙ্গী"],
    "নারায়ণগঞ্জ":["নারায়ণগঞ্জ সদর","আড়াইহাজার","বন্দর","রূপগঞ্জ","সোনারগাঁও","সিদ্ধিরগঞ্জ"],
    "মানিকগঞ্জ":["মানিকগঞ্জ সদর","দৌলতপুর","ঘিওর","হরিরামপুর","সাটুরিয়া","শিবালয়","সিংগাইর"],
    "মুন্সীগঞ্জ":["মুন্সীগঞ্জ সদর","গজারিয়া","লৌহজং","শ্রীনগর","সিরাজদিখান","টঙ্গীবাড়ী"],
    "নরসিংদী":["নরসিংদী সদর","বেলাব","মনোহরদী","পলাশ","রায়পুরা","শিবপুর"],
    "কিশোরগঞ্জ":["কিশোরগঞ্জ সদর","অষ্টগ্রাম","বাজিতপুর","ভৈরব","হোসেনপুর","ইটনা","করিমগঞ্জ","কটিয়াদী","কুলিয়ারচর","মিঠামইন","নিকলী","পাকুন্দিয়া","তাড়াইল"],
    "ফরিদপুর":["ফরিদপুর সদর","আলফাডাঙ্গা","ভাঙ্গা","বোয়ালমারী","চরভদ্রাসন","মধুখালী","নগরকান্দা","সদরপুর","সালথা"],
    "গোপালগঞ্জ":["গোপালগঞ্জ সদর","কাশিয়ানী","কোটালীপাড়া","মুকসুদপুর","টুঙ্গিপাড়া"],
    "টাঙ্গাইল":["টাঙ্গাইল সদর","বাসাইল","ভূঞাপুর","দেলদুয়ার","ধনবাড়ী","ঘাটাইল","গোপালপুর","কালিহাতী","মধুপুর","মির্জাপুর","নাগরপুর","সখিপুর"],
    "রাজবাড়ী":["রাজবাড়ী সদর","বালিয়াকান্দি","গোয়ালন্দ","কালুখালী","পাংশা"],
    "শরীয়তপুর":["শরীয়তপুর সদর","ভেদরগঞ্জ","ডামুড্যা","গোসাইরহাট","নড়িয়া","জাজিরা"],
    "মাদারীপুর":["মাদারীপুর সদর","কালকিনি","রাজৈর","শিবচর"]
  },
  "চট্টগ্রাম":{
    "চট্টগ্রাম":["আকবরশাহ","বাকলিয়া","বায়েজিদ","বন্দর","চান্দগাঁও","ডবলমুরিং","ইপিজেড","হালিশহর","হাটহাজারী","কোতোয়ালি","খুলশী","লোহাগাড়া","পাহাড়তলী","পতেঙ্গা","পাঁচলাইশ","রাউজান","রাঙ্গুনিয়া","সন্দ্বীপ","সাতকানিয়া","সীতাকুণ্ড"],
    "কক্সবাজার":["কক্সবাজার সদর","চকরিয়া","কুতুবদিয়া","মহেশখালী","পেকুয়া","রামু","টেকনাফ","উখিয়া"],
    "রাঙ্গামাটি":["রাঙ্গামাটি সদর","কাপ্তাই","কাউখালী","বাঘাইছড়ি","বরকল","লংগদু","রাজস্থলী","বিলাইছড়ি","জুরাছড়ি","নানিয়ারচর"],
    "খাগড়াছড়ি":["খাগড়াছড়ি সদর","দীঘিনালা","পানছড়ি","লক্ষ্মীছড়ি","মহালছড়ি","মানিকছড়ি","রামগড়","মাটিরাঙ্গা","গুইমারা"],
    "বান্দরবান":["বান্দরবান সদর","থানচি","লামা","নাইক্ষ্যংছড়ি","আলীকদম","রোয়াংছড়ি","রুমা"],
    "কুমিল্লা":["কুমিল্লা সদর","বরুড়া","ব্রাহ্মণপাড়া","বুড়িচং","চান্দিনা","চৌদ্দগ্রাম","দাউদকান্দি","দেবিদ্বার","হোমনা","লাকসাম","মেঘনা","মনোহরগঞ্জ","মুরাদনগর","নাঙ্গলকোট","তিতাস"],
    "ফেনী":["ফেনী সদর","ছাগলনাইয়া","দাগনভূঞা","ফুলগাজী","পরশুরাম","সোনাগাজী"],
    "ব্রাহ্মণবাড়িয়া":["ব্রাহ্মণবাড়িয়া সদর","আখাউড়া","বাঞ্ছারামপুর","কসবা","নাসিরনগর","নবীনগর","সরাইল"],
    "চাঁদপুর":["চাঁদপুর সদর","ফরিদগঞ্জ","হাজীগঞ্জ","কচুয়া","মতলব উত্তর","মতলব দক্ষিণ","শাহরাস্তি"],
    "লক্ষ্মীপুর":["লক্ষ্মীপুর সদর","কমলনগর","রামগঞ্জ","রামগতি","রায়পুর"],
    "নোয়াখালী":["নোয়াখালী সদর","বেগমগঞ্জ","চাটখিল","কোম্পানীগঞ্জ","হাতিয়া","কবিরহাট","সেনবাগ","সুবর্ণচর"]
  },
  "রাজশাহী":{
    "রাজশাহী":["রাজশাহী সদর","বাঘা","চারঘাট","দুর্গাপুর","গোদাগাড়ী","মোহনপুর","পবা","পুঠিয়া","তানোর"],
    "নাটোর":["নাটোর সদর","বড়াইগ্রাম","বাগাতিপাড়া","গুরুদাসপুর","লালপুর","সিংড়া"],
    "নওগাঁ":["নওগাঁ সদর","আত্রাই","বদলগাছী","ধামইরহাট","মান্দা","মহাদেবপুর","নিয়ামতপুর","পত্নীতলা","পোরশা","রাণীনগর","সাপাহার"],
    "চাঁপাইনবাবগঞ্জ":["চাঁপাইনবাবগঞ্জ সদর","ভোলাহাট","গোমস্তাপুর","নাচোল","শিবগঞ্জ"],
    "পাবনা":["পাবনা সদর","আটঘরিয়া","বেড়া","ভাঙ্গুড়া","চাটমোহর","ফরিদপুর","ঈশ্বরদী","সাঁথিয়া","সুজানগর"],
    "সিরাজগঞ্জ":["সিরাজগঞ্জ সদর","বেলকুচি","চৌহালি","কামারখন্দ","কাজিপুর","রায়গঞ্জ","শাহজাদপুর","তাড়াশ","উল্লাপাড়া"],
    "বগুড়া":["বগুড়া সদর","আদমদিঘি","ধুনট","দুপচাঁচিয়া","গাবতলী","কাহালু","নন্দীগ্রাম","সারিয়াকান্দি","শাজাহানপুর","শেরপুর","শিবগঞ্জ","সোনাতলা"],
    "জয়পুরহাট":["জয়পুরহাট সদর","আক্কেলপুর","কালাই","ক্ষেতলাল","পাঁচবিবি"]
  },
  "খুলনা":{
    "খুলনা":["খুলনা সদর","বটিয়াঘাটা","দাকোপ","ডুমুরিয়া","ফুলতলা","কয়রা","পাইকগাছা","রূপসা","তেরখাদা"],
    "যশোর":["যশোর সদর","অভয়নগর","বাঘারপাড়া","চৌগাছা","ঝিকরগাছা","কেশবপুর","মণিরামপুর","শার্শা"],
    "সাতক্ষীরা":["সাতক্ষীরা সদর","আশাশুনি","দেবহাটা","কলারোয়া","কালিগঞ্জ","শ্যামনগর","তালা"],
    "বাগেরহাট":["বাগেরহাট সদর","চিতলমারী","ফকিরহাট","কচুয়া","মোংলা","মোরেলগঞ্জ","রামপাল","শরণখোলা"],
    "নড়াইল":["নড়াইল সদর","কালিয়া","লোহাগড়া"],
    "মাগুরা":["মাগুরা সদর","মহম্মদপুর","শালিখা","শ্রীপুর"],
    "ঝিনাইদহ":["ঝিনাইদহ সদর","হরিণাকুণ্ডু","কালীগঞ্জ","কোটচাঁদপুর","মহেশপুর","শৈলকুপা"],
    "কুষ্টিয়া":["কুষ্টিয়া সদর","ভেড়ামারা","দৌলতপুর","খোকসা","কুমারখালী","মিরপুর"],
    "চুয়াডাঙ্গা":["চুয়াডাঙ্গা সদর","আলমডাঙ্গা","দামুড়হুদা","জীবননগর"],
    "মেহেরপুর":["মেহেরপুর সদর","গাংনী","মুজিবনগর"]
  },
  "বরিশাল":{
    "বরিশাল":["বরিশাল সদর","আগৈলঝাড়া","বাকেরগঞ্জ","বানারীপাড়া","গৌরনদী","হিজলা","মেহেন্দিগঞ্জ","মুলাদী","উজিরপুর"],
    "পটুয়াখালী":["পটুয়াখালী সদর","বাউফল","দশমিনা","গলাচিপা","কলাপাড়া","মির্জাগঞ্জ","রাঙ্গাবালী"],
    "ভোলা":["ভোলা সদর","বোরহানউদ্দিন","চরফ্যাশন","দৌলতখান","লালমোহন","মনপুরা","তজুমদ্দিন"],
    "ঝালকাঠি":["ঝালকাঠি সদর","কাঁঠালিয়া","নলছিটি","রাজাপুর"],
    "পিরোজপুর":["পিরোজপুর সদর","ভান্ডারিয়া","কাউখালী","মঠবাড়িয়া","নাজিরপুর","নেছারাবাদ","জিয়ানগর"],
    "বরগুনা":["বরগুনা সদর","আমতলী","বামনা","বেতাগী","পাথরঘাটা","তালতলী"]
  },
  "সিলেট":{
    "সিলেট":["সিলেট সদর","বালাগঞ্জ","বিয়ানীবাজার","বিশ্বনাথ","কোম্পানীগঞ্জ","ফেঞ্চুগঞ্জ","গোলাপগঞ্জ","গোয়াইনঘাট","জকিগঞ্জ","কানাইঘাট","ওসমানীনগর","দক্ষিণ সুরমা"],
    "মৌলভীবাজার":["মৌলভীবাজার সদর","বড়লেখা","জুড়ী","কমলগঞ্জ","কুলাউড়া","রাজনগর","শ্রীমঙ্গল"],
    "হবিগঞ্জ":["হবিগঞ্জ সদর","আজমিরীগঞ্জ","বাহুবল","বানিয়াচং","চুনারুঘাট","লাখাই","মাধবপুর","নবীগঞ্জ"],
    "সুনামগঞ্জ":["সুনামগঞ্জ সদর","বিশ্বম্ভরপুর","দক্ষিণ সুনামগঞ্জ","দিরাই","ধর্মপাশা","জামালগঞ্জ","জগন্নাথপুর","শাল্লা","তাহিরপুর"]
  },
  "রংপুর":{
    "রংপুর":["রংপুর সদর","বদরগঞ্জ","গঙ্গাচড়া","কাউনিয়া","মিঠাপুকুর","পীরগঞ্জ","পীরগাছা","তারাগঞ্জ"],
    "দিনাজপুর":["দিনাজপুর সদর","বিরামপুর","বিরল","বোচাগঞ্জ","চিরিরবন্দর","ফুলবাড়ী","ঘোড়াঘাট","হাকিমপুর","খানসামা","নবাবগঞ্জ","পার্বতীপুর"],
    "কুড়িগ্রাম":["কুড়িগ্রাম সদর","ভুরুঙ্গামারী","চর রাজিবপুর","চিলমারী","ফুলবাড়ী","নাগেশ্বরী","রাজারহাট","রৌমারী","উলিপুর"],
    "গাইবান্ধা":["গাইবান্ধা সদর","ফুলছড়ি","গোবিন্দগঞ্জ","পলাশবাড়ী","সাদুল্লাপুর","সাঘাটা","সুন্দরগঞ্জ"],
    "নীলফামারী":["নীলফামারী সদর","ডিমলা","ডোমার","জলঢাকা","কিশোরগঞ্জ","সৈয়দপুর"],
    "লালমনিরহাট":["লালমনিরহাট সদর","আদিতমারী","কালীগঞ্জ","হাতীবান্ধা","পাটগ্রাম"],
    "ঠাকুরগাঁও":["ঠাকুরগাঁও সদর","বালিয়াডাঙ্গী","হরিপুর","পীরগঞ্জ","রাণীশংকৈল"],
    "পঞ্চগড়":["পঞ্চগড় সদর","আটোয়ারী","বোদা","দেবীগঞ্জ","তেতুলিয়া"]
  },
  "ময়মনসিংহ":{
    "ময়মনসিংহ":["ময়মনসিংহ সদর","ভালুকা","ধোবাউড়া","ফুলবাড়িয়া","গফরগাঁও","গৌরীপুর","হালুয়াঘাট","ঈশ্বরগঞ্জ","মুক্তাগাছা","নান্দাইল","ফুলপুর","তারাকান্দা","ত্রিশাল"],
    "নেত্রকোণা":["নেত্রকোণা সদর","আটপাড়া","বারহাট্টা","দুর্গাপুর","কলমাকান্দা","কেন্দুয়া","খালিয়াজুড়ি","মদন","মোহনগঞ্জ","পূর্বধলা"],
    "জামালপুর":["জামালপুর সদর","বকশীগঞ্জ","দেওয়ানগঞ্জ","ইসলামপুর","মাদারগঞ্জ","মেলান্দহ","সরিষাবাড়ী"],
    "শেরপুর":["শেরপুর সদর","ঝিনাইগাতী","নকলা","নালিতাবাড়ী","শ্রীবরদী"]
  }
};

  function prodDetails(p, v) {
    var out = [], multi = p.variants && p.variants.length > 1;
    if (multi && v && v.name) out.push([p.variantLabel || 'ভার্সন', v.name]);
    (p.specs || []).forEach(function (sp) {
      if (sp[0] === 'ডেলিভারি') return;
      if (multi && String(sp[1]).indexOf('/') > -1) return;
      out.push([sp[0], sp[1]]);
    });
    return out;
  }
  function fillSel(id, arr, ph, sel) { $(id).innerHTML = '<option value="">' + ph + '</option>' + arr.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); $(id).disabled = !arr.length; cbRefresh(id.replace('#', '')); }
  function allDistricts() { var out = []; Object.keys(locationData).forEach(function (dv) { Object.keys(locationData[dv]).forEach(function (d) { out.push(d); }); }); return out.sort(function (a, b) { return a.localeCompare(b, 'bn'); }); }
  /* ---- searchable dropdown (search inside the dropdown) ---- */
  function initCombo(id) {
    var sel = $('#' + id); if (!sel) return;
    sel.classList.add('cb-native'); sel.tabIndex = -1;
    var w = document.createElement('div'); w.className = 'cb'; w.setAttribute('data-cb', id);
    w.innerHTML = '<button type="button" class="cb-btn" aria-haspopup="listbox"><span class="cb-val"></span><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div class="cb-panel" hidden><div class="cb-sw"><input class="cb-q" type="search" placeholder="🔍 খুঁজুন…" autocomplete="off"></div><div class="cb-list" role="listbox"></div></div>';
    sel.insertAdjacentElement('afterend', w);
  }
  function cbRefresh(id) {
    var w = document.querySelector('.cb[data-cb="' + id + '"]'), sel = $('#' + id); if (!w || !sel) return;
    var cur = sel.options[sel.selectedIndex], btn = w.querySelector('.cb-btn');
    w.querySelector('.cb-val').textContent = (cur && cur.value) ? cur.text : (sel.options[0] ? sel.options[0].text : '');
    w.classList.toggle('has', !!(cur && cur.value)); btn.disabled = sel.disabled;
    cbRender(w);
  }
  function cbRender(w) {
    var sel = $('#' + w.getAttribute('data-cb')), q = w.querySelector('.cb-q').value.trim(), h = '', n = 0;
    function item(o) { n++; return '<div class="cb-it' + (o.selected ? ' on' : '') + '" role="option" data-v="' + esc(o.value) + '">' + esc(o.text) + '</div>'; }
    [].forEach.call(sel.children, function (c) {
      if (c.tagName === 'OPTGROUP') {
        var os = [].filter.call(c.children, function (o) { return !q || o.text.indexOf(q) > -1; });
        if (os.length) h += '<div class="cb-gh">' + esc(c.label) + '</div>' + os.map(item).join('');
      } else if (c.value && (!q || c.text.indexOf(q) > -1)) h += item(c);
    });
    w.querySelector('.cb-list').innerHTML = h || '<div class="cb-none">কিছু পাওয়া যায়নি</div>';
  }
  function cbClose() { [].forEach.call(document.querySelectorAll('.cb.open'), function (w) { w.classList.remove('open'); w.querySelector('.cb-panel').hidden = true; }); }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.cb-btn'), it = e.target.closest && e.target.closest('.cb-it');
    if (btn) {
      var w = btn.closest('.cb'), was = w.classList.contains('open'); cbClose();
      if (!was) { w.classList.add('open'); w.querySelector('.cb-panel').hidden = false; var q = w.querySelector('.cb-q'); q.value = ''; cbRender(w); setTimeout(function () { q.focus(); var on = w.querySelector('.cb-it.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }, 30); }
      return;
    }
    if (it) {
      var w2 = it.closest('.cb'), sel = $('#' + w2.getAttribute('data-cb'));
      sel.value = it.getAttribute('data-v'); cbClose(); cbRefresh(w2.getAttribute('data-cb'));
      sel.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    if (!(e.target.closest && e.target.closest('.cb'))) cbClose();
  });
  document.addEventListener('input', function (e) { if (e.target.classList && e.target.classList.contains('cb-q')) cbRender(e.target.closest('.cb')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cbClose(); });
  function fillDist(sel, q) {
    q = String(q || '').trim(); var h = '', n = 0;
    Object.keys(locationData).forEach(function (dv) {
      var ds = Object.keys(locationData[dv]).filter(function (d) { return !q || d.indexOf(q) > -1 || d === sel; });
      if (!ds.length) return;
      h += '<optgroup label="' + esc(dv) + ' বিভাগ">' + ds.map(function (d) { n++; return '<option' + (d === sel ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</optgroup>';
    });
    $('#coDist').innerHTML = '<option value="">' + (n ? 'জেলা নির্বাচন করুন' : 'কোনো জেলা পাওয়া যায়নি') + '</option>' + h;
    $('#coDist').disabled = false; cbRefresh('coDist');
  }
  function thanasOf(dist) { var k = Object.keys(locationData); for (var i = 0; i < k.length; i++) if (locationData[k[i]][dist]) return locationData[k[i]][dist]; return []; }
  function setLoc(dist, th) {
    fillDist(dist, '');
    fillSel('#coThana', dist ? thanasOf(dist) : [], dist ? 'থানা/উপজেলা নির্বাচন করুন' : 'আগে জেলা নির্বাচন করুন', th);
  }
  function onDistrictChange(d) { if (!d) return; var z = d === 'ঢাকা' ? 'in' : 'out'; if (z !== S.zone) { S.zone = z; saveCart(); renderCartUI(); } }
  function onPayChange() {
    var sel = $('input[name="pay"]:checked'); if (!sel) return;
    var p = C.payments.filter(function (x) { return x.id === sel.value; })[0], m = $('#manualBox'), tw = $('#trxWrap');
    if (p && p.manual) {
      m.hidden = false; tw.hidden = false;
      m.innerHTML = '<b>' + esc(p.name) + '</b> এ <b>' + money(totals().total) + '</b> সেন্ড মানি করুন এই নম্বরে: <b style="font-family:Inter">' + esc(p.number) + '</b>। তারপর নিচে ট্রানজেকশন আইডি লিখুন।';
    } else { m.hidden = true; tw.hidden = true; }
  }
  function normPhone(v) { var d = String(v).replace(/[^\d+]/g, '').replace(/^\+?88/, ''); return d; }
  function bnToEn(s) { return String(s).replace(/[০-৯]/g, function (c) { return BNUM.indexOf(c); }); }
  function validate(form) {
    var ok = true, first = null;
    function mark(id, bad) { var f = $(id).closest('.fl'); f.classList.toggle('bad', bad); if (bad) { ok = false; if (!first) first = $(id); } }
    mark('#coName', $('#coName').value.trim().length < 2);
    mark('#coPhone', !/^01[3-9]\d{8}$/.test(normPhone(bnToEn($('#coPhone').value))));
    var em = $('#coEmail').value.trim(); mark('#coEmail', em !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em));
    mark('#coDist', !$('#coDist').value);
    mark('#coThana', !$('#coThana').value);
    mark('#coAddr', $('#coAddr').value.trim().length < 8);
    var sel = $('input[name="pay"]:checked'), p = C.payments.filter(function (x) { return x.id === sel.value; })[0];
    if (p && p.manual) mark('#coTrx', !/^[A-Za-z0-9]{6,}$/.test($('#coTrx').value.trim())); else $('#coTrx') && $('#coTrx').closest('.fl').classList.remove('bad');
    if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); first.focus({ preventScroll: true }); }
    return ok;
  }
  function orderNo() { var d = new Date(), y = String(d.getFullYear()).slice(2), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0'); return (C.orderPrefix || 'BM') + '-' + y + m + dd + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  function orderMessage(o) {
    var L = ['*নতুন অর্ডার — ' + C.brand.name + '*', 'অর্ডার নং: ' + o.no, ''];
    o.items.forEach(function (i, n) { L.push(bn(n + 1) + '. ' + i.title + ' × ' + bn(i.qty) + ' = ' + money(i.line)); (i.details || []).forEach(function (d) { L.push('   • ' + d[0] + ': ' + d[1]); }); });
    L.push('', 'সাবটোটাল: ' + money(o.sub));
    if (o.disc) L.push('কুপন (' + o.coupon + '): −' + money(o.disc));
    L.push('ডেলিভারি: ' + (o.ship ? money(o.ship) : 'ফ্রি'), '*সর্বমোট: ' + money(o.total) + '*', '',
      'নাম: ' + o.cust.name, 'ফোন: ' + o.cust.phone, 'জেলা: ' + o.cust.district, 'থানা/উপজেলা: ' + o.cust.upazila, 'ঠিকানা: ' + o.cust.address);
    if (o.cust.email) L.push('ইমেইল: ' + o.cust.email);
    if (o.cust.note) L.push('নোট: ' + o.cust.note);
    L.push('পেমেন্ট: ' + o.payName + (o.trx ? ' (TrxID: ' + o.trx + ')' : ''));
    return L.join('\n');
  }
  async function submitOrder(e) {
    e.preventDefault();
    var form = e.target; if (!validate(form)) return;
    if (FB_ON) { // অর্ডারের ঠিক আগে লাইভ স্টক যাচাই
      var b0 = $('#coSubmit'), l0 = b0.innerHTML; b0.disabled = true; b0.innerHTML = 'স্টক যাচাই হচ্ছে…';
      lastClamp = false; await loadStock(); b0.disabled = false; b0.innerHTML = l0;
      if (!S.cart.length || lastClamp) { lastClamp = false; toast('স্টক পরিবর্তন হয়েছে — কার্ট আপডেট করা হয়েছে। আবার দেখে নিন।', 'warn'); return; }
    }
    var t = totals(); if (!t.ls.length) return;
    var sel = $('input[name="pay"]:checked'), p = C.payments.filter(function (x) { return x.id === sel.value; })[0];
    var cust = { name: $('#coName').value.trim(), phone: normPhone(bnToEn($('#coPhone').value)), email: $('#coEmail').value.trim(), district: $('#coDist').value, upazila: $('#coThana').value, address: $('#coAddr').value.trim(), note: $('#coNote').value.trim() };
    store.set(K.cust, { name: cust.name, phone: cust.phone, email: cust.email, district: cust.district, upazila: cust.upazila, address: cust.address });
    var o = {
      no: orderNo(), ts: Date.now(), status: 'received',
      items: t.ls.map(function (l) { return { id: l.p.id, vi: l.vi, title: l.p.title, variant: l.v.name, details: prodDetails(l.p, l.v), qty: l.qty, price: l.v.price, line: l.line }; }),
      sub: t.sub, disc: t.disc, coupon: t.disc ? S.coupon : '', ship: t.ship, total: t.total, zone: S.zone,
      cust: cust, pay: p.id, payName: p.name, trx: p.manual ? $('#coTrx').value.trim() : ''
    };
    var btn = $('#coSubmit'); btn.disabled = true; btn.innerHTML = 'অর্ডার পাঠানো হচ্ছে…';
    var sent = null;
    if (C.orderEndpoint) {
      try {
        var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, 9000);
        var res = await fetch(C.orderEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: ac.signal });
        clearTimeout(to); sent = res.ok;
      } catch (err) { sent = false; }
    }
    if (FB_ON) { // Firebase এ অর্ডার সেভ (admin.html এ দেখা যাবে)
      var fbOk = false;
      try { var fr = await fbFetch('orders/' + encodeURIComponent(o.no), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); fbOk = fr.ok; } catch (err2) { fbOk = false; }
      sent = (sent === true || fbOk) ? true : false;
    }
    var orders = store.get(K.orders, []); orders.unshift(o); store.set(K.orders, orders.slice(0, 30));
    S.cart = []; S.coupon = ''; S.couponMsg = null; saveCart(); renderCartUI();
    showConfirm(o, sent);
  }
  var LASTORDER = null;
  function downloadSlip(o) {
    var W = 760, P = 36, y = 0, cv = document.createElement('canvas'), F = 'system-ui,"Noto Sans Bengali","Hind Siliguri",sans-serif';
    var det = [], items = o.items || [];
    var H = 640 + items.length * 40 + items.reduce(function (n, i) { return n + (i.details || []).length * 26; }, 0) + 70;
    cv.width = W * 2; cv.height = H * 2; var c = cv.getContext('2d'); c.scale(2, 2);
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#000'; c.fillRect(0, 0, W, 110);
    c.fillStyle = '#fff'; c.font = '800 30px ' + F; c.fillText(C.brand.name, P, 52); c.font = '500 16px ' + F; c.fillText('অর্ডার স্লিপ • ' + new Date(o.ts).toLocaleDateString('bn-BD'), P, 84);
    c.textAlign = 'right'; c.font = '800 20px ' + F; c.fillText(o.no, W - P, 64); c.textAlign = 'left';
    y = 150;
    function row(l, v, bold) { c.fillStyle = '#555555'; c.font = '500 16px ' + F; c.fillText(l, P, y); c.fillStyle = '#000000'; c.font = (bold ? '800 ' : '600 ') + '16px ' + F; c.textAlign = 'right'; c.fillText(v, W - P, y); c.textAlign = 'left'; y += 30; }
    function line() { c.strokeStyle = '#999999'; c.beginPath(); c.moveTo(P, y - 10); c.lineTo(W - P, y - 10); c.stroke(); y += 14; }
    c.fillStyle = '#000000'; c.font = '800 18px ' + F; c.fillText('পণ্য', P, y); y += 32;
    items.forEach(function (i) {
      c.fillStyle = '#000000'; c.font = '700 17px ' + F; c.fillText(i.title + ' × ' + bn(i.qty), P, y);
      c.textAlign = 'right'; c.fillText(money(i.line), W - P, y); c.textAlign = 'left'; y += 26;
      (i.details || []).forEach(function (d) { c.fillStyle = '#555555'; c.font = '500 14.5px ' + F; c.fillText('• ' + d[0] + ': ' + d[1], P + 14, y); y += 24; });
      y += 10;
    });
    line(); row('সাবটোটাল', money(o.sub)); if (o.disc) row('কুপন ছাড়', '−' + money(o.disc)); row('ডেলিভারি', o.ship ? money(o.ship) : 'ফ্রি');
    c.fillStyle = '#eeeeee'; c.fillRect(P, y - 8, W - 2 * P, 46); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.strokeRect(P, y - 8, W - 2 * P, 46); c.lineWidth = 1; c.fillStyle = '#000000'; c.font = '800 20px ' + F; c.fillText('সর্বমোট', P + 14, y + 22); c.fillStyle = '#000000'; c.textAlign = 'right'; c.fillText(money(o.total), W - P - 14, y + 22); c.textAlign = 'left'; y += 74;
    c.fillStyle = '#000000'; c.font = '800 18px ' + F; c.fillText('ডেলিভারি তথ্য', P, y); y += 30;
    row('নাম', o.cust.name); row('ফোন', o.cust.phone); if (o.cust.email) row('ইমেইল', o.cust.email); row('জেলা / থানা', o.cust.district + ' / ' + (o.cust.upazila || '')); 
    var ad = o.cust.address; if (ad.length > 46) ad = ad.slice(0, 45) + '…'; row('ঠিকানা', ad); row('পেমেন্ট', o.payName + (o.trx ? ' (' + o.trx + ')' : ''));
    y += 14; c.fillStyle = '#ffffff'; c.strokeStyle = '#000000'; c.setLineDash([6, 5]); c.fillRect(P, y, W - 2 * P, 150); c.strokeRect(P, y, W - 2 * P, 150); c.setLineDash([]);
    c.fillStyle = '#000000'; c.font = '800 19px ' + F; c.fillText('রিভিউ দিন, ২য় অর্ডারে ৫% ছাড় পান', P + 20, y + 40);
    c.fillStyle = '#222222'; c.font = '500 15px ' + F; c.fillText('পণ্য হাতে পেয়ে আপনার রিভিউ পাঠান।', P + 20, y + 72); c.fillText('QR স্ক্যান করলে WhatsApp এ রিভিউ লেখা যাবে।', P + 20, y + 98); c.fillText('আমরা ৫% ছাড়ের কুপন পাঠিয়ে দেব।', P + 20, y + 124);
    try {
      var q = qrcode(0, 'M'); q.addData(waLink('আসসালামু আলাইকুম, অর্ডার ' + o.no + ' এর রিভিউ:\n')); q.make();
      var n = q.getModuleCount(), sz = 122, cs = sz / n, qx = W - P - sz - 16, qy = y + 14;
      c.fillStyle = '#fff'; c.fillRect(qx - 6, qy - 6, sz + 12, sz + 12); c.fillStyle = '#000000';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(qx + k * cs, qy + r * cs, cs + .5, cs + .5);
    } catch (e) {}
    c.fillStyle = '#666666'; c.font = '500 14px ' + F; c.textAlign = 'center'; c.fillText('ধন্যবাদ! — ' + C.brand.name, W / 2, H - 22);
    cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = o.no + '-slip.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
  }
  function showConfirm(o, sent) {
    LASTORDER = o;
    var msg = orderMessage(o), link = waLink(msg);
    $('#confirmBody').innerHTML = '<div class="ok-wrap"><div class="ok-ico">' + ic('check') + '</div><h2>ধন্যবাদ, ' + esc(o.cust.name.split(' ')[0]) + '!</h2><p>' + (sent === true ? 'আপনার অর্ডারটি গ্রহণ করা হয়েছে।' : 'অর্ডার তৈরি হয়েছে — নিচের বাটনে WhatsApp এ পাঠিয়ে নিশ্চিত করুন।') + '</p><div class="ono">' + esc(o.no) + '</div>' +
      '<div class="ok-box"><div><span>পেমেন্ট</span><b>' + esc(o.payName) + '</b></div><div><span>ডেলিভারি</span><b>' + esc(o.cust.district) + '</b></div><div><span>সর্বমোট</span><b style="color:var(--ind)">' + money(o.total) + '</b></div></div>' +
      (sent !== true ? '<div class="note">সার্ভারে অর্ডার পাঠানো যায়নি। অনুগ্রহ করে নিচের বাটনে WhatsApp এ অর্ডারটি পাঠিয়ে নিশ্চিত করুন।</div>' : '') +
      (waOK ? '<a class="btn btn-wa btn-lg btn-block" href="' + link + '" target="_blank" rel="noopener">' + ic('chat') + 'WhatsApp এ অর্ডার পাঠান</a>' :
        '<div class="note">অর্ডার নম্বরটি সংরক্ষণ করুন। নিচের বাটনে অর্ডারের বিবরণ কপি করে আমাদের পাঠান।</div><button class="btn btn-wa btn-lg btn-block" data-act="copy-msg">' + ic('copy') + 'অর্ডারের বিবরণ কপি করুন</button>') +
      '<button class="btn btn-primary btn-block" style="margin-top:10px" data-act="slip">অর্ডার স্লিপ ডাউনলোড করুন</button><div class="note" style="margin-top:10px">🎁 রিভিউ দিলে ২য় অর্ডারে ৫% ছাড়—স্লিপে QR কোড আছে।</div><button class="btn btn-outline btn-block" style="margin-top:10px" data-act="shop-close">আরও পণ্য দেখুন</button></div>';
    $('#confirmBody').dataset.msg = msg;
    openP('confirm');
  }

  /* ---------- track / policy ---------- */
  function renderTrack(res) {
    $('#trackBody').innerHTML = '<div class="pol"><h2>অর্ডার ট্র্যাকিং</h2><p>অর্ডার নম্বর দিন (যেমন: ' + esc(C.orderPrefix || 'BM') + '-২৪১২০৪-AB12)।</p></div>' +
      '<form id="trackForm" class="coupon" novalidate><input class="inp" id="trackInput" placeholder="অর্ডার নম্বর" style="text-transform:uppercase" aria-label="অর্ডার নম্বর"><button class="btn btn-primary" type="submit">খুঁজুন</button></form><div class="track-res" id="trackRes">' + (res || '') + '</div>';
  }
  function trackLookup(no) {
    no = bnToEn(no).trim().toUpperCase(); if (!no) return '<div class="note">অর্ডার নম্বর লিখুন।</div>';
    var o = store.get(K.orders, []).filter(function (x) { return x.no.toUpperCase() === no; })[0];
    var wa = waOK ? '<a class="btn btn-wa btn-block" style="margin-top:10px" data-wa href="' + waLink('আসসালামু আলাইকুম, আমার অর্ডার নম্বর ' + no + ' এর অবস্থা জানতে চাই।') + '" target="_blank" rel="noopener">' + ic('chat') + 'WhatsApp এ অবস্থা জানুন</a>' : '';
    if (!o) return '<div class="note">এই ডিভাইসে "' + esc(no) + '" নম্বরের কোনো অর্ডার পাওয়া যায়নি। অর্ডারের সর্বশেষ অবস্থা জানতে আমাদের সাথে যোগাযোগ করুন।</div>' + wa;
    var dt = new Date(o.ts).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
    return '<div class="ok-box"><div><span>অর্ডার নং</span><b>' + esc(o.no) + '</b></div><div><span>তারিখ</span><b>' + esc(dt) + '</b></div><div><span>অবস্থা</span><b style="color:var(--grn)">অর্ডার গৃহীত — কনফার্মেশনের অপেক্ষায়</b></div><div><span>সর্বমোট</span><b>' + money(o.total) + '</b></div><div><span>পেমেন্ট</span><b>' + esc(o.payName) + '</b></div></div>' + wa;
  }
  function openPolicy(k) {
    var p = C.policies[k]; if (!p) return;
    $('#policyBody').innerHTML = '<div class="pol"><h2>' + esc(p.title) + '</h2>' + p.body.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>';
    openP('policy');
  }

  /* ---------- events ---------- */
  function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function goProducts() { closeAll(); var e = $('#products'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }
  function closeAll() { Object.keys(PANELS).forEach(function (k) { setP(k, false); }); }
  function handleOpen(v) {
    if (v === 'search') { openP('search'); renderSearch(); }
    else if (v === 'cart') openP('cart');
    else if (v === 'track') { renderTrack(); openP('track'); }
    else if (v.indexOf('policy:') === 0) openPolicy(v.slice(7));
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-stop]')) { return; }
    var wa = t.closest('a[data-wa]');
    if (wa && !waOK) { e.preventDefault(); toast('WhatsApp নম্বর এখনও কনফিগার করা হয়নি (js/config.js → contact.whatsapp)।', 'warn'); return; }
    var op = t.closest('[data-open]');
    if (op) { e.preventDefault(); var cl = op.getAttribute('data-close'); if (cl) closeP(cl); handleOpen(op.getAttribute('data-open')); return; }
    var cl2 = t.closest('[data-close]');
    if (cl2 && !t.closest('[data-act]')) { var n = cl2.getAttribute('data-close'); closeP(n); if (cl2.tagName === 'A') { /* anchor navigation continues */ } return; }
    var a = t.closest('[data-act]'); if (!a) return;
    var act = a.getAttribute('data-act'), id = a.getAttribute('data-id');
    switch (act) {
      case 'open': if (isOpen('search')) closeP('search'); openProduct(id); break;
      case 'add': if (addToCart(id)) { toast('কার্টে যোগ হয়েছে ✓', 'good'); } break;
      case 'spotimg': spotImg(id, +a.getAttribute('data-i')); break;
      case 'heroorder': { var hl = heroList(), hp = hl[heroIdx % hl.length]; if (hp && addToCart(hp.id)) { toast('কার্টে যোগ হয়েছে ✓', 'good'); openP('cart'); } break; }
      case 'spotv': spotPick(id, +a.getAttribute('data-i')); break;
      case 'sadd': if (addToCart(id, S.spv[id])) { toast('কার্টে যোগ হয়েছে ✓', 'good'); } break;
      case 'sbuy': if (addToCart(id, S.spv[id])) openCheckout(); break;
      case 'chip': S.cat = a.getAttribute('data-cat'); renderChips(); renderProducts(); break;
      case 'reset': S.cat = 'all'; S.q = ''; $('#filterSearch').value = ''; renderChips(); renderProducts(); break;
      case 'buy': if (addToCart(id)) openCheckout(); break;
      case 'shop': goProducts(); break;
      case 'shop-close': closeP('confirm'); goProducts(); break;
      case 'hero': heroIdx = +a.getAttribute('data-i'); renderHero(); restartHero(); break;
      case 'faq': var it = a.closest('.acc-i'), open = !it.classList.contains('open'); $$('.acc-i.open').forEach(function (x) { x.classList.remove('open'); x.querySelector('.acc-q').setAttribute('aria-expanded', 'false'); }); if (open) { it.classList.add('open'); a.setAttribute('aria-expanded', 'true'); } break;
      case 'top': scrollToTop(); break;
      case 'copy-code': copyText(a.getAttribute('data-code'), 'কুপন কোড কপি হয়েছে'); break;
      case 'copy-msg': copyText($('#confirmBody').dataset.msg || '', 'অর্ডারের বিবরণ কপি হয়েছে'); break;
      case 'qty': setQty(a.getAttribute('data-key'), +a.getAttribute('data-d')); break;
      case 'rm': removeLine(a.getAttribute('data-key')); break;
      case 'clear': if (true) { S.cart = []; S.coupon = ''; saveCart(); renderCartUI(); } break;
      case 'coupon-apply': applyCoupon(); break;
      case 'coupon-rm': S.coupon = ''; S.couponMsg = null; S.couponDraft = ''; saveCart(); renderCartUI(); break;
      case 'checkout': openCheckout(); break;
      case 'gal': S.pm.img = +a.getAttribute('data-i'); renderProductBody(); break;
      case 'variant': S.pm.v = +a.getAttribute('data-i'); S.pm.qty = 1; renderProductBody(); break;
      case 'pqty': var pv = getP(S.pm.id).variants[S.pm.v], nq = S.pm.qty + (+a.getAttribute('data-d')); if (nq < 1) nq = 1; if (nq > pv.stock) { nq = pv.stock; toast('সর্বোচ্চ ' + bn(pv.stock) + 'টি পাওয়া যাবে।', 'warn'); } S.pm.qty = nq; renderProductBody(); break;
      case 'padd': if (addToCart(S.pm.id, S.pm.v, S.pm.qty)) { toast('কার্টে যোগ হয়েছে ✓', 'good'); } break;
      case 'porder': if (addToCart(S.pm.id, S.pm.v, S.pm.qty)) { closeP('product'); openCheckout(); } break;
      case 'slip': if (LASTORDER) downloadSlip(LASTORDER); break;
      case 'shot': $('#lbStage').innerHTML = '<img class="media-img" style="max-width:100%;max-height:88vh;object-fit:contain" src="' + esc((C.reviewShots || [])[+a.getAttribute('data-i')] || '') + '" alt="">'; openP('lightbox'); break;
      case 'lightbox': var p0 = getP(S.pm.id); $('#lbStage').innerHTML = media(p0, S.pm.img); openP('lightbox'); break;
      case 'cmp-open': openCompare(); break;
      case 'cmp-clear': S.compare = []; renderCompareTray(); renderProducts(); break;
    }
  });
  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg, 'good'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('কপি করা যায়নি।', 'warn'); } ta.remove(); }
  }
  function applyCoupon() {
    var code = ($('#couponInput').value || '').trim().toUpperCase(); S.couponDraft = code;
    if (!code) { S.couponMsg = { t: 'bad', s: 'কুপন কোড লিখুন।' }; return renderCartUI(); }
    if (!C.coupons[code]) { S.couponMsg = { t: 'bad', s: 'কুপন কোডটি সঠিক নয়।' }; return renderCartUI(); }
    S.coupon = code; S.couponMsg = null; saveCart(); renderCartUI();
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-cmp]')) {
      var id = t.getAttribute('data-cmp');
      if (t.checked) { if (S.compare.length >= 3) { t.checked = false; toast('সর্বোচ্চ ৩টি পণ্য তুলনা করা যায়।', 'warn'); return; } S.compare.push(id); }
      else S.compare = S.compare.filter(function (x) { return x !== id; });
      renderCompareTray();
    } else if (t.matches('input[name="zone"]')) { S.zone = t.value; saveCart(); renderCartUI(); }
    else if (t.matches('input[name="pay"]')) onPayChange();
    else if (t.id === 'coDist') { setLoc(t.value, ''); onDistrictChange(t.value); onPayChange(); }
    else if (t.id === 'sortSelect') { S.sort = t.value; renderProducts(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'filterSearch') { S.q = t.value; renderProducts(); }
    else if (t.id === 'searchInput') renderSearch();
    else if (t.id === 'couponInput') S.couponDraft = t.value;
    else if (t.closest && t.closest('.fl.bad')) t.closest('.fl').classList.remove('bad');
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'coForm') submitOrder(e);
    else if (f.id === 'trackForm') { e.preventDefault(); $('#trackRes').innerHTML = trackLookup($('#trackInput').value); }
    else if (f.id === 'newsForm') {
      e.preventDefault(); var em = $('#newsEmail').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { toast('সঠিক ইমেইল দিন।', 'warn'); return; }
      var list = store.get(K.news, []); if (list.indexOf(em) < 0) list.push(em); store.set(K.news, list);
      if (C.newsletter.endpoint) { try { fetch(C.newsletter.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em }) }).catch(function () { }); } catch (x) { } }
      $('#newsEmail').value = ''; toast('ধন্যবাদ! সাবস্ক্রিপশন সফল হয়েছে।', 'good');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var order = ['lightbox', 'confirm', 'compare', 'policy', 'track', 'checkout', 'product', 'search', 'cart', 'menu'];
      for (var i = 0; i < order.length; i++) if (isOpen(order[i])) { closeP(order[i]); break; }
    }
  });
  /* image hover zoom */
  document.addEventListener('mousemove', function (e) { if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var g = e.target.closest && e.target.closest('.gal-main'); if (!g) return;
    var z = $('.zoomable', g); if (!z) return; var r = g.getBoundingClientRect();
    z.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; z.style.transform = 'scale(1.7)';
  });
  document.addEventListener('mouseout', function (e) { var g = e.target.closest && e.target.closest('.gal-main'); if (g && !g.contains(e.relatedTarget)) { var z = $('.zoomable', g); if (z) z.style.transform = ''; } });

  $('#menuBtn').addEventListener('click', function () { openP('menu'); });
  $('#searchBtn').addEventListener('click', function () { handleOpen('search'); });
  $('#cartBtn').addEventListener('click', function () { openP('cart'); });
  $('#heroCta2').addEventListener('click', function () { var l = heroList()[0]; if (l && addToCart(l.id)) openCheckout(); else if (!l) goProducts(); });
  $('#ctaBtn').addEventListener('click', function () { if (S.cart.length) openCheckout(); else goProducts(); });
  $('#toTop').addEventListener('click', scrollToTop);
  $('#mbarBtn').addEventListener('click', function () { if (S.cart.length) openCheckout(); else goProducts(); });
  $('#logoLink').addEventListener('click', function () { closeAll(); });

  /* scroll: sticky shadow, back-to-top, scroll-spy */
  var spyIds = NAV.map(function (n) { return n[0]; });
  function onScroll() {
    var y = window.scrollY;
    $('#header').classList.toggle('stuck', y > 8);
    $('#toTop').classList.toggle('show', y > 600);
    var cur = 'home';
    spyIds.forEach(function (id) { var el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= 120) cur = id; });
    $$('[data-spy]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-spy') === cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* anchor offset for sticky header */
  document.documentElement.style.scrollPaddingTop = '84px';

  /* reveal */
  function initReveal() {
    var els = $$('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12, rootMargin: '0px 0px -30px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  function restartHero() { clearInterval(heroTimer); heroTimer = setInterval(function () { if (document.hidden || document.body.classList.contains('lock')) return; heroIdx++; renderHero(); }, 6000); }

  /* ---------- Firebase: live stock + order save (config.js → firebase.databaseURL) ---------- */
  var FBC = C.firebase || {};
  var FB_ON = !!(FBC.databaseURL && /^https:\/\//.test(FBC.databaseURL));
  function fbFetch(path, opt, ms) {
    var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, ms || 9000);
    opt = opt || {}; opt.signal = ac.signal;
    return fetch(FBC.databaseURL.replace(/\/+$/, '') + '/' + path + '.json', opt).then(function (r) { clearTimeout(to); return r; }, function (e) { clearTimeout(to); throw e; });
  }
  var lastClamp = false;
  function clampCart() { // কার্টের পরিমাণ স্টকের বেশি হলে কমিয়ে দেয়; পরিবর্তন হলে true
    var ch = false;
    S.cart = S.cart.filter(function (i) {
      var v = getP(i.id).variants[i.v];
      if (v.stock <= 0) { ch = true; return false; }
      if (i.qty > v.stock) { i.qty = v.stock; ch = true; }
      return true;
    });
    if (ch) saveCart();
    return ch;
  }
  function applyStock(map) {
    PRODUCTS.forEach(function (p) { p.variants.forEach(function (v, i) { var n = map[p.id + '_' + i]; if (typeof n === 'number' && n >= 0) v.stock = n; }); });
    if (clampCart()) lastClamp = true;
    renderProducts(); renderFeatured(); renderSpotlight(); renderRecent(); renderHero(); renderCartUI(); initReveal();
  }
  function loadStock() {
    if (!FB_ON) return Promise.resolve(false);
    return fbFetch('stock').then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (!m || typeof m !== 'object') return false;
      applyStock(m); return true;
    }).catch(function () { return false; });
  }

  /* ---------- init ---------- */
  try {
    renderStatic(); renderChips(); renderProducts(); renderFeatured(); renderSpotlight(); renderDuo(); renderRecent(); renderHero(); renderCartUI(); renderCompareTray();
    restartHero(); initReveal(); onScroll();
    loadStock();
  } catch (err) {
    console.error(err);
    $('#productGrid').innerHTML = '<div class="empty"><div class="ico">' + ic('info') + '</div><h3>কিছু একটা সমস্যা হয়েছে</h3><p>পেজটি লোড করা যায়নি।</p><button class="btn btn-primary" onclick="location.reload()">আবার চেষ্টা করুন</button></div>';
  }
})();
