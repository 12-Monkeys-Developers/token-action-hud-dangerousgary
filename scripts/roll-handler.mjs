import { ITEM_ACTION_TYPES } from "./constants.mjs"

export let RollHandler = null

export function createRollHandler(api) {
  RollHandler = class DangerousGaryRollHandler extends api.RollHandler {
    async handleActionClick(event, encodedValue) {
      const { actionType, actionId } = this.action.system

      if (!this.actor) {
        for (const token of this.tokens) {
          const actor = token.actor
          if (actor) await this.#handleAction(actor, actionType, actionId)
        }
        return
      }

      await this.#handleAction(this.actor, actionType, actionId)
    }

    async #handleAction(actor, actionType, actionId) {
      if (this.isRightClick) return this.#openSheet(actor, actionType, actionId)

      switch (actionType) {
        case "save":
          // Maj+clic : sauvegarde de classe (valeur maximale), comme sur la fiche de personnage
          return actor.rollSave(actionId, { useMax: this.isShift && actor.type === "character" })
        case "osmose":
          return actor.rollOsmose()
        case "classSave":
          return actor.rollClassSave(actionId)
        case "talent":
          return this.#handleTalent(actor, actionId)
        case "weapon":
        case "attack":
          return this.#handleItemDamage(actor, actionId)
        case "artefactWeapon":
          return this.#handleArtefactDamage(actor, actionId)
        case "equip":
          return this.#toggleEquipped(actor, actionId)
        case "equipment":
          return actor.items.get(actionId)?.sheet.render(true)
        case "artefactCapacity":
          return actor.useArtefactCapacity?.(actionId, this.action.system.capacityKey)
        case "rest":
          return actor.system.rest(actionId)
        case "status":
          return actor.toggleStatusEffect(actionId)
        case "ongoing":
          if (game.user.isGM) return actor.effects.get(actionId)?.delete()
          return
      }
    }

    async #handleTalent(actor, itemId) {
      const item = actor.items.get(itemId)
      if (!item) return
      return actor.rollClassSave(item.system.talentClass, { talentId: item.id })
    }

    /**
     * Jet de dégâts d'une arme ou d'une attaque de Rencontre. L'objet est transmis pour que l'attaque applique
     * son dé explosif, son armure ignorée et ses déclencheurs. Maj+clic : choix du type d'attaque (contrainte, exaltée).
     */
    async #handleItemDamage(actor, itemId) {
      const item = actor.items.get(itemId)
      if (!item?.system.damageFormula) return
      const options = { criticalDamage: !!item.system.criticalDamage }
      if (item.type === "attack") options.item = item
      return this.#rollDamage(actor, item.name, item.system.damageFormula, options)
    }

    /** Dégâts d'un artefact : l'artefact lui-même, ou une de ses capacités (libellé et formule de la fiche). */
    async #handleArtefactDamage(actor, itemId) {
      const item = actor.items.get(itemId)
      if (!item) return
      const capacityKey = this.action.system.capacityKey
      if (!capacityKey) return this.#rollDamage(actor, item.name, item.system.damageFormula, { criticalDamage: !!item.system.criticalDamage })
      // Une capacité que l'utilisateur ne voit pas n'est jamais lancée
      const capacity = item.system.visibleCapacities().find(([key]) => key === capacityKey)?.[1]
      if (!capacity?.damageFormula) return
      const name = `${item.name} (${game.i18n.localize("DANGEROUSGARY.Artefact.LevelAbbr")} ${capacity.level})`
      return this.#rollDamage(actor, name, capacity.damageFormula, { criticalDamage: false })
    }

    #rollDamage(actor, name, formula, options) {
      if (!formula) return
      if (this.isShift) return actor.promptDamageRoll(name, formula, options)
      return actor.rollDamage(name, formula, options)
    }

    async #toggleEquipped(actor, itemId) {
      const item = actor.items.get(itemId)
      if (!item) return
      return item.update({ "system.equipped": !item.system.equipped })
    }

    #openSheet(actor, actionType, actionId) {
      if (ITEM_ACTION_TYPES.has(actionType)) {
        const item = actor.items.get(actionId)
        if (item) return item.sheet.render(true)
      }
      if (actionType === "ongoing") {
        const effect = actor.effects.get(actionId)
        if (effect) return effect.sheet.render(true)
      }
      return actor.sheet.render(true)
    }
  }
}
