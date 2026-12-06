import { describe, expect, test } from 'vitest'
import { buildStageLayout, unproject } from '../src/rendering/fieldRenderer'

describe('stage coordinates', () => {
  const layout = buildStageLayout(1200, 800)
  const slab = layout.slabs.electron

  test('field +y points away from the viewer, so higher on screen means larger y', () => {
    const high = unproject(600, slab.top + slab.height * 0.3, slab, layout.width)
    const low = unproject(600, slab.top + slab.height * 0.8, slab, layout.width)
    expect(high && low).toBeTruthy()
    expect(high!.y).toBeGreaterThan(low!.y)
  })

  test('the centre column maps to x = 0.5 at every depth', () => {
    for (const fraction of [0.2, 0.5, 0.9]) {
      expect(unproject(600, slab.top + slab.height * fraction, slab, layout.width)!.x).toBeCloseTo(0.5, 6)
    }
  })
})
