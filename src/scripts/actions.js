/**
 * Pure builders for the HUD's system actions. Nothing here touches Foundry or Token Action HUD Core globals:
 * the action handler passes in the actor and a context, and receives a list of groups to add.
 */
import {
    ACTION_TYPE,
    COMBAT_POSITION,
    IMPACTS_IS,
    IMPACTS_SF,
    IMPACTS_STARSHIP,
    IRONSWORN_SHEET_CLASS,
    ITEM_TYPE,
    LEGACIES,
    METERS_IS,
    METERS_SUNDERED_ISLES,
    MODULE_IRONSWORN,
    MOVE_RULESETS,
    STATS
} from './constants.js'

/**
 * @typedef {object} BuildContext
 * @property {(key: string) => string} i18n                        Localize a key
 * @property {(key: string, data: object) => string} format         Localize a key with placeholders
 * @property {string} delimiter                                     Token Action HUD Core's encoded value delimiter
 * @property {boolean} [hold]                                       Whether the system's hold meter is enabled
 * @property {Set<string>} [rulesets]                               Enabled ruleset keys (classic, starforged, …)
 * @property {Map<string, string>} [moveNames]                      Move names from the system's compendium index
 * @property {boolean} [isCurrentTurn]                              Whether it is the selected token's combat turn
 */

/**
 * @typedef {object} GroupEntry
 * @property {object} group    The group to add the actions to
 * @property {object} [parent] When set, `group` is a derived subgroup of this group and must be created first
 * @property {object[]} actions Token Action HUD action data
 */

export const SUPPORTED_ACTOR_TYPES = ['character', 'starship', 'shared', 'foe']

const DECREASE = '\u23F4'
const INCREASE = '\u23F5'
const PROGRESS_ROLL = '\u23ED'
const MARKED = '\u{1F518}'
const NBSP = '\u00A0'

const TRACK_GROUPS = ['progress', 'vow', 'connection']

const ASSET_CATEGORY_TYPES = {
    Path: 'path',
    Companion: 'companion',
    'Combat Talent': 'combatTalent',
    Ritual: 'ritual',
    Deed: 'deed',
    Module: 'module',
    'Command Vehicle': 'commandVehicle',
    'Support Vehicle': 'supportVehicle'
}

/**
 * Join an action type and id into Token Action HUD's encoded value
 * @param {string} actionTypeId The action type
 * @param {string} actionId     The action id
 * @param {string} delimiter    The delimiter
 * @returns {string}            The encoded value
 */
export function encodeAction(actionTypeId, actionId, delimiter) {
    return `${actionTypeId}${delimiter}${actionId}`
}

/**
 * Split an encoded value into its action type and id. Only the first delimiter splits, so ids may contain it.
 * @param {string} encodedValue The encoded value
 * @param {string} delimiter    The delimiter
 * @returns {[string, string]}  The action type and action id
 */
export function decodeAction(encodedValue, delimiter) {
    const value = String(encodedValue ?? '')
    const index = value.indexOf(delimiter)
    if (index < 0) return [value, '']
    return [value.slice(0, index), value.slice(index + delimiter.length)]
}

/**
 * Upper-case the first character
 * @param {string} text The text
 * @returns {string}    The text with a capital first letter
 */
export function capitalize(text) {
    if (!text) return ''
    return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Whether the actor uses the Ironsworn (classic) character sheet
 * @param {object} actor The actor
 * @returns {boolean}
 */
export function isIronswornSheet(actor) {
    return actor?.flags?.core?.sheetClass === IRONSWORN_SHEET_CLASS
}

/**
 * Read the Ironsworn system settings the HUD depends on
 * @param {object} settings The game settings (game.settings)
 * @returns {{hold: boolean, rulesets: Set<string>}}
 */
export function readSystemSettings(settings) {
    const get = (key) => {
        try {
            return Boolean(settings.get(MODULE_IRONSWORN.ID, key))
        } catch {
            return false
        }
    }
    return {
        hold: get('character-hold'),
        rulesets: new Set(MOVE_RULESETS.map(({ key }) => key).filter((key) => get(`ruleset-${key}`)))
    }
}

/**
 * The HUD group an item belongs to
 * @param {object} item The item
 * @returns {string}    The item group type
 */
export function itemGroupType(item) {
    if (item.type === 'progress') {
        if (item.system?.subtype === 'vow') return 'vow'
        if (item.system?.subtype === 'bond') return 'connection'
        return 'progress'
    }
    if (item.type === 'asset') return ASSET_CATEGORY_TYPES[item.system?.category] ?? 'asset'
    return item.type
}

/**
 * Split a number of progress ticks into whole boxes and remaining ticks
 * @param {number} ticks The ticks (four per box)
 * @returns {{boxes: number, ticks: number}}
 */
export function progressBoxes(ticks) {
    const value = Math.max(0, Math.floor(Number(ticks) || 0))
    return { boxes: Math.floor(value / 4), ticks: value % 4 }
}

function progressInfo(ticks, ctx) {
    const { boxes, ticks: rest } = progressBoxes(ticks)
    return {
        info1: { text: `${boxes},${NBSP}${rest}` },
        tooltip: { content: ctx.format('tokenActionHud.ironsworn.progress.tooltip', { boxes, ticks: rest }) }
    }
}

function action(ctx, actionTypeId, id, name, extra = {}) {
    const typeName = ACTION_TYPE[actionTypeId] ? ctx.i18n(ACTION_TYPE[actionTypeId]) : ''
    return {
        id,
        name,
        listName: typeName ? `${typeName}: ${name}` : name,
        encodedValue: encodeAction(actionTypeId, id, ctx.delimiter),
        ...extra
    }
}

function subgroup(id) {
    return { id, settings: { showTitle: false } }
}

function sortedItems(actor) {
    const items = actor.items?.values ? [...actor.items.values()] : [...(actor.items ?? [])]
    return items.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
}

/**
 * Build item actions: assets, progress tracks, vows, connections and the bondset
 * @param {object} actor             The actor
 * @param {BuildContext} ctx          The build context
 * @param {object} [options]
 * @param {boolean} [options.shared]   Shared sheet: no "create connection" button
 * @param {boolean} [options.starship] Starship: tracks are listed without track buttons
 * @returns {GroupEntry[]}
 */
export function buildInventory(actor, ctx, { shared = false, starship = false } = {}) {
    const byType = new Map(TRACK_GROUPS.map((type) => [type, []]))
    for (const item of sortedItems(actor)) {
        if (item.type === 'bondset' && !isIronswornSheet(actor)) continue
        const type = itemGroupType(item)
        if (!byType.has(type)) byType.set(type, [])
        byType.get(type).push(item)
    }

    const entries = []
    for (const [type, items] of byType) {
        const groupId = ITEM_TYPE[type]?.groupId
        if (!groupId) continue
        const group = { id: groupId, type: 'system' }

        const actions = items.map((item) => {
            const name = item.type === 'bondset' ? ctx.i18n('IRONSWORN.ITEMS.TypeBond') : item.name
            let extra = {}
            if (TRACK_GROUPS.includes(type)) extra = progressInfo(item.system?.current, ctx)
            else if (item.type === 'bondset') extra = progressInfo(item.system?.bonds?.length, ctx)
            return action(ctx, 'item', item.id, name, extra)
        })

        if (TRACK_GROUPS.includes(groupId) && !starship) {
            for (const item of actions) {
                entries.push({
                    parent: group,
                    group: subgroup(item.id),
                    actions: [
                        item,
                        trackButton(ctx, 'markProgress', item, INCREASE, 'IRONSWORN.MarkProgress'),
                        trackButton(ctx, 'progressRoll', item, PROGRESS_ROLL, 'IRONSWORN.ProgressRoll')
                    ]
                })
            }
            if (!shared || groupId !== 'connection') {
                const label = ctx.i18n(`tokenActionHud.ironsworn.newTrack.${groupId}.label`)
                entries.push({
                    parent: group,
                    group: subgroup(`new${groupId}`),
                    actions: [{
                        ...action(ctx, 'createTrack', groupId, label, { tooltip: { content: label } }),
                        id: `new${groupId}`
                    }]
                })
            }
        } else if (groupId === 'bondset') {
            for (const item of actions) {
                entries.push({
                    parent: group,
                    group: subgroup(item.id),
                    actions: [
                        item,
                        trackButton(ctx, 'writeEpilogue', item, PROGRESS_ROLL, 'tokenActionHud.ironsworn.writeEpilogue')
                    ]
                })
            }
        } else if (actions.length) {
            entries.push({ group, actions })
        }
    }
    return entries
}

function trackButton(ctx, actionTypeId, item, symbol, tooltipKey) {
    return {
        id: `${item.id}_${actionTypeId}`,
        name: symbol,
        listName: `${ctx.i18n(tooltipKey)}: ${item.name}`,
        encodedValue: encodeAction(actionTypeId, item.id, ctx.delimiter),
        tooltip: { content: ctx.i18n(tooltipKey) }
    }
}

/**
 * Build stat actions (edge, heart, iron, shadow, wits)
 * @param {object} actor    The actor
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildStats(actor, ctx) {
    const actions = Object.entries(STATS).map(([id, stat]) => action(ctx, 'stat', id, capitalize(ctx.i18n(stat.name)), {
        info1: { text: String(actor.system?.[id] ?? '') },
        tooltip: { content: ctx.i18n(stat.description) }
    }))
    return [{ group: { id: 'stat', type: 'system' }, actions }]
}

/**
 * Group entries of a constants table by their groupId, keeping table order
 * @param {object} table               Entries keyed by id, each with a groupId
 * @param {(id: string, entry: object) => object} toAction Build the action for one entry
 * @returns {GroupEntry[]}
 */
function groupTable(table, toAction) {
    const groups = new Map()
    for (const [id, entry] of Object.entries(table)) {
        if (!groups.has(entry.groupId)) groups.set(entry.groupId, [])
        groups.get(entry.groupId).push(toAction(id, entry))
    }
    return [...groups].map(([id, actions]) => ({ group: { id, type: 'system' }, actions }))
}

/**
 * Build legacy track actions (Starforged characters)
 * @param {object} actor    The actor
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildLegacies(actor, ctx) {
    return groupTable(LEGACIES, (id, legacy) => {
        if (id.endsWith('Increase')) {
            return action(ctx, 'legacy', id, INCREASE, { tooltip: { content: ctx.i18n('IRONSWORN.MarkProgress') } })
        }
        return action(ctx, 'legacy', id, capitalize(ctx.i18n(legacy.name)), progressInfo(actor.system?.legacies?.[id], ctx))
    })
}

function meterText(value) {
    if (value === 0) return '0'
    return value ? String(value) : ''
}

/**
 * Build condition meter and momentum actions
 * @param {object} actor    The actor
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildMeters(actor, ctx) {
    const meters = ctx.hold ? METERS_SUNDERED_ISLES : METERS_IS
    return groupTable(meters, (id, meter) => {
        let tooltip = meter.description ? { content: ctx.i18n(meter.description) } : undefined
        if (meter.name === DECREASE) tooltip = { content: ctx.i18n('tokenActionHud.ironsworn.decrease') }
        if (meter.name === INCREASE) tooltip = { content: ctx.i18n('tokenActionHud.ironsworn.increase') }

        let value
        if (id === 'momentumMax' || id === 'momentumReset') value = actor.system?.[id]
        else if (id === meter.groupId) value = actor.system?.[id]?.value
        const name = meter.name === DECREASE || meter.name === INCREASE ? meter.name : capitalize(ctx.i18n(meter.name))
        return action(ctx, 'meter', id, name, { info1: { text: meterText(value) }, tooltip })
    })
}

/**
 * Build impact (debility) toggles
 * @param {object} actor        The actor
 * @param {BuildContext} ctx     The build context
 * @param {boolean} [starship]   Whether the actor is a starship
 * @returns {GroupEntry[]}
 */
export function buildImpacts(actor, ctx, starship = false) {
    let impacts = IMPACTS_SF
    if (isIronswornSheet(actor)) impacts = IMPACTS_IS
    else if (starship) impacts = IMPACTS_STARSHIP
    return groupTable(impacts, (id, impact) => action(ctx, 'impact', id, capitalize(ctx.i18n(impact.name)), {
        info1: { text: actor.system?.debility?.[id] ? MARKED : '' },
        tooltip: { content: ctx.i18n(impact.description) }
    }))
}

/**
 * Build combat position toggles
 * @param {object} actor    The actor
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildCombatPosition(actor, ctx) {
    return groupTable(COMBAT_POSITION, (id, position) => action(ctx, 'combatPosition', id,
        capitalize(ctx.i18n(position.name)), {
            info1: { text: actor.system?.combatPosition === id ? MARKED : '' },
            tooltip: { content: ctx.i18n(position.description) }
        }))
}

/**
 * Build move actions for every enabled ruleset
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildMoves(ctx) {
    const entries = []
    const moveLabel = ctx.i18n('IRONSWORN.ITEMS.TypeMove')
    for (const ruleset of MOVE_RULESETS) {
        if (!ctx.rulesets?.has(ruleset.key)) continue
        const prefix = `${moveLabel} (${ctx.i18n(`IRONSWORN.RULESETS.${ruleset.key}`)})`
        entries.push(...groupTable(ruleset.moves, (id, move) => {
            const name = ctx.moveNames?.get(move.uuid) ?? move.name
            return {
                id,
                name,
                listName: `${prefix}: ${name}`,
                encodedValue: encodeAction(ruleset.actionTypeId, id, ctx.delimiter)
            }
        }))
    }
    return entries
}

/**
 * Build the End Turn action when it is the token's turn
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}
 */
export function buildCombat(ctx) {
    if (!ctx.isCurrentTurn) return []
    const name = ctx.i18n('tokenActionHud.endTurn')
    return [{ group: { id: 'combat', type: 'system' }, actions: [action(ctx, 'utility', 'endTurn', name)] }]
}

/**
 * Build every system action for an actor
 * @param {object} actor    The actor
 * @param {BuildContext} ctx The build context
 * @returns {GroupEntry[]}  Empty when the actor type is not supported
 */
export function buildActorActions(actor, ctx) {
    switch (actor?.type) {
        case 'character':
            return [
                ...buildInventory(actor, ctx),
                ...buildStats(actor, ctx),
                ...buildMeters(actor, ctx),
                ...buildImpacts(actor, ctx),
                ...buildCombatPosition(actor, ctx),
                ...buildMoves(ctx),
                ...(isIronswornSheet(actor) ? [] : buildLegacies(actor, ctx)),
                ...buildCombat(ctx)
            ]
        case 'starship':
            return [
                ...buildInventory(actor, ctx, { starship: true }),
                ...buildImpacts(actor, ctx, true),
                ...buildCombat(ctx)
            ]
        case 'shared':
            return buildInventory(actor, ctx, { shared: true })
        case 'foe':
            return [...buildInventory(actor, ctx), ...buildCombat(ctx)]
        default:
            return []
    }
}
