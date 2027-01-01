document.documentElement.classList.add('js')
const toggle = document.querySelector('.menu-toggle')
const menu = document.querySelector('#menu')
const rail = document.querySelector('.rail')
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open))
  toggle.firstChild.textContent = open ? 'Close ' : 'Menu '
  menu.classList.toggle('open', open)
}
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')))
document.addEventListener('click', event => {
  if (!rail.contains(event.target) || event.target.closest('a')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})
rail.addEventListener('focusout', event => {
  if (event.relatedTarget && !rail.contains(event.relatedTarget)) setMenu(false)
})

// The navigation uses native fragment links so section URLs are shareable.
const sections = [...document.querySelectorAll('.contents a')].map(link => ({
  link, section: document.querySelector(link.hash),
}))
const work = document.querySelector('#selected-work')
if (work) {
  sections.push({ link: document.querySelector('[data-nav=index]'), section: document.querySelector('.intro') })
  sections.push({ link: document.querySelector('[data-nav=work]'), section: work })
}
let active
function highlight() {
  let current = sections[0]
  for (const entry of sections) {
    if (entry.section.getBoundingClientRect().top <= Math.min(innerHeight * .32, 230)) current = entry
  }
  if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = sections.at(-1)
  if (current === active) return
  for (const item of sections) item.link.removeAttribute('aria-current')
  current.link.setAttribute('aria-current', 'location')
  active = current
}
if (sections.length) {
  highlight()
  window.addEventListener('scroll', highlight, {passive:true})
  window.addEventListener('resize', highlight)
  window.addEventListener('pageshow', highlight)
}

// Keep the original layout in CSS. Moving a print changes only its local offset.
const gallery = document.querySelector('.snapshots')
const photos = [...document.querySelectorAll('.snapshots a')]
if (gallery) {
  const reset = document.querySelector('.reset-photos')
  const offsets = new Map()
  let layer = 3
  let drag
  let dragged = false
  function move(photo, x, y) {
    const bound = (n, start, size, available) => Math.max(6 - start, Math.min(n, available - size - start - 6))
    const dx = bound(x, photo.offsetLeft, photo.offsetWidth, gallery.clientWidth)
    const dy = bound(y, photo.offsetTop, photo.offsetHeight, gallery.clientHeight)
    offsets.set(photo, {dx, dy})
    photo.style.setProperty('--dx', dx + 'px')
    photo.style.setProperty('--dy', dy + 'px')
    reset.hidden = false
  }
  function restore() {
    if (drag) drag.photo.classList.remove('dragging')
    drag = null
    for (const photo of photos) {
      for (const name of ['--dx', '--dy', '--layer']) photo.style.removeProperty(name)
    }
    offsets.clear()
    layer = 3
    reset.hidden = true
  }
  reset.addEventListener('click', restore)
  new ResizeObserver(restore).observe(gallery)
  gallery.addEventListener('pointerdown', e => {
    const photo = e.target.closest('a')
    if (!photo || e.button !== 0 || !e.isPrimary || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    dragged = false
    const {dx, dy} = offsets.get(photo) || {dx:0, dy:0}
    drag = {photo, id:e.pointerId, x:e.clientX, y:e.clientY, dx, dy}
    photo.setPointerCapture(e.pointerId)
  })
  gallery.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return
    const x = e.clientX - drag.x
    const y = e.clientY - drag.y
    if (!dragged) {
      if (Math.hypot(x, y) < 6) return
      dragged = true
      drag.photo.classList.add('dragging')
      drag.photo.style.setProperty('--layer', ++layer)
    }
    move(drag.photo, drag.dx + x, drag.dy + y)
  })
  gallery.addEventListener('lostpointercapture', e => {
    if (drag?.id !== e.pointerId) return
    drag.photo.classList.remove('dragging')
    drag = null
  })
  gallery.addEventListener('click', e => {
    if (dragged && e.detail) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, true)
  gallery.addEventListener('keydown', e => {
    const photo = e.target.closest('a')
    const directions = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}
    if (!photo || !directions[e.key] || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    const [x, y] = directions[e.key]
    const {dx, dy} = offsets.get(photo) || {dx:0, dy:0}
    photo.style.setProperty('--layer', ++layer)
    move(photo, dx + x * 12, dy + y * 12)
  })
}

// Accessible image links work without JavaScript. Enhance them with a native dialog.
const art = document.querySelectorAll('a[href$=".webp"]')
if (art.length && 'HTMLDialogElement' in window) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-label', photos.length ? 'Travel photographs' : 'Enlarged research artifact')
  dialog.innerHTML = '<div class="viewer-controls"><p></p><button type="button" class="zoom">Zoom in +</button><button type="button" autofocus class="close">Close ×</button></div><div class="viewer-frame" tabindex="0"><img alt=""></div>'
  document.body.append(dialog)
  const frame = dialog.querySelector('.viewer-frame')
  const image = frame.querySelector('img')
  const zoom = dialog.querySelector('.zoom')
  const setZoom = large => {
    frame.classList.toggle('enlarged', large)
    zoom.textContent = large ? 'Fit to view −' : 'Zoom in +'
    frame.scrollTo(0,0)
  }
  const caption = dialog.querySelector('p')
  let currentPhoto = 0
  function displayImage(link) {
    const small = link.querySelector('img')
    image.src = link.href
    image.alt = small.alt
    image.style.setProperty('--full', (small.naturalWidth || Number(small.getAttribute('width')) || 1200) + 'px')
    caption.textContent = photos.length ? (currentPhoto + 1) + ' / ' + photos.length : image.alt
    setZoom(false)
  }
  if (photos.length) {
    dialog.classList.add('photo-viewer')
    caption.setAttribute('aria-live', 'polite')
    function step(delta) {
      currentPhoto = (currentPhoto + delta + photos.length) % photos.length
      displayImage(photos[currentPhoto])
    }
    for (const [label, arrow, delta] of [['Previous photo','←',-1],['Next photo','→',1]]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = arrow
      button.setAttribute('aria-label', label)
      button.onclick = () => step(delta)
      zoom.before(button)
    }
    dialog.addEventListener('keydown', event => {
      if (frame.classList.contains('enlarged')) return
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    })
    let start
    frame.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !frame.classList.contains('enlarged') ? e.touches[0] : null
    }, {passive:true})
    frame.addEventListener('touchend', e => {
      if (!start) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.4)) step(dx < 0 ? 1 : -1)
      start = null
    }, {passive:true})
  }
  for (const link of art) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      currentPhoto = photos.indexOf(link)
      displayImage(link)
      dialog.showModal()
    })
  }
  zoom.onclick = image.onclick = () => setZoom(!frame.classList.contains('enlarged'))
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
}
