import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createCursor } from '../src/index'

describe('createCursor — SSR safety', () => {
  it('returns a no-op stub when window is undefined', () => {
    const win = (global as any).window
    delete (global as any).window
    const cursor = createCursor()
    expect(() => cursor.destroy()).not.toThrow()
    ;(global as any).window = win
  })
})

describe('createCursor — injection', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.querySelectorAll('style').forEach(s => s.remove())
  })

  it('injects .ayo-cursor element into body', () => {
    const cursor = createCursor()
    expect(document.querySelector('.ayo-cursor')).not.toBeNull()
    cursor.destroy()
  })

  it('injects a <style> tag into head', () => {
    const before = document.head.querySelectorAll('style').length
    const cursor = createCursor()
    expect(document.head.querySelectorAll('style').length).toBeGreaterThan(before)
    cursor.destroy()
  })

  it('sets provided color as a custom property on the element', () => {
    const cursor = createCursor({ color: '#ff0000' })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    expect(el.style.getPropertyValue('--ayo-color')).toBe('#ff0000')
    cursor.destroy()
  })

  it('does not inject duplicate style tags on multiple calls', () => {
    const cursor1 = createCursor({ color: '#ff0000' })
    const cursor2 = createCursor({ color: '#00ff00' })
    const styleTags = document.head.querySelectorAll('style[data-ayo-cursor]')
    expect(styleTags.length).toBe(1)
    cursor1.destroy()
    cursor2.destroy()
  })

  it('shared style tag survives when one of two instances is destroyed', () => {
    const cursor1 = createCursor()
    const cursor2 = createCursor()
    cursor1.destroy()
    // cursor2 is still live — style tag should still exist
    expect(document.head.querySelector('style[data-ayo-cursor]')).not.toBeNull()
    cursor2.destroy()
    // both destroyed — style tag should be gone
    expect(document.head.querySelector('style[data-ayo-cursor]')).toBeNull()
  })
})

describe('createCursor — mouse tracking', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.querySelectorAll('style').forEach(s => s.remove())
  })

  it('updates cursor position on mousemove', async () => {
    const cursor = createCursor({ easing: 1 }) // easing=1 → instant snap
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 300 }))
    // Wait one rAF tick
    await new Promise(r => requestAnimationFrame(r))
    await new Promise(r => requestAnimationFrame(r))
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    expect(el.style.translate).toBe('200px 300px')
    expect(el.style.left).toBe('')
    expect(el.style.top).toBe('')
    cursor.destroy()
  })
})

describe('createCursor — hover state', () => {
  beforeEach(() => {
    document.body.innerHTML = '<a href="#">link</a>'
  })
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.querySelectorAll('style').forEach(s => s.remove())
  })

  it('adds --hover class on mouseenter of hover target', () => {
    const cursor = createCursor()
    const link = document.querySelector('a')!
    link.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    expect(document.querySelector('.ayo-cursor')!.classList.contains('ayo-cursor--hover')).toBe(true)
    cursor.destroy()
  })

  it('removes --hover class on mouseleave of hover target', () => {
    const cursor = createCursor()
    const link = document.querySelector('a')!
    link.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    link.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
    expect(document.querySelector('.ayo-cursor')!.classList.contains('ayo-cursor--hover')).toBe(false)
    cursor.destroy()
  })
})

describe('createCursor — click state', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.querySelectorAll('style').forEach(s => s.remove())
  })

  it('adds --clicking class on mousedown', () => {
    const cursor = createCursor()
    window.dispatchEvent(new MouseEvent('mousedown'))
    expect(document.querySelector('.ayo-cursor')!.classList.contains('ayo-cursor--clicking')).toBe(true)
    cursor.destroy()
  })
})

describe('createCursor — destroy()', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.querySelectorAll('style').forEach(s => s.remove())
  })

  it('removes .ayo-cursor element from DOM', () => {
    const cursor = createCursor()
    cursor.destroy()
    expect(document.querySelector('.ayo-cursor')).toBeNull()
  })

  it('removes injected <style> from DOM', () => {
    const before = document.head.querySelectorAll('style').length
    const cursor = createCursor()
    cursor.destroy()
    expect(document.head.querySelectorAll('style').length).toBe(before)
  })

  it('can be called multiple times without throwing', () => {
    const cursor = createCursor()
    expect(() => { cursor.destroy(); cursor.destroy() }).not.toThrow()
  })
})

const CLEAN = () => {
  document.body.innerHTML = ''
  document.head.querySelectorAll('style').forEach(s => s.remove())
}

function stubMatchMedia(matching: string[]) {
  const fn = vi.fn((query: string) => ({
    matches: matching.includes(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }))
  ;(window as any).matchMedia = fn
  return fn
}

const FINE = '(hover: hover) and (pointer: fine)'
const REDUCED = '(prefers-reduced-motion: reduce)'

afterEachRestore()
function afterEachRestore() {
  afterEach(() => {
    delete (window as any).matchMedia
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
}

describe('createCursor — multiple instances (A)', () => {
  afterEach(CLEAN)

  it('keeps each instance its own colour and size', () => {
    const a = createCursor({ color: '#ff0000', size: 10 })
    const b = createCursor({ color: '#00ff00', size: 20, hoverSize: 60 })
    const [elA, elB] = Array.from(document.querySelectorAll('.ayo-cursor')) as HTMLElement[]
    expect(elA.style.getPropertyValue('--ayo-color')).toBe('#ff0000')
    expect(elA.style.getPropertyValue('--ayo-size')).toBe('10px')
    expect(elA.style.getPropertyValue('--ayo-hover-size')).toBe('50px')
    expect(elB.style.getPropertyValue('--ayo-color')).toBe('#00ff00')
    expect(elB.style.getPropertyValue('--ayo-size')).toBe('20px')
    expect(elB.style.getPropertyValue('--ayo-hover-size')).toBe('60px')
    a.destroy()
    b.destroy()
  })

  it('shared stylesheet is option-free and does not change when a second instance is created', () => {
    const a = createCursor({ color: '#ff0000' })
    const before = document.head.querySelector('style[data-ayo-cursor]')!.textContent
    const b = createCursor({ color: '#00ff00', size: 40 })
    const after = document.head.querySelector('style[data-ayo-cursor]')!.textContent
    expect(after).toBe(before)
    expect(after).not.toContain('#ff0000')
    expect(after).not.toContain('#00ff00')
    a.destroy()
    b.destroy()
  })

  it('destroying one leaves the other and the style tag; destroying both removes the style tag', () => {
    const a = createCursor({ color: '#ff0000' })
    const b = createCursor({ color: '#00ff00' })
    a.destroy()
    expect(document.querySelectorAll('.ayo-cursor').length).toBe(1)
    expect((document.querySelector('.ayo-cursor') as HTMLElement).style.getPropertyValue('--ayo-color')).toBe('#00ff00')
    expect(document.head.querySelector('style[data-ayo-cursor]')).not.toBeNull()
    b.destroy()
    expect(document.head.querySelector('style[data-ayo-cursor]')).toBeNull()
  })

  it('a double destroy does not release another instance\'s style tag', () => {
    const a = createCursor()
    const b = createCursor()
    a.destroy()
    a.destroy()
    expect(document.head.querySelector('style[data-ayo-cursor]')).not.toBeNull()
    b.destroy()
  })
})

describe('createCursor — touch and no-hover devices (B)', () => {
  afterEach(CLEAN)

  it('does nothing when the device has no fine hovering pointer', () => {
    stubMatchMedia([])
    const add = vi.spyOn(window, 'addEventListener')
    const addDoc = vi.spyOn(document, 'addEventListener')
    const cursor = createCursor()
    expect(document.querySelector('.ayo-cursor')).toBeNull()
    expect(document.head.querySelector('style[data-ayo-cursor]')).toBeNull()
    expect(add).not.toHaveBeenCalled()
    expect(addDoc).not.toHaveBeenCalled()
    expect(() => cursor.destroy()).not.toThrow()
  })

  it('works normally when the device has a fine hovering pointer', () => {
    stubMatchMedia([FINE])
    const cursor = createCursor()
    expect(document.querySelector('.ayo-cursor')).not.toBeNull()
    cursor.destroy()
  })

  it('works normally when matchMedia is undefined', () => {
    expect((window as any).matchMedia).toBeUndefined()
    const cursor = createCursor()
    expect(document.querySelector('.ayo-cursor')).not.toBeNull()
    cursor.destroy()
  })
})

describe('createCursor — idle animation loop (C)', () => {
  let queue: FrameRequestCallback[]
  let cancelled: number
  beforeEach(() => {
    queue = []
    cancelled = 0
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      queue.push(cb)
      return queue.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {
      cancelled++
      queue = []
    })
  })
  afterEach(CLEAN)

  const frame = () => {
    const cb = queue.shift()!
    cb(0)
  }

  it('stops requesting frames once settled, snaps to target, and restarts on mousemove', () => {
    const cursor = createCursor({ easing: 0.5 })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    expect(queue.length).toBe(1)
    let guard = 0
    while (queue.length && guard++ < 500) frame()
    expect(queue.length).toBe(0)
    expect(guard).toBeLessThan(500)
    expect(el.style.translate).toBe('100px 100px')

    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: 50 }))
    expect(queue.length).toBe(1)
    cursor.destroy()
  })

  it('never runs two loops at once', () => {
    const cursor = createCursor({ easing: 0.1 })
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 110, clientY: 120 }))
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 130, clientY: 140 }))
    expect(queue.length).toBe(1)
    frame()
    expect(queue.length).toBe(1)
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 160 }))
    expect(queue.length).toBe(1)
    cursor.destroy()
  })

  it('destroy cancels a pending frame', () => {
    const cursor = createCursor({ easing: 0.1 })
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    cursor.destroy()
    expect(cancelled).toBeGreaterThan(0)
  })
})

describe('createCursor — transform positioning (D)', () => {
  afterEach(CLEAN)

  it('writes translate, never left or top', async () => {
    const cursor = createCursor({ easing: 1 })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 42, clientY: 84 }))
    await new Promise(r => requestAnimationFrame(r))
    await new Promise(r => requestAnimationFrame(r))
    expect(el.style.translate).toBe('42px 84px')
    expect(el.style.left).toBe('')
    expect(el.style.top).toBe('')
    cursor.destroy()
  })

  it('stylesheet uses translate, scale and a static centring transform', () => {
    const cursor = createCursor()
    const css = document.head.querySelector('style[data-ayo-cursor]')!.textContent!
    expect(css).toContain('transform: translate(-50%, -50%)')
    expect(css).toContain('transform-origin: 0 0')
    expect(css).toContain('will-change: translate')
    expect(css).toMatch(/\.ayo-cursor--clicking\s*{[^}]*scale: var\(--ayo-click-scale\)/)
    expect(css).toMatch(/transition:[^;]*scale 0\.1s ease/)
    expect(css).not.toMatch(/transition:[^;]*transform/)
    expect(css).not.toMatch(/transition:[^;]*translate/)
    cursor.destroy()
  })
})

describe('createCursor — hover flicker (E)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<button id="b"><span id="s">hi</span></button><p id="p">text</p><a id="a" href="#">x</a>'
  })
  afterEach(CLEAN)

  const hovered = () => document.querySelector('.ayo-cursor')!.classList.contains('ayo-cursor--hover')

  it('keeps hover when moving from a child to its hover target', () => {
    const cursor = createCursor()
    const span = document.getElementById('s')!
    const button = document.getElementById('b')!
    span.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    span.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: button }))
    expect(hovered()).toBe(true)
    cursor.destroy()
  })

  it('keeps hover when moving straight from one hover target to another', () => {
    const cursor = createCursor()
    const button = document.getElementById('b')!
    const a = document.getElementById('a')!
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: a }))
    expect(hovered()).toBe(true)
    cursor.destroy()
  })

  it('removes hover when moving to a non-target', () => {
    const cursor = createCursor()
    const span = document.getElementById('s')!
    const p = document.getElementById('p')!
    span.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    span.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: p }))
    expect(hovered()).toBe(false)
    cursor.destroy()
  })

  it('removes hover when the pointer leaves the document', () => {
    const cursor = createCursor()
    const button = document.getElementById('b')!
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null }))
    expect(hovered()).toBe(false)
    cursor.destroy()
  })
})

describe('createCursor — reduced motion (F)', () => {
  let queue: FrameRequestCallback[]
  beforeEach(() => {
    queue = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      queue.push(cb)
      return queue.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
  })
  afterEach(CLEAN)

  it('adds the reduced class and follows the pointer with no lag', () => {
    stubMatchMedia([FINE, REDUCED])
    const cursor = createCursor({ easing: 0.05 })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    expect(el.classList.contains('ayo-cursor--reduced')).toBe(true)
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 500, clientY: 400 }))
    queue.shift()!(0)
    expect(el.style.translate).toBe('500px 400px')
    cursor.destroy()
  })

  it('stylesheet disables transitions for the reduced class', () => {
    stubMatchMedia([FINE, REDUCED])
    const cursor = createCursor()
    const css = document.head.querySelector('style[data-ayo-cursor]')!.textContent!
    expect(css).toMatch(/\.ayo-cursor--reduced\s*{[^}]*transition: none/)
    cursor.destroy()
  })

  it('does not add the class or skip easing when motion is allowed', () => {
    stubMatchMedia([FINE])
    const cursor = createCursor({ easing: 0.1 })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    expect(el.classList.contains('ayo-cursor--reduced')).toBe(false)
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 500, clientY: 400 }))
    queue.shift()!(0)
    expect(el.style.translate).not.toBe('500px 400px')
    cursor.destroy()
  })
})

describe('createCursor — easing guard (G)', () => {
  let queue: FrameRequestCallback[]
  beforeEach(() => {
    queue = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      queue.push(cb)
      return queue.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
  })
  afterEach(CLEAN)

  function firstFrameX(easing: number) {
    queue.length = 0
    const cursor = createCursor({ easing })
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 0, clientY: 0 }))
    queue.shift()!(0) // currentX starts at -100, target 0
    const x = parseFloat(el.style.translate)
    cursor.destroy()
    return x
  }

  it('falls back to 0.12 for zero, negative and NaN', () => {
    const expected = -100 + 100 * 0.12
    expect(firstFrameX(0)).toBeCloseTo(expected)
    expect(firstFrameX(-1)).toBeCloseTo(expected)
    expect(firstFrameX(NaN)).toBeCloseTo(expected)
  })

  it('clamps values above 1 to 1', () => {
    expect(firstFrameX(5)).toBeCloseTo(0)
  })
})
