// Service worker do Agente Zero: cache do app para abrir offline.
// Suba a versão (zero-v12, v5...) quando mudar os arquivos.
var CACHE = "zero-v16";
var ARQUIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./editor.js",
  "./ditado.js",
  "./criador.js",
  "./vendedor.js",
  "./lojinha.js",
  "./sugestoes.js",
  "./config.js",
  "./sync.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (nome) {
        return nome === CACHE ? null : caches.delete(nome);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Estratégia: rede primeiro (pega versão nova), cache como reserva offline.
// Chamadas ao Supabase (outro domínio) nunca entram no cache.
self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).then(function (resposta) {
      var copia = resposta.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copia); });
      return resposta;
    }).catch(function () {
      return caches.match(event.request).then(function (cacheado) {
        return cacheado || caches.match("./index.html");
      });
    })
  );
});
