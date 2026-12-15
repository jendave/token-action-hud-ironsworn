/**
 * Checks this module against a snapshot of the Ironsworn system (test/fixtures/ironsworn.json).
 * After a system update, refresh the snapshot with `npm run snapshot:ironsworn` and re-run the tests.
 */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOVE_RULESETS } from '../src/scripts/constants.js'
import { CORE_TRANSLATIONS, SYSTEM, flatten, readJSON } from './helpers.js'

function usedKeys(prefix) {
    const dir = path.join(process.cwd(), 'src', 'scripts')
    const keys = new Set()
    for (const file of readdirSync(dir)) {
        const code = readFileSync(path.join(dir, file), 'utf8')
        for (const [, key] of code.matchAll(new RegExp(`'(${prefix}\\.[^'$\`]+)'`, 'g'))) keys.add(key)
    }
    return [...keys]
}

describe('moves', () => {
    const moves = MOVE_RULESETS.flatMap((ruleset) => Object.entries(ruleset.moves).map(([id, move]) => ({
        ruleset: ruleset.key,
        id,
        ...move
    })))

    it('every move UUID exists in the system', () => {
        const missing = moves.filter((move) => !(move.uuid in SYSTEM.moves)).map((m) => `${m.ruleset}.${m.id}`)
        expect(missing).toEqual([])
    })

    it('fallback names match the system', () => {
        const different = moves
            .filter((move) => SYSTEM.moves[move.uuid] !== move.name)
            .map((move) => `${move.ruleset}.${move.id}: "${move.name}" vs "${SYSTEM.moves[move.uuid]}"`)
        expect(different).toEqual([])
    })

    it('has no duplicate UUIDs', () => {
        const uuids = moves.map((m) => m.uuid)
        expect(new Set(uuids).size).toBe(uuids.length)
    })

    it('every ruleset uses one action type and one pack', () => {
        for (const ruleset of MOVE_RULESETS) {
            const packs = new Set(Object.values(ruleset.moves).map((m) => m.uuid.split('.').slice(0, 3).join('.')))
            expect(packs.size, ruleset.key).toBe(1)
            expect(Object.values(ruleset.moves).every((m) => m.actionTypeId === ruleset.actionTypeId)).toBe(true)
        }
    })
})

describe('translations', () => {
    it('every IRONSWORN key used exists in the system', () => {
        const keys = [...usedKeys('IRONSWORN'), ...MOVE_RULESETS.map((r) => `IRONSWORN.RULESETS.${r.key}`)]
        expect(keys.filter((key) => !(key in SYSTEM.i18n))).toEqual([])
    })

    it('every tokenActionHud key used exists in this module or Token Action HUD Core', () => {
        const ours = flatten(readJSON('src/languages/en.json'))
        const missing = usedKeys('tokenActionHud').filter((key) => !(key in ours) && !(key in CORE_TRANSLATIONS))
        expect(missing).toEqual([])
    })

    it('does not override Token Action HUD Core strings', () => {
        const ours = flatten(readJSON('src/languages/en.json'))
        expect(Object.keys(ours).filter((key) => !key.startsWith('tokenActionHud.ironsworn.'))).toEqual([])
    })

    it('every module string is used', () => {
        const dir = path.join(process.cwd(), 'src', 'scripts')
        const code = readdirSync(dir).map((file) => readFileSync(path.join(dir, file), 'utf8')).join('\n')
        const ours = Object.keys(flatten(readJSON('src/languages/en.json')))
        // Keys built from a template (newTrack.<kind>.name) are matched on their static prefix.
        const unused = ours.filter((key) => {
            if (code.includes(`'${key}'`)) return false
            const dynamic = key.replace(/\.(progress|vow|connection)\.(name|label)$/, '.')
            return !(dynamic !== key && code.includes(`${dynamic}\${`))
        })
        expect(unused).toEqual([])
    })
})
