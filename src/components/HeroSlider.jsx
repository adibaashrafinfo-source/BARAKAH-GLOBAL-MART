import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const EVERY = 5000   // ms between slides

/**
 * Cross-fading image slider for the home hero. Changes every 5 seconds, pauses while the pointer or focus is
 * on it or the tab is hidden, and never auto-plays for people who asked for reduced motion.
 * `phoneFirst` is an optional smaller image for the first slide on phones. `children` sit above the images.
 */
export default function HeroSlider({ images, overlays = [], phoneFirst, arrows = true, dots = true, label, className = '', children }) {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const n = images.length
  const touch = useRef(null)
  const go = useCallback((d) => setI((x) => (x + d + n) % n), [n])
  useEffect(() => { if (i >= n) setI(0) }, [n, i])
  useEffect(() => {
    if (n < 2 || hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => { if (!document.hidden) go(1) }, EVERY)
    return () => clearInterval(t)
  }, [n, hold, go, i])   // `i` restarts the 5 s clock after a manual change

  return (
    <div
      role="group" aria-roledescription="carousel" aria-label={label}
      className={`relative isolate overflow-hidden rounded-[var(--radius-lg)] bg-surface-3 ${className}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)} onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { if (touch.current == null || n < 2) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}
    >
      {images.map((src, k) => (
        <picture key={src + k} aria-hidden={k !== i}>
          {k === 0 && phoneFirst && <source media="(max-width: 767px)" srcSet={phoneFirst} />}
          <img src={src} alt="" width="1600" height="900" loading={k === 0 ? 'eager' : 'lazy'} fetchpriority={k === 0 ? 'high' : undefined} decoding="async"
            className={`absolute inset-0 -z-10 size-full object-cover transition-opacity duration-700 ease-out ${k === i ? 'opacity-100' : 'opacity-0'}`} />
        </picture>
      ))}
      {overlays.map((node, k) => node && (
        <div key={k} aria-hidden={k !== i} inert={k !== i ? '' : undefined} className={`absolute inset-0 transition-[opacity,visibility] duration-700 ${k === i ? 'slide-on visible opacity-100' : 'slide-off invisible opacity-0'}`}>{node}</div>
      ))}
      {children}
      {arrows && n > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="আগের ছবি" className="absolute left-0 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-r-md bg-white/90 text-brand-950 shadow transition hover:bg-white"><ChevronLeft className="size-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label="পরের ছবি" className="absolute right-0 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-l-md bg-white/90 text-brand-950 shadow transition hover:bg-white"><ChevronRight className="size-5" /></button>
        </>
      )}
      {dots && n > 1 && (
        <div className="absolute bottom-3 left-4 z-10 flex gap-1.5">
          {images.map((_, k) => (
            <button key={k} type="button" onClick={() => setI(k)} aria-label={`ছবি ${k + 1}`} aria-current={k === i} className="flex size-5 items-center justify-center">
              <span className={`block h-2 rounded-full transition-all ${k === i ? 'w-5 bg-white' : 'w-2 bg-white/55'}`} />
            </button>
          ))}
        </div>
      )}
      <span className="sr-only" aria-live={hold ? 'polite' : 'off'}>{n > 1 ? `ছবি ${i + 1} / ${n}` : ''}</span>
    </div>
  )
}
