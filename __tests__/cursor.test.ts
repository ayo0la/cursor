import { describe, it, expect, afterEach, beforeEach } from 'vitest'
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

  it('uses provided color in injected styles', () => {
    const cursor = createCursor({ color: '#ff0000' })
    const styleText = document.head.querySelector('style')?.textContent ?? ''
    expect(styleText).toContain('#ff0000')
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
    const el = document.querySelector('.ayo-cursor') as HTMLElement
    expect(el.style.left).toBe('200px')
    expect(el.style.top).toBe('300px')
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
