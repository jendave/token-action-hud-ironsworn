import { createActionHandler } from './action-handler.js'
import { MODULE, REQUIRED_CORE_MODULE_VERSION } from './constants.js'
import { createRollHandler } from './roll-handler.js'
import { createSystemManager } from './system-manager.js'

/**
 * Register this module with Token Action HUD Core
 * Builds the handler classes on top of Core's API, publishes them on this module's `api` and tells Core the
 * system module is ready.
 * @param {object} coreModule Token Action HUD Core's module, with its `api`
 * @returns {object}          This module's API
 */
export function register(coreModule) {
    const api = coreModule.api
    const ActionHandler = createActionHandler(api)
    const RollHandler = createRollHandler(api)
    const SystemManager = createSystemManager(api, { ActionHandler, RollHandler })

    const module = game.modules.get(MODULE.ID)
    module.api = {
        requiredCoreModuleVersion: REQUIRED_CORE_MODULE_VERSION,
        SystemManager
    }
    Hooks.call('tokenActionHudSystemReady', module)
    return module.api
}

Hooks.once('tokenActionHudCoreApiReady', register)
