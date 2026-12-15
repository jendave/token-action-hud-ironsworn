import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MOVES_STARFORGED } from '../src/scripts/constants.js'
import { performAction } from '../src/scripts/roll-handler.js'
import { i18n, makeCharacter, makeItem } from './helpers.js'

function setup() {
    const vow = makeItem('vow1', 'Find the ship', 'progress', {
        subtype: 'vow',
        markProgress: vi.fn(),
        fulfill: vi.fn()
    })
    vow.sheet.render = vi.fn()
    const bondset = makeItem('bnd1', 'Bonds', 'bondset', { writeEpilogue: vi.fn() })
    const actor = makeCharacter({ items: [vow, bondset] })
    actor.update = vi.fn(async () => {})
    actor.system.burnMomentum = vi.fn()
    const created = { sheet: { render: vi.fn() } }
    actor.createEmbeddedDocuments = vi.fn(async () => [created])

    const emitter = { all: new Map(), emit: vi.fn() }
    const env = {
        config: {
            IRONSWORN: {
                emitter,
                applications: {
                    IronswornPrerollDialog: { showForStat: vi.fn() },
                    SFCharacterMoveSheet: vi.fn(function () {
                        this.rendered = true
                        this.render = vi.fn(async () => {})
                    })
                }
            }
        },
        game: { combat: null },
        i18n
    }
    return { actor, vow, bondset, created, env, emitter }
}

describe('performAction', () => {
    let t
    beforeEach(() => {
        t = setup()
    })

    it('opens item sheets once', async () => {
        await performAction(t.actor, null, 'item', 'vow1', t.env)
        expect(t.vow.sheet.render).toHaveBeenCalledTimes(1)
    })

    it('ignores missing items', async () => {
        await expect(performAction(t.actor, null, 'item', 'gone', t.env)).resolves.toBeUndefined()
        await expect(performAction(t.actor, null, 'markProgress', 'gone', t.env)).resolves.toBeUndefined()
    })

    it('rolls stats through the preroll dialog', async () => {
        await performAction(t.actor, null, 'stat', 'iron', t.env)
        expect(t.env.config.IRONSWORN.applications.IronswornPrerollDialog.showForStat).toHaveBeenCalledWith('iron', t.actor)
    })

    it('steps meters', async () => {
        await performAction(t.actor, null, 'meter', 'spiritIncrease', t.env)
        expect(t.actor.update).toHaveBeenCalledWith({ 'system.spirit.value': 4 })
    })

    it('skips the update at a meter limit', async () => {
        await performAction(t.actor, null, 'meter', 'healthIncrease', t.env)
        expect(t.actor.update).not.toHaveBeenCalled()
    })

    it('rolls a condition meter when its value is clicked', async () => {
        await performAction(t.actor, null, 'meter', 'health', t.env)
        expect(t.env.config.IRONSWORN.applications.IronswornPrerollDialog.showForStat).toHaveBeenCalledWith('health', t.actor)
    })

    it('burns momentum from momentum reset', async () => {
        await performAction(t.actor, null, 'meter', 'momentumReset', t.env)
        expect(t.actor.system.burnMomentum).toHaveBeenCalled()
    })

    it('does nothing for momentum and momentum max', async () => {
        await performAction(t.actor, null, 'meter', 'momentum', t.env)
        await performAction(t.actor, null, 'meter', 'momentumMax', t.env)
        expect(t.env.config.IRONSWORN.applications.IronswornPrerollDialog.showForStat).not.toHaveBeenCalled()
        expect(t.actor.update).not.toHaveBeenCalled()
    })

    it('toggles impacts and sets combat position', async () => {
        await performAction(t.actor, null, 'impact', 'wounded', t.env)
        await performAction(t.actor, null, 'combatPosition', 'none', t.env)
        expect(t.actor.update.mock.calls).toEqual([
            [{ 'system.debility.wounded': false }],
            [{ 'system.combatPosition': 'none' }]
        ])
    })

    it('marks legacies, and ignores clicks on the legacy itself', async () => {
        await performAction(t.actor, null, 'legacy', 'questsIncrease', t.env)
        await performAction(t.actor, null, 'legacy', 'quests', t.env)
        expect(t.actor.update.mock.calls).toEqual([[{ 'system.legacies.quests': 7 }]])
    })

    it('calls the system for track buttons', async () => {
        await performAction(t.actor, null, 'markProgress', 'vow1', t.env)
        await performAction(t.actor, null, 'progressRoll', 'vow1', t.env)
        await performAction(t.actor, null, 'writeEpilogue', 'bnd1', t.env)
        expect(t.vow.system.markProgress).toHaveBeenCalled()
        expect(t.vow.system.fulfill).toHaveBeenCalled()
        expect(t.bondset.system.writeEpilogue).toHaveBeenCalled()
    })

    it('creates tracks and opens their sheet', async () => {
        await performAction(t.actor, null, 'createTrack', 'connection', t.env)
        expect(t.actor.createEmbeddedDocuments).toHaveBeenCalledWith('Item', [
            {
                name: 'Connection',
                type: 'progress',
                img: 'systems/foundry-ironsworn/assets/icons/shaking-hands.svg',
                system: { subtype: 'bond' },
                sort: 9000000
            }
        ])
        expect(t.created.sheet.render).toHaveBeenCalledWith(true)
        expect(t.actor.update).not.toHaveBeenCalled()
    })

    it('ends the turn only for the current combatant', async () => {
        const nextTurn = vi.fn()
        t.env.game.combat = { current: { tokenId: 'tok1' }, nextTurn }
        await performAction(t.actor, { id: 'tok2' }, 'utility', 'endTurn', t.env)
        expect(nextTurn).not.toHaveBeenCalled()
        await performAction(t.actor, { id: 'tok1' }, 'utility', 'endTurn', t.env)
        expect(nextTurn).toHaveBeenCalledTimes(1)
    })

    it('opens the move sheet and highlights the move', async () => {
        await performAction(t.actor, null, 'moveStarforged', 'faceDanger', t.env)
        expect(t.actor.moveSheet.render).toHaveBeenCalledWith(true)
        expect(t.emitter.emit).toHaveBeenCalledWith('highlightMove', MOVES_STARFORGED.faceDanger.uuid)
    })

    it('ignores unknown moves and action types', async () => {
        await performAction(t.actor, null, 'moveStarforged', 'notAMove', t.env)
        await performAction(t.actor, null, 'mystery', 'x', t.env)
        expect(t.emitter.emit).not.toHaveBeenCalled()
        expect(t.actor.update).not.toHaveBeenCalled()
    })
})
