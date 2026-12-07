// ============================================================================
// D&D 5e Character Engine
// Calculates all derived stats accurately per DnD_BasicRules_2018.pdf
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.Character = {
  getMod(score) {
    return Math.floor((score - 10) / 2);
  },

  formatMod(mod) {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  },

  getProficiencyBonus(level) {
    if (level >= 17) return 6;
    if (level >= 13) return 5;
    if (level >= 9) return 4;
    if (level >= 5) return 3;
    return 2;
  },

  /** Create a complete character object from creator inputs */
  create({
    id,
    ownerId = 'local',
    ownerName = 'ผู้เล่น',
    name = 'นักผจญภัยนิรนาม',
    raceId = 'human',
    classId = 'fighter',
    backgroundId = 'soldier',
    alignment = 'NG',
    baseScores = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    chosenSkills = [],
    personality = '',
    ideal = '',
    bond = '',
    flaw = '',
    avatarEmoji = null
  }) {
    const rules = window.DnD.RULES;
    const race = rules.races[raceId] || rules.races.human;
    const cls = rules.classes[classId] || rules.classes.fighter;
    const bg = rules.backgrounds[backgroundId] || rules.backgrounds.soldier;

    const level = 1;
    const skills = Array.from(new Set([
      ...(chosenSkills || []),
      ...(bg.skills || []),
      ...(race.skillProficiencies || [])
    ]));

    // Expertise for Rogue (first 2 skills, prefer stealth & sleightOfHand/perception)
    const expertise = [];
    if (classId === 'rogue') {
      if (skills.includes('stealth')) expertise.push('stealth');
      if (skills.includes('sleightOfHand')) expertise.push('sleightOfHand');
      else if (skills.includes('perception')) expertise.push('perception');
      for (const s of skills) {
        if (expertise.length < 2 && !expertise.includes(s)) expertise.push(s);
      }
    }

    // Starting spell slots & spells
    let spellsKnown = [];
    let cantripsKnown = [];
    let spellSlotsMax = {};
    let spellSlotsCurrent = {};
    if (cls.spellcasting) {
      cantripsKnown = [...cls.spellcasting.startingCantrips];
      spellsKnown = [...cls.spellcasting.startingSpells];
      spellSlotsMax = { ...(cls.spellcasting.slotsByLevel[level] || {}) };
      spellSlotsCurrent = { ...spellSlotsMax };
    }
    if (race.extraCantrip && !cantripsKnown.includes(race.extraCantrip)) {
      cantripsKnown.push(race.extraCantrip);
    }

    // Feature uses tracker
    const featureUses = {};
    cls.features.forEach(f => {
      if (f.level <= level && f.usesMax) {
        featureUses[f.id] = f.usesMax;
      }
    });

    const char = {
      id: id || ('pc_' + Math.random().toString(36).slice(2, 9)),
      ownerId,
      ownerName,
      name: name.trim() || 'นักผจญภัย',
      avatar: avatarEmoji || cls.icon,
      color: cls.color,
      raceId,
      classId,
      backgroundId,
      alignment,
      level,
      xp: 0,
      baseScores: { ...baseScores },
      skills,
      expertise,
      armorId: cls.defaultEquipment.armor,
      shield: cls.defaultEquipment.shield,
      weapons: [...cls.defaultEquipment.weapons],
      inventory: cls.defaultEquipment.items.map(itemId => ({ id: itemId, qty: 1 })),
      gold: cls.startingGold,
      cantripsKnown,
      spellsKnown,
      spellSlotsMax,
      spellSlotsCurrent,
      featureUses,
      conditions: [],
      inspiration: false,
      personality: personality || bg.traitSample,
      ideal: ideal || bg.idealSample,
      bond: bond || bg.bondSample,
      flaw: flaw || bg.flawSample,
      tempHp: 0,
      deathSaves: { successes: 0, failures: 0 },
      stable: false,
      hitDiceUsed: 0,
      hp: 10, // recalculated below
      maxHp: 10
    };

    const derived = this.compute(char);
    char.maxHp = derived.maxHp;
    char.hp = derived.maxHp;
    return char;
  },

  /** Compute all derived D&D 5e stats on the fly */
  compute(char) {
    const rules = window.DnD.RULES;
    const race = rules.races[char.raceId] || rules.races.human;
    const cls = rules.classes[char.classId] || rules.classes.fighter;
    const armor = rules.armors[char.armorId] || rules.armors.none;
    const prof = this.getProficiencyBonus(char.level || 1);

    // Final ability scores = base + racial bonuses
    const scores = {};
    const mods = {};
    for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
      const bonus = (race.bonuses && race.bonuses[ab]) ? race.bonuses[ab] : 0;
      scores[ab] = (char.baseScores[ab] || 10) + bonus;
      mods[ab] = this.getMod(scores[ab]);
    }

    // Max HP: Lv1 = max HitDie + CON mod; Higher levels = avg (hitDie/2 + 1) + CON mod; + racial bonus
    const hpPerLvl = Math.floor(cls.hitDie / 2) + 1;
    const raceHp = (race.hpBonusPerLevel || 0) * char.level;
    const maxHp = Math.max(
      1,
      (cls.hitDie + mods.con) + Math.max(0, char.level - 1) * Math.max(1, hpPerLvl + mods.con) + raceHp
    );

    // Armor Class (AC)
    const dexContribution = Math.min(mods.dex, armor.maxDex);
    let ac = armor.baseAC + dexContribution;
    if (char.shield) ac += 2;
    if (char.classId === 'fighter' && char.armorId !== 'none') ac += 1; // Fighting Style: Defense
    if (char.conditions && char.conditions.includes('shielded')) ac += 2; // Shield of Faith / Mage Armor boost

    // Saving Throws
    const saves = {};
    for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
      const isProf = cls.savingThrows.includes(ab);
      saves[ab] = {
        proficient: isProf,
        bonus: mods[ab] + (isProf ? prof : 0)
      };
    }

    // Skills
    const skills = {};
    for (const sk of rules.skills) {
      const isProf = (char.skills || []).includes(sk.id);
      const isExp = (char.expertise || []).includes(sk.id);
      const bonus = mods[sk.ability] + (isExp ? prof * 2 : isProf ? prof : 0);
      skills[sk.id] = { proficient: isProf, expertise: isExp, bonus };
    }

    // Passive Perception
    const passivePerception = 10 + skills.perception.bonus;

    // Spellcasting stats
    let spellAttackBonus = null;
    let spellSaveDC = null;
    let spellAbility = null;
    if (cls.spellcasting) {
      spellAbility = cls.spellcasting.ability;
      spellAttackBonus = prof + mods[spellAbility];
      spellSaveDC = 8 + prof + mods[spellAbility];
    } else if (race.extraCantrip) {
      spellAbility = 'int';
      spellAttackBonus = prof + mods.int;
      spellSaveDC = 8 + prof + mods.int;
    }

    // Weapon Attack & Damage breakdown
    const weaponStats = (char.weapons || []).map(wId => {
      const w = rules.weapons[wId];
      if (!w) return null;
      let abMod = mods.str;
      if (w.ability === 'dex') abMod = mods.dex;
      else if (w.ability === 'finesse') abMod = Math.max(mods.str, mods.dex);
      const hitBonus = prof + abMod;
      const dmgModStr = abMod > 0 ? `+${abMod}` : abMod < 0 ? `${abMod}` : '';
      return {
        ...w,
        hitBonus,
        damageFormula: `${w.damage}${dmgModStr}`,
        abMod
      };
    }).filter(Boolean);

    const isLucky = race.parent === 'Halfling';

    return {
      race,
      cls,
      armor,
      prof,
      scores,
      mods,
      maxHp,
      ac,
      speed: race.speed,
      initiative: mods.dex,
      saves,
      skills,
      passivePerception,
      spellAbility,
      spellAttackBonus,
      spellSaveDC,
      weaponStats,
      isLucky
    };
  },

  /** Apply Short Rest (recover HP using Hit Dice + reset short-rest features) */
  shortRest(char) {
    const d = this.compute(char);
    const availableDice = char.level - (char.hitDiceUsed || 0);
    let healed = 0;
    if (availableDice > 0 && char.hp < d.maxHp) {
      const roll = window.DnD.Dice.rollDie(d.cls.hitDie);
      healed = Math.max(1, roll + d.mods.con);
      char.hp = Math.min(d.maxHp, char.hp + healed);
      char.hitDiceUsed = (char.hitDiceUsed || 0) + 1;
    }
    // Reset short rest features
    d.cls.features.forEach(f => {
      if (f.level <= char.level && f.usesMax && f.restType === 'short') {
        char.featureUses[f.id] = f.usesMax;
      }
    });
    return { healed, newHp: char.hp, maxHp: d.maxHp };
  },

  /** Apply Long Rest (full HP, all spell slots, half hit dice, clear temp conditions) */
  longRest(char) {
    const d = this.compute(char);
    char.hp = d.maxHp;
    char.tempHp = 0;
    char.deathSaves = { successes: 0, failures: 0 };
    char.stable = false;
    char.hitDiceUsed = Math.max(0, (char.hitDiceUsed || 0) - Math.max(1, Math.floor(char.level / 2)));
    char.conditions = [];
    // Restore spell slots
    if (d.cls.spellcasting) {
      const maxSlots = d.cls.spellcasting.slotsByLevel[char.level] || {};
      char.spellSlotsMax = { ...maxSlots };
      char.spellSlotsCurrent = { ...maxSlots };
    }
    // Restore all features
    d.cls.features.forEach(f => {
      if (f.level <= char.level && f.usesMax) {
        char.featureUses[f.id] = f.usesMax;
      }
    });
    return { newHp: char.hp, maxHp: d.maxHp };
  },

  /** Grant XP and check for Level Up */
  addXP(char, amount) {
    char.xp = (char.xp || 0) + amount;
    const table = window.DnD.RULES.xpTable;
    let leveledUp = false;
    for (let i = table.length - 1; i >= 0; i--) {
      if (char.xp >= table[i].xp && table[i].level > char.level) {
        char.level = table[i].level;
        leveledUp = true;
        const d = this.compute(char);
        char.maxHp = d.maxHp;
        char.hp = d.maxHp;
        if (d.cls.spellcasting) {
          const slots = d.cls.spellcasting.slotsByLevel[char.level] || {};
          char.spellSlotsMax = { ...slots };
          char.spellSlotsCurrent = { ...slots };
          // Unlock Lv2 spell at level 3
          if (char.level >= 3) {
            if (char.classId === 'wizard' && !char.spellsKnown.includes('scorchingRay')) {
              char.spellsKnown.push('scorchingRay');
            }
            if (char.classId === 'cleric' && !char.spellsKnown.includes('spiritualWeapon')) {
              char.spellsKnown.push('spiritualWeapon');
            }
          }
        }
        d.cls.features.forEach(f => {
          if (f.level <= char.level && f.usesMax) {
            char.featureUses[f.id] = f.usesMax;
          }
        });
        break;
      }
    }
    return { xp: char.xp, level: char.level, leveledUp };
  },

  /** Generate Quick-Build preset character */
  createPreset(classId, ownerId = 'local', ownerName = 'ผู้เล่น') {
    const cls = window.DnD.RULES.classes[classId];
    if (!cls || !cls.quickBuild) return this.create({ classId, ownerId, ownerName });
    const qb = cls.quickBuild;
    return this.create({
      ownerId,
      ownerName,
      name: qb.name,
      raceId: qb.race,
      classId,
      backgroundId: qb.background,
      alignment: qb.alignment,
      baseScores: qb.scores,
      chosenSkills: qb.skills
    });
  }
};
