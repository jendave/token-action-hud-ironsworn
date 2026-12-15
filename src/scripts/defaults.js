import { GROUP } from './constants.js'

/**
 * Build the default layout and groups
 * @param {(key: string) => string} i18n Localize a key
 * @returns {{layout: object[], groups: object[]}} The default layout and groups
 */
export function buildDefaults(i18n) {
    const groups = Object.fromEntries(Object.entries(GROUP).map(([key, group]) => {
        const name = i18n(group.name)
        return [key, { ...group, name, listName: `${i18n('tokenActionHud.ironsworn.group')}: ${name}` }]
    }))
    const groupsArray = Object.values(groups)
    const ruleset = (key) => `${i18n('IRONSWORN.ITEMS.TypeMove')} ${i18n(`IRONSWORN.RULESETS.${key}`)}`
    return {
        layout: [
            {
                nestId: 'asset',
                id: 'asset',
                name: i18n('IRONSWORN.ITEMS.TypeAsset'),
                groups: [
                    { ...groups.path, nestId: 'asset_path' },
                    { ...groups.companion, nestId: 'asset_companion' },
                    { ...groups.ritual, nestId: 'asset_ritual' },
                    { ...groups.deed, nestId: 'asset_deed' },
                    { ...groups.module, nestId: 'asset_module' },
                    { ...groups.commandVehicle, nestId: 'asset_commandVehicle' },
                    { ...groups.supportVehicle, nestId: 'asset_supportVehicle' },
                    { ...groups.combatTalent, nestId: 'asset_combatTalent' }
                ]
            },
            {
                nestId: 'progress',
                id: 'progress',
                name: i18n('IRONSWORN.ITEMS.SubtypeProgress'),
                groups: [
                    { ...groups.progress, nestId: 'progress_progress' },
                    { ...groups.vow, nestId: 'progress_vow' },
                    { ...groups.bondset, nestId: 'progress_bondset' }
                ]
            },
            {
                nestId: 'connection',
                id: 'connection',
                name: i18n('IRONSWORN.ITEMS.SubtypeConnection'),
                groups: [
                    { ...groups.connection, nestId: 'connection_connection', settings: { showTitle: false } }
                ]
            },
            {
                nestId: 'stat',
                id: 'stat',
                name: i18n('IRONSWORN.Stats'),
                groups: [
                    { ...groups.stat, nestId: 'stat_stat', settings: { showTitle: false } }
                ]
            },
            {
                nestId: 'meter',
                id: 'meter',
                name: i18n('tokenActionHud.ironsworn.meters'),
                groups: [
                    { ...groups.health, nestId: 'meter_health', settings: { showTitle: false } },
                    { ...groups.spirit, nestId: 'meter_spirit', settings: { showTitle: false } },
                    { ...groups.supply, nestId: 'meter_supply', settings: { showTitle: false } },
                    { ...groups.hold, nestId: 'meter_hold', settings: { showTitle: false } },
                    { ...groups.momentum, nestId: 'meter_momentum', settings: { showTitle: false } }
                ]
            },
            {
                nestId: 'impact',
                id: 'impact',
                name: i18n('IRONSWORN.Impacts'),
                groups: [
                    { ...groups.misfortune, nestId: 'impact_misfortune' },
                    { ...groups.lastingEffect, nestId: 'impact_lastingEffect' },
                    { ...groups.burden, nestId: 'impact_burden' },
                    { ...groups.vehicleTrouble, nestId: 'impact_vehicleTrouble' },
                    { ...groups.bane, nestId: 'impact_bane' },
                    { ...groups.condition, nestId: 'impact_condition' }
                ]
            },
            {
                nestId: 'combatPosition',
                id: 'combatPosition',
                name: i18n('tokenActionHud.ironsworn.combatPosition.label'),
                groups: [
                    { ...groups.combatPosition, nestId: 'combatPosition_combatPosition', settings: { showTitle: false } }
                ]
            },
            {
                nestId: 'legacy',
                id: 'legacy',
                name: i18n('IRONSWORN.Legacies'),
                groups: [
                    { ...groups.quest, nestId: 'legacy_quest', settings: { showTitle: false } },
                    { ...groups.bond, nestId: 'legacy_bond', settings: { showTitle: false } },
                    { ...groups.discovery, nestId: 'legacy_discovery', settings: { showTitle: false } }
                ]
            },
            {
                nestId: 'moveClassic',
                id: 'moveClassic',
                name: ruleset('classic'),
                settings: { collapse: true },
                groups: [
                    { ...groups.adventureMoveClassic, nestId: 'moveClassic_adventureMoveClassic', settings: { collapse: true } },
                    { ...groups.relationshipMoveClassic, nestId: 'moveClassic_relationshipMoveClassic', settings: { collapse: true } },
                    { ...groups.combatMoveClassic, nestId: 'moveClassic_combatMoveClassic', settings: { collapse: true } },
                    { ...groups.sufferMoveClassic, nestId: 'moveClassic_sufferMoveClassic', settings: { collapse: true } },
                    { ...groups.questMoveClassic, nestId: 'moveClassic_questMoveClassic', settings: { collapse: true } },
                    { ...groups.fateMoveClassic, nestId: 'moveClassic_fateMoveClassic', settings: { collapse: true } }
                ]
            },
            {
                nestId: 'moveDelve',
                id: 'moveDelve',
                name: ruleset('delve'),
                settings: { collapse: true },
                groups: [
                    { ...groups.delveMoveDelve, nestId: 'moveDelve_delveMoveDelve', settings: { collapse: true } },
                    { ...groups.failureMoveDelve, nestId: 'moveDelve_failureMoveDelve', settings: { collapse: true } },
                    { ...groups.threatMoveDelve, nestId: 'moveDelve_threatMoveDelve', settings: { collapse: true } },
                    { ...groups.rarityMoveDelve, nestId: 'moveDelve_rarityMoveDelve', settings: { collapse: true } }
                ]
            },
            {
                nestId: 'moveStarforged',
                id: 'moveStarforged',
                name: ruleset('starforged'),
                settings: { collapse: true },
                groups: [
                    { ...groups.sessionMoveStarforged, nestId: 'moveStarforged_sessionMoveStarforged', settings: { collapse: true } },
                    { ...groups.adventureMoveStarforged, nestId: 'moveStarforged_adventureMoveStarforged', settings: { collapse: true } },
                    { ...groups.questMoveStarforged, nestId: 'moveStarforged_questMoveStarforged', settings: { collapse: true } },
                    { ...groups.connectionMoveStarforged, nestId: 'moveStarforged_connectionMoveStarforged', settings: { collapse: true } },
                    { ...groups.explorationMoveStarforged, nestId: 'moveStarforged_explorationMoveStarforged', settings: { collapse: true } },
                    { ...groups.combatMoveStarforged, nestId: 'moveStarforged_combatMoveStarforged', settings: { collapse: true } },
                    { ...groups.sufferMoveStarforged, nestId: 'moveStarforged_sufferMoveStarforged', settings: { collapse: true } },
                    { ...groups.recoverMoveStarforged, nestId: 'moveStarforged_recoverMoveStarforged', settings: { collapse: true } },
                    { ...groups.thresholdMoveStarforged, nestId: 'moveStarforged_thresholdMoveStarforged', settings: { collapse: true } },
                    { ...groups.legacyMoveStarforged, nestId: 'moveStarforged_legacyMoveStarforged', settings: { collapse: true } },
                    { ...groups.fateMoveStarforged, nestId: 'moveStarforged_fateMoveStarforged', settings: { collapse: true } },
                    { ...groups.sceneChallengeMoveStarforged, nestId: 'moveStarforged_sceneChallengeMoveStarforged', settings: { collapse: true } }
                ]
            },
            {
                nestId: 'moveSunderedIsles',
                id: 'moveSunderedIsles',
                name: ruleset('sundered_isles'),
                settings: { collapse: true },
                groups: [
                    { ...groups.explorationMoveSunderedIsles, nestId: 'moveSunderedIsles_explorationMoveSunderedIsles', settings: { collapse: true } },
                    { ...groups.combatMoveSunderedIsles, nestId: 'moveSunderedIsles_combatMoveSunderedIsles', settings: { collapse: true } },
                    { ...groups.sufferMoveSunderedIsles, nestId: 'moveSunderedIsles_sufferMoveSunderedIsles', settings: { collapse: true } },
                    { ...groups.recoverMoveSunderedIsles, nestId: 'moveSunderedIsles_recoverMoveSunderedIsles', settings: { collapse: true } }
                ]
            },
            {
                nestId: 'moveLodestar',
                id: 'moveLodestar',
                name: ruleset('lodestar'),
                settings: { collapse: true },
                groups: [
                    { ...groups.adventureMoveLodestar, nestId: 'moveLodestar_adventureMoveLodestar', settings: { collapse: true } },
                    { ...groups.sceneChallengeMoveLodestar, nestId: 'moveLodestar_sceneChallengeMoveLodestar', settings: { collapse: true } }
                ]
            },
            {
                nestId: 'utility',
                id: 'utility',
                name: i18n('tokenActionHud.utility'),
                groups: [
                    { ...groups.token, nestId: 'utility_token' },
                    { ...groups.combat, nestId: 'utility_combat' }
                ]
            }
        ],
        groups: groupsArray
    }
}
