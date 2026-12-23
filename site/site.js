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

// Live demos: loaded only when asked for.
{
  const cannot = async () => {
    if (location.protocol === 'file:') return 'Browsers do not load games from a file on disk. Serve this folder, for example with <code>python3 -m http.server</code>, and open it from there.'
    if (!navigator.gpu) return 'This browser has no WebGPU, which the game needs. So far Bones has been tested only in Chromium, the base of Chrome and Edge. The pictures on this page come from the same engine.'
    try { if (await navigator.gpu.requestAdapter()) return '' } catch {}
    return 'This browser has WebGPU, but found no graphics card it can use.'
  }
  const keys = { meadow: 'Walk: WASD or arrow keys. Shift runs. Drag to look round. A finger walks and looks.', starter: 'Walk up to the stone lanterns: WASD or arrow keys, Shift runs, drag to look round. A finger or a gamepad works too.' }
  all('[data-live]').forEach(b => {
    const label = b.textContent; b.title = `Loads ${b.dataset.size}`
    b.addEventListener('click', async () => {
      const name = b.dataset.live, place = document.getElementById(b.dataset.into), why = await cannot()
      $('.sorry', place)?.remove()
      if (why) { const s = document.createElement('p'); s.className = 'sorry'; s.setAttribute('role', 'status'); s.innerHTML = why; b.after(s); b.hidden = true; return }
      const box = document.createElement('div'); box.className = 'live'
      box.innerHTML = `<iframe title="${label}" src="demo/${name}/index.html"></iframe><div class="bar"><span role="status">Loading ${b.dataset.size}. The first start takes a few seconds.</span><button type="button">Leave</button></div>`
      const leave = () => { box.remove(); clearInterval(t); b.focus() }
      $('button', box).addEventListener('click', leave)
      place.append(box); if (place.id === 'top') scrollTo({ top: 0 })
      const f = $('iframe', box), say = $('[role=status]', box), t0 = Date.now()
      const t = setInterval(() => {
        const w = f.contentWindow, bad = w?.document?.getElementById('m')?.textContent
        if (w?.bones?.frames > 3) { say.textContent = keys[name]; f.focus(); w.document.getElementById('c')?.focus(); w.addEventListener('keydown', e => { if (e.key === 'Escape') leave() }); clearInterval(t) }
        else if (bad) { say.textContent = `It did not start: ${bad}`; clearInterval(t) }
        else if (Date.now() - t0 > 60000) { say.textContent = 'It is taking long. Your graphics card may be too slow for this one.' }
      }, 250)
    })
  })
}
