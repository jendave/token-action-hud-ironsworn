# Changelog

[Token Action HUD Ironsworn](https://foundryvtt.com/packages/token-action-hud-ironsworn)

## [2.0.1](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/2.0.1) (2026-12-15)

* Fix build.

## [2.0.0](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/2.0.0) (2026-12-14)

* **Reset the layouts after upgrading.** Saved layouts contain old progress-track groups that this version no longer creates.
  * Open `Settings`.
  * Select `Token Action HUD Core`.
  * Click on `Layout` button.
  * Click on `Reset all layouts`.
* Fixed the HUD re-registering itself with Token Action HUD Core after every meter, impact, legacy and track click.
* Fixed saved layouts growing with a new group for every progress track each time the HUD refreshed.
* Fixed right-clicking an asset or track to open its sheet.
* Fixed the HUD failing when several tokens are selected.
* Fixed clicking a progress track opening its sheet twice.
* New vows, connections and progress tracks created from the HUD get the same icons as those created from the character sheet.
* Fixed clicking `Momentum Max` opening a roll dialog.
* Fixed the empty groups in the `Utility` tab. It now shows Token Action HUD Core's token actions, and `End Turn` on the token's turn in combat.
* Momentum `⏵` stops at the character's current maximum momentum, which impacts lower.
* Legacy `⏵` keeps marking after the first ten boxes, as the system allows, instead of resetting the track to ten boxes.
* Moves open the move sheet and are highlighted as soon as the sheet is ready, instead of after a fixed delay. Clicking twice is no longer needed.
* Move names come from the system's compendiums, so they match the move sheet and its translations.
* All text is translatable. Strings no longer override Token Action HUD Core's own text, such as `Utility`.
* Added tooltips for the Momentum meter.
* Requires [Ironsworn & Starforged Game System](https://foundryvtt.com/packages/foundry-ironsworn) 1.28.5 and higher and [Token Action HUD Core](https://foundryvtt.com/packages/token-action-hud-core) 2.1.
* Development: rewritten into testable modules with a Vitest suite, ESLint, a validating build script and a CI workflow. Releases run the lint and tests before packaging.

## [1.2.3](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.2.3) (2026-11-25)

* Add Moves from Lodestar.
  * Make sure to reset the layout for all players.
    * Open `Settings`.
    * Select `Token Action HUD Core`.
    * Click on `Layout` button.
    * Click on `Reset all layouts`.
  * The size of the layout may need adjustment due to the high number of menu items.
* Requires [Ironsworn & Starforged Game System](https://foundryvtt.com/packages/foundry-ironsworn) 1.28.5 and higher.

## [1.2.2](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.2.2) (2026-07-03)

* More fixes to build system.

## [1.2.1](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.2.1) (2026-07-03)

* Updated build system.

## [1.2.0](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.2.0) (2026-04-20)

* Updated to [Token Action HUD Core 2.1](https://foundryvtt.com/packages/token-action-hud-core).

## [1.1.4](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.1.4) (2026-02-27)

* Verified for version v14.

## [1.1.3](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.1.3) (2025-12-11)

* Fixed bug with Starship Impacts.

## [1.1.2](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.1.2) (2025-12-11)

* Added tooltips to Stats, Meters, Impacts, and Combat positions HUD items.
  * Some descriptions are taken from the [Datasworn](https://github.com/tbsvttr/datasworn) project.

## [1.1.1](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.1.1) (2025-12-03)

* Added Combat Position (*In Control*, *In a Bad Spot*),
* Requires [Ironsworn & Starforged](https://foundryvtt.com/packages/foundry-ironsworn) system 1.25.6.
* Resetting the layout may be necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.1.0](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.1.0) (2025-11-18)

* Minimum supported version is Foundry v13.

## [1.0.15](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.15) (2025-05-11)

* Update to Foundry v13.

## [1.0.14](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.14) (2025-02-13)

* Starship HUD now has a drop-down for Assets.

## [1.0.13](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.13) (2024-12-03)

* Shared Sheets no longer show new a Connection button.

## [1.0.12](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.12) (2024-12-03)

* Fixed bug where buttons to create new Connections, Vows and Progress Tracks would not appear unless there were already tracks present.
* Resetting the layout may be necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.0.11](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.11) (2024-12-03)

* Added buttons to create new Connections, Vows and Progress Tracks.
* Resetting the layout may be necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.0.10](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.10) (2024-11-22)

* Resetting the layout is necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)
* Fixed formatting of Progress Tracks.

## [1.0.9](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.9) (2024-11-21)

* Resetting the layout is necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)
* Added `Mark Progress` and `Progress Roll` buttons to Progress, Vow and Connection tracks.
* Added `Progress Roll` button to Ironsworn Bondsets track.

## [1.0.8](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.8) (2024-11-20)

* Resetting the layout is necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)
* Added buttons to mark progress on Legacies
* Added ticks to Legacies and Progress tracks
* Added tooltips to the progress, vow and legacy tracks.
* Cleaned up Meter increase and decrease buttons.
* Fixed labels for Ironsworn debilities.
* Ironsworn characters no longer have an incorrect `Legacies` button.
* Added BondSets to Ironsworn characters

## [1.0.7](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.7) (2024-11-17)

* Bugfix for Meters. (Thanks @graygeist)
* NPC/Foe now show Progress button.

## [1.0.6](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.6) (2024-11-16)

* Added ability to increase and decrease meters from the HUD.
* Added Momentum Reset button.
* Added HUD for Legacy tracks.
* Fixed issue with Legacy Moves not appearing.
* Resetting the layout is necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.0.5](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.5) (2024-11-15)

* Added Moves to HUD. Moves for each ruleset will appear when the ruleset is enabled in the Ironsworn & Starforged Configuration dialog.
* When a Move is selected from the HUD, the auto-scrolling in the Move Sheet does not always work. Clicking on the HUD item twice should work.

## [1.0.4](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.4) (2024-11-10)

* Fixed internationalization.
* Cleaned up Impact code.

## [1.0.3](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.3) (2024-11-08)

* Added Hold meter. It only displays when the `Ironsworn & Starforged` `Hold Stat` setting is enabled.
* [Resetting the layout for all users](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips) may be necessary to ensure the HUD works correctly.

## [1.0.2](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.2) (2024-11-08)

* Added Momentum meter display.
* Resetting the layout may be necessary to ensure the HUD works correctly.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.0.1](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.1) (2024-11-08)

* Added Impacts.
* Reset the layout to ensure the Impacts button appears.
  * [Troubleshooting and Tips](https://github.com/jendave/token-action-hud-ironsworn?tab=readme-ov-file#troubleshooting-and-tips)

## [1.0.0](https://github.com/jendave/token-action-hud-ironsworn/releases/tag/1.0.0) (2024-11-05)

* Initial release.
