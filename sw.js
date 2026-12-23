// Keeps the app's own screen on the phone so it opens instantly, even offline.
// Your data is never cached here: every call to your sheet goes straight to Google.
var CACHE = 'lifeos-shell-v7-lic1';
var SHELL = ['./', 'index.html', 'license.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function save(req, r) {
  if (r && r.ok && r.type === 'basic') { var copy = r.clone(); caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {}); }
  return r;
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return; // sheet calls go to the network as usual
  var net = fetch(e.request).then(function (r) { return save(e.request, r); });
  var saved = caches.match(e.request).then(function (m) { return m || (e.request.mode === 'navigate' ? caches.match('index.html') : null); });
  // The newest app when the network answers within 3 seconds; otherwise the saved copy, so a weak
  // signal never leaves a blank screen. The newer copy is still saved for next time.
  e.respondWith(new Promise(function (resolve) {
    var done = false;
    function give(r) { if (!done && r) { done = true; resolve(r); } }
    var t = setTimeout(function () { saved.then(give); }, 3000);
    net.then(function (r) { clearTimeout(t); give(r); }, function () {
      clearTimeout(t);
      saved.then(function (m) { if (m) give(m); else if (!done) { done = true; resolve(Response.error()); } });
    });
  }));
});
