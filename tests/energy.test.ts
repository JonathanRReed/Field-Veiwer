import { describe, expect, test } from 'vitest'
import type { Excitation } from '../src/types/particle'
import {
  computeAnnihilationScattering,
  computeEnergy,
  buildTwoPhotonMomentaFromEnergyMomentum,
  computeDeBroglieWavelength,
  computeKinematicsFromEnergyMomentum,
  computeInvariantMass,
  computeInvariantMassFromEnergyMomentum,
  computeLorentzGamma,
  computeDisplacement,
  computeKineticEnergy,
  speedFromMomentum
} from '../src/simulation/physics'

describe('energy calculations', () => {
  test('electron energy follows sqrt(m^2 + |p|^2)', () => {
    const electron: Excitation = {
      id: 'e',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(computeEnergy(electron)).toBeCloseTo(Math.sqrt(26))
  })

  test('photon energy is |p| for massless field', () => {
    const photon: Excitation = {
      id: 'p',
      field: 'photon',
      kind: 'boson',
      charge: 0,
      spinLabel: 1,
      mass: 0,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(computeEnergy(photon)).toBeCloseTo(5)
  })

  test('electron displacement rate uses relativistic v = p/E with c=1', () => {
    const electron: Excitation = {
      id: 'e2',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const dt = 0.25
    const speed = computeDisplacement(electron, dt)
    const speedMag = Math.hypot(speed.x, speed.y)

    expect(speedMag).toBeCloseTo((5 / Math.sqrt(26)) * dt)
  })

  test('photon displacement is unit-speed in direction of momentum', () => {
    const photon: Excitation = {
      id: 'p2',
      field: 'photon',
      kind: 'boson',
      charge: 0,
      spinLabel: 1,
      mass: 0,
      position: { x: 0, y: 0 },
      momentum: { x: 0, y: 5 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const dt = 0.25
    const speed = computeDisplacement(photon, dt)

    expect(speed.x).toBeCloseTo(0)
    expect(speed.y).toBeCloseTo(dt)
  })

  test('speedFromMomentum returns v = p/E for massive excitation', () => {
    const electron: Excitation = {
      id: 'e3',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0.4, y: 0.5 },
      momentum: { x: 1, y: 2 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(speedFromMomentum(electron)).toBeCloseTo(Math.sqrt(5) / Math.sqrt(6))
  })

  test('massive Lorentz gamma follows E/m', () => {
    const electron: Excitation = {
      id: 'e4',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0.2, y: 0.3 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(computeLorentzGamma(electron)).toBeCloseTo(Math.sqrt(26))
  })

  test('pair invariant mass uses E^2 - P^2 structure', () => {
    const electron: Excitation = {
      id: 'e5',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 0.8, y: 0.4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const positron: Excitation = {
      id: 'p5',
      field: 'electron',
      kind: 'antiparticle',
      charge: 1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: -0.2, y: 0.1 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const expectedEnergy = computeEnergy(electron) + computeEnergy(positron)
    const expectedMomentum = {
      x: electron.momentum.x + positron.momentum.x,
      y: electron.momentum.y + positron.momentum.y
    }
    const expectedMass = Math.sqrt(expectedEnergy * expectedEnergy - expectedMomentum.x * expectedMomentum.x - expectedMomentum.y * expectedMomentum.y)

    expect(computeInvariantMass(electron, positron)).toBeCloseTo(expectedMass)
    expect(computeInvariantMassFromEnergyMomentum(expectedEnergy, expectedMomentum)).toBeCloseTo(expectedMass)
  })

  test('snapshot remains finite for rest frame and diverges at light-like speed', () => {
    const rest = computeKinematicsFromEnergyMomentum(2, { x: 0, y: 0 })
    const light = computeKinematicsFromEnergyMomentum(1, { x: 1, y: 0 })

    expect(rest.speed).toBeCloseTo(0)
    expect(rest.rapidity).toBeCloseTo(0)
    expect(rest.gamma).toBe(1)
    expect(light.gamma).toBe(Number.POSITIVE_INFINITY)
    expect(light.rapidity).toBe(Number.POSITIVE_INFINITY)
  })

  test('kinetic energy is E - m, so a photon carries K = E = |p|', () => {
    const electron: Excitation = {
      id: 'k-e',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }
    const photon: Excitation = {
      id: 'k-p',
      field: 'photon',
      kind: 'boson',
      charge: 0,
      spinLabel: 1,
      mass: 0,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(computeKineticEnergy(electron)).toBeCloseTo(Math.sqrt(26) - 1)
    expect(computeKineticEnergy(photon)).toBeCloseTo(5)
  })

  test('de Broglie wavelength uses 2π/|p| in simulation units', () => {
    const electron: Excitation = {
      id: 'lambda',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 3, y: 4 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    expect(computeDeBroglieWavelength(electron)).toBeCloseTo((2 * Math.PI) / 5)
  })

  test('annihilation scattering summary reports exact COM and invariant relations', () => {
    const electron: Excitation = {
      id: 'e6',
      field: 'electron',
      kind: 'particle',
      charge: -1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: 0.8, y: 0.2 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }
    const positron: Excitation = {
      id: 'p6',
      field: 'electron',
      kind: 'antiparticle',
      charge: 1,
      spinLabel: 0.5,
      mass: 1,
      position: { x: 0, y: 0 },
      momentum: { x: -0.15, y: -0.1 },
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const [k1, k2] = buildTwoPhotonMomentaFromEnergyMomentum(
      computeEnergy(electron) + computeEnergy(positron),
      {
        x: electron.momentum.x + positron.momentum.x,
        y: electron.momentum.y + positron.momentum.y
      }
    )

    const photonOne: Excitation = {
      id: 'g1',
      field: 'photon',
      kind: 'boson',
      charge: 0,
      spinLabel: 1,
      mass: 0,
      position: { x: 0, y: 0 },
      momentum: k1,
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }
    const photonTwo: Excitation = {
      id: 'g2',
      field: 'photon',
      kind: 'boson',
      charge: 0,
      spinLabel: 1,
      mass: 0,
      position: { x: 0, y: 0 },
      momentum: k2,
      amplitude: 1,
      phase: 0,
      alive: true,
      selected: false
    }

    const scattering = computeAnnihilationScattering(
      electron,
      positron,
      photonOne,
      photonTwo,
      'collinear',
      [1, -1],
      0
    )

    expect(scattering.sumRuleResidual).toBeCloseTo(0)
    expect(scattering.incomingMomentumCmResidual).toBeCloseTo(0)
    expect(scattering.outgoingMomentumCmResidual).toBeCloseTo(0)
    expect(scattering.photonOpeningAngleCm).toBeCloseTo(Math.PI)
    expect(scattering.sqrtS).toBeCloseTo(computeInvariantMass(electron, positron))
  })
})
