import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, PawPrint } from 'lucide-react'

const ALL_SLIDES = [
  {
    // New Year 2027 offer: shows first, and hides itself after mid-January (see `until`)
    until: '2027-01-16T00:00:00+05:30',
    eyebrow: 'New Year 2027', title: ['Happy', 'New Year', '2027'], sub: 'Start the year healthy: food, medicines and care for every animal you love.',
    cta: 'Shop New Year deals', ctaShort: 'Shop deals', to: '/offers', price: 'Free delivery over ₹999 (up to 5 kg)', priceShort: 'Free delivery ₹999+', sticker: ['Up to', '20%', 'OFF'],
    theme: { bg: 'bg-gradient-to-br from-[#0b1d3a] via-[#132f5c] to-[#0a1830]', text: 'text-white', sub: 'text-white/80', hi: 'text-[#ffd36b]', arch: 'bg-[#d9a441]', ring: 'border-[#ffd36b]/35', chip: 'bg-white/10 text-white ring-[#ffd36b]/30', sticker: 'bg-[#ffd36b] text-[#0b1d3a]', blob: 'bg-[#1f4a8a]' },
    img: 'https://images.unsplash.com/photo-1610632215073-0914404ff012?auto=format&fit=crop&w=1000&q=70',
    imgPos: 'center 40%',
    imgAlt: 'Shiba Inu dog wrapped in warm fairy lights for the New Year',
    // Several animals in gold frames instead of one photo (see HeroCollage)
    collage: [
      { img: 'https://images.unsplash.com/photo-1610632215073-0914404ff012?auto=format&fit=crop&w=700&h=900&q=72', pos: 'center 40%', alt: 'Dog wrapped in warm fairy lights', shape: 'arch',
        cls: 'left-[16%] w-[68%] h-[70%] sm:left-[26%] sm:w-[46%] sm:h-[86%] bottom-0' },
      { img: 'https://images.unsplash.com/photo-1536589961747-e239b2abbec2?auto=format&fit=crop&w=400&h=400&q=72', alt: 'Orange and white cat', shape: 'circle', r: '-6deg', d: '0s',
        cls: 'left-0 top-[34%] w-[36%] sm:left-0 sm:top-[25%] sm:w-[27%]' },
      { img: 'https://images.unsplash.com/photo-1504579264001-833438f93df2?auto=format&fit=crop&w=400&h=400&q=72', alt: 'Blue and yellow macaw parrot', shape: 'circle', r: '8deg', d: '-1.2s',
        cls: 'right-0 top-[6%] w-[36%] sm:right-[4%] sm:top-[8%] sm:w-[23%]' },
      { img: 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=400&h=400&q=72', alt: 'Cow looking into the camera', shape: 'blob', r: '-4deg', d: '-2.1s',
        cls: 'hidden sm:block sm:left-[9%] sm:bottom-[4%] sm:w-[21%]' },
      { img: 'https://images.unsplash.com/photo-1591382386627-349b692688ff?auto=format&fit=crop&w=400&h=400&q=72', alt: 'Lop-eared rabbit', shape: 'circle', r: '5deg', d: '-3s',
        cls: 'right-0 bottom-[5%] w-[36%] sm:right-0 sm:bottom-[6%] sm:w-[25%]' },
    ],
  },
  {
    eyebrow: 'Everyday nutrition', title: ['Food they’ll', 'wag', 'for.'], sub: 'Vet-approved meals made with real meat, first.',
    cta: 'Shop dry food', to: '/category/dry-food', price: 'From ₹236', sticker: ['Up to', '20%', 'OFF'],
    theme: { bg: 'bg-pine-800', text: 'text-white', sub: 'text-white/75', hi: 'text-brand-400', arch: 'bg-brand-400', ring: 'border-white/25', chip: 'bg-white/10 text-white ring-white/20', sticker: 'bg-brand-400 text-ink-900', blob: 'bg-pine-600' },
    img: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1000&q=70',
  },
  {
    eyebrow: 'Cows, buffaloes & goats', title: ['Healthy herd,', 'more', 'milk.'], sub: 'Vet medicines, mineral mixture, feed and farm supplies for dairy animals.',
    cta: 'Shop farm supplies', ctaShort: 'Farm supplies', to: '/dairy-farm-supplies', price: 'Farms get 20% off wholesale', priceShort: '20% off for farms', sticker: ['Wholesale', '20% OFF', 'for farms'],
    theme: { bg: 'bg-gradient-to-br from-[#f4ead6] via-[#f8f1e4] to-[#e6f0dc]', text: 'text-ink-900', sub: 'text-ink-700', hi: 'text-pine-600', arch: 'bg-pine-800', ring: 'border-pine-400/40', chip: 'bg-white text-pine-800 ring-ink-200', sticker: 'bg-brand-500 text-white', blob: 'bg-[#e8dcc0]' },
    img: 'https://images.unsplash.com/photo-1788783305171-1e71dd9a4d8a?auto=format&fit=crop&w=1000&h=740&q=72',
    imgAlt: 'Brown Indian cow grazing in green grass with an egret',
  },
  {
    eyebrow: 'For your fur baby', title: ['Love your', 'baby?', 'So do we.'], sub: 'The best for their health, made with love.',
    cta: 'Shop baby’s health', ctaShort: 'Shop health', to: '/category/health', price: 'Vet-approved care', sticker: ['Made with', 'LOVE', 'for babies'],
    theme: { bg: 'bg-gradient-to-br from-[#dff0fb] via-[#eef6fc] to-[#fff1e2]', text: 'text-ink-900', sub: 'text-ink-700', hi: 'text-brand-600', arch: 'bg-pine-800', ring: 'border-brand-300', chip: 'bg-white text-pine-800 ring-brand-200', sticker: 'bg-pine-800 text-white', blob: 'bg-brand-100' },
    img: 'https://images.unsplash.com/photo-1617895153857-82fe79adfcd4?auto=format&fit=crop&crop=faces,center&w=1000&q=75',
    imgAlt: 'Siberian husky puppy with bright blue eyes',
  },
  {
    eyebrow: 'Treats & rewards', title: ['Good pups', 'deserve', 'more.'], sub: 'Tasty, healthy and tail-wag approved treats.',
    cta: 'Shop treats', to: '/category/treats', price: 'From ₹99', sticker: ['First', '12% OFF', 'order'],
    theme: { bg: 'bg-brand-500', text: 'text-white', sub: 'text-white/85', hi: 'text-ink-900', arch: 'bg-brand-200', ring: 'border-white/35', chip: 'bg-white/15 text-white ring-white/25', sticker: 'bg-ink-900 text-white', blob: 'bg-brand-400' },
    img: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1000&q=70',
  },
  {
    eyebrow: 'Birds, poultry & horses', title: ['Every animal,', 'well', 'cared for.'], sub: 'Food, supplements and medicines for parrots, poultry, horses and more.',
    cta: 'Request any product', ctaShort: 'Request it', to: '/request-medicine', price: 'Not listed? We source it', priceShort: 'We source it', sticker: ['Birds', 'HORSES', '& more'],
    theme: { bg: 'bg-pine-800', text: 'text-white', sub: 'text-white/75', hi: 'text-brand-400', arch: 'bg-brand-400', ring: 'border-white/25', chip: 'bg-white/10 text-white ring-white/20', sticker: 'bg-brand-400 text-ink-900', blob: 'bg-pine-600' },
    img: 'https://images.unsplash.com/photo-1710014336765-e496227eea4c?auto=format&fit=crop&w=1000&h=740&q=72',
    imgAlt: 'Brown horse standing in a misty green field',
  },
  {
    eyebrow: 'Cats, dogs & every animal', title: ['Care for', 'every', 'paw.'], sub: 'Medicines & food for cats, dogs and every animal.',
    cta: 'Shop health', to: '/category/health', price: 'Or request any medicine →', priceShort: 'Or request any →', sticker: ['Send a', 'PHOTO', 'we source it'],
    theme: { bg: 'bg-gradient-to-br from-[#e4f4ec] via-[#f1f8f2] to-[#fff3e3]', text: 'text-ink-900', sub: 'text-ink-700', hi: 'text-pine-600', arch: 'bg-[#cfe9dc]', ring: 'border-pine-400/40', chip: 'bg-white text-ink-900 ring-ink-200', sticker: 'bg-pine-600 text-white', blob: 'bg-brand-100' },
    img: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&crop=faces,center&w=1000&q=72',
    imgAlt: 'Tabby cat looking up',
  },
]

// Seasonal slides carry an `until` date and drop out on their own after it
const SLIDES = ALL_SLIDES.filter((s) => !s.until || Date.now() < Date.parse(s.until))

const DURATION = 5.5 // seconds per slide

// Unsplash can resize on the fly: offer a few widths so phones get a small file
const heroSrcSet = (url) => (/images\.unsplash\.com/.test(url) ? [400, 700, 1000].map((w) => `${url.replace(/([?&])w=\d+/, `$1w=${w}`)} ${w}w`).join(', ') : undefined)

export default function HeroCarousel() {
  const [slide, setSlide] = useState(0)
  // The first slide shows without its entrance animation, so the banner is visible at once
  // (faster first paint and a measurable Largest Contentful Paint). Later slides animate.
  const [leftFirst, setLeftFirst] = useState(false)
  useEffect(() => { if (slide !== 0) setLeftFirst(true) }, [slide])
  const [cycle, setCycle] = useState(0)   // bumps to restart the autoplay timer
  const [hover, setHover] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [drag, setDrag] = useState(0)
  const g = useRef({ id: null, x: 0, y: 0, t: 0, axis: null, dx: 0 })
  const lastManual = useRef(0)
  const moved = useRef(false)
  const n = SLIDES.length

  // Any manual change restarts the timer so autoplay never fires mid-gesture
  const go = (i, manual = true) => {
    setSlide(((i % n) + n) % n)
    if (manual) { lastManual.current = Date.now(); setCycle((c) => c + 1) }
  }
  const onAuto = () => {
    if (dragging || Date.now() - lastManual.current < 800) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    go(slide + 1, false)
  }

  // Swipe: lock to an axis after 8px so vertical page scrolling is never hijacked
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    g.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), axis: null, dx: 0 }
    moved.current = false
  }
  const move = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!s.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (s.axis === 'x') { setDragging(true); e.currentTarget.setPointerCapture?.(e.pointerId) }
    }
    if (s.axis !== 'x') return
    s.dx = dx
    moved.current = true
    setDrag(dx)
  }
  const up = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    if (s.axis === 'x') {
      const w = e.currentTarget.clientWidth || 1
      const v = s.dx / Math.max(1, performance.now() - s.t) // px per ms
      if (s.dx < -w * 0.18 || v < -0.45) go(slide + 1)
      else if (s.dx > w * 0.18 || v > 0.45) go(slide - 1)
      else { lastManual.current = Date.now(); setCycle((c) => c + 1) } // snap back, restart timer
    }
    g.current = { id: null, x: 0, y: 0, t: 0, axis: null, dx: 0 }
    setDrag(0)
    setDragging(false)
  }

  const paused = hover || dragging

  return (
    <section className={`relative overflow-hidden pt-3 sm:pt-5 ${paused ? 'hero-paused' : ''} ${leftFirst ? '' : 'hero-first'}`}
      aria-roledescription="carousel" aria-label="Featured offers"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}>
      <div className="container-x">
        <div
          className="flex gap-3 sm:gap-5 touch-pan-y select-none [--w:100%] [--g:.75rem] sm:[--g:1.25rem]"
          style={{
            // One full-width slide at a time on every screen size
            transform: `translateX(calc(${-slide} * (var(--w) + var(--g)) + ${drag}px))`,
            transition: dragging ? 'none' : 'transform .55s cubic-bezier(.22,1,.36,1)',
          }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false } }}>
          {SLIDES.map((s, i) => {
            const t = s.theme
            const active = i === slide
            return (
              <div key={i} aria-hidden={!active} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}
                className={`hero-slide ${active ? 'is-active' : ''} relative shrink-0 basis-[var(--w)] overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] ${t.bg} ${t.text}
                  h-[280px] min-[400px]:h-[300px] sm:h-[400px] lg:h-[460px] transition-[opacity,transform] duration-500 ${active ? 'opacity-100' : 'opacity-0 scale-[.97]'}`}>
                {/* Decorations */}
                <span aria-hidden="true" className={`absolute -left-16 -bottom-24 w-64 h-64 rounded-full ${t.blob} opacity-60`} />
                {!s.collage && <span aria-hidden="true" className={`absolute left-[44%] top-8 w-24 h-24 rounded-full border-2 border-dashed ${t.ring} animate-spin-slow hidden sm:block`} />}
                {!s.collage && <PawPrint aria-hidden="true" className="absolute left-[38%] bottom-10 opacity-15 rotate-[-20deg] hidden sm:block" size={54} />}
                {!s.collage && <PawPrint aria-hidden="true" className="absolute right-5 top-5 opacity-15 rotate-12 sm:hidden" size={34} />}

                {s.collage ? <HeroCollage s={s} first={i === 0} /> : (
                <div className="absolute right-0 bottom-0 w-[46%] h-[78%] sm:w-[48%] sm:h-[92%] sm:right-[4%]">
                  <div className={`absolute inset-0 rounded-t-full ${t.arch}`} />
                  <div className="absolute inset-[6px] bottom-0 rounded-t-full overflow-hidden">
                    {/* First slide is usually the page's largest element (LCP): load it first,
                        and phone-sized on phones */}
                    <img src={s.img} srcSet={heroSrcSet(s.img)} sizes="(max-width: 640px) 46vw, 40vw" alt={s.imgAlt || `${s.cta} at AnimalVeda`} draggable="false"
                      loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} decoding={i === 0 ? 'sync' : 'async'}
                      width={800} height={800} className="hero-img w-full h-full object-cover" style={s.imgPos ? { objectPosition: s.imgPos } : undefined} />
                  </div>
                  {/* Sticker */}
                  <div style={{ '--r': '-10deg' }}
                    className={`reveal reveal-4 animate-float absolute right-1 -top-6 sm:right-auto sm:-right-4 sm:top-[10%] w-[74px] h-[74px] sm:w-28 sm:h-28 rounded-full grid place-items-center text-center leading-none shadow-xl ring-4 ring-white/30 ${t.sticker}`}>
                    <div>
                      <p className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider opacity-85">{s.sticker[0]}</p>
                      <p className="font-display font-bold text-sm sm:text-2xl my-0.5">{s.sticker[1]}</p>
                      <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide opacity-85">{s.sticker[2]}</p>
                    </div>
                  </div>
                </div>
                )}

                {/* Copy */}
                <div className={`relative h-full flex flex-col p-5 sm:p-10 lg:p-14 sm:justify-center ${s.collage ? 'max-w-[62%] sm:max-w-[54%]' : 'max-w-[60%] sm:max-w-[54%]'}`}>
                  <span className={`reveal reveal-1 w-fit whitespace-nowrap inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[.14em] px-3 py-1.5 rounded-full ring-1 ${t.chip}`}>
                    <PawPrint size={12} /> {s.eyebrow}
                  </span>
                  <h2 className="reveal reveal-2 font-display font-semibold leading-[.98] mt-3 sm:mt-5 text-[1.75rem] min-[400px]:text-[2rem] sm:text-6xl lg:text-7xl tracking-tight">
                    {s.title[0]}<br />
                    <span className={`italic ${t.hi}`}>{s.title[1]}</span> {s.title[2]}
                  </h2>
                  <p className={`reveal reveal-3 mt-3 text-sm sm:text-lg max-w-[15rem] sm:max-w-sm hidden ${s.collage ? 'lg:block' : 'sm:block'} ${t.sub}`}>{s.sub}</p>
                  <div className={`reveal reveal-4 mt-auto sm:mt-7 flex flex-col gap-1.5 sm:gap-4 w-fit ${s.collage ? 'items-start lg:flex-row lg:items-center' : 'sm:flex-row sm:items-center'}`}>
                    <Link to={s.to} tabIndex={active ? 0 : -1} draggable="false"
                      className="group inline-flex items-center gap-2 whitespace-nowrap bg-white text-ink-900 font-extrabold text-sm sm:text-base pl-5 pr-2 py-2 rounded-full shadow-lg hover:shadow-xl active:scale-95 transition">
                      {s.ctaShort ? <><span className="sm:hidden">{s.ctaShort}</span><span className="hidden sm:inline">{s.cta}</span></> : s.cta}
                      <span className="grid place-items-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-brand-500 text-white group-hover:translate-x-1 transition"><ArrowRight size={17} /></span>
                    </Link>
                    <span className={`text-xs sm:text-sm font-bold ${t.sub} ${s.collage ? 'lg:whitespace-nowrap' : ''}`}>{s.priceShort ? <><span className="sm:hidden">{s.priceShort}</span><span className="hidden sm:inline">{s.price}</span></> : s.price}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 mt-3 sm:mt-4">
          <div className="flex-1 flex gap-1.5 sm:max-w-sm">
            {SLIDES.map((_, i) => (
              <button key={i} onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === slide}
                className="relative h-1.5 flex-1 rounded-full bg-ink-200 overflow-hidden before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']">
                {i < slide && <span className="absolute inset-0 bg-brand-500" />}
                {i === slide && (
                  <span key={`${slide}-${cycle}`} className="hero-progress absolute inset-0 bg-brand-500"
                    style={{ '--dur': `${DURATION}s` }} onAnimationEnd={onAuto} />
                )}
              </button>
            ))}
          </div>
          <div className="hidden sm:flex gap-2 ml-auto">
            <button onClick={() => go(slide - 1)} aria-label="Previous slide"
              className="w-10 h-10 grid place-items-center rounded-full bg-white ring-1 ring-ink-200 hover:ring-brand-400 hover:text-brand-600 active:scale-90 transition"><ChevronLeft size={20} /></button>
            <button onClick={() => go(slide + 1)} aria-label="Next slide"
              className="w-10 h-10 grid place-items-center rounded-full bg-ink-900 text-white hover:bg-brand-500 active:scale-90 transition"><ChevronRight size={20} /></button>
          </div>
        </div>

        {/* Trust strip */}
        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar -mx-[1.1rem] px-[1.1rem] lg:hidden">
          {[['🚚', 'Free delivery ₹999+ (≤5 kg)'], ['💵', 'COD available'], ['✅', 'Vet approved'], ['↩️', '7-day returns']].map(([e, l]) => (
            <span key={l} className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-700 bg-white ring-1 ring-ink-100 rounded-full px-3 py-1.5">{e} {l}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

// New Year banner art: several animals in gold frames with sparkles and a string of lights.
// Sizes are percentages of the box, so the same layout scales down to phones.
const FRAME = {
  arch: 'rounded-t-full',
  circle: 'rounded-full aspect-square',
  blob: 'rounded-[44%_56%_52%_48%/52%_44%_56%_48%] aspect-square',
}
function Sparkle({ className, style }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`absolute text-[#ffd36b] hero-twinkle ${className}`} style={style}>
      <path fill="currentColor" d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z" />
    </svg>
  )
}
function HeroCollage({ s, first }) {
  const t = s.theme
  const bulbs = [8, 20, 32, 44, 56, 68, 80, 92]
  return (
    <div className="absolute right-0 bottom-0 w-[44%] h-[86%] sm:right-[3%] sm:w-[47%] sm:h-[94%]">
      {/* Warm glow behind the animals */}
      <span aria-hidden="true" className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[90%] h-[70%] rounded-full bg-[#ffd36b]/20 blur-3xl" />
      {/* String of lights across the top */}
      <svg aria-hidden="true" viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute left-0 top-0 w-full h-[14%] overflow-visible hidden sm:block">
        <path d="M0 2 Q50 22 100 2" fill="none" stroke="#ffd36b" strokeOpacity=".45" strokeWidth=".5" vectorEffect="non-scaling-stroke" />
        {bulbs.map((x, k) => {
          const y = 2 + 20 * (x / 100) * (1 - x / 100) * 1.8
          return <circle key={x} cx={x} cy={y} r="1.3" className="hero-bulb" style={{ animationDelay: `${-k * 0.35}s` }} fill={k % 2 ? '#ffd36b' : '#fff4d1'} />
        })}
      </svg>
      {s.collage.map((f, k) => (
        <div key={k} className={`absolute ${f.cls} ${f.shape === 'arch' ? '' : 'animate-float z-10'}`}
          style={f.shape === 'arch' ? undefined : { '--r': f.r, animationDelay: f.d, animationDuration: `${4.5 + k * 0.4}s` }}>
          <div className={`relative w-full h-full p-[3px] sm:p-1 bg-gradient-to-br from-[#fff1c2] via-[#e0a93f] to-[#a86d1c] shadow-[0_14px_34px_-10px_rgba(0,0,0,.6),0_0_26px_-6px_rgba(255,211,107,.55)] ${FRAME[f.shape]}`}>
            <div className={`relative w-full h-full overflow-hidden bg-[#132f5c] ${FRAME[f.shape]}`}>
              <img src={f.img} alt={f.alt} draggable="false" width={f.shape === 'arch' ? 700 : 400} height={f.shape === 'arch' ? 900 : 400}
                loading={first ? 'eager' : 'lazy'} fetchPriority={first && f.shape === 'arch' ? 'high' : 'auto'} decoding="async"
                className={`w-full h-full object-cover saturate-[1.12] contrast-[1.05] ${f.shape === 'arch' ? 'hero-img' : ''}`} style={f.pos ? { objectPosition: f.pos } : undefined} />
              {/* Colour grade: warm gold light from the top, deep blue at the bottom edge */}
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#ffd36b]/25 via-transparent to-[#0b1d3a]/55 mix-blend-soft-light" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0b1d3a]/35 via-transparent to-transparent" />
              {/* Glossy highlight */}
              <span aria-hidden="true" className="absolute -left-1/4 -top-1/3 w-3/4 h-2/3 rounded-full bg-white/15 blur-xl" />
            </div>
          </div>
        </div>
      ))}
      <Sparkle className="w-4 sm:w-6 left-[44%] top-[2%] sm:top-[4%]" />
      <Sparkle className="w-3 sm:w-4 left-[6%] top-[12%]" style={{ animationDelay: '-.8s' }} />
      <Sparkle className="w-3 sm:w-5 right-[30%] bottom-[30%] z-20" style={{ animationDelay: '-1.6s' }} />
      <Sparkle className="w-2.5 sm:w-4 left-[36%] bottom-[16%] z-20" style={{ animationDelay: '-2.2s' }} />
      <Sparkle className="w-3 right-[2%] top-[44%] hidden sm:block" style={{ animationDelay: '-1.1s' }} />
      {/* Offer sticker */}
      <div style={{ '--r': '-10deg' }}
        className={`reveal reveal-4 animate-float absolute z-20 left-[-4%] top-[2%] sm:left-[20%] sm:top-[2%] w-[56px] h-[56px] sm:w-24 sm:h-24 rounded-full grid place-items-center text-center leading-none shadow-xl ring-4 ring-white/30 ${t.sticker}`}>
        <div>
          <p className="text-[7px] sm:text-[10px] font-bold uppercase tracking-wider opacity-85">{s.sticker[0]}</p>
          <p className="font-display font-bold text-[13px] sm:text-xl my-0.5">{s.sticker[1]}</p>
          <p className="text-[7px] sm:text-[10px] font-bold uppercase tracking-wide opacity-85">{s.sticker[2]}</p>
        </div>
      </div>
    </div>
  )
}
