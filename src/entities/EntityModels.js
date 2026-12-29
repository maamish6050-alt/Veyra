// Modular Procedural Placeholder Rigs for VEYRA
// Registered into AssetRegistry with a clean { root, parts, animate(state, speed, dt, time) } interface.
// Replace any factory later with a loaded GLTF model from user character/monster reference images
// without changing PlayerController, NPCSystem, or CreatureSystem!

import * as THREE from 'three';

const mat = (color, rough = 0.85, metal = 0.05, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

// Articulated humanoid placeholder (used for Player & Villagers)
function buildHumanoidRig({
  cloakColor = '#364d36',
  tunicColor = '#5e442c',
  pantsColor = '#2c2925',
  skinColor = '#d4ae8c',
  hairColor = '#3a281c',
  hasBackpack = false,
  hasWeapon = false,
  hasLantern = false,
  hasHat = false,
  scale = 1.0
} = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinM = mat(skinColor, 0.72);
  const tunicM = mat(tunicColor, 0.86);
  const cloakM = mat(cloakColor, 0.9);
  const pantsM = mat(pantsColor, 0.88);
  const bootM = mat('#2a1d14', 0.8);
  const hairM = mat(hairColor, 0.9);

  // Articulated legs with real KNEE & ANKLE joints
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), pantsM);
    thigh.position.y = -0.21;
    thigh.castShadow = true;

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 7, 6), pantsM);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.26, 0.21), bootM);
    shin.position.y = -0.14;
    shin.castShadow = true;
    const ankle = new THREE.Group();
    ankle.position.y = -0.32;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.32), bootM);
    boot.position.set(0, -0.05, 0.045);
    ankle.add(boot);

    knee.add(kneeBall, shin, ankle);
    hip.add(thigh, knee);
    hip.userData.knee = knee;
    hip.userData.ankle = ankle;
    root.add(hip);
    return hip;
  };
  const legL = makeLeg(-0.14);
  const legR = makeLeg(0.14);
  const kneeL = legL.userData.knee;
  const kneeR = legR.userData.knee;
  const ankleL = legL.userData.ankle;
  const ankleR = legR.userData.ankle;

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.3), tunicM);
  chest.position.y = 0.32;
  chest.castShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.32), mat('#2d2016', 0.7));
  belt.position.y = 0.08;
  torso.add(chest, belt);

  // Flowing 2-segment hinged cloak cape on back (upper + trailing lower hem!)
  const cloak = new THREE.Group();
  cloak.position.set(0, 0.61, -0.17);
  cloak.rotation.x = 0.12;
  const cloakTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.06), cloakM);
  cloakTop.position.set(0, -0.24, 0);
  cloakTop.castShadow = true;
  const cloakHem = new THREE.Group();
  cloakHem.position.set(0, -0.46, 0);
  const cloakBot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.46, 0.055), cloakM);
  cloakBot.position.set(0, -0.23, 0);
  cloakBot.castShadow = true;
  cloakHem.add(cloakBot);
  cloak.add(cloakTop, cloakHem);
  torso.add(cloak);

  // Head
  const head = new THREE.Group();
  head.position.y = 0.82;
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.3), skinM);
  skull.castShadow = true;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 0.34), hairM);
  hair.position.set(0, 0.13, -0.02);
  head.add(skull, hair);
  if (hasHat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.05, 10), cloakM);
    brim.position.y = 0.18;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 8), cloakM);
    cone.position.y = 0.35;
    head.add(brim, cone);
  }
  torso.add(head);

  // Arms (pivoted at shoulder)
  const makeArm = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 0.56, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), tunicM);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), skinM);
    hand.position.y = -0.54;
    pivot.add(sleeve, hand);
    torso.add(pivot);
    return pivot;
  };
  const armL = makeArm(-0.34);
  const armR = makeArm(0.34);

  let weaponPivot = null;
  let bladeMat = null;
  if (hasWeapon) {
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, -0.52, 0.08);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), mat('#3a2718'));
    hilt.rotation.x = Math.PI / 2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), mat('#9e874a', 0.4, 0.8));
    guard.position.z = 0.12;
    bladeMat = mat('#b8c4cc', 0.25, 0.9);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.98), bladeMat);
    blade.position.z = 0.62;
    blade.castShadow = true;
    weaponPivot.add(hilt, guard, blade);
    armR.add(weaponPivot);
  }

  let backpack = null;
  if (hasBackpack) {
    backpack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.2), mat('#62442c', 0.9));
    backpack.position.set(0, 0.34, -0.24);
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 8), mat('#8e7a56', 0.95));
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.6, -0.24);
    torso.add(backpack, bedroll);
  }

  let lanternLight = null;
  if (hasLantern) {
    lanternLight = new THREE.PointLight('#ffbd63', 0, 14, 1.5);
    lanternLight.position.set(0.36, 0.9, 0.45);
    root.add(lanternLight);
  }

  root.add(torso);

  let phase = 0;
  let attackT = 0;
  let lookYaw = 0;
  let lookPitch = 0;
  let hasLook = false;

  return {
    root,
    parts: { torso, head, armL, armR, legL, legR, kneeL, kneeR, ankleL, ankleR, cloak, cloakHem, weaponPivot, bladeMat, lanternLight },
    setLookTarget(yOff = 0, pOff = 0, active = true) {
      hasLook = active;
      lookYaw = Math.max(-0.88, Math.min(0.88, yOff));
      lookPitch = Math.max(-0.7, Math.min(0.45, pOff));
    },
    triggerAttack() {
      attackT = 1.0;
    },
    setWeaponTempered(tempered) {
      if (!bladeMat) return;
      if (tempered) {
        bladeMat.color.set('#7ef4ff');
        bladeMat.emissive.set('#1ea8cc');
        bladeMat.emissiveIntensity = 0.85;
      }
    },
    animate(state, speed, dt, time) {
      if (attackT > 0) attackT = Math.max(0, attackT - dt * 3.6);

      if (state === 'jump') {
        legL.rotation.x = -0.52; kneeL.rotation.x = 0.85; ankleL.rotation.x = 0.22;
        legR.rotation.x = 0.32; kneeR.rotation.x = 0.52; ankleR.rotation.x = 0.28;
        armL.rotation.x = -0.5;
        armR.rotation.x = -0.4;
        cloak.rotation.x = 0.28;
        cloakHem.rotation.x = 0.35;
      } else if (speed > 0.35) {
        const sNorm = Math.min(1, speed / 9.0);
        phase += dt * (4.0 + speed * 0.9);
        const sL = Math.sin(phase);
        const cL = Math.cos(phase);
        const sR = -sL;
        const cR = -cL;
        const swing = 0.42 + sNorm * 0.34;
        legL.rotation.x = sL * swing;
        legR.rotation.x = sR * swing;
        const kneeAmp = 0.52 + sNorm * 0.42;
        kneeL.rotation.x = 0.06 + Math.pow(Math.max(0, -cL), 1.15) * kneeAmp + Math.max(0, sL) * 0.16;
        kneeR.rotation.x = 0.06 + Math.pow(Math.max(0, -cR), 1.15) * kneeAmp + Math.max(0, sR) * 0.16;
        ankleL.rotation.x = sL > 0 ? sL * 0.28 : sL * 0.18;
        ankleR.rotation.x = sR > 0 ? sR * 0.28 : sR * 0.18;
        armL.rotation.x = -sL * swing * 0.72;
        if (attackT <= 0) armR.rotation.x = sL * swing * 0.72;
        torso.position.y = 0.91 + Math.abs(cL) * (0.036 + sNorm * 0.03);
        torso.rotation.x = 0.04 + sNorm * 0.08;
        torso.rotation.z = -sL * 0.035;
        cloak.rotation.x = 0.14 + sNorm * 0.36 + Math.sin(phase * 2) * 0.05;
        cloakHem.rotation.x = 0.12 + sNorm * 0.28 + Math.sin(phase * 2 - 0.7) * 0.11;
        cloakHem.rotation.z = -sL * (0.06 + sNorm * 0.05);
      } else {
        legL.rotation.x *= 0.84;
        legR.rotation.x *= 0.84;
        kneeL.rotation.x += (0.03 - kneeL.rotation.x) * 0.16;
        kneeR.rotation.x += (0.03 - kneeR.rotation.x) * 0.16;
        ankleL.rotation.x *= 0.84;
        ankleR.rotation.x *= 0.84;
        armL.rotation.x *= 0.84;
        if (attackT <= 0) armR.rotation.x *= 0.84;
        torso.position.y = 0.92 + Math.sin(time * 2.2) * 0.015;
        torso.rotation.x *= 0.85;
        torso.rotation.z *= 0.85;
        cloak.rotation.x = 0.1 + Math.sin(time * 1.6) * 0.03;
        cloakHem.rotation.x = 0.06 + Math.sin(time * 1.8 - 0.6) * 0.05;
        cloakHem.rotation.z = Math.cos(time * 1.3) * 0.025;
      }

      if (attackT > 0) {
        const s = Math.sin(attackT * Math.PI);
        armR.rotation.x = -1.6 + (1 - attackT) * 2.5;
        armR.rotation.y = -0.4 + s * 0.9;
        torso.rotation.y = Math.sin(attackT * Math.PI) * 0.42;
      } else {
        armR.rotation.y = 0;
        torso.rotation.y *= 0.85;
      }
      if (hasLook && attackT <= 0) {
        head.rotation.y += (lookYaw - head.rotation.y) * 0.22;
        head.rotation.x += (lookPitch - head.rotation.x) * 0.22;
      }
    }
  };
}

// Quadruped creature builder (Mossdeer, Thornback, Craghorn, Wispstag, Obsidian Stalker, Sheep)
function buildQuadrupedRig({
  bodyColor = '#7d6245',
  bellyColor = '#9b8264',
  accentColor = '#4defff',
  emissive = false,
  transparent = false,
  scale = 1.0,
  bodyLen = 1.4,
  bodyH = 0.65,
  legH = 0.72,
  hasAntlers = false,
  hasHorns = false,
  hasSpines = false,
  hasWool = false
}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bMat = mat(bodyColor, hasWool ? 0.98 : 0.85, 0.05, {
    transparent,
    opacity: transparent ? 0.78 : 1.0,
    emissive: emissive ? new THREE.Color(accentColor) : new THREE.Color('#000000'),
    emissiveIntensity: emissive ? 0.55 : 0
  });
  const aMat = mat(accentColor, 0.3, 0.2, {
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: emissive || hasSpines || hasAntlers ? 0.85 : 0
  });

  const body = new THREE.Mesh(
    hasWool ? new THREE.DodecahedronGeometry(bodyH * 0.88, 1) : new THREE.BoxGeometry(bodyH * 0.95, bodyH * 0.82, bodyLen),
    bMat
  );
  body.position.y = legH + bodyH * 0.35;
  if (hasWool) body.scale.set(1.0, 0.9, 1.3);
  body.castShadow = !transparent;
  root.add(body);

  // Neck + Head
  const head = new THREE.Group();
  head.position.set(0, legH + bodyH * 0.78, bodyLen * 0.55);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(bodyH * 0.48, bodyH * 0.45, bodyH * 0.68), mat(bellyColor, 0.86));
  snout.position.set(0, 0.14, 0.22);
  snout.castShadow = true;
  head.add(snout);

  if (hasAntlers) {
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.82, 5), emissive ? aMat : mat('#5c4632'));
      ant.position.set(s * 0.22, 0.58, 0.04);
      ant.rotation.z = s * -0.45;
      ant.rotation.x = -0.25;
      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), aMat);
      bud.position.set(0, 0.42, 0);
      ant.add(bud);
      head.add(ant);
    }
  }
  if (hasHorns) {
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 6, 12, Math.PI * 1.4), mat('#62605d', 0.85));
      h.position.set(s * 0.28, 0.32, 0.0);
      h.rotation.y = Math.PI / 2;
      h.rotation.x = s * 0.35;
      head.add(h);
    }
  }
  if (hasSpines) {
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.46, 5), aMat);
      sp.position.set(0, bodyH * 0.56, -bodyLen * 0.36 + i * (bodyLen * 0.18));
      body.add(sp);
    }
  }
  root.add(head);

  const legs = [];
  for (const [lx, lz] of [[-0.26, bodyLen * 0.32], [0.26, bodyLen * 0.32], [-0.26, -bodyLen * 0.32], [0.26, -bodyLen * 0.32]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, legH, 0.15), bMat);
    leg.position.set(lx, legH * 0.5, lz);
    leg.castShadow = true;
    root.add(leg);
    legs.push(leg);
  }

  let phase = Math.random() * 10;
  return {
    root,
    parts: { body, head, legs },
    animate(state, speed, dt, time) {
      if (speed > 0.25) {
        phase += dt * (4 + speed * 1.3);
        legs[0].rotation.x = Math.sin(phase) * 0.55;
        legs[3].rotation.x = Math.sin(phase) * 0.55;
        legs[1].rotation.x = -Math.sin(phase) * 0.55;
        legs[2].rotation.x = -Math.sin(phase) * 0.55;
        body.position.y = legH + bodyH * 0.35 + Math.abs(Math.sin(phase)) * 0.06;
      } else {
        legs.forEach((l) => (l.rotation.x *= 0.85));
        head.rotation.x = Math.sin(time * 1.2 + phase) * 0.08 + (state === 'graze' ? 0.48 : 0);
      }
    }
  };
}

// Small round woodland critter (Timber Puffle!)
function buildPuffleRig() {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), mat('#7a6549', 0.96));
  body.position.y = 0.36;
  body.scale.set(1, 0.88, 1.15);
  body.castShadow = true;
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), mat('#558246', 0.92));
  tuft.position.set(0, 0.72, -0.05);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), mat('#a28e72'));
  earL.position.set(-0.22, 0.62, 0.16);
  const earR = earL.clone();
  earR.position.x = 0.22;
  root.add(body, tuft, earL, earR);
  return {
    root,
    parts: { body },
    animate(state, speed, dt, time) {
      const hop = speed > 0.2 ? Math.abs(Math.sin(time * 8)) * 0.24 : Math.sin(time * 2.2) * 0.03;
      body.position.y = 0.36 + hop;
    }
  };
}

// Flying Skylark Drakelet
function buildDrakeletRig() {
  const root = new THREE.Group();
  const bodyM = mat('#2a7c8c', 0.38, 0.3, { emissive: '#0c3c4c', emissiveIntensity: 0.4 });
  const wingM = mat('#4fc8d6', 0.5, 0.15, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 7), bodyM);
  body.rotation.x = Math.PI / 2;
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.78), wingM);
  wingL.rotation.x = -Math.PI / 2;
  wingL.position.set(-0.95, 0.05, 0);
  const wingR = wingL.clone();
  wingR.position.x = 0.95;
  root.add(body, wingL, wingR);
  return {
    root,
    parts: { wingL, wingR },
    animate(_s, _sp, _dt, time) {
      const flap = Math.sin(time * 5.2) * 0.55;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
    }
  };
}

// Faceted Cavecrawler (Crystal Cavern sentinel!)
function buildCaveCrawlerRig() {
  const root = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), mat('#242c33', 0.42, 0.65));
  shell.scale.set(1.15, 0.65, 1.35);
  shell.position.y = 0.58;
  shell.castShadow = true;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat('#4ef2ff', 0.12, 0.3, { emissive: '#14c4ec', emissiveIntensity: 1.8 }));
  gem.position.set(0, 0.95, -0.08);
  root.add(shell, gem);
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const z = -0.5 + Math.floor(i / 2) * 0.5;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.12), mat('#1b2228', 0.5, 0.6));
    leg.position.set(s * 0.85, 0.32, z);
    leg.rotation.z = s * -0.42;
    root.add(leg);
    legs.push(leg);
  }
  return {
    root,
    parts: { shell, gem, legs },
    animate(_s, speed, _dt, time) {
      const mult = speed > 0.2 ? 9 : 2.5;
      legs.forEach((l, i) => {
        l.rotation.y = Math.sin(time * mult + i * 1.1) * 0.28;
      });
      gem.rotation.y = time * 1.4;
    }
  };
}

// Boss: Khar'Veth, Ruins Warden (Original monumental stone & cyan-rune golem guardian!)
function buildRuinsWardenRig() {
  const root = new THREE.Group();
  const stoneM = mat('#5c6358', 0.88, 0.12);
  const runeM = mat('#54f2ff', 0.15, 0.25, { emissive: '#14c2ed', emissiveIntensity: 2.2 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 1.65), stoneM);
  torso.position.y = 3.5;
  torso.castShadow = true;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), runeM);
  core.position.set(0, 3.6, 0.85);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 1.15), stoneM);
  head.position.set(0, 5.45, 0.1);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.2), runeM);
  visor.position.set(0, 5.5, 0.62);

  // Floating shoulder monoliths orbiting beside torso
  const shL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.9), stoneM);
  shL.position.set(-2.05, 4.35, 0);
  const shR = shL.clone();
  shR.position.x = 2.05;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.7, 0.88), stoneM);
  armL.position.set(-1.95, 2.35, 0.2);
  armL.castShadow = true;
  const armR = armL.clone();
  armR.position.x = 1.95;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.1, 0.95), stoneM);
  legL.position.set(-0.78, 1.05, 0);
  const legR = legL.clone();
  legR.position.x = 0.78;

  root.add(torso, core, head, visor, shL, shR, armL, armR, legL, legR);
  return {
    root,
    parts: { torso, core, shL, shR, armL, armR, legL, legR },
    animate(state, speed, _dt, time) {
      const hover = Math.sin(time * 2.2) * 0.22;
      shL.position.y = 4.35 + hover;
      shR.position.y = 4.35 - hover;
      shL.rotation.y = time * 0.6;
      shR.rotation.y = -time * 0.6;
      core.rotation.y = time * 2.0;

      if (state === 'attack') {
        armL.rotation.x = -1.4 + Math.sin(time * 12) * 0.6;
        armR.rotation.x = -1.4 + Math.sin(time * 12) * 0.6;
      } else if (speed > 0.2) {
        const s = Math.sin(time * 4.2) * 0.45;
        legL.rotation.x = s;
        legR.rotation.x = -s;
        armL.rotation.x = -s * 0.6;
        armR.rotation.x = s * 0.6;
      } else {
        legL.rotation.x *= 0.85;
        legR.rotation.x *= 0.85;
        armL.rotation.x = Math.sin(time * 1.4) * 0.08;
        armR.rotation.x = -Math.sin(time * 1.4) * 0.08;
      }
    }
  };
}

// Register Main Player Character + all 8 exact turnaround NPCs
import { registerTurnaroundCharacters } from './CharacterFactory.js';

export function registerEntityModels(registry) {
  registerTurnaroundCharacters(registry);

  registry.registerFactory('villager', (opts) => buildHumanoidRig(opts));
  registry.registerFactory('mossdeer', () => buildQuadrupedRig({ bodyColor: '#7a6345', bellyColor: '#9c8364', accentColor: '#7cf2a6', hasAntlers: true, scale: 1.05 }));
  registry.registerFactory('puffle', () => buildPuffleRig());
  registry.registerFactory('drakelet', () => buildDrakeletRig());
  registry.registerFactory('thornback', () => buildQuadrupedRig({ bodyColor: '#485a3a', bellyColor: '#62734e', accentColor: '#8ad45b', hasSpines: true, scale: 1.25, bodyLen: 1.65 }));
  registry.registerFactory('craghorn', () => buildQuadrupedRig({ bodyColor: '#686f73', bellyColor: '#8c9498', hasHorns: true, scale: 1.08, bodyLen: 1.35 }));
  registry.registerFactory('cavecrawler', () => buildCaveCrawlerRig());
  registry.registerFactory('wispstag', () => buildQuadrupedRig({ bodyColor: '#3cbec9', bellyColor: '#8cf4ff', accentColor: '#6af7ff', emissive: true, transparent: true, hasAntlers: true, scale: 1.22 }));
  registry.registerFactory('obsidian_stalker', () => buildQuadrupedRig({ bodyColor: '#262328', bellyColor: '#383034', accentColor: '#ff9634', hasSpines: true, scale: 1.48, bodyLen: 2.0, bodyH: 0.9, legH: 0.95 }));
  registry.registerFactory('ruins_warden', () => buildRuinsWardenRig());
  registry.registerFactory('farm_sheep', () => buildQuadrupedRig({ bodyColor: '#e2d9c6', bellyColor: '#4c4640', hasWool: true, scale: 0.72, legH: 0.48, bodyH: 0.52, bodyLen: 0.92 }));
  registry.registerFactory('ember_drake', () => buildEmberDrakeRig());
  registry.registerFactory('cinder_golem', () => buildCinderGolemRig());
  registry.registerFactory('frost_wraith', () => buildFrostWraithRig());
  registry.registerFactory('storm_shaman', () => buildStormShamanRig());
  registry.registerFactory('plague_spore', () => buildPlagueSporeRig());
  registry.registerFactory('sand_scorpion', () => buildSandScorpionRig());
  registry.registerFactory('solar_sentinel', () => buildSolarSentinelRig());
}

// Rotbloom Sporefiend — bioluminescent fungal horror (Toxic Poison Nova AoE + Spore Bolt!)
function buildPlagueSporeRig() {
  const root = new THREE.Group();
  const stalkM = mat('#4e5942', 0.92, 0.05);
  const capM = mat('#2a4d2c', 0.72, 0.12, { emissive: '#1e5c24', emissiveIntensity: 0.4 });
  const glowM = mat('#7dff42', 0.18, 0.1, { emissive: '#58e818', emissiveIntensity: 2.0 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 1.55, 9), stalkM);
  body.position.y = 0.85;
  body.castShadow = true;

  const cap = new THREE.Group();
  cap.position.y = 1.72;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), capM);
  dome.castShadow = true;
  const underside = new THREE.Mesh(new THREE.CircleGeometry(1.1, 12), glowM);
  underside.rotation.x = Math.PI / 2;
  underside.position.y = -0.02;
  cap.add(dome, underside);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pust = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), glowM);
    pust.position.set(Math.cos(a) * 0.68, 0.52 + (i % 2) * 0.22, Math.sin(a) * 0.68);
    cap.add(pust);
  }
  const eyes = [];
  for (const sx of [-0.22, 0.22]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), glowM);
    e.position.set(sx, 1.25, 0.48);
    root.add(e);
    eyes.push(e);
  }
  root.add(body, cap);
  return {
    root,
    parts: { body, cap },
    animate(state, speed, _dt, time) {
      const cast = state === 'cast';
      cap.scale.set(
        cast ? 1.2 + Math.sin(time * 22) * 0.12 : 1 + Math.sin(time * 2.5) * 0.05,
        cast ? 0.92 + Math.sin(time * 22) * 0.14 : 1 + Math.cos(time * 2.5) * 0.06,
        cast ? 1.2 + Math.sin(time * 22) * 0.12 : 1 + Math.sin(time * 2.5) * 0.05
      );
      body.position.y = 0.85 + (speed > 0.2 ? Math.abs(Math.sin(time * 6)) * 0.14 : 0);
      cap.position.y = body.position.y + 0.87;
    }
  };
}

// Ironclad Scorpior — segmented armored arachnid with glowing ember stinger (Seismic Shockwave AoE!)
function buildSandScorpionRig() {
  const root = new THREE.Group();
  const shellM = mat('#3d3228', 0.46, 0.55);
  const bronzeM = mat('#8a6234', 0.38, 0.68);
  const emberM = mat('#ffaa28', 0.18, 0.15, { emissive: '#ff7008', emissiveIntensity: 2.0 });

  const carapace = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.62, 2.0), shellM);
  carapace.position.y = 0.72;
  carapace.castShadow = true;

  // Snapping bronze pincers
  const clawL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 1.15), bronzeM);
  clawL.position.set(-0.98, 0.66, 1.35);
  clawL.rotation.y = 0.28;
  const clawR = clawL.clone();
  clawR.position.x = 0.98;
  clawR.rotation.y = -0.28;

  // Segmented curving scorpion tail with blazing amber venom stinger
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.92, -0.92);
  for (let s = 0; s < 4; s++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.48 - s * 0.06, 0.42, 0.55), s % 2 === 0 ? shellM : bronzeM);
    seg.position.set(0, s * 0.46 + 0.25, -0.18 + Math.pow(s, 1.35) * 0.22);
    seg.rotation.x = -0.55 + s * 0.35;
    tailPivot.add(seg);
  }
  const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 6), emberM);
  stinger.position.set(0, 2.05, 0.62);
  stinger.rotation.x = Math.PI * 0.62;
  tailPivot.add(stinger);

  const legs = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -0.62 + Math.floor(i / 2) * 0.62;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), shellM);
    l.position.set(side * 0.96, 0.36, z);
    l.rotation.z = side * -0.45;
    root.add(l);
    legs.push(l);
  }

  root.add(carapace, clawL, clawR, tailPivot);
  return {
    root,
    parts: { carapace, clawL, clawR, tailPivot, stinger, legs },
    animate(state, speed, _dt, time) {
      const cast = state === 'cast';
      tailPivot.rotation.x = cast ? Math.sin(time * 18) * 0.35 + 0.28 : Math.sin(time * 2.5) * 0.08;
      stinger.scale.setScalar(cast ? 1.45 + Math.sin(time * 26) * 0.2 : 1.0);
      clawL.rotation.y = 0.28 + (cast ? Math.sin(time * 14) * 0.25 : 0);
      clawR.rotation.y = -0.28 - (cast ? Math.sin(time * 14) * 0.25 : 0);
      const mult = speed > 0.2 ? 10 : 2.2;
      legs.forEach((l, i) => { l.rotation.y = Math.sin(time * mult + i * 1.2) * 0.22; });
    }
  };
}

// Aether Solar Sentinel — floating brass-and-sunstone construct (Solar Radiant Nova AoE + Sunbolt!)
function buildSolarSentinelRig() {
  const root = new THREE.Group();
  const goldM = mat('#c89c44', 0.24, 0.88);
  const stoneM = mat('#524c44', 0.72, 0.25);
  const sunM = mat('#fff08c', 0.1, 0.1, { emissive: '#ffbe18', emissiveIntensity: 2.3 });

  const hover = new THREE.Group();
  hover.position.y = 2.65;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), sunM);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.09, 8, 22), goldM);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.06, 7, 22), stoneM);
  ring2.rotation.x = Math.PI / 2;

  const pillars = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), stoneM);
    p.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), sunM);
    tip.position.y = 0.78;
    p.add(tip);
    hover.add(p);
    pillars.push(p);
  }
  hover.add(core, ring1, ring2);
  root.add(hover);
  return {
    root,
    parts: { hover, core, ring1, ring2, pillars },
    animate(state, _sp, _dt, time) {
      const cast = state === 'cast';
      hover.position.y = 2.65 + Math.sin(time * 2.4) * 0.3;
      core.rotation.y = time * (cast ? 6.0 : 1.6);
      core.scale.setScalar(cast ? 1.4 + Math.sin(time * 24) * 0.18 : 1.0);
      ring1.rotation.x = time * (cast ? 4.2 : 1.2);
      ring1.rotation.y = time * 0.9;
      ring2.rotation.z = -time * (cast ? 3.8 : 0.8);
    }
  };
}

// Emberfang Wyvern — winged hovering flame drake that spits blazing Fireballs!
function buildEmberDrakeRig() {
  const root = new THREE.Group();
  const scaleM = mat('#3c1a16', 0.62, 0.25);
  const lavaM = mat('#ff6a18', 0.2, 0.1, { emissive: '#ff4808', emissiveIntensity: 1.9 });
  const wingM = mat('#6e2318', 0.68, 0.1, { side: THREE.DoubleSide, emissive: '#4d1104', emissiveIntensity: 0.55 });

  const hoverGrp = new THREE.Group();
  hoverGrp.position.y = 2.6;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.9), scaleM);
  torso.castShadow = true;
  const chestGlow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), lavaM);
  chestGlow.position.set(0, -0.05, 0.82);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.1, 7), scaleM);
  neck.position.set(0, 0.48, 1.12);
  neck.rotation.x = 0.68;

  const head = new THREE.Group();
  head.position.set(0, 0.88, 1.56);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.82), scaleM);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), lavaM);
  eyeL.position.set(-0.24, 0.1, 0.22);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.24;
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.58, 5), mat('#24120e', 0.6));
    horn.position.set(s * 0.22, 0.32, -0.18);
    horn.rotation.x = -0.75;
    horn.rotation.z = s * -0.25;
    head.add(horn);
  }
  head.add(skull, eyeL, eyeR);

  // Swept leathery bat wings
  const wingL = new THREE.Group();
  wingL.position.set(-0.48, 0.32, 0.1);
  const wlMem = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 1.45), wingM);
  wlMem.rotation.x = -Math.PI / 2;
  wlMem.position.set(-1.42, 0, -0.22);
  const wlArm = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.11, 0.12), scaleM);
  wlArm.position.set(-1.35, 0.04, 0.42);
  wingL.add(wlMem, wlArm);

  const wingR = new THREE.Group();
  wingR.position.set(0.48, 0.32, 0.1);
  const wrMem = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 1.45), wingM);
  wrMem.rotation.x = -Math.PI / 2;
  wrMem.position.set(1.42, 0, -0.22);
  const wrArm = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.11, 0.12), scaleM);
  wrArm.position.set(1.35, 0.04, 0.42);
  wingR.add(wrMem, wrArm);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.2, 6), scaleM);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.08, -1.9);
  const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lavaM);
  tailTip.position.set(0, 0.1, -2.95);

  hoverGrp.add(torso, chestGlow, neck, head, wingL, wingR, tail, tailTip);
  root.add(hoverGrp);

  return {
    root,
    parts: { hoverGrp, wingL, wingR, head, chestGlow },
    animate(state, _sp, _dt, time) {
      const cast = state === 'cast';
      hoverGrp.position.y = 2.6 + Math.sin(time * 2.8) * 0.32 + (cast ? 0.35 : 0);
      const flap = Math.sin(time * (cast ? 11.5 : 5.6)) * (cast ? 0.62 : 0.48);
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      head.rotation.x = cast ? -0.28 : Math.sin(time * 2) * 0.08;
      chestGlow.scale.setScalar(cast ? 1.38 + Math.sin(time * 24) * 0.18 : 1.0 + Math.sin(time * 4) * 0.08);
    }
  };
}

// Magma Cinder Golem — hulking basalt elemental with glowing lava core (AoE Slam + Fireball Lob!)
function buildCinderGolemRig() {
  const root = new THREE.Group();
  const basaltM = mat('#282527', 0.92, 0.18);
  const magmaM = mat('#ff741a', 0.22, 0.1, { emissive: '#ff3c00', emissiveIntensity: 2.1 });

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), basaltM);
  torso.scale.set(1.12, 1.05, 0.85);
  torso.position.y = 2.35;
  torso.castShadow = true;

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), magmaM);
  core.position.set(0, 2.38, 0.72);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.78), basaltM);
  head.position.set(0, 3.65, 0.12);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.18), magmaM);
  visor.position.set(0, 3.68, 0.48);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.1, 0.76), basaltM);
  armL.position.set(-1.55, 1.85, 0.15);
  armL.castShadow = true;
  const fistL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), magmaM);
  fistL.position.y = -1.05;
  armL.add(fistL);

  const armR = armL.clone();
  armR.position.x = 1.55;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.35, 0.78), basaltM);
  legL.position.set(-0.56, 0.68, 0);
  const legR = legL.clone();
  legR.position.x = 0.56;

  root.add(torso, core, head, visor, armL, armR, legL, legR);
  return {
    root,
    parts: { torso, core, armL, armR, legL, legR },
    animate(state, speed, _dt, time) {
      core.rotation.y = time * 1.8;
      core.scale.setScalar(state === 'cast' ? 1.32 + Math.sin(time * 22) * 0.16 : 1.0 + Math.sin(time * 3.2) * 0.06);
      if (state === 'cast' || state === 'attack') {
        const slam = Math.sin(time * 10);
        armL.rotation.x = -1.85 + slam * 0.55;
        armR.rotation.x = -1.85 + slam * 0.55;
      } else if (speed > 0.2) {
        const s = Math.sin(time * 4.5) * 0.48;
        legL.rotation.x = s; legR.rotation.x = -s;
        armL.rotation.x = -s * 0.55; armR.rotation.x = s * 0.55;
      } else {
        legL.rotation.x *= 0.85; legR.rotation.x *= 0.85;
        armL.rotation.x = Math.sin(time * 1.6) * 0.08;
        armR.rotation.x = -Math.sin(time * 1.6) * 0.08;
      }
    }
  };
}

// Frostveil Wraith — spectral ice phantom with orbiting shards (Frost Nova AoE + Ice Shards!)
function buildFrostWraithRig() {
  const root = new THREE.Group();
  const robeM = mat('#2a6c82', 0.45, 0.15, { transparent: true, opacity: 0.82, emissive: '#0e3c52', emissiveIntensity: 0.6 });
  const iceM = mat('#8cf7ff', 0.14, 0.22, { emissive: '#22d4ff', emissiveIntensity: 1.85 });

  const body = new THREE.Group();
  body.position.y = 1.65;
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 8), robeM);
  cloak.position.y = -0.35;
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 8), robeM);
  hood.position.y = 0.86;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), iceM);
  eyeL.position.set(-0.14, 0.88, 0.28);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.14;

  const halo = new THREE.Group();
  halo.position.y = 0.35;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), iceM);
    shard.scale.set(0.6, 1.8, 0.6);
    shard.position.set(Math.cos(a) * 1.12, Math.sin(i) * 0.22, Math.sin(a) * 1.12);
    halo.add(shard);
  }
  body.add(cloak, hood, eyeL, eyeR, halo);
  root.add(body);
  return {
    root,
    parts: { body, halo },
    animate(state, _sp, _dt, time) {
      body.position.y = 1.65 + Math.sin(time * 2.6) * 0.28;
      halo.rotation.y = time * (state === 'cast' ? 5.2 : 1.5);
      halo.scale.setScalar(state === 'cast' ? 1.38 : 1.0);
    }
  };
}

// Tempest Rune Shaman — horned arcane caster with violet lightning staff & floating halo (Lightning AoE + Arcane Orb!)
function buildStormShamanRig() {
  const root = new THREE.Group();
  const robeM = mat('#342646', 0.88, 0.1);
  const boneM = mat('#dfd6be', 0.72, 0.08);
  const boltM = mat('#c87dff', 0.16, 0.25, { emissive: '#9430ff', emissiveIntensity: 2.2 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.62, 1.9, 8), robeM);
  torso.position.y = 1.05;
  torso.castShadow = true;

  const head = new THREE.Group();
  head.position.y = 2.25;
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.36), boneM);
  const glowE1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), boltM);
  glowE1.position.set(-0.11, 0.06, 0.17);
  const glowE2 = glowE1.clone(); glowE2.position.x = 0.11;
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.82, 5), boneM);
    ant.position.set(s * 0.28, 0.42, 0);
    ant.rotation.z = s * -0.52;
    head.add(ant);
  }
  head.add(mask, glowE1, glowE2);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.62, 1.35, 0.28);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.35, 6), mat('#4b3526', 0.85));
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), boltM);
  orb.position.y = 1.28;
  staffPivot.add(shaft, orb);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 6, 18), boltM);
  halo.position.set(0, 2.25, -0.34);

  root.add(torso, head, staffPivot, halo);
  return {
    root,
    parts: { torso, head, staffPivot, orb, halo },
    animate(state, _sp, _dt, time) {
      halo.rotation.z = time * (state === 'cast' ? 4.8 : 1.1);
      orb.rotation.y = time * 3.0;
      if (state === 'cast') {
        staffPivot.position.y = 1.75 + Math.sin(time * 16) * 0.14;
        orb.scale.setScalar(1.45 + Math.sin(time * 24) * 0.2);
      } else {
        staffPivot.position.y = 1.35 + Math.sin(time * 2.1) * 0.06;
        orb.scale.setScalar(1.0);
      }
    }
  };
}
