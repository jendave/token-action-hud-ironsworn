import { describe, expect, it } from 'vitest'
import {
    combatPositionUpdate,
    impactUpdate,
    legacyUpdate,
    meterUpdate,
    newTrackData,
    parseMeterAction
} from '../src/scripts/updates.js'
import { i18n, makeCharacter } from './helpers.js'

describe('parseMeterAction', () => {
    it('parses meter buttons', () => {
        expect(parseMeterAction('healthIncrease')).toEqual({ meter: 'health', delta: 1 })
        expect(parseMeterAction('holdDecrease')).toEqual({ meter: 'hold', delta: -1 })
        expect(parseMeterAction('momentumIncrease')).toEqual({ meter: 'momentum', delta: 1 })
    })

    it('ignores other ids', () => {
        expect(parseMeterAction('health')).toBeNull()
        expect(parseMeterAction('momentumReset')).toBeNull()
        expect(parseMeterAction('edgeIncrease')).toBeNull()
        expect(parseMeterAction(undefined)).toBeNull()
    })
})

describe('meterUpdate', () => {
    it('steps a meter within its bounds', () => {
        const actor = makeCharacter()
        expect(meterUpdate(actor, 'spirit', 1)).toEqual({ 'system.spirit.value': 4 })
        expect(meterUpdate(actor, 'spirit', -1)).toEqual({ 'system.spirit.value': 2 })
    })

    it('returns null at the limits', () => {
        const actor = makeCharacter()
        expect(meterUpdate(actor, 'health', 1)).toBeNull()
        expect(meterUpdate(actor, 'supply', -1)).toBeNull()
    })

    it('caps momentum at the impact-reduced maximum', () => {
        const actor = makeCharacter({ system: { momentum: { value: 8, min: -6, max: 10 }, momentumMax: 8 } })
        expect(meterUpdate(actor, 'momentum', 1)).toBeNull()
        expect(meterUpdate(actor, 'momentum', -1)).toEqual({ 'system.momentum.value': 7 })
    })

    it('never moves momentum the wrong way when it is above the impact-reduced maximum', () => {
        const actor = makeCharacter({ system: { momentum: { value: 10, min: -6, max: 10 }, momentumMax: 9 } })
        expect(meterUpdate(actor, 'momentum', 1)).toBeNull()
        expect(meterUpdate(actor, 'momentum', -1)).toEqual({ 'system.momentum.value': 9 })
    })

    it('allows negative momentum', () => {
        const actor = makeCharacter({ system: { momentum: { value: -5, min: -6, max: 10 } } })
        expect(meterUpdate(actor, 'momentum', -1)).toEqual({ 'system.momentum.value': -6 })
    })

    it('returns null for missing meters', () => {
        expect(meterUpdate({ system: {} }, 'hold', 1)).toBeNull()
        expect(meterUpdate({}, 'hold', 1)).toBeNull()
    })
})

describe('other updates', () => {
    it('marks legacy ticks, past ten boxes too', () => {
        const actor = makeCharacter({ system: { legacies: { quests: 6, bonds: 44 } } })
        expect(legacyUpdate(actor, 'quests')).toEqual({ 'system.legacies.quests': 7 })
        expect(legacyUpdate(actor, 'bonds')).toEqual({ 'system.legacies.bonds': 45 })
        expect(legacyUpdate(actor, 'discoveries')).toEqual({ 'system.legacies.discoveries': 1 })
    })

    it('toggles impacts', () => {
        const actor = makeCharacter()
        expect(impactUpdate(actor, 'wounded')).toEqual({ 'system.debility.wounded': false })
        expect(impactUpdate(actor, 'shaken')).toEqual({ 'system.debility.shaken': true })
        expect(impactUpdate(actor, 'doomed')).toEqual({ 'system.debility.doomed': true })
    })

    it('sets the combat position', () => {
        expect(combatPositionUpdate('inABadSpot')).toEqual({ 'system.combatPosition': 'inABadSpot' })
    })

    it('creates track data', () => {
        expect(newTrackData('vow', i18n)).toEqual({
            name: 'Vow',
            type: 'progress',
            img: 'systems/foundry-ironsworn/assets/icons/spikes-half.svg',
            system: { subtype: 'vow' },
            sort: 9000000
        })
        expect(newTrackData('connection', i18n)).toMatchObject({
            system: { subtype: 'bond' },
            img: 'systems/foundry-ironsworn/assets/icons/shaking-hands.svg'
        })
        expect(newTrackData('progress', i18n)).toMatchObject({
            name: 'Progress',
            img: 'systems/foundry-ironsworn/assets/icons/fast-forward-button.svg'
        })
        expect(newTrackData('bogus', i18n)).toBeNull()
    })
})
