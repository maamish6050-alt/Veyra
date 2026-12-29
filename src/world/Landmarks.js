// Monumental Exploration Landmarks for VEYRA
// 1. Sunken Ruins of Aethelgard (refs 13-16!): overgrown mossy carved stone temple towers,
//    grand stone staircases, archways, colossal guardian statues, fallen pillars, vines, and Relic Chest
// 2. Crystal Cavern Grotto: walkable hollowed cliffside rock cavern with arched entrance,
//    stalactites, glowing turquoise crystal clusters lighting the interior, and Ancient Chest
// 3. 3 Interactive Rune Monoliths scattered across VEYRA (Ruins, Twin Falls Overlook, Crystal Cavern)
// 4. Harvestable Glowing Aether Crystal Nodes & Sunleaf Herb Pickups!

import * as THREE from 'three';
import { LOCATIONS, getTerrainHeight } from './terrainData.js';
import { batchStaticMeshes } from '../utils/MeshBatcher.js';

export function buildLandmarks(textures, collisions, interactions, lightPool) {
  const group = new THREE.Group();
  group.name = 'veyra_landmarks';

  const ruinMat = new THREE.MeshStandardMaterial({
    map: textures.ruinStone.map,
    normalMap: textures.ruinStone.normalMap,
    roughnessMap: textures.ruinStone.roughnessMap,
    aoMap: textures.ruinStone.aoMap,
    aoMapIntensity: 0.95,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughness: 0.9
  });
  const cliffMat = new THREE.MeshStandardMaterial({
    map: textures.cliffRock.map,
    normalMap: textures.cliffRock.normalMap,
    roughnessMap: textures.cliffRock.roughnessMap,
    aoMap: textures.cliffRock.aoMap,
    aoMapIntensity: 0.92,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughness: 0.92
  });
  const vineMat = new THREE.MeshStandardMaterial({ color: '#385d2e', roughness: 0.9, side: THREE.DoubleSide });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#5bf2ff',
    emissive: '#14bce8',
    emissiveIntensity: 1.8,
    roughness: 0.14,
    metalness: 0.25
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.brassMetal.map,
    normalMap: textures.brassMetal.normalMap,
    roughnessMap: textures.brassMetal.roughnessMap,
    metalnessMap: textures.brassMetal.metalnessMap,
    aoMap: textures.brassMetal.aoMap,
    aoMapIntensity: 0.7,
    roughness: 1.0,
    metalness: 1.0
  });
  const chestWood = new THREE.MeshStandardMaterial({
    map: textures.darkWood.map,
    normalMap: textures.darkWood.normalMap,
    roughnessMap: textures.darkWood.roughnessMap,
    aoMap: textures.darkWood.aoMap,
    aoMapIntensity: 0.85,
    roughness: 0.84
  });

  const animatedRunes = [];
  const harvestNodes = [];

  // Helper: build a carved stone guardian statue (inspired by refs 13-16!)
  const createGuardianStatue = (x, y, z, rotY, scale = 1) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    sg.scale.setScalar(scale);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 2.3), ruinMat);
    plinth.position.y = 0.6;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.8, 0.95), ruinMat);
    legs.position.y = 2.6;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.5, 1.15), ruinMat);
    torso.position.y = 5.1;
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 1.25), ruinMat);
    shoulders.position.y = 6.2;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 1.15, 7), ruinMat);
    head.position.y = 7.15;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.45, 0.45, 7), ruinMat);
    crown.position.y = 7.8;
    // Tall carved staff held vertically in front
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 7.6, 6), ruinMat);
    staff.position.set(0.95, 4.9, 0.55);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), crystalMat);
    orb.position.set(0.95, 8.85, 0.55);
    sg.add(plinth, legs, torso, shoulders, head, crown, staff, orb);
    sg.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(sg);
    collisions.addCylinder(x, z, 1.25 * scale, y, y + 9 * scale);
  };

  // Helper: build stepped temple tower with hanging vines (refs 13-16!)
  const createRuinTower = (x, y, z, w, h) => {
    const tg = new THREE.Group();
    tg.position.set(x, y, z);
    const tiers = 3;
    let curY = 0;
    for (let t = 0; t < tiers; t++) {
      const s = 1 - t * 0.18;
      const th = h / tiers;
      const block = new THREE.Mesh(new THREE.BoxGeometry(w * s, th, w * s), ruinMat);
      block.position.y = curY + th * 0.5;
      block.castShadow = true;
      block.receiveShadow = true;
      tg.add(block);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w * s + 0.65, 0.45, w * s + 0.65), ruinMat);
      cornice.position.y = curY + th;
      tg.add(cornice);
      curY += th;
    }
    // Draped moss/vine curtains
    for (let v = 0; v < 5; v++) {
      const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2 + Math.random() * 4.5), vineMat);
      const side = v % 2 === 0 ? 1 : -1;
      vine.position.set((Math.random() - 0.5) * w * 0.7, h * 0.55, side * (w * 0.48 + 0.1));
      tg.add(vine);
    }
    group.add(tg);
    collisions.addBox({ cx: x, cz: z, halfW: w * 0.5, halfD: w * 0.5, minY: y, maxY: y + h });
  };

  // --- 1. SUNKEN RUINS OF AETHELGARD (refs 13-16!) ---
  const rx = LOCATIONS.sunkenRuins.x;
  const rz = LOCATIONS.sunkenRuins.z;
  const ry = getTerrainHeight(rx, rz);

  // Flagstone paved courtyard
  const court = new THREE.Mesh(new THREE.BoxGeometry(36, 0.5, 36), ruinMat);
  court.position.set(rx, ry - 0.08, rz);
  court.receiveShadow = true;
  group.add(court);

  // Twin rear temple towers + flanking ruined towers
  createRuinTower(rx - 10, ry, rz - 13, 6.2, 16.5);
  createRuinTower(rx + 10, ry, rz - 13, 6.2, 18.2);
  createRuinTower(rx - 16, ry, rz + 5, 4.8, 11.4);
  createRuinTower(rx + 16, ry, rz + 6, 4.8, 12.2);

  // Grand archway framing the entrance (facing NW back toward Greenhollow!)
  const archX = rx - 10;
  const archZ = rz + 14;
  const archL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 8.2, 2.1), ruinMat);
  archL.position.set(archX - 4.0, ry + 4.1, archZ);
  const archR = archL.clone();
  archR.position.x = archX + 4.0;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.0, 2.6), ruinMat);
  archTop.position.set(archX, ry + 8.6, archZ);
  group.add(archL, archR, archTop);
  collisions.addBox({ cx: archX - 4.0, cz: archZ, halfW: 1.05, halfD: 1.05, minY: ry, maxY: ry + 9 });
  collisions.addBox({ cx: archX + 4.0, cz: archZ, halfW: 1.05, halfD: 1.05, minY: ry, maxY: ry + 9 });

  // Monumental Guardian Statues flanking inner sanctum
  createGuardianStatue(rx - 6.8, ry, rz - 2.5, 0.35, 1.0);
  createGuardianStatue(rx + 6.8, ry, rz - 2.5, -0.35, 1.0);
  createGuardianStatue(rx - 11.5, ry, rz + 11.5, 0.55, 0.78);
  createGuardianStatue(rx + 11.5, ry, rz + 11.5, -0.55, 0.78);

  // Grand stepped stone altar platform at back of courtyard
  const altarH = 2.4;
  const altar = new THREE.Mesh(new THREE.BoxGeometry(14, altarH, 8.5), ruinMat);
  altar.position.set(rx, ry + altarH * 0.5, rz - 10);
  altar.receiveShadow = true;
  group.add(altar);
  for (let s = 0; s < 5; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 0.9), ruinMat);
    st.position.set(rx, ry + 0.25 + s * 0.45, rz - 3.6 - s * 0.85);
    group.add(st);
  }
  collisions.addFlatDeck(rx, rz - 10, 7.0, 4.25, 0, ry + altarH);
  collisions.addRampDeck(rx, rz - 4.8, 3.6, 2.2, 0, ry + altarH, ry, true);

  // Broken weathered pillars around courtyard
  for (const [px, pz, ph] of [[-9, 3, 5.2], [9, 4, 4.0], [-4, -15, 6.2], [4, -15, 4.8], [13, -3, 3.4]]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, ph, 8), ruinMat);
    pil.position.set(rx + px, ry + ph * 0.5, rz + pz);
    pil.castShadow = true;
    group.add(pil);
    collisions.addCylinder(rx + px, rz + pz, 0.76, ry, ry + ph);
  }

  // --- 2. CRYSTAL CAVERN GROTTO (walkable enclosed cliff cave!) ---
  const cx = LOCATIONS.crystalCavern.x;
  const cz = LOCATIONS.crystalCavern.z;
  const cy = getTerrainHeight(cx, cz);
  const cavGroup = new THREE.Group();
  cavGroup.position.set(cx, cy, cz);
  cavGroup.rotation.y = -0.35; // Mouth opens toward Greenhollow road (W-SW)!

  // Build arched cavern chamber using thick rock walls & domed ceiling stones
  const cw = 18;
  const cd = 22;
  // Dark rocky cavern floor slab
  const cFloor = new THREE.Mesh(new THREE.BoxGeometry(cw + 2, 0.6, cd + 4), cliffMat);
  cFloor.position.set(8, -0.2, 0);
  cFloor.receiveShadow = true;
  cavGroup.add(cFloor);
  // Thick side walls enclosing interior (left/right/back), leaving mouth at -X wide open!
  const addCavRock = (lx, ly, lz, sx, sy, sz, solid = true) => {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), cliffMat);
    r.position.set(lx, ly, lz);
    r.scale.set(sx, sy, sz);
    r.castShadow = true;
    r.receiveShadow = true;
    cavGroup.add(r);
    if (solid) {
      const cos = Math.cos(-0.35);
      const sin = Math.sin(-0.35);
      collisions.addCylinder(cx + lx * cos + lz * sin, cz - lx * sin + lz * cos, Math.min(sx, sz) * 0.78, cy - 1, cy + sy + 4);
    }
  };
  for (let i = 0; i < 6; i++) {
    const lx = -1 + i * 3.8;
    addCavRock(lx, 4.2, -9.2, 3.8, 5.8, 3.4, true);
    addCavRock(lx, 4.2, 9.2, 3.8, 5.8, 3.4, true);
    // Arching overhead ceiling rocks
    addCavRock(lx, 9.2, 0, 4.6, 2.8, 9.6, false);
  }
  // Closed back rock wall
  addCavRock(20.5, 5.0, -4, 4.2, 6.8, 6.0, true);
  addCavRock(20.5, 5.0, 4, 4.2, 6.8, 6.0, true);

  // Giant glowing turquoise crystal clusters inside cavern (culled at long range + LightPoolManager!)
  const cavDetails = new THREE.Group();
  cavGroup.add(cavDetails);
  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(cx + 9.5, cy + 4.2, cz + 3.0),
      color: '#3ae6ff',
      intensity: 14,
      distance: 28,
      decay: 1.3,
      kind: 'crystal',
      flickerPhase: 0.4
    });
  }

  for (const [kx, kz, ks] of [[6, -5.5, 1.6], [12, -5.8, 2.0], [16, -2.0, 2.2], [14, 5.2, 1.8], [5, 5.8, 1.4], [0, -6.2, 1.2], [0, 6.2, 1.2]]) {
    for (let j = 0; j < 3; j++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.65 * ks, 0), crystalMat);
      sh.scale.set(0.55, 2.4 + j * 0.4, 0.55);
      sh.position.set(kx + (j - 1) * 0.7, 1.2 * ks, kz + (j - 1) * 0.4);
      sh.rotation.set((j - 1) * 0.32, j * 1.1, (j - 1) * 0.25);
      cavDetails.add(sh);
    }
  }
  // Overhead hanging stalactites
  for (let s = 0; s < 10; s++) {
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.8 + Math.random() * 1.8, 6), cliffMat);
    st.rotation.x = Math.PI;
    st.position.set(2 + Math.random() * 15, 7.6, (Math.random() - 0.5) * 11);
    cavDetails.add(st);
  }
  group.add(cavGroup);
  const cavCenter = new THREE.Vector3(cx + 8, cy + 4, cz);

  // --- 3. THREE INTERACTIVE RUNE MONOLITHS (10× World Quest Landmarks!) ---
  const monolithCoords = [
    { id: 'mono_falls', name: 'Falls Monolith', x: -35, z: -475 },
    { id: 'mono_cavern', name: 'Cavern Monolith', x: cx + 12, z: cz + 1 },
    { id: 'mono_ruins', name: 'Aethelgard Monolith', x: rx, z: rz - 10.5 }
  ];

  for (const mc of monolithCoords) {
    const my = mc.id === 'mono_ruins' ? ry + altarH : getTerrainHeight(mc.x, mc.z);
    const mg = new THREE.Group();
    mg.position.set(mc.x, my, mc.z);
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 0.9), ruinMat);
    stone.position.y = 2.6;
    stone.castShadow = true;
    const runeMat = new THREE.MeshBasicMaterial({ map: textures.runeGlow, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
    const runeF = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 4.2), runeMat);
    runeF.userData.dynamic = true;
    runeF.position.set(0, 2.6, 0.48);
    const runeB = runeF.clone();
    runeB.userData.dynamic = true;
    runeB.position.z = -0.48;
    runeB.rotation.y = Math.PI;
    const lightSrc = lightPool
      ? lightPool.registerSource({
          position: new THREE.Vector3(mc.x, my + 3.2, mc.z),
          color: '#2ee8ff',
          intensity: 2.2,
          distance: 16,
          decay: 1.5,
          kind: 'rune'
        })
      : null;
    mg.add(stone, runeF, runeB);
    group.add(mg);
    collisions.addCylinder(mc.x, mc.z, 0.95, my, my + 5.5);

    const mState = { awakened: false, runeMat, lightSrc, baseY: my };
    animatedRunes.push(mState);

    interactions.register({
      id: mc.id,
      position: new THREE.Vector3(mc.x, my + 1.8, mc.z),
      radius: 4.2,
      getLabel: () => (mState.awakened ? `${mc.name} (Awakened)` : `Awaken ${mc.name}`),
      onInteract: (ctx) => {
        if (mState.awakened) {
          ctx.ui.showToast(`${mc.name} hums with ancient cyan energy.`);
          return;
        }
        mState.awakened = true;
        ctx.state.awakenRune(mc.id);
        ctx.audio.playChime(523.25);
        ctx.ui.showToast(`${mc.name} awakened! (${ctx.state.awakenedRunes.size}/3)`);
      }
    });
  }

  // --- 4. Ancient Treasure Chests (Ruins & Cavern) ---
  const addChest = (id, x, z, rewardGold, rewardCrystals, yOverride = null) => {
    const y = yOverride !== null ? yOverride : getTerrainHeight(x, z);
    const cg = new THREE.Group();
    cg.userData.dynamic = true;
    cg.position.set(x, y, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.85), chestWood);
    body.position.y = 0.36;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.28, 0.88), chestWood);
    lid.position.set(0, 0.84, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.9), goldMat);
    band.position.y = 0.68;
    cg.add(body, lid, band);
    group.add(cg);
    const state = { opened: false, lid };
    interactions.register({
      id,
      position: new THREE.Vector3(x, y + 0.8, z),
      radius: 3.2,
      getLabel: () => (state.opened ? 'Empty Chest' : 'Open Ancient Chest'),
      onInteract: (ctx) => {
        if (state.opened) return;
        state.opened = true;
        lid.rotation.x = -0.9;
        lid.position.set(0, 1.05, -0.35);
        ctx.state.gold += rewardGold;
        ctx.state.crystals += rewardCrystals;
        ctx.state.addItem('tonic', 1);
        ctx.audio.playChime(659.25);
        ctx.ui.showToast(`Found ${rewardGold} Gold, ${rewardCrystals} Aether Crystal, & 1 Tonic!`);
      }
    });
  };
  addChest('chest_cavern', cx + 14.5, cz - 2.2, 45, 2, cy);
  addChest('chest_ruins', rx + 4.8, rz - 10.5, 60, 2, ry + altarH);

  // --- 5. Harvestable Aether Crystals scattered around Cliffs, Falls & Cavern ---
  const crystalPickCoords = [
    [-45, -482], [-62, -498], [45, -478], [462, -298], [492, -312], [468, -328],
    [418, 398], [-480, -430], [-515, -468], [260, 220], [690, -35]
  ];
  crystalPickCoords.forEach(([px, pz], idx) => {
    const py = getTerrainHeight(px, pz);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
    m.userData.dynamic = true;
    m.scale.set(0.65, 1.85, 0.65);
    m.position.set(px, py + 0.72, pz);
    group.add(m);
    const node = { mesh: m, gathered: false, phase: idx * 0.9, baseY: py + 0.72 };
    harvestNodes.push(node);
    interactions.register({
      id: `crystal_node_${idx}`,
      position: new THREE.Vector3(px, py + 0.85, pz),
      radius: 3.1,
      isAvailable: () => !node.gathered,
      getLabel: () => 'Harvest Aether Crystal',
      onInteract: (ctx) => {
        if (node.gathered) return;
        node.gathered = true;
        m.visible = false;
        ctx.state.crystals += 1;
        ctx.state.gold += 8;
        ctx.audio.playChime(784);
        ctx.ui.showToast('Harvested +1 Aether Crystal (+8 Gold)');
      }
    });
  });

  // Batch static ruin towers, pillars, statues, cavern rocks & walls by material!
  const skipLandmark = new Set([cavDetails]);
  batchStaticMeshes(cavDetails);
  batchStaticMeshes(group, skipLandmark);

  return {
    group,
    update(time, camPos) {
      if (camPos) {
        cavDetails.visible = camPos.distanceToSquared(cavCenter) < 130 * 130;
      }
      for (let i = 0; i < animatedRunes.length; i++) {
        const r = animatedRunes[i];
        r.runeMat.opacity = r.awakened ? 1.0 : 0.32 + Math.sin(time * 2.0) * 0.12;
        if (r.lightSrc) {
          r.lightSrc.dynamicIntensity = r.awakened ? 8.5 + Math.sin(time * 3.0) * 1.4 : 1.6 + Math.sin(time * 1.8) * 0.4;
        }
      }
      for (let i = 0; i < harvestNodes.length; i++) {
        const n = harvestNodes[i];
        if (!n.gathered) {
          n.mesh.rotation.y = time * 0.8 + n.phase;
          n.mesh.position.y = n.baseY + Math.sin(time * 2.0 + n.phase) * 0.1;
        }
      }
    }
  };
}
