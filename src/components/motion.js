// Scroll motion: one IntersectionObserver for every [data-reveal] element on the page.
//   data-reveal           fade + small rise
//   data-reveal="stagger" children rise one after another
//   data-reveal="image"   frame opens outward, image settles from a slight zoom
//   data-reveal="bar"     draws left to right (texture spectrum)
// Hidden states only apply under html.motion-ok, which index.html sets when the browser
// supports IntersectionObserver and the user has not asked for reduced motion.
import { useEffect, useState } from 'react'

export const reducedMotion = () => typeof window === 'undefined' || !document.documentElement.classList.contains('motion-ok')

export function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const show = (el) => {
      if (el.dataset.reveal === 'stagger') [...el.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8)))
      el.classList.add('is-in')
      setTimeout(() => el.classList.add('is-done'), 2200)
    }
    if (reducedMotion()) return
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 })
    const scan = () => root.querySelectorAll('[data-reveal]:not([data-seen])').forEach((el) => { el.dataset.seen = ''; io.observe(el) })
    scan()
    let queued = false
    const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; scan() }) } })
    mo.observe(root, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [rootRef])
}

// Hero parallax: image drifts at 30% of scroll speed, copy eases up and softens. Transform/opacity only.
export function useHeroParallax(sectionRef, imgRef, copyRef) {
  useEffect(() => {
    if (reducedMotion()) return
    let raf = 0
    const update = () => {
      raf = 0
      const s = sectionRef.current, img = imgRef.current, copy = copyRef.current
      if (!s || !img || !copy) return
      const h = s.offsetHeight, y = Math.min(window.scrollY, h)
      img.style.transform = `translate3d(0, ${(y * 0.3).toFixed(1)}px, 0) scale(1.06)`
      copy.style.transform = `translate3d(0, ${(y * 0.12).toFixed(1)}px, 0)`
      copy.style.opacity = String(1 - (y / h) * 0.6)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [sectionRef, imgRef, copyRef])
}

export function useScrolled(px = 8) {
  const [s, set] = useState(false)
  useEffect(() => {
    const on = () => set(window.scrollY > px)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [px, set])
  return s
}
