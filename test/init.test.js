/**
 * Smoke test of the hook wiring with a fake Token Action HUD Core API.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MODULE, REQUIRED_CORE_MODULE_VERSION } from '../src/scripts/constants.js'
import { format, makeCharacter, makeCoreApi, makeItem } from './helpers.js'

function installGlobals() {
    const hooks = { once: vi.fn(), on: vi.fn(), call: vi.fn(), callAll: vi.fn() }
    const module = { id: MODULE.ID }
    vi.stubGlobal('Hooks', hooks)
    vi.stubGlobal('game', {
        modules: new Map([[MODULE.ID, module]]),
        settings: { get: (namespace, key) => key === 'ruleset-starforged' },
        i18n: { format },
        packs: new Map(),
        combat: null
    })
    vi.stubGlobal('CONFIG', { IRONSWORN: { applications: { IronswornPrerollDialog: { showForStat: vi.fn() } } } })
    return { hooks, module }
}

describe('init', () => {
    let globals
    beforeEach(() => {
        vi.resetModules()
        globals = installGlobals()
    })
    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('registers once on tokenActionHudCoreApiReady', async () => {
        const { register } = await import('../src/scripts/init.js')
        expect(globals.hooks.once).toHaveBeenCalledWith('tokenActionHudCoreApiReady', register)
        expect(globals.hooks.on).not.toHaveBeenCalled()
    })

    it('publishes the API and tells Core the system module is ready', async () => {
        const { register } = await import('../src/scripts/init.js')
        const api = register({ api: makeCoreApi() })
        expect(globals.module.api).toBe(api)
        expect(api.requiredCoreModuleVersion).toBe(REQUIRED_CORE_MODULE_VERSION)
        expect(globals.hooks.call).toHaveBeenCalledWith('tokenActionHudSystemReady', globals.module)
    })

    it('builds actions and handles clicks through the Core classes', async () => {
        const { register } = await import('../src/scripts/init.js')
        const coreApi = makeCoreApi()
        const manager = new (register({ api: coreApi }).SystemManager)()

        const vow = makeItem('vow1', 'Find the ship', 'progress', { subtype: 'vow', current: 4 })
        const actor = makeCharacter({ items: [vow] })
        actor.update = vi.fn(async () => {})

        const actionHandler = manager.getActionHandler()
        actionHandler.actor = actor
        await actionHandler.buildSystemActions([])
        const groupIds = actionHandler.added.map((entry) => entry.group.id)
        expect(groupIds).toEqual(expect.arrayContaining(['vow1', 'stat', 'health', 'sessionMoveStarforged']))
        expect(actionHandler.groups.find((g) => g.group.id === 'vow1').parent.id).toBe('vow')

        const rollHandler = manager.getRollHandler('core')
        rollHandler.actor = actor
        await rollHandler.handleActionClick({}, 'meter|spiritIncrease')
        expect(actor.update).toHaveBeenCalledWith({ 'system.spirit.value': 4 })

        rollHandler.rightClick = true
        await rollHandler.handleActionClick({}, 'item|vow1')
        expect(rollHandler.rendered).toEqual(['vow1'])

        // The HUD refreshes from Core's own hooks; clicks must not re-run the Core API hook.
        const reregistered = globals.hooks.call.mock.calls.filter(([name]) => name === 'tokenActionHudCoreApiReady')
        expect(reregistered).toEqual([])
        expect(globals.hooks.call.mock.calls.map(([name]) => name)).toEqual(['tokenActionHudSystemReady'])
    })

    it('builds nothing without a single supported actor', async () => {
        const { register } = await import('../src/scripts/init.js')
        const manager = new (register({ api: makeCoreApi() }).SystemManager)()
        const actionHandler = manager.getActionHandler()
        actionHandler.actor = null
        await actionHandler.buildSystemActions([])
        actionHandler.actor = { type: 'site' }
        await actionHandler.buildSystemActions([])
        expect(actionHandler.added).toEqual([])

        const rollHandler = manager.getRollHandler('core')
        rollHandler.actor = null
        await expect(rollHandler.handleActionClick({}, 'meter|spiritIncrease')).resolves.toBeUndefined()
    })

    it('offers the Ironsworn roll handler, style and defaults', async () => {
        const { register } = await import('../src/scripts/init.js')
        const manager = new (register({ api: makeCoreApi() }).SystemManager)()
        expect(manager.getAvailableRollHandlers()).toEqual({ core: 'Core Ironsworn' })
        expect(manager.registerStyles().template).toMatchObject({ file: 'tah-ironsworn', moduleId: MODULE.ID, name: 'Ironsworn' })
        expect((await manager.registerDefaults()).layout.length).toBeGreaterThan(0)
    })
})
