const CACHE_NAME = 'ai-chat-v1';
const STATIC_CACHE = 'static-v4';
const DYNAMIC_CACHE = 'dynamic-v1';

// 캐시할 정적 파일 목록
const STATIC_ASSETS = [
  './',
  './index.html',
  './icon.png',
  './manifest.json',
  './vendor/localforage/localforage.min.js',
  './vendor/localforage-indexes/indexes.mjs',
  './vendor/localforage-indexes/utils.mjs',
  './ai/attachment-index.mjs',
  './GoldFireDragonBrowser.html',
  "./corner-button-layout.js?v=overlay-ui",
  "./custom-search-launcher.js",
  "./firecrawl-panel.js?v=search-space",
  "./gfd-3d-viewer.js",
  "./gfd-three.module.js",
  "./google-search-patch.js",
  "./img/locations/bedroom-back.webp",
  "./img/locations/bedroom-carpet.webp",
  "./img/locations/bedroom-curtain-brass.webp",
  "./img/locations/bedroom-curtain.webp",
  "./img/locations/bedroom-down.webp",
  "./img/locations/bedroom-furniture.webp",
  "./img/locations/bedroom-left.webp",
  "./img/locations/bedroom-right.webp",
  "./img/locations/bedroom-up.webp",
  "./img/locations/bedroom-upper-wall.webp",
  "./img/locations/bedroom-wall-textiles.webp",
  "./img/locations/bedroom-wall.webp",
  "./img/locations/bedroom.webp",
  "./img/locations/floating-castle-sky.webp",
  "./img/locations/floating-castle-stone.webp",
  "./img/palace/back.jpg",
  "./img/palace/down.jpg",
  "./img/palace/front.jpg",
  "./img/palace/furnishing.jpg",
  "./img/palace/left.jpg",
  "./img/palace/panorama.jpg",
  "./img/palace/right.jpg",
  "./img/palace/shell-front.jpg",
  "./img/palace/shell-left.jpg",
  "./img/palace/shell-right.jpg",
  "./img/palace/up.jpg",
  "./img/player/arms-color.webp",
  "./img/player/arms-depth.png",
  "./img/player/back.webp",
  "./img/player/body-color.webp",
  "./img/player/body-depth.png",
  "./img/player/feet-color.webp",
  "./img/player/front.webp",
  "./img/player/hair-color.webp",
  "./img/player/hands-color.webp",
  "./img/player/hips-color.webp",
  "./img/player/hips-depth.png",
  "./img/player/limb-underlay.webp",
  "./img/player/profiles.webp",
  "./img/player/shoulder-colors.webp",
  "./img/player/temples.webp",
  "./img/player/temples.webp?v=front-eyes",
  "./img/player/thickness.png",
  "./img/player/trunk-profiles.webp",
  "./img/royal-npc/rogarder-details.webp",
  "./img/royal-npc/rogarder.webp",
  "./img/royal-npc/royal-details.webp",
  "./img/royal-npc/royal.webp",
  "./inapp-browser.js",
  "./palace-bed.mjs?v=canopy-room",
  "./palace-bedroom-textiles.mjs?v=canopy-room",
  "./palace-castle.mjs?v=castle-gates",
  "./palace-castle.mjs?v=main-entry",
  "./palace-castle.mjs?v=patrol-paths",
  "./palace-castle.mjs?v=upper-door",
  "./palace-face-makeup.mjs",
  "./palace-fallback.mjs?v=patrol-paths",
  "./palace-feet.mjs?v=even-violet",
  "./palace-floor.mjs",
  "./palace-floor.mjs?v=throne-seat",
  "./palace-gold-hair.mjs?v=bright-gold",
  "./palace-hair.mjs?v=seamless-hime",
  "./palace-hands.mjs?v=even-violet",
  "./palace-hips.mjs?v=strong-motion",
  "./palace-locations.mjs?v=canopy-room",
  "./palace-locations.mjs?v=upper-door",
  "./palace-movement-keys.mjs",
  "./palace-npc-model.mjs?v=royal-depth",
  "./palace-npc-ui.mjs?v=patrol-paths",
  "./palace-npc.css?v=royal-human",
  "./palace-npc.mjs?v=patrol-paths",
  "./palace-passage.mjs?v=upper-door",
  "./palace-photo-surface.mjs",
  "./palace-photo-surface.mjs?v=bright-gold",
  "./palace-player.mjs?v=upper-door",
  "./palace-relief.mjs?v=patrol-paths",
  "./palace-soft-body.mjs?v=strong-motion",
  "./palace-throne.mjs?v=panoramic-hall",
  "./palace-view.js?v=patrol-paths",
  "./palace-violet-skin.mjs?v=even-violet",
  "./palace-volume-images.mjs?v=axilla",
  "./terminal-dock.css",
  "./three.core.js",
  "./vendor/three-r128/three.min.js",
  "./vpn-control.js",
  "./vpn-widget.js",
  "./webviews/chromium/adapter.js",
  "./webviews/custom/adapter.js",
  "./webviews/gecko/adapter.js"
];

// Service Worker 설치
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker...');
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Service Worker 활성화
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== 'gfd-pytorch-program')
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch 이벤트 - 네트워크 우선, 실패 시 캐시
self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Never cache external inference requests or multi-megabyte model files.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin || /\.gguf(?:\.part\d+)?(?:$|\?)/i.test(request.url)) return;
  if (new URL(request.url).pathname.includes('/models/qwen3-pytorch/program-') && new URL(request.url).searchParams.has('sha256')) return;
  // Registry updates, disabled plugins and failed loads must not be masked by old caches.
  if (new URL(request.url).pathname.startsWith(new URL('./plugins/', self.location.href).pathname)) return;

  // 배포 범위 안의 진입 문서만 오프라인 시작을 지원합니다.
  const url = new URL(request.url);
  const documentPaths = ['./', './index.html', './GoldFireDragonBrowser.html']
    .map((path) => new URL(path, self.registration.scope).pathname);
  const appDocument = documentPaths.includes(url.pathname) &&
    (request.mode === 'navigate' || request.destination === 'document');
  if (request.mode === 'navigate' && !appDocument) return;
  
  // API 요청은 캐싱하지 않음
  if (request.url.includes('/functions/v1/') || request.url.includes('/rest/v1/')) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        // 성공적인 응답을 동적 캐시에 저장
        if (response.ok) {
          const responseClone = response.clone();
          event.waitUntil(caches.open(DYNAMIC_CACHE)
            .then((cache) => cache.put(request, responseClone))
            .catch(() => {}));
        }
        return response;
      })
      .catch(() => {
        // 네트워크 실패 시 캐시에서 가져오기
        return caches.open(DYNAMIC_CACHE).then((cache) => cache.match(request))
          .then((cached) => cached || caches.match(request)).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // 캐시에도 없으면 오프라인 페이지 또는 기본 응답
          if (appDocument) {
            return caches.match(new URL(url.pathname, self.registration.scope).href)
              .then((response) => response || Response.error());
          }
          
          return new Response('오프라인 상태입니다.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({
              'Content-Type': 'text/plain'
            })
          });
        });
      })
  );
});

// 백그라운드 동기화 (선택사항)
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncMessages());
  }
});

async function syncMessages() {
  // 오프라인 중 저장된 메시지 동기화 로직
  console.log('[SW] Syncing offline messages...');
}
