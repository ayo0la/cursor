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

  return { destroy() {} }
}
