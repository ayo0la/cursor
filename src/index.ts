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

export function createCursor(options: CursorOptions = {}): CursorInstance {
  if (typeof window === 'undefined') return { destroy() {} }

  const {
    size = 8,
    hoverScale = 5,
    hoverSize,
    color = '#ffffff',
    hoverColor = color,
    clickScale = 0.8,
    clickColor = color,
    easing = 0.12,
    blendMode = 'normal',
    hoverTargets = 'a, button, [role="button"]',
    zIndex = 9999,
  } = options

  const resolvedHoverSize = hoverSize != null ? hoverSize : size * hoverScale

  // Reuse existing style tag if already injected (handles multiple createCursor() calls)
  let style = document.head.querySelector<HTMLStyleElement>('style[data-ayo-cursor]')
  if (!style) {
    style = document.createElement('style')
    style.setAttribute('data-ayo-cursor', '')
    document.head.appendChild(style)
  }
  style.textContent = `
    .ayo-cursor {
      position: fixed;
      top: 0;
      left: 0;
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      background-color: ${color};
      pointer-events: none;
      transform: translate(-50%, -50%);
      mix-blend-mode: ${blendMode};
      z-index: ${zIndex};
      transition: width 0.2s ease, height 0.2s ease, background-color 0.15s ease, transform 0.1s ease;
      will-change: left, top;
    }
    .ayo-cursor--hover {
      width: ${resolvedHoverSize}px;
      height: ${resolvedHoverSize}px;
      background-color: ${hoverColor};
    }
    .ayo-cursor--clicking {
      transform: translate(-50%, -50%) scale(${clickScale});
      background-color: ${clickColor};
    }
  `

  const el = document.createElement('div')
  el.className = 'ayo-cursor'
  document.body.appendChild(el)

  let mouseX = -100
  let mouseY = -100
  let currentX = -100
  let currentY = -100
  let rafId: number

  const onMouseMove = (e: MouseEvent) => {
    mouseX = e.clientX
    mouseY = e.clientY
  }
  window.addEventListener('mousemove', onMouseMove)

  function loop() {
    currentX += (mouseX - currentX) * easing
    currentY += (mouseY - currentY) * easing
    el.style.left = `${currentX}px`
    el.style.top = `${currentY}px`
    rafId = requestAnimationFrame(loop)
  }
  rafId = requestAnimationFrame(loop)

  const hoverEls = Array.from(document.querySelectorAll(hoverTargets))
  const onEnter = () => el.classList.add('ayo-cursor--hover')
  const onLeave = () => el.classList.remove('ayo-cursor--hover')
  hoverEls.forEach(node => {
    node.addEventListener('mouseenter', onEnter)
    node.addEventListener('mouseleave', onLeave)
  })

  let clickTimeout: ReturnType<typeof setTimeout>
  const onMouseDown = () => {
    el.classList.add('ayo-cursor--clicking')
    clearTimeout(clickTimeout)
    clickTimeout = setTimeout(() => el.classList.remove('ayo-cursor--clicking'), 100)
  }
  window.addEventListener('mousedown', onMouseDown)

  return {
    destroy() {
      cancelAnimationFrame(rafId)
      clearTimeout(clickTimeout)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      hoverEls.forEach(node => {
        node.removeEventListener('mouseenter', onEnter)
        node.removeEventListener('mouseleave', onLeave)
      })
      if (el.parentNode) el.remove()
      if (style.parentNode) style.remove()
    },
  }
}
