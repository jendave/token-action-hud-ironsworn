/**
 * Move lookups and the move sheet.
 */
import { MOVE_RULESETS } from './constants.js'

/**
 * Find a move by the action type of its ruleset and its id
 * @param {string} actionTypeId The ruleset action type (moveClassic, moveStarforged, …)
 * @param {string} moveId       The move id
 * @returns {object|undefined}  The move entry from the constants
 */
export function findMove(actionTypeId, moveId) {
    const ruleset = MOVE_RULESETS.find((r) => r.actionTypeId === actionTypeId)
    return ruleset && Object.hasOwn(ruleset.moves, moveId) ? ruleset.moves[moveId] : undefined
}

/**
 * Whether the action type opens a move
 * @param {string} actionTypeId The action type
 * @returns {boolean}
 */
export function isMoveAction(actionTypeId) {
    return MOVE_RULESETS.some((r) => r.actionTypeId === actionTypeId)
}

/**
 * Compendium pack ids that hold the HUD's moves, e.g. 'foundry-ironsworn.starforgedmoves'
 * @returns {string[]}
 */
export function movePackIds() {
    const ids = new Set()
    for (const ruleset of MOVE_RULESETS) {
        for (const move of Object.values(ruleset.moves)) {
            const [, packId] = /^Compendium\.([^.]+\.[^.]+)\./.exec(move.uuid) ?? []
            if (packId) ids.add(packId)
        }
    }
    return [...ids]
}

/**
 * Read move names from the system's compendium indexes, so the HUD uses the same (possibly translated) names as
 * the system's move sheet. Packs that are missing or fail to load are skipped; the HUD then uses its built-in names.
 * @param {object} packs               The compendium collection (game.packs)
 * @param {(message: string, error?: unknown) => void} [onError] Called when a pack index cannot be read
 * @returns {Promise<Map<string, string>>} Move names keyed by UUID
 */
export async function loadMoveNames(packs, onError = () => {}) {
    const names = new Map()
    await Promise.all(movePackIds().map(async (packId) => {
        const pack = packs?.get(packId)
        if (!pack) return
        try {
            const index = await pack.getIndex()
            for (const entry of index) {
                if (entry?.name) names.set(entry.uuid ?? `Compendium.${packId}.Item.${entry._id}`, entry.name)
            }
        } catch (error) {
            onError(`Could not read the move index of ${packId}`, error)
        }
    }))
    return names
}

/**
 * 'highlightMove' listeners a move sheet adds: one in the sheet itself (switches to the moves tab) and one in the
 * move list (expands and highlights the move), which only registers once the move list has loaded.
 */
const MOVE_SHEET_LISTENERS = 2

function handlerCount(emitter, event) {
    return emitter?.all?.get(event)?.length ?? 0
}

/**
 * Open the actor's move sheet and highlight a move
 *
 * The system's move sheet loads its move list asynchronously and only listens for 'highlightMove' once that is
 * done. When the sheet was closed, wait until it has added its listeners before emitting, instead of guessing a delay.
 * @param {object} actor   The actor
 * @param {string} uuid    The move UUID
 * @param {object} options
 * @param {object} options.config     The Foundry CONFIG object
 * @param {number} [options.timeout]  Longest wait for the sheet to be ready, in ms
 * @param {number} [options.interval] Polling interval, in ms
 * @returns {Promise<void>}
 */
export async function openMove(actor, uuid, { config, timeout = 5000, interval = 50 }) {
    const { emitter, applications } = config.IRONSWORN
    actor.moveSheet ||= new applications.SFCharacterMoveSheet(actor, { left: 200 })
    const sheet = actor.moveSheet
    const wasRendered = Boolean(sheet.rendered)
    const listeners = handlerCount(emitter, 'highlightMove')

    await sheet.render(true)

    if (!wasRendered) {
        const deadline = Date.now() + timeout
        while (handlerCount(emitter, 'highlightMove') < listeners + MOVE_SHEET_LISTENERS && Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, interval))
        }
        // The sheet's listener runs nextTick() before it scrolls; one more frame lets the list finish rendering.
        await new Promise((resolve) => setTimeout(resolve, interval))
    }
    emitter.emit('highlightMove', uuid)
}
