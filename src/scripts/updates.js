/**
 * Pure helpers that turn a HUD click into actor update data.
 */
import { ADJUSTABLE_METERS } from './constants.js'

const METER_ACTION = new RegExp(`^(${ADJUSTABLE_METERS.join('|')})(Increase|Decrease)$`)

/**
 * Parse a meter button id such as 'healthIncrease'
 * @param {string} actionId The action id
 * @returns {{meter: string, delta: number} | null} The meter and step, or null when it is not a meter button
 */
export function parseMeterAction(actionId) {
    const match = METER_ACTION.exec(actionId ?? '')
    if (!match) return null
    return { meter: match[1], delta: match[2] === 'Increase' ? 1 : -1 }
}

/**
 * Update data to move a condition meter or momentum by one step
 * Increases stop at the maximum (for momentum, the character's current maximum, which impacts lower) and decreases
 * stop at the minimum. A step never moves the value the other way, even when it is already past a bound.
 * @param {object} actor  The actor
 * @param {string} meter  The meter id (health, spirit, supply, hold, momentum)
 * @param {number} delta  The step (+1 or -1)
 * @returns {object|null} Update data, or null when the value would not change
 */
export function meterUpdate(actor, meter, delta) {
    const current = actor.system?.[meter]
    if (typeof current?.value !== 'number') return null
    const min = current.min ?? 0
    let max = current.max ?? Infinity
    if (meter === 'momentum' && typeof actor.system.momentumMax === 'number') {
        max = Math.min(max, actor.system.momentumMax)
    }
    const value = delta > 0 ? Math.min(current.value + delta, max) : Math.max(current.value + delta, min)
    if (delta > 0 ? value <= current.value : value >= current.value) return null
    return { [`system.${meter}.value`]: value }
}

/**
 * Update data to mark one tick on a legacy track
 * Legacy tracks have no maximum: in Starforged they keep counting after the first ten boxes fill.
 * @param {object} actor  The actor
 * @param {string} legacy The legacy track (quests, bonds, discoveries)
 * @returns {object}      Update data
 */
export function legacyUpdate(actor, legacy) {
    const current = Math.max(0, Number(actor.system?.legacies?.[legacy]) || 0)
    return { [`system.legacies.${legacy}`]: current + 1 }
}

/**
 * Update data to toggle an impact (debility)
 * @param {object} actor  The actor
 * @param {string} impact The impact id
 * @returns {object}
 */
export function impactUpdate(actor, impact) {
    return { [`system.debility.${impact}`]: !actor.system?.debility?.[impact] }
}

/**
 * Update data to set the combat position
 * @param {string} position The combat position (inControl, inABadSpot, none)
 * @returns {object}
 */
export function combatPositionUpdate(position) {
    return { 'system.combatPosition': position }
}

const TRACK_SUBTYPES = { progress: 'progress', vow: 'vow', connection: 'bond' }

/**
 * Icons the Ironsworn system gives new tracks from its own sheet buttons. Without an explicit image, Foundry would
 * use its default item-bag icon.
 */
const ICONS = 'systems/foundry-ironsworn/assets/icons'
export const TRACK_ICONS = {
    progress: `${ICONS}/fast-forward-button.svg`,
    vow: `${ICONS}/spikes-half.svg`,
    connection: `${ICONS}/shaking-hands.svg`
}

/**
 * Item data for a new progress track
 * @param {string} kind                 The track kind (progress, vow, connection)
 * @param {(key: string) => string} i18n Localize a key
 * @returns {object|null}                Item creation data, or null for an unknown kind
 */
export function newTrackData(kind, i18n) {
    const subtype = TRACK_SUBTYPES[kind]
    if (!subtype) return null
    return {
        name: i18n(`tokenActionHud.ironsworn.newTrack.${kind}.name`),
        type: 'progress',
        img: TRACK_ICONS[kind],
        system: { subtype },
        sort: 9000000
    }
}
