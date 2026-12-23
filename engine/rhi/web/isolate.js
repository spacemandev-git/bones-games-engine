// A service worker that lets pages share memory between threads on a host that sends no headers for it, such as GitHub Pages.
// It adds two headers to pages and touches nothing else: files, films and sounds go past it. It works from the second visit on.
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()))
addEventListener('fetch', e => { if (e.request.mode !== 'navigate') return
  e.respondWith(fetch(e.request).then(r => { if (r.type === 'opaqueredirect' || !r.status) return r // a redirect is the browser's to follow
    const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }) })) })
