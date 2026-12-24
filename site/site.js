// Everything here is an addition: without it all sentences, pictures and links are still on the page.
const $ = (s, at = document) => at.querySelector(s), all = (s, at = document) => [...at.querySelectorAll(s)]
document.documentElement.classList.add('js')
// From the next visit on demos may use several threads. See isolate.js.
if (!globalThis.crossOriginIsolated) navigator.serviceWorker?.register('./isolate.js').catch(() => {})

// Sentences: tabs with arrow keys.
{
  const list = $('.tabs'), tabs = all('a', list), panels = tabs.map(t => $(t.hash))
  list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Sentences'); list.setAttribute('aria-orientation', 'vertical')
  const pick = (i, focus) => tabs.forEach((t, j) => { const on = i === j; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[j].hidden = !on; if (on && focus) t.focus({ preventScroll: true }) })
  tabs.forEach((t, i) => {
    t.parentElement.setAttribute('role', 'presentation'); t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', panels[i].id)
    panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', t.id)
    t.addEventListener('click', e => { e.preventDefault(); pick(i) })
    t.addEventListener('keydown', e => {
      const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (n !== undefined) { e.preventDefault(); pick((n + tabs.length) % tabs.length, true) } else if (e.key === ' ') { e.preventDefault(); pick(i) }
    })
  })
  pick(Math.max(0, tabs.findIndex(t => t.hash === location.hash)))
}

// The trailer: YouTube is asked for nothing before the press. Without this script the link opens the video there. So it does where
// the page may share memory (isolate.js) and the browser knows no frames without credentials, the only foreign ones allowed then.
all('[data-video]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || globalThis.crossOriginIsolated && !('credentialless' in HTMLIFrameElement.prototype)) return
  e.preventDefault(); const f = document.createElement('iframe'); f.credentialless = !!globalThis.crossOriginIsolated; f.title = 'The trailer'; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'
  f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&playsinline=1`; a.parentElement.replaceChildren(f); f.focus({ preventScroll: true })
}))

// Sounds.
{
  let playing, at
  const stop = () => { playing?.pause(); at?.classList.remove('on') }
  all('[data-sound]').forEach(b => b.addEventListener('click', () => {
    const again = at === b && playing && !playing.paused; stop(); if (again) return
    playing = new Audio(`audio/${b.dataset.sound}.m4a`); at = b; b.classList.add('on'); playing.onended = stop; playing.play().catch(stop)
  }))
}

// Films with their own buttons: nothing is loaded before the press. Without this script the link opens the film.
all('[data-reel]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault(); all('.reel video').forEach(v => v.pause())
  const v = document.createElement('video'); v.controls = v.playsInline = true; v.poster = $('img', a.parentElement).currentSrc; v.setAttribute('aria-label', a.dataset.reel); v.src = a.href; a.parentElement.replaceChildren(v); v.focus({ preventScroll: true }); v.play().catch(() => {})
}))

// The shelf: the search of tools/bones assets, over the whole library. It is fetched when the reader comes near.
{
  const box = $('.find'), field = $('input', box), tiles = $('.tiles', box), found = $('.found', box), more = $('.more', box), one = $('.one', box); let find, shelf, hits = [], playing; box.hidden = false
  const hush = () => { playing?.pause(); playing = undefined }
  const pick = (e, b) => {
    const again = b.getAttribute('aria-pressed') === 'true' && playing && !playing.paused; hush(); all('[aria-pressed=true]', tiles).forEach(x => x.setAttribute('aria-pressed', false)); if (again) return
    b.setAttribute('aria-pressed', true); one.hidden = false; $('b', one).textContent = e.name.replaceAll('_', ' '); $('span', one).textContent = `${e.about}. ${e.fact}.`; $('code', one).textContent = `tools/bones assets use ${e.name} my_game`
    if (e.kind === 'sounds') { playing = new Audio(`shelf/sounds/${e.name}.m4a`); playing.play().catch(() => {}) }
  }
  const tile = e => {
    const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'); b.type = 'button'; b.setAttribute('aria-pressed', false); t.textContent = e.name.replaceAll('_', ' '); i.setAttribute('aria-hidden', true)
    if (e.kind === 'sounds') i.textContent = '\u25B6\uFE0E'
    else { i.style.backgroundImage = `url(shelf/${e.kind}.webp)`; i.style.backgroundPosition = `${e.at % shelf.wide / (shelf.wide - 1) * 100}% ${e.rows > 1 ? Math.floor(e.at / shelf.wide) / (e.rows - 1) * 100 : 0}%` }
    b.append(i, t); b.addEventListener('click', () => pick(e, b)); li.append(b); return li
  }
  const some = () => getComputedStyle(tiles).gridTemplateColumns.split(' ').length * 2
  const show = whole => {
    const n = whole ? hits.length : Math.min(hits.length, some()); tiles.replaceChildren(...hits.slice(0, n).map(tile)); more.hidden = n === hits.length; more.textContent = `Show all ${hits.length}`
  }
  const search = () => {
    hush(); one.hidden = true; const t = field.value.trim(); hits = t ? find(shelf.entries, t).map(h => h.entry) : shelf.entries
    found.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'thing' : 'things'} found` : 'Nothing on the shelf fits. An agent would now make it.'; show(false)
  }
  let wait; field.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => find && search(), 150) })
  $('form', box).addEventListener('submit', e => { e.preventDefault(); if (find) search() })
  all('.tries button', box).forEach(b => b.addEventListener('click', () => { field.value = b.textContent; if (find) search() }))
  more.addEventListener('click', () => { const at = tiles.children.length; show(true); $('button', tiles.children[at])?.focus({ preventScroll: true }) })
  const near = new IntersectionObserver(async ([x]) => {
    if (!x.isIntersecting) return
    near.disconnect()
    try {
      const [m, r] = await Promise.all([import('./shelf/search.js'), fetch('shelf/index.json').then(r => r.json())]); shelf = r; const n = {}
      for (const e of r.entries) { e.at = n[e.kind] ??= 0; n[e.kind]++ } for (const e of r.entries) e.rows = Math.ceil(n[e.kind] / r.wide)
      find = m.find; search()
    } catch { box.hidden = true }
  }, { rootMargin: '900px 0px' }); near.observe(box)
}

// Two pictures and a line between them. The range input is there for keys. Fingers and mice move the line from anywhere on the
// picture; a finger that moves up or down scrolls.
all('.slide').forEach(s => {
  const at = $('input', s), move = v => s.style.setProperty('--at', v + '%')
  at.addEventListener('input', () => move(at.value))
  const to = e => { const r = s.getBoundingClientRect(); at.value = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)); move(at.value) }
  s.addEventListener('dragstart', e => e.preventDefault())
  s.addEventListener('pointerdown', e => { if (e.button) return; s.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') to(e) })
  s.addEventListener('pointermove', e => { if (s.hasPointerCapture(e.pointerId)) to(e) })
  s.addEventListener('click', e => { if (e.detail) to(e) })
})

// One frame of a recording. Buttons choose the layer; pointing tells what the files of the recording hold for that point.
// learn/under.bin.gzip is those files at 320 x 180, six numbers a point, one after the other: centimetres (two), place in
// things.json, how far it moved since the frame before (two, in quarters of a pixel at 1920; 128 is still), and 1 if it was seen there.
{
  const LAYERS = [['depth', 'Distance', 'Metres to whatever is there, for every pixel. Near is light, far is dark.'], ['normals', 'Surface', 'Which way each surface faces in the world, as a colour.'], ['things', 'Things', 'Every single thing has a number of its own, and keeps it for the whole episode.'], ['classes', 'Kinds', 'What each thing is: figure, umbrella, plant, building, road.'], ['motion', 'Motion', 'Where each point was one frame earlier. The colour is the direction, the strength is how far.']]
  const box = $('#truth'), s = $('.slide', box), over = $('.over', s), row = $('.layers', box), say = $('.under', box), dot = $('.dot', s); let under, things
  const pick = ([file, , text]) => { over.src = `learn/${file}.webp`; over.alt = text; say.textContent = text; dot.hidden = true; for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.file === file) }
  for (const l of LAYERS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.file = l[0]; b.textContent = l[1]; b.setAttribute('aria-pressed', l[0] === 'depth'); b.addEventListener('click', () => pick(l)); row.append(b) }
  const tell = e => {
    if (!under) return
    // On phones the picture is wider than its place, and only a part of it is seen.
    const r = s.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, wide = Math.max(r.width, r.height * 16 / 9), high = wide * 9 / 16, x = (px + (wide - r.width) * .55) / wide, y = (py + (high - r.height) / 2) / high
    if (px < 0 || py < 0 || px >= r.width || py >= r.height) return
    const at = n => under[n * 57600 + (y * 180 | 0) * 320 + (x * 320 | 0)], cm = at(0) * 256 + at(1), [id, name, kind] = things[at(2)], far = Math.hypot(at(3) - 128, at(4) - 128) / 4
    dot.hidden = false; dot.style.left = px + 'px'; dot.style.top = py + 'px'
    const b = document.createElement('b'); b.textContent = cm === 65535 ? 'Sky' : name[0].toUpperCase() + name.slice(1)
    say.replaceChildren(b, cm === 65535 ? ', endlessly far away.' : `${id > 255 ? `, thing ${id}` : ''}${kind !== name && kind !== 'thing' ? `, a ${kind}` : ''}. ${(cm / 100).toFixed(cm < 1000 ? 2 : 1)} m away. ${at(5) ? `It moved ${far.toFixed(1)} pixels in the picture since the frame before.` : 'It was hidden in the frame before.'}`)
  }
  s.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) tell(e) }); s.addEventListener('click', e => { if (e.detail) tell(e) })
  const near = new IntersectionObserver(async ([x]) => {
    if (!x.isIntersecting) return
    near.disconnect()
    try {
      const [t, u] = await Promise.all(['things.json', 'under.bin.gzip'].map(f => fetch('learn/' + f).then(r => { if (!r.ok) throw r; return r })))
      things = await t.json(); under = new Uint8Array(await new Response(u.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      say.textContent += matchMedia('(hover: hover)').matches ? ' Point at anything to read what is there.' : ' Tap anything to read what is there.'
    } catch { under = undefined }
  }, { rootMargin: '600px 0px' }); near.observe(box)
}

// Listings and small print are folded on a phone. Without this script they lie open.
if (innerWidth <= 760) all('.fold').forEach(d => { d.open = false })

// The five uses wait for the opening picture: on a slow line they would share it, and hold back what is seen first.
{
  const first = $('.hero img'), go = () => all('.uses img[data-src]').forEach(i => { i.src = i.dataset.src })
  if (first.complete) go(); else ['load', 'error'].forEach(e => first.addEventListener(e, go, { once: true }))
}

// Strips that move: a short silent film over the still, loaded when it is nearly in view and playing only while it is.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
  const look = new IntersectionObserver(seen => seen.forEach(({ isIntersecting: on, target: i }) => {
    let v = i.nextElementSibling; if (v?.tagName !== 'VIDEO') {
      if (!on) return
      v = document.createElement('video'); v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.src = i.dataset.loop
      v.style.opacity = 0; v.addEventListener('playing', () => { v.style.opacity = 1 }, { once: true }); v.addEventListener('error', () => { look.unobserve(i); v.remove() }); i.after(v)
    }
    if (on) v.play().catch(() => {}); else v.pause()
  }), { rootMargin: '80px 0px' })
  all('img[data-loop]').forEach(i => look.observe(i))
}

// The spine: the picture follows the reader, and any vertebra that is pointed at or focused.
{
  const items = all('.region li'), img = $('#shown-img'), cap = $('#shown-cap'), cmd = $('#shown-cmd'), small = Object.fromEntries((img.dataset.small || '').split(' ').map(n => [n, 1])); let now, held = 0
  const show = li => {
    if (li === now) return
    now?.classList.remove('at'); now = li; li.classList.add('at')
    const src = `img/${small[li.dataset.img] && innerWidth <= 760 ? 'small/' : ''}${li.dataset.img}.webp`; cap.textContent = li.dataset.cap; cmd.textContent = li.dataset.cmd; img.alt = li.dataset.cap
    if (!img.src.endsWith(src)) { const next = new Image(); next.src = src; next.decode().catch(() => {}).then(() => { if (now === li) { img.removeAttribute('srcset'); img.src = src } }) }
  }
  items.forEach(li => { li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = scrollY; show(li) } }); li.addEventListener('focusin', () => { held = scrollY; show(li) }) })
  const line = () => innerWidth <= 760 ? innerHeight * .62 : innerHeight * .5
  let wait
  addEventListener('scroll', () => {
    if (wait) return
    wait = requestAnimationFrame(() => {
      wait = 0; if (Math.abs(scrollY - held) < 40) return
      const y = line(); let best, far = 1e9
      for (const li of items) { const r = li.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - y); if (d < far) { far = d; best = li } }
      if (far < innerHeight) show(best)
    })
  }, { passive: true })
  now = items[0]; now.classList.add('at')
}

// Copy buttons.
all('.copy').forEach(c => { const b = $('button', c), t = $('code', c).textContent
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copied' }
    catch { const r = document.createRange(); r.selectNodeContents($('code', c)); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected' }
    setTimeout(() => { b.textContent = 'Copy' }, 2000)
  }) })

// Pictures of the gallery: loaded when they are nearly in view, so that opening the page stays light.
{
  const look = new IntersectionObserver(seen => seen.forEach(({ isIntersecting, target: i }) => {
    if (!isIntersecting) return
    look.unobserve(i); if (i.dataset.srcset) { i.srcset = i.dataset.srcset } i.src = i.dataset.src
  }), { rootMargin: '200px 0px' })
  all('img[data-src]').forEach(i => look.observe(i))
}

// Live demos: loaded only when asked for, one at a time. Three ways to show one, chosen by what this device can do:
//   full   the demo at the size of its place, on fine screens with the pixels of a full HD one;
//   light  a phone, a tablet or a weak graphics card: fewer pixels, and thumbs on the picture;
//   film   no WebGPU, a start that failed, a GPU that went away, or a demo that stands still: a short film of the same demo.
// ?demo=full, light or film in the address asks for one, to try it.
{
  const forced = /[?&]demo=(full|light|film)\b/.exec(location.search)?.[1], coarse = matchMedia('(pointer: coarse)').matches, phone = coarse && Math.min(screen.width, screen.height) < 600
  const NO = 'Your browser cannot run this live, so here is a film of it.', LONG = 'Preparing the shaders. The first visit takes longer.', mb = n => (n / 1e6).toFixed(1)
  // `flat` demos have no 3D scene: without WebGPU they run through WebGL2.
  const none = b => forced === 'film' || !navigator.gpu && !('flat' in b.dataset) || location.protocol === 'file:'
  const choose = async b => {
    if (none(b)) return 'film'
    // A browser that has only just started may answer that there is no graphics card, and find it a moment later.
    let a; for (let i = 0; i < 3 && !a && navigator.gpu; i++) { if (i) await new Promise(r => setTimeout(r, 400)); try { a = await Promise.race([navigator.gpu.requestAdapter(), new Promise(r => setTimeout(r, 6000))]) } catch {} }
    if (!a) return !('flat' in b.dataset) ? 'film' : forced || (coarse ? 'light' : 'full')
    // Only the least that WebGPU promises, a graphics card imitated by the processor, or little memory: a weak device.
    return forced || (coarse || a.info?.isFallbackAdapter || a.isFallbackAdapter || a.limits.maxBufferSize <= 1 << 28 || navigator.deviceMemory < 4 ? 'light' : 'full')
  }
  let close, quiet = false, asked
  const start = (b, place, way) => {
    const { live: id, name, bytes, keys, button = '', touch = '', film, poster } = b.dataset, row = b.closest('.demos'), card = b.closest('.demo'), over = coarse, box = document.createElement(row && !over ? 'li' : 'div')
    box.className = 'live' + (over ? ' over' : row ? ' stage' : '')
    box.innerHTML = `<div class="screen">${poster ? `<img src="${poster}" alt="">` : ''}</div>
      <div class="bar"><p role="status"></p><progress max="${bytes}" value="0" aria-label="Loading"></progress><span class="buttons"><button type="button" class="offer" hidden>Show a film instead</button><button type="button" class="sound" aria-label="Sound"></button><button type="button" class="pause" hidden>Pause</button><button type="button" class="send" hidden></button><button type="button" class="again" hidden>Try it live</button><button type="button" class="full">Full screen</button><button type="button" class="close">Close</button></span></div>`
    const [say, bar, screen, offer, sound, pause, send, again, full, shut] = ['[role=status]', 'progress', '.screen', '.offer', '.sound', '.pause', '.send', '.again', '.full', '.close'].map(s => $(s, box))
    let f, t, told, fade
    const tell = (t, brief) => { if (told === t) return; say.textContent = told = t; box.classList.remove('quiet'); clearTimeout(fade); if (brief && over) fade = setTimeout(() => box.classList.add('quiet'), 7000) }
    const player = () => { try { return f?.contentWindow?.player } catch {} }, play = () => { f?.focus({ preventScroll: true }); f?.contentDocument?.getElementById('c')?.focus({ preventScroll: true }) }
    const hush = () => { sound.textContent = quiet ? 'Sound off' : 'Sound on'; sound.setAttribute('aria-pressed', !quiet); player()?.quiet(quiet) }
    const stop = () => { clearInterval(t); if (f) { f.src = 'about:blank'; f.remove(); f = undefined } }
    // The film. `why` is for the reader, `can` says that a live start is worth another try.
    const roll = (why, can) => {
      stop(); box.classList.add('film'); box.classList.remove('ready'); for (const x of [bar, sound, offer]) x.hidden = true
      again.hidden = !can; if (over) full.hidden = true; send.hidden = false; send.textContent = navigator.share ? 'Send the link' : 'Copy the link'
      tell(why + (film ? '' : ' There is no film of it yet, so this is a picture.') + (why !== NO || navigator.gpu && !coarse ? '' : coarse ? ' On a computer with Chrome or Edge you can play it.' : ' In Chrome or Edge you can play it.'))
      if (!film) return
      const v = document.createElement('video'); v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); if (poster) v.poster = poster; v.width = 1280; v.height = 720; v.setAttribute('aria-label', `A silent film of ${name}`)
      const label = () => { pause.textContent = v.paused ? 'Play' : 'Pause' }, flip = () => { v.paused ? v.play().catch(label) : v.pause() }
      v.addEventListener('play', label); v.addEventListener('pause', label); v.addEventListener('error', () => { if (v.isConnected) { v.remove(); pause.hidden = true; tell('The film did not arrive. This is a picture of the demo.') } })
      pause.hidden = false; pause.onclick = v.onclick = flip; v.src = film; screen.append(v); v.play().catch(label); label()
    }
    const live = () => {
      box.classList.remove('film'); $('video', screen)?.remove(); for (const x of [pause, send, again]) x.hidden = true
      sound.hidden = bar.hidden = false; full.hidden = !wide || over && !!whole(); bar.max = +bytes; bar.value = 0
      const light = way === 'light', own = touch && !button, q = new URLSearchParams({ thumbs: own ? 'own' : coarse ? '1' : '0' })
      if (button) q.set('button', button); if (coarse) q.set('TOUCH', '1'); if (light) { q.set('BONES_LIGHT', '1'); q.set('pixels', phone ? '700000' : '1100000') }
      // A MacBook has up to 6 million pixels and the graphics card of a small computer: up to three times what the demos are made for. Flat ones have time to spare, and pixel art wants its pixels.
      else if (devicePixelRatio > 1 && !('flat' in b.dataset)) q.set('pixels', '2073600')
      f = document.createElement('iframe'); f.title = name; f.allow = 'autoplay; fullscreen; gamepad'; f.src = `demo/${id}/index.html?${q}`; screen.append(f); hush(); tell(`Loading ${name}`)
      const inset = () => { const s = getComputedStyle(box), n = k => s.getPropertyValue(k).trim() || '0px'; player()?.safe?.(n('--sl'), n('--sr'), n('--sb')) }
      let t0 = performance.now(), got = 0, gotAt = t0, loaded, last = t0, first, seen = 0, seenAt, slow = 0, checked = false, moving = 0, before = 0, low = 0, cut, enough = light, busy, hint
      const here = f
      t = setInterval(() => {
        const p = player(), now = performance.now(); if (f !== here) return
        // A page that nobody sees draws nothing: that time does not count.
        const gap = now - last; last = now; if (document.hidden) { t0 += gap; gotAt += gap; if (loaded) loaded += gap; if (first) first += gap }
        if (!p) { if (now - t0 > 20000) roll('The demo did not arrive, so here is a film of it.', true); return }
        if (p.problem) { console.warn(`${id}: ${p.problem}`); return roll(first ? 'The live demo stopped, so here is a film of it.' : NO, !!first) }
        const n = p.frames()
        if (!first) {
          if (n > 3) { first = seenAt = now; seen = n; inset(); hush(); return }
          if (p.got > got) { got = p.got; gotAt = now }
          if (!p.whole) { bar.value = got; told = say.textContent = `Loading ${name}: ${mb(got)} of ${mb(bytes)} MB`; if (now - gotAt > 10000) offer.hidden = false; if (now - gotAt > 30000) roll('The demo did not arrive, so here is a film of it.', true); return }
          loaded ??= now; bar.removeAttribute('value'); tell(`Starting ${name}. The first start takes a few seconds.`)
          if (now - loaded > 8000) { offer.hidden = false; tell(p.busy() ? LONG : 'This is taking long.') } if (now - loaded > (p.busy() ? 120000 : 45000)) roll('The demo did not start here, so here is a film of it.', true)
          return
        }
        // Frames come. A first look: no complaint of the GPU, and not one flat colour. Until then the picture stays in front.
        if (p.errors() && (now - first < 6000 || !checked)) return roll(NO, false)
        // Safari makes shaders when they are first needed, a minute long on a first visit. That says nothing about the speed.
        if (p.busy() && !document.hidden) { seen = n; seenAt = now; busy ??= now; if (now - busy > 8000 && offer.hidden) { offer.hidden = false; tell(LONG) } return }
        if (busy) { busy = undefined; if (checked && hint && !slow) { offer.hidden = true; tell(hint, true) } }
        // Some games stand still once more after their first frames. The picture stays in front until three looks in a row found the game moving.
        if (!checked) { moving = n - before > 1 ? moving + 1 : 0; before = n; if (n < 8 || moving < 3 && now - first < 6000) return; checked = true; p.flat().catch(() => false).then(flat => { if (f !== here) return; if (flat) return roll(NO, false); box.classList.add('ready'); bar.hidden = offer.hidden = true; inset()
          hint = coarse ? own ? touch : `Left thumb: move.${/look/i.test(keys) ? ' Right thumb: look.' : ''}${innerHeight > innerWidth ? ' Turn the phone for a wider view.' : ''}` : `${keys} Tab: these buttons.`; tell(hint, true); play() }); return }
        if (document.hidden || now - seenAt > 9000) { seen = n; seenAt = now; return }
        if (now - seenAt < 3000) return
        const rate = (n - seen) * 1000 / (now - seenAt); seen = n; seenAt = now
        if (light && rate < 25 && p.smaller()) return
        // On computers a rate that stays low gets a smaller picture. When that does not help, something else is slow, and the pixels come back.
        if (cut) { if (rate < cut.rate * 1.08) { cut.back(); enough = true } cut = undefined }
        low = rate < 45 ? low + 1 : 0
        if (!enough && (low > 1 || rate < 10)) { const back = p.smaller(rate < 20 ? .35 : .6); if (back) { cut = { rate, back }; return } }
        slow = rate < 10 ? slow + 1 : 0
        if (slow > 1 && offer.hidden) { offer.hidden = false; tell('This runs slowly here.') } else if (!slow && !offer.hidden) { offer.hidden = true; tell('') }
      }, 200)
      box.onresize = inset
    }
    sound.addEventListener('click', () => { quiet = !quiet; hush(); play() })
    offer.addEventListener('click', () => roll('Here is a film of it.', true)); again.addEventListener('click', () => { if (way === 'film') way = coarse ? 'light' : 'full'; live() })
    send.addEventListener('click', async () => {
      const url = location.origin + location.pathname + (row ? '#' + row.closest('section').id : ''), back = send.textContent
      if (navigator.share) { try { await navigator.share({ title: `Bones: ${name}`, url }) } catch {} return }
      try { await navigator.clipboard.writeText(url); send.textContent = 'Copied' } catch { tell(url) } setTimeout(() => { send.textContent = back }, 2000)
    })
    const wide = box.requestFullscreen ? 'requestFullscreen' : box.webkitRequestFullscreen ? 'webkitRequestFullscreen' : '', whole = () => document.fullscreenElement || document.webkitFullscreenElement
    const widen = () => Promise.resolve(box[wide]()).then(play, () => {})
    if (wide) full.addEventListener('click', () => { if (whole()) Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).then(play, () => {}); else widen() }); else full.hidden = true
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) box.addEventListener(n, () => { if (over) full.hidden = !!whole() || box.classList.contains('film'); full.textContent = whole() ? 'Leave full screen' : 'Full screen' })
    const turned = () => { box.onresize?.() }; addEventListener('resize', turned)
    const rest = over ? all('body > *') : []
    if (over) {
      // Over the whole window. The page behind stands still, and the way back closes the demo. The entry in the history also
      // tells the next visit of this tab that the browser gave up while the demo ran.
      for (const x of rest) x.inert = true
      document.documentElement.classList.add('still-page'); document.body.append(box); history.pushState({ demo: id }, '')
      if (wide && way === 'light') widen()
    // The stage goes above the row of the card, so that no other card moves out of its row.
    } else if (row) row.insertBefore(box, all('.demo', row).find(c => Math.abs(c.offsetTop - card.offsetTop) < 4)); else place.append(box)
    if (!over && (row || place.id === 'top')) box.scrollIntoView({ block: innerWidth > innerHeight ? 'center' : 'start' })
    b.setAttribute('aria-expanded', 'true'); shut.focus({ preventScroll: true })
    close = (back, gone) => {
      close = undefined; clearTimeout(fade); stop(); removeEventListener('resize', turned); $('video', box)?.removeAttribute('src'); if (whole()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); box.remove(); b.removeAttribute('aria-expanded')
      for (const x of rest) x.inert = false
      if (over) { document.documentElement.classList.remove('still-page'); if (!gone && history.state?.demo) history.back() }
      if (back) { if (!over) (card || place).scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true }) }
    }
    shut.addEventListener('click', () => close(true))
    if (way === 'film') roll(NO, false); else if (way === 'crash') { way = 'light'; roll('Your browser gave up on the live demo, so here is a film of it.', true) } else live()
  }
  addEventListener('popstate', () => close?.(true, true))
  const crashed = history.state?.demo; if (crashed) history.replaceState(null, '')
  all('[data-live]').forEach(b => {
    b.title = `Loads ${none(b) && b.dataset.film ? b.dataset.filmSize : b.dataset.size}`
    if (none(b)) { const s = b.closest('.demo')?.querySelector('.size'); if (s && b.dataset.film) { s.textContent = b.dataset.filmSize; b.textContent = 'Watch'; b.setAttribute('aria-label', `Watch ${b.dataset.name}`) } }
    b.addEventListener('click', async () => {
      const place = b.closest('.demo') || document.getElementById(b.dataset.into), ask = asked = {}
      const way = crashed === b.dataset.live && !none(b) ? 'crash' : await choose(b)
      if (ask !== asked) return
      close?.(); start(b, place, way)
    })
  })
}
