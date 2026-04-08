import { describe, it, expect, afterEach } from 'vitest'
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
})
