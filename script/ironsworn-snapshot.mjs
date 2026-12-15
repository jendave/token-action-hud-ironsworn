#!/usr/bin/env node
/**
 * Refresh test/fixtures/ironsworn.json from a local checkout of the Ironsworn system (foundry-ironsworn).
 *
 * The fixture records what this module relies on from the system, so the tests can check it without Foundry:
 *   - the system version the snapshot was taken from
 *   - every move in the system's move compendiums (UUID → name)
 *   - every IRONSWORN.* translation key this module uses (key → English text)
 *
 * Usage: node script/ironsworn-snapshot.mjs [path-to-foundry-ironsworn]   (default: ../foundry-ironsworn)
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MOVE_RULESETS } from '../src/scripts/constants.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const system = path.resolve(root, process.argv[2] ?? '../foundry-ironsworn')
const output = path.join(root, 'test', 'fixtures', 'ironsworn.json')

function flatten(object, prefix = '', out = {}) {
    for (const [key, value] of Object.entries(object)) {
        if (value && typeof value === 'object') flatten(value, `${prefix}${key}.`, out)
        else out[`${prefix}${key}`] = value
    }
    return out
}

async function usedSystemKeys() {
    const dir = path.join(root, 'src', 'scripts')
    const keys = new Set(MOVE_RULESETS.map(({ key }) => `IRONSWORN.RULESETS.${key}`))
    for (const file of await readdir(dir)) {
        const code = await readFile(path.join(dir, file), 'utf8')
        for (const [, key] of code.matchAll(/'(IRONSWORN\.[^'$`]+)'/g)) keys.add(key)
    }
    return [...keys].sort()
}

async function main() {
    const manifest = JSON.parse(await readFile(path.join(system, 'system', 'system.json'), 'utf8'))
    const moves = {}
    for (const pack of manifest.packs.filter((p) => p.type === 'Item' && /moves$/.test(p.name))) {
        const dir = path.join(system, 'json-packs', path.basename(pack.path))
        for (const file of (await readdir(dir)).filter((f) => f.endsWith('.json')).sort()) {
            const entry = JSON.parse(await readFile(path.join(dir, file), 'utf8'))
            if (entry.type === 'sfmove') moves[`Compendium.${manifest.id}.${pack.name}.Item.${entry._id}`] = entry.name
        }
    }

    const translations = flatten(JSON.parse(await readFile(path.join(system, 'system', 'lang', 'en.json'), 'utf8')))
    const i18n = {}
    for (const key of await usedSystemKeys()) {
        if (key in translations) i18n[key] = translations[key]
    }

    const snapshot = { system: manifest.version, moves, i18n }
    await writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`)
    console.log(`Wrote ${path.relative(root, output)}: ${Object.keys(moves).length} moves, ` +
        `${Object.keys(i18n).length} translations from foundry-ironsworn ${manifest.version}`)
}

main().catch((error) => {
    console.error(error.message)
    process.exit(1)
})
