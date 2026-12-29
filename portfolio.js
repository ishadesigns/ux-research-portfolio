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

// Accessible image links work without JavaScript. Enhance them with a native dialog.
const art = document.querySelectorAll('a[href$=".webp"]')
if (art.length && 'HTMLDialogElement' in window) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-label', 'Enlarged research artifact')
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
  for (const link of art) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      const small = link.querySelector('img')
      image.src = link.href
      image.alt = small.alt
      image.style.setProperty('--full', (small.naturalWidth || 1200) + 'px')
      dialog.querySelector('p').textContent = image.alt
      setZoom(false)
      dialog.showModal()
    })
  }
  zoom.onclick = image.onclick = () => setZoom(!frame.classList.contains('enlarged'))
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
}
