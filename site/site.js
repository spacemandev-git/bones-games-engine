// Everything here is an addition: without it all sentences, pictures and links are still on the page.
const $ = (s, at = document) => at.querySelector(s), all = (s, at = document) => [...at.querySelectorAll(s)]
document.documentElement.classList.add('js')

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

// Sounds.
{
  let playing, at
  const stop = () => { playing?.pause(); at?.classList.remove('on') }
  all('[data-sound]').forEach(b => b.addEventListener('click', () => {
    const again = at === b && playing && !playing.paused; stop(); if (again) return
    playing = new Audio(`audio/${b.dataset.sound}.m4a`); at = b; b.classList.add('on'); playing.onended = stop; playing.play().catch(stop)
  }))
}

// Native against browser.
{ const s = $('.slide'); $('input', s).addEventListener('input', e => s.style.setProperty('--at', e.target.value + '%')) }

// The spine: the picture follows the reader, and any vertebra that is pointed at or focused.
{
  const items = all('.region li'), img = $('#shown-img'), cap = $('#shown-cap'), cmd = $('#shown-cmd'); let now, held = 0
  const show = li => {
    if (li === now) return
    now?.classList.remove('at'); now = li; li.classList.add('at')
    const src = `img/${li.dataset.img}.webp`; cap.textContent = li.dataset.cap; cmd.textContent = li.dataset.cmd; img.alt = li.dataset.cap
    if (!img.src.endsWith(src)) { const next = new Image(); next.src = src; next.decode().catch(() => {}).then(() => { if (now === li) img.src = src }) }
  }
  items.forEach(li => { li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = scrollY; show(li) } }); li.addEventListener('focusin', () => { held = scrollY; show(li) }) })
  const line = () => matchMedia('(max-width: 760px)').matches ? innerHeight * .62 : innerHeight * .5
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

// Live demos: loaded only when asked for, one at a time, in the place of their picture or above their row of the gallery.
{
  const cannot = async () => {
    if (location.protocol === 'file:') return 'Browsers do not load games from a file on disk. Serve this folder, for example with <code>python3 -m http.server</code>, and open it from there.'
    if (!navigator.gpu) return 'This browser has no WebGPU, which the demo needs. So far Bones has been tested only in Chromium, the base of Chrome and Edge. The picture shows what it looks like.'
    try { if (await navigator.gpu.requestAdapter()) return '' } catch {}
    return 'This browser has WebGPU, but found no graphics card it can use. The picture shows what the demo looks like.'
  }
  const mb = n => (n / 1e6).toFixed(1), touch = matchMedia('(hover: none) and (pointer: coarse)').matches
  let close, quiet = false, asked
  const start = (b, place) => {
    const { live: id, name, bytes, keys } = b.dataset, row = b.closest('.demos'), card = b.closest('.demo'), box = document.createElement(row ? 'li' : 'div')
    box.className = row ? 'live stage' : 'live'
    box.innerHTML = `<iframe src="demo/${id}/index.html" allow="autoplay; fullscreen; gamepad"></iframe>
      <div class="bar"><p role="status"></p><progress max="${bytes}" value="0" aria-label="Loading"></progress><span class="buttons"><button type="button" class="sound" aria-pressed="${!quiet}"></button><button type="button" class="full">Full screen</button><button type="button" class="close">Close</button></span></div>`
    const f = $('iframe', box), say = $('[role=status]', box), sound = $('.sound', box), full = $('.full', box), bar = $('progress', box), t0 = Date.now()
    f.title = name; sound.setAttribute('aria-label', 'Sound')
    const player = () => { try { return f.contentWindow?.player } catch {} }, hush = () => { sound.textContent = quiet ? 'Sound off' : 'Sound on'; sound.setAttribute('aria-pressed', !quiet); player()?.quiet(quiet) }, play = () => { f.focus({ preventScroll: true }); f.contentDocument?.getElementById('c')?.focus({ preventScroll: true }) }
    hush(); sound.addEventListener('click', () => { quiet = !quiet; hush(); play() })
    if (box.requestFullscreen) full.addEventListener('click', () => { (document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen()).then(play, () => {}) }); else full.hidden = true
    box.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen' })
    // The stage goes above the row of the card, so that no other card moves out of its row.
    if (row) row.insertBefore(box, all('.demo', row).find(c => Math.abs(c.offsetTop - card.offsetTop) < 4)); else place.append(box)
    if (row || place.id === 'top') box.scrollIntoView({ block: innerWidth > innerHeight ? 'center' : 'start' })
    b.setAttribute('aria-expanded', 'true'); say.textContent = `Loading ${name}`; $('.close', box).focus({ preventScroll: true })
    let told
    const tell = t => { if (told !== t) say.textContent = told = t }
    const t = setInterval(() => {
      const p = player(); if (!p) return
      if (p.problem) { tell(`${name} stopped: ${p.problem}`); bar.hidden = true; clearInterval(t) }
      else if (!told && p.frames() > 3) { bar.hidden = true; tell(touch ? b.dataset.touch || 'This demo needs a keyboard.' : `${keys} Tab: these buttons.`); hush(); play() }
      else if (told) return
      else if (p.got < bytes * .98) { bar.value = p.got; say.textContent = `Loading ${name}: ${mb(p.got)} of ${mb(bytes)} MB` }
      else if (Date.now() - t0 > 60000) say.textContent = 'It is taking long. This graphics card may be too slow for this demo.'
      else { bar.removeAttribute('value'); say.textContent = `Starting ${name}. The first start takes a few seconds.` }
    }, 200)
    close = back => { close = undefined; clearInterval(t); f.src = 'about:blank'; box.remove(); b.removeAttribute('aria-expanded'); if (back) { (card || place).scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true }) } }
    $('.close', box).addEventListener('click', () => close(true))
  }
  all('[data-live]').forEach(b => {
    b.title = `Loads ${b.dataset.size}`
    if (touch && !b.dataset.touch) b.closest('.demo')?.querySelector('.size').append(', needs a keyboard')
    b.addEventListener('click', async () => {
      const place = b.closest('.demo') || document.getElementById(b.dataset.into), ask = asked = {}, why = await cannot()
      if (ask !== asked) return
      $('.sorry', place)?.remove(); close?.()
      if (!why) return start(b, place)
      const s = document.createElement('p'); s.className = 'sorry'; s.setAttribute('role', 'status'); s.innerHTML = why
      if (b.closest('.demo')) b.parentElement.after(s); else { b.after(s); b.hidden = true }
    })
  })
}
