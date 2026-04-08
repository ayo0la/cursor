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

  // full implementation follows in later tasks
  return { destroy() {} }
}
