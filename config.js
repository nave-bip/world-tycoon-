/* ==========================================================================
   Timber Tycoon 3D — Game Configuration & Economy Balance
   Tuned for 4–6 hours of progression to $1,000,000 (First Investor Rebirth)
   ========================================================================== */

window.GAME_CONFIG = {
  SAVE_KEY: 'timber_tycoon_3d_save_v1',
  AUTO_SAVE_INTERVAL_MS: 10000,
  MAX_OFFLINE_SECONDS: 4 * 3600, // 4 hours cap
  DAY_CYCLE_SECONDS: 180,        // 3 minutes per full day/night cycle
  WORLD_BOUNDS: { minX: -54, maxX: 54, minZ: -44, maxZ: 44 },

  RESOURCE_VALUES: {
    wood: 10,
    meat: 85,
    gold: 450
  },

  UNLOCK_MILESTONES: {
    bearZoneNetWorth: 5000,
    goldCaveNetWorth: 50000
  },

  AXES: [
    { tier: 1, name: 'Wood Axe',     cost: 0,      damage: 14, yield: 1,  bladeColor: 0x9c6b3e, handleColor: 0x6b4423, emissive: 0x000000, scale: 1.0 },
    { tier: 2, name: 'Stone Axe',    cost: 120,    damage: 22, yield: 2,  bladeColor: 0x8e959c, handleColor: 0x6b4423, emissive: 0x000000, scale: 1.05 },
    { tier: 3, name: 'Copper Axe',   cost: 450,    damage: 34, yield: 3,  bladeColor: 0xd97a41, handleColor: 0x5c3a21, emissive: 0x000000, scale: 1.08 },
    { tier: 4, name: 'Iron Axe',     cost: 1500,   damage: 50, yield: 5,  bladeColor: 0xcbd5e1, handleColor: 0x475569, emissive: 0x000000, scale: 1.12 },
    { tier: 5, name: 'Steel Axe',    cost: 4800,   damage: 72, yield: 8,  bladeColor: 0x64748b, handleColor: 0x1e293b, emissive: 0x112233, scale: 1.16 },
    { tier: 6, name: 'Titanium Axe', cost: 16000,  damage: 105, yield: 13, bladeColor: 0x38bdf8, handleColor: 0x0f172a, emissive: 0x0ea5e9, scale: 1.2 },
    { tier: 7, name: 'Plasma Axe',   cost: 62000,  damage: 155, yield: 22, bladeColor: 0xc084fc, handleColor: 0x1e1b4b, emissive: 0xa855f7, scale: 1.24 },
    { tier: 8, name: 'Laser Axe',    cost: 240000, damage: 240, yield: 38, bladeColor: 0xf43f5e, handleColor: 0x09090b, emissive: 0xe11d48, scale: 1.3 }
  ],

  SWORDS: [
    { tier: 0, name: 'No Sword',         cost: 0,      damage: 10,  yield: 1,  bladeColor: 0x777777, hiltColor: 0x444444, emissive: 0x000000, scale: 0.9 },
    { tier: 1, name: 'Wooden Sword',     cost: 500,    damage: 25,  yield: 1,  bladeColor: 0xa67c52, hiltColor: 0x5c3a21, emissive: 0x000000, scale: 1.0 },
    { tier: 2, name: 'Stone Blade',      cost: 1800,   damage: 42,  yield: 2,  bladeColor: 0x94a3b8, hiltColor: 0x475569, emissive: 0x000000, scale: 1.05 },
    { tier: 3, name: 'Iron Broadsword',  cost: 5500,   damage: 68,  yield: 3,  bladeColor: 0xe2e8f0, hiltColor: 0xb45309, emissive: 0x000000, scale: 1.1 },
    { tier: 4, name: 'Steel Greatsword', cost: 15000,  damage: 105, yield: 5,  bladeColor: 0x94a3b8, hiltColor: 0x1e293b, emissive: 0x1e293b, scale: 1.16 },
    { tier: 5, name: 'Knight Saber',     cost: 42000,  damage: 155, yield: 8,  bladeColor: 0xfbbf24, hiltColor: 0x78350f, emissive: 0x92400e, scale: 1.2 },
    { tier: 6, name: 'Titanium Katana',  cost: 115000, damage: 220, yield: 12, bladeColor: 0x38bdf8, hiltColor: 0x0f172a, emissive: 0x0284c7, scale: 1.24 },
    { tier: 7, name: 'Frostbite Edge',   cost: 300000, damage: 320, yield: 18, bladeColor: 0x67e8f9, hiltColor: 0x164e63, emissive: 0x06b6d4, scale: 1.28 },
    { tier: 8, name: 'Solar Plasma',     cost: 750000, damage: 480, yield: 28, bladeColor: 0xfb923c, hiltColor: 0x431407, emissive: 0xf97316, scale: 1.34 }
  ],

  PICKAXES: [
    { tier: 0, name: 'No Pickaxe',     cost: 0,       damage: 12,  yield: 1,  headColor: 0x777777, handleColor: 0x444444, emissive: 0x000000, scale: 0.9 },
    { tier: 1, name: 'Stone Pickaxe',  cost: 8000,    damage: 28,  yield: 1,  headColor: 0x94a3b8, handleColor: 0x6b4423, emissive: 0x000000, scale: 1.0 },
    { tier: 2, name: 'Iron Pickaxe',   cost: 22000,   damage: 48,  yield: 2,  headColor: 0xe2e8f0, handleColor: 0x5c3a21, emissive: 0x000000, scale: 1.05 },
    { tier: 3, name: 'Steel Pickaxe',  cost: 55000,   damage: 78,  yield: 3,  headColor: 0x64748b, handleColor: 0x1e293b, emissive: 0x0f172a, scale: 1.1 },
    { tier: 4, name: 'Cobalt Pickaxe', cost: 130000,  damage: 120, yield: 5,  headColor: 0x3b82f6, handleColor: 0x1e3a8a, emissive: 0x1d4ed8, scale: 1.15 },
    { tier: 5, name: 'Titanium Pick',  cost: 280000,  damage: 180, yield: 8,  headColor: 0x22d3ee, handleColor: 0x0f172a, emissive: 0x0891b2, scale: 1.2 },
    { tier: 6, name: 'Diamond Drill',  cost: 550000,  damage: 265, yield: 13, headColor: 0x67e8f9, handleColor: 0x1e1b4b, emissive: 0x06b6d4, scale: 1.24 },
    { tier: 7, name: 'Plasma Pick',    cost: 1200000, damage: 390, yield: 20, headColor: 0xe879f9, handleColor: 0x3b0764, emissive: 0xc026d3, scale: 1.28 },
    { tier: 8, name: 'Quantum Bore',   cost: 3000000, damage: 580, yield: 34, headColor: 0xfde047, handleColor: 0x422006, emissive: 0xeab308, scale: 1.34 }
  ],

  PLAYER_UPGRADES: {
    backpack: {
      name: 'Backpack Capacity',
      icon: '🎒',
      desc: 'Carry more Wood, Meat & Gold before returning',
      baseCost: 80,
      costMult: 2.05,
      maxLevel: 10,
      valueAt: (lv) => 20 + lv * 18 + (lv >= 5 ? (lv - 4) * 25 : 0)
    },
    speed: {
      name: 'Movement Speed',
      icon: '⚡',
      desc: 'Run faster across forest, bear zone & caves',
      baseCost: 150,
      costMult: 2.2,
      maxLevel: 8,
      valueAt: (lv) => +(9.5 + lv * 1.15).toFixed(2)
    },
    magnet: {
      name: 'Resource Magnet',
      icon: '🧲',
      desc: 'Automatically pull nearby dropped resources',
      baseCost: 220,
      costMult: 2.3,
      maxLevel: 8,
      valueAt: (lv) => +(3.2 + lv * 1.6).toFixed(1)
    }
  },

  BASE_TIERS: [
    { level: 1, name: 'Simple Tent',    cost: 0,     maxHp: 120, desc: 'Starting camp shelter' },
    { level: 2, name: 'Wooden Cabin',   cost: 4000,  maxHp: 300, desc: 'Sturdy timber cabin + storage boost' },
    { level: 3, name: 'Timber Lodge',   cost: 18000, maxHp: 650, desc: 'Reinforced lodge + faster base regen' },
    { level: 4, name: 'Stone Fortress', cost: 50000, maxHp: 1500, desc: 'Massive fortress — unlocks the Gold Cave!' }
  ],

  DEFENSES: {
    fence: [
      { level: 0, name: 'No Fence',         cost: 0,     hpBonus: 0,   slowFactor: 1.0,  desc: 'Base perimeter open' },
      { level: 1, name: 'Wooden Fence',     cost: 2500,  hpBonus: 200, slowFactor: 0.72, desc: 'Slows attacking bears' },
      { level: 2, name: 'Iron Palisade',    cost: 12000, hpBonus: 550, slowFactor: 0.55, desc: 'Heavy iron barrier' },
      { level: 3, name: 'Fortified Walls',  cost: 40000, hpBonus: 1200, slowFactor: 0.42, desc: 'Stone & steel ramparts' }
    ],
    tower: [
      { level: 0, name: 'No Watchtower',    cost: 0,     dps: 0,   range: 0,  autoCollect: false, desc: 'Unprotected camp' },
      { level: 1, name: 'Archer Tower',     cost: 6000,  dps: 26,  range: 19, autoCollect: false, desc: 'Fires arrows at bears' },
      { level: 2, name: 'Twin Ballista',    cost: 22000, dps: 68,  range: 24, autoCollect: false, desc: 'Rapid high-damage bolts' },
      { level: 3, name: 'Auto-Turret MK3',  cost: 75000, dps: 165, range: 30, autoCollect: true,  desc: 'Laser turret + auto-collects bear meat!' }
    ]
  },

  AUTOMATION: {
    tractor: {
      name: 'Logging Tractor',
      icon: '🚜',
      maxLevel: 4, // Lv 1 unlocks tractor, Lv 2-4 are the 3 speed & capacity upgrades
      costs: [0, 1200, 3500, 10500, 28000],
      speedAt: (lv) => lv === 0 ? 0 : 6.2 + (lv - 1) * 2.2,
      capAt: (lv) => lv === 0 ? 0 : 10 + (lv - 1) * 12,
      descAt: (lv) => lv === 0 ? 'Drives through forest, chops trees & delivers wood' : `Speed & Capacity Upgrade ${lv}/3`
    },
    hunter: {
      name: 'Auto-Hunter',
      icon: '🏹',
      maxLevel: 3,
      costs: [0, 35000, 110000, 320000],
      dpsAt: (lv) => lv === 0 ? 0 : [0, 45, 115, 260][lv],
      yieldAt: (lv) => lv === 0 ? 0 : [0, 2, 5, 11][lv],
      descAt: (lv) => lv === 0 ? 'Patrols Bear Zone & delivers meat to storage' : `Hunter Gear Tier ${lv + 1}`
    },
    miner: {
      name: 'Auto-Miner Cart',
      icon: '⛏️',
      maxLevel: 3,
      costs: [0, 65000, 180000, 450000],
      rateAt: (lv) => lv === 0 ? 0 : [0, 1.5, 4.0, 9.5][lv],
      descAt: (lv) => lv === 0 ? 'Minecart extracts gold ore from cave automatically' : `Minecart Capacity Tier ${lv + 1}`
    },
    salesManager: {
      name: 'Sales Manager',
      icon: '💼',
      maxLevel: 3,
      costs: [0, 95000, 250000, 600000],
      intervalAt: (lv) => lv === 0 ? 999 : [999, 2.6, 1.4, 0.7][lv],
      descAt: (lv) => lv === 0 ? 'Automatically sells stored resources to customers' : `Faster Checkout Tier ${lv + 1}`
    }
  },

  BIOMES: [
    {
      id: 0,
      name: 'Emerald Forest',
      mult: 1,
      startCash: 0,
      skinName: 'Timberjack',
      skinShirt: 0xdc2626,
      skinHat: 0x78350f,
      groundColor: 0x4d8b3c,
      bearGroundColor: 0x36642b,
      treeFoliage: [0x2d7a36, 0x3b9444, 0x22632b],
      trunkColor: 0x6b4423,
      skyDay: 0x7ec8e3,
      skySunset: 0xf4976c,
      skyNight: 0x0d1b2a,
      fogColor: 0x7ec8e3,
      rockColor: 0x6c757d
    },
    {
      id: 1,
      name: 'Snowy Forest',
      mult: 3,
      startCash: 2500,
      skinName: 'Frost Explorer',
      skinShirt: 0x0284c7,
      skinHat: 0xe0f2fe,
      groundColor: 0xdcebf7,
      bearGroundColor: 0xb8d4e8,
      treeFoliage: [0x2a6f68, 0x3d8b82, 0xe2f1f8],
      trunkColor: 0x543b28,
      skyDay: 0xa5d8ff,
      skySunset: 0xd9a7c7,
      skyNight: 0x0b132b,
      fogColor: 0xcce6f4,
      rockColor: 0x7a8b99
    },
    {
      id: 2,
      name: 'Canyon Desert',
      mult: 10,
      startCash: 15000,
      skinName: 'Desert Nomad',
      skinShirt: 0xd97706,
      skinHat: 0xfef3c7,
      groundColor: 0xd99b52,
      bearGroundColor: 0xb87538,
      treeFoliage: [0x6b8e23, 0x4f772d, 0x809c32],
      trunkColor: 0x7f4f24,
      skyDay: 0x89c2d9,
      skySunset: 0xe76f51,
      skyNight: 0x1a1423,
      fogColor: 0xe6be8a,
      rockColor: 0xa45c3c
    },
    {
      id: 3,
      name: 'Volcanic Island',
      mult: 30,
      startCash: 100000,
      skinName: 'Magma Baron',
      skinShirt: 0x991b1b,
      skinHat: 0xfbbf24,
      groundColor: 0x3b3536,
      bearGroundColor: 0x2b2324,
      treeFoliage: [0xc2410c, 0xea580c, 0x7c2d12],
      trunkColor: 0x27272a,
      skyDay: 0x64748b,
      skySunset: 0xc2410c,
      skyNight: 0x180909,
      fogColor: 0x52484a,
      rockColor: 0x262122
    }
  ],

  QUESTS: [
    { id: 'q1',  title: 'Chop 5 Trees',              type: 'treesChopped',   target: 5,       reward: 90 },
    { id: 'q2',  title: 'Serve 2 Customers',         type: 'ordersFilled',   target: 2,       reward: 150 },
    { id: 'q3',  title: 'Buy Stone Axe',             type: 'axeTier',        target: 2,       reward: 250 },
    { id: 'q4',  title: 'Upgrade Backpack Lv 2',     type: 'backpackLv',     target: 2,       reward: 400 },
    { id: 'q5',  title: 'Buy Logging Tractor',       type: 'tractorLv',      target: 1,       reward: 1000 },
    { id: 'q6',  title: 'Unlock Bear Zone ($5K)',    type: 'bearUnlocked',   target: 1,       reward: 1800 },
    { id: 'q7',  title: 'Buy Wooden Sword',          type: 'swordTier',      target: 1,       reward: 2200 },
    { id: 'q8',  title: 'Defeat 5 Bears',            type: 'bearsKilled',    target: 5,       reward: 3500 },
    { id: 'q9',  title: 'Build Wooden Cabin',        type: 'baseLevel',      target: 2,       reward: 5000 },
    { id: 'q10', title: 'Build Archer Watchtower',   type: 'towerLevel',     target: 1,       reward: 8500 },
    { id: 'q11', title: 'Unlock Gold Cave ($50K)',   type: 'caveUnlocked',   target: 1,       reward: 20000 },
    { id: 'q12', title: 'Mine 10 Gold Veins',        type: 'goldMined',      target: 10,      reward: 35000 },
    { id: 'q13', title: 'Hire Sales Manager',        type: 'salesLevel',     target: 1,       reward: 75000 },
    { id: 'q14', title: 'Reach Investor Target',     type: 'investorReady',  target: 1,       reward: 150000 }
  ],

  getInvestorTarget(rebirthCount) {
    return 1000000 * Math.pow(10, rebirthCount);
  },

  getBiome(rebirthCount) {
    const idx = rebirthCount % this.BIOMES.length;
    const base = this.BIOMES[idx];
    const loop = Math.floor(rebirthCount / this.BIOMES.length);
    const mult = loop === 0 ? base.mult : base.mult * Math.pow(10, loop * 2);
    const startCash = loop === 0 ? base.startCash : Math.max(100000, base.startCash * Math.pow(10, loop));
    return Object.assign({}, base, { mult, startCash, loop });
  },

  formatMoney(n) {
    if (!isFinite(n)) return '$0';
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e12) return sign + '$' + (abs / 1e12).toFixed(2) + 'T';
    if (abs >= 1e9)  return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6)  return sign + '$' + (abs / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3)  return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
    return sign + '$' + Math.floor(abs).toLocaleString();
  }
};
