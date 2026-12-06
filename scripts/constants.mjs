export const MODULE_ID = "token-action-hud-dangerousgary"
export const SYSTEM_ID = "dangerousgary"
export const REQUIRED_CORE_MODULE_VERSION = "2"

const PREFIX = "tokenActionHud.dangerousgary"

export const GROUPS = [
  { id: "saves", nestId: "saves_saves", name: `${PREFIX}.saves`, type: "system" },
  { id: "weapons", nestId: "combat_weapons", name: `${PREFIX}.weapons`, type: "system" },
  { id: "artefactWeapons", nestId: "combat_artefactWeapons", name: `${PREFIX}.artefacts`, type: "system" },
  { id: "attacks", nestId: "combat_attacks", name: `${PREFIX}.attacks`, type: "system" },
  { id: "classSaves", nestId: "classes_classSaves", name: `${PREFIX}.classSaves`, type: "system" },
  { id: "talents", nestId: "classes_talents", name: `${PREFIX}.talents`, type: "system" },
  { id: "armour", nestId: "inventory_armour", name: `${PREFIX}.armour`, type: "system" },
  { id: "inventoryWeapons", nestId: "inventory_inventoryWeapons", name: `${PREFIX}.weapons`, type: "system" },
  { id: "equipment", nestId: "inventory_equipment", name: `${PREFIX}.equipment`, type: "system" },
  { id: "artefactCapacities", nestId: "inventory_artefactCapacities", name: `${PREFIX}.artefactCapacities`, type: "system" },
  { id: "rest", nestId: "rest_rest", name: `${PREFIX}.rest`, type: "system" },
  { id: "statuses", nestId: "effects_statuses", name: `${PREFIX}.statuses`, type: "system" },
  { id: "ongoing", nestId: "effects_ongoing", name: `${PREFIX}.ongoing`, type: "system" },
  { id: "utility", nestId: "utility_utility", name: "tokenActionHud.utility", type: "system" },
]

const TABS = [
  { id: "saves", name: `${PREFIX}.saves` },
  { id: "combat", name: `${PREFIX}.combat` },
  { id: "classes", name: `${PREFIX}.classes` },
  { id: "inventory", name: `${PREFIX}.inventory` },
  { id: "rest", name: `${PREFIX}.rest` },
  { id: "effects", name: `${PREFIX}.effects` },
  { id: "utility", name: "tokenActionHud.utility" },
]

export const LAYOUT = TABS.map(({ id, name }) => ({
  id,
  nestId: id,
  name,
  groups: GROUPS.filter((g) => g.nestId.startsWith(`${id}_`)),
}))

/** Caractéristiques, dans l'ordre de la fiche. */
export const ABILITIES = ["str", "dex", "wil"]

/** Classes ordinaires, dans l'ordre de la fiche ; l'Assassin (classe de PNJ réservée au MJ) est ajouté pour le MJ. */
export const CLASSES = ["cleric", "fighter", "paladin", "druid", "monk", "thief", "bard", "mage", "ranger"]

/** Les quatre repos d'un personnage (`DangerousGaryCharacterData.RESTS`). */
export const RESTS = ["short", "full", "secure", "medical"]

/** Types d'action ouvrant la fiche d'un objet au clic droit. */
export const ITEM_ACTION_TYPES = new Set(["weapon", "artefactWeapon", "attack", "talent", "equip", "equipment", "artefactCapacity"])
