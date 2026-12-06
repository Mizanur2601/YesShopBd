/* =====================================================================
   YES SHOP BD — CENTRAL CONFIGURATION
   সব customizable content এখান থেকে বদলাও। HTML/JS এ হাত দিতে হবে না।
   ⚠ "SAMPLE" লেখা data গুলো placeholder — নিজের real data দিয়ে replace করো।
   ===================================================================== */
window.BOOKMARKO_CONFIG = {

  /* ---------- Brand ---------- */
  brand: {
    name: "YES SHOP BD",
    tagline: "EASY SOLUTION",
    description:
      "YES SHOP BD — আপনার প্রয়োজনের সহজ সমাধান। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    currency: "৳"
  },

  /* ---------- Contact (⚠ নিজের তথ্য বসাও) ---------- */
  contact: {
    phone: "+8801933-129-000",          // দেখানোর জন্য
    whatsapp: "8801933129000",        // শুধু digits, দেশ কোডসহ (যেমন 8801712345678)
    email: "",
    address: "ঢাকা, বাংলাদেশ",
    hours: "প্রতিদিন সকাল ৯টা – রাত ১০টা"
  },

  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    tiktok: "https://tiktok.com/"
  },

  /* ---------- Announcement bar ---------- */
  announcement: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা | দ্রুত হোম ডেলিভারি",

  /* ---------- Hero ---------- */
  hero: {
    badge: "YES SHOP BD — বিশ্বস্ত অনলাইন শপ",
    titleBefore: "পরিবারের আনন্দ ও",
    titleHighlight: "ত্বকের প্রাকৃতিক যত্নে",
    titleAfter: "সেরা সমাধান",
    text:
      "পরিবারের জন্য গেম, ত্বকের জন্য হারবাল সাবান—সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    primaryCta: "পণ্যগুলো দেখুন",
    secondaryCta: "দ্রুত অর্ডার করুন",
    miniTrust: [
      { icon: "shield", text: "প্রিমিয়াম মান" },
      { icon: "pin", text: "সারা দেশে COD" },
      { icon: "card", text: "বিকাশ/নগদ/রকেট/QR" }
    ]
  },

  /* ---------- Trust strip ---------- */
  trust: [
    { icon: "truck", color: "indigo", title: "সারা দেশে হোম ডেলিভারি", text: "৬৪ জেলায় ক্যাশ অন ডেলিভারি।" },
    { icon: "sparkle", color: "green", title: "মানের নিশ্চয়তা", text: "পাঠানোর আগে যাচাই করা হয়।" },
    { icon: "card", color: "orange", title: "সহজ পেমেন্ট", text: "বিকাশ, নগদ, রকেট বা COD।" },
    { icon: "headset", color: "dark", title: "দ্রুত সাপোর্ট", text: "WhatsApp ও ফোনে সরাসরি সাহায্য।" }
  ],

  /* ---------- Special offer (countdown শুধু endsAt থাকলে দেখাবে) ---------- */
  offer: {
    enabled: false,
    title: "প্রথম অর্ডারে বিশেষ ছাড়",
    text: "কুপন কোড ব্যবহার করুন আর প্রথম অর্ডারে সরাসরি ৫০ টাকা ছাড় পান।",
    code: "WELCOME50",
    endsAt: null              // উদাহরণ: "2026-12-31T23:59:59+06:00" — null দিলে countdown দেখাবে না
  },

  /* ---------- Delivery ---------- */
  delivery: {
    insideDhaka: 70,
    outsideDhaka: 130,
    freeOver: 1500,           // 0 দিলে free delivery বন্ধ
    estimate: "ঢাকায় ১–২ কার্যদিবস, ঢাকার বাইরে ২–৪ কার্যদিবস"
  },

  /* ---------- Coupons ---------- */
  coupons: {
    WELCOME50: { type: "flat", value: 50, min: 300, label: "৫০ টাকা ছাড়" },
    YES10:     { type: "percent", value: 10, min: 600, max: 200, label: "১০% ছাড় (সর্বোচ্চ ২০০ টাকা)" },
    REVIEW5:   { type: "percent", value: 5, label: "রিভিউ রিওয়ার্ড — ৫% ছাড়" }
  },

  /* ---------- Payment ---------- */
  payments: [
    { id: "bkash", logo: "img/payments/bkash.png",  name: "বিকাশ (bKash)",     sub: "ইনস্ট্যান্ট পেমেন্ট", short: "bKash",  color: "#e2136e", manual: true, number: "01XXXXXXXXX" },
    { id: "nagad", logo: "img/payments/nagad.png",  name: "নগদ (Nagad)",       sub: "সহজ মোবাইল ব্যাংকিং", short: "Nagad",  color: "#f6921e", manual: true, number: "01XXXXXXXXX" },
    { id: "rocket", logo: "img/payments/rocket.png", name: "রকেট (Rocket)",     sub: "ডাচ-বাংলা পেমেন্ট",  short: "Rocket", color: "#8c3494", manual: true, number: "01XXXXXXXXX" },
    { id: "qr", logo: "img/payments/qr.png",     name: "বাংলা কিউ আর",      sub: "স্ক্যান করে পেমেন্ট",  short: "QR",     color: "#0f766e", manual: true, number: "01XXXXXXXXX" },
    { id: "cod", logo: "img/payments/cod.png",    name: "ক্যাশ অন ডেলিভারি", sub: "সারা বাংলাদেশ", short: "COD",    color: "#16a34a", manual: false }
  ],

  /* ---------- Categories-এর ক্রম (না দিলে products থেকে auto) ---------- */
  categoryOrder: ["খেলনা ও গেম","বিউটি ও স্কিনকেয়ার","গোছানো ও অর্গানাইজার"],

  /* ---------- Products (⚠ SAMPLE DATA — replace করো) ----------
     images: ["img/a.jpg","img/b.jpg"] দিলে সেটা দেখাবে, না দিলে auto-generated cover দেখাবে
     variants: না থাকলে basePrice/stock ব্যবহার হবে */
  products: [
    { id: "p1", title: "X O গেম বোর্ড (Tic-Tac-Toe)", author: "পরিবার ও বন্ধুদের সাথে খেলার মজাদার ইনডোর গেম", category: "খেলনা ও গেম",
      badges: ["best"], featured: true, spot: true, colors: ["#7c3aed", "#06b6d4"], images: ["img/products/p1-1.jpg", "img/products/p1-2.jpg"],
      desc: "মোবাইল নয়, এবার হোক মজার খেলা!",
      points: ["সহজ ও মজার—সবাই খেলতে পারে", "আকর্ষণীয় কাঠের ডিজাইন", "৮ মিলি মজবুত পিভিসি বোর্ড"],
      specs: [["বোর্ড সাইজ", "১৬\" × ১৬\" ইঞ্চি"], ["ম্যাটেরিয়াল", "৮ মিলি সাদা পিভিসি"], ["কালার", "সাদা (White)"], ["ডেলিভারি", "সারা দেশ (COD)"]],
      price: 1190, oldPrice: 1450, stock: 40 },
    { id: "p3", title: "হারবাল সাবান (Herbal Soap)", author: "ত্বকের প্রতিদিনের যত্নে হাতে তৈরি প্রিমিয়াম সাবান", category: "বিউটি ও স্কিনকেয়ার",
      badges: ["new"], featured: true, spot: true, colors: ["#16a34a", "#bef264"], images: ["img/products/p3-1.jpg", "img/products/p3-2.jpg"],
      desc: "প্রতিদিনের যত্নে প্রকৃতির ছোঁয়া!",
      points: ["কাঁচা হলুদ ও এলোভেরা সমৃদ্ধ", "হাতে তৈরি প্রাকৃতিক সাবান", "৫০, ৭৫ ও ১০০ গ্রাম"],
      specs: [["মূল উপাদান", "কাঁচা হলুদ, এলোভেরা"], ["ফ্লেভার", "আর্টিফিশিয়াল ফ্লেভার"], ["ওজন", "৫০ / ৭৫ / ১০০ গ্রাম"], ["ডেলিভারি", "সারা দেশ (COD)"]],
      variantLabel: "সাইজ/ওজন",
      variants: [{ name: "৫০ গ্রাম", price: 350, stock: 50 }, { name: "৭৫ গ্রাম", price: 450, stock: 50 }, { name: "১০০ গ্রাম", price: 550, stock: 50 }] },
    { id: "p2", title: "LED লাইটযুক্ত চুড়ি ও কসমেটিক অর্গানাইজার", author: "লাক্সারি কাঠের তৈরি", category: "গোছানো ও অর্গানাইজার",
      badges: [], colors: ["#4f46e5", "#06b6d4"], images: ["img/products/p2-1.jpg"],
      desc: "চুড়ি ও রুপচর্চার জিনিস থাকুক সুন্দরভাবে গোছানো!",
      points: ["৫ স্তরের চুড়ি স্ট্যান্ড", "পারফিউম ও কসমেটিক তাক", "LED লাইট ও তালা-চাবি"],
      specs: [["উপাদান", "লাক্সারি কাঠ"], ["লাইট", "LED"], ["চুড়ি স্ট্যান্ড", "৫ স্তর"], ["সুরক্ষা", "তালা-চাবি সহ"]],
      price: 3450, oldPrice: 3990, stock: 15 }
  ],

  /* ---------- Why choose us ---------- */
  why: [
    { icon: "gift",    title: "মানসম্পন্ন উপকরণ", text: "মজবুত ও টেকসই।" },
    { icon: "shield",  title: "নিরাপদ প্যাকেজিং", text: "সুরক্ষিতভাবে পৌঁছায়।" },
    { icon: "truck",   title: "দ্রুত ডেলিভারি", text: "কনফার্মের পরই কুরিয়ারে।" },
    { icon: "refresh", title: "সহজ রিটার্ন", text: "ভুল বা ক্ষতিগ্রস্ত পণ্য বদল।" },
    { icon: "card",    title: "নমনীয় পেমেন্ট", text: "COD অথবা মোবাইল ব্যাংকিং।" },
    { icon: "headset", title: "আন্তরিক সাপোর্ট", text: "যেকোনো প্রশ্নে WhatsApp এ পাশে আছি।" }
  ],

  /* ---------- About ---------- */
  about: {
    title: "YES SHOP BD সম্পর্কে",
    paragraphs: [
      "YES SHOP BD একটি বাংলাদেশি অনলাইন শপ—“Easy Solution”। গেম, হারবাল সাবান ও অর্গানাইজার পৌঁছে দিই আপনার দরজায়।"
    ],
    stats: [
      { value: "৬৪", label: "জেলায় ডেলিভারি" },
      { value: "COD", label: "ক্যাশ অন ডেলিভারি" },
      { value: "২৪/৭", label: "অনলাইন অর্ডার" }
    ]
  },

  /* ---------- Reviews ----------
     ⚠ শুধু real customer review এখানে বসাও। ফাঁকা থাকলে সুন্দর empty state দেখাবে।
     { name:"...", location:"...", rating:5, text:"...", date:"২০২৬" } */
  reviews: [],

  /* ---------- Review screenshots (Facebook/WhatsApp) — শুধু আসল ক্রেতার স্ক্রিনশট ---------- */
  reviewShots: [],

  /* ---------- FAQ ---------- */
  faq: [
    { q: "অর্ডার করতে কীভাবে?", a: "পণ্য কার্টে যোগ করে নাম, ফোন ও ঠিকানা দিন। WhatsApp এও অর্ডার করা যায়।" },
    { q: "হারবাল সাবানে কী কী উপাদান আছে?", a: "কাঁচা হলুদ ও এলোভেরা সমৃদ্ধ। ৫০, ৭৫ ও ১০০ গ্রামে পাওয়া যায়।" },
    { q: "XO গেম বোর্ডের সাইজ কত?", a: "১৬ × ১৬ ইঞ্চি, ৮ মিলি সাদা পিভিসি।" },
    { q: "ডেলিভারি চার্জ কত?", a: "ঢাকায় ৭০ টাকা, ঢাকার বাইরে ১৩০ টাকা। ১৫০০ টাকার বেশি অর্ডারে ফ্রি।" },
    { q: "ক্যাশ অন ডেলিভারি আছে?", a: "জি, সারা বাংলাদেশে। পণ্য হাতে পেয়ে টাকা দিন।" },
    { q: "কোন কোন পেমেন্ট মাধ্যম আছে?", a: "COD, বিকাশ, নগদ ও রকেট।" },
    { q: "ভুল বা ক্ষতিগ্রস্ত পণ্য এলে?", a: "২৪ ঘণ্টার মধ্যে আমাদের জানান—আমরা সমাধান করব।" },
    { q: "অর্ডার কীভাবে ট্র্যাক করব?", a: "ফুটারের ‘অর্ডার ট্র্যাকিং’ থেকে অর্ডার নম্বর দিন, অথবা WhatsApp করুন।" }
  ],

  /* ---------- Final CTA ---------- */
  cta: {
    title: "আজই আপনার পছন্দের পণ্যটি অর্ডার করুন",
    text: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    button: "এখনই অর্ডার করুন"
  },

  /* ---------- Newsletter ---------- */
  newsletter: {
    enabled: true,
    title: "নতুন পণ্য ও অফারের খবর পান",
    text: "নতুন পণ্য ও অফারের খবর সবার আগে পান।",
    endpoint: ""              // ⚠ চাইলে Mailchimp/Formspree/Worker URL দিন; ফাঁকা থাকলে শুধু localStorage এ থাকবে
  },

  /* ---------- Order backend (integration-ready) ----------
     orderEndpoint এ URL দিলে প্রতিটি অর্ডার JSON POST হবে (যেমন Cloudflare Worker → Firebase/Courier API)।
     ফাঁকা থাকলে অর্ডার localStorage এ সেভ হয় + WhatsApp message তৈরি হয়। */
  orderEndpoint: "",

  /* ---------- Firebase (live stock + order dashboard) ----------
     Firebase Console → Project settings → Your apps (Web) থেকে মানগুলো কপি করে বসাও।
     databaseURL ফাঁকা থাকলে Firebase বন্ধ থাকে (সাইট আগের মতোই চলবে)। */
  firebase: {
    apiKey: "AIzaSyDXW9d2seqpnTAsJemx-VTFgcn8tweZyY8",
    authDomain: "yesshopbd-794ac.firebaseapp.com",
    databaseURL: "https://yesshopbd-794ac-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "yesshopbd-794ac",
    storageBucket: "",        // ছবি আপলোডের জন্য (যেমন: yesshopbd-794ac.firebasestorage.app) — না দিলে ছবির URL পেস্ট করতে হবে
    appId: "1:895585686614:web:7fc67da7d7dbad949c97f7"
  },
  orderPrefix: "YS",

  /* ---------- Districts ---------- */
  districts: ["ঢাকা","গাজীপুর","নারায়ণগঞ্জ","নরসিংদী","মানিকগঞ্জ","মুন্সিগঞ্জ","টাঙ্গাইল","কিশোরগঞ্জ","ফরিদপুর","গোপালগঞ্জ","মাদারীপুর","রাজবাড়ী","শরীয়তপুর","চট্টগ্রাম","কক্সবাজার","কুমিল্লা","ফেনী","ব্রাহ্মণবাড়িয়া","চাঁদপুর","লক্ষ্মীপুর","নোয়াখালী","খাগড়াছড়ি","রাঙ্গামাটি","বান্দরবান","রাজশাহী","বগুড়া","জয়পুরহাট","নওগাঁ","নাটোর","চাঁপাইনবাবগঞ্জ","পাবনা","সিরাজগঞ্জ","খুলনা","বাগেরহাট","সাতক্ষীরা","যশোর","নড়াইল","মাগুরা","ঝিনাইদহ","চুয়াডাঙ্গা","মেহেরপুর","কুষ্টিয়া","বরিশাল","ভোলা","পটুয়াখালী","পিরোজপুর","বরগুনা","ঝালকাঠি","সিলেট","মৌলভীবাজার","হবিগঞ্জ","সুনামগঞ্জ","রংপুর","দিনাজপুর","গাইবান্ধা","কুড়িগ্রাম","লালমনিরহাট","নীলফামারী","পঞ্চগড়","ঠাকুরগাঁও","ময়মনসিংহ","জামালপুর","নেত্রকোনা","শেরপুর"],

  /* ---------- Policies (⚠ নিজের নীতিমালা দিয়ে যাচাই/বদলে নাও) ---------- */
  policies: {
    delivery: { title: "ডেলিভারি তথ্য", body: [
      "ঢাকার ভিতরে ১–২ কার্যদিবস এবং ঢাকার বাইরে ২–৪ কার্যদিবসের মধ্যে ডেলিভারির চেষ্টা করা হয়।",
      "ডেলিভারি চার্জ: ঢাকার ভিতরে ৭০ টাকা, ঢাকার বাইরে ১৩০ টাকা। ১৫০০ টাকার বেশি অর্ডারে ডেলিভারি ফ্রি।",
      "কুরিয়ার প্রতিনিধি ফোন করলে সাড়া দিন—এতে দ্রুত ডেলিভারি নিশ্চিত হয়।" ] },
    return: { title: "রিটার্ন ও রিফান্ড নীতি", body: [
      "ডেলিভারির সময় পণ্য খুলে দেখে নিন। ভুল বা ক্ষতিগ্রস্ত পণ্য এলে ২৪ ঘণ্টার মধ্যে আমাদের জানান।",
      "যাচাই শেষে পণ্য পরিবর্তন অথবা মূল্য ফেরত দেওয়া হবে।",
      "ব্যবহৃত বা ক্ষতিগ্রস্ত করা পণ্য রিটার্নযোগ্য নয়।" ] },
    privacy: { title: "প্রাইভেসি পলিসি", body: [
      "অর্ডার প্রক্রিয়ার জন্য আপনার নাম, ফোন ও ঠিকানা সংগ্রহ করা হয়।",
      "আপনার তথ্য শুধু অর্ডার ডেলিভারি ও সাপোর্টের কাজে ব্যবহার হয়, তৃতীয় পক্ষের কাছে বিক্রি করা হয় না।" ] },
    terms: { title: "শর্তাবলি", body: [
      "অর্ডার দেওয়ার মাধ্যমে আপনি এই শর্তাবলিতে সম্মত হচ্ছেন।",
      "স্টক ও মূল্য পূর্ব ঘোষণা ছাড়া পরিবর্তন হতে পারে। অর্ডার কনফার্মেশনের জন্য আমরা ফোন বা WhatsApp এ যোগাযোগ করতে পারি।" ] }
  }
};
