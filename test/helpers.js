import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()

export function readJSON(file) {
    return JSON.parse(readFileSync(path.join(root, file), 'utf8'))
}

export function flatten(object, prefix = '', out = {}) {
    for (const [key, value] of Object.entries(object)) {
        if (value && typeof value === 'object') flatten(value, `${prefix}${key}.`, out)
        else out[`${prefix}${key}`] = value
    }
    return out
}

/** Snapshot of what the module uses from foundry-ironsworn (see script/ironsworn-snapshot.mjs). */
export const SYSTEM = readJSON('test/fixtures/ironsworn.json')

/** Keys provided by Token Action HUD Core 2.1 that this module uses. */
export const CORE_TRANSLATIONS = {
    'tokenActionHud.combat': 'Combat',
    'tokenActionHud.endTurn': 'End Turn',
    'tokenActionHud.token': 'Token',
    'tokenActionHud.utility': 'Utility'
}

export const TRANSLATIONS = {
    ...CORE_TRANSLATIONS,
    ...SYSTEM.i18n,
    ...flatten(readJSON('src/languages/en.json'))
}

export const i18n = (key) => TRANSLATIONS[key] ?? key

export const format = (key, data) => i18n(key).replace(/\{(\w+)\}/g, (match, name) => String(data?.[name] ?? match))

export const DELIMITER = '|'

export function makeContext(overrides = {}) {
    return {
        i18n,
        format,
        delimiter: DELIMITER,
        hold: false,
        rulesets: new Set(),
        moveNames: new Map(),
        isCurrentTurn: false,
        ...overrides
    }
}

export function makeItem(id, name, type, system = {}, extra = {}) {
    return {
        id,
        name,
        type,
        system,
        sheet: { render: async () => {} },
        ...extra
    }
}

export function makeCharacter({ ironsworn = false, items = [], system = {} } = {}) {
    return {
        type: 'character',
        flags: ironsworn ? { core: { sheetClass: 'ironsworn.IronswornCharacterSheetV2' } } : {},
        items: new Map(items.map((item) => [item.id, item])),
        system: {
            edge: 1,
            heart: 2,
            iron: 3,
            shadow: 0,
            wits: 2,
            health: { value: 5, min: 0, max: 5 },
            spirit: { value: 3, min: 0, max: 5 },
            supply: { value: 0, min: 0, max: 5 },
            hold: { value: 4, min: 0, max: 5 },
            momentum: { value: 2, min: -6, max: 10 },
            momentumMax: 10,
            momentumReset: 2,
            combatPosition: 'inControl',
            legacies: { quests: 6, bonds: 0, discoveries: 41 },
            debility: { wounded: true, shaken: false },
            ...system
        }
    }
}

/** Group entries by group id, for easy assertions. */
export function byGroup(entries) {
    const map = new Map()
    for (const entry of entries) {
        if (!map.has(entry.group.id)) map.set(entry.group.id, [])
        map.get(entry.group.id).push(entry)
    }
    return map
}

/** Minimal stand-ins for Token Action HUD Core's API classes. */
export function makeCoreApi() {
    class ActionHandler {
        constructor() {
            this.delimiter = DELIMITER
            this.added = []
            this.groups = []
        }

        addGroup(group, parent) {
            this.groups.push({ group, parent })
        }

        addActions(actions, group) {
            this.added.push({ group, actions })
        }
    }

    class RollHandler {
        constructor() {
            this.delimiter = DELIMITER
            this.rightClick = false
            this.rendered = []
        }

        isRenderItem() {
            return this.rightClick
        }

        renderItem(actor, itemId) {
            this.rendered.push(itemId)
        }
    }

    class SystemManager {}

    return {
        ActionHandler,
        RollHandler,
        SystemManager,
        Logger: { debug: () => {} },
        Utils: { i18n }
    }
}
