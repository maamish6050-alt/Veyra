// Sculpted High-Detail Procedural Character & NPC Factory for VEYRA
// Faithfully reproduces Main_charecter.jpg and all 8 NPC turnaround sheets
// (Blacksmith, Merchant, Healer, Guard, Farmer, TavernKeeper, Elder, Cook)
// across Front, Back, Left, Right, Top, and Bottom views — with smooth organic
// proportions, canvas-painted PBR facial & clothing textures, distinct hair/hats/
// armor/aprons/pouches/tools/backpacks, and expressive talking animations!

import * as THREE from 'three';
import { buildNormalCanvas } from '../utils/helpers.js';

const _matCache = new Map();
function pbr(color, rough = 0.85, metal = 0.04, map = null, extra = {}) {
  const { noCache, ...matOpts } = extra;
  const key = `${color}_${rough}_${metal}_${map ? map.uuid : '0'}_${matOpts.emissive || ''}_${matOpts.side || ''}`;
  if (!noCache && _matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    ...(map ? { map } : {}),
    ...matOpts
  });
  if (!noCache) _matCache.set(key, m);
  return m;
}

// High-resolution 512x256 ultra-realistic canvas face painting (detailed iris, eyelashes,
// brow hair strokes, eyelid crease, realistic lip shading, beard hairs, pore warmth!)
function createFaceTexture({
  skin = '#c99f7d',
  hair = '#3d2a1c',
  eye = '#3a2b1d',
  lip = '#9c6356',
  beard = null,
  stubble = false,
  age = 0,
  female = false
}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 256);

  const sideGrad = ctx.createLinearGradient(0, 0, 512, 0);
  sideGrad.addColorStop(0.0, 'rgba(32,18,12,0.34)');
  sideGrad.addColorStop(0.28, 'rgba(0,0,0,0.0)');
  sideGrad.addColorStop(0.5, 'rgba(255,232,208,0.09)');
  sideGrad.addColorStop(0.72, 'rgba(0,0,0,0.0)');
  sideGrad.addColorStop(1.0, 'rgba(32,18,12,0.34)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90,52,32,0.035)' : 'rgba(255,235,215,0.04)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }

  ctx.fillStyle = female ? 'rgba(198,94,88,0.22)' : 'rgba(165,86,68,0.14)';
  ctx.beginPath(); ctx.ellipse(210, 144, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(302, 144, 28, 16, 0, 0, Math.PI * 2); ctx.fill();

  const noseGrad = ctx.createLinearGradient(244, 0, 268, 0);
  noseGrad.addColorStop(0, 'rgba(70,38,24,0.22)');
  noseGrad.addColorStop(0.5, 'rgba(255,236,212,0.32)');
  noseGrad.addColorStop(1, 'rgba(70,38,24,0.22)');
  ctx.fillStyle = noseGrad;
  ctx.fillRect(244, 108, 24, 42);

  if (age >= 1) {
    ctx.strokeStyle = 'rgba(64,38,24,0.32)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(216, 86); ctx.quadraticCurveTo(256, 80, 296, 86); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(224, 96); ctx.quadraticCurveTo(256, 90, 288, 96); ctx.stroke();
    if (age >= 2) {
      ctx.beginPath(); ctx.moveTo(230, 144); ctx.quadraticCurveTo(220, 162, 224, 178); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(282, 144); ctx.quadraticCurveTo(292, 162, 288, 178); ctx.stroke();
    }
  }

  for (const ex of [224, 288]) {
    ctx.fillStyle = 'rgba(68,38,24,0.18)';
    ctx.beginPath(); ctx.ellipse(ex, 120, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ece6db';
    ctx.beginPath(); ctx.ellipse(ex, 122, 16.5, 8.6, 0, 0, Math.PI * 2); ctx.fill();
    const ir = ctx.createRadialGradient(ex, 122, 1.5, ex, 122, 7.6);
    ir.addColorStop(0, '#0f0e0d');
    ir.addColorStop(0.45, eye);
    ir.addColorStop(0.88, eye);
    ir.addColorStop(1, '#1d1814');
    ctx.fillStyle = ir;
    ctx.beginPath(); ctx.arc(ex, 122, 7.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e0c0c';
    ctx.beginPath(); ctx.arc(ex, 122, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(ex - 2.4, 119.4, 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#24170f';
    ctx.lineWidth = female ? 4.4 : 3.2;
    ctx.beginPath(); ctx.moveTo(ex - 17, 121); ctx.quadraticCurveTo(ex, 111.5, ex + 17, 121); ctx.stroke();
    ctx.strokeStyle = 'rgba(68,38,24,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(ex - 15, 114); ctx.quadraticCurveTo(ex, 108, ex + 15, 114); ctx.stroke();
  }

  ctx.strokeStyle = hair;
  ctx.lineWidth = female ? 5.2 : 7.8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(200, 104); ctx.quadraticCurveTo(222, 95, 242, 105); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(270, 105); ctx.quadraticCurveTo(290, 95, 312, 104); ctx.stroke();

  ctx.fillStyle = 'rgba(62,32,20,0.52)';
  ctx.beginPath(); ctx.ellipse(248, 150, 5.0, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(264, 150, 5.0, 2.8, -0.2, 0, Math.PI * 2); ctx.fill();

  if (stubble || beard) {
    ctx.fillStyle = beard || 'rgba(42,29,20,0.36)';
    ctx.beginPath(); ctx.ellipse(256, 184, 54, 42, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,10,0.22)';
    ctx.lineWidth = 1.5;
    for (let hx = 212; hx < 300; hx += 4) {
      ctx.beginPath(); ctx.moveTo(hx, 168); ctx.lineTo(hx + (Math.random() - 0.5) * 3, 212 + Math.random() * 8); ctx.stroke();
    }
    ctx.fillStyle = beard || 'rgba(42,29,20,0.42)';
    ctx.beginPath();
    ctx.ellipse(240, 162, 19, 7.5, -0.22, 0, Math.PI * 2);
    ctx.ellipse(272, 162, 19, 7.5, 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = lip;
  ctx.beginPath(); ctx.ellipse(256, 173, 17.5, female ? 6.2 : 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(52,22,18,0.62)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(239, 172.5); ctx.quadraticCurveTo(256, 176.5, 273, 172.5); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sobel Normal-Mapped PBR fabric/leather/quilted/straw generator!
function createFabricPBR(baseHex, accentHex = null, pattern = 'linen') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const hData = new Float32Array(size * size);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0.5;
      if (pattern === 'linen') h = ((x % 4 === 0) ? 0.65 : 0.42) + ((y % 4 === 0) ? 0.18 : 0);
      else if (pattern === 'quilted') {
        const edge = Math.min(x % 16, 16 - (x % 16));
        h = edge < 2 ? 0.15 : 0.65 + Math.sin(edge * 0.25) * 0.2;
      } else if (pattern === 'leather') h = 0.48 + Math.sin(x * 0.35 + y * 0.2) * 0.08 + Math.random() * 0.08;
      else if (pattern === 'straw') h = (y % 5 === 0) ? 0.28 : 0.68 + Math.random() * 0.12;
      else h = 0.5 + Math.random() * 0.08;
      hData[y * size + x] = h;
    }
  }

  if (pattern === 'linen') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 4) ctx.fillRect(0, y, size, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let x = 0; x < size; x += 4) ctx.fillRect(x, 0, 1, size);
  } else if (pattern === 'leather') {
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.06)' : 'rgba(18,10,6,0.11)';
      ctx.fillRect(Math.random() * size, Math.random() * size, 3 + Math.random() * 5, 2 + Math.random() * 3);
    }
    if (accentHex) {
      ctx.strokeStyle = accentHex;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      ctx.setLineDash([]);
    }
  } else if (pattern === 'quilted') {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    for (let x = 0; x < size; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
    }
  } else if (pattern === 'apron_flour') {
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `rgba(245,238,220,${0.04 + Math.random() * 0.09})`;
      ctx.beginPath(); ctx.arc(Math.random() * size, 30 + Math.random() * 98, 2 + Math.random() * 9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pattern === 'straw') {
    ctx.strokeStyle = 'rgba(92,70,34,0.28)';
    ctx.lineWidth = 1.6;
    for (let y = 0; y < size; y += 5) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y + (Math.random() - 0.5) * 2); ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.channel = 0;

  const normalMap = new THREE.CanvasTexture(buildNormalCanvas(hData, size, pattern === 'quilted' ? 3.4 : 2.1));
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.channel = 0;

  // Dedicated linear roughness + crevice AO map computed from fabric/leather weave height!
  const rc = document.createElement('canvas');
  rc.width = size; rc.height = size;
  const rctx = rc.getContext('2d');
  const rimg = rctx.createImageData(size, size);
  const ac = document.createElement('canvas');
  ac.width = size; ac.height = size;
  const actx = ac.getContext('2d');
  const aimg = actx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const h = hData[i];
    const rv = Math.max(0, Math.min(255, Math.round((pattern === 'leather' ? 0.56 + (1 - h) * 0.34 : 0.82 + (1 - h) * 0.16) * 255)));
    const av = Math.max(0, Math.min(255, Math.round((0.68 + h * 0.32) * 255)));
    const o = i * 4;
    rimg.data[o] = rv; rimg.data[o + 1] = rv; rimg.data[o + 2] = rv; rimg.data[o + 3] = 255;
    aimg.data[o] = av; aimg.data[o + 1] = av; aimg.data[o + 2] = av; aimg.data[o + 3] = 255;
  }
  rctx.putImageData(rimg, 0, 0);
  actx.putImageData(aimg, 0, 0);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.channel = 0;
  const aoMap = new THREE.CanvasTexture(ac);
  aoMap.colorSpace = THREE.NoColorSpace;
  aoMap.wrapS = aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.channel = 0;

  return { map, normalMap, roughnessMap, aoMap };
}

function createFabricMat(baseHex, accentHex = null, pattern = 'linen', rough = 0.85, metal = 0.04, extra = {}) {
  const { map, normalMap, roughnessMap, aoMap } = createFabricPBR(baseHex, accentHex, pattern);
  return new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map,
    normalMap,
    roughnessMap,
    aoMap,
    aoMapIntensity: 0.72,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: pattern === 'leather' ? 1.0 : rough,
    metalness: metal,
    ...extra
  });
}

// Shared organic humanoid builder supporting every turnaround detail cleanly!
function buildDetailedCharacter(spec) {
  const {
    scale = 1.0,
    build = 1.0, // shoulder/torso width multiplier
    female = false,
    age = 0,
    skin = '#c99f7d',
    hair = '#3c2a1d',
    eye = '#3a2b1d',
    lip = '#9c6356',
    beard = null,
    beardMesh = 'none', // 'none' | 'short' | 'full' | 'long'
    stubble = false,
    hairStyle = 'swept', // 'swept' | 'bun' | 'braid' | 'ponytail' | 'receding' | 'tied_back'
    hat = 'none', // 'none' | 'helmet' | 'straw' | 'kerchief'
    shirtColor = '#445e47',
    vestColor = null,
    tunicLowerColor = null,
    pantsColor = '#4d3c2d',
    bootColor = '#554030',
    bracerColor = null,
    gloveColor = null,
    leatherArmor = false,
    quilted = false,
    skirt = false,
    skirtColor = null,
    apron = 'none', // 'none' | 'smith' | 'healer' | 'waist_cream' | 'cook_full'
    apronColor = '#523b2b',
    scarfColor = null,
    pauldrons = false,
    backpack = false,
    satchel = false,
    staffBack = false,
    swordHip = false,
    swordHand = false,
    smithTools = false,
    healerProps = false,
    farmerProps = false,
    cookProps = false,
    keyRing = false,
    thighStrap = false,
    kneePads = false,
    legWraps = false,
    talkProfile = 'balanced', // 'balanced' | 'elder' | 'smith' | 'warm' | 'guard'
    hasLantern = false
  } = spec;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const shoulderW = (female ? 0.37 : 0.44) * build;
  const hipW = female ? 0.165 : 0.145 * Math.min(1.08, build);
  const waistR = female ? 0.135 : 0.175 * build;
  const chestR = (female ? 0.16 : 0.21) * build;
  const legRad = female ? 0.068 : 0.082 * build;

  const skinM = pbr(skin, 0.78, 0.01);
  const hairM = pbr(hair, 0.88, 0.02);
  const shirtM = createFabricMat(shirtColor, null, quilted ? 'quilted' : 'linen', 0.88, 0.03);
  const pantsM = createFabricMat(pantsColor, null, 'linen', 0.9, 0.02);
  const bootM = createFabricMat(bootColor, '#2e2118', 'leather', 0.62, 0.08);
  const leatherM = createFabricMat('#5e412c', '#2b1d13', 'leather', 0.58, 0.1);
  const darkBeltM = pbr('#3b281c', 0.55, 0.12);
  const brassM = pbr('#c29c4e', 0.28, 0.88);
  const steelM = pbr('#9ca4ac', 0.24, 0.9);

  // --- ARTICULATED LEGS (Hip -> Knee Joint -> Ankle/Boot Joint for realistic stride!) ---
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.9, 0);

    // Sculpted upper thigh
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(legRad * 1.12, legRad * 0.94, 0.44, 10), pantsM);
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    // Optional left-thigh leather utility strap (Player turnaround!)
    if (thighStrap && sx > 0) {
      const str = new THREE.Mesh(new THREE.TorusGeometry(legRad * 1.08, 0.016, 5, 12), darkBeltM);
      str.rotation.x = Math.PI / 2;
      str.position.y = -0.2;
      hip.add(str);
    }

    // REAL KNEE JOINT PIVOT (bends shin backward naturally during walk/sprint/jump!)
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(legRad * 0.95, 8, 6), pantsM);
    knee.add(kneeCap);
    if (kneePads) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(legRad * 0.72, 8, 6), leatherM);
      pad.scale.set(0.95, 1.15, 0.55);
      pad.position.set(0, 0.01, legRad * 0.7);
      knee.add(pad);
    }

    // Boot cuff collar & sculpted lower calf attached to knee joint
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(legRad * 1.05, legRad * 0.98, 0.12, 10), bootM);
    cuff.position.y = -0.05;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(legRad * 0.92, legRad * 0.74, 0.36, 10), legWraps ? leatherM : bootM);
    calf.position.y = -0.2;
    calf.castShadow = true;

    // REAL ANKLE JOINT PIVOT (heel-strike / toe push-off flexion!)
    const ankle = new THREE.Group();
    ankle.position.y = -0.39;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(legRad * 1.65, 0.11, 0.28), bootM);
    foot.position.set(0, -0.01, 0.055);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(legRad * 0.82, 8, 6), bootM);
    toe.scale.set(1.0, 0.68, 1.15);
    toe.position.set(0, -0.01, 0.17);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(legRad * 1.72, 0.035, 0.33), pbr('#221912', 0.9));
    sole.position.set(0, -0.055, 0.07);
    ankle.add(foot, toe, sole);

    knee.add(cuff, calf, ankle);
    hip.add(thigh, knee);
    hip.userData.knee = knee;
    hip.userData.ankle = ankle;
    root.add(hip);
    return hip;
  };
  const legL = makeLeg(-hipW * 0.72);
  const legR = makeLeg(hipW * 0.72);
  const kneeL = legL.userData.knee;
  const kneeR = legR.userData.knee;
  const ankleL = legL.userData.ankle;
  const ankleR = legR.userData.ankle;

  // --- TORSO GROUP (pivoted at waist) ---
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  root.add(torso);

  // Sculpted organic waist-to-chest Lathe silhouette
  const torsoPts = female
    ? [
        new THREE.Vector2(0.01, -0.02),
        new THREE.Vector2(hipW * 1.02, 0.02),
        new THREE.Vector2(waistR * 0.98, 0.22),
        new THREE.Vector2(chestR * 1.02, 0.44),
        new THREE.Vector2(chestR * 0.9, 0.57),
        new THREE.Vector2(0.07, 0.62)
      ]
    : [
        new THREE.Vector2(0.01, -0.02),
        new THREE.Vector2(waistR * 1.04, 0.02),
        new THREE.Vector2(waistR * 1.0, 0.18),
        new THREE.Vector2(chestR * 1.08, 0.46),
        new THREE.Vector2(chestR * 0.96, 0.58),
        new THREE.Vector2(0.08, 0.64)
      ];
  const bodyGeo = new THREE.LatheGeometry(torsoPts, 14);
  bodyGeo.scale(1.08, 1.0, 0.72);
  const bodyMesh = new THREE.Mesh(bodyGeo, shirtM);
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  // Optional vest / laced bodice overlay
  if (vestColor) {
    const vestM = createFabricMat(vestColor, null, 'linen', 0.88, 0.02);
    const vest = new THREE.Mesh(bodyGeo.clone(), vestM);
    vest.scale.set(1.05, 0.92, 1.06);
    vest.position.y = 0.03;
    vest.castShadow = true;
    torso.add(vest);
  }

  if (leatherArmor) {
    const armorGeo = new THREE.CylinderGeometry(chestR * 1.15, waistR * 1.06, 0.46, 16);
    armorGeo.scale(1.12, 1.0, 0.78);
    const chestArmor = new THREE.Mesh(armorGeo, leatherM);
    chestArmor.position.y = 0.34;
    chestArmor.castShadow = true;
    torso.add(chestArmor);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.62, chestR * 1.6), darkBeltM);
    strap.position.set(0, 0.35, 0);
    strap.rotation.z = 0.66;
    torso.add(strap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.04), brassM);
    buckle.position.set(-0.08, 0.44, chestR * 0.78);
    torso.add(buckle);
    for (const rx of [-0.14, 0.14]) {
      const rv = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), brassM);
      rv.position.set(rx, 0.5, chestR * 0.77);
      torso.add(rv);
    }
  }

  // Pivoted cloth hem / skirt & apron panels so garments sway dynamically with stride!
  const hemPivot = new THREE.Group();
  hemPivot.position.y = 0.04;
  torso.add(hemPivot);

  if (skirt) {
    const skM = createFabricMat(skirtColor || shirtColor, null, 'linen', 0.9, 0.02);
    const skPts = [
      new THREE.Vector2(waistR * 1.12, 0.04),
      new THREE.Vector2(hipW * 1.45, -0.22),
      new THREE.Vector2(hipW * 1.92, -0.66)
    ];
    const skGeo = new THREE.LatheGeometry(skPts, 18);
    skGeo.scale(1.06, 1.0, 0.88);
    const skMesh = new THREE.Mesh(skGeo, skM);
    skMesh.castShadow = true;
    hemPivot.add(skMesh);
  } else {
    const lowerHex = tunicLowerColor || shirtColor;
    const lowM = createFabricMat(lowerHex, null, quilted ? 'quilted' : 'linen', 0.88, 0.02);
    const tasset = new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.1, waistR * 1.28, 0.36, 14), lowM);
    tasset.scale.set(1.08, 1.0, 0.78);
    tasset.position.y = -0.16;
    tasset.castShadow = true;
    hemPivot.add(tasset);
  }

  let apronPivot = null;
  if (apron !== 'none') {
    const isFlour = apron === 'cook_full' || apron === 'waist_cream';
    const apM = createFabricMat(apronColor, '#2e2016', apron === 'smith' ? 'leather' : isFlour ? 'apron_flour' : 'linen', 0.84, 0.04, { side: THREE.DoubleSide });
    apronPivot = new THREE.Group();
    apronPivot.position.y = 0.04;
    torso.add(apronPivot);
    if (apron === 'smith' || apron === 'cook_full' || apron === 'healer') {
      // Bib + waist-pivoted front skirt panel (sways forward with knees!)
      const bib = new THREE.Mesh(new THREE.BoxGeometry(waistR * 1.5, 0.34, 0.04), apM);
      bib.position.set(0, 0.36, chestR * 0.76);
      const skirtPanel = new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.14, waistR * 1.38, apron === 'smith' ? 0.56 : 0.62, 12, 1, true, -Math.PI * 0.42, Math.PI * 0.84), apM);
      skirtPanel.position.y = -0.22;
      skirtPanel.scale.set(1.08, 1, 0.88);
      torso.add(bib);
      apronPivot.add(skirtPanel);
      // Shoulder straps wrapping cleanly to X-back!
      for (const s of [-1, 1]) {
        const sFront = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.03), darkBeltM);
        sFront.position.set(s * 0.11, 0.51, chestR * 0.68);
        sFront.rotation.x = -0.35;
        const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.6, 0.03), darkBeltM);
        sBack.position.set(0, 0.32, -chestR * 0.76);
        sBack.rotation.z = s * 0.48;
        torso.add(sFront, sBack);
      }
    } else if (apron === 'waist_cream') {
      // TavernKeeper waist apron + back bow knot (both swing lightly!)
      const wa = new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.16, hipW * 1.88, 0.56, 12, 1, true, -Math.PI * 0.38, Math.PI * 0.76), apM);
      wa.position.y = -0.26;
      wa.scale.set(1.06, 1, 0.89);
      const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.025), darkBeltM);
      bowL.position.set(-0.04, -0.12, -waistR * 0.88);
      bowL.rotation.z = 0.25;
      const bowR = bowL.clone();
      bowR.position.x = 0.04;
      bowR.rotation.z = -0.25;
      apronPivot.add(wa, bowL, bowR);
    }
  }

  // Thick leather waist belt + brass buckle + pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.14, waistR * 1.14, 0.085, 14), darkBeltM);
  belt.scale.set(1.1, 1, 0.79);
  belt.position.y = 0.06;
  const bBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.04), brassM);
  bBuckle.position.set(0, 0.06, waistR * 0.88);
  torso.add(belt, bBuckle);

  for (const px of [-waistR * 0.96, waistR * 0.96]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.09), leatherM);
    pouch.position.set(px, 0.0, 0.04);
    torso.add(pouch);
  }

  // Trailing articulated scarf tails (Main Player!) that billow while running!
  let scarfPivot = null;
  if (scarfColor) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.055, 8, 14), pbr(scarfColor, 0.92));
    sc.rotation.x = Math.PI / 2;
    sc.position.y = 0.6;
    torso.add(sc);
    scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 0.56, -0.14);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.024), pbr(scarfColor, 0.92));
    tailL.position.set(-0.045, -0.16, 0);
    tailL.rotation.z = 0.08;
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.024), pbr(scarfColor, 0.92));
    tailR.position.set(0.045, -0.13, -0.01);
    tailR.rotation.z = -0.1;
    scarfPivot.add(tailL, tailR);
    torso.add(scarfPivot);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.14, 8), skinM);
  neck.position.y = 0.63;
  torso.add(neck);

  // --- SCULPTED HEAD + FACE TEXTURE + HAIR + BEARD + HAT ---
  const head = new THREE.Group();
  head.position.y = 0.78;
  torso.add(head);

  // Subtle face texture slightly warmer skin tone so it never washes white under midday sun
  const faceTex = createFaceTexture({ skin, hair, eye, lip, beard, stubble, age, female });
  const headGeo = new THREE.SphereGeometry(0.135, 18, 14);
  headGeo.scale(0.88, 1.06, 0.96);
  const headMesh = new THREE.Mesh(headGeo, pbr('#ffffff', 0.84, 0.0, faceTex, { noCache: true }));
  // Rotate so UV u=0.5 faces +Z forward!
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  head.add(headMesh);

  // Subtle sculpted nose & ears so side profile stays natural without protruding!
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.038, 0.024), skinM);
  nose.position.set(0, -0.008, 0.122);
  nose.rotation.x = 0.22;
  head.add(nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), skinM);
    ear.scale.set(0.45, 0.9, 0.7);
    ear.position.set(s * 0.118, -0.005, -0.01);
    head.add(ear);
  }

  // Sculpted 3D Beard (for Blacksmith, Farmer, Elder!)
  if (beardMesh === 'full' || beardMesh === 'long') {
    const bMat = pbr(beard || hair, 0.94);
    const bLen = beardMesh === 'long' ? 0.22 : 0.115;
    const bCone = new THREE.Mesh(new THREE.ConeGeometry(0.105, bLen, 9), bMat);
    bCone.rotation.x = Math.PI + 0.18;
    bCone.scale.set(1.0, 1.0, 0.68);
    bCone.position.set(0, -0.105 - (beardMesh === 'long' ? 0.045 : 0), 0.068);
    head.add(bCone);
  }

  // Hair styles matching each reference sheet! Tilted back so the ENTIRE painted face & eyes stay clearly visible!
  if (hat !== 'helmet') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.141, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), hairM);
    crown.scale.set(0.92, 1.05, 1.02);
    crown.position.set(0, 0.025, -0.026);
    crown.rotation.x = -0.38;
    head.add(crown);

    // Subtle back-of-head hair panel so back view matches turnaround sheets fully!
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI, Math.PI * 0.28, Math.PI * 0.48), hairM);
    backHair.rotation.y = Math.PI;
    backHair.position.set(0, 0.01, -0.022);
    head.add(backHair);

    let hairTailPivot = null;
    if (hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairM);
      bun.position.set(0, -0.01, -0.145);
      head.add(bun);
    } else if (hairStyle === 'braid') {
      hairTailPivot = new THREE.Group();
      hairTailPivot.position.set(0, 0.0, -0.13);
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.34, 7), hairM);
      braid.position.set(0, -0.17, 0);
      hairTailPivot.add(braid);
      head.add(hairTailPivot);
    } else if (hairStyle === 'ponytail' || hairStyle === 'tied_back') {
      hairTailPivot = new THREE.Group();
      hairTailPivot.position.set(0, 0.01, -0.135);
      const len = hairStyle === 'ponytail' ? 0.22 : 0.14;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, len, 7), hairM);
      tail.position.set(0, -len * 0.5, 0);
      hairTailPivot.add(tail);
      head.add(hairTailPivot);
    } else {
      // Swept-back wavy top tufts (Main Player / Blacksmith!)
      const wave = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), hairM);
      wave.scale.set(1.2, 0.6, 1.35);
      wave.position.set(0, 0.12, 0.02);
      head.add(wave);
    }
    head.userData.hairTailPivot = hairTailPivot;
  }

  // Distinct headgear (Guard steel helmet, Farmer straw hat, Cook kerchief!) — never covers the face!
  if (hat === 'helmet') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.152, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), steelM);
    dome.scale.set(0.95, 1.05, 1.04);
    dome.position.set(0, 0.032, -0.014);
    dome.rotation.x = -0.14;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.185, 0.032, 16), steelM);
    brim.position.set(0, 0.03, -0.015);
    brim.rotation.x = -0.12;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.075, 0.3), steelM);
    ridge.position.set(0, 0.15, -0.014);
    head.add(dome, brim, ridge);
  } else if (hat === 'straw') {
    const stM = createFabricMat('#c2a875', null, 'straw', 0.94, 0.02);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.028, 18), stM);
    brim.position.set(0, 0.095, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.12, 14), stM);
    top.position.set(0, 0.16, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.152, 0.032, 14), darkBeltM);
    band.position.set(0, 0.115, 0);
    head.add(brim, top, band);
  } else if (hat === 'kerchief') {
    const kM = pbr('#cfc6b3', 0.92);
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), kM);
    wrap.position.set(0, 0.048, -0.02);
    wrap.rotation.x = -0.26;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), kM);
    knot.position.set(0, 0.0, -0.14);
    head.add(wrap, knot);
  }

  // --- ARTICULATED ARMS WITH REAL ELBOW HINGES (for realistic sword combos & NPC gestures!) ---
  const makeArm = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * (shoulderW * 0.56), 0.53, 0);

    if (pauldrons) {
      for (let tier = 0; tier < 3; tier++) {
        const plate = new THREE.Mesh(
          new THREE.SphereGeometry(0.118 - tier * 0.008, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
          leatherM
        );
        plate.position.set(sx * (0.012 + tier * 0.014), 0.038 - tier * 0.055, 0);
        plate.rotation.z = -sx * (0.35 + tier * 0.16);
        plate.castShadow = true;
        pivot.add(plate);
        if (tier === 0) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 5), brassM);
          rivet.position.set(sx * 0.045, 0.045, 0.085);
          pivot.add(rivet);
        }
      }
    }

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068 * build, 10, 8), shirtM);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * build, 0.056 * build, 0.28, 10), shirtM);
    upper.position.y = -0.14;
    upper.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    const foreMat = bracerColor ? createFabricMat(bracerColor, '#2e2118', 'leather', 0.58, 0.12) : skinM;
    const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.052 * build, 8, 6), foreMat);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.054 * build, 0.045 * build, 0.26, 10), foreMat);
    fore.position.y = -0.12;
    fore.castShadow = true;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 9, 7), gloveColor ? createFabricMat(gloveColor, '#241a12', 'leather', 0.62, 0.08) : skinM);
    hand.scale.set(0.82, 1.15, 0.92);
    hand.position.y = -0.27;

    elbow.add(elbowSphere, fore, hand);
    pivot.add(shoulderJoint, upper, elbow);
    pivot.userData.elbow = elbow;
    torso.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // --- SIGNATURE CHARACTER PROPS MATCHING ALL 6 TURNAROUND VIEWS ---
  if (backpack) {
    const bp = new THREE.Group();
    bp.position.set(0, 0.3, -0.22);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.18), leatherM);
    pack.castShadow = true;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.2), darkBeltM);
    flap.position.set(0, 0.16, 0);
    const pktL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.06), leatherM);
    pktL.position.set(-0.09, -0.09, -0.1);
    const pktR = pktL.clone(); pktR.position.x = 0.09;
    // Rolled canvas bedroll strapped cleanly on top!
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 10), pbr('#8e7a5a', 0.95));
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, 0.27, 0);
    bp.add(pack, flap, pktL, pktR, roll);
    torso.add(bp);
  }

  if (satchel) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.66, chestR * 1.65), darkBeltM);
    strap.rotation.z = -0.62;
    strap.position.set(0, 0.32, 0);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.3), leatherM);
    bag.position.set(waistR + 0.1, -0.06, 0);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 7), pbr('#e2d4b4', 0.92));
    scroll.rotation.x = Math.PI / 2;
    scroll.position.set(waistR + 0.1, 0.08, -0.04);
    torso.add(strap, bag, scroll);
  }

  if (staffBack) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 1.52, 7), pbr('#694f39', 0.9));
    staff.position.set(0, 0.18, -0.2);
    staff.rotation.z = 0.42;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), pbr('#5d4430', 0.92));
    knob.position.set(-0.3, 0.78, -0.2);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, chestR * 1.6), darkBeltM);
    strap.rotation.z = 0.58;
    strap.position.set(0, 0.32, 0);
    const amulet = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.095, 0.025), pbr('#8a6842', 0.75));
    amulet.position.set(-0.08, -0.08, waistR * 0.88);
    torso.add(staff, knob, strap, amulet);
  }

  if (swordHip) {
    const scab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.82), pbr('#4a3324', 0.75));
    scab.position.set(-hipW - 0.1, -0.18, -0.16);
    scab.rotation.x = -0.62;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), steelM);
    pom.position.set(-hipW - 0.1, 0.14, 0.25);
    torso.add(scab, pom);
  }

  if (smithTools) {
    // Hammer on right hip + iron tongs on left hip
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 6), pbr('#684a32'));
    handle.position.set(waistR + 0.11, -0.12, 0.06);
    const headH = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.18), pbr('#35393e', 0.45, 0.85));
    headH.position.set(waistR + 0.11, 0.05, 0.06);
    const tongs = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.045), pbr('#2f3235', 0.5, 0.8));
    tongs.position.set(-waistR - 0.11, -0.16, 0.04);
    torso.add(handle, headH, tongs);
  }

  if (healerProps) {
    // Glowing amber & emerald glass potion vials + dried herb bundle!
    const v1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 6), pbr('#e0a642', 0.18, 0.2, null, { emissive: '#b87618', emissiveIntensity: 0.45, noCache: true }));
    v1.position.set(0.09, -0.04, waistR * 0.85);
    const v2 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 7, 6), pbr('#68d988', 0.18, 0.2, null, { emissive: '#288f4c', emissiveIntensity: 0.45, noCache: true }));
    v2.position.set(0.15, -0.05, waistR * 0.8);
    const herb = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), pbr('#4e6f3d', 0.96));
    herb.rotation.x = Math.PI;
    herb.position.set(-waistR - 0.08, -0.15, 0);
    torso.add(v1, v2, herb);
  }

  if (farmerProps) {
    // Coiled rope + iron sickle on left hip
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 12), pbr('#a89060', 0.96));
    rope.rotation.y = Math.PI / 2;
    rope.position.set(waistR + 0.09, -0.08, 0.08);
    const sickle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 5, 10, Math.PI * 1.15), steelM);
    sickle.position.set(waistR + 0.12, -0.18, -0.04);
    torso.add(rope, sickle);
  }

  if (cookProps) {
    // Wooden spoon + iron soup ladle + knife sheath
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), pbr('#b28650'));
    spoon.position.set(-0.08, -0.1, waistR * 0.86);
    const spHead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), pbr('#b28650'));
    spHead.position.set(-0.08, -0.25, waistR * 0.86);
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6), pbr('#404448', 0.4, 0.8));
    ladle.position.set(waistR + 0.09, -0.12, 0.02);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 5), pbr('#404448', 0.4, 0.8));
    cup.position.set(waistR + 0.09, -0.29, 0.02);
    torso.add(spoon, spHead, ladle, cup);
  }

  if (keyRing) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 5, 10), steelM);
    ring.position.set(-0.12, -0.03, waistR * 0.88);
    torso.add(ring);
  }

  // Player blade (default SHEATHED on hip!), sculpted Recurve Bow + Back Quiver & toggleable hip lantern
  let weaponPivot = null;
  let swordBladeMesh = null;
  let swordGuardMesh = null;
  let swordGuardMat = null;
  let swordFullerMesh = null;
  let sheathedSword = null;
  let spearPivot = null;
  let spearShaftMat = null;
  let spearHeadMat = null;
  let halberdBlade = null;
  let tridentProngs = null;
  let bowPivot = null;
  let bowFlexPivot = null;
  let bowStaveMesh = null;
  let bowStaveMat = null;
  let bowStringTop = null;
  let bowStringBot = null;
  let bowTipTop = null;
  let bowTipBot = null;
  let crossbowPivot = null;
  let xbStockMat = null;
  let xbProdMat = null;
  let xbBolt = null;
  let xbShotT = 0;
  let quiverGroup = null;
  let nockedArrow = null;
  let bladeMat = null;
  let weaponMode = 'none'; // 'none' | 'sword' | 'spear' | 'bow' | 'crossbow'
  let bowDrawTarget = 0;
  let bowDrawCur = 0;
  let bowShotT = 0;
  let bowShotPower = 1;
  let bowTwangT = 0;

  if (swordHand) {
    // 1. Hand Sword (hidden while unarmed / using bow / spear / crossbow)
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, -0.26, 0.05);
    weaponPivot.visible = false;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), darkBeltM);
    hilt.rotation.x = Math.PI / 2;
    swordGuardMat = new THREE.MeshStandardMaterial({ color: '#c4a24d', roughness: 0.3, metalness: 0.85 });
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), swordGuardMat);
    pommel.position.z = -0.13;
    swordGuardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, 0.048), swordGuardMat);
    swordGuardMesh.position.z = 0.12;
    bladeMat = new THREE.MeshStandardMaterial({ color: '#d0dce4', roughness: 0.18, metalness: 0.95 });
    swordBladeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.018, 1.06), bladeMat);
    swordBladeMesh.position.z = 0.66;
    swordBladeMesh.castShadow = true;
    swordFullerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.86), pbr('#6e7c86', 0.25, 0.9));
    swordFullerMesh.position.z = 0.56;
    weaponPivot.add(hilt, pommel, swordGuardMesh, swordBladeMesh, swordFullerMesh);
    armR.userData.elbow.add(weaponPivot);

    // 1b. Sculpted Spear / Royal Halberd / Stormlight Trident (held in RIGHT hand when equipped & [X]!)
    spearPivot = new THREE.Group();
    spearPivot.position.set(0, -0.26, 0.04);
    spearPivot.visible = false;
    spearShaftMat = new THREE.MeshStandardMaterial({ color: '#664328', roughness: 0.82 });
    spearHeadMat = new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: 0.18, metalness: 0.92 });
    const spShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 2.35, 7), spearShaftMat);
    spShaft.rotation.x = Math.PI / 2;
    spShaft.position.z = 0.62;
    spShaft.castShadow = true;
    const spCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.14, 7), swordGuardMat);
    spCollar.rotation.x = Math.PI / 2;
    spCollar.position.z = 1.72;
    const spHead = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.36, 4), spearHeadMat);
    spHead.rotation.x = Math.PI / 2;
    spHead.position.z = 1.96;
    halberdBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.38), spearHeadMat);
    halberdBlade.position.set(0.16, 0, 1.66);
    halberdBlade.visible = false;
    tridentProngs = new THREE.Group();
    for (const s of [-1, 1]) {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 4), spearHeadMat);
      prong.rotation.x = Math.PI / 2;
      prong.position.set(s * 0.15, 0, 1.92);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), swordGuardMat);
      arm.position.set(s * 0.08, 0, 1.74);
      tridentProngs.add(prong, arm);
    }
    tridentProngs.visible = false;
    spearPivot.add(spShaft, spCollar, spHead, halberdBlade, tridentProngs);
    armR.userData.elbow.add(spearPivot);

    // 2. Hip Scabbard + Visible Sheathed Hilt when unarmed or using bow
    const scabbardGroup = new THREE.Group();
    scabbardGroup.position.set(-hipW - 0.11, -0.12, -0.06);
    scabbardGroup.rotation.x = -0.58;
    const scab = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.92), pbr('#442e1f', 0.72));
    scab.castShadow = true;
    const scabTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.084, 0.08), brassM);
    scabTip.position.z = -0.45;
    scabbardGroup.add(scab, scabTip);
    sheathedSword = new THREE.Group();
    const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6), darkBeltM);
    sHilt.rotation.x = Math.PI / 2;
    sHilt.position.z = 0.56;
    const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.044), brassM);
    sGuard.position.z = 0.46;
    const sPom = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), brassM);
    sPom.position.z = 0.68;
    sheathedSword.add(sHilt, sGuard, sPom);
    scabbardGroup.add(sheathedSword);
    torso.add(scabbardGroup);

    // 3. Sculpted Medieval Recurve Longbow (held in LEFT hand when [Z] pressed!)
    // Oriented correctly: wooden bow belly IN FRONT (+Z toward target),
    // limbs curving back, and split V-bowstring on CHARACTER'S SIDE (-Z toward cheek)!
    bowPivot = new THREE.Group();
    bowPivot.position.set(0.02, -0.26, 0.04);
    bowPivot.rotation.set(Math.PI * 0.5, 0, 0);
    bowPivot.visible = false;

    bowStaveMat = new THREE.MeshStandardMaterial({ color: '#6e4829', roughness: 0.72, metalness: 0.06 });
    const bowRadius = 0.68;
    const bowArc = Math.PI * 0.68;
    const gripZ = 0.08; // Grip locked directly inside archer's front left hand!
    const restTipZ = gripZ - bowRadius * (1 - Math.cos(bowArc * 0.5)); // ≈ -0.27 (character side!)
    const restTipY = bowRadius * Math.sin(bowArc * 0.5); // ≈ +0.59

    // Flex pivot centered ON the grip so scaling bends limbs back WITHOUT sliding grip out of hand!
    bowFlexPivot = new THREE.Group();
    bowFlexPivot.position.set(0, 0, gripZ);
    const staveGeo = new THREE.TorusGeometry(bowRadius, 0.022, 7, 26, bowArc);
    bowStaveMesh = new THREE.Mesh(staveGeo, bowStaveMat);
    bowStaveMesh.rotation.order = 'XYZ';
    bowStaveMesh.rotation.z = -bowArc * 0.5;   // Center arc apex symmetrically at +X
    bowStaveMesh.rotation.y = -Math.PI * 0.5;  // Rotate +X -> +Z (bow belly faces FORWARD!)
    bowStaveMesh.position.z = -bowRadius;      // Shift center back so apex sits at flex pivot z=0 (grip!)
    bowStaveMesh.castShadow = true;
    bowFlexPivot.add(bowStaveMesh);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 8), darkBeltM);
    grip.position.set(0, 0, gripZ);
    // Brass limb tips sitting at exact stave ends on character side!
    bowTipTop = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), brassM);
    bowTipTop.position.set(0, restTipY, restTipZ);
    bowTipBot = bowTipTop.clone();
    bowTipBot.position.set(0, -restTipY, restTipZ);

    const stringMat = pbr('#ece4d0', 0.9);
    const halfStrGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 1.0, 4);
    bowStringTop = new THREE.Mesh(halfStrGeo, stringMat);
    bowStringBot = new THREE.Mesh(halfStrGeo, stringMat);
    bowStringTop.position.set(0, restTipY * 0.5, restTipZ);
    bowStringTop.scale.set(1, restTipY, 1);
    bowStringBot.position.set(0, -restTipY * 0.5, restTipZ);
    bowStringBot.scale.set(1, restTipY, 1);

    // Nocked arrow resting across grip: steel tip points FORWARD (+Z) past bow belly,
    // fletched tail sits right on bowstring on CHARACTER'S SIDE (-Z)!
    nockedArrow = new THREE.Group();
    const naShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.88, 5), pbr('#8c6642', 0.85));
    naShaft.rotation.x = Math.PI / 2;
    naShaft.position.z = 0.17;
    const naHead = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 4), steelM);
    naHead.rotation.x = Math.PI / 2;
    naHead.position.z = 0.63;
    const naFletch1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.006, 0.12), pbr('#efe6d2', 0.9));
    naFletch1.position.z = -0.21;
    const naFletch2 = naFletch1.clone();
    naFletch2.rotation.z = Math.PI / 2;
    nockedArrow.add(naShaft, naHead, naFletch1, naFletch2);
    bowPivot.add(bowFlexPivot, grip, bowTipTop, bowTipBot, bowStringTop, bowStringBot, nockedArrow);
    armL.userData.elbow.add(bowPivot);

    // 3b. Sculpted Medieval Heavy Crossbow / Arbalest (held in RIGHT hand when equipped & [Z]!)
    crossbowPivot = new THREE.Group();
    crossbowPivot.position.set(0, -0.26, 0.06);
    crossbowPivot.visible = false;
    xbStockMat = new THREE.MeshStandardMaterial({ color: '#694324', roughness: 0.76, metalness: 0.08 });
    xbProdMat = new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: 0.22, metalness: 0.9 });
    const xbStock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.86), xbStockMat);
    xbStock.position.z = 0.28;
    xbStock.castShadow = true;
    const xbProd = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.02, 6, 18, Math.PI * 0.72), xbProdMat);
    xbProd.rotation.order = 'XYZ';
    xbProd.rotation.x = Math.PI / 2;
    xbProd.rotation.z = -Math.PI * 0.36;
    xbProd.position.set(0, 0.03, 0.22);
    const xbStr = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.008, 0.01), pbr('#ece4d0', 0.9));
    xbStr.position.set(0, 0.04, 0.42);
    const xbStirrup = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 5, 10), xbProdMat);
    xbStirrup.rotation.x = Math.PI / 2;
    xbStirrup.position.set(0, 0, 0.74);
    xbBolt = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.48, 4), steelM);
    xbBolt.rotation.x = Math.PI / 2;
    xbBolt.position.set(0, 0.065, 0.56);
    crossbowPivot.add(xbStock, xbProd, xbStr, xbStirrup, xbBolt);
    armR.userData.elbow.add(crossbowPivot);

    // 4. Leather Arrow Quiver with 5 fletched arrows strapped at hip/back!
    quiverGroup = new THREE.Group();
    quiverGroup.position.set(0.18, 0.28, -0.28);
    quiverGroup.rotation.z = -0.34;
    const qBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.52, 8), leatherM);
    const qRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 5, 10), brassM);
    qRim.rotation.x = Math.PI / 2;
    qRim.position.y = 0.25;
    quiverGroup.add(qBody, qRim);
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2;
      const arr = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), pbr('#8c6642', 0.85));
      arr.position.set(Math.cos(ang) * 0.032, 0.31, Math.sin(ang) * 0.032);
      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.08, 0.006), pbr('#efe6d2', 0.9));
      fletch.position.y = 0.08;
      arr.add(fletch);
      quiverGroup.add(arr);
    }
    torso.add(quiverGroup);
  }

  let lanternLight = null;
  if (hasLantern) {
    lanternLight = new THREE.PointLight('#ffbd63', 0, 14, 1.5);
    lanternLight.position.set(0.36, 0.9, 0.45);
    root.add(lanternLight);
  }

  let phase = Math.random() * 10;
  let attackT = 0;
  let attackType = 0;
  let lookTargetYaw = 0;
  let lookTargetPitch = 0;
  let curLookYaw = 0;
  let curLookPitch = 0;
  let hasLookTarget = false;
  const elbowL = armL.userData.elbow;
  const elbowR = armR.userData.elbow;
  const hairTailPivot = head.userData.hairTailPivot || null;

  return {
    root,
    parts: {
      torso, head, armL, armR, elbowL, elbowR,
      legL, legR, kneeL, kneeR, ankleL, ankleR,
      hemPivot, apronPivot, scarfPivot, hairTailPivot,
      weaponPivot, spearPivot, sheathedSword, bowPivot, crossbowPivot, quiverGroup, bladeMat, lanternLight
    },
    setWeaponConfigs({ melee = null, ranged = null } = {}) {
      if (melee) {
        if (melee.kind === 'sword' && bladeMat && swordBladeMesh) {
          bladeMat.color.set(melee.bladeColor || '#d0dce4');
          bladeMat.emissive.set(melee.glowColor || '#000000');
          bladeMat.emissiveIntensity = melee.glowColor ? 1.1 : 0.0;
          if (swordGuardMat) swordGuardMat.color.set(melee.accentColor || '#c4a24d');
          const blLen = melee.bladeLen || 1.06;
          const blW = melee.bladeW || 0.058;
          swordBladeMesh.scale.set(blW / 0.058, 1.0, blLen / 1.06);
          swordBladeMesh.position.z = 0.14 + blLen * 0.5;
          if (swordFullerMesh) swordFullerMesh.scale.set(1.0, 1.0, (blLen * 0.8) / 0.86);
        } else if (melee.kind === 'spear' && spearHeadMat && spearShaftMat) {
          spearShaftMat.color.set(melee.shaftColor || '#664328');
          spearHeadMat.color.set(melee.bladeColor || '#cfd8de');
          spearHeadMat.emissive.set(melee.glowColor || '#000000');
          spearHeadMat.emissiveIntensity = melee.glowColor ? 1.15 : 0.0;
          if (swordGuardMat) swordGuardMat.color.set(melee.accentColor || '#b3904c');
          if (halberdBlade) halberdBlade.visible = melee.style === 'halberd';
          if (tridentProngs) tridentProngs.visible = melee.style === 'trident';
        }
      }
      if (ranged) {
        if (ranged.kind === 'bow' && bowStaveMat) {
          bowStaveMat.color.set(ranged.woodColor || '#6e4829');
          bowStaveMat.emissive.set(ranged.glowColor || '#000000');
          bowStaveMat.emissiveIntensity = ranged.glowColor ? 0.48 : 0.0;
        } else if (ranged.kind === 'crossbow' && xbStockMat && xbProdMat) {
          xbStockMat.color.set(ranged.woodColor || '#694324');
          xbProdMat.color.set(ranged.accentColor || '#cfd8de');
          xbProdMat.emissive.set(ranged.glowColor || '#000000');
          xbProdMat.emissiveIntensity = ranged.glowColor ? 0.72 : 0.0;
        }
      }
    },
    setWeaponMode(mode = 'none') {
      weaponMode = mode;
      if (mode !== 'bow') {
        bowDrawTarget = 0;
        bowDrawCur = 0;
        bowShotT = 0;
        bowTwangT = 0;
      }
      if (mode !== 'crossbow') xbShotT = 0;
      if (weaponPivot) weaponPivot.visible = mode === 'sword';
      if (spearPivot) spearPivot.visible = mode === 'spear';
      if (sheathedSword) sheathedSword.visible = mode !== 'sword' && mode !== 'spear';
      if (bowPivot) bowPivot.visible = mode === 'bow';
      if (crossbowPivot) crossbowPivot.visible = mode === 'crossbow';
    },
    triggerCrossbowShot() {
      xbShotT = 1.0;
    },
    setBowDraw(charge = 0) {
      bowDrawTarget = Math.max(0, Math.min(1, charge));
    },
    triggerBowShot(power = 1.0) {
      bowShotPower = Math.max(0.35, Math.min(1, power));
      bowShotT = 1.0;
      bowTwangT = 1.0;
      bowDrawTarget = 0;
    },
    setLookTarget(yawOffset = 0, pitchOffset = 0, active = true) {
      hasLookTarget = active;
      lookTargetYaw = Math.max(-0.92, Math.min(0.92, yawOffset));
      lookTargetPitch = Math.max(-0.75, Math.min(0.48, pitchOffset));
    },
    triggerAttack(comboIdx = 0) {
      attackType = comboIdx;
      attackT = 1.0;
    },
    setWeaponTempered(tempered) {
      if (!bladeMat) return;
      if (tempered) {
        bladeMat.color.set('#7ef4ff');
        bladeMat.emissive.set('#1ea8cc');
        bladeMat.emissiveIntensity = 1.05;
      }
    },
    animate(state, speed, dt, time) {
      const atkRate = attackType === 2 ? 2.65 : attackType === 3 ? 2.2 : 3.4;
      if (attackT > 0) attackT = Math.max(0, attackT - dt * atkRate);
      const dampK = 1 - Math.exp(-12 * Math.min(dt, 0.05));
      const lerpTo = (cur, target) => cur + (target - cur) * dampK;

      if (state === 'jump') {
        // Athletic mid-air leap: leading knee tucked forward, trailing leg bent back!
        legL.rotation.x = lerpTo(legL.rotation.x, -0.58);
        kneeL.rotation.x = lerpTo(kneeL.rotation.x, 0.92);
        ankleL.rotation.x = lerpTo(ankleL.rotation.x, 0.25);

        legR.rotation.x = lerpTo(legR.rotation.x, 0.34);
        kneeR.rotation.x = lerpTo(kneeR.rotation.x, 0.56);
        ankleR.rotation.x = lerpTo(ankleR.rotation.x, 0.32);

        armL.rotation.x = lerpTo(armL.rotation.x, -0.56);
        armR.rotation.x = lerpTo(armR.rotation.x, -0.44);
        elbowL.rotation.x = lerpTo(elbowL.rotation.x, -0.52);
        elbowR.rotation.x = lerpTo(elbowR.rotation.x, -0.42);
        armL.rotation.z = lerpTo(armL.rotation.z, 0.14);
        armR.rotation.z = lerpTo(armR.rotation.z, -0.14);

        hemPivot.rotation.x = lerpTo(hemPivot.rotation.x, 0.28);
        if (apronPivot) apronPivot.rotation.x = lerpTo(apronPivot.rotation.x, -0.22);
        if (scarfPivot) scarfPivot.rotation.x = lerpTo(scarfPivot.rotation.x, 0.65);
        if (hairTailPivot) hairTailPivot.rotation.x = lerpTo(hairTailPivot.rotation.x, 0.6);
      } else if (state === 'talk') {
        legL.rotation.x *= 0.85; legR.rotation.x *= 0.85;
        kneeL.rotation.x = lerpTo(kneeL.rotation.x, 0.04);
        kneeR.rotation.x = lerpTo(kneeR.rotation.x, 0.04);
        ankleL.rotation.x = lerpTo(ankleL.rotation.x, -0.02);
        ankleR.rotation.x = lerpTo(ankleR.rotation.x, -0.02);

        const speedMul = talkProfile === 'elder' ? 1.8 : talkProfile === 'smith' ? 2.8 : 2.5;
        const beat = time * speedMul + phase;
        head.rotation.x = Math.sin(beat * 1.4) * 0.08 + 0.03;
        head.rotation.y = Math.sin(beat * 0.72) * 0.14;
        head.rotation.z = Math.cos(beat * 0.95) * 0.055;
        torso.position.y = 0.92 + Math.sin(beat * 1.1) * 0.022;
        torso.rotation.y = Math.sin(beat * 0.55) * 0.08;
        torso.rotation.x = Math.sin(beat * 0.9) * 0.03;
        torso.rotation.z = lerpTo(torso.rotation.z, Math.sin(beat * 0.45) * 0.02);

        if (talkProfile === 'elder') {
          armR.rotation.x = -0.48 + Math.sin(beat * 1.2) * 0.2;
          elbowR.rotation.x = -0.82 + Math.sin(beat * 1.4) * 0.18;
          armR.rotation.z = -0.18 + Math.cos(beat * 0.8) * 0.08;
          armL.rotation.x = -0.18; elbowL.rotation.x = -0.42;
        } else if (talkProfile === 'guard') {
          armR.rotation.x = -0.32 + Math.sin(beat * 1.1) * 0.16;
          elbowR.rotation.x = -0.65;
          armL.rotation.x = -0.18; elbowL.rotation.x = -0.35;
        } else if (talkProfile === 'smith') {
          armR.rotation.x = -0.58 + Math.sin(beat * 1.6) * 0.28;
          elbowR.rotation.x = -0.85 + Math.cos(beat * 1.5) * 0.25;
          armL.rotation.x = -0.38 + Math.cos(beat * 1.3) * 0.22;
          elbowL.rotation.x = -0.72;
        } else {
          armR.rotation.x = -0.44 + Math.sin(beat * 1.3) * 0.24;
          elbowR.rotation.x = -0.82 + Math.sin(beat * 1.5) * 0.22;
          armL.rotation.x = -0.36 + Math.cos(beat * 1.1) * 0.2;
          elbowL.rotation.x = -0.74 + Math.cos(beat * 1.2) * 0.18;
        }

        // Gentle breeze on clothing while standing & chatting
        hemPivot.rotation.x = lerpTo(hemPivot.rotation.x, 0.03 + Math.sin(time * 1.9 + phase) * 0.025);
        hemPivot.rotation.z = lerpTo(hemPivot.rotation.z, Math.cos(beat * 0.6) * 0.025);
        if (apronPivot) apronPivot.rotation.x = lerpTo(apronPivot.rotation.x, -0.02 + Math.sin(time * 1.7 + phase) * 0.02);
        if (scarfPivot) scarfPivot.rotation.x = lerpTo(scarfPivot.rotation.x, 0.12 + Math.sin(time * 2.2 + phase) * 0.05);
        if (hairTailPivot) hairTailPivot.rotation.x = lerpTo(hairTailPivot.rotation.x, 0.22 + Math.sin(time * 2.0 + phase) * 0.04);
      } else if (speed > 0.35) {
        // --- BIOMECHANICAL ARTICULATED WALK / JOG / SPRINT CYCLE ---
        const speedNorm = Math.min(1.0, speed / 11.5);
        const sprintT = Math.max(0, Math.min(1, (speed - 5.2) / 6.5));
        phase += dt * (3.8 + speed * 0.86);

        const sL = Math.sin(phase);
        const cL = Math.cos(phase);
        const sR = -sL;
        const cR = -cL;

        // Hip stride (negative rotation.x swings thigh FORWARD!)
        const hipAmp = 0.44 + speedNorm * 0.42;
        const hipBias = -0.06 * sprintT; // slight athletic forward drive
        const hipLX = sL * hipAmp + hipBias;
        const hipRX = sR * hipAmp + hipBias;
        legL.rotation.x = lerpTo(legL.rotation.x, hipLX);
        legR.rotation.x = lerpTo(legR.rotation.x, hipRX);

        // Realistic Knee flexion (positive rotation.x bends shin BACKWARD!)
        // Big bend during forward swing/lift (-cos > 0), soft cushioned absorb bend on stance plant!
        const liftL = Math.pow(Math.max(0, -cL), 1.15);
        const liftR = Math.pow(Math.max(0, -cR), 1.15);
        const absorbL = Math.max(0, sL) * 0.18;
        const absorbR = Math.max(0, sR) * 0.18;
        const kneeAmp = 0.56 + speedNorm * 0.52;
        kneeL.rotation.x = lerpTo(kneeL.rotation.x, 0.06 + liftL * kneeAmp + absorbL);
        kneeR.rotation.x = lerpTo(kneeR.rotation.x, 0.06 + liftR * kneeAmp + absorbR);

        // Realistic Ankle flexion: heel-strike lift (-0.18) on forward leg, toe push-off (+0.32) on rear leg
        ankleL.rotation.x = lerpTo(ankleL.rotation.x, sL > 0 ? sL * (0.28 + sprintT * 0.14) : sL * 0.18);
        ankleR.rotation.x = lerpTo(ankleR.rotation.x, sR > 0 ? sR * (0.28 + sprintT * 0.14) : sR * 0.18);

        // Counter-swinging arms with dynamic elbow pump (skip when aiming bow/crossbow!)
        if (weaponMode !== 'bow' && weaponMode !== 'crossbow') {
          const armAmp = 0.40 + speedNorm * 0.45;
          const elbowBase = -0.32 - sprintT * 0.62;
          armL.rotation.x = lerpTo(armL.rotation.x, -sL * armAmp);
          elbowL.rotation.x = lerpTo(elbowL.rotation.x, elbowBase - Math.max(0, -armL.rotation.x) * 0.42);
          if (attackT <= 0) {
            armR.rotation.x = lerpTo(armR.rotation.x, -sR * armAmp);
            elbowR.rotation.x = lerpTo(elbowR.rotation.x, elbowBase - Math.max(0, -armR.rotation.x) * 0.42);
          }
          armL.rotation.z = lerpTo(armL.rotation.z, 0.08 + sprintT * 0.05);
          armR.rotation.z = lerpTo(armR.rotation.z, -0.08 - sprintT * 0.05);
        }

        // Natural torso double-bounce, hip sway, shoulder counter-twist & forward lean!
        const bobAmp = 0.036 + speedNorm * 0.042;
        torso.position.y = 0.905 + Math.abs(cL) * bobAmp - sprintT * 0.025;
        torso.rotation.x = lerpTo(torso.rotation.x, 0.045 + sprintT * 0.12);
        torso.rotation.y = lerpTo(torso.rotation.y, sL * (0.08 + sprintT * 0.07));
        torso.rotation.z = lerpTo(torso.rotation.z, -sL * (0.032 + speedNorm * 0.022));

        // Stabilized head counters torso twist slightly so eyes stay locked ahead
        head.rotation.y = lerpTo(head.rotation.y, -torso.rotation.y * 0.72);
        head.rotation.x = lerpTo(head.rotation.x, -torso.rotation.x * 0.45);
        head.rotation.z = lerpTo(head.rotation.z, -torso.rotation.z * 0.55);

        // DYNAMIC CLOTHING SECONDARY MOTION (tunics, skirts, aprons, scarf & braids!)
        const forwardKick = Math.max(0, Math.max(-legL.rotation.x, -legR.rotation.x));
        hemPivot.rotation.x = lerpTo(hemPivot.rotation.x, 0.05 + speedNorm * 0.18 + Math.sin(phase * 2 - 0.5) * (0.035 + speedNorm * 0.04));
        hemPivot.rotation.z = lerpTo(hemPivot.rotation.z, -sL * (0.035 + speedNorm * 0.045));
        if (apronPivot) {
          apronPivot.rotation.x = lerpTo(apronPivot.rotation.x, -forwardKick * 0.58 - 0.02);
          apronPivot.rotation.z = lerpTo(apronPivot.rotation.z, sL * (0.03 + speedNorm * 0.04));
        }
        if (scarfPivot) {
          scarfPivot.rotation.x = lerpTo(scarfPivot.rotation.x, 0.18 + speedNorm * 0.78 + Math.sin(phase * 2 - 0.6) * (0.06 + speedNorm * 0.08));
          scarfPivot.rotation.z = lerpTo(scarfPivot.rotation.z, sL * (0.06 + speedNorm * 0.08));
        }
        if (hairTailPivot) {
          hairTailPivot.rotation.x = lerpTo(hairTailPivot.rotation.x, 0.22 + speedNorm * 0.48 + Math.sin(phase * 2 - 0.7) * 0.08);
          hairTailPivot.rotation.z = lerpTo(hairTailPivot.rotation.z, sL * (0.05 + speedNorm * 0.06));
        }
      } else {
        // Relaxed grounded idle stance with soft knees & gentle breeze in garments
        legL.rotation.x *= 0.84; legR.rotation.x *= 0.84;
        kneeL.rotation.x = lerpTo(kneeL.rotation.x, 0.035);
        kneeR.rotation.x = lerpTo(kneeR.rotation.x, 0.035);
        ankleL.rotation.x = lerpTo(ankleL.rotation.x, -0.02);
        ankleR.rotation.x = lerpTo(ankleR.rotation.x, -0.02);

        if (weaponMode !== 'bow' && weaponMode !== 'crossbow') {
          armL.rotation.x *= 0.84; elbowL.rotation.x = lerpTo(elbowL.rotation.x, -0.2);
          if (attackT <= 0) {
            armR.rotation.x *= 0.84; elbowR.rotation.x = lerpTo(elbowR.rotation.x, -0.2);
          }
          armL.rotation.z = lerpTo(armL.rotation.z, 0.065);
          armR.rotation.z = lerpTo(armR.rotation.z, -0.065);
        }
        head.rotation.x = Math.sin(time * 1.4 + phase) * 0.025;
        head.rotation.y *= 0.88; head.rotation.z *= 0.88;
        torso.position.y = 0.92 + Math.sin(time * 2.1 + phase) * 0.014;
        torso.rotation.x *= 0.85;
        torso.rotation.z *= 0.85;

        const breeze = Math.sin(time * 1.7 + phase);
        hemPivot.rotation.x = lerpTo(hemPivot.rotation.x, 0.02 + breeze * 0.022);
        hemPivot.rotation.z = lerpTo(hemPivot.rotation.z, Math.cos(time * 1.2 + phase) * 0.018);
        if (apronPivot) {
          apronPivot.rotation.x = lerpTo(apronPivot.rotation.x, -0.015 + breeze * 0.018);
          apronPivot.rotation.z *= 0.88;
        }
        if (scarfPivot) {
          scarfPivot.rotation.x = lerpTo(scarfPivot.rotation.x, 0.1 + breeze * 0.06);
          scarfPivot.rotation.z = lerpTo(scarfPivot.rotation.z, Math.cos(time * 1.5 + phase) * 0.04);
        }
        if (hairTailPivot) {
          hairTailPivot.rotation.x = lerpTo(hairTailPivot.rotation.x, 0.2 + breeze * 0.045);
          hairTailPivot.rotation.z *= 0.88;
        }
      }

      if (bowShotT > 0) bowShotT = Math.max(0, bowShotT - dt * 3.1);
      if (bowTwangT > 0) bowTwangT = Math.max(0, bowTwangT - dt * 2.9);
      if (xbShotT > 0) xbShotT = Math.max(0, xbShotT - dt * 4.2);
      const drawLerp = 1 - Math.exp(-(bowDrawTarget > bowDrawCur ? 11.5 : 22.0) * Math.min(dt, 0.05));
      bowDrawCur += (bowDrawTarget - bowDrawCur) * drawLerp;

      if (weaponMode === 'crossbow' && attackT <= 0 && state !== 'talk') {
        // Two-handed steady leveled crossbow stance + crisp kickback recoil on fire!
        const rec = xbShotT * xbShotT;
        armR.rotation.x = lerpTo(armR.rotation.x, -1.48 - rec * 0.24);
        armR.rotation.z = lerpTo(armR.rotation.z, -0.08);
        elbowR.rotation.x = lerpTo(elbowR.rotation.x, -0.08 + rec * 0.16);
        armL.rotation.x = lerpTo(armL.rotation.x, -1.28 - rec * 0.12);
        armL.rotation.z = lerpTo(armL.rotation.z, 0.34);
        elbowL.rotation.x = lerpTo(elbowL.rotation.x, -0.58);
        if (xbBolt) xbBolt.visible = xbShotT < 0.6;
      } else if (weaponMode === 'bow' && attackT <= 0 && state !== 'talk') {
        // Full medieval archer form: sideways shoulder stance, steady bow arm, string pulled to cheek,
        // limb flex under draw tension, micro-tremor at full draw & crisp snap-recoil + twang on release!
        const recoil = bowShotT > 0 ? Math.pow(bowShotT, 1.55) * bowShotPower : 0;
        const twang = bowTwangT > 0 ? Math.sin(bowTwangT * 38) * bowTwangT * 0.065 * bowShotPower : 0;
        const pull = Math.max(0, Math.min(1, bowDrawCur));
        const holdShake = pull > 0.85 ? Math.sin(time * 42) * 0.008 : 0;

        // Slight sideways torso twist into draw line
        const aimTwist = -0.34 * pull - 0.14;
        torso.rotation.y = lerpTo(torso.rotation.y, aimTwist);
        torso.rotation.x = lerpTo(torso.rotation.x, 0.03 - recoil * 0.07);

        // Left arm extended straight toward target (subtle kick upward on shot release)
        armL.rotation.x = lerpTo(armL.rotation.x, -1.52 - recoil * 0.12 + holdShake);
        armL.rotation.z = lerpTo(armL.rotation.z, 0.06 + pull * 0.08);
        armL.rotation.y = lerpTo(armL.rotation.y, -aimTwist * 0.55);
        elbowL.rotation.x = lerpTo(elbowL.rotation.x, -0.04);

        // Right arm reaches forward to grip arrow nock, draws elbow sharply past cheek on hold, snaps back on release!
        armR.rotation.x = lerpTo(armR.rotation.x, -1.42 + pull * 0.34 + recoil * 0.28 + holdShake);
        armR.rotation.z = lerpTo(armR.rotation.z, -0.14 - pull * 0.24 - recoil * 0.18);
        armR.rotation.y = lerpTo(armR.rotation.y, -pull * 0.28 + recoil * 0.24);
        elbowR.rotation.x = lerpTo(elbowR.rotation.x, -0.62 - pull * 1.18 - recoil * 0.32);

        // Physically flex bow limbs around the hand grip & bend split bowstring backward toward cheek!
        const gripZ = 0.08;
        const baseSpanZ = 0.35; // 0.08 - (-0.27) = 0.35m from grip back to tips
        const baseTipY = 0.59;
        const limbScaleY = 1.0 - pull * 0.085;
        const limbScaleZ = 1.0 + pull * 0.28;
        const tipZ = gripZ - baseSpanZ * limbScaleZ;
        const tipY = baseTipY * limbScaleY;
        const nockZ = -0.27 - pull * 0.36 + twang;
        if (bowFlexPivot) {
          bowFlexPivot.scale.set(1.0, limbScaleY, limbScaleZ);
        }
        if (bowTipTop && bowTipBot) {
          bowTipTop.position.set(0, tipY, tipZ);
          bowTipBot.position.set(0, -tipY, tipZ);
        }
        if (bowStringTop && bowStringBot) {
          const dz = nockZ - tipZ;
          const dyTop = -tipY;
          const segLen = Math.hypot(tipY, dz);
          const angle = Math.atan2(dz, -dyTop);
          bowStringTop.position.set(0, tipY * 0.5, (tipZ + nockZ) * 0.5);
          bowStringTop.scale.set(1, segLen, 1);
          bowStringTop.rotation.x = -angle;
          bowStringBot.position.set(0, -tipY * 0.5, (tipZ + nockZ) * 0.5);
          bowStringBot.scale.set(1, segLen, 1);
          bowStringBot.rotation.x = angle;
        }
        if (nockedArrow) {
          nockedArrow.visible = bowShotT < 0.72;
          nockedArrow.position.z = -pull * 0.36;
        }
      } else {
        armL.rotation.y = lerpTo(armL.rotation.y, 0);
      }

      if (attackT > 0) {
        const u = 1 - attackT;
        const follow = Math.sin(u * Math.PI);
        if (attackType === 0) {
          const sweep = u < 0.25 ? -0.9 * (u / 0.25) : -0.9 + ((u - 0.25) / 0.75) * 2.35;
          torso.rotation.y = -sweep * 0.42; torso.rotation.x = 0.12 * follow;
          armR.rotation.x = -1.25 + follow * 0.25; armR.rotation.y = sweep * 0.92; armR.rotation.z = -0.35;
          elbowR.rotation.x = -0.25 + (1 - follow) * 0.15;
          armL.rotation.x = -0.35; elbowL.rotation.x = -0.65;
        } else if (attackType === 1) {
          const sweep = u < 0.2 ? 1.1 : 1.1 - ((u - 0.2) / 0.8) * 2.45;
          torso.rotation.y = -sweep * 0.46;
          armR.rotation.x = -0.75 - u * 0.95; armR.rotation.y = sweep * 0.95; armR.rotation.z = 0.45;
          elbowR.rotation.x = -0.3;
        } else if (attackType === 2) {
          const slam = u < 0.35 ? -2.65 * (u / 0.35) : -2.65 + ((u - 0.35) / 0.65) * 3.05;
          torso.rotation.x = u < 0.35 ? -0.18 : 0.32 * follow; torso.rotation.y = 0.15;
          armR.rotation.x = slam; armR.rotation.y = 0; armR.rotation.z = -0.12;
          elbowR.rotation.x = u < 0.35 ? -0.55 : -0.12;
          armL.rotation.x = slam * 0.72; elbowL.rotation.x = -0.35;
        } else if (attackType === 3) {
          torso.rotation.y = u * Math.PI * 2.25; torso.rotation.x = 0.14;
          armR.rotation.x = -1.42; armR.rotation.z = -0.88; armR.rotation.y = 0;
          elbowR.rotation.x = -0.15;
        } else if (attackType === 4) {
          // Crisp forward Spear / Halberd / Trident lunge thrust!
          const lunge = Math.sin(u * Math.PI);
          torso.rotation.y = -0.35 * lunge;
          torso.rotation.x = 0.18 * lunge;
          armR.rotation.x = -1.52;
          armR.rotation.y = -0.14;
          armR.rotation.z = -0.05;
          elbowR.rotation.x = -0.15 + lunge * 0.15;
          armL.rotation.x = -0.95 * lunge;
          elbowL.rotation.x = -0.65;
        }
      } else if (state !== 'talk') {
        armR.rotation.y *= 0.82; torso.rotation.y *= 0.82;
      }

      // Smooth face/head tracking layered on top of walk, idle, jump, or talk!
      const lk = 1 - Math.exp(-9.5 * Math.min(dt, 0.05));
      if (hasLookTarget && attackT <= 0) {
        curLookYaw += (lookTargetYaw - curLookYaw) * lk;
        curLookPitch += (lookTargetPitch - curLookPitch) * lk;
        if (state === 'talk') {
          head.rotation.y += curLookYaw * 0.65;
          head.rotation.x += curLookPitch * 0.65;
        } else {
          head.rotation.y = curLookYaw - torso.rotation.y * 0.55;
          head.rotation.x = curLookPitch - torso.rotation.x * 0.35;
        }
      } else {
        curLookYaw += (0 - curLookYaw) * lk;
        curLookPitch += (0 - curLookPitch) * lk;
      }
    }
  };
}

// Register Main Player Character + all 8 exact turnaround NPCs into AssetRegistry!
export function registerTurnaroundCharacters(registry) {
  // Main Player Character (Main_charecter.jpg)
  registry.registerFactory('player', () =>
    buildDetailedCharacter({
      skin: '#c99f7d',
      hair: '#3b291b',
      beard: '#3b291b',
      stubble: true,
      hairStyle: 'swept',
      shirtColor: '#445e47',
      scarfColor: '#3f5440',
      leatherArmor: true,
      pauldrons: true,
      bracerColor: '#5b402c',
      gloveColor: '#4a3525',
      pantsColor: '#4d3c2d',
      bootColor: '#5a422d',
      backpack: true,
      thighStrap: true,
      kneePads: true,
      swordHand: true,
      hasLantern: true,
      scale: 1.0
    })
  );

  // Main Player Character — Female Ranger Variant (selectable on Main Menu!)
  registry.registerFactory('player_female', () =>
    buildDetailedCharacter({
      female: true,
      skin: '#d9b495',
      hair: '#43291b',
      hairStyle: 'braid',
      shirtColor: '#3a5d48',
      scarfColor: '#8c3f34',
      tunicLowerColor: '#334d3d',
      leatherArmor: true,
      pauldrons: true,
      bracerColor: '#5b3f2b',
      gloveColor: '#4a3424',
      pantsColor: '#3f3229',
      bootColor: '#553c28',
      backpack: true,
      thighStrap: true,
      kneePads: true,
      swordHand: true,
      hasLantern: true,
      scale: 0.96
    })
  );

  // 4 NEW NPC CHARACTERS for the new distinct Greenhollow houses!
  registry.registerFactory('npc_scholar', () =>
    buildDetailedCharacter({
      female: true,
      skin: '#d7b398',
      hair: '#2b2434',
      hairStyle: 'ponytail',
      shirtColor: '#2f4568',
      tunicLowerColor: '#243554',
      vestColor: '#6d5730',
      skirt: true,
      skirtColor: '#243554',
      scarfColor: '#d0b06a',
      bootColor: '#473222',
      satchel: true,
      staffBack: true,
      talkProfile: 'elder',
      scale: 0.96
    })
  );

  registry.registerFactory('npc_tailor', () =>
    buildDetailedCharacter({
      build: 0.97,
      age: 1,
      skin: '#cfa482',
      hair: '#4f3622',
      beard: '#4f3622',
      stubble: true,
      hairStyle: 'swept',
      shirtColor: '#cfc5b4',
      vestColor: '#7a2f34',
      tunicLowerColor: '#68272c',
      scarfColor: '#d4b36a',
      pantsColor: '#463f39',
      bootColor: '#4f3928',
      keyRing: true,
      talkProfile: 'warm',
      scale: 1.0
    })
  );

  registry.registerFactory('npc_weaver_lady', () =>
    buildDetailedCharacter({
      female: true,
      skin: '#d8b497',
      hair: '#6e4628',
      hairStyle: 'bun',
      hat: 'kerchief',
      shirtColor: '#d8cfc0',
      vestColor: '#2f6a64',
      skirt: true,
      skirtColor: '#3d544d',
      apron: 'waist_cream',
      apronColor: '#c9bfab',
      bootColor: '#4f3b2c',
      satchel: true,
      talkProfile: 'warm',
      scale: 0.96
    })
  );

  registry.registerFactory('npc_bard', () =>
    buildDetailedCharacter({
      build: 0.98,
      skin: '#d0a583',
      hair: '#5c3c22',
      hairStyle: 'tied_back',
      shirtColor: '#c8b89b',
      vestColor: '#5c3266',
      scarfColor: '#c9933c',
      pantsColor: '#3c322c',
      bootColor: '#573c28',
      satchel: true,
      talkProfile: 'warm',
      scale: 1.0
    })
  );

  // NPC 01 — Blacksmith Torin Ironbrook (NPC_01_Blacksmith.jpg)
  registry.registerFactory('npc_blacksmith', () =>
    buildDetailedCharacter({
      build: 1.15,
      age: 1,
      skin: '#c49674',
      hair: '#5a483a',
      beard: '#584e44',
      beardMesh: 'full',
      hairStyle: 'swept',
      shirtColor: '#c2b6a1',
      apron: 'smith',
      apronColor: '#523b2b',
      bracerColor: '#4f3827',
      pantsColor: '#7b6c57',
      bootColor: '#4e3c2d',
      smithTools: true,
      talkProfile: 'smith',
      scale: 1.05
    })
  );

  // NPC 02 — Merchant Gareth (NPC_02_Merchant.jpg)
  registry.registerFactory('npc_merchant', () =>
    buildDetailedCharacter({
      build: 1.03,
      age: 1,
      skin: '#caa07e',
      hair: '#5b432e',
      beard: '#5b432e',
      stubble: true,
      hairStyle: 'tied_back',
      shirtColor: '#cfc5b2',
      tunicLowerColor: '#b28f44',
      vestColor: '#4f6346',
      pantsColor: '#7a4932',
      bootColor: '#5b4230',
      satchel: true,
      keyRing: true,
      talkProfile: 'warm',
      scale: 1.0
    })
  );

  // NPC 03 — Healer Lyra Mossleaf (NPC_03_Healer.jpg)
  registry.registerFactory('npc_healer', () =>
    buildDetailedCharacter({
      female: true,
      skin: '#d9b597',
      hair: '#5c4430',
      hairStyle: 'bun',
      shirtColor: '#607550',
      tunicLowerColor: '#607550',
      apron: 'healer',
      apronColor: '#6d7252',
      pantsColor: '#6f6550',
      bootColor: '#5b4230',
      healerProps: true,
      talkProfile: 'warm',
      scale: 0.96
    })
  );

  // NPC 04 — Guard Aldric (NPC_04_Guard.jpg)
  registry.registerFactory('npc_guard', () =>
    buildDetailedCharacter({
      build: 1.1,
      age: 1,
      skin: '#c49674',
      hair: '#3e3024',
      stubble: true,
      hat: 'helmet',
      shirtColor: '#536148',
      tunicLowerColor: '#536148',
      quilted: true,
      leatherArmor: true,
      pauldrons: true,
      bracerColor: '#5c402c',
      pantsColor: '#6f614c',
      bootColor: '#59412e',
      swordHip: true,
      keyRing: true,
      talkProfile: 'guard',
      scale: 1.04
    })
  );

  // NPC 05 — Farmer Bram Goldenacre (NPC_05_Farmer.jpg)
  registry.registerFactory('npc_farmer', () =>
    buildDetailedCharacter({
      build: 0.98,
      age: 2,
      skin: '#bd9271',
      hair: '#69635a',
      beard: '#69635a',
      beardMesh: 'full',
      hat: 'straw',
      shirtColor: '#bdb4a1',
      vestColor: '#634c38',
      pantsColor: '#6c5942',
      bootColor: '#554230',
      farmerProps: true,
      talkProfile: 'warm',
      scale: 1.0
    })
  );

  // NPC 06 — Tavern Keeper Mira Hearthkeep (NPC_06_TavernKeeper.jpg)
  registry.registerFactory('npc_tavern_keeper', () =>
    buildDetailedCharacter({
      female: true,
      age: 1,
      skin: '#d6b193',
      hair: '#594230',
      hairStyle: 'bun',
      shirtColor: '#ccc3b0',
      vestColor: '#5a583a',
      skirt: true,
      skirtColor: '#5a583a',
      apron: 'waist_cream',
      apronColor: '#bfb5a1',
      bootColor: '#4f3b2c',
      keyRing: true,
      talkProfile: 'warm',
      scale: 0.97
    })
  );

  // NPC 07 — Elder Rowan (NPC_07_Elder.jpg)
  registry.registerFactory('npc_elder', () =>
    buildDetailedCharacter({
      build: 0.94,
      age: 2,
      skin: '#c49d80',
      hair: '#9d9d98',
      beard: '#8b8880',
      beardMesh: 'long',
      hairStyle: 'ponytail',
      shirtColor: '#bab29e',
      vestColor: '#514a3e',
      tunicLowerColor: '#514a3e',
      pantsColor: '#645440',
      bootColor: '#5a4532',
      legWraps: true,
      staffBack: true,
      talkProfile: 'elder',
      scale: 0.98
    })
  );

  // NPC 08 — Cook Hannah (NPC_08_Cook.jpg)
  registry.registerFactory('npc_cook', () =>
    buildDetailedCharacter({
      female: true,
      skin: '#d9b597',
      hair: '#4a3425',
      hairStyle: 'braid',
      hat: 'kerchief',
      shirtColor: '#c2b9a4',
      vestColor: '#74785a',
      skirt: true,
      skirtColor: '#74785a',
      apron: 'cook_full',
      apronColor: '#c2b8a3',
      bootColor: '#554030',
      cookProps: true,
      talkProfile: 'warm',
      scale: 0.95
    })
  );

  // 8 UNIQUE Townsfolk Models (eliminates all duplicate twin clones in Greenhollow!)
  registry.registerFactory('npc_woodcutter', () =>
    buildDetailedCharacter({
      build: 1.12, age: 1, skin: '#c49876', hair: '#4a2f1d', beard: '#4a2f1d', stubble: true,
      hairStyle: 'swept', shirtColor: '#7a3b2e', vestColor: '#4a3d2f', pantsColor: '#3e3a32', bootColor: '#4c3525',
      smithTools: true, talkProfile: 'smith', scale: 1.04
    })
  );
  registry.registerFactory('npc_weaver_f', () =>
    buildDetailedCharacter({
      female: true, skin: '#dcb89c', hair: '#7a4b2a', hairStyle: 'braid',
      shirtColor: '#dad2c2', vestColor: '#345873', skirt: true, skirtColor: '#46586b',
      apron: 'waist_cream', apronColor: '#cbc0ac', bootColor: '#4e3929', talkProfile: 'warm', scale: 0.95
    })
  );
  registry.registerFactory('npc_courier', () =>
    buildDetailedCharacter({
      build: 0.96, skin: '#cfa482', hair: '#382a1e', hairStyle: 'tied_back',
      shirtColor: '#4f684c', scarfColor: '#c99838', pantsColor: '#4d3f32', bootColor: '#4d3726',
      backpack: true, satchel: true, talkProfile: 'warm', scale: 0.99
    })
  );
  registry.registerFactory('npc_herbalist', () =>
    buildDetailedCharacter({
      female: true, skin: '#d8b496', hair: '#3a2b24', hairStyle: 'ponytail',
      shirtColor: '#4d6c4d', vestColor: '#6d5836', skirt: true, skirtColor: '#3f563e',
      healerProps: true, bootColor: '#523b28', talkProfile: 'warm', scale: 0.96
    })
  );
  registry.registerFactory('npc_watchman', () =>
    buildDetailedCharacter({
      build: 1.08, age: 1, skin: '#c49876', hair: '#4c423a', beard: '#4c423a', stubble: true,
      hat: 'helmet', shirtColor: '#3f4f63', quilted: true, leatherArmor: true, pauldrons: true,
      pantsColor: '#4d4a44', bootColor: '#4a3628', swordHip: true, talkProfile: 'guard', scale: 1.02
    })
  );
  registry.registerFactory('npc_stablehand', () =>
    buildDetailedCharacter({
      build: 0.98, skin: '#c99d7a', hair: '#624228', hairStyle: 'swept', hat: 'straw',
      shirtColor: '#a89f8c', vestColor: '#4a5a3a', pantsColor: '#594a38', bootColor: '#4c3928',
      farmerProps: true, talkProfile: 'warm', scale: 0.98
    })
  );
  registry.registerFactory('npc_baker_girl', () =>
    buildDetailedCharacter({
      female: true, skin: '#dbb89d', hair: '#663c24', hairStyle: 'bun', hat: 'kerchief',
      shirtColor: '#d4cab6', vestColor: '#7a4f38', skirt: true, skirtColor: '#634332',
      apron: 'cook_full', apronColor: '#d0c6b2', bootColor: '#523d2c', talkProfile: 'warm', scale: 0.94
    })
  );
  registry.registerFactory('npc_lorekeeper', () =>
    buildDetailedCharacter({
      build: 0.95, age: 2, skin: '#c9a286', hair: '#8d8b84', beard: '#85827b', beardMesh: 'long',
      hairStyle: 'ponytail', shirtColor: '#b8b0a0', vestColor: '#3c3452', tunicLowerColor: '#342c4a',
      pantsColor: '#4a433d', bootColor: '#4d3a2c', staffBack: true, talkProfile: 'elder', scale: 0.98
    })
  );
  // 4 Distinct Royal District Noble / Guard Archetypes
  registry.registerFactory('npc_royal_lady', () =>
    buildDetailedCharacter({
      female: true, skin: '#dfb99d', hair: '#3b241a', hairStyle: 'bun',
      shirtColor: '#d9ceb8', vestColor: '#6e2d3a', skirt: true, skirtColor: '#592430',
      scarfColor: '#d6b462', bootColor: '#4a3425', talkProfile: 'warm', scale: 0.97
    })
  );
  registry.registerFactory('npc_royal_noble', () =>
    buildDetailedCharacter({
      build: 1.02, age: 1, skin: '#d0a888', hair: '#4a382c', beard: '#4a382c', stubble: true,
      hairStyle: 'swept', shirtColor: '#d8ceb8', vestColor: '#254c58', tunicLowerColor: '#1f3e48',
      scarfColor: '#d6b462', pantsColor: '#3b3735', bootColor: '#483424', talkProfile: 'elder', scale: 1.01
    })
  );
  registry.registerFactory('npc_royal_guard', () =>
    buildDetailedCharacter({
      build: 1.12, age: 1, skin: '#c89b78', hair: '#3b2f24', stubble: true,
      hat: 'helmet', shirtColor: '#284a56', quilted: true, leatherArmor: true, pauldrons: true,
      scarfColor: '#c99f42', pantsColor: '#46413b', bootColor: '#483426', swordHip: true, talkProfile: 'guard', scale: 1.05
    })
  );
  registry.registerFactory('npc_gardener', () =>
    buildDetailedCharacter({
      build: 0.96, skin: '#c99d7a', hair: '#563c28', hairStyle: 'tied_back', hat: 'straw',
      shirtColor: '#c8c0ac', vestColor: '#3d6342', apron: 'healer', apronColor: '#546644',
      pantsColor: '#594b3a', bootColor: '#4d3a29', talkProfile: 'warm', scale: 0.99
    })
  );
  // Master Armorer Varek Steelhand (Ironvale Armory Weapons Shop!)
  registry.registerFactory('npc_armorer', () =>
    buildDetailedCharacter({
      build: 1.14, age: 1, skin: '#c49674', hair: '#382a22', beard: '#382a22', beardMesh: 'full',
      hairStyle: 'swept', shirtColor: '#c9bfa8', apron: 'smith', apronColor: '#5e2329',
      leatherArmor: true, pauldrons: true, bracerColor: '#4a3322', scarfColor: '#c89e46',
      pantsColor: '#4a433e', bootColor: '#4a3525', keyRing: true, talkProfile: 'smith', scale: 1.05
    })
  );
}
