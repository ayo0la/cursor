export interface CursorOptions {
  size?: number
  hoverScale?: number
  hoverSize?: number
  color?: string
  hoverColor?: string
  clickScale?: number
  clickColor?: string
  easing?: number
  blendMode?: string
  hoverTargets?: string
  zIndex?: number
}

export interface CursorInstance {
  destroy(): void
}

const DEFAULT_EASING = 0.12
const STYLE_CSS = `
    .ayo-cursor {
      position: fixed;
      top: 0;
      left: 0;
      width: var(--ayo-size);
      height: var(--ayo-size);
      border-radius: 50%;
      background-color: var(--ayo-color);
      pointer-events: none;
      transform: translate(-50%, -50%);
      transform-origin: 0 0;
      mix-blend-mode: var(--ayo-blend);
      z-index: var(--ayo-z);
      transition: width 0.2s ease, height 0.2s ease, background-color 0.15s ease, scale 0.1s ease;
      will-change: translate;
    }
    .ayo-cursor--hover {
      width: var(--ayo-hover-size);
      height: var(--ayo-hover-size);
      background-color: var(--ayo-hover-color);
    }
    .ayo-cursor--clicking {
      scale: var(--ayo-click-scale);
      background-color: var(--ayo-click-color);
    }
    .ayo-cursor--reduced {
      transition: none;
    }
  `

function matches(query: string): boolean | undefined {
  if (typeof window.matchMedia !== 'function') return undefined
  return window.matchMedia(query).matches
}

export function createCursor(options: CursorOptions = {}): CursorInstance {
  if (typeof window === 'undefined') return { destroy() {} }

  // Touch and no-hover devices have no pointer to follow
  if (matches('(hover: hover) and (pointer: fine)') === false) return { destroy() {} }

  const {
    size = 8,
    hoverScale = 5,
    hoverSize,
    color = '#ffffff',
    hoverColor = color,
    clickScale = 0.8,
    clickColor = color,
    easing: rawEasing = DEFAULT_EASING,
    blendMode = 'normal',
    hoverTargets = 'a, button, [role="button"]',
    zIndex = 9999,
  } = options

  const reducedMotion = matches('(prefers-reduced-motion: reduce)') === true
  let easing = Number.isNaN(rawEasing) || rawEasing <= 0 ? DEFAULT_EASING : Math.min(rawEasing, 1)
  if (reducedMotion) easing = 1

  const resolvedHoverSize = hoverSize != null ? hoverSize : size * hoverScale

  // The stylesheet is shared, static and option-free. Ref-counted so the last instance removes it.
  let style = document.head.querySelector<HTMLStyleElement>('style[data-ayo-cursor]')
  if (!style) {
    style = document.createElement('style')
    style.setAttribute('data-ayo-cursor', '')
    style.dataset.ayoCursorRefs = '0'
    style.textContent = STYLE_CSS
    document.head.appendChild(style)
  }
  style.dataset.ayoCursorRefs = String(Number(style.dataset.ayoCursorRefs ?? '0') + 1)

  const el = document.createElement('div')
  el.className = reducedMotion ? 'ayo-cursor ayo-cursor--reduced' : 'ayo-cursor'
  el.style.setProperty('--ayo-size', `${size}px`)
  el.style.setProperty('--ayo-hover-size', `${resolvedHoverSize}px`)
  el.style.setProperty('--ayo-color', color)
  el.style.setProperty('--ayo-hover-color', hoverColor)
  el.style.setProperty('--ayo-click-color', clickColor)
  el.style.setProperty('--ayo-click-scale', String(clickScale))
  el.style.setProperty('--ayo-blend', blendMode)
  el.style.setProperty('--ayo-z', String(zIndex))
  document.body.appendChild(el)

  let mouseX = -100
  let mouseY = -100
  let currentX = -100
  let currentY = -100
  let rafId = 0
  let running = false
  let destroyed = false

  function loop() {
    currentX += (mouseX - currentX) * easing
    currentY += (mouseY - currentY) * easing
    const settled = Math.abs(mouseX - currentX) < 0.1 && Math.abs(mouseY - currentY) < 0.1
    if (settled) {
      currentX = mouseX
      currentY = mouseY
    }
    el.style.translate = `${currentX}px ${currentY}px`
    if (settled) {
      running = false
      return
    }
    rafId = requestAnimationFrame(loop)
  }

  function start() {
    if (running || destroyed) return
    running = true
    rafId = requestAnimationFrame(loop)
  }

  const onMouseMove = (e: MouseEvent) => {
    mouseX = e.clientX
    mouseY = e.clientY
    start()
  }
  window.addEventListener('mousemove', onMouseMove)

  const onOver = (e: MouseEvent) => {
    if ((e.target as Element | null)?.closest(hoverTargets)) {
      el.classList.add('ayo-cursor--hover')
    }
  }
  const onOut = (e: MouseEvent) => {
    if (!(e.target as Element | null)?.closest(hoverTargets)) return
    const to = e.relatedTarget
    if (to instanceof Element && to.closest(hoverTargets)) return
    el.classList.remove('ayo-cursor--hover')
  }
  document.addEventListener('mouseover', onOver)
  document.addEventListener('mouseout', onOut)

  let clickTimeout: ReturnType<typeof setTimeout>
  const onMouseDown = () => {
    el.classList.add('ayo-cursor--clicking')
    clearTimeout(clickTimeout)
    clickTimeout = setTimeout(() => el.classList.remove('ayo-cursor--clicking'), 100)
  }
  window.addEventListener('mousedown', onMouseDown)

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      running = false
      cancelAnimationFrame(rafId)
      clearTimeout(clickTimeout)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      if (el.parentNode) el.remove()
      const refs = Number(style.dataset.ayoCursorRefs ?? '1') - 1
      style.dataset.ayoCursorRefs = String(refs)
      if (refs <= 0 && style.parentNode) style.remove()
    },
  }
}
