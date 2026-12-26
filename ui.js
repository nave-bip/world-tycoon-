/* ==========================================================================
   Timber Tycoon 3D — UI Manager, Multi-Touch Joystick, Shops & Admin Panel
   ========================================================================== */

window.UIManager = (function () {
  const CFG = window.GAME_CONFIG;
  let gameApi = null;
  let activeShopTab = 'axe';
  let pinBuffer = '';
  let resetConfirmArmed = false;

  // Multi-touch joystick state
  const joyState = {
    active: false,
    touchId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    maxRadius: 42
  };

  // Long-press on cash counter for Admin Panel
  let cashPressTimer = null;

  function el(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const c = el('toast-container');
    if (!c) return;
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    c.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 2200);
  }

  function spawnFloatingText(screenX, screenY, text, color) {
    const layer = el('world-overlays');
    if (!layer) return;
    const node = document.createElement('div');
    node.className = 'float-text';
    node.textContent = text;
    node.style.color = color || '#facc15';
    node.style.left = screenX + 'px';
    node.style.top = screenY + 'px';
    layer.appendChild(node);

    let y = screenY;
    let alpha = 1;
    function anim() {
      y -= 1.1;
      alpha -= 0.025;
      node.style.top = y + 'px';
      node.style.opacity = Math.max(0, alpha).toFixed(2);
      if (alpha > 0) {
        requestAnimationFrame(anim);
      } else {
        node.remove();
      }
    }
    requestAnimationFrame(anim);
  }

  function updateCustomerBubble(visible, screenX, screenY, text) {
    const b = el('customer-bubble');
    if (!b) return;
    if (!visible) {
      b.style.display = 'none';
      return;
    }
    b.style.display = 'block';
    b.style.left = screenX + 'px';
    b.style.top = screenY + 'px';
    b.textContent = text;
  }

  function openModal(id) {
    closeAllModals();
    const m = el(id);
    if (m) m.classList.add('open');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
    resetConfirmArmed = false;
  }

  function openShop(tab) {
    activeShopTab = tab || activeShopTab;
    renderShop();
    openModal('modal-shop');
  }

  function renderShop() {
    if (!gameApi) return;
    const st = gameApi.getState();
    const tabs = [
      { id: 'axe', label: '🪓 Axes' },
      { id: 'sword', label: '⚔️ Swords' },
      { id: 'pickaxe', label: '⛏️ Pickaxes' },
      { id: 'player', label: '🎒 Upgrades' },
      { id: 'base', label: '🏰 Base & Defense' },
      { id: 'auto', label: '🚜 Automation' }
    ];

    const tabBar = el('shop-tabs');
    tabBar.innerHTML = '';
    tabs.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (t.id === activeShopTab ? ' active' : '');
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        activeShopTab = t.id;
        renderShop();
      });
      tabBar.appendChild(btn);
    });

    const body = el('shop-body');
    body.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    if (activeShopTab === 'axe') {
      CFG.AXES.forEach((axe) => {
        const owned = st.axeTier >= axe.tier;
        const canBuy = !owned && st.axeTier === axe.tier - 1 && st.cash >= axe.cost;
        const locked = !owned && st.axeTier < axe.tier - 1;
        grid.appendChild(makeShopCard(
          `T${axe.tier} ${axe.name}`,
          `DMG: ${axe.damage} • Yield: +${axe.yield} Wood/hit`,
          owned ? 'OWNED' : CFG.formatMoney(axe.cost),
          owned,
          locked,
          canBuy,
          () => gameApi.buyTool('axe', axe.tier)
        ));
      });
    } else if (activeShopTab === 'sword') {
      if (!st.bearUnlocked) {
        const notice = document.createElement('p');
        notice.style.color = '#fca5a5';
        notice.style.fontSize = '13px';
        notice.textContent = `🔒 Unlocks when Net Worth reaches ${CFG.formatMoney(CFG.UNLOCK_MILESTONES.bearZoneNetWorth)} (Bear Zone).`;
        body.appendChild(notice);
      }
      CFG.SWORDS.slice(1).forEach((sw) => {
        const owned = st.swordTier >= sw.tier;
        const locked = !st.bearUnlocked || (!owned && st.swordTier < sw.tier - 1);
        const canBuy = !owned && !locked && st.cash >= sw.cost;
        grid.appendChild(makeShopCard(
          `T${sw.tier} ${sw.name}`,
          `DMG: ${sw.damage} • Meat Yield: +${sw.yield}`,
          owned ? 'OWNED' : CFG.formatMoney(sw.cost),
          owned,
          locked,
          canBuy,
          () => gameApi.buyTool('sword', sw.tier)
        ));
      });
    } else if (activeShopTab === 'pickaxe') {
      if (!st.caveUnlocked) {
        const notice = document.createElement('p');
        notice.style.color = '#fde047';
        notice.style.fontSize = '13px';
        notice.textContent = `🔒 Unlocks with Stone Fortress or ${CFG.formatMoney(CFG.UNLOCK_MILESTONES.goldCaveNetWorth)} Net Worth (Gold Cave).`;
        body.appendChild(notice);
      }
      CFG.PICKAXES.slice(1).forEach((pk) => {
        const owned = st.pickaxeTier >= pk.tier;
        const locked = !st.caveUnlocked || (!owned && st.pickaxeTier < pk.tier - 1);
        const canBuy = !owned && !locked && st.cash >= pk.cost;
        grid.appendChild(makeShopCard(
          `T${pk.tier} ${pk.name}`,
          `DMG: ${pk.damage} • Gold Yield: +${pk.yield}`,
          owned ? 'OWNED' : CFG.formatMoney(pk.cost),
          owned,
          locked,
          canBuy,
          () => gameApi.buyTool('pickaxe', pk.tier)
        ));
      });
    } else if (activeShopTab === 'player') {
      ['backpack', 'speed', 'magnet'].forEach((key) => {
        const u = CFG.PLAYER_UPGRADES[key];
        const lv = st.upgrades[key];
        const isMax = lv >= u.maxLevel;
        const cost = Math.floor(u.baseCost * Math.pow(u.costMult, lv));
        const curVal = u.valueAt(lv);
        const nextVal = isMax ? curVal : u.valueAt(lv + 1);
        const unit = key === 'backpack' ? ' cap' : (key === 'speed' ? ' spd' : 'm pull');
        grid.appendChild(makeShopCard(
          `${u.icon} ${u.name} (Lv ${lv}/${u.maxLevel})`,
          `${u.desc} • Now: ${curVal}${unit}${isMax ? '' : ' → ' + nextVal + unit}`,
          isMax ? 'MAXED' : CFG.formatMoney(cost),
          isMax,
          false,
          !isMax && st.cash >= cost,
          () => gameApi.buyPlayerUpgrade(key)
        ));
      });
    } else if (activeShopTab === 'base') {
      // Base Tiers
      const nextBase = CFG.BASE_TIERS.find((b) => b.level === st.baseLevel + 1);
      const curBase = CFG.BASE_TIERS.find((b) => b.level === st.baseLevel);
      grid.appendChild(makeShopCard(
        `🏰 Base: ${curBase.name} (Lv ${st.baseLevel}/4)`,
        nextBase ? `Next: ${nextBase.name} — ${nextBase.desc}` : 'Max Fortress Built!',
        nextBase ? CFG.formatMoney(nextBase.cost) : 'MAXED',
        !nextBase,
        false,
        !!nextBase && st.cash >= nextBase.cost,
        () => gameApi.buyBaseUpgrade()
      ));

      // Fence
      const nextFence = CFG.DEFENSES.fence[st.fenceLevel + 1];
      const curFence = CFG.DEFENSES.fence[st.fenceLevel];
      grid.appendChild(makeShopCard(
        `🚧 ${curFence.name} (Lv ${st.fenceLevel}/3)`,
        nextFence ? `Next: ${nextFence.name} — ${nextFence.desc}` : 'Maximum Perimeter Walls!',
        nextFence ? CFG.formatMoney(nextFence.cost) : 'MAXED',
        !nextFence,
        false,
        !!nextFence && st.cash >= nextFence.cost,
        () => gameApi.buyDefense('fence')
      ));

      // Watchtower
      const nextTower = CFG.DEFENSES.tower[st.towerLevel + 1];
      const curTower = CFG.DEFENSES.tower[st.towerLevel];
      grid.appendChild(makeShopCard(
        `🗼 ${curTower.name} (Lv ${st.towerLevel}/3)`,
        nextTower ? `Next: ${nextTower.name} — ${nextTower.desc}` : 'Auto-Turret MK3 Active (+Auto Meat Collect)!',
        nextTower ? CFG.formatMoney(nextTower.cost) : 'MAXED',
        !nextTower,
        false,
        !!nextTower && st.cash >= nextTower.cost,
        () => gameApi.buyDefense('tower')
      ));
    } else if (activeShopTab === 'auto') {
      ['tractor', 'hunter', 'miner', 'salesManager'].forEach((key) => {
        const a = CFG.AUTOMATION[key];
        const lv = st.automation[key];
        const isMax = lv >= a.maxLevel;
        const cost = isMax ? 0 : a.costs[lv + 1];
        const locked = (key === 'hunter' && !st.bearUnlocked) || (key === 'miner' && !st.caveUnlocked);
        grid.appendChild(makeShopCard(
          `${a.icon} ${a.name} (Lv ${lv}/${a.maxLevel})`,
          locked ? '🔒 Unlock required zone first' : a.descAt(lv),
          isMax ? 'MAXED' : CFG.formatMoney(cost),
          isMax,
          locked,
          !isMax && !locked && st.cash >= cost,
          () => gameApi.buyAutomation(key)
        ));
      });
    }

    body.appendChild(grid);
  }

  function makeShopCard(title, desc, btnLabel, owned, locked, canBuy, onClick) {
    const card = document.createElement('div');
    card.className = 'shop-item' + (owned ? ' owned' : '') + (locked ? ' locked' : '');
    const info = document.createElement('div');
    info.className = 'item-info';
    const h4 = document.createElement('h4');
    h4.textContent = title;
    const p = document.createElement('p');
    p.textContent = desc;
    info.appendChild(h4);
    info.appendChild(p);

    const btn = document.createElement('button');
    btn.className = 'buy-btn';
    btn.textContent = btnLabel;
    btn.disabled = owned || locked || !canBuy;
    btn.addEventListener('click', () => {
      onClick();
      renderShop();
    });

    card.appendChild(info);
    card.appendChild(btn);
    return card;
  }

  function openInvestorModal() {
    if (!gameApi) return;
    const st = gameApi.getState();
    const target = CFG.getInvestorTarget(st.rebirths);
    const nextBiome = CFG.getBiome(st.rebirths + 1);
    const canRebirth = st.cash >= target || gameApi.isInvestorLanded();

    el('investor-target-text').textContent = CFG.formatMoney(target);
    el('investor-cash-text').textContent = CFG.formatMoney(st.cash);
    el('investor-next-biome').textContent = nextBiome.name;
    el('investor-next-mult').textContent = `x${nextBiome.mult} Permanent Income`;
    el('investor-start-cash').textContent = CFG.formatMoney(nextBiome.startCash);
    el('investor-skin').textContent = nextBiome.skinName;

    const btn = el('btn-accept-rebirth');
    btn.disabled = !canRebirth;
    btn.textContent = canRebirth ? 'Accept Buyout & Rebirth!' : `Need ${CFG.formatMoney(Math.max(0, target - st.cash))} More`;
    openModal('modal-investor');
  }

  function openOfflineModal(secondsAway, earned) {
    const mins = Math.floor(secondsAway / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    const timeStr = hrs > 0 ? `${hrs}h ${remMins}m` : `${Math.max(1, remMins)}m`;
    el('offline-time-text').textContent = timeStr;
    el('offline-earned-text').textContent = CFG.formatMoney(earned);
    openModal('modal-offline');
  }

  function openPinModal() {
    pinBuffer = '';
    el('pin-display').textContent = '----';
    openModal('modal-pin');
  }

  function handlePinKey(k) {
    if (k === 'C') {
      pinBuffer = '';
    } else if (k === 'OK') {
      if (pinBuffer === '0909') {
        window.SoundFX.upgrade();
        openModal('modal-admin');
        return;
      } else {
        window.SoundFX.error();
        showToast('Invalid Access Code');
        pinBuffer = '';
      }
    } else if (pinBuffer.length < 4) {
      pinBuffer += k;
      if (pinBuffer.length === 4 && pinBuffer === '0909') {
        window.SoundFX.upgrade();
        openModal('modal-admin');
        return;
      }
    }
    el('pin-display').textContent = pinBuffer.padEnd(4, '-');
  }

  function updateHUD(st, context) {
    el('hud-cash').textContent = CFG.formatMoney(st.cash);
    el('hud-wood').textContent = Math.floor(st.wood);
    el('hud-meat').textContent = Math.floor(st.meat);
    el('hud-gold').textContent = Math.floor(st.gold);

    const carried = Math.floor(st.wood + st.meat + st.gold);
    const maxCap = CFG.PLAYER_UPGRADES.backpack.valueAt(st.upgrades.backpack);
    const bp = el('hud-backpack-pill');
    el('hud-backpack').textContent = `${carried}/${maxCap}`;
    bp.classList.toggle('full', carried >= maxCap);

    // Investor bar
    const target = CFG.getInvestorTarget(st.rebirths);
    const pct = Math.min(100, (st.cash / target) * 100);
    const biome = CFG.getBiome(st.rebirths);
    el('hud-biome').textContent = `${biome.name} (x${biome.mult})`;
    el('hud-investor-txt').textContent = `${CFG.formatMoney(st.cash)} / ${CFG.formatMoney(target)}`;
    el('hud-investor-fill').style.width = pct.toFixed(1) + '%';
    el('investor-bar').classList.toggle('ready', st.cash >= target || context.investorLanded);

    // Day/Night & Base HP
    el('hud-time').textContent = context.isNight ? '🌙 Night' : '☀️ Day';
    const hpPill = el('base-hp-pill');
    if (context.baseHp < context.baseMaxHp || context.activeBears > 0) {
      hpPill.classList.add('visible');
      el('hud-base-hp').textContent = `🏰 ${Math.ceil(context.baseHp)}/${context.baseMaxHp}`;
    } else {
      hpPill.classList.remove('visible');
    }

    // Speed badge
    const spBadge = el('speed-badge');
    if (context.gameSpeed > 1) {
      spBadge.classList.add('visible');
      spBadge.textContent = `⏩ x${context.gameSpeed} Speed`;
    } else {
      spBadge.classList.remove('visible');
    }

    // Action button label
    el('action-ico').textContent = context.actionIcon || '🪓';
    el('action-lbl').textContent = context.actionLabel || 'ACTION';

    // Quest Tracker
    const q = context.activeQuest;
    const qt = el('quest-tracker');
    if (!q) {
      qt.style.display = 'none';
    } else {
      qt.style.display = 'block';
      const done = q.current >= q.target;
      qt.classList.toggle('complete', done);
      el('quest-title').textContent = q.title;
      el('quest-progress').textContent = `${Math.min(q.current, q.target)}/${q.target}`;
      el('quest-reward').textContent = `+${CFG.formatMoney(q.reward * biome.mult)}`;
      el('quest-claim-btn').style.display = done ? 'inline-block' : 'none';
    }
  }

  function initJoystick() {
    const zone = el('joystick-zone');
    const base = el('joystick-base');
    const knob = el('joystick-knob');
    if (!zone || !base || !knob) return;

    function startJoy(clientX, clientY, touchId) {
      window.SoundFX.unlock();
      joyState.active = true;
      joyState.touchId = touchId;
      const rect = base.getBoundingClientRect();
      joyState.originX = rect.left + rect.width / 2;
      joyState.originY = rect.top + rect.height / 2;
      moveJoy(clientX, clientY);
    }

    function moveJoy(clientX, clientY) {
      if (!joyState.active) return;
      let dx = clientX - joyState.originX;
      let dy = clientY - joyState.originY;
      const dist = Math.hypot(dx, dy);
      if (dist > joyState.maxRadius) {
        dx = (dx / dist) * joyState.maxRadius;
        dy = (dy / dist) * joyState.maxRadius;
      }
      joyState.dx = dx / joyState.maxRadius;
      joyState.dy = dy / joyState.maxRadius;
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }

    function endJoy() {
      joyState.active = false;
      joyState.touchId = null;
      joyState.dx = 0;
      joyState.dy = 0;
      knob.style.transform = 'translate(0px, 0px)';
    }

    // Multi-touch events
    zone.addEventListener('touchstart', (e) => {
      if (joyState.active) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      startJoy(t.clientX, t.clientY, t.identifier);
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      if (!joyState.active) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyState.touchId) {
          e.preventDefault();
          moveJoy(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    function onTouchEnd(e) {
      if (!joyState.active) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyState.touchId) {
          endJoy();
          break;
        }
      }
    }
    zone.addEventListener('touchend', onTouchEnd, { passive: true });
    zone.addEventListener('touchcancel', onTouchEnd, { passive: true });

    // Mouse fallback for desktop preview
    let mouseDown = false;
    zone.addEventListener('mousedown', (e) => {
      mouseDown = true;
      startJoy(e.clientX, e.clientY, 'mouse');
    });
    window.addEventListener('mousemove', (e) => {
      if (mouseDown) moveJoy(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
      if (mouseDown) {
        mouseDown = false;
        endJoy();
      }
    });
  }

  function init(api) {
    gameApi = api;
    initJoystick();

    // Cash counter long-press -> Secret Admin PIN
    const cashPill = el('pill-cash');
    const startPress = () => {
      clearTimeout(cashPressTimer);
      cashPressTimer = setTimeout(() => {
        openPinModal();
      }, 1500);
    };
    const cancelPress = () => clearTimeout(cashPressTimer);
    cashPill.addEventListener('touchstart', startPress, { passive: true });
    cashPill.addEventListener('touchend', cancelPress, { passive: true });
    cashPill.addEventListener('touchcancel', cancelPress, { passive: true });
    cashPill.addEventListener('mousedown', startPress);
    cashPill.addEventListener('mouseup', cancelPress);
    cashPill.addEventListener('mouseleave', cancelPress);

    // Top HUD buttons
    el('investor-bar').addEventListener('click', openInvestorModal);
    el('btn-mute').addEventListener('click', () => {
      const next = !window.SoundFX.isMuted();
      window.SoundFX.setMuted(next);
      el('btn-mute').textContent = next ? '🔇' : '🔊';
    });
    el('btn-settings').addEventListener('click', () => openModal('modal-settings'));

    // Quest claim
    el('quest-tracker').addEventListener('click', () => gameApi.claimQuest());

    // Quick Dock buttons
    el('dock-tools').addEventListener('click', () => openShop('axe'));
    el('dock-upgrades').addEventListener('click', () => openShop('player'));
    el('dock-base').addEventListener('click', () => openShop('base'));
    el('dock-auto').addEventListener('click', () => openShop('auto'));

    // Action button (multi-touch safe!)
    const actBtn = el('action-btn');
    actBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      window.SoundFX.unlock();
      gameApi.triggerManualAction();
    }, { passive: false });
    actBtn.addEventListener('click', () => {
      window.SoundFX.unlock();
      gameApi.triggerManualAction();
    });

    // Close buttons
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    // Settings modal controls
    el('btn-toggle-shadows').addEventListener('click', () => {
      const enabled = gameApi.toggleShadows();
      el('btn-toggle-shadows').textContent = enabled ? 'ON' : 'OFF';
    });
    el('btn-save-now').addEventListener('click', () => {
      gameApi.saveNow();
      showToast('Progress Saved!');
    });
    el('btn-open-pin').addEventListener('click', openPinModal);

    // Investor rebirth confirm
    el('btn-accept-rebirth').addEventListener('click', () => {
      gameApi.performRebirth();
      closeAllModals();
    });

    // Offline claim
    el('btn-claim-offline').addEventListener('click', () => {
      gameApi.claimOfflineEarnings();
      closeAllModals();
    });

    // PIN Keypad
    document.querySelectorAll('.pin-key').forEach((k) => {
      k.addEventListener('click', () => handlePinKey(k.dataset.key));
    });

    // Admin Panel actions
    el('adm-cash-10k').addEventListener('click', () => gameApi.adminAddCash(10000));
    el('adm-cash-1m').addEventListener('click', () => gameApi.adminAddCash(1000000));
    el('adm-cash-10m').addEventListener('click', () => gameApi.adminAddCash(10000000));
    el('adm-cash-custom-btn').addEventListener('click', () => {
      const val = parseFloat(el('adm-cash-custom').value);
      if (isFinite(val) && val > 0) {
        gameApi.adminAddCash(val);
        el('adm-cash-custom').value = '';
      }
    });
    el('adm-unlock-all').addEventListener('click', () => gameApi.adminUnlockAll());
    el('adm-max-tools').addEventListener('click', () => gameApi.adminMaxTools());
    el('adm-speed-1').addEventListener('click', () => gameApi.adminSetSpeed(1));
    el('adm-speed-2').addEventListener('click', () => gameApi.adminSetSpeed(2));
    el('adm-speed-5').addEventListener('click', () => gameApi.adminSetSpeed(5));
    el('adm-spawn-bears').addEventListener('click', () => gameApi.adminSpawnBears());
    el('adm-summon-investor').addEventListener('click', () => gameApi.adminSummonInvestor());
    el('adm-trigger-rebirth').addEventListener('click', () => {
      gameApi.performRebirth(true);
      closeAllModals();
    });
    el('adm-reset-save').addEventListener('click', () => {
      const btn = el('adm-reset-save');
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        btn.textContent = 'Tap Again to Confirm Reset';
        return;
      }
      gameApi.adminResetSave();
      btn.textContent = 'Full Save Reset';
      closeAllModals();
    });
  }

  return {
    init,
    updateHUD,
    openShop,
    openInvestorModal,
    openOfflineModal,
    showToast,
    spawnFloatingText,
    updateCustomerBubble,
    getJoystickVector: () => ({ x: joyState.dx, y: joyState.dy })
  };
})();
