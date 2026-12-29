// Central GameState: player stats, inventory, quests, discoveries, time-of-day, localStorage save

export const ITEM_CATALOG = {
  bread: {
    id: 'bread',
    name: 'Trail Bread',
    category: 'consumable',
    rarity: 'common',
    desc: 'Warm hearth-baked sourdough loaf wrapped in linen.',
    lore: 'Fresh from Hannah\'s Hearthside Bakery in Greenhollow.',
    iconKey: 'bread',
    icon: '🍞',
    heal: 30,
    weight: 0.4,
    value: 6
  },
  tonic: {
    id: 'tonic',
    name: 'Mossleaf Tonic',
    category: 'consumable',
    rarity: 'uncommon',
    desc: 'Potent herbal elixir steeped from valley mossleaf and spring water.',
    lore: 'Brewed by Lyra at Mossleaf Apothecary to mend deep wounds.',
    iconKey: 'tonic',
    icon: '🧪',
    heal: 65,
    weight: 0.3,
    value: 18
  },
  berry: {
    id: 'berry',
    name: 'Valley Berries',
    category: 'consumable',
    rarity: 'common',
    desc: 'Sun-ripened alpine berries rich in brisk restorative nectar.',
    lore: 'Often gathered along the sunlit riverbanks south of the bridge.',
    iconKey: 'berry',
    icon: '🫐',
    heal: 15,
    sp: 30,
    weight: 0.2,
    value: 4
  },
  aether_crystal: {
    id: 'aether_crystal',
    name: 'Aether Crystal',
    category: 'material',
    rarity: 'rare',
    desc: 'Resonant cyan crystal humming with ancient valley energy.',
    lore: 'Bring to Torin\'s Ironbrook Forge anvil to temper your blade.',
    iconKey: 'crystal',
    icon: '◆',
    weight: 0.8,
    value: 45
  },
  rune_sigil: {
    id: 'rune_sigil',
    name: 'Aethelgard Sigil',
    category: 'key',
    rarity: 'epic',
    desc: 'Imprint of an awakened ancient monolith resonating with Aether.',
    lore: 'Three awakened sigils unlock the power to face Khar\'Veth.',
    iconKey: 'rune',
    icon: '✧',
    weight: 0.0,
    value: 0
  },
  gold_pouch: {
    id: 'gold_pouch',
    name: 'Royal Gold Coins',
    category: 'material',
    rarity: 'common',
    desc: 'Stamped gold crowns accepted across Greenhollow\'s market.',
    lore: 'Earned from quests, exploration, and vanquished foes.',
    iconKey: 'gold',
    icon: '●',
    weight: 0.1,
    value: 1
  }
};

export const INVENTORY_CAPACITY = 20;
export const INVENTORY_MAX_WEIGHT = 40;

// Full Armory Weapon Shop Catalog across 4 distinct combat classes:
// Swords, Spears, Bows & Crossbows!
export const WEAPON_CATALOG = [
  // --- SWORDS (Melee [X]) ---
  {
    id: 'wayfarer_blade',
    name: 'Wayfarer Blade',
    kind: 'sword',
    slot: 'melee',
    rarity: 'common',
    price: 0,
    dmg: 24,
    reach: 2.9,
    speed: 0.34,
    iconKey: 'sword',
    bladeColor: '#d0dce4',
    accentColor: '#9e874a',
    glowColor: null,
    bladeLen: 1.06,
    bladeW: 0.058,
    desc: 'Balanced scout steel blade carried from Greenhollow.',
    lore: 'Reliable against valley beasts; upgradable at Ironbrook Forge.'
  },
  {
    id: 'silver_longsword',
    name: 'Silver Knight Longsword',
    kind: 'sword',
    slot: 'melee',
    rarity: 'uncommon',
    price: 45,
    dmg: 36,
    reach: 3.15,
    speed: 0.32,
    iconKey: 'sword',
    bladeColor: '#e6f0f8',
    accentColor: '#c9a64d',
    glowColor: null,
    bladeLen: 1.24,
    bladeW: 0.068,
    desc: 'Finely balanced silver-forged longsword with extended cutting edge.',
    lore: 'Favored by captains guarding Highspire Citadel.'
  },
  {
    id: 'crimson_greatsword',
    name: 'Crimson Greatsword',
    kind: 'sword',
    slot: 'melee',
    rarity: 'rare',
    price: 85,
    dmg: 52,
    reach: 3.55,
    speed: 0.44,
    iconKey: 'greatsword',
    bladeColor: '#c8b6b0',
    accentColor: '#9e2e36',
    glowColor: '#ff5238',
    bladeLen: 1.52,
    bladeW: 0.115,
    desc: 'Heavy two-handed cleaver dealing crushing arc damage.',
    lore: 'Tempered in dragon-coal embers beneath Sunspire cliffs.'
  },
  {
    id: 'dragon_katana',
    name: 'Whisperwind Katana',
    kind: 'sword',
    slot: 'melee',
    rarity: 'epic',
    price: 110,
    dmg: 58,
    reach: 3.25,
    speed: 0.24,
    iconKey: 'katana',
    bladeColor: '#dce6ee',
    accentColor: '#3a2232',
    glowColor: '#f2c14e',
    bladeLen: 1.38,
    bladeW: 0.042,
    desc: 'Razor-fast curved blade built for rapid flurry combos.',
    lore: 'Light as wind, keen enough to cleave flying drake scales.'
  },
  {
    id: 'aether_runeblade',
    name: 'Aether Runeblade',
    kind: 'sword',
    slot: 'melee',
    rarity: 'legendary',
    price: 140,
    dmg: 66,
    reach: 3.45,
    speed: 0.29,
    iconKey: 'sword',
    bladeColor: '#7af6ff',
    accentColor: '#d9b55c',
    glowColor: '#1ad0f5',
    bladeLen: 1.36,
    bladeW: 0.072,
    desc: 'Arcane greatsword infused with glowing Twin Falls crystal seams.',
    lore: 'Unleashes blazing cyan slash arcs with every strike.'
  },

  // --- SPEARS & POLEARMS (Melee [X]) ---
  {
    id: 'ironwood_pike',
    name: 'Ironwood Pike',
    kind: 'spear',
    slot: 'melee',
    rarity: 'uncommon',
    price: 50,
    dmg: 34,
    reach: 4.35,
    speed: 0.36,
    iconKey: 'spear',
    bladeColor: '#cfd8de',
    shaftColor: '#664328',
    accentColor: '#b3904c',
    glowColor: null,
    style: 'pike',
    desc: 'Long iron-tipped spear ideal for keeping monsters at bay.',
    lore: 'Standard arm of the Riverbend bridge watch.'
  },
  {
    id: 'royal_halberd',
    name: 'Royal Guard Halberd',
    kind: 'spear',
    slot: 'melee',
    rarity: 'rare',
    price: 95,
    dmg: 48,
    reach: 4.75,
    speed: 0.42,
    iconKey: 'halberd',
    bladeColor: '#d8e0e6',
    shaftColor: '#4c3220',
    accentColor: '#d4af52',
    glowColor: '#ffd275',
    style: 'halberd',
    desc: 'Heavy crescent axe-spear with commanding sweep and reach.',
    lore: 'Forged exclusively for Highspire Citadel honor guards.'
  },
  {
    id: 'storm_trident',
    name: 'Stormlight Trident',
    kind: 'spear',
    slot: 'melee',
    rarity: 'legendary',
    price: 145,
    dmg: 62,
    reach: 4.65,
    speed: 0.34,
    iconKey: 'trident',
    bladeColor: '#8cf4ff',
    shaftColor: '#363b48',
    accentColor: '#e0bc56',
    glowColor: '#6eeeff',
    style: 'trident',
    desc: 'Three-pronged storm polearm crackling with arcane energy.',
    lore: 'Drawn from the lightning-struck crest of Stormwatch Lake.'
  },

  // --- BOWS (Ranged [Z] — Hold to draw & release!) ---
  {
    id: 'recurve_bow',
    name: 'Recurve Bow',
    kind: 'bow',
    slot: 'ranged',
    rarity: 'common',
    price: 0,
    dmg: 26,
    arrowSpeed: 52,
    cooldown: 0.28,
    iconKey: 'bow',
    woodColor: '#6e4829',
    accentColor: '#c4a24d',
    glowColor: null,
    desc: 'Supple curved hunting bow with reliable draw tension.',
    lore: 'Trusted by Greenhollow woodland rangers.'
  },
  {
    id: 'ash_longbow',
    name: 'Sylvan Ash Longbow',
    kind: 'bow',
    slot: 'ranged',
    rarity: 'uncommon',
    price: 55,
    dmg: 38,
    arrowSpeed: 64,
    cooldown: 0.25,
    iconKey: 'bow',
    woodColor: '#8a6842',
    accentColor: '#5c8c58',
    glowColor: '#98f582',
    desc: 'Tall alpine ash warbow launching swift high-arc arrows.',
    lore: 'Carved from Elderwood windfall timber.'
  },
  {
    id: 'frost_bow',
    name: 'Frostwind Composite',
    kind: 'bow',
    slot: 'ranged',
    rarity: 'epic',
    price: 100,
    dmg: 50,
    arrowSpeed: 74,
    cooldown: 0.22,
    iconKey: 'bow',
    woodColor: '#3e5e6e',
    accentColor: '#8cf4ff',
    glowColor: '#4eeeff',
    desc: 'Crystal-strung bow firing blazing frost-tipped arrows.',
    lore: 'Strung with enchanted silk chilled atop Frostbite Ridge.'
  },

  // --- CROSSBOWS (Ranged [Z] — Crisp high-velocity flat bolts!) ---
  {
    id: 'oak_arbalest',
    name: 'Oak Arbalest',
    kind: 'crossbow',
    slot: 'ranged',
    rarity: 'rare',
    price: 65,
    dmg: 44,
    arrowSpeed: 76,
    cooldown: 0.42,
    iconKey: 'crossbow',
    woodColor: '#694324',
    accentColor: '#b89448',
    glowColor: null,
    desc: 'Sturdy timber crossbow firing fast, flat-flying iron bolts.',
    lore: 'Deadly precision even while sprinting or aiming from towers.'
  },
  {
    id: 'steel_crossbow',
    name: 'Heavy Steel Crossbow',
    kind: 'crossbow',
    slot: 'ranged',
    rarity: 'epic',
    price: 115,
    dmg: 60,
    arrowSpeed: 88,
    cooldown: 0.48,
    iconKey: 'crossbow',
    woodColor: '#40342e',
    accentColor: '#cfd8de',
    glowColor: '#ffaa42',
    desc: 'Reinforced steel prod launcher built to pierce armored golems.',
    lore: 'Shatters magma shells and stone shields from afar.'
  },
  {
    id: 'aether_repeater',
    name: 'Aether Repeater',
    kind: 'crossbow',
    slot: 'ranged',
    rarity: 'legendary',
    price: 165,
    dmg: 72,
    arrowSpeed: 96,
    cooldown: 0.26,
    iconKey: 'crossbow',
    woodColor: '#253844',
    accentColor: '#e0bc56',
    glowColor: '#3ef2ff',
    desc: 'Masterwork rapid-fire crossbow discharging glowing Aether bolts.',
    lore: 'The crowning invention of Ironvale Armory.'
  }
];

export const WEAPON_MAP = Object.fromEntries(WEAPON_CATALOG.map((w) => [w.id, w]));

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 220;
    this.maxStamina = 220;
    this.gold = 85;
    this.crystals = 0;
    this.weaponTier = 1;
    this.weaponName = 'Wayfarer Blade';
    this.ownedWeapons = new Set(['wayfarer_blade', 'recurve_bow']);
    this.equippedMelee = 'wayfarer_blade';
    this.equippedRanged = 'recurve_bow';
    this.playerGender = 'male';
    this.weatherMode = 'auto';
    this.camMode = 'tpp';
    this.day = 1;
    this.hour = 9.25; // Crisp morning sunlight like reference images 1-8!
    this.timeMode = 'cycle';
    this.gotFreeBread = false;
    this.bossDefeated = false;

    this.inventory = {
      bread: 2,
      tonic: 1,
      berry: 3
    };

    this.discoveredRegions = new Set(['town']);
    this.awakenedRunes = new Set();

    this.quests = {
      aethelgard: {
        id: 'aethelgard',
        title: 'Echoes of Aethelgard',
        desc: 'Awaken the three ancient cyan rune monoliths scattered across VEYRA.',
        active: true,
        done: false
      },
      forge_blade: {
        id: 'forge_blade',
        title: 'Steel & Aether',
        desc: 'Bring 1 Aether Crystal to the Ironbrook Forge anvil in Greenhollow to temper your blade.',
        active: false,
        done: false
      }
    };
  }

  getEquippedMelee() {
    return WEAPON_MAP[this.equippedMelee] || WEAPON_MAP.wayfarer_blade;
  }

  getEquippedRanged() {
    return WEAPON_MAP[this.equippedRanged] || WEAPON_MAP.recurve_bow;
  }

  getEffectiveMeleeDmg() {
    const w = this.getEquippedMelee();
    return w.dmg + (this.weaponTier >= 2 ? 12 : 0);
  }

  getEffectiveRangedDmg() {
    const w = this.getEquippedRanged();
    return w.dmg + (this.weaponTier >= 2 ? 8 : 0);
  }

  buyWeapon(id) {
    const w = WEAPON_MAP[id];
    if (!w) return { ok: false, reason: 'Unknown weapon' };
    if (this.ownedWeapons.has(id)) return { ok: false, reason: 'Already owned' };
    if (this.gold < w.price) return { ok: false, reason: `Need ${w.price} Gold` };
    this.gold -= w.price;
    this.ownedWeapons.add(id);
    this.equipWeapon(id);
    return { ok: true, weapon: w };
  }

  equipWeapon(id) {
    const w = WEAPON_MAP[id];
    if (!w || !this.ownedWeapons.has(id)) return false;
    if (w.slot === 'melee') {
      this.equippedMelee = w.id;
      this.weaponName = w.name;
    } else {
      this.equippedRanged = w.id;
    }
    return true;
  }

  addItem(id, qty = 1) {
    this.inventory[id] = (this.inventory[id] || 0) + qty;
  }

  useItem(id) {
    const def = ITEM_CATALOG[id];
    if (!def || !this.inventory[id] || this.inventory[id] <= 0) return false;
    this.inventory[id] -= 1;
    if (def.heal) this.heal(def.heal);
    if (def.sp) this.stamina = Math.min(this.maxStamina, this.stamina + def.sp);
    return def;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  damage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    return this.hp <= 0;
  }

  activateQuest(id) {
    if (this.quests[id]) this.quests[id].active = true;
  }

  awakenRune(id) {
    this.awakenedRunes.add(id);
    if (this.awakenedRunes.size >= 3) {
      this.quests.aethelgard.done = true;
      this.gold += 100;
    }
  }

  advanceTime(dt) {
    if (this.timeMode === 'morning') { this.hour = 9.0; return; }
    if (this.timeMode === 'day') { this.hour = 13.5; return; }
    if (this.timeMode === 'sunset') { this.hour = 18.6; return; }
    if (this.timeMode === 'night') { this.hour = 23.0; return; }
    // ~1 game hour per 25 real seconds for gentle dynamic atmosphere
    this.hour += dt / 25;
    if (this.hour >= 24) {
      this.hour -= 24;
      this.day += 1;
    }
  }

  advanceToHour(target) {
    if (target <= this.hour) this.day += 1;
    this.hour = target;
  }

  getClockText() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `Day ${this.day} • ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  getActiveQuestSummary() {
    if (this.weaponTier >= 2 && this.quests.forge_blade.active) {
      this.quests.forge_blade.done = true;
    }
    if (!this.quests.aethelgard.done) {
      const n = this.awakenedRunes.size;
      return {
        title: 'Echoes of Aethelgard',
        obj: n === 0
          ? 'Speak with Elder Rowan or find the 3 Monoliths'
          : `Awaken the Ancient Monoliths (${n}/3)`
      };
    }
    if (!this.bossDefeated) {
      return { title: 'Warden of the Ruins', obj: "Defeat Khar'Veth at the Sunken Ruins" };
    }
    return { title: 'Champion of Veyra', obj: 'Explore freely across Greenhollow & the peaks' };
  }

  getInventoryEntries() {
    const entries = [];
    const curMelee = this.getEquippedMelee();
    const curRanged = this.getEquippedRanged();
    const meleeAtk = this.getEffectiveMeleeDmg();
    const meleeRare = this.weaponTier >= 2 && curMelee.rarity === 'common' ? 'legendary' : curMelee.rarity;

    entries.push({
      id: curMelee.id,
      name: this.weaponName,
      category: 'weapon',
      rarity: meleeRare,
      qty: 1,
      equipped: true,
      slot: 'weapon',
      iconKey: curMelee.iconKey,
      desc: curMelee.desc,
      lore: curMelee.lore,
      stats: [
        { label: 'ATK', value: `+${meleeAtk}` },
        { label: 'REACH', value: `${curMelee.reach.toFixed(1)}m` },
        { label: 'KEY', value: '[X]' }
      ],
      weight: curMelee.kind === 'spear' ? 3.2 : 2.8,
      value: Math.max(40, curMelee.price)
    });

    entries.push({
      id: curRanged.id,
      name: curRanged.name,
      category: 'weapon',
      rarity: curRanged.rarity,
      qty: 1,
      equipped: true,
      slot: 'ranged',
      iconKey: curRanged.iconKey,
      desc: curRanged.desc,
      lore: curRanged.lore,
      stats: [
        { label: 'DMG', value: `+${this.getEffectiveRangedDmg()}` },
        { label: 'TYPE', value: curRanged.kind.toUpperCase() },
        { label: 'KEY', value: '[Z]' }
      ],
      weight: curRanged.kind === 'crossbow' ? 2.9 : 1.6,
      value: Math.max(35, curRanged.price)
    });

    // List extra owned weapons in satchel so players can switch anytime right from Inventory too!
    for (const wId of this.ownedWeapons) {
      if (wId === this.equippedMelee || wId === this.equippedRanged) continue;
      const ow = WEAPON_MAP[wId];
      if (!ow) continue;
      entries.push({
        id: ow.id,
        name: ow.name,
        category: 'weapon',
        rarity: ow.rarity,
        qty: 1,
        equippableWeapon: true,
        iconKey: ow.iconKey,
        desc: ow.desc,
        lore: ow.lore,
        stats: [
          { label: 'DMG', value: `+${ow.dmg}` },
          { label: 'TYPE', value: ow.kind.toUpperCase() },
          { label: 'SLOT', value: ow.slot.toUpperCase() }
        ],
        weight: 2.2,
        value: ow.price
      });
    }

    entries.push({
      id: 'equipped_cloak',
      name: 'Ranger Cloak',
      category: 'weapon',
      rarity: 'uncommon',
      qty: 1,
      equipped: true,
      slot: 'armor',
      iconKey: 'cloak',
      desc: 'Weathered green wool cloak lined with supple leather shoulder guards.',
      lore: 'Stitched to shed mountain rain and misty waterfall spray.',
      stats: [{ label: 'DEF', value: '+14' }, { label: 'AGILITY', value: '+8%' }, { label: 'WEIGHT', value: '2.4 kg' }],
      weight: 2.4,
      value: 55
    });

    const hasAllRunes = this.awakenedRunes.size >= 3;
    entries.push({
      id: 'equipped_charm',
      name: hasAllRunes ? 'Aethelgard Signet' : 'Sunleaf Pendant',
      category: 'weapon',
      rarity: hasAllRunes ? 'legendary' : 'common',
      qty: 1,
      equipped: true,
      slot: 'charm',
      iconKey: hasAllRunes ? 'rune' : 'pendant',
      desc: hasAllRunes
        ? 'Ancient crest forged in light when all three monoliths answered your call.'
        : 'Simple brass charm carved in the shape of a golden sunleaf.',
      lore: hasAllRunes ? 'Protects its bearer within the Sanctum.' : 'A keepsake from Greenhollow.',
      stats: hasAllRunes
        ? [{ label: 'SPIRIT', value: '+25' }, { label: 'MAX SP', value: `${this.maxStamina}` }]
        : [{ label: 'SPIRIT', value: '+5' }, { label: 'MAX SP', value: `${this.maxStamina}` }],
      weight: 0.2,
      value: hasAllRunes ? 180 : 18
    });

    entries.push({
      id: 'equipped_lantern',
      name: 'Brass Hip Lantern',
      category: 'weapon',
      rarity: 'common',
      qty: 1,
      equipped: true,
      slot: 'lantern',
      iconKey: 'lantern',
      desc: 'Sturdy oil lantern clipped to your belt. Press [T] while exploring to illuminate dark caves and night trails.',
      lore: 'Burns warm golden light through wind and fog.',
      stats: [{ label: 'TOGGLE', value: 'Key [T]' }, { label: 'RADIUS', value: '14 m' }, { label: 'WEIGHT', value: '0.9 kg' }],
      weight: 0.9,
      value: 20
    });

    for (const [id, qty] of Object.entries(this.inventory)) {
      if (!qty || qty <= 0) continue;
      const def = ITEM_CATALOG[id];
      if (!def) continue;
      const stats = [];
      if (def.heal) stats.push({ label: 'HEAL', value: `+${def.heal} HP` });
      if (def.sp) stats.push({ label: 'ENERGY', value: `+${def.sp} SP` });
      stats.push({ label: 'WEIGHT', value: `${def.weight.toFixed(1)} kg` });
      stats.push({ label: 'VALUE', value: `${def.value} g` });
      entries.push({ ...def, qty, stats, consumable: true });
    }

    if (this.crystals > 0) {
      const def = ITEM_CATALOG.aether_crystal;
      entries.push({
        ...def,
        qty: this.crystals,
        stats: [{ label: 'USE', value: 'Temper Blade' }, { label: 'WEIGHT', value: `${def.weight.toFixed(1)} kg` }, { label: 'VALUE', value: `${def.value} g` }]
      });
    }

    if (this.awakenedRunes.size > 0) {
      const def = ITEM_CATALOG.rune_sigil;
      entries.push({
        ...def,
        qty: this.awakenedRunes.size,
        stats: [{ label: 'PROGRESS', value: `${this.awakenedRunes.size} / 3` }, { label: 'TYPE', value: 'Quest Relic' }]
      });
    }

    if (this.gold > 0) {
      const def = ITEM_CATALOG.gold_pouch;
      entries.push({
        ...def,
        qty: this.gold,
        stats: [{ label: 'AMOUNT', value: `${this.gold} g` }, { label: 'USE', value: 'Trade & Tonics' }]
      });
    }

    return entries;
  }

  getInventoryWeight() {
    let w = 2.8 + 2.4 + 0.2 + 0.9; // Equipped gear
    for (const [id, qty] of Object.entries(this.inventory)) {
      const def = ITEM_CATALOG[id];
      if (def && qty > 0) w += (def.weight || 0) * qty;
    }
    w += this.crystals * (ITEM_CATALOG.aether_crystal.weight || 0);
    return +w.toFixed(1);
  }

  saveToStorage(playerPos) {
    try {
      const data = {
        hp: this.hp,
        gold: this.gold,
        crystals: this.crystals,
        weaponTier: this.weaponTier,
        weaponName: this.weaponName,
        ownedWeapons: Array.from(this.ownedWeapons),
        equippedMelee: this.equippedMelee,
        equippedRanged: this.equippedRanged,
        playerGender: this.playerGender,
        timeMode: this.timeMode,
        weatherMode: this.weatherMode,
        camMode: this.camMode,
        gotFreeBread: this.gotFreeBread,
        quests: {
          aethelgard: { active: !!this.quests.aethelgard?.active, done: !!this.quests.aethelgard?.done },
          forge_blade: { active: !!this.quests.forge_blade?.active, done: !!this.quests.forge_blade?.done }
        },
        day: this.day,
        hour: this.hour,
        inventory: this.inventory,
        discovered: Array.from(this.discoveredRegions),
        runes: Array.from(this.awakenedRunes),
        bossDefeated: this.bossDefeated,
        pos: { x: playerPos.x, z: playerPos.z }
      };
      localStorage.setItem('veyra_save_v1', JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  hasSave() {
    try {
      return Boolean(localStorage.getItem('veyra_save_v1'));
    } catch (_) {
      return false;
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem('veyra_save_v1');
      if (!raw) return null;
      const d = JSON.parse(raw);
      this.hp = d.hp ?? 100;
      this.gold = d.gold ?? 25;
      this.crystals = d.crystals ?? 0;
      this.weaponTier = d.weaponTier ?? 1;
      this.weaponName = d.weaponName ?? 'Wayfarer Blade';
      this.ownedWeapons = new Set(Array.isArray(d.ownedWeapons) && d.ownedWeapons.length ? d.ownedWeapons : ['wayfarer_blade', 'recurve_bow']);
      this.equippedMelee = WEAPON_MAP[d.equippedMelee] && this.ownedWeapons.has(d.equippedMelee) ? d.equippedMelee : 'wayfarer_blade';
      this.equippedRanged = WEAPON_MAP[d.equippedRanged] && this.ownedWeapons.has(d.equippedRanged) ? d.equippedRanged : 'recurve_bow';
      this.weaponName = this.getEquippedMelee().name;
      this.playerGender = d.playerGender === 'female' ? 'female' : 'male';
      this.timeMode = d.timeMode || 'cycle';
      this.weatherMode = d.weatherMode || 'auto';
      this.camMode = d.camMode === 'fpp' ? 'fpp' : 'tpp';
      this.gotFreeBread = Boolean(d.gotFreeBread);
      if (d.quests?.aethelgard) {
        this.quests.aethelgard.active = Boolean(d.quests.aethelgard.active);
        this.quests.aethelgard.done = Boolean(d.quests.aethelgard.done);
      }
      if (d.quests?.forge_blade) {
        this.quests.forge_blade.active = Boolean(d.quests.forge_blade.active);
        this.quests.forge_blade.done = Boolean(d.quests.forge_blade.done);
      }
      this.day = d.day ?? 1;
      this.hour = d.hour ?? 9.25;
      this.inventory = d.inventory || this.inventory;
      this.discoveredRegions = new Set(d.discovered || ['town']);
      this.awakenedRunes = new Set(d.runes || []);
      this.bossDefeated = Boolean(d.bossDefeated);
      return d.pos || null;
    } catch (_) {
      return null;
    }
  }
}
