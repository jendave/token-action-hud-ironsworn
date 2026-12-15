import { MODULE } from './constants.js'
import { buildDefaults } from './defaults.js'

/**
 * Create the SystemManager class on top of Token Action HUD Core's API
 * @param {object} api                    Token Action HUD Core's API (coreModule.api)
 * @param {object} handlers
 * @param {Function} handlers.ActionHandler The ActionHandler class
 * @param {Function} handlers.RollHandler   The RollHandler class
 * @returns {typeof api.SystemManager}      The SystemManager class
 */
export function createSystemManager(api, { ActionHandler, RollHandler }) {
    /**
     * Connects the Ironsworn handlers, layout and style to Token Action HUD Core
     */
    return class SystemManager extends api.SystemManager {
        /**
         * Returns an instance of the ActionHandler to Token Action HUD Core
         * @override
         * @returns {object} The ActionHandler instance
         */
        getActionHandler() {
            return new ActionHandler()
        }

        /**
         * Returns the roll handlers offered in Token Action HUD Core's Roll Handler setting
         * @override
         * @returns {object} The available roll handlers
         */
        getAvailableRollHandlers() {
            return { core: api.Utils.i18n('tokenActionHud.ironsworn.rollHandler') }
        }

        /**
         * Returns an instance of the RollHandler to Token Action HUD Core
         * @override
         * @param {string} rollHandlerId The roll handler ID
         * @returns {object}             The RollHandler instance
         */
        getRollHandler(rollHandlerId) {
            return new RollHandler()
        }

        /**
         * Returns the default layout and groups to Token Action HUD Core
         * @override
         * @returns {Promise<object>} The default layout and groups
         */
        async registerDefaults() {
            return buildDefaults((key) => api.Utils.i18n(key))
        }

        /**
         * Returns styles to Token Action HUD Core
         * @override
         * @returns {object} The TAH system styles
         */
        registerStyles() {
            return {
                template: {
                    class: 'tah-style-template-style',
                    file: 'tah-ironsworn',
                    moduleId: MODULE.ID,
                    name: api.Utils.i18n('tokenActionHud.ironsworn.style')
                }
            }
        }
    }
}
