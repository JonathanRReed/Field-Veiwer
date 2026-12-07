import { describe, expect, test } from 'vitest'
import { defaultPresetId, getPreset } from '../src/simulation/presets'
import { PHOTON_MASS_SIM } from '../src/simulation/constants'
import { stepSimulation } from '../src/simulation/engine'

describe('preset generation', () => {
  test('default preset starts on the interactive annihilation setup', () => {
    expect(defaultPresetId).toBe('annihilation')
  })

  test('annihilation preset collides under normal stepping', () => {
    let state = getPreset('annihilation').state

    for (let i = 0; i < 90 && !state.lastAnnihilation; i += 1) {
      state = stepSimulation(state, 1 / 120, { annihilationDistance: 0.075 })
    }

    expect(state.lastAnnihilation).not.toBeNull()
    expect(state.excitations.filter((entry) => entry.field === 'electron' && entry.alive)).toHaveLength(0)
    expect(state.excitations.filter((entry) => entry.field === 'photon' && entry.alive)).toHaveLength(2)
  })

  test('photon mass is zero in constants', () => {
    expect(PHOTON_MASS_SIM).toBe(0)
  })
})
