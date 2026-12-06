/* ===== admin-site.js — সাইটের প্রতিটি অংশ এডিট করার ফর্ম (সাইট সেটিংস + পণ্য) =====
   সেভ করলে Firebase  siteConfig/{section} এ JSON স্ট্রিং হিসেবে যায়; সাইট খোলার সময় js/boot.js সেটা config এর উপর বসায়।
   "রিসেট" করলে ওই সেকশন আবার js/config.js এর ডিফল্টে ফিরে যায়। */
(function () {
  'use strict';
  var A = window.ADM; if (!A || !A.ready) return;
  var $ = A.$, $$ = A.$$, esc = A.esc, db = A.db, toast = A.toast, clone = A.clone, isObj = A.isObj, bn = A.bn, money = A.money;

  var ICONS = ['truck', 'shield', 'card', 'headset', 'sparkle', 'book', 'check', 'gift', 'refresh', 'bolt', 'phone', 'chat', 'mail', 'pin', 'clock', 'info', 'cart'].map(function (i) { return [i, i]; });
  var TCOL = [['indigo', 'ইন্ডিগো'], ['green', 'সবুজ'], ['orange', 'কমলা'], ['dark', 'ডার্ক']];

  /* ---------- ডিফল্ট (index.html এ যা আগে থেকে লেখা আছে) ---------- */
  var DEF = {
    theme: { primary: '#2d1fc0', accent: '#32cae8', dark: '#171b44' },
    navLabels: { home: 'হোম', spotlight: 'বিশেষ পণ্য', products: 'সব পণ্য', why: 'কেন আমরা', faq: 'জিজ্ঞাসা' },
    sections: { spotlight: true, featuredSec: true, trustSec: true, why: true, steps: true, payment: false, about: false, shotsSec: true, reviews: true, faq: true, ctaSec: false, contact: false, reviewOfferWrap: true, recentSec: true },
    steps: [{ title: 'পণ্য বাছুন', text: 'পছন্দের পণ্যটি দেখে “এখনই অর্ডার করুন” চাপুন।' }, { title: 'তথ্য দিন', text: 'নাম, ফোন নম্বর ও ঠিকানা লিখে অর্ডার কনফার্ম করুন।' }, { title: 'হাতে পেয়ে পেমেন্ট', text: 'পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে টাকা দিন।' }],
    heads: {
      products: { eyebrow: 'ALL PRODUCTS' },
      spotlight: { eyebrow: 'OUR SPECIAL PICKS', title: 'আমাদের {{বিশেষ পণ্য}}', sub: '' },
      featuredSec: { eyebrow: 'FEATURED', title: 'বিশেষ {{বাছাই}}', sub: 'আমাদের নির্বাচিত পণ্যগুলো এক নজরে।' },
      why: { eyebrow: 'WHY CHOOSE US', title: 'কেন {{YES SHOP BD}}?', sub: '' },
      steps: { eyebrow: 'HOW IT WORKS', title: 'অর্ডার করুন {{মাত্র ৩ ধাপে}}', sub: 'পণ্য হাতে পেয়ে টাকা দিন।' },
      payment: { eyebrow: 'PAYMENT & DELIVERY', title: 'নিরাপদ পেমেন্ট ও ডেলিভারি মাধ্যম', sub: '' },
      shotsSec: { eyebrow: 'REAL FEEDBACK', title: 'ক্রেতাদের {{রিভিউ স্ক্রিনশট}}', sub: '' },
      reviews: { eyebrow: 'CUSTOMER REVIEWS', title: 'ক্রেতাদের {{মতামত}}', sub: 'যাঁরা আমাদের থেকে কিনেছেন, তাঁদের কথা।' },
      faq: { eyebrow: 'FAQ', title: 'সাধারণ {{জিজ্ঞাসা}}', sub: '' },
      contact: { eyebrow: 'CONTACT', title: 'যোগাযোগ {{করুন}}', sub: 'যেকোনো প্রশ্নে আমরা পাশে আছি।' }
    }
  };
  function cur(key) { // সেভ করা মান → না থাকলে ডিফল্ট
    var v = A.site()[key];
    if (key in DEF) {
      if (v == null) return clone(DEF[key]);
      if (key === 'heads') { var o = clone(DEF.heads); Object.keys(v).forEach(function (id) { o[id] = Object.assign({}, o[id], v[id]); }); return o; }
      return isObj(v) && isObj(DEF[key]) ? Object.assign({}, DEF[key], v) : v;
    }
    return A.eff(key);
  }

  /* ---------- ফর্ম বিল্ডার ---------- */
  var REG = [];
  var T = function (k, l, o) { return Object.assign({ k: k, l: l, t: 'text' }, o); };
  var TA = function (k, l, o) { return Object.assign({ k: k, l: l, t: 'textarea' }, o); };
  var N = function (k, l, o) { return Object.assign({ k: k, l: l, t: 'number' }, o); };
  var B = function (k, l) { return { k: k, l: l, t: 'bool' }; };
  var S = function (k, l, o) { return { k: k, l: l, t: 'select', o: o }; };
  var IMG = function (k, l) { return { k: k, l: l, t: 'image' }; };
  var COL = function (k, l) { return { k: k, l: l, t: 'color' }; };
  var LST = function (k, l, f, o) { return Object.assign({ k: k, l: l, t: 'list', f: f }, o); };
  var STR = function (k, l, item, o) { return Object.assign({ k: k, l: l, t: 'list', item: item }, o); };

  function optH(list, val) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function lblH(f) { return f.l ? '<span class="fl-l">' + esc(f.l) + (f.hint ? ' <small>' + esc(f.hint) + '</small>' : '') + '</span>' : ''; }
  function fieldHTML(f, val) {
    var k = esc(f.k), open = '<div class="fld" data-k="' + k + '" data-t="' + f.t + '">', v = val == null ? '' : val;
    switch (f.t) {
      case 'text': return open + '<label>' + lblH(f) + '<input type="text" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.ro ? ' readonly' : '') + '></label></div>';
      case 'textarea': return open + '<label>' + lblH(f) + '<textarea rows="' + (f.rows || 3) + '">' + esc(v) + '</textarea></label></div>';
      case 'number': return open + '<label>' + lblH(f) + '<input type="number" step="any" inputmode="decimal" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '></label></div>';
      case 'bool': return open + '<label class="chk"><input type="checkbox"' + (val ? ' checked' : '') + '> <span>' + esc(f.l) + (f.hint ? ' <small>' + esc(f.hint) + '</small>' : '') + '</span></label></div>';
      case 'select': return open + '<label>' + lblH(f) + '<select>' + optH(f.o, v) + '</select></label></div>';
      case 'color': return open + '<label>' + lblH(f) + '<input type="color" value="' + (/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000') + '"></label></div>';
      case 'multi': return open + lblH(f) + '<div class="multi">' + f.o.map(function (o) { return '<label class="chk"><input type="checkbox" value="' + esc(o[0]) + '"' + ((val || []).indexOf(o[0]) >= 0 ? ' checked' : '') + '> <span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div></div>';
      case 'image': return open + lblH(f) + '<div class="img-row"><img class="img-pv" alt="" src="' + esc(v) + '"' + (v ? '' : ' hidden') + '><input type="text" class="img-url" value="' + esc(v) + '" placeholder="ছবির URL পেস্ট করুন অথবা আপলোড করুন"><button type="button" class="btn ghost sm" data-imgup>আপলোড</button><input type="file" accept="image/*" hidden></div></div>';
      case 'group': return open + lblH(f) + '<div class="grp-body">' + f.f.map(function (s) { return fieldHTML(s, (val || {})[s.k]); }).join('') + '</div></div>';
      case 'list':
        var id = REG.indexOf(f); if (id < 0) id = REG.push(f) - 1;
        return open.replace('data-t', 'data-fid="' + id + '" data-t') + lblH(f) + '<div class="lst">' + (val || []).map(function (it) { return liHTML(f, it); }).join('') + '</div><button type="button" class="btn ghost sm" data-add>+ ' + esc(f.add || 'যোগ করুন') + '</button></div>';
    }
    return '';
  }
  function liHTML(f, item) {
    var inner = f.f ? f.f.map(function (s) { return fieldHTML(s, item ? item[s.k] : undefined); }).join('') : fieldHTML(Object.assign({}, f.item, { k: '_' }), item);
    return '<div class="li"><div class="li-h"><button type="button" data-mvup title="উপরে">↑</button><button type="button" data-mvdn title="নিচে">↓</button><button type="button" data-rm title="মুছুন">✕</button></div>' + inner + '</div>';
  }
  function child(root, k) { for (var i = 0; i < root.children.length; i++) { var c = root.children[i]; if (c.classList.contains('fld') && c.dataset.k === k) return c; } return null; }
  function collect(defs, root) {
    var o = {};
    defs.forEach(function (f) { var w = child(root, f.k); if (w) { var v = val(f, w); if (v !== undefined) o[f.k] = v; } });
    return o;
  }
  function val(f, w) {
    switch (f.t) {
      case 'number': var s = w.querySelector('input').value.trim(); return s === '' || isNaN(+s) ? undefined : +s;
      case 'bool': return w.querySelector('input').checked;
      case 'multi': return $$('input:checked', w).map(function (i) { return i.value; });
      case 'select': return w.querySelector('select').value;
      case 'textarea': return w.querySelector('textarea').value.trim();
      case 'group': return collect(f.f, w.querySelector('.grp-body'));
      case 'image': return w.querySelector('.img-url').value.trim();
      case 'list': return [].map.call(w.querySelector('.lst').children, function (li) { return f.f ? collect(f.f, li) : val(Object.assign({}, f.item, { k: '_' }), child(li, '_')); });
      default: return w.querySelector('input').value.trim();
    }
  }

  /* ---------- ছবি আপলোড (Firebase Storage) ---------- */
  function resize(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var r = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var png = file.type === 'image/png'; URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? res({ blob: b, ext: png ? 'png' : 'jpg', type: png ? 'image/png' : 'image/jpeg' }) : rej(new Error('resize')); }, png ? 'image/png' : 'image/jpeg', 0.85);
      };
      img.onerror = function () { rej(new Error('ছবিটি পড়া যায়নি')); }; img.src = u;
    });
  }
  function upload(file) {
    if (!A.storage) return Promise.reject(new Error('Storage চালু নেই — ছবির URL পেস্ট করুন (বিস্তারিত FIREBASE-SETUP.md)'));
    return resize(file).then(function (r) {
      var ref = A.storage.ref('site/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + r.ext);
      return ref.put(r.blob, { contentType: r.type }).then(function () { return ref.getDownloadURL(); });
    });
  }
  function setPv(row, url) { var pv = $('.img-pv', row); pv.src = url; pv.hidden = !url; }

  /* ---------- list / image বাটনের ইভেন্ট (root এর ভিতরে) ---------- */
  function wire(root, onDirty) {
    root.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t || !root.contains(t)) return;
      var li = t.closest('.li');
      if (t.hasAttribute('data-add')) {
        var w = t.closest('.fld[data-t="list"]'), f = REG[+w.dataset.fid];
        w.querySelector('.lst').insertAdjacentHTML('beforeend', liHTML(f, clone(f.blank) || {})); onDirty && onDirty();
      } else if (t.hasAttribute('data-rm') && li) { li.remove(); onDirty && onDirty(); }
      else if (t.hasAttribute('data-mvup') && li && li.previousElementSibling) { li.parentNode.insertBefore(li, li.previousElementSibling); onDirty && onDirty(); }
      else if (t.hasAttribute('data-mvdn') && li && li.nextElementSibling) { li.parentNode.insertBefore(li.nextElementSibling, li); onDirty && onDirty(); }
      else if (t.hasAttribute('data-imgup')) { t.parentNode.querySelector('input[type=file]').click(); }
    });
    root.addEventListener('change', function (e) {
      var i = e.target;
      if (i.type === 'file' && i.files[0]) {
        var row = i.closest('.img-row'), btn = $('[data-imgup]', row); btn.disabled = true; btn.textContent = 'আপলোড হচ্ছে…';
        upload(i.files[0]).then(function (url) { $('.img-url', row).value = url; setPv(row, url); onDirty && onDirty(); toast('ছবি আপলোড হয়েছে', 'good'); })
          .catch(function (err) { toast(err.message || 'আপলোড হয়নি', 'bad'); })
          .then(function () { btn.disabled = false; btn.textContent = 'আপলোড'; i.value = ''; });
        return;
      }
      if (i.classList.contains('img-url')) setPv(i.closest('.img-row'), i.value.trim());
      onDirty && onDirty();
    });
    root.addEventListener('input', function (e) { if (e.target.classList.contains('img-url')) setPv(e.target.closest('.img-row'), e.target.value.trim()); onDirty && onDirty(); });
  }

  /* =====================================================================
     সাইট সেটিংস — সেকশনের তালিকা
     ===================================================================== */
  var listSec = function (key, title, desc, field, extra) { return Object.assign({ key: key, title: title, desc: desc, fields: [field], from: function (v) { return { list: v || [] }; }, to: function (o) { return o.list || []; } }, extra); };
  var primSec = function (key, title, desc, f) { return { key: key, title: title, desc: desc, fields: [Object.assign({ k: 'v' }, f)], from: function (v) { return { v: v }; }, to: function (o) { return o.v; } }; };

  var SECS = [
    { g: 'সাধারণ', items: [
      { key: 'brand', title: 'ব্র্যান্ড ও লোগো', fields: [T('name', 'দোকানের নাম'), T('tagline', 'ট্যাগলাইন'), TA('description', 'বর্ণনা (SEO ও ফুটারে)'), T('currency', 'টাকার চিহ্ন'), IMG('logo', 'লোগো (ফাঁকা = img/logo.png)')] },
      { key: 'contact', title: 'যোগাযোগ', fields: [T('phone', 'ফোন (দেখানোর জন্য)'), T('whatsapp', 'WhatsApp নম্বর', { hint: 'শুধু ডিজিট, দেশ কোডসহ: 8801…' }), T('email', 'ইমেইল'), T('address', 'ঠিকানা'), T('hours', 'সময়')] },
      { key: 'social', title: 'সোশ্যাল লিংক', desc: 'ফাঁকা রাখলে আইকন দেখাবে না।', fields: [T('facebook', 'Facebook'), T('instagram', 'Instagram'), T('youtube', 'YouTube'), T('tiktok', 'TikTok')] },
      primSec('announcement', 'উপরের ঘোষণা বার', '', T('v', 'ঘোষণা')),
      { key: 'theme', title: 'রঙ (থিম)', desc: 'সাইটের প্রধান রঙ বদলায়।', fields: [COL('primary', 'প্রধান রঙ'), COL('accent', 'দ্বিতীয় রঙ'), COL('dark', 'গাঢ় রঙ (হেডার/ফুটার)')] },
      { key: 'navLabels', title: 'মেনুর নাম', fields: [T('home', 'হোম'), T('spotlight', 'বিশেষ পণ্য'), T('products', 'সব পণ্য'), T('why', 'কেন আমরা'), T('faq', 'জিজ্ঞাসা')] }
    ] },
    { g: 'হোম পেজ', items: [
      { key: 'hero', title: 'হিরো (প্রথম স্ক্রিন)', fields: [T('badge', 'ব্যাজ'), T('titleBefore', 'শিরোনাম — শুরু'), T('titleHighlight', 'শিরোনাম — রঙিন অংশ'), T('titleAfter', 'শিরোনাম — শেষ'), TA('text', 'ছোট বর্ণনা'), T('primaryCta', 'প্রধান বাটন'), T('secondaryCta', 'দ্বিতীয় বাটন'), LST('miniTrust', 'ছোট ট্রাস্ট আইটেম', [S('icon', 'আইকন', ICONS), T('text', 'লেখা')], { blank: { icon: 'shield' } })] },
      listSec('trust', 'সুবিধা স্ট্রিপ (৪টি কার্ড)', '', LST('list', 'কার্ড', [S('icon', 'আইকন', ICONS), S('color', 'রঙ', TCOL), T('title', 'শিরোনাম'), T('text', 'লেখা')], { blank: { icon: 'truck', color: 'indigo' } })),
      { key: 'offer', title: 'বিশেষ অফার বক্স', fields: [B('enabled', 'অফার বক্স চালু'), T('title', 'শিরোনাম'), TA('text', 'বর্ণনা'), T('code', 'কুপন কোড'), T('endsAt', 'শেষ হওয়ার সময়', { hint: 'যেমন 2026-12-31T23:59:59+06:00 — ফাঁকা = কাউন্টডাউন নেই', ph: '2026-12-31T23:59:59+06:00' })], to: function (o) { o.endsAt = o.endsAt || null; return o; } },
      { key: 'heads', title: 'সেকশনের শিরোনাম', desc: 'শিরোনামে {{ }} এর ভিতরের লেখা রঙিন হবে। নিচের বর্ণনা ফাঁকা রাখলে বর্ণনা মুছে যাবে।', fields: ['products', 'spotlight', 'featuredSec', 'why', 'steps', 'payment', 'shotsSec', 'reviews', 'faq', 'contact'].map(function (id) {
        var names = { products: 'সব পণ্য', spotlight: 'বিশেষ পণ্য', featuredSec: 'বিশেষ বাছাই', why: 'কেন আমরা', steps: 'ধাপসমূহ', payment: 'পেমেন্ট ও ডেলিভারি', shotsSec: 'রিভিউ স্ক্রিনশট', reviews: 'ক্রেতাদের মতামত', faq: 'জিজ্ঞাসা', contact: 'যোগাযোগ' };
        var fs = [T('eyebrow', 'ছোট ইংরেজি লেখা')]; if (id !== 'products') fs.push(T('title', 'শিরোনাম'), T('sub', 'বর্ণনা'));
        return { k: id, t: 'group', l: names[id], f: fs };
      }) },
      listSec('why', '"কেন আমরা" কার্ড', '', LST('list', 'কার্ড', [S('icon', 'আইকন', ICONS), T('title', 'শিরোনাম'), T('text', 'লেখা')], { blank: { icon: 'check' } })),
      listSec('steps', 'অর্ডারের ধাপ', '', LST('list', 'ধাপ', [T('title', 'শিরোনাম'), T('text', 'লেখা')], { add: 'ধাপ যোগ করুন' })),
      { key: 'about', title: 'আমাদের সম্পর্কে', desc: 'এই সেকশন দেখাতে "সেকশন দেখানো/লুকানো" থেকে চালু করুন।', fields: [T('title', 'শিরোনাম'), STR('paragraphs', 'অনুচ্ছেদ', { t: 'textarea' }, { add: 'অনুচ্ছেদ যোগ করুন' }), LST('stats', 'পরিসংখ্যান', [T('value', 'মান'), T('label', 'লেখা')])] },
      { key: 'cta', title: 'নিচের অর্ডার বাটন বক্স', fields: [T('title', 'শিরোনাম'), T('text', 'বর্ণনা'), T('button', 'বাটনের লেখা')] },
      { key: 'newsletter', title: 'নিউজলেটার', fields: [B('enabled', 'চালু'), T('title', 'শিরোনাম'), T('text', 'বর্ণনা'), T('endpoint', 'ইমেইল পাঠানোর URL (ঐচ্ছিক)')] },
      { key: 'sections', title: 'সেকশন দেখানো / লুকানো', desc: 'টিক দিলে সেকশন দেখাবে। (কিছু সেকশন নিজে থেকেই লুকায় যদি ভেতরে কিছু না থাকে।)', fields: [['spotlight', 'বিশেষ পণ্য'], ['featuredSec', 'বিশেষ বাছাই'], ['trustSec', 'সুবিধা স্ট্রিপ'], ['why', 'কেন আমরা'], ['steps', 'অর্ডারের ধাপ'], ['payment', 'পেমেন্ট ও ডেলিভারি'], ['about', 'আমাদের সম্পর্কে'], ['shotsSec', 'রিভিউ স্ক্রিনশট'], ['reviews', 'ক্রেতাদের মতামত'], ['faq', 'জিজ্ঞাসা (FAQ)'], ['ctaSec', 'নিচের অর্ডার বাটন বক্স'], ['contact', 'যোগাযোগ'], ['reviewOfferWrap', 'রিভিউ অফার বক্স'], ['recentSec', 'সম্প্রতি দেখেছেন']].map(function (x) { return B(x[0], x[1]); }) }
    ] },
    { g: 'বিক্রি ও ডেলিভারি', items: [
      { key: 'delivery', title: 'ডেলিভারি চার্জ', fields: [N('insideDhaka', 'ঢাকার ভিতরে (৳)'), N('outsideDhaka', 'ঢাকার বাইরে (৳)'), N('freeOver', 'এর বেশি অর্ডারে ফ্রি (৳)', { hint: '০ = ফ্রি ডেলিভারি বন্ধ' }), T('estimate', 'ডেলিভারির সময়')] },
      { key: 'coupons', title: 'কুপন', desc: 'ধরন: flat = নির্দিষ্ট টাকা ছাড়, percent = শতাংশ।', fields: [LST('list', 'কুপন', [T('code', 'কোড'), S('type', 'ধরন', [['flat', 'flat (টাকা)'], ['percent', 'percent (%)']]), N('value', 'মান'), N('min', 'ন্যূনতম অর্ডার (৳)'), N('max', 'সর্বোচ্চ ছাড় (৳)', { hint: 'শুধু percent এর জন্য' }), T('label', 'বর্ণনা')], { blank: { type: 'flat' }, add: 'কুপন যোগ করুন' })],
        from: function (o) { return { list: Object.keys(o || {}).map(function (c) { return Object.assign({ code: c }, o[c]); }) }; },
        to: function (o) { var m = {}; (o.list || []).forEach(function (c) { var code = String(c.code || '').trim().toUpperCase(); if (!code) return; delete c.code; m[code] = c; }); return m; } },
      listSec('payments', 'পেমেন্ট মাধ্যম ও নম্বর', 'manual টিক দিলে গ্রাহককে "এই নম্বরে সেন্ড মানি করুন" দেখায় ও TrxID চায়। id "cod" বদলাবেন না।', LST('list', 'পেমেন্ট', [T('id', 'id (ইংরেজি, ছোট হাতের)'), T('name', 'নাম'), T('sub', 'ছোট বর্ণনা'), T('short', 'সংক্ষিপ্ত নাম'), COL('color', 'রঙ'), B('manual', 'manual (সেন্ড মানি + TrxID)'), T('number', 'পেমেন্ট নম্বর'), IMG('logo', 'লোগো')], { blank: { color: '#4133de', manual: true }, add: 'পেমেন্ট যোগ করুন' })),
      primSec('orderPrefix', 'অর্ডার নম্বরের প্রিফিক্স', 'যেমন YS-261206-AB12 এর "YS"', T('v', 'প্রিফিক্স')),
      listSec('categoryOrder', 'ক্যাটাগরির ক্রম', 'পণ্যের ক্যাটাগরি যে ক্রমে দেখাবে (নাম পণ্যের ক্যাটাগরির সাথে হুবহু মিলতে হবে)।', STR('list', 'ক্যাটাগরি', { t: 'text' }))
    ] },
    { g: 'গ্রাহক ও নীতিমালা', items: [
      listSec('reviews', 'রিভিউ', 'শুধু আসল ক্রেতার রিভিউ দিন।', LST('list', 'রিভিউ', [T('name', 'নাম'), T('location', 'এলাকা'), N('rating', 'রেটিং (১–৫)'), TA('text', 'রিভিউ'), T('date', 'তারিখ/সাল')], { blank: { rating: 5 }, add: 'রিভিউ যোগ করুন' })),
      listSec('reviewShots', 'রিভিউ স্ক্রিনশট', '', STR('list', 'ছবি', { t: 'image' }, { add: 'ছবি যোগ করুন' })),
      listSec('faq', 'সাধারণ জিজ্ঞাসা (FAQ)', '', LST('list', 'প্রশ্ন', [T('q', 'প্রশ্ন'), TA('a', 'উত্তর')], { add: 'প্রশ্ন যোগ করুন' })),
      { key: 'policies', title: 'নীতিমালা (ডেলিভারি / রিটার্ন / প্রাইভেসি / শর্তাবলি)', fields: [['delivery', 'ডেলিভারি তথ্য'], ['return', 'রিটার্ন ও রিফান্ড'], ['privacy', 'প্রাইভেসি পলিসি'], ['terms', 'শর্তাবলি']].map(function (x) { return { k: x[0], t: 'group', l: x[1], f: [T('title', 'শিরোনাম'), STR('body', 'অনুচ্ছেদ', { t: 'textarea' }, { add: 'অনুচ্ছেদ যোগ করুন' })] }; }) }
    ] }
  ];
  var BYKEY = {}; SECS.forEach(function (g) { g.items.forEach(function (d) { BYKEY[d.key] = d; }); });

  /* ---------- সাইট সেটিংস ট্যাব ---------- */
  var dirty = {}, siteRoot = null;
  function secBody(key) { return $('details[data-sec="' + key + '"] .sbody', siteRoot); }
  function fillBody(key) {
    var d = BYKEY[key], body = secBody(key), form = d.from ? d.from(cur(key)) : cur(key);
    body.innerHTML = (d.desc ? '<p class="hint">' + esc(d.desc) + '</p>' : '') + '<div class="secform">' + d.fields.map(function (f) { return fieldHTML(f, (form || {})[f.k]); }).join('') + '</div>' +
      '<div class="acts"><button class="btn pri sm" data-save>সেভ করুন</button><button class="btn ghost sm" data-reset>ডিফল্টে ফেরান</button></div>';
    dirty[key] = false;
  }
  function saveSec(key) {
    var d = BYKEY[key], form = collect(d.fields, secBody(key).querySelector('.secform')), raw = d.to ? d.to(form) : form;
    var up = {}; up['siteConfig/' + key] = JSON.stringify(raw); up['siteConfig/_ts'] = Date.now();
    db.ref().update(up).then(function () { dirty[key] = false; toast('"' + d.title + '" সেভ হয়েছে — সাইটে লাইভ', 'good'); })
      .catch(function (err) { toast('সেভ হয়নি: ' + (err.code || err.message), 'bad'); });
  }
  function resetSec(key) {
    var d = BYKEY[key]; if (!confirm('"' + d.title + '" আবার ডিফল্টে ফিরবে। নিশ্চিত?')) return;
    db.ref('siteConfig/' + key).remove().then(function () { dirty[key] = false; toast('ডিফল্টে ফিরেছে', 'good'); }).catch(function (err) { toast('হয়নি: ' + (err.code || err.message), 'bad'); });
  }
  function badges() {
    var s = A.site();
    $$('details[data-sec]', siteRoot).forEach(function (el) { $('.mod', el).hidden = s[el.dataset.sec] === undefined; });
    var ts = A.siteTs(); $('#siteInfo', siteRoot).textContent = ts ? 'সর্বশেষ সেভ: ' + new Date(ts).toLocaleString('bn-BD') : 'এখনো কিছু সেভ করা হয়নি — সাইট js/config.js এর ডিফল্টে চলছে।';
  }
  function buildSite() {
    siteRoot = $('#tab-site');
    siteRoot.innerHTML = '<div class="card" style="margin-bottom:12px"><div class="filters" style="margin:0"><b>সাইটের সব অংশ এখান থেকে বদলান</b><span class="hint" id="siteInfo"></span><span style="flex:1"></span><button class="btn ghost sm" id="bkBtn">ব্যাকআপ ডাউনলোড</button><button class="btn ghost sm" id="rsBtn">ব্যাকআপ থেকে ফেরান</button><input type="file" id="rsFile" accept="application/json" hidden><button class="btn ghost sm" id="rstAll">সব ডিফল্টে ফেরান</button></div></div>' +
      SECS.map(function (g) { return '<h2 class="gh">' + esc(g.g) + '</h2>' + g.items.map(function (d) { return '<details class="acc" data-sec="' + d.key + '"><summary>' + esc(d.title) + ' <i class="mod" hidden>পরিবর্তিত</i></summary><div class="sbody"></div></details>'; }).join(''); }).join('');
    siteRoot.addEventListener('toggle', function (e) { var el = e.target; if (el.tagName === 'DETAILS' && el.open && !$('.secform', el)) fillBody(el.dataset.sec); }, true);
    siteRoot.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var det = b.closest('details[data-sec]');
      if (det && b.hasAttribute('data-save')) saveSec(det.dataset.sec); else if (det && b.hasAttribute('data-reset')) resetSec(det.dataset.sec);
    });
    wire(siteRoot, function () { /* dirty মার্ক নিচে */ });
    ['input', 'change'].forEach(function (ev) { siteRoot.addEventListener(ev, function (e) { var det = e.target.closest && e.target.closest('details[data-sec]'); if (det) dirty[det.dataset.sec] = true; }); });
    siteRoot.addEventListener('click', function (e) { var b = e.target.closest('button'); var det = b && b.closest('details[data-sec]'); if (det && (b.hasAttribute('data-add') || b.hasAttribute('data-rm') || b.hasAttribute('data-mvup') || b.hasAttribute('data-mvdn'))) dirty[det.dataset.sec] = true; });
    $('#bkBtn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(A.site(), null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'site-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
    });
    $('#rsBtn').addEventListener('click', function () { $('#rsFile').click(); });
    $('#rsFile').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () {
        var o; try { o = JSON.parse(r.result); } catch (x) { toast('ফাইলটি ঠিক নেই', 'bad'); return; }
        if (!isObj(o) || !confirm('ব্যাকআপ থেকে ' + Object.keys(o).length + 'টি সেকশন ফেরানো হবে। এখনকার সেটিং বদলে যাবে। নিশ্চিত?')) return;
        var up = { 'siteConfig/_ts': Date.now() }; Object.keys(o).forEach(function (k) { if (k.charAt(0) !== '_') up['siteConfig/' + k] = JSON.stringify(o[k]); });
        db.ref().update(up).then(function () { toast('ব্যাকআপ ফেরানো হয়েছে', 'good'); }).catch(function (er) { toast('হয়নি: ' + (er.code || er.message), 'bad'); });
      }; r.readAsText(f); e.target.value = '';
    });
    $('#rstAll').addEventListener('click', function () { if (confirm('সাইটের সব সেটিং ও পণ্য js/config.js এর ডিফল্টে ফিরে যাবে (স্টক ও অর্ডার থাকবে)। নিশ্চিত?')) db.ref('siteConfig').remove().then(function () { toast('সব ডিফল্টে ফিরেছে', 'good'); }); });
  }
  A.render.site = function () { if (!siteRoot || !siteRoot.firstChild) buildSite(); badges(); };

  /* =====================================================================
     পণ্য ট্যাব
     ===================================================================== */
  var PF = [
    T('id', 'পণ্য আইডি (স্বয়ংক্রিয়, বদলানো যায় না)', { ro: true }),
    T('title', 'পণ্যের নাম'), T('author', 'সাবটাইটেল'), T('category', 'ক্যাটাগরি'),
    { k: 'badges', l: 'ব্যাজ', t: 'multi', o: [['new', 'নতুন'], ['best', 'বেস্টসেলার']] },
    B('featured', '"বিশেষ বাছাই" ও হিরোতে দেখান'), B('spot', '"বিশেষ পণ্য" সেকশনে বড় করে দেখান'),
    STR('images', 'ছবি (প্রথমটি প্রধান)', { t: 'image' }, { add: 'ছবি যোগ করুন' }),
    TA('desc', 'বর্ণনা'), STR('points', 'মূল সুবিধা (বুলেট)', { t: 'text' }, { add: 'পয়েন্ট যোগ করুন' }),
    LST('specs', 'স্পেসিফিকেশন', [T('k', 'নাম'), T('v', 'মান')], { add: 'স্পেক যোগ করুন' }),
    T('variantLabel', 'ভ্যারিয়েন্টের নাম', { hint: 'যেমন: সাইজ, ওজন' }),
    LST('variants', 'ভ্যারিয়েন্ট (সাইজ/ওজন/রঙ ইত্যাদি) — থাকলে নিচের একক দাম বাদ', [T('name', 'নাম (যেমন ৫০ গ্রাম)'), N('price', 'দাম (৳)'), N('oldPrice', 'আগের দাম (৳)'), N('stock', 'স্টক (পিস)')], { add: 'ভ্যারিয়েন্ট যোগ করুন' }),
    { k: 'single', t: 'group', l: 'একক দাম (ভ্যারিয়েন্ট না থাকলে)', f: [N('price', 'দাম (৳)'), N('oldPrice', 'আগের দাম (৳)'), N('stock', 'স্টক (পিস)')] },
    COL('c1', 'কভারের রঙ ১ (ছবি না থাকলে)'), COL('c2', 'কভারের রঙ ২')
  ];
  var prodRoot = null, editing = null, pm = null;
  function priceRange(p) { var vs = A.variantsOf(p).map(function (v) { return +v.price || 0; }); var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs); return lo === hi ? money(lo) : money(lo) + ' – ' + money(hi); }
  function totalStock(p) { return A.variantsOf(p).reduce(function (n, v, i) { return n + A.liveStock(p.id + '_' + i); }, 0); }
  A.render.products = function () {
    prodRoot = prodRoot || $('#tab-products'); var L = A.eff('products') || [];
    prodRoot.innerHTML = '<div class="filters"><button class="btn pri sm" data-pnew>+ নতুন পণ্য</button><span class="hint">পণ্য বদলালে/যোগ করলে সাইটে সাথে সাথে লাইভ হয়। এখানকার ক্রমেই সাইটে দেখায়।</span></div><div class="olist">' +
      (L.length ? L.map(function (p, i) {
        var st = totalStock(p), lv = A.level(st);
        return '<div class="pc" data-id="' + esc(p.id) + '"><div class="pc-img">' + ((p.images || [])[0] ? '<img src="' + esc(p.images[0]) + '" alt="" loading="lazy">' : '<span>ছবি নেই</span>') + '</div>' +
          '<div class="pc-b"><b>' + esc(p.title) + '</b><small>' + esc(p.category || '') + ' • ' + priceRange(p) + '</small><div><span class="pill lvl-' + lv + '">স্টক ' + bn(st) + '</span> ' + (p.featured ? '<span class="pill st-conf">বিশেষ বাছাই</span> ' : '') + (p.spot ? '<span class="pill st-ship">বিশেষ পণ্য</span>' : '') + '</div></div>' +
          '<div class="pc-a"><button class="btn ghost sm" data-pup' + (i ? '' : ' disabled') + '>↑</button><button class="btn ghost sm" data-pdn' + (i < L.length - 1 ? '' : ' disabled') + '>↓</button><button class="btn pri sm" data-pedit>এডিট</button><button class="btn bad sm" data-pdel>মুছুন</button></div></div>';
      }).join('') : '<div class="empty">কোনো পণ্য নেই — "নতুন পণ্য" চাপুন</div>') + '</div>';
  };
  function pForm(p) {
    var vs = (p.variants && p.variants.length) ? p.variants : null, id = p.id;
    return { id: id, title: p.title, author: p.author, category: p.category, badges: p.badges || [], featured: !!p.featured, spot: !!p.spot, images: p.images || [], desc: p.desc, points: p.points || [],
      specs: (p.specs || []).map(function (s) { return { k: s[0], v: s[1] }; }), variantLabel: p.variantLabel,
      variants: vs ? vs.map(function (v, i) { return { name: v.name, price: v.price, oldPrice: v.oldPrice || undefined, stock: A.liveStock(id + '_' + i) }; }) : [],
      single: vs ? {} : { price: p.price, oldPrice: p.oldPrice || undefined, stock: A.liveStock(id + '_0') },
      c1: (p.colors || [])[0] || '#7c3aed', c2: (p.colors || [])[1] || '#06b6d4' };
  }
  function openEditor(id) {
    var L = A.eff('products') || [], p = id ? L.filter(function (x) { return x.id === id; })[0] : { id: 'p' + Date.now().toString(36), featured: false, spot: false, variants: [], badges: [] };
    if (!p) return; editing = { id: p.id, isNew: !id };
    if (!pm) {
      pm = document.createElement('div'); pm.className = 'modal'; pm.hidden = true; pm.innerHTML = '<div class="sheet wide"><button class="x" data-pclose aria-label="বন্ধ">×</button><h3 id="pmTitle"></h3><div id="pmBody"></div><div class="acts"><button class="btn pri" data-psave>সেভ করুন</button><button class="btn ghost" data-pclose>বাতিল</button></div></div>';
      document.body.appendChild(pm);
      wire(pm);
      pm.addEventListener('click', function (e) { if (e.target === pm || e.target.closest('[data-pclose]')) closeEditor(); else if (e.target.closest('[data-psave]')) saveProduct(); });
    }
    $('#pmTitle', pm).textContent = id ? 'পণ্য এডিট: ' + p.title : 'নতুন পণ্য';
    var f = pForm(p); $('#pmBody', pm).innerHTML = '<div class="secform">' + PF.map(function (d) { return fieldHTML(d, f[d.k]); }).join('') + '</div>';
    pm.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeEditor() { if (pm) pm.hidden = true; editing = null; document.body.style.overflow = ''; }
  function stockUpdates(id, count, vals) { // stock/{id}_{i} সেট; বাড়তি কী মুছে
    var up = {}, cur = A.stock();
    for (var i = 0; i < count; i++) up['stock/' + id + '_' + i] = vals[i];
    Object.keys(cur).forEach(function (k) { if (k.indexOf(id + '_') === 0 && !(k in { }) && !(('stock/' + k) in up) && /^\d+$/.test(k.slice(id.length + 1))) up['stock/' + k] = null; });
    return up;
  }
  function saveProduct() {
    var f = collect(PF, $('#pmBody .secform', pm)), id = editing.id, p;
    if (!f.title) { toast('পণ্যের নাম দিন', 'bad'); return; }
    p = { id: id, title: f.title, author: f.author || '', category: f.category || '', badges: f.badges || [], featured: !!f.featured, spot: !!f.spot,
      colors: [f.c1 || '#7c3aed', f.c2 || '#06b6d4'], images: (f.images || []).filter(Boolean), desc: f.desc || '', points: (f.points || []).filter(Boolean),
      specs: (f.specs || []).filter(function (s) { return s.k || s.v; }).map(function (s) { return [s.k || '', s.v || '']; }) };
    if (f.variantLabel) p.variantLabel = f.variantLabel;
    var vs = (f.variants || []).filter(function (v) { return v.name || v.price != null; }), stocks = [];
    if (vs.length) {
      for (var i = 0; i < vs.length; i++) if (!(vs[i].price > 0)) { toast('ভ্যারিয়েন্ট ' + (i + 1) + ' এর দাম দিন', 'bad'); return; }
      p.variants = vs.map(function (v) { var o = { name: v.name || '', price: v.price, stock: v.stock || 0 }; if (v.oldPrice) o.oldPrice = v.oldPrice; stocks.push(v.stock || 0); return o; });
    } else {
      var s = f.single || {}; if (!(s.price > 0)) { toast('দাম দিন (একক দাম বা ভ্যারিয়েন্ট)', 'bad'); return; }
      p.price = s.price; if (s.oldPrice) p.oldPrice = s.oldPrice; p.stock = s.stock || 0; stocks.push(s.stock || 0);
    }
    var L = clone(A.eff('products') || []), ix = -1; L.forEach(function (x, i) { if (x.id === id) ix = i; });
    if (ix >= 0) L[ix] = p; else L.push(p);
    var up = stockUpdates(id, stocks.length, stocks); up['siteConfig/products'] = JSON.stringify(L); up['siteConfig/_ts'] = Date.now();
    var btn = $('[data-psave]', pm); btn.disabled = true;
    db.ref().update(up).then(function () { toast('"' + p.title + '" সেভ হয়েছে — সাইটে লাইভ', 'good'); closeEditor(); })
      .catch(function (err) { toast('সেভ হয়নি: ' + (err.code || err.message), 'bad'); }).then(function () { btn.disabled = false; });
  }
  function ensureProdRoot() {
    prodRoot = prodRoot || $('#tab-products');
    if (prodRoot.dataset.wired) return; prodRoot.dataset.wired = '1';
    prodRoot.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var card = b.closest('.pc'), id = card && card.dataset.id;
      if (b.hasAttribute('data-pnew')) openEditor(null);
      else if (b.hasAttribute('data-pedit')) openEditor(id);
      else if (b.hasAttribute('data-pdel')) {
        var L = clone(A.eff('products') || []), p = L.filter(function (x) { return x.id === id; })[0];
        if (!p || !confirm('"' + p.title + '" মুছে ফেলবেন? (সাইট থেকে সরে যাবে; পুরনো অর্ডার থাকবে)')) return;
        var up = stockUpdates(id, 0, []); up['siteConfig/products'] = JSON.stringify(L.filter(function (x) { return x.id !== id; })); up['siteConfig/_ts'] = Date.now();
        db.ref().update(up).then(function () { toast('পণ্য মুছেছে', 'good'); }).catch(function (er) { toast('হয়নি: ' + (er.code || er.message), 'bad'); });
      } else if (b.hasAttribute('data-pup') || b.hasAttribute('data-pdn')) {
        var arr = clone(A.eff('products') || []), i = arr.map(function (x) { return x.id; }).indexOf(id), j = b.hasAttribute('data-pup') ? i - 1 : i + 1;
        if (i < 0 || j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        var u = {}; u['siteConfig/products'] = JSON.stringify(arr); u['siteConfig/_ts'] = Date.now(); db.ref().update(u);
      }
    });
  }
  var _rp = A.render.products; A.render.products = function () { ensureProdRoot(); _rp(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pm && !pm.hidden) closeEditor(); });

  /* siteConfig বদলালে: খোলা ও অপরিবর্তিত সেকশনের ফর্ম রিফ্রেশ */
  A.onSite = function () {
    if (siteRoot && siteRoot.firstChild) {
      $$('details[data-sec][open]', siteRoot).forEach(function (el) { var k = el.dataset.sec; if (!dirty[k] && $('.secform', el)) fillBody(k); });
      badges();
    }
  };
})();
