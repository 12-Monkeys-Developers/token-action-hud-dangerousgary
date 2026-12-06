import { ABILITIES, CLASSES, RESTS, SYSTEM_ID } from "./constants.mjs"

export let ActionHandler = null

const L = (key) => game.i18n.localize(key)
const T = (key) => L(`tokenActionHud.dangerousgary.${key}`)

/** Infobulle HTML d'une description, ouverte vers le haut comme celles des fiches. */
const tooltip = (content) => (content ? { content, direction: "UP" } : undefined)

export function createActionHandler(api) {
  ActionHandler = class DangerousGaryActionHandler extends api.ActionHandler {
    async buildSystemActions() {
      // Plusieurs tokens sélectionnés : seules les sauvegardes et les états ont un sens commun
      if (!this.actor) {
        this.#buildSaves(null)
        this.#buildStatuses(null)
        return
      }

      const type = this.actor.type
      if (type === "character") {
        this.#buildSaves(this.actor)
        this.#buildWeapons()
        this.#buildArtefactWeapons()
        if (this.#classesEnabled) {
          this.#buildClassSaves()
          this.#buildTalents()
        }
        this.#buildArmour()
        this.#buildInventoryWeapons()
        this.#buildEquipment()
        this.#buildArtefactCapacities()
        this.#buildRests()
      } else if (type === "encounter") {
        this.#buildSaves(this.actor)
        this.#buildAttacks()
      } else return

      this.#buildStatuses(this.actor)
      this.#buildOngoing()
    }

    /** Onglet Classes et Talents : même règle que la fiche de personnage (réglage, ou toujours pour le MJ). */
    get #classesEnabled() {
      return game.settings.get(SYSTEM_ID, "enableClasses") || game.user.isGM
    }

    /* -------------------------------------------- */
    /*  Sauvegardes                                 */
    /* -------------------------------------------- */

    #buildSaves(actor) {
      const actions = ABILITIES.map((key) => {
        const ability = actor?.system.abilities[key]
        return {
          id: `saves-${key}`,
          name: L(`DANGEROUSGARY.Labels.short.${key}`),
          info1: ability ? { text: actor.type === "character" ? `${ability.value}/${ability.max}` : `${ability.value}` } : undefined,
          cssClass: ability && ability.value === 0 ? "disabled" : "",
          tooltip: L(`DANGEROUSGARY.Labels.long.${key}`),
          system: { actionType: "save", actionId: key },
        }
      })

      // Sauvegarde d'Osmose : personnage seul, avec les classes
      if (actor?.type === "character" && this.#classesEnabled) {
        actions.push({
          id: "saves-osmose",
          name: L("DANGEROUSGARY.Labels.long.osmose"),
          info1: { text: `${actor.system.osmose}/3` },
          tooltip: L("DANGEROUSGARY.Osmose.Tooltip"),
          system: { actionType: "osmose", actionId: "osmose" },
        })
      }

      this.addActions(actions, { id: "saves", type: "system" })
    }

    /* -------------------------------------------- */
    /*  Combat                                      */
    /* -------------------------------------------- */

    /** Armes équipées seulement : les autres restent dans Inventaire › Armes. */
    #buildWeapons() {
      const weapons = this.actor.itemTypes.equipment.filter((item) => item.system.hasDamage && !item.system.isArmor && item.system.isEquipped)
      const actions = weapons.map((item) => ({
        id: `weapons-${item.id}`,
        name: item.name,
        img: item.img,
        info1: { text: item.system.damageFormula },
        info2: item.system.criticalDamage ? { text: "💥", title: T("criticalDamage") } : undefined,
        tooltip: tooltip(item.system.description),
        system: { actionType: "weapon", actionId: item.id },
      }))
      this.addActions(actions, { id: "weapons", type: "system" })
    }

    /** Artefacts qui frappent comme une arme, et dégâts des capacités visibles. */
    #buildArtefactWeapons() {
      if (!this.#classesEnabled) return
      const levelAbbr = L("DANGEROUSGARY.Artefact.LevelAbbr")
      const actions = []
      for (const item of this.actor.itemTypes.artefact ?? []) {
        const bestLevel = item.system.bestClassLevel(this.actor)
        if (item.system.hasDamage) {
          actions.push({
            id: `artefactWeapons-${item.id}`,
            name: item.name,
            img: item.img,
            info1: { text: item.system.damageFormula },
            info2: item.system.criticalDamage ? { text: "💥", title: T("criticalDamage") } : undefined,
            cssClass: bestLevel < 1 ? "disabled" : "",
            tooltip: tooltip(item.system.description),
            system: { actionType: "artefactWeapon", actionId: item.id },
          })
        }
        for (const [key, capacity] of item.system.visibleCapacities()) {
          if (!capacity.damageFormula) continue
          actions.push({
            id: `artefactWeapons-${item.id}-${key}`,
            name: `${item.name} (${levelAbbr} ${capacity.level})`,
            img: item.img,
            info1: { text: capacity.damageFormula },
            cssClass: bestLevel < capacity.level ? "disabled" : "",
            tooltip: tooltip(capacity.description),
            system: { actionType: "artefactWeapon", actionId: item.id, capacityKey: key },
          })
        }
      }
      this.addActions(actions, { id: "artefactWeapons", type: "system" })
    }

    /** Attaques d'une Rencontre. */
    #buildAttacks() {
      const attacks = this.actor.itemTypes.attack ?? []
      const actions = attacks.map((item) => ({
        id: `attacks-${item.id}`,
        name: item.name,
        img: item.img,
        info1: item.system.damageFormula ? { text: item.system.damageFormula } : undefined,
        info2: item.system.criticalDamage ? { text: "💥", title: T("criticalDamage") } : undefined,
        tooltip: tooltip(item.system.description),
        system: { actionType: "attack", actionId: item.id },
      }))
      this.addActions(actions, { id: "attacks", type: "system" })
    }

    /* -------------------------------------------- */
    /*  Classes et Talents                          */
    /* -------------------------------------------- */

    #buildClassSaves() {
      const classes = game.user.isGM ? [...CLASSES, "assassin"] : CLASSES
      const actions = classes
        .filter((key) => this.actor.system.classes[key] > 0)
        .map((key) => ({
          id: `classSaves-${key}`,
          name: L(`DANGEROUSGARY.Talent.Classes.${key}`),
          info1: { text: `${L("DANGEROUSGARY.Artefact.LevelAbbr")} ${this.actor.system.classes[key]}` },
          info2: { text: `${this.actor.getClassSaveValue(key) ?? ""}` },
          system: { actionType: "classSave", actionId: key },
        }))
      this.addActions(actions, { id: "classSaves", type: "system" })
    }

    #buildTalents() {
      const order = [...CLASSES, "assassin"]
      const talents = this.actor.itemTypes.talent
        // Talents de l'Assassin : jamais montrés à un joueur (le système refuse de toute façon le jet)
        .filter((item) => item.system.talentClass && (game.user.isGM || item.system.talentClass !== "assassin"))
        .sort((a, b) => order.indexOf(a.system.talentClass) - order.indexOf(b.system.talentClass) || a.system.level - b.system.level)
      const actions = talents.map((item) => ({
        id: `talents-${item.id}`,
        name: item.name,
        img: item.img,
        info1: { text: `${L(`DANGEROUSGARY.Talent.Classes.${item.system.talentClass}`)} ${item.system.level}` },
        tooltip: tooltip(item.system.description),
        system: { actionType: "talent", actionId: item.id },
      }))
      this.addActions(actions, { id: "talents", type: "system" })
    }

    /* -------------------------------------------- */
    /*  Inventaire                                  */
    /* -------------------------------------------- */

    #buildArmour() {
      const armours = this.actor.itemTypes.equipment.filter((item) => item.system.isArmor)
      this.#addEquippable("armour", armours, (item) => ({ text: `${item.system.armour}` }))
    }

    /** Toutes les armes, équipées ou non : le clic les équipe ou les retire (Combat › Armes ne montre que les équipées). */
    #buildInventoryWeapons() {
      const weapons = this.actor.itemTypes.equipment.filter((item) => item.system.hasDamage && !item.system.isArmor)
      this.#addEquippable("inventoryWeapons", weapons, (item) => ({ text: item.system.damageFormula }))
    }

    /**
     * Objets qu'on équipe d'un clic, avec le même bouclier que l'inventaire de la fiche : plein si équipé, en contour sinon.
     * @param {string} groupId Le groupe du HUD.
     * @param {Item[]} items Les objets.
     * @param {(item: Item) => object} info1 L'information affichée après le nom.
     */
    #addEquippable(groupId, items, info1) {
      const actions = items.map((item) => {
        const equipped = item.system.isEquipped
        const state = T(equipped ? "equipped" : "notEquipped")
        return {
          id: `${groupId}-${item.id}`,
          name: item.name,
          img: item.img,
          icon1: `<i class="${equipped ? "fa-solid" : "fa-regular"} fa-shield" data-tooltip="${state}"></i>`,
          info1: info1(item),
          cssClass: equipped ? "toggle active" : "toggle",
          tooltip: tooltip(`<p><strong>${state}</strong></p>${item.system.description ?? ""}`),
          system: { actionType: "equip", actionId: item.id },
        }
      })
      this.addActions(actions, { id: groupId, type: "system" })
    }

    #buildEquipment() {
      const items = this.actor.itemTypes.equipment.filter((item) => !item.system.isArmor && !item.system.hasDamage)
      const bulky = L("DANGEROUSGARY.Equipment.FIELDS.bulky.label")
      const actions = items.map((item) => ({
        id: `equipment-${item.id}`,
        name: item.name,
        img: item.img,
        info1: item.system.isBulky ? { text: "⚖", title: bulky } : undefined,
        tooltip: tooltip(item.system.description),
        system: { actionType: "equipment", actionId: item.id },
      }))
      this.addActions(actions, { id: "equipment", type: "system" })
    }

    /** Capacités d'artefact : publiées dans le tchat par `actor.useArtefactCapacity` (Dangerous Gary 1.4.5 et suivantes). */
    #buildArtefactCapacities() {
      if (!this.#classesEnabled || typeof this.actor.useArtefactCapacity !== "function") return
      const levelAbbr = L("DANGEROUSGARY.Artefact.LevelAbbr")
      const actions = []
      for (const item of this.actor.itemTypes.artefact ?? []) {
        const bestLevel = item.system.bestClassLevel(this.actor)
        for (const [key, capacity] of item.system.visibleCapacities()) {
          const locked = bestLevel < capacity.level
          actions.push({
            id: `artefactCapacities-${item.id}-${key}`,
            name: item.name,
            img: item.img,
            info1: { text: `${levelAbbr} ${capacity.level}`, title: locked ? T("lockedCapacity") : "" },
            cssClass: locked ? "disabled" : "",
            tooltip: tooltip(capacity.description),
            system: { actionType: "artefactCapacity", actionId: item.id, capacityKey: key },
          })
        }
      }
      this.addActions(actions, { id: "artefactCapacities", type: "system" })
    }

    /* -------------------------------------------- */
    /*  Repos                                       */
    /* -------------------------------------------- */

    #buildRests() {
      const rests = this.actor.system.constructor.RESTS ?? {}
      const actions = RESTS.filter((key) => rests[key]).map((key) => ({
        id: `rest-${key}`,
        name: L(rests[key].label),
        icon1: `<i class="${rests[key].icon}"></i>`,
        tooltip: L(`DANGEROUSGARY.Rest.Hint.${key}`),
        system: { actionType: "rest", actionId: key },
      }))
      this.addActions(actions, { id: "rest", type: "system" })
    }

    /* -------------------------------------------- */
    /*  Effets                                      */
    /* -------------------------------------------- */

    /** États du système (`CONFIG.statusEffects`, remplacé par Dangerous Gary). */
    #buildStatuses(actor) {
      const actors = actor ? [actor] : this.tokens.map((token) => token.actor).filter(Boolean)
      const actions = CONFIG.statusEffects
        .filter((status) => !status.hud?.actorTypes || actors.every((a) => status.hud.actorTypes.includes(a.type)))
        .map((status) => {
          const active = actors.length > 0 && actors.every((a) => a.statuses.has(status.id))
          return {
            id: `statuses-${status.id}`,
            name: L(status.name),
            img: status.img,
            cssClass: active ? "toggle active" : "toggle",
            system: { actionType: "status", actionId: status.id },
          }
        })
      this.addActions(actions, { id: "statuses", type: "system" })
    }

    /** Effets continus posés par les attaques ; seul le MJ peut y mettre fin, comme sur la fiche. */
    #buildOngoing() {
      const effects = this.actor.ongoingEffects ?? []
      const actions = effects.map((effect) => {
        const ongoing = effect.getFlag(SYSTEM_ID, "ongoing") ?? {}
        const hint = game.user.isGM ? `<p><em>${T("endOngoing")}</em></p>` : ""
        return {
          id: `ongoing-${effect.id}`,
          name: effect.name,
          img: effect.img,
          info1: ongoing.formula ? { text: ongoing.formula } : undefined,
          cssClass: game.user.isGM ? "" : "disabled",
          tooltip: tooltip(`${effect.description ?? ""}${hint}`),
          system: { actionType: "ongoing", actionId: effect.id },
        }
      })
      this.addActions(actions, { id: "ongoing", type: "system" })
    }
  }
}
