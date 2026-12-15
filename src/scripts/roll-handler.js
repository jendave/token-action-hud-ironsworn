import { decodeAction } from './actions.js'
import { findMove, isMoveAction, openMove } from './moves.js'
import {
    combatPositionUpdate,
    impactUpdate,
    legacyUpdate,
    meterUpdate,
    newTrackData,
    parseMeterAction
} from './updates.js'

/**
 * @typedef {object} ActionEnvironment
 * @property {object} config                 The Foundry CONFIG object
 * @property {object} game                   The Foundry game object
 * @property {(key: string) => string} i18n  Localize a key
 */

async function update(actor, data) {
    if (data) await actor.update(data)
}

/**
 * Run a HUD action against an actor
 *
 * The HUD refreshes itself on the actor and item hooks that these updates fire, so nothing here re-renders it.
 * @param {object} actor              The actor
 * @param {object|null} token         The token
 * @param {string} actionTypeId       The action type
 * @param {string} actionId           The action id
 * @param {ActionEnvironment} env     Foundry globals, passed in so this can be tested
 * @returns {Promise<void>}
 */
export async function performAction(actor, token, actionTypeId, actionId, env) {
    const item = () => actor.items?.get(actionId)
    const preroll = env.config.IRONSWORN?.applications?.IronswornPrerollDialog

    switch (actionTypeId) {
        case 'item':
            await item()?.sheet?.render(true)
            return
        case 'stat':
            await preroll?.showForStat(actionId, actor)
            return
        case 'meter': {
            const step = parseMeterAction(actionId)
            if (step) return update(actor, meterUpdate(actor, step.meter, step.delta))
            if (actionId === 'momentumReset') return actor.system?.burnMomentum?.()
            if (actionId === 'momentum' || actionId === 'momentumMax') return
            await preroll?.showForStat(actionId, actor)
            return
        }
        case 'impact':
            return update(actor, impactUpdate(actor, actionId))
        case 'legacy':
            if (actionId.endsWith('Increase')) return update(actor, legacyUpdate(actor, actionId.replace(/Increase$/, '')))
            return
        case 'combatPosition':
            return update(actor, combatPositionUpdate(actionId))
        case 'markProgress':
            return item()?.system?.markProgress?.()
        case 'progressRoll':
            return item()?.system?.fulfill?.()
        case 'writeEpilogue':
            return item()?.system?.writeEpilogue?.()
        case 'createTrack': {
            const data = newTrackData(actionId, env.i18n)
            if (!data) return
            const [created] = await actor.createEmbeddedDocuments('Item', [data])
            await created?.sheet?.render(true)
            return
        }
        case 'utility':
            if (actionId === 'endTurn' && token && env.game.combat?.current?.tokenId === token.id) {
                await env.game.combat.nextTurn()
            }
            return
        default:
            if (isMoveAction(actionTypeId)) {
                const move = findMove(actionTypeId, actionId)
                if (move) await openMove(actor, move.uuid, { config: env.config })
            }
    }
}

/**
 * Create the RollHandler class on top of Token Action HUD Core's API
 * @param {object} api Token Action HUD Core's API (coreModule.api)
 * @returns {typeof api.RollHandler} The RollHandler class
 */
export function createRollHandler(api) {
    /**
     * Handles clicks on the HUD's system actions
     */
    return class RollHandler extends api.RollHandler {
        /**
         * Handle action click
         * Called by Token Action HUD Core when an action is left or right-clicked
         * @override
         * @param {object} event        The event
         * @param {string} encodedValue The encoded value
         */
        async handleActionClick(event, encodedValue) {
            const [actionTypeId, actionId] = decodeAction(encodedValue, this.delimiter)
            const actor = this.actor
            if (!actor) return

            if (actionTypeId === 'item' && this.isRenderItem()) {
                this.renderItem(actor, actionId)
                return
            }

            await performAction(actor, this.token, actionTypeId, actionId, {
                config: CONFIG,
                game,
                i18n: (key) => api.Utils.i18n(key)
            })
        }
    }
}
