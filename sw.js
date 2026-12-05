/* Service worker للعبة الشركة التجارية — ملف sw.js لازم يتحط جنب index.html في جذر الريبو عشان يشتغل بنطاق الموقع كله.
   الشغل: تخزين مؤقت لصفحة اللعبة والأصول المحلية عشان اللعبة تفتح بسرعة وتشتغل لو النت فصل،
   وأي طلب خارجي (خوادم اللعب MQTT وخطوط جوجل) بيعدي على الشبكة على طول من غير تخزين. */
var CACHE = "shaghel-mokhak-v7";
var CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return; /* الخارجي (MQTT/خطوط) على الشبكة دايمًا */
  if (e.request.mode === "navigate" || url.pathname.endsWith("index.html") || url.pathname.endsWith("/")) {
    /* الصفحة نفسها: شبكة الأول عشان التحديثات توصل، والكاش بديل لو النت فاصل */
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
      return res;
    }).catch(function () { return caches.match("./index.html"); }));
    return;
  }
  if (url.pathname.endsWith("questions.json")) {
    /* بنك الأسئلة: شبكة الأول زي الصفحة بالظبط عشان تحديثات الأسئلة توصل على طول، والكاش بديل لو النت فاصل */
    e.respondWith(fetch(e.request).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return caches.match(e.request); }));
    return;
  }
  /* باقي الملفات المحلية (أيقونات/مانيفست): الكاش الأول مع تحديث في الخلفية */
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
