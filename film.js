// The day in the house: the scroll moves the film. It rests at five pictures and travels between them.
(() => {
  const day = document.querySelector('.day'), top = document.querySelector('.top')
  if (!document.documentElement.classList.contains('film') || !day) return
  const reel = day.querySelector('.reel'), clock = day.querySelector('.clock span')
  const chapters = [...day.querySelectorAll('.chapter')]
  const times = chapters.map((c) => +c.dataset.time)
  const FPS = 24, LEG = 120 // pictures per camera move
  const REST = 0.4, last = chapters.length - 1
  let goal = 0, now = -1, ready = false, frame = 0, shown = -1

  const clamp = (v) => Math.min(1, Math.max(0, v))
  const smooth = (v) => v * v * (3 - 2 * v)

  // Where we are in the day, 0 to 4. Whole numbers are the five resting pictures.
  function place(box) {
    const step = 1 + REST, x = clamp(-box.top / (box.height - innerHeight)) * last * step + REST / 2
    const i = Math.min(last, Math.floor(x / step))
    return i === last ? last : i + clamp(x - i * step - REST)
  }

  function draw(p) {
    const i = Math.min(last - 1, Math.floor(p)), part = p - i
    chapters.forEach((c, n) => {
      const d = p - n, seen = smooth(clamp(1 - (Math.abs(d) - 0.04) / 0.22))
      c.style.setProperty('--copy', seen)
      c.style.setProperty('--rise', (-d * 90).toFixed(1) + 'px')
      c.style.setProperty('--pic', n === i ? 1 : n === i + 1 ? smooth(part) : 0)
      c.classList.toggle('here', seen > 0.5)
    })
    const near = String(Math.round(p))
    if (day.dataset.ch !== near) day.dataset.ch = near
    const m = Math.round((times[i] + (times[i + 1] - times[i]) * part) / 5) * 5, h = Math.floor(m / 60)
    clock.textContent = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
  }

  function seek() {
    if (!ready || reel.seeking) return
    const f = Math.round(now * LEG)
    if (f !== shown) { shown = f; reel.currentTime = (f + 0.5) / FPS }
  }

  function tick() {
    frame = 0
    now = now < 0 || Math.abs(goal - now) < 0.0008 ? goal : now + (goal - now) * 0.16
    draw(now)
    seek()
    if (now !== goal) frame = requestAnimationFrame(tick)
  }

  function moved() {
    const box = day.getBoundingClientRect()
    goal = place(box)
    top.classList.toggle('night', goal > 2.5)
    top.classList.toggle('away', box.bottom < 90)
    if (!frame) frame = requestAnimationFrame(tick)
  }
  addEventListener('scroll', moved, { passive: true })
  addEventListener('resize', moved)
  reel.addEventListener('seeked', () => { reel.classList.add('on'); seek() })
  moved()

  // The whole film is fetched once, so every picture can be reached at once in both directions.
  // Until then (or if it fails, or someone saves data) the still pictures blend into each other.
  async function load() {
    if (navigator.connection?.saveData) return
    try {
      const r = await fetch(matchMedia('(max-width:700px)').matches ? '/film/day-phone.mp4' : '/film/day.mp4')
      if (!r.ok) return
      reel.addEventListener('loadeddata', () => { ready = true; shown = -1; seek() }, { once: true })
      reel.src = URL.createObjectURL(await r.blob())
      reel.load()
    } catch {}
  }
  if (document.readyState === 'complete') load()
  else addEventListener('load', load, { once: true })
  // An iPhone shows nothing of a film that was never played: play and stop it at the first touch.
  addEventListener('touchstart', () => reel.play().then(() => { reel.pause(); shown = -1; seek() }).catch(() => {}), { once: true, passive: true })
})()
