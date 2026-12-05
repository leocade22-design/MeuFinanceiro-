// IMPORTANTE: ao publicar uma versão nova do app, mude VERSAO aqui e a constante
// APP_VERSION no index.html (as duas juntas). É a mudança neste arquivo que faz o
// navegador perceber que existe versão nova e reinstalar o service worker.
const VERSAO = '2026.12.05-1';
const CACHE_NAME = 'meu-financeiro-' + VERSAO;

const ARQUIVOS_PARA_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png'
];

// O leitor de PDF (pdf.js, ~1,5 MB) fica num cache SEPARADO, com a versão dele
// no nome: não é apagado a cada versão nova do app, então é baixado uma vez só
// e a conciliação lê a fatura em PDF mesmo offline. Ao trocar os arquivos de
// vendor/pdfjs, mude VERSAO_PDFJS.
const VERSAO_PDFJS = '3.11.174';
const CACHE_PDFJS = 'meu-financeiro-pdfjs-' + VERSAO_PDFJS;
const ARQUIVOS_PDFJS = ['./vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(Promise.all([
    // cache: 'reload' garante que a instalação pegue os arquivos da REDE, e não
    // uma cópia velha do cache HTTP do navegador
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ARQUIVOS_PARA_CACHE.map((url) => new Request(url, { cache: 'reload' })))
    ),
    // o pdf.js só é baixado se ainda não estiver guardado; se a rede falhar
    // aqui, a instalação do app segue (ele é guardado no primeiro uso)
    caches.open(CACHE_PDFJS).then((cache) =>
      cache.match(ARQUIVOS_PDFJS[1]).then((tem) => tem ? null : cache.addAll(ARQUIVOS_PDFJS))
    ).catch(() => null)
  ]));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE_NAME && n !== CACHE_PDFJS).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Permite que a página mande ativar a versão nova sem esperar
self.addEventListener('message', (event) => {
  if (event.data === 'ATIVAR_AGORA') self.skipWaiting();
});

// Network-first DE VERDADE: o segredo é o cache: 'no-store'. Sem ele, o fetch aqui
// dentro ainda passa pelo cache HTTP do navegador — e o GitHub Pages manda
// max-age=600, o que fazia o app continuar servindo a versão antiga mesmo online.
// O cache local só entra em cena quando não há internet.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // O manual (o PDF de ~6 MB e as páginas com as telas) vem sempre da rede e
  // não ocupa o cache do app: offline ele não faz falta, e o "?v=" da versão
  // já impede o navegador de entregar um manual velho.
  if (url.pathname.endsWith('.pdf') || url.pathname.includes('/manual/')) return;

  // pdf.js: os arquivos não mudam dentro de uma versão, então o cache vem primeiro
  if (url.pathname.includes('/vendor/pdfjs/')) {
    event.respondWith(caches.open(CACHE_PDFJS).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((guardado) => guardado || fetch(event.request).then((resposta) => {
        if (resposta && resposta.status === 200 && resposta.type === 'basic') cache.put(event.request, resposta.clone());
        return resposta;
      }))
    ));
    return;
  }

  event.respondWith(
    fetch(new Request(event.request.url, {
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'follow'
    }))
      .then((resposta) => {
        if (resposta && resposta.status === 200 && resposta.type === 'basic') {
          const clone = resposta.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resposta;
      })
      // offline: cai pro que estiver guardado; navegação sem cache volta pro index
      .catch(() => caches.match(event.request).then((c) =>
        c || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)
      ))
  );
});
