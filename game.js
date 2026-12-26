/* ==========================================================================
   Timber Tycoon 3D — Core Engine, Auto-Interact, AI, Persistence & Loop
   ========================================================================== */

(function () {
  const CFG = window.GAME_CONFIG;

  function createDefaultState() {
    return {
      cash: 0,
      netWorth: 0,
      wood: 0,
      meat: 0,
      gold: 0,
      axeTier: 1,
      swordTier: 0,
      pickaxeTier: 0,
      upgrades: { backpack: 0, speed: 0, magnet: 0 },
      baseLevel: 1,
      fenceLevel: 0,
      towerLevel: 0,
      automation: { tractor: 0, hunter: 0, miner: 0, salesManager: 0 },
      bearUnlocked: false,
      caveUnlocked: false,
      rebirths: 0,
      questIndex: 0,
      stats: {
        treesChopped: 0,
        ordersFilled: 0,
        bearsKilled: 0,
        goldMined: 0
      },
      orderCount: 0,
      lastSavedAt: Date.now()
    };
  }

  let state = createDefaultState();
  let pendingOfflineCash = 0;
  let gameSpeed = 1;
  let shadowsEnabled = true;
  let animFrameId = null;
  let autoSaveTimerId = null;

  // Three.js core objects
  let renderer, scene, camera, hemiLight, sunLight, skyColorObj;
  let world = null;
  let player = null;
  let customer = null;
  let tractor = null;
  let autoHunter = null;
  let minecart = null;
  let salesManager = null;
  let helicopter = null;

  let bears = [];
  let drops = [];
  let particles = [];
  let projectiles = [];

  // Runtime timers & flags
  let dayTime = 0.22; // Start in bright morning
  let isNight = false;
  let baseHp = 120;
  let baseMaxHp = 120;
  let cameraShake = 0;
  let actionCooldown = 0;
  let bearSpawnTimer = 4;
  let turretCooldown = 0;
  let activePadCooldown = 0;
  let lastOpenedPad = null;
  const keysPressed = {};

  // --- Safe localStorage Persistence ---
  function saveGame() {
    state.lastSavedAt = Date.now();
    try {
      localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota or sandbox restrictions
    }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(CFG.SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const def = createDefaultState();
        state = Object.assign(def, parsed);
        state.upgrades = Object.assign(def.upgrades, parsed.upgrades || {});
        state.automation = Object.assign(def.automation, parsed.automation || {});
        state.stats = Object.assign(def.stats, parsed.stats || {});
      }
    } catch (e) {
      state = createDefaultState();
    }
  }

  function computePassiveIncomePerSec() {
    const mult = CFG.getBiome(state.rebirths).mult;
    let perSec = 0;
    if (state.automation.tractor > 0) {
      perSec += (1.2 + state.automation.tractor * 1.4) * CFG.RESOURCE_VALUES.wood;
    }
    if (state.automation.hunter > 0) {
      perSec += (0.25 * state.automation.hunter) * CFG.RESOURCE_VALUES.meat;
    }
    if (state.automation.miner > 0) {
      perSec += (0.18 * CFG.AUTOMATION.miner.rateAt(state.automation.miner)) * CFG.RESOURCE_VALUES.gold;
    }
    if (state.automation.salesManager > 0) {
      perSec *= 1.35;
    }
    return perSec * mult;
  }

  function checkOfflineEarnings() {
    if (!state.lastSavedAt) return;
    const elapsedSec = Math.floor((Date.now() - state.lastSavedAt) / 1000);
    if (elapsedSec < 45) return;
    const cappedSec = Math.min(elapsedSec, CFG.MAX_OFFLINE_SECONDS);
    const rate = computePassiveIncomePerSec();
    if (rate <= 0) return;
    const earned = Math.floor(rate * cappedSec * 0.65);
    if (earned >= 10) {
      pendingOfflineCash = earned;
      window.UIManager.openOfflineModal(cappedSec, earned);
    }
  }

  // --- Helper: Project 3D world point to 2D screen ---
  const projVec = new THREE.Vector3();
  function worldToScreen(x, y, z) {
    projVec.set(x, y, z);
    projVec.project(camera);
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      x: (projVec.x * 0.5 + 0.5) * w,
      y: (-projVec.y * 0.5 + 0.5) * h,
      visible: projVec.z < 1
    };
  }

  function floatTextAt(x, y, z, text, color) {
    const p = worldToScreen(x, y, z);
    if (p.visible) {
      window.UIManager.spawnFloatingText(p.x, p.y, text, color);
    }
  }

  // --- Customer Order Generator ---
  function generateCustomerOrder() {
    state.orderCount++;
    const unlocked = ['wood'];
    if (state.bearUnlocked) unlocked.push('meat');
    if (state.caveUnlocked) unlocked.push('gold');
    const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
    let req = 5;
    if (pick === 'wood') {
      req = Math.min(60, 5 + Math.floor(state.orderCount * 1.4));
    } else if (pick === 'meat') {
      req = Math.min(25, 2 + Math.floor(state.orderCount * 0.35));
    } else {
      req = Math.min(20, 2 + Math.floor(state.orderCount * 0.25));
    }
    return { resource: pick, required: req, delivered: 0 };
  }

  function spawnNextCustomer() {
    if (customer) {
      scene.remove(customer.root);
      window.WorldBuilder.disposeObject(customer.root);
    }
    customer = window.EntityFactory.createCustomer(scene, generateCustomerOrder());
  }

  function recalcBaseStats() {
    const bCfg = CFG.BASE_TIERS.find((b) => b.level === state.baseLevel) || CFG.BASE_TIERS[0];
    const fCfg = CFG.DEFENSES.fence[state.fenceLevel] || CFG.DEFENSES.fence[0];
    baseMaxHp = bCfg.maxHp + fCfg.hpBonus;
    baseHp = Math.min(baseMaxHp, Math.max(baseHp, baseMaxHp));
  }

  function checkMilestoneUnlocks() {
    let changed = false;
    if (!state.bearUnlocked && state.netWorth >= CFG.UNLOCK_MILESTONES.bearZoneNetWorth) {
      state.bearUnlocked = true;
      changed = true;
      window.SoundFX.upgrade();
      window.UIManager.showToast('🐻 Bear Zone & Sword Shop Unlocked!');
    }
    if (!state.caveUnlocked && (state.baseLevel >= 4 || state.netWorth >= CFG.UNLOCK_MILESTONES.goldCaveNetWorth)) {
      state.caveUnlocked = true;
      changed = true;
      window.SoundFX.upgrade();
      window.UIManager.showToast('⛏️ Gold Cave & Pickaxe Shop Unlocked!');
    }
    if (changed && world) {
      world.updateZoneGates(state.bearUnlocked, state.caveUnlocked);
      saveGame();
    }
    // Investor Helicopter auto-arrival when cash reaches target
    const target = CFG.getInvestorTarget(state.rebirths);
    if (state.cash >= target && helicopter && !helicopter.active) {
      summonInvestorHelicopter();
    }
  }

  function summonInvestorHelicopter() {
    if (!helicopter || helicopter.active) return;
    helicopter.active = true;
    helicopter.landed = false;
    helicopter.root.visible = true;
    helicopter.root.position.set(10.5, 26, -17.5);
    helicopter.npc.visible = false;
    window.SoundFX.helicopter();
    window.UIManager.showToast('🚁 Investor Helicopter Arriving at Helipad!');
  }

  function addCash(amount, worldX, worldZ) {
    const val = Math.floor(amount);
    if (val <= 0) return;
    state.cash += val;
    state.netWorth += val;
    if (worldX !== undefined) {
      floatTextAt(worldX, 2.6, worldZ, '+' + CFG.formatMoney(val), '#4ade80');
    }
    checkMilestoneUnlocks();
  }

  function getBackpackCap() {
    return CFG.PLAYER_UPGRADES.backpack.valueAt(state.upgrades.backpack);
  }

  function getBackpackUsed() {
    return state.wood + state.meat + state.gold;
  }

  function addResourceToPlayer(type, amount, worldX, worldZ) {
    const cap = getBackpackCap();
    const space = Math.max(0, cap - getBackpackUsed());
    const take = Math.min(amount, space);
    if (take <= 0) return 0;
    state[type] += take;
    const icon = type === 'wood' ? '🪵' : (type === 'meat' ? '🥩' : '🪙');
    if (worldX !== undefined) {
      floatTextAt(worldX, 2.1, worldZ, `+${take} ${icon}`, type === 'gold' ? '#facc15' : '#ffffff');
    }
    return take;
  }

  // --- Rebuild Entire World (Init & Rebirth) ---
  function buildSceneEntities() {
    // Dispose prior dynamic entities cleanly
    if (world) world.destroy();
    if (player) { scene.remove(player.root); window.WorldBuilder.disposeObject(player.root); }
    if (customer) { scene.remove(customer.root); window.WorldBuilder.disposeObject(customer.root); }
    if (tractor) { scene.remove(tractor.root); window.WorldBuilder.disposeObject(tractor.root); }
    if (autoHunter) { scene.remove(autoHunter.root); window.WorldBuilder.disposeObject(autoHunter.root); }
    if (minecart) { scene.remove(minecart.root); window.WorldBuilder.disposeObject(minecart.root); }
    if (salesManager) { scene.remove(salesManager.root); window.WorldBuilder.disposeObject(salesManager.root); }
    if (helicopter) { scene.remove(helicopter.root); window.WorldBuilder.disposeObject(helicopter.root); }

    bears.forEach((b) => { scene.remove(b.root); window.WorldBuilder.disposeObject(b.root); });
    drops.forEach((d) => { scene.remove(d.mesh); window.WorldBuilder.disposeObject(d.mesh); });
    particles.forEach((p) => { scene.remove(p.mesh); window.WorldBuilder.disposeObject(p.mesh); });
    projectiles.forEach((p) => { scene.remove(p.mesh); window.WorldBuilder.disposeObject(p.mesh); });
    bears = [];
    drops = [];
    particles = [];
    projectiles = [];

    const biome = CFG.getBiome(state.rebirths);
    scene.fog = new THREE.FogExp2(biome.fogColor, 0.0085);
    skyColorObj = new THREE.Color(biome.skyDay);
    scene.background = skyColorObj;

    world = window.WorldBuilder.createWorld(scene, biome);
    world.rebuildBase(state.baseLevel);
    world.rebuildFence(state.fenceLevel);
    world.rebuildTower(state.towerLevel);
    world.rebuildMineTrack(state.automation.miner);
    world.updateZoneGates(state.bearUnlocked, state.caveUnlocked);

    player = window.EntityFactory.createPlayer(scene, biome);
    player.equipTool('axe', CFG.AXES[state.axeTier - 1]);

    tractor = window.EntityFactory.createTractor(scene);
    tractor.root.visible = state.automation.tractor > 0;

    autoHunter = window.EntityFactory.createAutoHunter(scene);
    autoHunter.root.visible = state.automation.hunter > 0;

    minecart = window.EntityFactory.createMinecart(scene);
    minecart.root.visible = state.automation.miner > 0;

    salesManager = window.EntityFactory.createSalesManager(scene);
    salesManager.root.visible = state.automation.salesManager > 0;

    helicopter = window.EntityFactory.createInvestorHelicopter(scene);

    recalcBaseStats();
    spawnNextCustomer();
  }

  // --- Active Quest Evaluation ---
  function getActiveQuestInfo() {
    if (state.questIndex >= CFG.QUESTS.length) return null;
    const q = CFG.QUESTS[state.questIndex];
    let current = 0;
    switch (q.type) {
      case 'treesChopped': current = state.stats.treesChopped; break;
      case 'ordersFilled': current = state.stats.ordersFilled; break;
      case 'axeTier': current = state.axeTier; break;
      case 'backpackLv': current = state.upgrades.backpack; break;
      case 'tractorLv': current = state.automation.tractor; break;
      case 'bearUnlocked': current = state.bearUnlocked ? 1 : 0; break;
      case 'swordTier': current = state.swordTier; break;
      case 'bearsKilled': current = state.stats.bearsKilled; break;
      case 'baseLevel': current = state.baseLevel; break;
      case 'towerLevel': current = state.towerLevel; break;
      case 'caveUnlocked': current = state.caveUnlocked ? 1 : 0; break;
      case 'goldMined': current = state.stats.goldMined; break;
      case 'salesLevel': current = state.automation.salesManager; break;
      case 'investorReady': current = state.cash >= CFG.getInvestorTarget(state.rebirths) ? 1 : 0; break;
    }
    return Object.assign({}, q, { current });
  }

  // --- Combat & Gathering Handlers ---
  function hitTree(tree, damage, woodBonus, fromPlayer) {
    if (!tree.alive) return;
    tree.hp -= damage;
    tree.wobble = 0.25;
    if (fromPlayer) {
      window.SoundFX.chop();
      cameraShake = Math.max(cameraShake, 0.14);
      floatTextAt(tree.x, 3.2, tree.z, `-${damage}`, '#fbbf24');
      window.EntityFactory.spawnParticles(scene, particles, tree.x, 1.8, tree.z, 0x8b5a2b, 5);
    }
    if (tree.hp <= 0) {
      tree.alive = false;
      tree.collider.active = false;
      tree.respawnTimer = 8.5;
      tree.fallProgress = 0.01;
      if (fromPlayer) {
        state.stats.treesChopped++;
        window.SoundFX.treeFall();
        const yieldAmt = tree.woodReward + woodBonus;
        drops.push(window.EntityFactory.createDrop(scene, 'wood', tree.x, tree.z, yieldAmt));
      }
    }
  }

  function hitGoldVein(vein, damage, goldBonus) {
    if (!vein.alive) return;
    vein.hp -= damage;
    vein.wobble = 0.22;
    window.SoundFX.mine();
    cameraShake = Math.max(cameraShake, 0.16);
    floatTextAt(vein.x, 2.5, vein.z, `-${damage}`, '#fde047');
    window.EntityFactory.spawnParticles(scene, particles, vein.x, 1.3, vein.z, 0xfacc15, 7);
    if (vein.hp <= 0) {
      vein.alive = false;
      vein.collider.active = false;
      vein.mesh.visible = false;
      vein.respawnTimer = 11.0;
      state.stats.goldMined++;
      const yieldAmt = vein.goldReward + goldBonus;
      drops.push(window.EntityFactory.createDrop(scene, 'gold', vein.x, vein.z, yieldAmt));
    }
  }

  function hitBear(bear, damage, meatYield, autoCollect) {
    bear.hp -= damage;
    bear.hitFlash = 0.15;
    window.EntityFactory.spawnParticles(scene, particles, bear.root.position.x, 1.3, bear.root.position.z, 0xef4444, 5);
    floatTextAt(bear.root.position.x, 2.5, bear.root.position.z, `-${damage}`, '#f87171');
    if (bear.hp <= 0) {
      state.stats.bearsKilled++;
      const bx = bear.root.position.x;
      const bz = bear.root.position.z;
      const amt = Math.max(1, meatYield);
      if (autoCollect) {
        const added = addResourceToPlayer('meat', amt, bx, bz);
        if (added < amt) {
          // Excess sold directly when turret auto-collects
          const mult = CFG.getBiome(state.rebirths).mult;
          addCash((amt - added) * CFG.RESOURCE_VALUES.meat * mult, bx, bz);
        }
      } else {
        drops.push(window.EntityFactory.createDrop(scene, 'meat', bx, bz, amt));
      }
      scene.remove(bear.root);
      window.WorldBuilder.disposeObject(bear.root);
      const idx = bears.indexOf(bear);
      if (idx !== -1) bears.splice(idx, 1);
    }
  }

  function sellToCustomer(fromSalesManager) {
    if (!customer || customer.state !== 'waiting') return false;
    const ord = customer.order;
    const res = ord.resource;
    const have = Math.floor(state[res]);
    if (have <= 0) return false;

    const need = ord.required - ord.delivered;
    const give = Math.min(have, need);
    if (give <= 0) return false;

    state[res] -= give;
    ord.delivered += give;
    const mult = CFG.getBiome(state.rebirths).mult;
    let earned = give * CFG.RESOURCE_VALUES[res] * mult;

    if (ord.delivered >= ord.required) {
      earned = Math.floor(earned * 1.25); // 25% Order Completion Bonus!
      state.stats.ordersFilled++;
      customer.state = 'leaving';
      if (!fromSalesManager) {
        window.SoundFX.cash();
      }
    } else if (!fromSalesManager) {
      window.SoundFX.cash();
    }
    addCash(earned, customer.root.position.x, customer.root.position.z);
    saveGame();
    return true;
  }

  // --- Find Nearest Context Target for Auto-Interact & Action Button ---
  function findContextTarget() {
    const px = player.root.position.x;
    const pz = player.root.position.z;

    // 1. Investor Helicopter
    if (helicopter && helicopter.landed) {
      if (Math.hypot(px - 7.5, pz + 16.0) < 4.8) {
        return { type: 'investor', icon: '🚁', label: 'DEAL' };
      }
    }

    // 2. Selling Counter
    if (Math.hypot(px - 0, pz - 3.4) < 3.4) {
      return { type: 'sell', icon: '💵', label: 'SELL' };
    }

    // 3. Shop Pads
    for (let i = 0; i < world.shopPads.length; i++) {
      const pad = world.shopPads[i];
      if (Math.hypot(px - pad.x, pz - pad.z) < pad.r) {
        return { type: 'shop', pad, icon: '🛒', label: 'SHOP' };
      }
    }

    // 4. Nearest Bear
    let bestBear = null;
    let bestBearD = 4.2;
    for (let i = 0; i < bears.length; i++) {
      const b = bears[i];
      const d = Math.hypot(px - b.root.position.x, pz - b.root.position.z);
      if (d < bestBearD) {
        bestBearD = d;
        bestBear = b;
      }
    }
    if (bestBear) return { type: 'bear', target: bestBear, icon: '⚔️', label: 'ATTACK' };

    // 5. Nearest Gold Vein
    if (state.caveUnlocked) {
      let bestVein = null;
      let bestVeinD = 3.8;
      for (let i = 0; i < world.goldVeins.length; i++) {
        const v = world.goldVeins[i];
        if (!v.alive) continue;
        const d = Math.hypot(px - v.x, pz - v.z);
        if (d < bestVeinD) {
          bestVeinD = d;
          bestVein = v;
        }
      }
      if (bestVein) return { type: 'vein', target: bestVein, icon: '⛏️', label: 'MINE' };
    }

    // 6. Nearest Tree
    let bestTree = null;
    let bestTreeD = 3.6;
    for (let i = 0; i < world.trees.length; i++) {
      const t = world.trees[i];
      if (!t.alive) continue;
      const d = Math.hypot(px - t.x, pz - t.z);
      if (d < bestTreeD) {
        bestTreeD = d;
        bestTree = t;
      }
    }
    if (bestTree) return { type: 'tree', target: bestTree, icon: '🪓', label: 'CHOP' };

    return { type: 'none', icon: '🪓', label: 'SWING' };
  }

  function performContextAction(ctx, isManual) {
    if (ctx.type === 'tree') {
      const axe = CFG.AXES[state.axeTier - 1];
      player.equipTool('axe', axe);
      player.swingTimer = 0.24;
      actionCooldown = 0.34;
      hitTree(ctx.target, axe.damage, axe.yield, true);
    } else if (ctx.type === 'bear') {
      const sword = CFG.SWORDS[state.swordTier];
      player.equipTool(state.swordTier > 0 ? 'sword' : 'axe', state.swordTier > 0 ? sword : CFG.AXES[state.axeTier - 1]);
      player.swingTimer = 0.22;
      actionCooldown = 0.32;
      window.SoundFX.slash();
      cameraShake = Math.max(cameraShake, 0.16);
      hitBear(ctx.target, sword.damage, sword.yield, false);
    } else if (ctx.type === 'vein') {
      if (state.pickaxeTier === 0) {
        if (isManual) window.UIManager.showToast('Buy a Pickaxe at the Pickaxe Shop!');
        return;
      }
      const pk = CFG.PICKAXES[state.pickaxeTier];
      player.equipTool('pickaxe', pk);
      player.swingTimer = 0.24;
      actionCooldown = 0.36;
      hitGoldVein(ctx.target, pk.damage, pk.yield);
    } else if (ctx.type === 'sell') {
      if (sellToCustomer(false)) {
        actionCooldown = 0.35;
      } else if (isManual && getBackpackUsed() > 0) {
        // Sell any surplus resources directly at base value when tapping SELL
        const mult = CFG.getBiome(state.rebirths).mult;
        const cash = (state.wood * CFG.RESOURCE_VALUES.wood + state.meat * CFG.RESOURCE_VALUES.meat + state.gold * CFG.RESOURCE_VALUES.gold) * mult;
        state.wood = 0; state.meat = 0; state.gold = 0;
        window.SoundFX.cash();
        addCash(cash, 0, 4.5);
        saveGame();
        actionCooldown = 0.4;
      }
    } else if (ctx.type === 'shop' && isManual) {
      const tabMap = { axe: 'axe', upgrades: 'player', sword: 'sword', pickaxe: 'pickaxe' };
      window.UIManager.openShop(tabMap[ctx.pad.id] || 'axe');
    } else if (ctx.type === 'investor' && isManual) {
      window.UIManager.openInvestorModal();
    } else if (isManual) {
      player.swingTimer = 0.22;
      window.SoundFX.chop();
    }
  }

  // --- Main Update Loop ---
  let lastTime = performance.now();

  function update(dt) {
    const scaledDt = dt * gameSpeed;
    const biome = CFG.getBiome(state.rebirths);

    // 1. Day/Night Cycle
    dayTime = (dayTime + scaledDt / CFG.DAY_CYCLE_SECONDS) % 1;
    const sunAngle = dayTime * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    isNight = sunHeight < 0.05;

    sunLight.position.set(Math.cos(sunAngle) * 45, Math.max(8, sunHeight * 50), 22);
    const dayFactor = Math.max(0, Math.min(1, (sunHeight + 0.15) / 0.5));
    sunLight.intensity = 0.25 + dayFactor * 0.95;
    hemiLight.intensity = 0.32 + dayFactor * 0.55;

    const cDay = new THREE.Color(biome.skyDay);
    const cSunset = new THREE.Color(biome.skySunset);
    const cNight = new THREE.Color(biome.skyNight);
    if (sunHeight > 0.25) {
      skyColorObj.copy(cDay);
    } else if (sunHeight > -0.1) {
      const t = (sunHeight + 0.1) / 0.35;
      skyColorObj.copy(cSunset).lerp(cDay, t);
    } else {
      const t = Math.max(0, Math.min(1, (-sunHeight - 0.1) / 0.3));
      skyColorObj.copy(cSunset).lerp(cNight, t);
    }
    scene.background = skyColorObj;
    if (scene.fog) scene.fog.color.copy(skyColorObj);

    // Toggle torches & night lights
    const nightIntensityFactor = isNight ? 1.0 : 0.15;
    const flicker = 0.9 + Math.sin(performance.now() * 0.012) * 0.1;
    for (let i = 0; i < world.nightLights.length; i++) {
      const nl = world.nightLights[i];
      nl.light.intensity = nl.baseIntensity * nightIntensityFactor * flicker;
      nl.flameMat.emissiveIntensity = isNight ? 1.4 : 0.35;
      nl.flame.scale.setScalar(isNight ? 1.15 * flicker : 0.75);
    }

    // 2. Player Movement (Joystick + Keyboard)
    const joy = window.UIManager.getJoystickVector();
    let mx = joy.x;
    let mz = joy.y;
    if (keysPressed['KeyW'] || keysPressed['ArrowUp']) mz -= 1;
    if (keysPressed['KeyS'] || keysPressed['ArrowDown']) mz += 1;
    if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) mx -= 1;
    if (keysPressed['KeyD'] || keysPressed['ArrowRight']) mx += 1;

    const mag = Math.hypot(mx, mz);
    const speed = CFG.PLAYER_UPGRADES.speed.valueAt(state.upgrades.speed);
    if (mag > 0.05) {
      const nx = mx / Math.max(1, mag);
      const nz = mz / Math.max(1, mag);
      player.root.position.x += nx * speed * scaledDt;
      player.root.position.z += nz * speed * scaledDt;
      world.resolveCollisions(player.root.position, player.radius);
      const targetRot = Math.atan2(nx, nz);
      player.root.rotation.y = targetRot;
      player.walkPhase += scaledDt * 12;
      player.leftLeg.rotation.x = Math.sin(player.walkPhase) * 0.6;
      player.rightLeg.rotation.x = -Math.sin(player.walkPhase) * 0.6;
      player.leftArm.rotation.x = -Math.sin(player.walkPhase) * 0.45;
    } else {
      player.leftLeg.rotation.x *= 0.85;
      player.rightLeg.rotation.x *= 0.85;
      player.leftArm.rotation.x *= 0.85;
    }

    // Tool Swing Animation
    if (player.swingTimer > 0) {
      player.swingTimer -= scaledDt;
      player.armPivot.rotation.x = -Math.sin((player.swingTimer / 0.24) * Math.PI) * 1.45;
    } else {
      player.armPivot.rotation.x *= 0.8;
    }

    // 3. Auto-Interact Context
    const ctx = findContextTarget();
    if (actionCooldown > 0) actionCooldown -= scaledDt;
    if (activePadCooldown > 0) activePadCooldown -= dt;

    if (actionCooldown <= 0) {
      if (ctx.type === 'tree' || ctx.type === 'bear' || ctx.type === 'vein' || ctx.type === 'sell') {
        performContextAction(ctx, false);
      }
    }
    // Auto-open shop once when stepping onto a shop pad
    if (ctx.type === 'shop') {
      if (lastOpenedPad !== ctx.pad.id && activePadCooldown <= 0) {
        lastOpenedPad = ctx.pad.id;
        activePadCooldown = 2.0;
        const tabMap = { axe: 'axe', upgrades: 'player', sword: 'sword', pickaxe: 'pickaxe' };
        window.UIManager.openShop(tabMap[ctx.pad.id] || 'axe');
      }
    } else {
      lastOpenedPad = null;
    }

    // 4. Trees & Gold Veins Regrowth / Wobble
    for (let i = 0; i < world.trees.length; i++) {
      const t = world.trees[i];
      if (!t.alive) {
        if (t.fallProgress > 0 && t.fallProgress < 1) {
          t.fallProgress = Math.min(1, t.fallProgress + scaledDt * 3.5);
          t.mesh.rotation.z = t.fallProgress * (Math.PI / 2);
          if (t.fallProgress >= 1) t.mesh.visible = false;
        }
        t.respawnTimer -= scaledDt;
        if (t.respawnTimer <= 0) {
          t.alive = true;
          t.hp = t.maxHp;
          t.fallProgress = 0;
          t.mesh.rotation.z = 0;
          t.mesh.visible = true;
          t.collider.active = true;
        }
      } else if (t.wobble > 0) {
        t.wobble -= scaledDt;
        t.mesh.rotation.z = Math.sin(t.wobble * 45) * 0.14;
      } else {
        t.mesh.rotation.z = 0;
      }
    }

    for (let i = 0; i < world.goldVeins.length; i++) {
      const v = world.goldVeins[i];
      if (!v.alive) {
        v.respawnTimer -= scaledDt;
        if (v.respawnTimer <= 0) {
          v.alive = true;
          v.hp = v.maxHp;
          v.mesh.visible = true;
          v.collider.active = true;
        }
      } else if (v.wobble > 0) {
        v.wobble -= scaledDt;
        v.mesh.scale.setScalar(1 + Math.sin(v.wobble * 50) * 0.08);
      } else {
        v.mesh.scale.setScalar(1);
      }
    }

    // 5. Customer NPC Logic & Speech Bubble
    if (customer) {
      if (customer.state === 'arriving') {
        const dx = customer.targetX - customer.root.position.x;
        const dz = customer.targetZ - customer.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.25) {
          customer.state = 'waiting';
          customer.root.rotation.y = Math.PI;
        } else {
          customer.root.position.x += (dx / d) * customer.speed * scaledDt;
          customer.root.position.z += (dz / d) * customer.speed * scaledDt;
          customer.root.rotation.y = Math.atan2(dx, dz);
        }
      } else if (customer.state === 'leaving') {
        customer.root.position.z += customer.speed * scaledDt;
        customer.root.rotation.y = 0;
        if (customer.root.position.z > 18) {
          spawnNextCustomer();
        }
      }

      if (customer.state === 'waiting') {
        const sp = worldToScreen(customer.root.position.x, 3.0, customer.root.position.z);
        const o = customer.order;
        const ico = o.resource === 'wood' ? '🪵' : (o.resource === 'meat' ? '🥩' : '🪙');
        const pay = Math.floor(o.required * CFG.RESOURCE_VALUES[o.resource] * biome.mult * 1.25);
        window.UIManager.updateCustomerBubble(sp.visible, sp.x, sp.y, `${ico} ${o.delivered}/${o.required} (${CFG.formatMoney(pay)})`);
      } else {
        window.UIManager.updateCustomerBubble(false);
      }
    }

    // 6. Logging Tractor Automation
    if (state.automation.tractor > 0 && tractor) {
      tractor.root.visible = true;
      tractor.saw.rotation.y += scaledDt * 12;
      const tSpd = CFG.AUTOMATION.tractor.speedAt(state.automation.tractor);
      const tCap = CFG.AUTOMATION.tractor.capAt(state.automation.tractor);

      if (tractor.state === 'seeking') {
        if (!tractor.targetTree || !tractor.targetTree.alive) {
          // Pick nearest alive forest tree
          let best = null, bd = 999;
          for (let i = 0; i < world.trees.length; i++) {
            const tr = world.trees[i];
            if (!tr.alive || (tr.isDeep && !state.bearUnlocked)) continue;
            const d = Math.hypot(tractor.root.position.x - tr.x, tractor.root.position.z - tr.z);
            if (d < bd) { bd = d; best = tr; }
          }
          tractor.targetTree = best;
        }
        if (tractor.targetTree) {
          const dx = tractor.targetTree.x - tractor.root.position.x;
          const dz = tractor.targetTree.z - tractor.root.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.8) {
            tractor.state = 'chopping';
            tractor.chopTimer = 0.65;
          } else {
            tractor.root.position.x += (dx / d) * tSpd * scaledDt;
            tractor.root.position.z += (dz / d) * tSpd * scaledDt;
            tractor.root.rotation.y = Math.atan2(dx, dz);
          }
        }
      } else if (tractor.state === 'chopping') {
        tractor.chopTimer -= scaledDt;
        if (tractor.chopTimer <= 0) {
          if (tractor.targetTree && tractor.targetTree.alive) {
            hitTree(tractor.targetTree, 200, 0, false);
            tractor.cargo += 3 + state.automation.tractor * 2;
          }
          tractor.targetTree = null;
          tractor.state = tractor.cargo >= tCap ? 'returning' : 'seeking';
        }
      } else if (tractor.state === 'returning') {
        const dx = -4 - tractor.root.position.x;
        const dz = 2 - tractor.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          // Deliver wood to storage/player (excess auto-sells if Sales Manager hired)
          const added = addResourceToPlayer('wood', tractor.cargo, -4, 2);
          const overflow = tractor.cargo - added;
          if (overflow > 0 && state.automation.salesManager > 0) {
            addCash(overflow * CFG.RESOURCE_VALUES.wood * biome.mult, -4, 2);
          }
          tractor.cargo = 0;
          tractor.state = 'seeking';
        } else {
          tractor.root.position.x += (dx / d) * tSpd * scaledDt;
          tractor.root.position.z += (dz / d) * tSpd * scaledDt;
          tractor.root.rotation.y = Math.atan2(dx, dz);
        }
      }
    }

    // 7. Bears Spawning, AI & Base Raids (More Aggressive at Night!)
    if (state.bearUnlocked) {
      const maxBears = isNight ? 6 : 3;
      bearSpawnTimer -= scaledDt;
      if (bearSpawnTimer <= 0 && bears.length < maxBears) {
        bearSpawnTimer = isNight ? 4.5 : 8.5;
        const bx = 22 + Math.random() * 22;
        const bz = -10 + Math.random() * 38;
        const b = window.EntityFactory.createBear(scene, bx, bz, isNight);
        b.raiding = isNight || Math.random() < 0.45;
        bears.push(b);
      }
    }

    const fenceCfg = CFG.DEFENSES.fence[state.fenceLevel] || CFG.DEFENSES.fence[0];
    for (let i = bears.length - 1; i >= 0; i--) {
      const b = bears[i];
      if (b.attackCooldown > 0) b.attackCooldown -= scaledDt;

      const distToPlayer = Math.hypot(player.root.position.x - b.root.position.x, player.root.position.z - b.root.position.z);
      const distToBase = Math.hypot(0 - b.root.position.x, -7 - b.root.position.z);

      let tx = b.root.position.x, tz = b.root.position.z;
      let moveSpd = b.speed * (isNight ? 1.25 : 1.0);

      if (distToPlayer < 10) {
        tx = player.root.position.x;
        tz = player.root.position.z;
      } else if (b.raiding || isNight) {
        tx = 0;
        tz = -7;
        if (distToBase < 14) moveSpd *= fenceCfg.slowFactor;
      } else {
        b.wanderTimer -= scaledDt;
        if (b.wanderTimer <= 0) {
          b.wanderTimer = 2 + Math.random() * 2;
          b.wanderAngle = Math.random() * Math.PI * 2;
        }
        tx = b.root.position.x + Math.cos(b.wanderAngle) * 5;
        tz = b.root.position.z + Math.sin(b.wanderAngle) * 5;
        moveSpd *= 0.55;
      }

      const dx = tx - b.root.position.x;
      const dz = tz - b.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.2) {
        b.root.position.x += (dx / d) * moveSpd * scaledDt;
        b.root.position.z += (dz / d) * moveSpd * scaledDt;
        b.root.rotation.y = Math.atan2(dx, dz);
      } else if (distToBase < 5.5 && b.attackCooldown <= 0) {
        b.attackCooldown = 1.6;
        baseHp = Math.max(0, baseHp - (isNight ? 16 : 10));
        window.SoundFX.bearRoar();
        floatTextAt(0, 3.8, -7, `Base -${isNight ? 16 : 10}`, '#ef4444');
        if (baseHp <= 0) {
          // Base temporarily overwhelmed -> lose small wood fee & repair
          const lostWood = Math.min(state.wood, 5);
          state.wood -= lostWood;
          baseHp = Math.floor(baseMaxHp * 0.5);
          window.UIManager.showToast('⚠️ Bears raided camp! Upgrade Defenses!');
        }
      }
    }

    // Passive Base HP Regen
    if (baseHp < baseMaxHp) {
      baseHp = Math.min(baseMaxHp, baseHp + (4 + state.baseLevel * 3) * scaledDt);
    }

    // 8. Watchtower Turret Defense
    if (state.towerLevel > 0 && bears.length > 0) {
      const tCfg = CFG.DEFENSES.tower[state.towerLevel];
      turretCooldown -= scaledDt;
      if (turretCooldown <= 0) {
        let target = null, bd = tCfg.range;
        for (let i = 0; i < bears.length; i++) {
          const d = Math.hypot(bears[i].root.position.x - 7.8, bears[i].root.position.z + 9.5);
          if (d < bd) { bd = d; target = bears[i]; }
        }
        if (target) {
          turretCooldown = state.towerLevel === 3 ? 0.45 : (state.towerLevel === 2 ? 0.7 : 1.0);
          const color = state.towerLevel === 3 ? 0xf43f5e : (state.towerLevel === 2 ? 0x38bdf8 : 0xfacc15);
          projectiles.push(window.EntityFactory.createProjectile(
            scene,
            new THREE.Vector3(7.8, 6.8, -9.5),
            target,
            tCfg.dps * turretCooldown,
            color
          ));
          window.SoundFX.turret();
        }
      }
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= scaledDt;
      if (p.life <= 0 || bears.indexOf(p.target) === -1) {
        scene.remove(p.mesh);
        window.WorldBuilder.disposeObject(p.mesh);
        projectiles.splice(i, 1);
        continue;
      }
      const dx = p.target.root.position.x - p.mesh.position.x;
      const dy = 1.2 - p.mesh.position.y;
      const dz = p.target.root.position.z - p.mesh.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.9) {
        const autoCollect = CFG.DEFENSES.tower[state.towerLevel].autoCollect;
        hitBear(p.target, Math.round(p.damage), 1 + state.towerLevel, autoCollect);
        scene.remove(p.mesh);
        window.WorldBuilder.disposeObject(p.mesh);
        projectiles.splice(i, 1);
      } else {
        p.mesh.position.x += (dx / d) * p.speed * scaledDt;
        p.mesh.position.y += (dy / d) * p.speed * scaledDt;
        p.mesh.position.z += (dz / d) * p.speed * scaledDt;
      }
    }

    // 9. Auto-Hunter, Auto-Miner Cart & Sales Manager
    if (state.automation.hunter > 0 && autoHunter) {
      autoHunter.root.visible = true;
      autoHunter.attackTimer -= scaledDt;
      if (bears.length > 0) {
        const target = bears[0];
        const dx = target.root.position.x - autoHunter.root.position.x;
        const dz = target.root.position.z - autoHunter.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 2.6) {
          autoHunter.root.position.x += (dx / d) * 8.5 * scaledDt;
          autoHunter.root.position.z += (dz / d) * 8.5 * scaledDt;
          autoHunter.root.rotation.y = Math.atan2(dx, dz);
        } else if (autoHunter.attackTimer <= 0) {
          autoHunter.attackTimer = 0.7;
          const dps = CFG.AUTOMATION.hunter.dpsAt(state.automation.hunter);
          const yld = CFG.AUTOMATION.hunter.yieldAt(state.automation.hunter);
          hitBear(target, dps, yld, true);
        }
      }
    }

    if (state.automation.miner > 0 && minecart) {
      minecart.root.visible = true;
      const spd = 0.25 + state.automation.miner * 0.12;
      minecart.progress += minecart.dir * spd * scaledDt;
      if (minecart.progress >= 1) {
        minecart.progress = 1;
        minecart.dir = -1;
        // Delivered gold to base!
        const amt = Math.round(CFG.AUTOMATION.miner.rateAt(state.automation.miner) * 2);
        const added = addResourceToPlayer('gold', amt, -6, -6);
        const overflow = amt - added;
        if (overflow > 0 && state.automation.salesManager > 0) {
          addCash(overflow * CFG.RESOURCE_VALUES.gold * biome.mult, -6, -6);
        }
      } else if (minecart.progress <= 0) {
        minecart.progress = 0;
        minecart.dir = 1;
      }
      minecart.root.position.set(-29 + minecart.progress * 23, 0, -24 + minecart.progress * 18);
      minecart.root.rotation.y = Math.atan2(23 * minecart.dir, 18 * minecart.dir);
      minecart.goldPile.visible = minecart.dir === 1;
    }

    if (state.automation.salesManager > 0 && salesManager) {
      salesManager.root.visible = true;
      salesManager.sellTimer -= scaledDt;
      if (salesManager.sellTimer <= 0) {
        salesManager.sellTimer = CFG.AUTOMATION.salesManager.intervalAt(state.automation.salesManager);
        if (!sellToCustomer(true)) {
          // Also auto-sell any extra carried resources gradually
          const resList = ['gold', 'meat', 'wood'];
          for (let i = 0; i < resList.length; i++) {
            const r = resList[i];
            if (state[r] >= 1) {
              const batch = Math.min(Math.floor(state[r]), 4 * state.automation.salesManager);
              state[r] -= batch;
              addCash(batch * CFG.RESOURCE_VALUES[r] * biome.mult, 1.4, 4.0);
              break;
            }
          }
        }
      }
    }

    // 10. Investor Helicopter Animation
    if (helicopter && helicopter.active) {
      helicopter.rotor.rotation.y += scaledDt * 20;
      if (!helicopter.landed) {
        helicopter.root.position.y -= scaledDt * 6.5;
        if (helicopter.root.position.y <= helicopter.targetY) {
          helicopter.root.position.y = helicopter.targetY;
          helicopter.landed = true;
          helicopter.npc.visible = true;
          window.UIManager.showToast('💼 Investor has landed! Visit Helipad or tap progress bar!');
        }
      }
    }

    // 11. Resource Drops + Magnet Pull
    const magnetRange = CFG.PLAYER_UPGRADES.magnet.valueAt(state.upgrades.magnet);
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += scaledDt;
      d.mesh.rotation.y += scaledDt * 2.5;
      if (d.mesh.position.y > 0.45 || d.vy > 0) {
        d.mesh.position.x += d.vx * scaledDt;
        d.mesh.position.z += d.vz * scaledDt;
        d.mesh.position.y += d.vy * scaledDt;
        d.vy -= 14 * scaledDt;
        if (d.mesh.position.y < 0.45) {
          d.mesh.position.y = 0.45;
          d.vx = 0; d.vy = 0; d.vz = 0;
        }
      }

      const dx = player.root.position.x - d.mesh.position.x;
      const dz = player.root.position.z - d.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < magnetRange && getBackpackUsed() < getBackpackCap()) {
        const pull = 16 * scaledDt;
        d.mesh.position.x += (dx / (dist || 1)) * pull;
        d.mesh.position.z += (dz / (dist || 1)) * pull;
      }
      if (dist < 1.35) {
        const taken = addResourceToPlayer(d.type, d.amount, player.root.position.x, player.root.position.z);
        if (taken > 0) {
          window.SoundFX.pickup();
          scene.remove(d.mesh);
          window.WorldBuilder.disposeObject(d.mesh);
          drops.splice(i, 1);
        }
      } else if (d.age > 45) {
        scene.remove(d.mesh);
        window.WorldBuilder.disposeObject(d.mesh);
        drops.splice(i, 1);
      }
    }

    // 12. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= scaledDt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        window.WorldBuilder.disposeObject(p.mesh);
        particles.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * scaledDt;
        p.mesh.position.y += p.vy * scaledDt;
        p.mesh.position.z += p.vz * scaledDt;
        p.vy -= 14 * scaledDt;
        p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      }
    }

    // 13. Smooth Isometric Follow Camera + Impact Shake
    const camTargetX = player.root.position.x;
    const camTargetZ = player.root.position.z + 18;
    const camTargetY = 17.5;
    camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 6);
    camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 6);
    camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 6);

    if (cameraShake > 0) {
      cameraShake = Math.max(0, cameraShake - dt * 1.4);
      camera.position.x += (Math.random() - 0.5) * cameraShake * 1.2;
      camera.position.y += (Math.random() - 0.5) * cameraShake * 1.2;
    }
    camera.lookAt(player.root.position.x, 1.0, player.root.position.z);

    // 14. Update HUD
    window.UIManager.updateHUD(state, {
      isNight,
      baseHp,
      baseMaxHp,
      activeBears: bears.length,
      gameSpeed,
      investorLanded: helicopter && helicopter.landed,
      actionIcon: ctx.icon,
      actionLabel: ctx.label,
      activeQuest: getActiveQuestInfo()
    });
  }

  function animate(now) {
    animFrameId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    renderer.render(scene, camera);
  }

  // --- Public Game API for UI & Admin Panel ---
  const gameApi = {
    getState: () => state,
    isInvestorLanded: () => !!(helicopter && helicopter.landed),
    saveNow: () => saveGame(),

    triggerManualAction() {
      const ctx = findContextTarget();
      performContextAction(ctx, true);
    },

    buyTool(kind, tier) {
      const list = kind === 'axe' ? CFG.AXES : (kind === 'sword' ? CFG.SWORDS : CFG.PICKAXES);
      const item = list.find((x) => x.tier === tier);
      if (!item || state.cash < item.cost) return;
      state.cash -= item.cost;
      if (kind === 'axe') { state.axeTier = tier; player.equipTool('axe', item); }
      if (kind === 'sword') { state.swordTier = tier; player.equipTool('sword', item); }
      if (kind === 'pickaxe') { state.pickaxeTier = tier; player.equipTool('pickaxe', item); }
      window.SoundFX.upgrade();
      window.UIManager.showToast(`Equipped ${item.name}!`);
      saveGame();
    },

    buyPlayerUpgrade(key) {
      const u = CFG.PLAYER_UPGRADES[key];
      const lv = state.upgrades[key];
      if (!u || lv >= u.maxLevel) return;
      const cost = Math.floor(u.baseCost * Math.pow(u.costMult, lv));
      if (state.cash < cost) return;
      state.cash -= cost;
      state.upgrades[key]++;
      window.SoundFX.upgrade();
      saveGame();
    },

    buyBaseUpgrade() {
      const next = CFG.BASE_TIERS.find((b) => b.level === state.baseLevel + 1);
      if (!next || state.cash < next.cost) return;
      state.cash -= next.cost;
      state.baseLevel = next.level;
      world.rebuildBase(state.baseLevel);
      recalcBaseStats();
      checkMilestoneUnlocks();
      window.SoundFX.upgrade();
      window.UIManager.showToast(`🏰 Built ${next.name}!`);
      saveGame();
    },

    buyDefense(kind) {
      const curLv = kind === 'fence' ? state.fenceLevel : state.towerLevel;
      const next = CFG.DEFENSES[kind][curLv + 1];
      if (!next || state.cash < next.cost) return;
      state.cash -= next.cost;
      if (kind === 'fence') {
        state.fenceLevel++;
        world.rebuildFence(state.fenceLevel);
      } else {
        state.towerLevel++;
        world.rebuildTower(state.towerLevel);
      }
      recalcBaseStats();
      window.SoundFX.upgrade();
      window.UIManager.showToast(`🛡️ Built ${next.name}!`);
      saveGame();
    },

    buyAutomation(key) {
      const a = CFG.AUTOMATION[key];
      const lv = state.automation[key];
      if (!a || lv >= a.maxLevel) return;
      const cost = a.costs[lv + 1];
      if (state.cash < cost) return;
      state.cash -= cost;
      state.automation[key]++;
      if (key === 'miner') world.rebuildMineTrack(state.automation.miner);
      window.SoundFX.upgrade();
      window.UIManager.showToast(`${a.icon} ${a.name} Upgraded!`);
      saveGame();
    },

    claimQuest() {
      const q = getActiveQuestInfo();
      if (!q || q.current < q.target) return;
      const reward = q.reward * CFG.getBiome(state.rebirths).mult;
      state.questIndex++;
      window.SoundFX.upgrade();
      addCash(reward, player.root.position.x, player.root.position.z);
      window.UIManager.showToast(`🎯 Quest Complete! +${CFG.formatMoney(reward)}`);
      saveGame();
    },

    claimOfflineEarnings() {
      if (pendingOfflineCash <= 0) return;
      addCash(pendingOfflineCash);
      window.SoundFX.cash();
      window.UIManager.showToast(`Claimed ${CFG.formatMoney(pendingOfflineCash)} Offline Earnings!`);
      pendingOfflineCash = 0;
      saveGame();
    },

    performRebirth(forceAdmin) {
      const target = CFG.getInvestorTarget(state.rebirths);
      if (!forceAdmin && state.cash < target && !(helicopter && helicopter.landed)) return;
      const nextRebirths = state.rebirths + 1;
      const nextBiome = CFG.getBiome(nextRebirths);

      state = createDefaultState();
      state.rebirths = nextRebirths;
      state.cash = nextBiome.startCash;
      state.netWorth = nextBiome.startCash;
      saveGame();

      buildSceneEntities();
      window.SoundFX.rebirth();
      window.UIManager.showToast(`✨ Welcome to ${nextBiome.name} (x${nextBiome.mult} Income)!`);
    },

    toggleShadows() {
      shadowsEnabled = !shadowsEnabled;
      renderer.shadowMap.enabled = shadowsEnabled;
      sunLight.castShadow = shadowsEnabled;
      return shadowsEnabled;
    },

    // --- Secret Admin Panel API ---
    adminAddCash(amount) {
      addCash(amount, player.root.position.x, player.root.position.z);
      window.SoundFX.cash();
      window.UIManager.showToast(`Admin: +${CFG.formatMoney(amount)}`);
      saveGame();
    },
    adminUnlockAll() {
      state.bearUnlocked = true;
      state.caveUnlocked = true;
      state.baseLevel = 4;
      world.rebuildBase(4);
      world.updateZoneGates(true, true);
      recalcBaseStats();
      window.SoundFX.upgrade();
      window.UIManager.showToast('Admin: All Zones & Shops Unlocked!');
      saveGame();
    },
    adminMaxTools() {
      state.axeTier = 8;
      state.swordTier = 8;
      state.pickaxeTier = 8;
      player.equipTool('axe', CFG.AXES[7]);
      window.SoundFX.upgrade();
      window.UIManager.showToast('Admin: Max Tier 8 Tools Granted!');
      saveGame();
    },
    adminSetSpeed(s) {
      gameSpeed = s;
      window.UIManager.showToast(`Admin: Game Speed x${s}`);
    },
    adminSpawnBears() {
      state.bearUnlocked = true;
      world.updateZoneGates(true, state.caveUnlocked);
      for (let i = 0; i < 3; i++) {
        const b = window.EntityFactory.createBear(scene, 19 + i * 3, -4 + i * 4, true);
        b.raiding = true;
        bears.push(b);
      }
      window.SoundFX.bearRoar();
      window.UIManager.showToast('Admin: 3 Raiding Bears Spawned!');
    },
    adminSummonInvestor() {
      summonInvestorHelicopter();
    },
    adminResetSave() {
      try { localStorage.removeItem(CFG.SAVE_KEY); } catch (e) {}
      state = createDefaultState();
      gameSpeed = 1;
      buildSceneEntities();
      window.UIManager.showToast('Save Data Reset!');
    }
  };

  // --- Bootstrap Engine ---
  function initGame() {
    loadGame();

    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 160);
    camera.position.set(0, 17.5, 19);

    hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b4d3b, 0.75);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
    sunLight.position.set(25, 38, 22);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 110;
    const d = 42;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    buildSceneEntities();
    window.UIManager.init(gameApi);
    checkOfflineEarnings();

    // Keyboard support for desktop testing
    window.addEventListener('keydown', (e) => {
      keysPressed[e.code] = true;
      if (e.code === 'Space' || e.code === 'KeyE') {
        window.SoundFX.unlock();
        gameApi.triggerManualAction();
      }
    });
    window.addEventListener('keyup', (e) => {
      keysPressed[e.code] = false;
    });

    // Resize handling
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Auto-save every 10 seconds + on tab hide
    if (autoSaveTimerId) clearInterval(autoSaveTimerId);
    autoSaveTimerId = setInterval(saveGame, CFG.AUTO_SAVE_INTERVAL_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveGame();
    });

    // Capacitor Landscape Lock & Immersive Status Bar (when running in Android APK)
    try {
      if (window.Capacitor && window.Capacitor.Plugins) {
        if (window.Capacitor.Plugins.ScreenOrientation) {
          window.Capacitor.Plugins.ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => {});
        }
        if (window.Capacitor.Plugins.StatusBar) {
          window.Capacitor.Plugins.StatusBar.hide().catch(() => {});
        }
      }
    } catch (e) {}

    if (animFrameId) cancelAnimationFrame(animFrameId);
    lastTime = performance.now();
    animFrameId = requestAnimationFrame(animate);
  }

  window.addEventListener('load', initGame);
})();
