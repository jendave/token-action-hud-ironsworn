import { describe, expect, it } from 'vitest'
import {
    buildActorActions,
    buildCombat,
    buildImpacts,
    buildInventory,
    buildLegacies,
    buildMeters,
    buildMoves,
    buildStats,
    capitalize,
    decodeAction,
    encodeAction,
    itemGroupType,
    progressBoxes,
    readSystemSettings
} from '../src/scripts/actions.js'
import { GROUP, ITEM_TYPE, MOVE_RULESETS } from '../src/scripts/constants.js'
import { byGroup, makeCharacter, makeContext, makeItem } from './helpers.js'

const ctx = makeContext()

describe('encoding', () => {
    it('round-trips action type and id', () => {
        const value = encodeAction('meter', 'healthIncrease', '|')
        expect(value).toBe('meter|healthIncrease')
        expect(decodeAction(value, '|')).toEqual(['meter', 'healthIncrease'])
    })

    it('splits on the first delimiter only', () => {
        expect(decodeAction('item|a|b', '|')).toEqual(['item', 'a|b'])
    })

    it('handles values without a delimiter', () => {
        expect(decodeAction('meter', '|')).toEqual(['meter', ''])
        expect(decodeAction(undefined, '|')).toEqual(['', ''])
    })
})

describe('helpers', () => {
    it('capitalizes', () => {
        expect(capitalize('edge')).toBe('Edge')
        expect(capitalize('')).toBe('')
        expect(capitalize(undefined)).toBe('')
    })

    it('splits ticks into boxes', () => {
        expect(progressBoxes(0)).toEqual({ boxes: 0, ticks: 0 })
        expect(progressBoxes(7)).toEqual({ boxes: 1, ticks: 3 })
        expect(progressBoxes(40)).toEqual({ boxes: 10, ticks: 0 })
        expect(progressBoxes(undefined)).toEqual({ boxes: 0, ticks: 0 })
        expect(progressBoxes(-3)).toEqual({ boxes: 0, ticks: 0 })
    })

    it('classifies items', () => {
        expect(itemGroupType({ type: 'progress', system: { subtype: 'vow' } })).toBe('vow')
        expect(itemGroupType({ type: 'progress', system: { subtype: 'bond' } })).toBe('connection')
        expect(itemGroupType({ type: 'progress', system: { subtype: 'progress' } })).toBe('progress')
        expect(itemGroupType({ type: 'asset', system: { category: 'Command Vehicle' } })).toBe('commandVehicle')
        expect(itemGroupType({ type: 'asset', system: { category: 'Combat Talent' } })).toBe('combatTalent')
        expect(itemGroupType({ type: 'asset', system: { category: 'Unknown' } })).toBe('asset')
        expect(itemGroupType({ type: 'bondset', system: {} })).toBe('bondset')
    })

    it('every item group type maps to a group', () => {
        for (const { groupId } of Object.values(ITEM_TYPE)) {
            if (groupId === 'asset') continue
            expect(GROUP[groupId], groupId).toBeDefined()
        }
    })

    it('reads the system settings', () => {
        const values = { 'character-hold': true, 'ruleset-starforged': true, 'ruleset-lodestar': true }
        const settings = { get: (namespace, key) => namespace === 'foundry-ironsworn' && values[key] }
        expect(readSystemSettings(settings)).toEqual({ hold: true, rulesets: new Set(['starforged', 'lodestar']) })
    })

    it('treats unregistered settings as disabled', () => {
        const settings = { get: () => { throw new Error('not registered') } }
        expect(readSystemSettings(settings)).toEqual({ hold: false, rulesets: new Set() })
    })
})

describe('inventory', () => {
    const vow = makeItem('vow1', 'Find the ship', 'progress', { subtype: 'vow', current: 13 })
    const connection = makeItem('con1', 'Ada', 'progress', { subtype: 'bond', current: 4 })
    const track = makeItem('trk1', 'Expedition', 'progress', { subtype: 'progress', current: 0 })
    const path = makeItem('ast1', 'Ace', 'asset', { category: 'Path' })
    const companion = makeItem('ast2', 'Banshee', 'asset', { category: 'Companion' })
    const bondset = makeItem('bnd1', 'Bonds', 'bondset', { bonds: [1, 2, 3, 4, 5] })

    it('gives each track a subgroup with mark progress and progress roll buttons', () => {
        const entries = buildInventory(makeCharacter({ items: [vow] }), ctx)
        const vows = byGroup(entries).get('vow1')
        expect(vows).toHaveLength(1)
        const [entry] = vows
        expect(entry.parent).toEqual({ id: 'vow', type: 'system' })
        expect(entry.group).toEqual({ id: 'vow1', settings: { showTitle: false } })
        expect(entry.actions.map((a) => a.encodedValue)).toEqual(['item|vow1', 'markProgress|vow1', 'progressRoll|vow1'])
        expect(entry.actions[0].info1).toEqual({ text: '3, 1' })
        expect(entry.actions[0].tooltip).toEqual({ content: '3 boxes, 1 ticks' })
        expect(entry.actions[1].listName).toBe('Mark Progress: Find the ship')
    })

    it('uses deterministic subgroup ids without the nest separator', () => {
        const actor = makeCharacter({ items: [vow, connection, track] })
        const first = buildInventory(actor, ctx).map((e) => e.group.id)
        const second = buildInventory(actor, ctx).map((e) => e.group.id)
        expect(first).toEqual(second)
        for (const entry of buildInventory(actor, ctx)) {
            if (entry.parent) {
                expect(entry.group.id).not.toContain('_')
                expect(entry.group.type).toBeUndefined()
            }
        }
    })

    it('adds a create button to each track group, even when empty', () => {
        const entries = buildInventory(makeCharacter(), ctx)
        const creates = entries.filter((e) => e.group.id.startsWith('new'))
        expect(creates.map((e) => e.group.id)).toEqual(['newprogress', 'newvow', 'newconnection'])
        expect(creates[1].actions[0]).toMatchObject({
            id: 'newvow',
            encodedValue: 'createTrack|vow',
            name: '<< Create new vow >>'
        })
    })

    it('has no create-connection button on shared sheets', () => {
        const entries = buildInventory({ ...makeCharacter(), type: 'shared' }, ctx, { shared: true })
        expect(entries.map((e) => e.group.id)).not.toContain('newconnection')
        expect(entries.map((e) => e.group.id)).toContain('newvow')
    })

    it('lists starship tracks without track buttons', () => {
        const entries = buildInventory(makeCharacter({ items: [vow] }), ctx, { starship: true })
        expect(entries).toEqual([{ group: { id: 'vow', type: 'system' }, actions: [expect.objectContaining({ id: 'vow1' })] }])
    })

    it('groups assets by category, sorted by name', () => {
        const groups = byGroup(buildInventory(makeCharacter({ items: [companion, path] }), ctx))
        expect(groups.get('path')[0].actions.map((a) => a.name)).toEqual(['Ace'])
        expect(groups.get('companion')[0].actions.map((a) => a.name)).toEqual(['Banshee'])
    })

    it('sorts tracks by name', () => {
        const other = makeItem('vow0', 'Avenge', 'progress', { subtype: 'vow', current: 0 })
        const ids = buildInventory(makeCharacter({ items: [vow, other] }), ctx)
            .filter((e) => e.parent?.id === 'vow')
            .map((e) => e.group.id)
        expect(ids).toEqual(['vow0', 'vow1', 'newvow'])
    })

    it('shows the bondset only on the Ironsworn sheet', () => {
        expect(byGroup(buildInventory(makeCharacter({ items: [bondset] }), ctx)).has('bnd1')).toBe(false)

        const [entry] = byGroup(buildInventory(makeCharacter({ ironsworn: true, items: [bondset] }), ctx)).get('bnd1')
        expect(entry.parent.id).toBe('bondset')
        expect(entry.actions[0]).toMatchObject({ name: 'Bonds', info1: { text: '1, 1' } })
        expect(entry.actions[1]).toMatchObject({
            encodedValue: 'writeEpilogue|bnd1',
            tooltip: { content: 'Write Your Epilogue' }
        })
    })

    it('handles items without system data', () => {
        const broken = makeItem('x', 'Broken', 'progress', undefined)
        const entries = buildInventory(makeCharacter({ items: [broken] }), ctx)
        expect(byGroup(entries).get('x')[0].actions[0].info1).toEqual({ text: '0, 0' })
    })
})

describe('stats', () => {
    it('shows every stat with its value, including zero', () => {
        const [entry] = buildStats(makeCharacter(), ctx)
        expect(entry.group).toEqual({ id: 'stat', type: 'system' })
        expect(entry.actions.map((a) => [a.name, a.info1.text])).toEqual([
            ['Edge', '1'], ['Heart', '2'], ['Iron', '3'], ['Shadow', '0'], ['Wits', '2']
        ])
        expect(entry.actions[0]).toMatchObject({ listName: 'Stats: Edge', encodedValue: 'stat|edge' })
        expect(entry.actions[0].tooltip.content).toMatch(/Quickness/)
    })
})

describe('meters', () => {
    it('builds decrease, value and increase for each meter', () => {
        const groups = byGroup(buildMeters(makeCharacter(), ctx))
        expect([...groups.keys()]).toEqual(['health', 'spirit', 'supply', 'momentum'])
        const health = groups.get('health')[0].actions
        expect(health.map((a) => a.encodedValue)).toEqual(['meter|healthDecrease', 'meter|health', 'meter|healthIncrease'])
        expect(health.map((a) => a.info1.text)).toEqual(['', '5', ''])
        expect(health[0].tooltip).toEqual({ content: 'Decrease' })
        expect(health[2].tooltip).toEqual({ content: 'Increase' })
    })

    it('shows zero values', () => {
        const supply = byGroup(buildMeters(makeCharacter(), ctx)).get('supply')[0].actions
        expect(supply[1].info1.text).toBe('0')
    })

    it('adds the hold meter when the system setting is on', () => {
        const groups = byGroup(buildMeters(makeCharacter(), makeContext({ hold: true })))
        expect([...groups.keys()]).toEqual(['health', 'spirit', 'supply', 'hold', 'momentum'])
        expect(groups.get('hold')[0].actions[1].info1.text).toBe('4')
    })

    it('shows momentum reset and max', () => {
        const momentum = byGroup(buildMeters(makeCharacter(), ctx)).get('momentum')[0].actions
        expect(momentum.map((a) => [a.id, a.info1.text])).toEqual([
            ['momentumDecrease', ''], ['momentum', '2'], ['momentumIncrease', ''],
            ['momentumReset', '2'], ['momentumMax', '10']
        ])
        expect(momentum[3].name).toBe('Momentum Reset')
    })
})

describe('impacts', () => {
    it('uses Starforged impacts by default and marks active ones', () => {
        const groups = byGroup(buildImpacts(makeCharacter(), ctx))
        expect([...groups.keys()]).toEqual(['misfortune', 'lastingEffect', 'burden', 'vehicleTrouble'])
        const wounded = groups.get('misfortune')[0].actions[0]
        expect(wounded).toMatchObject({ id: 'wounded', encodedValue: 'impact|wounded', info1: { text: '\u{1F518}' } })
        expect(groups.get('misfortune')[0].actions[1].info1.text).toBe('')
    })

    it('uses Ironsworn debilities on the Ironsworn sheet', () => {
        const groups = byGroup(buildImpacts(makeCharacter({ ironsworn: true }), ctx))
        expect([...groups.keys()]).toEqual(['condition', 'bane', 'burden'])
    })

    it('uses vehicle troubles for starships', () => {
        const groups = byGroup(buildImpacts({ ...makeCharacter(), type: 'starship' }, ctx, true))
        expect([...groups.keys()]).toEqual(['vehicleTrouble'])
        expect(groups.get('vehicleTrouble')[0].actions.map((a) => a.id)).toEqual(['battered', 'cursed'])
    })
})

describe('legacies', () => {
    it('shows progress and a mark button for each legacy', () => {
        const groups = byGroup(buildLegacies(makeCharacter(), ctx))
        expect([...groups.keys()]).toEqual(['quest', 'bond', 'discovery'])
        const quest = groups.get('quest')[0].actions
        expect(quest[0]).toMatchObject({ name: 'Quests', listName: 'Legacies: Quests', info1: { text: '1, 2' } })
        expect(quest[1]).toMatchObject({ encodedValue: 'legacy|questsIncrease', tooltip: { content: 'Mark Progress' } })
        expect(groups.get('discovery')[0].actions[0].info1.text).toBe('10, 1')
    })
})

describe('moves', () => {
    it('shows only enabled rulesets', () => {
        expect(buildMoves(ctx)).toEqual([])
        const groups = byGroup(buildMoves(makeContext({ rulesets: new Set(['lodestar']) })))
        expect([...groups.keys()]).toEqual(['adventureMoveLodestar', 'sceneChallengeMoveLodestar'])
    })

    it('every move group exists', () => {
        const all = new Set(MOVE_RULESETS.map((r) => r.key))
        for (const entry of buildMoves(makeContext({ rulesets: all }))) {
            expect(GROUP[entry.group.id], entry.group.id).toBeDefined()
        }
    })

    it('prefers names from the compendium index', () => {
        const ruleset = MOVE_RULESETS.find((r) => r.key === 'classic')
        const moveNames = new Map([[ruleset.moves.faceDanger.uuid, 'Affronter le danger']])
        const [adventure] = buildMoves(makeContext({ rulesets: new Set(['classic']), moveNames }))
        expect(adventure.actions[0]).toMatchObject({
            name: 'Affronter le danger',
            encodedValue: 'moveClassic|faceDanger',
            listName: 'Moves (Ironsworn Classic): Affronter le danger'
        })
        expect(adventure.actions[1].name).toBe('Gather Information')
    })
})

describe('combat', () => {
    it('adds End Turn only on the token\'s turn', () => {
        expect(buildCombat(ctx)).toEqual([])
        const [entry] = buildCombat(makeContext({ isCurrentTurn: true }))
        expect(entry.group.id).toBe('combat')
        expect(entry.actions[0]).toMatchObject({ name: 'End Turn', encodedValue: 'utility|endTurn' })
    })
})

describe('buildActorActions', () => {
    const groupIds = (actor, context = ctx) => [...byGroup(buildActorActions(actor, context)).keys()]

    it('builds a Starforged character', () => {
        const ids = groupIds(makeCharacter())
        expect(ids).toEqual(expect.arrayContaining(['stat', 'health', 'misfortune', 'combatPosition', 'quest']))
        expect(ids).not.toContain('condition')
    })

    it('builds an Ironsworn character without legacies', () => {
        const ids = groupIds(makeCharacter({ ironsworn: true }))
        expect(ids).toContain('condition')
        expect(ids).not.toContain('quest')
    })

    it('builds a starship', () => {
        expect(groupIds({ ...makeCharacter(), type: 'starship' })).toEqual(['vehicleTrouble'])
    })

    it('builds shared and foe actors from their items', () => {
        expect(groupIds({ ...makeCharacter(), type: 'shared' })).toEqual(['newprogress', 'newvow'])
        expect(groupIds({ ...makeCharacter(), type: 'foe' })).toEqual(['newprogress', 'newvow', 'newconnection'])
    })

    it('builds nothing for other actor types', () => {
        expect(buildActorActions({ type: 'site' }, ctx)).toEqual([])
        expect(buildActorActions(null, ctx)).toEqual([])
    })

    it('every built group without a parent exists in the defaults', () => {
        const rulesets = new Set(MOVE_RULESETS.map((r) => r.key))
        const context = makeContext({ hold: true, rulesets, isCurrentTurn: true })
        const actors = [makeCharacter(), makeCharacter({ ironsworn: true }), { ...makeCharacter(), type: 'starship' }]
        for (const actor of actors) {
            for (const entry of buildActorActions(actor, context)) {
                const id = entry.parent?.id ?? entry.group.id
                expect(GROUP[id], id).toBeDefined()
            }
        }
    })

    it('gives every action a unique id within its group', () => {
        for (const entry of buildActorActions(makeCharacter(), makeContext({ rulesets: new Set(['starforged']) }))) {
            const ids = entry.actions.map((a) => a.id)
            expect(new Set(ids).size, entry.group.id).toBe(ids.length)
        }
    })
})
