# Contributing

## Setup

Requires Node 22 or newer.

```sh
npm install
npm run check        # lint + tests + build, the same as CI
```

| Script | Purpose |
| --- | --- |
| `npm run build` | Validate the source and stage the module into `dist/` |
| `npm run build:watch` | Rebuild on every change under `src/` |
| `npm test` / `npm run test:watch` | Run the Vitest suite |
| `npm run lint` / `npm run lint:fix` | ESLint |
| `npm run snapshot:ironsworn` | Refresh `test/fixtures/ironsworn.json` from a local `../foundry-ironsworn` checkout |

There is no bundler. Foundry loads the native ES modules in `src/` directly, so the build only validates and copies.
It fails if `module.json` references a missing file, a relationship's `compatibility` is not an object, or a
relative import doesn't resolve. For local testing, symlink `dist/` into your Foundry
`Data/modules/token-action-hud-ironsworn` folder and run `npm run build:watch`.

## Layout

```text
src/
  module.json
  scripts/
    init.js            Registers with Token Action HUD Core on tokenActionHudCoreApiReady
    system-manager.js  SystemManager: handlers, default layout, style
    action-handler.js  ActionHandler: reads settings and adds the built groups to the HUD
    roll-handler.js    RollHandler and performAction(): what each click does
    actions.js         Pure builders: actor + context -> groups and actions
    updates.js         Pure helpers: click -> actor update data
    moves.js           Move lookups, compendium move names, opening the move sheet
    defaults.js        Default HUD layout
    constants.js       Groups, stats, meters, impacts and the move tables
  languages/en.json    Strings under tokenActionHud.ironsworn.*
  styles/tah-ironsworn.css
test/                  Vitest suites
test/fixtures/ironsworn.json  Snapshot of the moves and translations used from the Ironsworn system
```

Token Action HUD Core's classes only exist once Core publishes its API, so `action-handler.js`, `roll-handler.js`
and `system-manager.js` export factories that take Core's API. The logic itself lives in plain modules
(`actions.js`, `updates.js`, `moves.js`) that the tests use without Foundry.

## Conventions

- Don't call `Hooks.call('tokenActionHudCoreApiReady', …)` to refresh the HUD. Core refreshes on actor and item
  updates, and re-running that hook re-registers the whole module.
- Subgroups built per actor (one per progress track) are `system-derived` groups with stable ids. Don't use `_` in
  group ids; Core uses it to separate nest levels.
- Put user-facing text in `en.json` under `tokenActionHud.ironsworn`. Keys outside that namespace would override
  Token Action HUD Core's own strings. The contract tests fail on missing or unused keys.

## After an Ironsworn system update

1. Pull `foundry-ironsworn` next to this repository and run `npm run snapshot:ironsworn`.
2. Run `npm test`. The contract tests report moves whose UUID disappeared, fallback names that changed, and
   translation keys the system removed.
3. To add moves (a new ruleset, for example), add them to `constants.js` with the UUID from the system's compendium
   and add their groups to `GROUP` and `defaults.js`.
