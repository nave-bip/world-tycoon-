/* ==========================================================================
   Timber Tycoon 3D — Player, 3D Tools, Customer NPC, Tractor, Bears,
   Auto-Units, Investor Helicopter, Drops & Particle Effects
   ========================================================================== */

window.EntityFactory = (function () {
  const makeMat = (c, o) => window.WorldBuilder.makeMat(c, o);

  // --- Low-Poly 3D Tool Meshes (Visually updates per tier!) ---
  function createToolMesh(kind, tierCfg) {
    const g = new THREE.Group();
    const s = tierCfg.scale || 1.0;

    if (kind === 'axe') {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 1.35 * s, 6),
        makeMat(tierCfg.handleColor || 0x6b4423)
      );
      handle.position.y = 0.55 * s;
      g.add(handle);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.52 * s, 0.38 * s, 0.12),
        makeMat(tierCfg.bladeColor, {
          emissive: tierCfg.emissive || 0x000000,
          emissiveIntensity: tierCfg.emissive ? 0.75 : 0,
          metalness: tierCfg.tier >= 4 ? 0.75 : 0.2
        })
      );
      blade.position.set(0.22 * s, 1.08 * s, 0);
      g.add(blade);
    } else if (kind === 'sword') {
      const hilt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6),
        makeMat(tierCfg.hiltColor || 0x5c3a21)
      );
      hilt.position.y = 0.2;
      g.add(hilt);
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.1, 0.14),
        makeMat(tierCfg.hiltColor || 0xb45309)
      );
      guard.position.y = 0.42;
      g.add(guard);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.16 * s, 1.25 * s, 0.06),
        makeMat(tierCfg.bladeColor, {
          emissive: tierCfg.emissive || 0x000000,
          emissiveIntensity: tierCfg.emissive ? 0.85 : 0,
          metalness: 0.7
        })
      );
      blade.position.y = 0.45 + 0.62 * s;
      g.add(blade);
    } else if (kind === 'pickaxe') {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 1.35 * s, 6),
        makeMat(tierCfg.handleColor || 0x6b4423)
      );
      handle.position.y = 0.55 * s;
      g.add(handle);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.95 * s, 0.18 * s, 0.16),
        makeMat(tierCfg.headColor, {
          emissive: tierCfg.emissive || 0x000000,
          emissiveIntensity: tierCfg.emissive ? 0.8 : 0,
          metalness: 0.75
        })
      );
      head.position.y = 1.15 * s;
      g.add(head);
    }
    return g;
  }

  // --- Player Character ---
  function createPlayer(scene, biome) {
    const root = new THREE.Group();
    root.position.set(0, 0, 1.2);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 0.55), makeMat(biome.skinShirt));
    body.position.y = 1.18;
    body.castShadow = true;
    root.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), makeMat(0xfcd5b5));
    head.position.y = 2.05;
    head.castShadow = true;
    root.add(head);

    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.55, 0.3, 6), makeMat(biome.skinHat));
    hat.position.y = 2.45;
    root.add(hat);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.35), makeMat(0x78350f));
    backpack.position.set(0, 1.25, -0.42);
    root.add(backpack);

    const legMat = makeMat(0x1e3a8a);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.32), legMat);
    leftLeg.position.set(-0.22, 0.35, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.32), legMat);
    rightLeg.position.set(0.22, 0.35, 0);
    root.add(leftLeg, rightLeg);

    const armPivot = new THREE.Group();
    armPivot.position.set(0.56, 1.5, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), makeMat(biome.skinShirt));
    rightArm.position.y = -0.25;
    armPivot.add(rightArm);

    const toolHolder = new THREE.Group();
    toolHolder.position.set(0, -0.55, 0.25);
    toolHolder.rotation.x = Math.PI / 2.6;
    armPivot.add(toolHolder);
    root.add(armPivot);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), makeMat(biome.skinShirt));
    leftArm.position.set(-0.56, 1.25, 0);
    root.add(leftArm);

    scene.add(root);

    let currentToolKey = '';

    function equipTool(kind, tierCfg) {
      const key = kind + '_' + tierCfg.tier;
      if (key === currentToolKey) return;
      currentToolKey = key;
      while (toolHolder.children.length > 0) {
        const c = toolHolder.children[0];
        toolHolder.remove(c);
        window.WorldBuilder.disposeObject(c);
      }
      toolHolder.add(createToolMesh(kind, tierCfg));
    }

    function updateSkin(newBiome) {
      body.material.color.setHex(newBiome.skinShirt);
      rightArm.material.color.setHex(newBiome.skinShirt);
      leftArm.material.color.setHex(newBiome.skinShirt);
      hat.material.color.setHex(newBiome.skinHat);
    }

    return {
      root,
      leftLeg,
      rightLeg,
      leftArm,
      armPivot,
      equipTool,
      updateSkin,
      swingTimer: 0,
      walkPhase: 0,
      radius: 0.75
    };
  }

  // --- Customer NPC ---
  function createCustomer(scene, order) {
    const root = new THREE.Group();
    const shirtColors = [0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0xdb2777];
    const shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), makeMat(shirt));
    body.position.y = 1.15;
    body.castShadow = true;
    root.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), makeMat(0xfde68a));
    head.position.y = 1.98;
    root.add(head);

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.42), makeMat(0x334155));
    legs.position.y = 0.33;
    root.add(legs);

    // Spawn south of counter and walk to counter
    root.position.set((Math.random() - 0.5) * 8, 0, 17);
    scene.add(root);

    return {
      root,
      order, // { resource: 'wood'|'meat'|'gold', required: N, delivered: 0 }
      state: 'arriving', // 'arriving' | 'waiting' | 'leaving'
      targetX: 0,
      targetZ: 6.7,
      speed: 5.5
    };
  }

  // --- Logging Tractor ---
  function createTractor(scene) {
    const root = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 3.0), makeMat(0xeab308));
    chassis.position.y = 0.95;
    chassis.castShadow = true;
    root.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.3), makeMat(0x1e293b));
    cab.position.set(0, 1.95, -0.45);
    cab.castShadow = true;
    root.add(cab);

    const saw = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 10), makeMat(0xe2e8f0, { metalness: 0.8 }));
    saw.position.set(0, 0.75, 1.75);
    root.add(saw);

    const wheelMat = makeMat(0x111827);
    [[-1.1, 0.55, 1.0], [1.1, 0.55, 1.0], [-1.15, 0.7, -1.0], [1.15, 0.7, -1.0]].forEach(([wx, wy, wz], idx) => {
      const r = idx >= 2 ? 0.7 : 0.52;
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.42, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      root.add(w);
    });

    root.position.set(-8, 0, 7);
    root.visible = false;
    scene.add(root);

    return {
      root,
      saw,
      state: 'seeking', // 'seeking' | 'chopping' | 'returning'
      targetTree: null,
      cargo: 0,
      chopTimer: 0
    };
  }

  // --- Bear Enemy ---
  function createBear(scene, x, z, isNight) {
    const root = new THREE.Group();
    const fur = makeMat(isNight ? 0x3b1f14 : 0x5c3317);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 2.2), fur);
    torso.position.y = 1.05;
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), fur);
    head.position.set(0, 1.3, 1.35);
    root.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.35, 0.42), makeMat(0x8b5a2b));
    snout.position.set(0, 1.12, 1.9);
    root.add(snout);

    const eyeMat = makeMat(isNight ? 0xef4444 : 0x111827, {
      emissive: isNight ? 0xdc2626 : 0x000000,
      emissiveIntensity: isNight ? 1.0 : 0
    });
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), eyeMat);
    leftEye.position.set(-0.24, 1.48, 1.8);
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), eyeMat);
    rightEye.position.set(0.24, 1.48, 1.8);
    root.add(leftEye, rightEye);

    [[-0.48, 0.35, 0.72], [0.48, 0.35, 0.72], [-0.48, 0.35, -0.72], [0.48, 0.35, -0.72]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.7, 0.42), fur);
      leg.position.set(lx, ly, lz);
      root.add(leg);
    });

    root.position.set(x, 0, z);
    scene.add(root);

    return {
      root,
      hp: isNight ? 160 : 120,
      maxHp: isNight ? 160 : 120,
      speed: isNight ? 5.6 : 3.9,
      attackCooldown: 0,
      hitFlash: 0,
      raiding: false,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2
    };
  }

  // --- Auto-Hunter NPC ---
  function createAutoHunter(scene) {
    const root = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), makeMat(0x166534));
    body.position.y = 1.1;
    body.castShadow = true;
    root.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), makeMat(0xfcd5b5));
    head.position.y = 1.9;
    root.add(head);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.15), makeMat(0x14532d));
    cape.position.set(0, 1.1, -0.32);
    root.add(cape);
    root.position.set(18, 0, 6);
    root.visible = false;
    scene.add(root);
    return { root, attackTimer: 0 };
  }

  // --- Auto-Miner Minecart ---
  function createMinecart(scene) {
    const root = new THREE.Group();
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 1.7), makeMat(0x475569));
    cart.position.y = 0.65;
    cart.castShadow = true;
    root.add(cart);
    const goldPile = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      makeMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.5 })
    );
    goldPile.position.y = 1.1;
    root.add(goldPile);
    root.position.set(-29, 0, -24);
    root.visible = false;
    scene.add(root);
    return { root, goldPile, progress: 0, dir: 1, carryTimer: 0 };
  }

  // --- Sales Manager NPC ---
  function createSalesManager(scene) {
    const root = new THREE.Group();
    const suit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), makeMat(0x0f172a));
    suit.position.y = 1.1;
    suit.castShadow = true;
    root.add(suit);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.1), makeMat(0xef4444));
    tie.position.set(0, 1.15, 0.25);
    root.add(tie);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), makeMat(0xfde68a));
    head.position.y = 1.92;
    root.add(head);
    root.position.set(1.4, 0, 4.0);
    root.visible = false;
    scene.add(root);
    return { root, sellTimer: 0 };
  }

  // --- Investor Helicopter & NPC ---
  function createInvestorHelicopter(scene) {
    const root = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 4.6), makeMat(0x0f172a, { metalness: 0.6 }));
    fuselage.position.y = 1.5;
    fuselage.castShadow = true;
    root.add(fuselage);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.32, 4.68), makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.4 }));
    stripe.position.y = 1.4;
    root.add(stripe);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.4), makeMat(0x38bdf8, { metalness: 0.9, roughness: 0.1 }));
    glass.position.set(0, 1.75, 1.75);
    root.add(glass);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 3.8), makeMat(0x1e293b));
    tail.position.set(0, 1.6, -3.8);
    root.add(tail);

    const rotor = new THREE.Group();
    rotor.position.set(0, 2.7, 0);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 0.35), makeMat(0xe2e8f0));
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 7.2), makeMat(0xe2e8f0));
    rotor.add(blade1, blade2);
    root.add(rotor);

    // Investor NPC standing beside helicopter once landed
    const npc = new THREE.Group();
    const npcBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.55), makeMat(0x111827));
    npcBody.position.y = 1.15;
    const npcHead = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), makeMat(0xfcd5b5));
    npcHead.position.y = 2.02;
    const topHat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.65, 8), makeMat(0xfacc15));
    topHat.position.y = 2.55;
    npc.add(npcBody, npcHead, topHat);
    npc.position.set(-3.2, 0, 1.5);
    npc.visible = false;
    root.add(npc);

    root.position.set(10.5, 26, -17.5);
    root.visible = false;
    scene.add(root);

    return {
      root,
      rotor,
      npc,
      active: false,
      landed: false,
      targetY: 0.25
    };
  }

  // --- Resource Drop Pickup (Wood Log / Meat / Gold Nugget) ---
  function createDrop(scene, type, x, z, amount) {
    let mesh;
    if (type === 'wood') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 6), makeMat(0x8b5a2b));
      mesh.rotation.z = Math.PI / 2;
    } else if (type === 'meat') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.45), makeMat(0xef4444));
    } else {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        makeMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.7, metalness: 0.8 })
      );
    }
    mesh.position.set(x, 0.45, z);
    scene.add(mesh);
    return {
      mesh,
      type,
      amount,
      age: 0,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 4.5 + Math.random() * 2,
      vz: (Math.random() - 0.5) * 4.5
    };
  }

  // --- Particle Burst ---
  function spawnParticles(scene, list, x, y, z, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        makeMat(color, { emissive: color, emissiveIntensity: 0.25 })
      );
      m.position.set(x, y, z);
      scene.add(m);
      list.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 7,
        vy: 3.5 + Math.random() * 4,
        vz: (Math.random() - 0.5) * 7,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  // --- Turret Projectile ---
  function createProjectile(scene, startPos, targetBear, damage, color) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 6, 6),
      makeMat(color, { emissive: color, emissiveIntensity: 0.9 })
    );
    mesh.position.copy(startPos);
    scene.add(mesh);
    return { mesh, target: targetBear, damage, speed: 28, life: 2.0 };
  }

  return {
    createPlayer,
    createCustomer,
    createTractor,
    createBear,
    createAutoHunter,
    createMinecart,
    createSalesManager,
    createInvestorHelicopter,
    createDrop,
    spawnParticles,
    createProjectile
  };
})();
