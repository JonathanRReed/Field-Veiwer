import { describe, expect, test } from 'vitest'
import {
  clamp,
  minSignedWrapOffset,
  wrap01,
  wrapVec01
} from '../src/utils/vector'

describe('vector math', () => {
  test('clamp and wrap01 keep values on a torus interval', () => {
    expect(clamp(1.3, 0, 1)).toBe(1)
    expect(clamp(-0.2, 0, 1)).toBe(0)

    expect(wrap01(-0.1)).toBeCloseTo(0.9)
    expect(wrap01(1.2)).toBeCloseTo(0.2)
    const wrapped = wrapVec01({ x: 1.2, y: -0.3 })
    expect(wrapped.x).toBeCloseTo(0.2)
    expect(wrapped.y).toBeCloseTo(0.7)
  })

  test('minSignedWrapOffset gives shortest displacement on torus', () => {
    expect(minSignedWrapOffset(0.6)).toBe(-0.4)
    expect(minSignedWrapOffset(-0.6)).toBe(0.4)
    expect(minSignedWrapOffset(0.2)).toBe(0.2)
  })
})
