import { describe, expect, it, vi } from 'vitest'
import { MOVE_RULESETS, MOVES_CLASSIC } from '../src/scripts/constants.js'
import { findMove, isMoveAction, loadMoveNames, movePackIds, openMove } from '../src/scripts/moves.js'

describe('move lookups', () => {
    it('finds moves by ruleset action type', () => {
        expect(findMove('moveClassic', 'faceDanger')).toBe(MOVES_CLASSIC.faceDanger)
        expect(findMove('moveStarforged', 'faceDanger')).not.toBe(MOVES_CLASSIC.faceDanger)
        expect(findMove('moveClassic', 'toString')).toBeUndefined()
        expect(findMove('stat', 'edge')).toBeUndefined()
    })

    it('knows which action types are moves', () => {
        expect(MOVE_RULESETS.every((r) => isMoveAction(r.actionTypeId))).toBe(true)
        expect(isMoveAction('meter')).toBe(false)
    })

    it('lists the move packs', () => {
        expect(movePackIds().sort()).toEqual([
            'foundry-ironsworn.ironsworndelvemoves',
            'foundry-ironsworn.ironswornlodestarmoves',
            'foundry-ironsworn.ironswornmoves',
            'foundry-ironsworn.starforgedmoves',
            'foundry-ironsworn.sunderedislesmoves'
        ])
    })
})

describe('loadMoveNames', () => {
    it('reads names from the pack indexes', async () => {
        const packs = new Map([
            ['foundry-ironsworn.ironswornmoves', {
                getIndex: async () => [
                    { _id: 'c8bacc17f73d3103', name: 'Affronter le danger' },
                    { _id: 'abc', uuid: 'Compendium.foundry-ironsworn.ironswornmoves.Item.abc', name: 'Other' },
                    { _id: 'nameless' }
                ]
            }],
            ['foundry-ironsworn.starforgedmoves', {
                getIndex: async () => { throw new Error('boom') }
            }]
        ])
        const onError = vi.fn()
        const names = await loadMoveNames(packs, onError)
        expect(names.get(MOVES_CLASSIC.faceDanger.uuid)).toBe('Affronter le danger')
        expect(names.get('Compendium.foundry-ironsworn.ironswornmoves.Item.abc')).toBe('Other')
        expect(names.size).toBe(2)
        expect(onError).toHaveBeenCalledWith(expect.stringContaining('starforgedmoves'), expect.any(Error))
    })

    it('returns an empty map without packs', async () => {
        expect((await loadMoveNames(undefined)).size).toBe(0)
    })
})

describe('openMove', () => {
    function makeConfig() {
        const emitter = { all: new Map(), emit: vi.fn() }
        const sheets = []
        function SFCharacterMoveSheet() {
            this.rendered = false
            this.render = vi.fn(async () => {
                this.rendered = true
                // Like the system's sheet: the root component listens at once (it only switches tabs); the move list
                // listens a little later, once its moves have loaded.
                const add = () => emitter.all.set('highlightMove', [...(emitter.all.get('highlightMove') ?? []), () => {}])
                add()
                setTimeout(add, 30)
            })
            sheets.push(this)
        }
        return { config: { IRONSWORN: { emitter, applications: { SFCharacterMoveSheet } } }, emitter, sheets }
    }

    it('waits for a newly opened sheet to listen before highlighting', async () => {
        const { config, emitter } = makeConfig()
        const actor = {}
        await openMove(actor, 'uuid-1', { config, interval: 5 })
        expect(emitter.all.get('highlightMove')).toHaveLength(2)
        expect(emitter.emit).toHaveBeenCalledWith('highlightMove', 'uuid-1')
    })

    it('highlights immediately when the sheet is already open, reusing it', async () => {
        const { config, emitter, sheets } = makeConfig()
        const actor = {}
        await openMove(actor, 'uuid-1', { config, interval: 5 })
        const started = Date.now()
        await openMove(actor, 'uuid-2', { config, interval: 5 })
        expect(Date.now() - started).toBeLessThan(25)
        expect(sheets).toHaveLength(1)
        expect(emitter.emit).toHaveBeenLastCalledWith('highlightMove', 'uuid-2')
    })

    it('gives up waiting after the timeout and still highlights', async () => {
        const emitter = { all: new Map(), emit: vi.fn() }
        function SFCharacterMoveSheet() {
            this.render = async () => {}
        }
        const config = { IRONSWORN: { emitter, applications: { SFCharacterMoveSheet } } }
        await openMove({}, 'uuid-1', { config, timeout: 20, interval: 5 })
        expect(emitter.emit).toHaveBeenCalledWith('highlightMove', 'uuid-1')
    })
})
