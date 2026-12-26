/* ==========================================================================
   Timber Tycoon 3D — Low-Poly 3D World, Biomes, Day/Night & Collisions
   ========================================================================== */

window.WorldBuilder = (function () {
  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry && !child.geometry.userData.shared) {
          child.geometry.dispose();
        }
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m && !m.userData.shared) m.dispose();
            });
          } else if (!child.material.userData.shared) {
            child.material.dispose();
          }
        }
      }
    });
  }

  function makeMat(color, opts = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: 0.82,
      metalness: 0.08,
      flatShading: true
    }, opts));
  }

  function createWorld(scene, biome) {
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const colliders = []; // { type: 'circle', x, z, r, active, tag } or { type: 'box', minX, maxX, minZ, maxZ, active, tag }
    const nightLights = []; // point lights & emissive lanterns toggled at night
    const trees = [];
    const goldVeins = [];
    const shopPads = [];
    const dynamicGroups = {
      base: new THREE.Group(),
      fence: new THREE.Group(),
      tower: new THREE.Group(),
      bearGate: new THREE.Group(),
      caveGate: new THREE.Group(),
      mineTrack: new THREE.Group()
    };
    Object.values(dynamicGroups).forEach((g) => worldGroup.add(g));

    // --- Ground Planes ---
    const mainGround = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 110),
      makeMat(biome.groundColor, { roughness: 0.95 })
    );
    mainGround.rotation.x = -Math.PI / 2;
    mainGround.receiveShadow = true;
    worldGroup.add(mainGround);

    // Bear Zone ground patch (east side)
    const bearGround = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 56),
      makeMat(biome.bearGroundColor, { roughness: 0.96 })
    );
    bearGround.rotation.x = -Math.PI / 2;
    bearGround.position.set(34, 0.02, 10);
    bearGround.receiveShadow = true;
    worldGroup.add(bearGround);

    // Base clearing dirt pad
    const basePad = new THREE.Mesh(
      new THREE.CylinderGeometry(13.5, 14.5, 0.14, 16),
      makeMat(0xa68a64, { roughness: 0.95 })
    );
    basePad.position.set(0, 0.01, -1);
    basePad.receiveShadow = true;
    worldGroup.add(basePad);

    // Cave floor (northwest)
    const caveFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 26),
      makeMat(0x2d2a32, { roughness: 0.92 })
    );
    caveFloor.rotation.x = -Math.PI / 2;
    caveFloor.position.set(-31, 0.03, -29);
    caveFloor.receiveShadow = true;
    worldGroup.add(caveFloor);

    // --- Helipad (for Investor NPC) ---
    const helipadGroup = new THREE.Group();
    helipadGroup.position.set(10.5, 0.05, -17.5);
    const padBase = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.8, 0.18, 12), makeMat(0x334155));
    padBase.receiveShadow = true;
    helipadGroup.add(padBase);
    const padRing = new THREE.Mesh(new THREE.RingGeometry(3.5, 4.0, 24), makeMat(0xfacc15, { side: THREE.DoubleSide }));
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.11;
    helipadGroup.add(padRing);
    // Letter H on helipad
    const hMat = makeMat(0xf8fafc);
    const hLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 2.6), hMat);
    hLeft.position.set(-0.9, 0.11, 0);
    const hRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 2.6), hMat);
    hRight.position.set(0.9, 0.11, 0);
    const hMid = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.45), hMat);
    hMid.position.set(0, 0.11, 0);
    helipadGroup.add(hLeft, hRight, hMid);
    worldGroup.add(helipadGroup);

    // --- Helper: Lantern / Torch ---
    function addTorch(parent, x, y, z, intensity = 1.6, distance = 15) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.5, 6), makeMat(0x5c3a21));
      pole.position.set(x, y + 0.75, z);
      parent.add(pole);
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff6b00,
        emissiveIntensity: 0.4,
        roughness: 0.3
      });
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flameMat);
      flame.position.set(x, y + 1.65, z);
      parent.add(flame);
      const pt = new THREE.PointLight(0xff9f1c, 0, distance, 1.8);
      pt.position.set(x, y + 2.0, z);
      parent.add(pt);
      nightLights.push({ light: pt, flame, flameMat, baseIntensity: intensity });
    }

    // --- Selling Counter & Customer Zone ---
    const sellGroup = new THREE.Group();
    sellGroup.position.set(0, 0, 5.2);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 1.4), makeMat(0x8b5a2b));
    counter.position.y = 0.6;
    counter.castShadow = true;
    counter.receiveShadow = true;
    sellGroup.add(counter);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 2.0), makeMat(0x16a34a));
    awning.position.set(0, 3.0, 0);
    awning.rotation.x = 0.12;
    awning.castShadow = true;
    sellGroup.add(awning);
    [-1.9, 1.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 6), makeMat(0x5c3a21));
      post.position.set(px, 1.5, -0.5);
      sellGroup.add(post);
    });
    // Selling interaction ring
    const sellRing = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.1, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    sellRing.rotation.x = -Math.PI / 2;
    sellRing.position.set(0, 0.14, -1.8);
    sellGroup.add(sellRing);
    worldGroup.add(sellGroup);
    colliders.push({ type: 'box', minX: -2.2, maxX: 2.2, minZ: 4.4, maxZ: 6.0, active: true, tag: 'sell_counter' });
    addTorch(worldGroup, -2.4, 0, 4.6, 1.4, 14);
    addTorch(worldGroup, 2.4, 0, 4.6, 1.4, 14);

    // --- Helper: Build Shop Booth ---
    function buildShop(id, title, x, z, roofColor, padOffsetZ) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.2), makeMat(0x7c5230));
      body.position.y = 1.3;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), makeMat(roofColor));
      roof.position.y = 3.5;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.18), makeMat(0xfef3c7));
      sign.position.set(0, 2.3, 1.65);
      g.add(sign);
      const padX = x;
      const padZ = z + padOffsetZ;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.3, 1.65, 20),
        new THREE.MeshBasicMaterial({ color: roofColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.14, padOffsetZ);
      g.add(ring);
      worldGroup.add(g);
      colliders.push({ type: 'box', minX: x - 2.3, maxX: x + 2.3, minZ: z - 1.8, maxZ: z + 1.8, active: true, tag: 'shop_' + id });
      shopPads.push({ id, title, x: padX, z: padZ, r: 2.3, ring });
      addTorch(worldGroup, x + 2.4, 0, z + 1.4, 1.2, 13);
      return g;
    }

    buildShop('axe', 'Axe Shop', -9.5, -2.5, 0x0284c7, 3.2);
    buildShop('upgrades', 'Player & Base Shop', 9.5, -2.5, 0x9333ea, 3.2);
    buildShop('sword', 'Sword Shop', 13.5, 6.5, 0xdc2626, 3.2);
    buildShop('pickaxe', 'Pickaxe Shop', -13.5, -13.5, 0xeab308, 3.2);

    // --- 3D Torch-Lit Gold Cave Structure (Northwest) ---
    const caveGroup = new THREE.Group();
    const rockMat = makeMat(biome.rockColor, { roughness: 0.9 });
    // Left, right, back cave walls
    const caveParts = [
      { x: -45, y: 4.5, z: -29, sx: 4, sy: 9, sz: 28 },  // West wall
      { x: -31, y: 4.5, z: -42, sx: 30, sy: 9, sz: 4 },  // North back wall
      { x: -16, y: 4.5, z: -33, sx: 4, sy: 9, sz: 18 },  // East cave wall
      { x: -39, y: 4.5, z: -16, sx: 14, sy: 9, sz: 4 },  // South-west entrance pillar
      { x: -21, y: 4.5, z: -16, sx: 10, sy: 9, sz: 4 }   // South-east entrance pillar
    ];
    caveParts.forEach((p) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.sx, p.sy, p.sz), rockMat);
      m.position.set(p.x, p.y, p.z);
      m.castShadow = true;
      m.receiveShadow = true;
      caveGroup.add(m);
      colliders.push({
        type: 'box',
        minX: p.x - p.sx / 2,
        maxX: p.x + p.sx / 2,
        minZ: p.z - p.sz / 2,
        maxZ: p.z + p.sz / 2,
        active: true,
        tag: 'cave_wall'
      });
    });
    // Cave arch lintel (walkable underneath!)
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(10, 3.5, 4.5), rockMat);
    archTop.position.set(-29, 7.2, -16);
    archTop.castShadow = true;
    caveGroup.add(archTop);
    // Decorative low-poly boulders on top of cave
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + (i % 3) * 0.7, 0), rockMat);
      b.position.set(-42 + i * 3.8, 9.2, -40 + (i % 2) * 3);
      caveGroup.add(b);
    }
    worldGroup.add(caveGroup);

    // Cave Torches (always dimly lit, brighter at night)
    addTorch(worldGroup, -32.2, 0, -14.2, 2.2, 18);
    addTorch(worldGroup, -25.8, 0, -14.2, 2.2, 18);
    addTorch(worldGroup, -41.5, 0, -24, 2.0, 18);
    addTorch(worldGroup, -20.5, 0, -24, 2.0, 18);
    addTorch(worldGroup, -31, 0, -38, 2.4, 22);

    // --- Zone Gates (Bear Zone & Gold Cave barriers) ---
    const bearGateCollider = { type: 'box', minX: 15.5, maxX: 17.5, minZ: -10, maxZ: 38, active: true, tag: 'bear_gate' };
    colliders.push(bearGateCollider);
    const caveGateCollider = { type: 'box', minX: -32.5, maxX: -25.5, minZ: -17.5, maxZ: -14.5, active: true, tag: 'cave_gate' };
    colliders.push(caveGateCollider);

    function buildZoneGates() {
      // Bear gate barrier posts
      const barMat = makeMat(0xef4444);
      const postMat = makeMat(0x78350f);
      for (let z = -9; z <= 35; z += 6) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 2.4, 6), postMat);
        post.position.set(16.5, 1.2, z);
        dynamicGroups.bearGate.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 46), barMat);
      rail.position.set(16.5, 1.7, 13);
      dynamicGroups.bearGate.add(rail);

      // Cave gate wooden X barrier
      const cBar1 = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 0.45), barMat);
      cBar1.position.set(-29, 1.8, -16);
      cBar1.rotation.z = 0.22;
      const cBar2 = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 0.45), barMat);
      cBar2.position.set(-29, 1.8, -16);
      cBar2.rotation.z = -0.22;
      dynamicGroups.caveGate.add(cBar1, cBar2);
    }
    buildZoneGates();

    // --- Trees (Forest + Deep Bear Forest) ---
    const treePositions = [
      // Main Forest (West & South)
      [-18, -5], [-23, -8], [-29, -4], [-36, -6], [-42, -2],
      [-17, 3],  [-24, 2],  [-31, 5],  [-39, 4],  [-45, 8],
      [-16, 12], [-22, 13], [-29, 15], [-36, 14], [-43, 18],
      [-18, 22], [-25, 24], [-33, 25], [-41, 28], [-12, 19],
      [-6, 17],  [2, 19],   [9, 18],   [-8, 28],  [1, 29],
      [10, 27],  [-15, 31], [-28, 33],
      // Deep Forest (Bear Zone - higher HP/yield!)
      [22, -6], [28, -8], [36, -5], [43, -9],
      [24, 4],  [34, 6],  [42, 3],  [26, 18],
      [37, 17], [45, 22], [29, 30], [41, 31]
    ];

    treePositions.forEach(([tx, tz], idx) => {
      const isDeep = tx > 16;
      const treeGroup = new THREE.Group();
      treeGroup.position.set(tx, 0, tz);

      const scale = isDeep ? 1.22 : (0.9 + (idx % 4) * 0.1);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32 * scale, 0.48 * scale, 2.2 * scale, 6),
        makeMat(biome.trunkColor)
      );
      trunk.position.y = 1.1 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      treeGroup.add(trunk);

      const folColor = biome.treeFoliage[idx % biome.treeFoliage.length];
      const folMat = makeMat(folColor);
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.75 * scale, 2.8 * scale, 6), folMat);
      cone1.position.y = 3.1 * scale;
      cone1.castShadow = true;
      treeGroup.add(cone1);

      const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.25 * scale, 2.2 * scale, 6), folMat);
      cone2.position.y = 4.6 * scale;
      cone2.castShadow = true;
      treeGroup.add(cone2);

      worldGroup.add(treeGroup);

      const col = { type: 'circle', x: tx, z: tz, r: 0.72 * scale, active: true, tag: 'tree' };
      colliders.push(col);

      trees.push({
        id: idx,
        x: tx,
        z: tz,
        isDeep,
        mesh: treeGroup,
        collider: col,
        maxHp: isDeep ? 110 : 45,
        hp: isDeep ? 110 : 45,
        woodReward: isDeep ? 3 : 1,
        alive: true,
        respawnTimer: 0,
        wobble: 0,
        fallProgress: 0
      });
    });

    // --- Gold Ore Veins (Inside Gold Cave) ---
    const veinPositions = [
      [-39, -22], [-34, -21], [-24, -21], [-21, -26],
      [-39, -29], [-32, -28], [-25, -29], [-38, -35],
      [-31, -35], [-23, -35], [-35, -38], [-27, -38]
    ];

    veinPositions.forEach(([gx, gz], idx) => {
      const vg = new THREE.Group();
      vg.position.set(gx, 0, gz);

      const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), makeMat(0x475569));
      baseRock.position.y = 0.8;
      baseRock.scale.set(1.1, 0.85, 1.0);
      baseRock.castShadow = true;
      vg.add(baseRock);

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.85,
        flatShading: true
      });
      for (let c = 0; c < 3; c++) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
        const angle = (c / 3) * Math.PI * 2 + idx;
        crystal.position.set(Math.cos(angle) * 0.65, 1.15 + (c % 2) * 0.35, Math.sin(angle) * 0.65);
        crystal.rotation.set(0.3, angle, 0.2);
        vg.add(crystal);
      }

      worldGroup.add(vg);
      const col = { type: 'circle', x: gx, z: gz, r: 1.2, active: true, tag: 'gold_vein' };
      colliders.push(col);

      goldVeins.push({
        id: idx,
        x: gx,
        z: gz,
        mesh: vg,
        collider: col,
        maxHp: 180,
        hp: 180,
        goldReward: 2,
        alive: true,
        respawnTimer: 0,
        wobble: 0
      });
    });

    // --- Dynamic Base Structure Builder ---
    const baseCollider = { type: 'box', minX: -4.2, maxX: 4.2, minZ: -11.5, maxZ: -4.8, active: true, tag: 'base_building' };
    colliders.push(baseCollider);

    function rebuildBase(level) {
      while (dynamicGroups.base.children.length > 0) {
        const c = dynamicGroups.base.children[0];
        dynamicGroups.base.remove(c);
        disposeObject(c);
      }
      const g = dynamicGroups.base;
      g.position.set(0, 0, -8.2);

      if (level === 1) {
        // Simple Tent
        const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.4, 4), makeMat(0xea580c));
        tent.position.y = 1.7;
        tent.rotation.y = Math.PI / 4;
        tent.castShadow = true;
        g.add(tent);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.3), makeMat(0x292524));
        door.position.set(0, 0.85, 2.0);
        g.add(door);
      } else if (level === 2) {
        // Wooden Cabin
        const walls = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.2, 4.6), makeMat(0x8b5a2b));
        walls.position.y = 1.6;
        walls.castShadow = true;
        g.add(walls);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), makeMat(0x7c2d12));
        roof.position.y = 4.4;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        g.add(roof);
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.2), makeMat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }));
        win.position.set(-1.6, 1.8, 2.32);
        g.add(win);
      } else if (level === 3) {
        // Timber Lodge
        const walls = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 5.4), makeMat(0x6b4423));
        walls.position.y = 2.0;
        walls.castShadow = true;
        g.add(walls);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), makeMat(0x15803d));
        roof.position.y = 5.4;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        g.add(roof);
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.6, 1.0), makeMat(0x64748b));
        chimney.position.set(2.2, 5.4, -1.0);
        g.add(chimney);
      } else {
        // Stone Fortress
        const keep = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.2, 5.8), makeMat(0x64748b));
        keep.position.y = 2.6;
        keep.castShadow = true;
        g.add(keep);
        [[-3.8, -2.8], [3.8, -2.8], [-3.8, 2.8], [3.8, 2.8]].forEach(([tx, tz]) => {
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 6.8, 8), makeMat(0x475569));
          turret.position.set(tx, 3.4, tz);
          turret.castShadow = true;
          g.add(turret);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 8), makeMat(0x1d4ed8));
          cap.position.set(tx, 7.6, tz);
          g.add(cap);
        });
        const banner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.2), makeMat(0xfacc15));
        banner.position.set(0, 3.4, 2.95);
        g.add(banner);
      }
    }

    // --- Dynamic Fence Builder (Leaves open gateways so player never gets stuck) ---
    function rebuildFence(level) {
      while (dynamicGroups.fence.children.length > 0) {
        const c = dynamicGroups.fence.children[0];
        dynamicGroups.fence.remove(c);
        disposeObject(c);
      }
      if (level <= 0) return;
      const color = level === 1 ? 0x8b5a2b : (level === 2 ? 0x64748b : 0x334155);
      const height = level === 1 ? 1.3 : (level === 2 ? 1.8 : 2.3);
      const mat = makeMat(color);
      // 4 decorative defensive fence segments around back corners (never blocking walkways)
      const segments = [
        { x: -11, z: -11, w: 6, d: 0.45 },
        { x: 11, z: -11, w: 6, d: 0.45 },
        { x: 13.5, z: -8, w: 0.45, d: 6 },
        { x: -13.5, z: -8, w: 0.45, d: 6 }
      ];
      segments.forEach((s) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(s.w, height, s.d), mat);
        wall.position.set(s.x, height / 2, s.z);
        wall.castShadow = true;
        dynamicGroups.fence.add(wall);
      });
    }

    // --- Dynamic Watchtower Builder ---
    const towerCollider = { type: 'circle', x: 7.8, z: -9.5, r: 1.7, active: false, tag: 'watchtower' };
    colliders.push(towerCollider);

    function rebuildTower(level) {
      while (dynamicGroups.tower.children.length > 0) {
        const c = dynamicGroups.tower.children[0];
        dynamicGroups.tower.remove(c);
        disposeObject(c);
      }
      towerCollider.active = level > 0;
      if (level <= 0) return;
      const g = dynamicGroups.tower;
      g.position.set(7.8, 0, -9.5);
      const baseColor = level === 1 ? 0x8b5a2b : (level === 2 ? 0x64748b : 0x1e293b);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 5.2 + level * 0.6, 6), makeMat(baseColor));
      body.position.y = (5.2 + level * 0.6) / 2;
      body.castShadow = true;
      g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), makeMat(0x475569));
      top.position.y = 5.4 + level * 0.6;
      g.add(top);
      const turretColor = level === 1 ? 0xf59e0b : (level === 2 ? 0x38bdf8 : 0xf43f5e);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.75, 0),
        makeMat(turretColor, { emissive: turretColor, emissiveIntensity: 0.6 })
      );
      crystal.position.y = 6.5 + level * 0.6;
      crystal.name = 'turretHead';
      g.add(crystal);
    }

    // --- Minecart Track Visual ---
    function rebuildMineTrack(minerLevel) {
      while (dynamicGroups.mineTrack.children.length > 0) {
        const c = dynamicGroups.mineTrack.children[0];
        dynamicGroups.mineTrack.remove(c);
        disposeObject(c);
      }
      if (minerLevel <= 0) return;
      const railMat = makeMat(0x94a3b8, { metalness: 0.7 });
      const tieMat = makeMat(0x5c3a21);
      // Track from cave (-29, -24) toward base (-6, -6)
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = -29 + t * 23;
        const z = -24 + t * 18;
        const tie = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.3), tieMat);
        tie.position.set(x, 0.06, z);
        tie.rotation.y = Math.atan2(23, 18);
        dynamicGroups.mineTrack.add(tie);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 29.5), railMat);
      rail.position.set(-17.5, 0.12, -15);
      rail.rotation.y = Math.atan2(23, 18);
      dynamicGroups.mineTrack.add(rail);
    }

    // --- Unlock Zone Visuals ---
    function updateZoneGates(bearUnlocked, caveUnlocked) {
      dynamicGroups.bearGate.visible = !bearUnlocked;
      bearGateCollider.active = !bearUnlocked;
      dynamicGroups.caveGate.visible = !caveUnlocked;
      caveGateCollider.active = !caveUnlocked;
    }

    // --- Reliable Collision Resolution (Zero Clipping / Zero Getting Stuck) ---
    function resolveCollisions(pos, radius) {
      const bounds = window.GAME_CONFIG.WORLD_BOUNDS;
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          if (!c.active) continue;
          if (c.type === 'circle') {
            const dx = pos.x - c.x;
            const dz = pos.z - c.z;
            const minDist = radius + c.r;
            const distSq = dx * dx + dz * dz;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.001;
              const overlap = minDist - dist;
              pos.x += (dx / dist) * overlap;
              pos.z += (dz / dist) * overlap;
            }
          } else if (c.type === 'box') {
            const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
            const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
            const dx = pos.x - closestX;
            const dz = pos.z - closestZ;
            const distSq = dx * dx + dz * dz;
            if (distSq < radius * radius) {
              if (distSq < 0.0001) {
                // Center is inside box; push out along shortest axis
                const penLeft = Math.abs(pos.x - c.minX);
                const penRight = Math.abs(c.maxX - pos.x);
                const penTop = Math.abs(pos.z - c.minZ);
                const penBot = Math.abs(c.maxZ - pos.z);
                const minPen = Math.min(penLeft, penRight, penTop, penBot);
                if (minPen === penLeft) pos.x = c.minX - radius;
                else if (minPen === penRight) pos.x = c.maxX + radius;
                else if (minPen === penTop) pos.z = c.minZ - radius;
                else pos.z = c.maxZ + radius;
              } else {
                const dist = Math.sqrt(distSq);
                const overlap = radius - dist;
                pos.x += (dx / dist) * overlap;
                pos.z += (dz / dist) * overlap;
              }
            }
          }
        }
        pos.x = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, pos.x));
        pos.z = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, pos.z));
      }
    }

    function destroy() {
      scene.remove(worldGroup);
      disposeObject(worldGroup);
    }

    return {
      worldGroup,
      trees,
      goldVeins,
      shopPads,
      nightLights,
      colliders,
      rebuildBase,
      rebuildFence,
      rebuildTower,
      rebuildMineTrack,
      updateZoneGates,
      resolveCollisions,
      destroy
    };
  }

  return { createWorld, disposeObject, makeMat };
})();
