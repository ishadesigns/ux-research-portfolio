// Shared by the static case study and the Framer section.
function activateJourneys(root = document.body, signal = new AbortController().signal) {
  const carousel = root.querySelector('.journeys')
  const win = root.ownerDocument.defaultView || window
  if (!(carousel instanceof win.HTMLElement)) return
  const track = carousel.querySelector('.journey-track')
  const prev = carousel.querySelector('.journey-prev')
  const next = carousel.querySelector('.journey-next')
  const status = carousel.querySelector('.journey-status')
  if (!(track instanceof win.HTMLElement) || !prev || !next || !status) return
  const slides = Array.from(track.querySelectorAll('.journey'))
  const choices = Array.from(carousel.querySelectorAll('.journey-choices button'))
  const last = slides.length - 1
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)')
  let active = -1
  let target = 0

  // Measure snap positions from the live track, including its responsive gap.
  const stride = () => (track.scrollWidth - track.clientWidth) / last
  const sync = () => {
    const step = stride()
    const index = step ? Math.max(0, Math.min(last, Math.round(track.scrollLeft / step))) : 0
    if (index === active) return
    active = index
    target = index
    slides.forEach((slide, i) => {
      if (i !== index && slide.contains(root.ownerDocument.activeElement)) track.focus({preventScroll:true})
      slide.toggleAttribute('inert', i !== index)
      if (i === index) choices[i].setAttribute('aria-current', 'true')
      else choices[i].removeAttribute('aria-current')
    })
    prev.setAttribute('aria-disabled', String(index === 0))
    next.setAttribute('aria-disabled', String(index === last))
    status.textContent = String(index + 1).padStart(2,'0') + ' / ' + String(slides.length).padStart(2,'0')
  }
  function go(index = 0) {
    target = Math.max(0, Math.min(last, index))
    track.scrollTo({left:target * stride(), behavior:reduced.matches ? 'instant' : 'smooth'})
  }
  choices.forEach((button,i) => button.addEventListener('click', () => go(i), {signal}))
  prev.addEventListener('click', () => { if (active > 0) go(target - 1) }, {signal})
  next.addEventListener('click', () => { if (active < last) go(target + 1) }, {signal})
  carousel.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    switch (event.key) {
      case 'ArrowRight': go(target + 1); break
      case 'ArrowLeft': go(target - 1); break
      case 'Home': go(0); break
      case 'End': go(last); break
      default: return
    }
    event.preventDefault()
  }, {signal})
  track.addEventListener('scroll', sync, {passive:true, signal})
  sync()
}

activateJourneys()
