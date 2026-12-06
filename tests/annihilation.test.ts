import { describe, expect, test } from 'vitest'
import {
  buildTwoPhotonMomenta,
  buildFourVector,
  boostFourVector,
  computeEnergy
} from '../src/simulation/physics'
import { moveExcitation, spawnExcitation, stepSimulation } from '../src/simulation/engine'
import { add } from '../src/utils/vector'
import type { Excitation } from '../src/types/particle'
import {
  computeAnnihilationResidual,
  computeKinematicsFromEnergyMomentum,
  evaluateAnnihilationChecks
} from '../src/simulation/physics'

describe('annihilation conservation rule', () => {
  test('records COM-frame annihilation geometry and leaves helicity undefined', () => {
    const initialState = {
      time: 0,
      nextId: 3,
      lastAnnihilation: null,
      excitations: [
        {
          id: 'e1',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: 0.8, y: 0.2 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'p1',
          field: 'electron' as const,
          kind: 'antiparticle' as const,
          charge: 1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: -0.15, y: -0.1 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        }
      ] as Excitation[]
    }

    const nextState = stepSimulation(initialState, 0.001, {
      annihilationDistance: 1,
      annihilationMode: 'center-of-momentum',
      annihilationScatteringAngle: Math.PI / 2
    })

    const summary = nextState.lastAnnihilation!
    const photons = nextState.excitations.filter((excitation) => excitation.field === 'photon')
    const comBeta = summary.scattering!.comBetaVector
    const photonOneCom = boostFourVector(buildFourVector(computeEnergy(photons[0]), photons[0].momentum), comBeta)
    const photonTwoCom = boostFourVector(buildFourVector(computeEnergy(photons[1]), photons[1].momentum), comBeta)

    expect(summary.mode).toBe('center-of-momentum')
    expect(summary.scattering?.targetScatteringAngleCm).toBeCloseTo(Math.PI / 2)
    expect(summary.scattering?.photonOpeningAngleCm).toBeCloseTo(Math.PI)
    expect(summary.scattering?.photonHelicities).toEqual([null, null])
    expect(photons[0].helicity).toBeNull()
    expect(photons[1].helicity).toBeNull()
    expect(photonOneCom.energy).toBeCloseTo(photonTwoCom.energy)
    expect(photonOneCom.momentum.x + photonTwoCom.momentum.x).toBeCloseTo(0)
    expect(photonOneCom.momentum.y + photonTwoCom.momentum.y).toBeCloseTo(0)
  })

  test('uses a monotonic nextId for subsequent manual spawns', () => {
    const initialState = {
      time: 0,
      nextId: 3,
      lastAnnihilation: null,
      excitations: [
        {
          id: 'e1',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: 0.3, y: 0.1 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'p1',
          field: 'electron' as const,
          kind: 'antiparticle' as const,
          charge: 1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: -0.2, y: -0.1 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        }
      ] as Excitation[]
    }

    const afterAnnihilation = stepSimulation(initialState, 0.001, { annihilationDistance: 1 })
    const withSpawn = spawnExcitation(
      afterAnnihilation,
      'spawn-photon',
      'photon',
      { x: 0.2, y: 0.2 },
      { x: 0.7, y: 0.1 }
    )
    const manualPhotonId = withSpawn.excitations.find((entry) => entry.id === '5')

    expect(withSpawn.nextId).toBe(6)
    expect(manualPhotonId).toBeDefined()
  })

  test('moving a selected packet preserves momentum and wraps position', () => {
    const initialState = {
      time: 0,
      nextId: 2,
      lastAnnihilation: null,
      excitations: [
        {
          id: 'e1',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.25, y: 0.35 },
          momentum: { x: 0.4, y: 0.1 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: true
        }
      ] as Excitation[]
    }

    const moved = moveExcitation(initialState, 'e1', { x: 1.2, y: -0.15 })

    expect(moved.excitations[0].position.x).toBeCloseTo(0.2)
    expect(moved.excitations[0].position.y).toBeCloseTo(0.85)
    expect(moved.excitations[0].momentum).toEqual({ x: 0.4, y: 0.1 })
    expect(moved.excitations[0].selected).toBe(true)
  })

  test('keeps the annihilation summary visible after the next photon-only tick', () => {
    const initialState = {
      time: 0,
      nextId: 3,
      lastAnnihilation: null,
      excitations: [
        {
          id: 'e1',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: 0.4, y: 0 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'p1',
          field: 'electron' as const,
          kind: 'antiparticle' as const,
          charge: 1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.5, y: 0.5 },
          momentum: { x: -0.2, y: 0 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        }
      ] as Excitation[]
    }

    const afterEvent = stepSimulation(initialState, 0.001, { annihilationDistance: 1 })
    const afterPhotonTick = stepSimulation(afterEvent, 0.001, { annihilationDistance: 1 })

    expect(afterEvent.lastAnnihilation).not.toBeNull()
    expect(afterPhotonTick.lastAnnihilation?.eventId).toBe(afterEvent.lastAnnihilation?.eventId)
  })

  test('handles two independent electron-positron pairs in one tick', () => {
    const initialState = {
      time: 0,
      nextId: 5,
      lastAnnihilation: null,
      excitations: [
        {
          id: 'e1',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.22, y: 0.5 },
          momentum: { x: 0.3, y: 0.05 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'p1',
          field: 'electron' as const,
          kind: 'antiparticle' as const,
          charge: 1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.23, y: 0.51 },
          momentum: { x: -0.14, y: 0.01 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'e2',
          field: 'electron' as const,
          kind: 'particle' as const,
          charge: -1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.72, y: 0.72 },
          momentum: { x: -0.22, y: -0.05 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        },
        {
          id: 'p2',
          field: 'electron' as const,
          kind: 'antiparticle' as const,
          charge: 1,
          spinLabel: 0.5,
          mass: 1,
          position: { x: 0.715, y: 0.73 },
          momentum: { x: 0.19, y: -0.08 },
          amplitude: 1,
          phase: 0,
          alive: true,
          selected: false
        }
      ] as Excitation[]
    }

    const nextState = stepSimulation(initialState, 0.001, { annihilationDistance: 1 })
    const electronsLeft = nextState.excitations.filter((entry) => entry.field === 'electron')
    const photons = nextState.excitations.filter((entry) => entry.field === 'photon')

    expect(electronsLeft).toHaveLength(0)
    expect(photons).toHaveLength(4)
    expect(nextState.nextId).toBe(9)
    expect(nextState.lastAnnihilation).not.toBeNull()

    const photonIds = photons.map((entry) => entry.id).sort()
    expect(photonIds).toEqual(['5', '6', '7', '8'])
  })

  test('annihilation diagnostics flags report exact pass/fail states', () => {
    const electronMomentum = { x: 0.2, y: -0.05 }
    const positronMomentum = { x: 0.15, y: -0.07 }
    const beforeMomentum = add(electronMomentum, positronMomentum)
    const photonMomenta = buildTwoPhotonMomenta(electronMomentum, positronMomentum)
    const afterMomentum = add(photonMomenta[0], photonMomenta[1])
    const beforeEnergy =
      Math.sqrt(1 + electronMomentum.x ** 2 + electronMomentum.y ** 2) +
      Math.sqrt(1 + positronMomentum.x ** 2 + positronMomentum.y ** 2)
    const afterEnergy =
      Math.hypot(photonMomenta[0].x, photonMomenta[0].y) + Math.hypot(photonMomenta[1].x, photonMomenta[1].y)
    const residual = computeAnnihilationResidual(beforeEnergy, beforeMomentum, afterEnergy, afterMomentum)
    const summary = {
      eventId: 'diag-pass',
      time: 1,
      mode: 'collinear' as const,
      incoming: {
        electron: { id: 'e', momentum: electronMomentum },
        positron: { id: 'p', momentum: positronMomentum }
      },
      photonMomenta,
      beforeMomentum,
      afterMomentum,
      beforeEnergy,
      afterEnergy,
      beforeInvariantMass: computeKinematicsFromEnergyMomentum(beforeEnergy, beforeMomentum).invariantMass,
      afterInvariantMass: computeKinematicsFromEnergyMomentum(afterEnergy, afterMomentum).invariantMass,
      residual,
      beforeKinematics: computeKinematicsFromEnergyMomentum(beforeEnergy, beforeMomentum),
      afterKinematics: computeKinematicsFromEnergyMomentum(afterEnergy, afterMomentum),
      spawnPosition: { x: 0.5, y: 0.5 }
    }

    const checks = evaluateAnnihilationChecks(summary)
    expect(checks.diagnostics.energyResidualPass).toBe(true)
    expect(checks.diagnostics.momentumResidualPass).toBe(true)
    expect(checks.diagnostics.invariantMassSqResidualPass).toBe(true)
    expect(checks.diagnostics.comResidualPass).toBe(true)
    expect(checks.diagnostics.photonAntiparallelPass).toBe(true)

    const driftedSummary = {
      ...summary,
      afterEnergy: afterEnergy + 0.04,
      afterMomentum: {
        x: afterMomentum.x + 0.02,
        y: afterMomentum.y - 0.018
      },
      afterKinematics: computeKinematicsFromEnergyMomentum(afterEnergy + 0.04, {
        x: afterMomentum.x + 0.02,
        y: afterMomentum.y - 0.018
      }),
      afterInvariantMass: computeKinematicsFromEnergyMomentum(afterEnergy + 0.04, {
        x: afterMomentum.x + 0.02,
        y: afterMomentum.y - 0.018
      }).invariantMass,
      residual: computeAnnihilationResidual(
        beforeEnergy,
        beforeMomentum,
        afterEnergy + 0.04,
        {
          x: afterMomentum.x + 0.02,
          y: afterMomentum.y - 0.018
        }
      )
    }

    const driftChecks = evaluateAnnihilationChecks(driftedSummary)
    expect(driftChecks.diagnostics.energyResidualPass).toBe(false)
    expect(driftChecks.diagnostics.momentumResidualPass).toBe(false)
    expect(driftChecks.diagnostics.comResidualPass).toBe(false)
  })
})
