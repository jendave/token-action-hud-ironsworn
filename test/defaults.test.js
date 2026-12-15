import { describe, expect, it } from 'vitest'
import { GROUP } from '../src/scripts/constants.js'
import { buildDefaults } from '../src/scripts/defaults.js'
import { i18n } from './helpers.js'

function subgroups(defaults) {
    return defaults.layout.flatMap((nest) => nest.groups.map((group) => ({ nest, group })))
}

describe('default layout', () => {
    const defaults = buildDefaults(i18n)

    it('has no undefined groups', () => {
        for (const { nest, group } of subgroups(defaults)) {
            expect(group.id, group.nestId).toBeTruthy()
            expect(group.name, group.nestId).toBeTruthy()
            expect(group.nestId).toBe(`${nest.id}_${group.id}`)
            expect(GROUP[group.id], group.nestId).toBeDefined()
        }
    })

    it('uses unique nest ids', () => {
        const ids = [...defaults.layout.map((n) => n.nestId), ...subgroups(defaults).map(({ group }) => group.nestId)]
        expect(new Set(ids).size).toBe(ids.length)
    })

    it('places every group in the layout', () => {
        const placed = new Set(subgroups(defaults).map(({ group }) => group.id))
        expect(Object.keys(GROUP).filter((id) => !placed.has(id))).toEqual([])
    })

    it('localizes names', () => {
        const stat = defaults.groups.find((g) => g.id === 'stat')
        expect(stat).toMatchObject({ name: 'Stats', listName: 'Group: Stats' })
        expect(defaults.layout.find((n) => n.id === 'moveStarforged').name).toBe('Moves Starforged')
        expect(defaults.layout.find((n) => n.id === 'utility').groups.map((g) => g.name)).toEqual(['Token', 'Combat'])
    })

    it('does not change the shared group constants', () => {
        buildDefaults(() => 'translated')
        expect(GROUP.stat.name).toBe('IRONSWORN.Stats')
        expect(GROUP.stat.listName).toBeUndefined()
    })
})
