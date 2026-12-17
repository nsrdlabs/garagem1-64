// ====== SERVICE WORKER ======
const CACHE_NAME = 'garagem164-v10';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './colecao.html',
  './manifest.json',
  './offline.html',
  './icons/icon-72x72.png',
  './icons/icon-96x96.png',
  './icons/icon-128x128.png',
  './icons/icon-144x144.png',
  './icons/icon-152x152.png',
  './icons/icon-192x192.png',
  './icons/icon-384x384.png',
  './icons/icon-512x512.png',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=Archivo+Black&display=swap',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js'
];

// ====== INSTALAÇÃO ======
self.addEventListener('install', event => {
  console.log('✅ Service Worker instalando...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('✅ Cache aberto');
        return Promise.allSettled(ASSETS_TO_CACHE.map(url => cache.add(url)));
      })
      .then(() => {
        console.log('✅ Assets cacheados com sucesso');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('❌ Erro ao cachear assets:', error);
      })
  );
});

// ====== ATIVAÇÃO ======
self.addEventListener('activate', event => {
  console.log('✅ Service Worker ativando...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('🗑️ Removendo cache antigo:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
    .then(() => {
      console.log('✅ Service Worker ativado e controlando a página');
      return self.clients.claim();
    })
  );
});

// ====== INTERCEPTAÇÃO DE REQUISIÇÕES ======
self.addEventListener('fetch', event => {
  const accept = event.request.headers.get('accept') || '';
  if (event.request.mode === 'navigate' || accept.includes('text/html')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(async () => (await caches.match(event.request)) || caches.match('./offline.html'))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - retorna do cache
        if (response) {
          return response;
        }

        // Clone da requisição para fazer fetch
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest)
          .then(response => {
            // Verifica se a resposta é válida
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone da resposta para cachear
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                try {
                  cache.put(event.request, responseToCache);
                } catch (error) {
                  console.error('❌ Erro ao cachear:', error);
                }
              });

            return response;
          })
          .catch(error => {
            console.error('❌ Erro no fetch:', error);
            // Tenta retornar uma página offline se disponível
            if ((event.request.headers.get('accept') || '').includes('text/html')) {
              return caches.match('./offline.html');
            }
            return new Response('Offline', { status: 503 });
          });
      })
  );
});

// ====== MENSAGENS ======
self.addEventListener('message', event => {
  console.log('📨 Mensagem recebida:', event.data);
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

console.log('✅ Service Worker carregado!');
