import { describe, it, expect } from 'vitest'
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
