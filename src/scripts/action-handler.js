import { SUPPORTED_ACTOR_TYPES, buildActorActions, readSystemSettings } from './actions.js'
import { loadMoveNames } from './moves.js'

/**
 * Create the ActionHandler class on top of Token Action HUD Core's API
 * @param {object} api Token Action HUD Core's API (coreModule.api)
 * @returns {typeof api.ActionHandler} The ActionHandler class
 */
export function createActionHandler(api) {
    let moveNames = null

    /**
     * Builds the HUD's system actions for the selected token
     */
    return class ActionHandler extends api.ActionHandler {
        /**
         * Build system actions
         * Called by Token Action HUD Core
         * @override
         * @param {string[]} groupIds The group ids on the HUD
         */
        async buildSystemActions(groupIds) {
            const actor = this.actor
            if (!SUPPORTED_ACTOR_TYPES.includes(actor?.type)) return

            moveNames ??= loadMoveNames(game.packs, (message, error) => api.Logger.debug(message, error))

            const ctx = {
                i18n: (key) => api.Utils.i18n(key),
                format: (key, data) => game.i18n.format(key, data),
                delimiter: this.delimiter,
                ...readSystemSettings(game.settings),
                moveNames: await moveNames,
                isCurrentTurn: Boolean(this.token) && game.combat?.current?.tokenId === this.token.id
            }

            for (const { group, parent, actions } of buildActorActions(actor, ctx)) {
                if (parent) this.addGroup(group, parent)
                this.addActions(actions, group)
            }
        }
    }
}
