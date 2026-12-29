// Medieval Fantasy Building Kit â€” Bug-Free Accessible Interiors & Ornate Craftsmanship
// Fixes applied:
// - Door pivots placed at exact `floorH` (previously sunk 24cm into foundation leaving lintel gap!)
// - Doors swing INWARD cleanly into open floor space (never clip through porch posts or firewood!)
// - Eliminated foundation/floor Z-fighting + added warm woven rugs & stone thresholds
// - Added warm interior plaster lining, exposed oak ceiling joists, interior lit window panes,
//   hanging wrought-iron candle chandeliers, and split upper loft deck with real stairwell gap!
// - Added solid collision boxes on fireplaces, bar counters, tables, beds, shelves, anvil,
//   furnace, workbench, and quench troughs so players never walk straight through furniture!

import * as THREE from 'three';
import { createRealisticFlame } from '../utils/FireEffect.js';

export function localToWorld(bx, bz, rotY, lx, lz) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return {
    x: bx + lx * cos + lz * sin,
    z: bz - lx * sin + lz * cos
  };
}

export function createBuildingMaterials(textures) {
  return {
    stone: new THREE.MeshPhysicalMaterial({
      map: textures.stoneWall.map,
      normalMap: textures.stoneWall.normalMap,
      roughnessMap: textures.stoneWall.roughnessMap,
      aoMap: textures.stoneWall.aoMap,
      aoMapIntensity: 0.9,
      normalScale: new THREE.Vector2(1.55, 1.55),
      roughness: 0.9,
      clearcoat: 0.0,
      clearcoatRoughness: 0.22
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: textures.plaster.map,
      normalMap: textures.plaster.normalMap,
      roughnessMap: textures.plaster.roughnessMap,
      aoMap: textures.plaster.aoMap,
      aoMapIntensity: 0.72,
      roughness: 0.92
    }),
    timber: new THREE.MeshPhysicalMaterial({
      map: textures.darkWood.map,
      normalMap: textures.darkWood.normalMap,
      roughnessMap: textures.darkWood.roughnessMap,
      aoMap: textures.darkWood.aoMap,
      aoMapIntensity: 0.85,
      normalScale: new THREE.Vector2(1.3, 1.3),
      color: '#d4b48c',
      roughness: 0.84,
      clearcoat: 0.0,
      clearcoatRoughness: 0.28
    }),
    timberDark: new THREE.MeshPhysicalMaterial({
      map: textures.darkWood.map,
      normalMap: textures.darkWood.normalMap,
      roughnessMap: textures.darkWood.roughnessMap,
      aoMap: textures.darkWood.aoMap,
      aoMapIntensity: 0.88,
      normalScale: new THREE.Vector2(1.35, 1.35),
      color: '#825d3e',
      roughness: 0.88,
      clearcoat: 0.0,
      clearcoatRoughness: 0.28
    }),
    woodWall: new THREE.MeshPhysicalMaterial({
      map: textures.darkWood.map,
      normalMap: textures.darkWood.normalMap,
      roughnessMap: textures.darkWood.roughnessMap,
      aoMap: textures.darkWood.aoMap,
      aoMapIntensity: 0.88,
      normalScale: new THREE.Vector2(1.35, 1.35),
      color: '#c49d72',
      roughness: 0.86,
      clearcoat: 0.0,
      clearcoatRoughness: 0.26
    }),
    floor: new THREE.MeshStandardMaterial({
      map: textures.floorWood.map,
      normalMap: textures.floorWood.normalMap,
      roughnessMap: textures.floorWood.roughnessMap,
      aoMap: textures.floorWood.aoMap,
      aoMapIntensity: 0.8,
      roughness: 0.72
    }),
    slate: new THREE.MeshPhysicalMaterial({
      map: textures.slateRoof.map,
      normalMap: textures.slateRoof.normalMap,
      roughnessMap: textures.slateRoof.roughnessMap,
      aoMap: textures.slateRoof.aoMap,
      aoMapIntensity: 0.92,
      normalScale: new THREE.Vector2(1.75, 1.75),
      roughness: 0.82,
      clearcoat: 0.0,
      clearcoatRoughness: 0.16
    }),
    thatch: new THREE.MeshStandardMaterial({
      map: textures.thatchRoof.map,
      normalMap: textures.thatchRoof.normalMap,
      roughnessMap: textures.thatchRoof.roughnessMap,
      aoMap: textures.thatchRoof.aoMap,
      aoMapIntensity: 0.88,
      normalScale: new THREE.Vector2(1.6, 1.6),
      roughness: 0.96
    }),
    glassLit: new THREE.MeshPhysicalMaterial({
      color: '#5a6e7a',
      emissive: '#ffbe66',
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1
    }),
    iron: new THREE.MeshStandardMaterial({
      map: textures.ironMetal.map,
      normalMap: textures.ironMetal.normalMap,
      roughnessMap: textures.ironMetal.roughnessMap,
      metalnessMap: textures.ironMetal.metalnessMap,
      aoMap: textures.ironMetal.aoMap,
      aoMapIntensity: 0.75,
      roughness: 1.0,
      metalness: 1.0
    }),
    brass: new THREE.MeshStandardMaterial({
      map: textures.brassMetal.map,
      normalMap: textures.brassMetal.normalMap,
      roughnessMap: textures.brassMetal.roughnessMap,
      metalnessMap: textures.brassMetal.metalnessMap,
      aoMap: textures.brassMetal.aoMap,
      aoMapIntensity: 0.7,
      roughness: 1.0,
      metalness: 1.0
    }),
    fabricRed: new THREE.MeshStandardMaterial({ color: '#7d342c', roughness: 0.92 }),
    fabricGreen: new THREE.MeshStandardMaterial({ color: '#395e44', roughness: 0.92 }),
    fabricCream: new THREE.MeshStandardMaterial({ color: '#d8c9a8', roughness: 0.94 }),
    rugPattern: new THREE.MeshStandardMaterial({ color: '#6b3228', roughness: 0.96 }),
    hay: new THREE.MeshStandardMaterial({ color: '#c4a454', roughness: 0.98 }),
    fire: new THREE.MeshBasicMaterial({ color: '#ff962e' }),
    ember: new THREE.MeshStandardMaterial({ color: '#2b1810', emissive: '#ff5214', emissiveIntensity: 2.2, roughness: 0.9 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#a26a48', roughness: 0.72 })
  };
}

function addBoxPart(parent, bx, by, bz, rotY, collisions, w, h, d, lx, ly, lz, mat, collide = true, castShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(lx, ly, lz);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);

  if (collide && collisions) {
    const wp = localToWorld(bx, bz, rotY, lx, lz);
    collisions.addBox({
      cx: wp.x,
      cz: wp.z,
      halfW: w * 0.5,
      halfD: d * 0.5,
      rotY,
      minY: by + ly - h * 0.5,
      maxY: by + ly + h * 0.5
    });
  }
  return m;
}

function addGableRoof(parent, W, D, roofBaseY, ridgeH, mat, timberMat, overhang = 0.65) {
  const halfW = W * 0.5 + overhang;
  const slopeLen = Math.hypot(halfW, ridgeH);
  const angle = Math.atan2(ridgeH, halfW);
  const roofLen = D + overhang * 2;

  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, roofLen), mat);
  leftSlope.position.set(-halfW * 0.5, roofBaseY + ridgeH * 0.5, 0);
  leftSlope.rotation.z = angle;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  parent.add(leftSlope);

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, roofLen), mat);
  rightSlope.position.set(halfW * 0.5, roofBaseY + ridgeH * 0.5, 0);
  rightSlope.rotation.z = -angle;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  parent.add(rightSlope);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, roofLen + 0.22), timberMat);
  ridge.position.set(0, roofBaseY + ridgeH + 0.05, 0);
  parent.add(ridge);

  const shape = new THREE.Shape();
  shape.moveTo(-W * 0.5, 0);
  shape.lineTo(W * 0.5, 0);
  shape.lineTo(0, ridgeH - 0.05);
  shape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false });

  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(gableGeo, timberMat);
    g.position.set(0, roofBaseY, s * (D * 0.5 - 0.14) - 0.14);
    g.castShadow = true;
    g.receiveShadow = true;
    parent.add(g);
  }
}

function addFireplace(parent, mats, bx, by, bz, rotY, lx, ly, lz, fireLights, lightPool, collisions) {
  const fp = new THREE.Group();
  fp.position.set(lx, ly, lz);

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 1.05), mats.stone);
  base.position.set(0, 0.13, 0);
  const lSide = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.92), mats.stone);
  lSide.position.set(-0.78, 0.98, 0);
  const rSide = lSide.clone();
  rSide.position.x = 0.78;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.75, 0.26), mats.stone);
  back.position.set(0, 1.0, -0.35);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 1.12), mats.timber);
  hood.position.set(0, 1.88, 0);
  // Keep stone chimney breast neat up to upper floor ceiling
  const flu = new THREE.Mesh(new THREE.BoxGeometry(1.18, 4.35, 0.72), mats.stone);
  flu.position.set(0, 4.05, -0.14);
  fp.add(base, lSide, rSide, back, hood, flu);

  // Two crossed glowing oak logs + flickering flame
  for (const rz of [-0.25, 0.25]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.88, 7), mats.ember);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rz;
    log.position.set(0, 0.35, 0.02);
    fp.add(log);
  }
  const flame = createRealisticFlame({ width: 0.92, height: 1.05, withEmbers: true, withSmoke: true, emberCount: 10 });
  flame.position.set(0, 0.38, 0.02);
  fp.add(flame);

  if (collisions) {
    const wp = localToWorld(bx, bz, rotY, lx, lz);
    collisions.addBox({ cx: wp.x, cz: wp.z, halfW: 1.08, halfD: 0.56, rotY, minY: by + ly, maxY: by + ly + 2.4 });
  }

  const wPos = localToWorld(bx, bz, rotY, lx, lz + 0.65);
  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(wPos.x, by + ly + 1.15, wPos.z),
      color: '#ff9a3d',
      intensity: 7.5,
      distance: 14,
      decay: 1.4,
      kind: 'fire',
      flickerPhase: Math.random() * Math.PI * 2
    });
  }
  fireLights.push({ flame, phase: Math.random() * Math.PI * 2 });
  parent.add(fp);
}

function addLantern(parent, mats, bx, by, bz, rotY, lx, ly, lz, lightPool) {
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 5), mats.iron);
  chain.position.y = -0.18;
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6), mats.iron);
  frame.position.y = -0.5;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 7), mats.glassLit);
  core.position.y = -0.5;
  g.add(chain, frame, core);
  const wPos = localToWorld(bx, bz, rotY, lx, lz);
  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(wPos.x, by + ly - 0.5, wPos.z),
      color: '#ffba66',
      intensity: 2.6,
      distance: 11,
      decay: 1.45,
      kind: 'lantern'
    });
  }
  parent.add(g);
}

// Cozy hanging wrought-iron candle chandelier for inside houses & tavern!
function addChandelier(parent, mats, bx, by, bz, rotY, lx, ly, lz, lightPool) {
  const cg = new THREE.Group();
  cg.position.set(lx, ly, lz);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 5), mats.iron);
  rod.position.y = -0.32;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.035, 6, 16), mats.iron);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.68;
  cg.add(rod, ring);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 6), mats.fabricCream);
    candle.position.set(Math.cos(a) * 0.65, -0.58, Math.sin(a) * 0.65);
    const wick = createRealisticFlame({ width: 0.14, height: 0.22, withEmbers: false, isCandle: true });
    wick.position.set(Math.cos(a) * 0.65, -0.50, Math.sin(a) * 0.65);
    cg.add(candle, wick);
  }
  if (lightPool) {
    const wp = localToWorld(bx, bz, rotY, lx, lz);
    lightPool.registerSource({
      position: new THREE.Vector3(wp.x, by + ly - 0.68, wp.z),
      color: '#ffcf86',
      intensity: 5.5,
      distance: 11,
      decay: 1.5,
      kind: 'fire',
      flickerPhase: Math.random() * 6
    });
  }
  parent.add(cg);
}

function addTableAndChairs(parent, mats, bx, by, bz, rotY, lx, ly, lz, scale = 1, collisions = null) {
  const tg = new THREE.Group();
  tg.position.set(lx, ly, lz);
  const tw = 1.9 * scale;
  const td = 1.0 * scale;
  const top = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.09, td), mats.timber);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  tg.add(top);
  for (const sx of [-0.78 * scale, 0.78 * scale]) {
    for (const sz of [-0.36 * scale, 0.36 * scale]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), mats.timber);
      leg.position.set(sx, 0.38, sz);
      tg.add(leg);
    }
  }
  const bread = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 5), mats.hay);
  bread.scale.set(1.25, 0.62, 0.9);
  bread.position.set(-0.28, 0.87, 0.06);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 7), mats.ceramic);
  cup.position.set(0.32, 0.89, -0.08);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 9), mats.fabricCream);
  plate.position.set(0.08, 0.84, 0.14);
  tg.add(bread, cup, plate);

  for (const side of [-1, 1]) {
    const ch = new THREE.Group();
    ch.position.set(0, 0, side * (0.72 * scale));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), mats.timber);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.06), mats.timber);
    back.position.set(0, 0.74, side * 0.19);
    ch.add(seat, back);
    for (const cx of [-0.18, 0.18]) {
      for (const cz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), mats.timber);
        leg.position.set(cx, 0.22, cz);
        ch.add(leg);
      }
    }
    tg.add(ch);
  }
  parent.add(tg);

  if (collisions) {
    const wp = localToWorld(bx, bz, rotY, lx, lz);
    collisions.addBox({ cx: wp.x, cz: wp.z, halfW: tw * 0.5, halfD: td * 0.52, rotY, minY: by + ly, maxY: by + ly + 1.0 });
  }
}

// Cozy handcrafted medieval wooden bed (turned posts, quilt, pillow, folded blanket, bedside candle stool)
// Wired with solid collision box & interactive Sleep Until Morning prompt!
function addInteractiveBed(parent, mats, bx, by, bz, rotY, lx, ly, lz, bedRotY, label, quiltMat, collisions, interactions, lightPool) {
  const b = new THREE.Group();
  b.position.set(lx, ly, lz);
  b.rotation.y = bedRotY;

  // Heavy oak bedframe + 4 turned corner posts
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 1.96), mats.timberDark);
  frame.position.y = 0.28;
  frame.castShadow = true;
  b.add(frame);
  for (const px of [-0.57, 0.57]) {
    for (const pz of [-0.94, 0.94]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, pz < 0 ? 1.12 : 0.76, 8), mats.timberDark);
      post.position.set(px, pz < 0 ? 0.56 : 0.38, pz);
      b.add(post);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), mats.brass);
      knob.position.set(px, pz < 0 ? 1.14 : 0.78, pz);
      b.add(knob);
    }
  }
  const headBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.1), mats.timber);
  headBoard.position.set(0, 0.68, -0.94);
  const footBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.08), mats.timber);
  footBoard.position.set(0, 0.52, 0.94);

  // Plump cream mattress + stitched colored wool quilt + folded foot throw + fluffy pillow
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.82), mats.fabricCream);
  mattress.position.y = 0.52;
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 1.24), quiltMat || mats.fabricRed);
  quilt.position.set(0, 0.62, 0.24);
  const foldThrow = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.36), mats.fabricCream);
  foldThrow.position.set(0, 0.68, -0.22);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.36), mats.fabricCream);
  pillow.position.set(0, 0.68, -0.66);
  b.add(headBoard, footBoard, mattress, quilt, foldThrow, pillow);

  // Small bedside wooden stool with warm lit candle beside pillow
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), mats.timber);
  stool.position.set(0.88, 0.23, -0.68);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 7), mats.fabricCream);
  candle.position.set(0.88, 0.54, -0.68);
  const flame = createRealisticFlame({ width: 0.14, height: 0.22, withEmbers: false, isCandle: true });
  flame.position.set(0.88, 0.61, -0.68);
  b.add(stool, candle, flame);
  parent.add(b);

  const wp = localToWorld(bx, bz, rotY, lx, lz);
  if (collisions) {
    collisions.addBox({ cx: wp.x, cz: wp.z, halfW: 0.66, halfD: 1.0, rotY, minY: by + ly, maxY: by + ly + 1.0 });
  }
  if (lightPool) {
    const cp = localToWorld(bx, bz, rotY, lx + 0.88, lz - 0.68);
    lightPool.registerSource({
      position: new THREE.Vector3(cp.x, by + ly + 0.72, cp.z),
      color: '#ffbe6c',
      intensity: 2.2,
      distance: 7.5,
      decay: 1.5,
      kind: 'fire',
      flickerPhase: Math.random() * 6
    });
  }
  if (interactions) {
    interactions.register({
      id: `bed_${label}_${Math.round(bx)}_${Math.round(bz)}`,
      position: new THREE.Vector3(wp.x, by + ly + 0.9, wp.z),
      radius: 3.4,
      getLabel: (ctx) => {
        const isNight = ctx.state.hour >= 18 || ctx.state.hour < 6.5;
        return isNight ? `Sleep Until Morning (${label})` : `Rest on Bed (${label} â€¢ Morning)`;
      },
      onInteract: (ctx) => {
        if (ctx.sleep) ctx.sleep(label);
        else {
          ctx.state.heal(ctx.state.maxHp);
          ctx.state.stamina = ctx.state.maxStamina;
          ctx.state.advanceToHour(7.5);
          ctx.audio.playChime(440);
          ctx.ui.showToast(`Slept warmly in ${label}. Morning has arrived! HP & SP restored.`);
        }
      }
    });
  }
}

// Double-sided medieval window (shows glowing daylight/warm panes from BOTH outside AND inside!)
function addWindow(parent, mats, lx, ly, lz, rotY = 0, w = 1.05, h = 1.15, innerOffset = -0.38) {
  const wg = new THREE.Group();
  wg.position.set(lx, ly, lz);
  wg.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.18), mats.timber);
  const paneOut = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.glassLit);
  paneOut.position.z = 0.095;
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.05), mats.timber);
  mullionV.position.z = 0.1;
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.05), mats.timber);
  mullionH.position.z = 0.1;
  const shL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h, 0.07), mats.timber);
  shL.position.set(-(w * 0.72), 0, 0.08);
  const shR = shL.clone();
  shR.position.x = w * 0.72;
  wg.add(frame, paneOut, mullionV, mullionH, shL, shR);

  // Matching warm interior window pane so rooms look sunlit inside!
  if (innerOffset !== null) {
    const paneIn = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.glassLit);
    paneIn.rotation.y = Math.PI;
    paneIn.position.z = innerOffset;
    const sillIn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.08, 0.22), mats.timber);
    sillIn.position.set(0, -h * 0.5, innerOffset + 0.08);
    wg.add(paneIn, sillIn);
  }
  parent.add(wg);
}

function addBarrel(parent, mats, lx, ly, lz) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.86, 10), mats.timber);
  m.position.set(lx, ly + 0.43, lz);
  m.castShadow = true;
  m.receiveShadow = true;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.06, 10), mats.iron);
  band1.position.y = 0.22;
  const band2 = band1.clone();
  band2.position.y = -0.22;
  m.add(band1, band2);
  parent.add(m);
  return m;
}

// Fixed door pivot sitting cleanly ON TOP of `floorY` and swinging INWARD into the room!
function addSwingingDoor(parent, mats, bx, floorY, bz, rotY, lx, lz, doorW, doorH, label, collisions, interactions, doorsList, doubleDoor = false) {
  const worldPos = localToWorld(bx, bz, rotY, lx, lz);

  if (doubleDoor) {
    const state = { open: false, angle: 0, targetAngle: 0 };
    const pivotL = new THREE.Group();
    pivotL.userData.dynamic = true;
    pivotL.position.set(lx - doorW * 0.5, floorY, lz);
    const leafL = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.49, doorH, 0.14), mats.timber);
    leafL.position.set(doorW * 0.245, doorH * 0.5, 0);
    leafL.castShadow = true;
    const hL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.brass);
    hL.position.set(doorW * 0.4, doorH * 0.48, 0.09);
    leafL.add(hL);
    pivotL.add(leafL);

    const pivotR = new THREE.Group();
    pivotR.userData.dynamic = true;
    pivotR.position.set(lx + doorW * 0.5, floorY, lz);
    const leafR = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.49, doorH, 0.14), mats.timber);
    leafR.position.set(-doorW * 0.245, doorH * 0.5, 0);
    leafR.castShadow = true;
    const hR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.brass);
    hR.position.set(-doorW * 0.4, doorH * 0.48, 0.09);
    leafR.add(hR);
    pivotR.add(leafR);

    parent.add(pivotL, pivotR);

    const col = collisions.addBox({ cx: worldPos.x, cz: worldPos.z, halfW: doorW * 0.5, halfD: 0.18, rotY, minY: floorY - 0.1, maxY: floorY + doorH });
    doorsList.push({
      state,
      pivots: [pivotL, pivotR],
      update: (dt) => {
        state.angle += (state.targetAngle - state.angle) * Math.min(1, dt * 7);
        // Swing INWARD (-Z direction inside house, never hits porch posts!)
        pivotL.rotation.y = state.angle;
        pivotR.rotation.y = -state.angle;
      }
    });
    interactions.register({
      id: `door_${label}_${Math.round(bx)}_${Math.round(bz)}`,
      position: new THREE.Vector3(worldPos.x, floorY + 1.25, worldPos.z),
      radius: 3.6,
      getLabel: () => (state.open ? `Close ${label}` : `Open ${label}`),
      onInteract: (ctx) => {
        state.open = !state.open;
        state.targetAngle = state.open ? Math.PI * 0.55 : 0;
        col.enabled = !state.open;
        ctx.audio.playDoorToggle(state.open);
      }
    });
    return;
  }

  const state = { open: false, angle: 0, targetAngle: 0 };
  const pivot = new THREE.Group();
  pivot.userData.dynamic = true;
  pivot.position.set(lx - doorW * 0.5, floorY, lz);
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.14), mats.timber);
  doorMesh.position.set(doorW * 0.5, doorH * 0.5, 0);
  doorMesh.castShadow = true;
  doorMesh.receiveShadow = true;
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.brass);
  handle.position.set(doorW * 0.82, doorH * 0.48, 0.095);
  const handleIn = handle.clone();
  handleIn.position.z = -0.095;
  doorMesh.add(handle, handleIn);
  pivot.add(doorMesh);
  parent.add(pivot);

  const col = collisions.addBox({ cx: worldPos.x, cz: worldPos.z, halfW: doorW * 0.5, halfD: 0.16, rotY, minY: floorY - 0.1, maxY: floorY + doorH });
  doorsList.push({
    state,
    pivots: [pivot],
    update: (dt) => {
      state.angle += (state.targetAngle - state.angle) * Math.min(1, dt * 7);
      // Swing INWARD cleanly inside the room!
      pivot.rotation.y = state.angle;
    }
  });

  interactions.register({
    id: `door_${label}_${Math.round(bx)}_${Math.round(bz)}`,
    position: new THREE.Vector3(worldPos.x, floorY + 1.25, worldPos.z),
    radius: 3.5,
    getLabel: () => (state.open ? `Close ${label}` : `Open ${label}`),
    onInteract: (ctx) => {
      state.open = !state.open;
      state.targetAngle = state.open ? Math.PI * 0.56 : 0;
      col.enabled = !state.open;
      ctx.audio.playDoorToggle(state.open);
    }
  });
}

// Build a complete, bug-free accessible medieval half-timbered house!
export function buildAccessibleHouse({
  name,
  type = 'cottage',
  bx,
  by,
  bz,
  rotY = 0,
  width = 8.4,
  depth = 7.4,
  roofStyle = 'slate',
  mats,
  textures,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const floorH = 0.24;
  const floorTopLocal = floorH + 0.08; // Clean zero-Z-fight floor top!
  const wallH = 3.35;
  const upperH = 2.85;
  const doorW = type === 'apothecary' ? 2.2 : 1.5;
  const doorH = 2.4;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;

  // Stone foundation plinth kept cleanly BELOW oak floorboards (zero Z-fighting!)
  addBoxPart(g, bx, by, bz, rotY, null, width + 0.5, 1.38, depth + 0.5, 0, floorH - 0.72, 0, mats.stone, false, false);
  // Warm oak interior floor slab
  addBoxPart(g, bx, by, bz, rotY, null, width - 0.16, 0.1, depth - 0.16, 0, floorTopLocal - 0.05, 0, mats.floor, false, false);
  collisions.addFlatDeck(bx, bz, halfW + 0.15, halfD + 0.15, rotY, by + floorTopLocal);
  // Register enclosed interior volume so camera auto-zooms in & stays inside house walls!
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({
      cx: bx,
      cz: bz,
      halfW: halfW - 0.38,
      halfD: halfD - 0.38,
      rotY,
      minY: by + floorTopLocal - 0.2,
      maxY: by + floorTopLocal + wallH - 0.12,
      maxCamDist: type === 'tavern' ? 2.75 : 2.35
    });
  }

  // Ground-floor stone exterior walls with crisp doorway opening on +Z front wall
  const sideLen = (width - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, width, wallH, 0.36, 0, floorTopLocal + wallH * 0.5, -halfD + 0.18, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.36, wallH, depth, -halfW + 0.18, floorTopLocal + wallH * 0.5, 0, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.36, wallH, depth, halfW - 0.18, floorTopLocal + wallH * 0.5, 0, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, sideLen, wallH, 0.36, -doorW * 0.5 - sideLen * 0.5, floorTopLocal + wallH * 0.5, halfD - 0.18, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, sideLen, wallH, 0.36, doorW * 0.5 + sideLen * 0.5, floorTopLocal + wallH * 0.5, halfD - 0.18, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, doorW + 0.24, wallH - doorH, 0.44, 0, floorTopLocal + doorH + (wallH - doorH) * 0.5, halfD - 0.18, mats.timber);

  // Clean oak door jamb frames & stone step threshold
  for (const sx of [-doorW * 0.5 - 0.06, doorW * 0.5 + 0.06]) {
    addBoxPart(g, bx, by, bz, rotY, null, 0.14, doorH, 0.44, sx, floorTopLocal + doorH * 0.5, halfD - 0.18, mats.timber, false, false);
  }
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.5, 0.12, 0.65, 0, floorTopLocal - 0.04, halfD + 0.12, mats.stone, false, false);

  // Swinging front door(s) placed cleanly AT floorTopLocal (NEVER sunk into plinth!)
  addSwingingDoor(g, mats, bx, by + floorTopLocal, bz, rotY, 0, halfD - 0.18, doorW, doorH, name, collisions, interactions, doorsList, type === 'apothecary');
  // Patch door mesh local height inside g so visual matches world collider exactly
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTopLocal; });

  // Warm brown-oak interior wall paneling (replaces white plaster lining â€” matches classic brown wooden houses!)
  const inWallH = wallH - 0.18;
  addBoxPart(interiorGrp, bx, by, bz, rotY, null, width - 0.78, inWallH, 0.06, 0, floorTopLocal + inWallH * 0.5, -halfD + 0.4, mats.woodWall, false, false);
  addBoxPart(interiorGrp, bx, by, bz, rotY, null, 0.06, inWallH, depth - 0.78, -halfW + 0.4, floorTopLocal + inWallH * 0.5, 0, mats.woodWall, false, false);
  addBoxPart(interiorGrp, bx, by, bz, rotY, null, 0.06, inWallH, depth - 0.78, halfW - 0.4, floorTopLocal + inWallH * 0.5, 0, mats.woodWall, false, false);

  // Woven floor rug in center of room!
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(width * 0.46, 3.6), 0.03, Math.min(depth * 0.42, 2.8)),
    type === 'apothecary' ? mats.fabricGreen : mats.rugPattern
  );
  rug.position.set(0.2, floorTopLocal + 0.015, 0.35);
  rug.receiveShadow = true;
  interiorGrp.add(rug);

  // Jetty upper half-timbered story with exposed oak ceiling joists & real stairwell gap!
  const uw = width + 0.45;
  const ud = depth + 0.45;
  const uy = floorTopLocal + wallH;
  // Split ceiling slab leaving a neat stairwell cutout above right-back corner!
  addBoxPart(g, bx, by, bz, rotY, null, uw - 1.5, 0.24, ud, -0.75, uy + 0.12, 0, mats.timber, false, true);
  addBoxPart(g, bx, by, bz, rotY, null, 1.5, 0.24, ud * 0.55, uw * 0.5 - 0.75, uy + 0.12, ud * 0.225, mats.timber, false, true);
  // Exposed oak interior ceiling joists
  for (let bzJ = -halfD + 1.0; bzJ <= halfD - 0.8; bzJ += 1.65) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.5, 0.18, 0.16), mats.timber);
    beam.position.set(0, uy - 0.08, bzJ);
    interiorGrp.add(beam);
  }

  // Warm brown wooden plank upper story walls (classic brown log/oak cottage look, ref 10!)
  addBoxPart(g, bx, by, bz, rotY, null, uw, upperH, 0.28, 0, uy + upperH * 0.5, -ud * 0.5 + 0.14, mats.woodWall, false);
  addBoxPart(g, bx, by, bz, rotY, null, uw, upperH, 0.28, 0, uy + upperH * 0.5, ud * 0.5 - 0.14, mats.woodWall, false);
  addBoxPart(g, bx, by, bz, rotY, null, 0.28, upperH, ud, -uw * 0.5 + 0.14, uy + upperH * 0.5, 0, mats.woodWall, false);
  addBoxPart(g, bx, by, bz, rotY, null, 0.28, upperH, ud, uw * 0.5 - 0.14, uy + upperH * 0.5, 0, mats.woodWall, false);

  // Rich espresso-dark oak vertical & diagonal timber framing posts
  for (const sx of [-uw * 0.5, -uw * 0.18, uw * 0.18, uw * 0.5]) {
    for (const sz of [-ud * 0.5, ud * 0.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, upperH + 0.1, 0.34), mats.timberDark);
      post.position.set(sx, uy + upperH * 0.5, sz);
      g.add(post);
    }
  }
  for (const sz of [-ud * 0.5, 0, ud * 0.5]) {
    for (const sx of [-uw * 0.5, uw * 0.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, upperH + 0.1, 0.24), mats.timberDark);
      post.position.set(sx, uy + upperH * 0.5, sz);
      g.add(post);
    }
  }
  for (const s of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.34), mats.timberDark);
    brace.position.set(s * uw * 0.34, uy + upperH * 0.5, ud * 0.5 + 0.02);
    brace.rotation.z = s * 0.55;
    g.add(brace);
  }

  // Gable Roof + Stone Chimney + Smoke emitter
  const roofMat = roofStyle === 'thatch' ? mats.thatch : mats.slate;
  const ridgeH = roofStyle === 'thatch' ? 3.5 : 3.2;
  addGableRoof(g, uw, ud, uy + upperH, ridgeH, roofMat, mats.timber, 0.72);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.5, 1.15), mats.stone);
  chim.position.set(-width * 0.3, uy + upperH + ridgeH * 0.65, -depth * 0.22);
  chim.castShadow = true;
  g.add(chim);
  const chimWorld = localToWorld(bx, bz, rotY, -width * 0.3, -depth * 0.22);
  smokeEmitters.push({ x: chimWorld.x, y: by + uy + upperH + ridgeH * 0.65 + 1.3, z: chimWorld.z });

  // Double-sided medieval windows (bright both OUTSIDE and INSIDE!)
  addWindow(g, mats, -width * 0.32, floorTopLocal + 1.75, halfD + 0.04, 0, 1.0, 1.1, -0.44);
  addWindow(g, mats, width * 0.32, floorTopLocal + 1.75, halfD + 0.04, 0, 1.0, 1.1, -0.44);
  addWindow(g, mats, 0, uy + 1.45, ud * 0.5 + 0.04, 0, 1.1, 1.15, -0.34);
  addWindow(g, mats, -uw * 0.5 - 0.04, uy + 1.45, 0, -Math.PI / 2, 1.0, 1.1, -0.34);
  addWindow(g, mats, uw * 0.5 + 0.04, uy + 1.45, 0, Math.PI / 2, 1.0, 1.1, -0.34);

  // Covered front porch (raised slightly lower than floor threshold to prevent clipping!)
  const porchD = 2.15;
  const porchW = Math.min(width * 0.78, 5.2);
  addBoxPart(g, bx, by, bz, rotY, null, porchW, 0.22, porchD, 0, floorTopLocal - 0.14, halfD + porchD * 0.5, mats.floor, false, false);
  const pCenter = localToWorld(bx, bz, rotY, 0, halfD + porchD * 0.5);
  collisions.addFlatDeck(pCenter.x, pCenter.z, porchW * 0.5, porchD * 0.5, rotY, by + floorTopLocal - 0.03);
  const pRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.55, 0.16, porchD + 0.42), roofMat);
  pRoof.position.set(0, floorTopLocal + 2.86, halfD + porchD * 0.5);
  pRoof.rotation.x = 0.24;
  pRoof.castShadow = true;
  g.add(pRoof);
  for (const px of [-porchW * 0.45, porchW * 0.45]) {
    const pp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.76, 0.18), mats.timber);
    pp.position.set(px, floorTopLocal + 1.38, halfD + porchD - 0.18);
    pp.castShadow = true;
    g.add(pp);
  }
  addLantern(g, mats, bx, by, bz, rotY, porchW * 0.42, floorTopLocal + 2.58, halfD + porchD - 0.25, lightPool);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 4 - row; k++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 6), mats.timber);
      log.rotation.x = Math.PI / 2;
      log.position.set(-porchW * 0.34 + k * 0.17 + row * 0.08, floorTopLocal + 0.12 + row * 0.14, halfD + 0.55);
      interiorGrp.add(log);
    }
  }
  addBarrel(interiorGrp, mats, halfW - 0.65, floorTopLocal - 0.06, halfD + 0.68);

  // --- FURNISHED COZY INTERIOR WITH SOLID COLLISIONS & CHANDELIER ---
  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, uy - 0.05, 0.2, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.45, floorTopLocal, -halfD + 0.96, fireLights, lightPool, collisions);

  // Wall shelf + jars on back wall
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.48), mats.timber);
  shelf.position.set(0.6, floorTopLocal + 1.5, -halfD + 0.68);
  interiorGrp.add(shelf);
  for (let j = 0; j < 5; j++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.24 + (j % 2) * 0.08, 7),
      type === 'apothecary'
        ? new THREE.MeshStandardMaterial({ color: ['#46d8e8', '#7ce886', '#f2a44c'][j % 3], emissive: ['#1488a0', '#2b8a3a', '#995218'][j % 3], emissiveIntensity: 0.7, roughness: 0.2 })
        : mats.ceramic
    );
    jar.position.set(-0.4 + j * 0.48, floorTopLocal + 1.71, -halfD + 0.68);
    interiorGrp.add(jar);
  }

  // EVERY SINGLE ACCESSIBLE HOUSE (Tavern, Apothecary, & ALL Cottages) has a cozy GROUND-FLOOR interactive sleeping bed!
  const quiltMat = type === 'apothecary' ? mats.fabricGreen : mats.fabricRed;
  addInteractiveBed(
    interiorGrp,
    mats,
    bx,
    by,
    bz,
    rotY,
    -halfW + 1.25,
    floorTopLocal,
    halfD - 1.85,
    0,
    name,
    quiltMat,
    collisions,
    interactions,
    lightPool
  );

  if (type === 'tavern') {
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.08), new THREE.MeshStandardMaterial({ map: textures.signTavern, roughness: 0.6 }));
    signBoard.position.set(0, floorTopLocal + 3.25, halfD + porchD + 0.35);
    g.add(signBoard);
    addBoxPart(interiorGrp, bx, by, bz, rotY, collisions, 3.8, 1.15, 0.78, halfW - 2.6, floorTopLocal + 0.57, -halfD + 2.0, mats.timber, true, true);
    addBarrel(interiorGrp, mats, halfW - 1.2, floorTopLocal, -halfD + 0.95);
    addBarrel(interiorGrp, mats, halfW - 2.0, floorTopLocal, -halfD + 0.95);
    addTableAndChairs(interiorGrp, mats, bx, by, bz, rotY, 0.2, floorTopLocal, 0.65, 0.95, collisions);
    addTableAndChairs(interiorGrp, mats, bx, by, bz, rotY, 2.5, floorTopLocal, 1.75, 0.9, collisions);

    const restPos = localToWorld(bx, bz, rotY, halfW - 2.6, -halfD + 2.75);
    interactions.register({
      id: 'tavern_rest',
      position: new THREE.Vector3(restPos.x, by + floorTopLocal + 1.2, restPos.z),
      radius: 3.4,
      getLabel: () => 'Rest by Hearth (Heal + Morning)',
      onInteract: (ctx) => {
        if (ctx.sleep) ctx.sleep('Hearth & Flagon Tavern');
        else {
          ctx.state.heal(ctx.state.maxHp);
          ctx.state.stamina = ctx.state.maxStamina;
          ctx.state.advanceToHour(7.5);
          ctx.audio.playChime(392);
          ctx.ui.showToast('Rested warmly at the Hearth & Flagon. HP & SP restored!');
        }
      }
    });
  } else if (type === 'apothecary') {
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.08), new THREE.MeshStandardMaterial({ map: textures.signApothecary, roughness: 0.6 }));
    signBoard.position.set(0, floorTopLocal + 3.25, halfD + porchD + 0.35);
    g.add(signBoard);
    addTableAndChairs(interiorGrp, mats, bx, by, bz, rotY, 0.85, floorTopLocal, 0.25, 0.88, collisions);
    const apPos = localToWorld(bx, bz, rotY, 0.85, 0.25);
    interactions.register({
      id: 'apothecary_brew',
      position: new THREE.Vector3(apPos.x, by + floorTopLocal + 1.2, apPos.z),
      radius: 3.4,
      getLabel: () => 'Gather Healing Tonic (10 Gold)',
      onInteract: (ctx) => {
        if (ctx.state.gold >= 10) {
          ctx.state.gold -= 10;
          ctx.state.addItem('tonic', 1);
          ctx.audio.playChime(659.25);
          ctx.ui.showToast('Purchased Mossleaf Healing Tonic!');
        } else ctx.ui.showToast('Need 10 gold for a Healing Tonic.');
      }
    });
  } else {
    addTableAndChairs(interiorGrp, mats, bx, by, bz, rotY, 0.65, floorTopLocal, 0.25, 0.86, collisions);
  }

  // Real wooden staircase with side banister climbing cleanly up into the stairwell cutout!
  const stairSteps = 7;
  for (let s = 0; s < stairSteps; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.44), mats.timber);
    step.position.set(halfW - 1.15, floorTopLocal + 0.24 + s * 0.44, -halfD + 1.0 + s * 0.4);
    interiorGrp.add(step);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 3.6), mats.timber);
  rail.position.set(halfW - 1.72, floorTopLocal + 2.25, -halfD + 2.2);
  rail.rotation.x = 0.78;
  interiorGrp.add(rail);

  if (interiorLODs) {
    interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  }
  return g;
}

// Open-sided Blacksmith Forge Workshop with full solid colliders!
export function buildBlacksmithWorkshop({ bx, by, bz, rotY = 0, mats, textures, collisions, interactions, fireLights, lightPool, smokeEmitters, interiorLODs }) {
  const g = new THREE.Group();
  g.name = 'Ironbrook Forge';
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const W = 9.0;
  const D = 6.8;
  const floorH = 0.2;

  addBoxPart(g, bx, by, bz, rotY, null, W, floorH + 0.8, D, 0, floorH * 0.5 - 0.4, 0, mats.stone, false, false);
  collisions.addFlatDeck(bx, bz, W * 0.5, D * 0.5, rotY, by + floorH + 0.05);

  addBoxPart(g, bx, by, bz, rotY, collisions, W, 3.2, 0.4, 0, floorH + 1.6, -D * 0.5 + 0.2, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.4, 3.2, D * 0.65, -W * 0.5 + 0.2, floorH + 1.6, -D * 0.16, mats.stone);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.4, 3.2, D * 0.65, W * 0.5 - 0.2, floorH + 1.6, -D * 0.16, mats.stone);

  for (const sx of [-W * 0.5 + 0.2, W * 0.5 - 0.2]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), mats.timber);
    p.position.set(sx, floorH + 1.6, D * 0.5 - 0.2);
    p.castShadow = true;
    g.add(p);
  }
  addGableRoof(g, W, D, floorH + 3.2, 2.8, mats.slate, mats.timber, 0.72);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.08), new THREE.MeshStandardMaterial({ map: textures.signForge, roughness: 0.6 }));
  sign.position.set(0, floorH + 3.15, D * 0.5 + 0.35);
  g.add(sign);

  // Solid furnace + glowing coals + chimney
  addBoxPart(g, bx, by, bz, rotY, collisions, 2.4, 2.1, 1.5, -2.2, floorH + 1.05, -1.7, mats.stone, true, true);
  const flue = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.2, 1.0), mats.stone);
  flue.position.set(-2.2, floorH + 4.4, -1.75);
  const coals = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.55), mats.ember);
  coals.position.set(-2.2, floorH + 0.95, -0.88);
  const flame = createRealisticFlame({ width: 1.05, height: 1.15, withEmbers: true, withSmoke: true, emberCount: 12 });
  flame.position.set(-2.2, floorH + 1.02, -0.88);
  const fW = localToWorld(bx, bz, rotY, -2.2, -0.2);
  if (lightPool) {
    lightPool.registerSource({ position: new THREE.Vector3(fW.x, by + floorH + 1.65, fW.z), color: '#ff7e29', intensity: 9.0, distance: 15, decay: 1.4, kind: 'fire', flickerPhase: 1.2 });
  }
  fireLights.push({ flame, phase: 1.2 });
  g.add(flue, coals, flame);
  const smW = localToWorld(bx, bz, rotY, -2.2, -1.75);
  smokeEmitters.push({ x: smW.x, y: by + floorH + 7.2, z: smW.z });

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.68, 9), mats.timber);
  stump.position.set(0.2, floorH + 0.34, 0.15);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.38), mats.iron);
  anvil.position.set(0.2, floorH + 0.85, 0.15);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), mats.iron);
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(0.78, floorH + 0.88, 0.15);
  interiorGrp.add(stump, anvil, horn);
  const aWp = localToWorld(bx, bz, rotY, 0.2, 0.15);
  collisions.addCylinder(aWp.x, aWp.z, 0.65, by + floorH, by + floorH + 1.2);

  addBoxPart(interiorGrp, bx, by, bz, rotY, collisions, 2.6, 0.88, 0.85, 2.5, floorH + 0.44, -1.8, mats.timber, true, true);
  addBoxPart(interiorGrp, bx, by, bz, rotY, collisions, 1.5, 0.62, 0.72, 2.7, floorH + 0.31, 1.2, mats.timber, true, true);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.54), new THREE.MeshStandardMaterial({ color: '#1b5060', roughness: 0.12, metalness: 0.4 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(2.7, floorH + 0.64, 1.2);
  interiorGrp.add(water);
  addLantern(g, mats, bx, by, bz, rotY, 0, floorH + 3.05, D * 0.5 - 0.5, lightPool);
  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 1.5, bz) });

  const anvilW = localToWorld(bx, bz, rotY, 0.2, 0.15);
  interactions.register({
    id: 'forge_anvil',
    position: new THREE.Vector3(anvilW.x, by + floorH + 1.1, anvilW.z),
    radius: 3.4,
    getLabel: (ctx) => ctx.state.weaponTier < 2 ? 'Temper Blade (1 Aether Crystal)' : 'Forge Blade (Already Tempered)',
    onInteract: (ctx) => {
      if (ctx.state.weaponTier >= 2) {
        ctx.ui.showToast('Your Aether-Tempered Blade gleams brightly.');
        return;
      }
      if (ctx.state.crystals >= 1) {
        ctx.state.crystals -= 1;
        ctx.state.weaponTier = 2;
        ctx.state.weaponName = 'Aether-Tempered Blade';
        ctx.audio.playHit(true);
        ctx.audio.playChime(587.33);
        ctx.ui.showToast('Forged Aether-Tempered Blade! Skill & sword damage boosted!');
      } else ctx.ui.showToast('Bring 1 Aether Crystal from the cliffs or cavern to temper your blade.');
    }
  });

  return g;
}

export function buildStables({ bx, by, bz, rotY = 0, mats, collisions, lightPool }) {
  const g = new THREE.Group();
  g.name = 'Riverbend Stables';
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;

  const W = 12.0;
  const D = 7.4;
  addBoxPart(g, bx, by, bz, rotY, collisions, W, 3.3, 0.36, 0, 1.65, -D * 0.5, mats.timber);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.36, 3.3, D, -W * 0.5, 1.65, 0, mats.timber);
  addBoxPart(g, bx, by, bz, rotY, collisions, 0.36, 3.3, D, W * 0.5, 1.65, 0, mats.timber);
  for (const sx of [-2.0, 2.0]) {
    addBoxPart(g, bx, by, bz, rotY, collisions, 0.2, 1.45, 3.8, sx, 0.72, -1.6, mats.timber);
  }
  addGableRoof(g, W, D, 3.3, 3.1, mats.thatch, mats.timber, 0.75);
  for (const hx of [-4.1, 0, 4.1]) {
    const straw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 3.0), mats.hay);
    straw.position.set(hx, 0.07, -1.9);
    const bale = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.8), mats.hay);
    bale.position.set(hx - 0.8, 0.36, -2.7);
    g.add(straw, bale);
  }
  addBoxPart(g, bx, by, bz, rotY, collisions, 2.8, 0.65, 0.8, 4.5, 0.32, 6.2, mats.timber, true, true);
  const wFill = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.6), new THREE.MeshStandardMaterial({ color: '#2b6b78', roughness: 0.12 }));
  wFill.rotation.x = -Math.PI / 2;
  wFill.position.set(4.5, 0.66, 6.2);
  g.add(wFill);
  addLantern(g, mats, bx, by, bz, rotY, 0, 3.1, D * 0.5 - 0.3, lightPool);

  const pW = 14, pD = 10;
  const fenceSegment = (fx, fz, len, horiz) => {
    const posts = Math.max(2, Math.floor(len / 2.8) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1) - 0.5;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.16), mats.timber);
      p.position.set(fx + (horiz ? t * len : 0), 0.62, fz + (horiz ? 0 : t * len));
      g.add(p);
    }
    for (const ry of [0.48, 0.95]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : 0.1, 0.1, horiz ? 0.1 : len), mats.timber);
      rail.position.set(fx, ry, fz);
      g.add(rail);
    }
    const wp = localToWorld(bx, bz, rotY, fx, fz);
    collisions.addBox({ cx: wp.x, cz: wp.z, halfW: horiz ? len * 0.5 : 0.14, halfD: horiz ? 0.14 : len * 0.5, rotY, minY: by, maxY: by + 1.3 });
  };
  fenceSegment(-pW * 0.5, pD * 0.5 + 3.8, pD, false);
  fenceSegment(pW * 0.5, pD * 0.5 + 3.8, pD, false);
  fenceSegment(-3.8, pD + 3.8, 6.4, true);
  fenceSegment(4.6, pD + 3.8, 4.8, true);

  return g;
}

// =========================================================================
// NEW ARCHITECTURAL DESIGN 1: Round-Turret Sage / Bard Tower House
// Cylindrical dressed-stone turret wing + steep conical roof (teal or burgundy) +
// timber balcony + arched openable door + glowing hearth & interactive bed!
// =========================================================================
export function buildRoundTurretHouse({
  name,
  bx,
  by,
  bz,
  rotY = 0,
  roofColor = '#28525c',
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    map: mats.slate.map,
    normalMap: mats.slate.normalMap,
    roughnessMap: mats.slate.roughnessMap,
    aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.85,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.72,
    metalness: 0.08,
    clearcoat: 0.0,
    clearcoatRoughness: 0.25
  });

  const floorTop = 0.3;
  const W = 7.4, D = 6.6, H = 3.8;
  const halfW = W * 0.5, halfD = D * 0.5;
  const doorW = 1.5, doorH = 2.45;
  const wallT = 0.42;

  // Stone foundation plinth + oak floor
  addBoxPart(g, bx, by, bz, rotY, null, W + 0.55, 0.32, D + 0.55, 0, 0.14, 0, mats.stone, true, true);
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, 0.06, D - 0.15), mats.floor);
  floorMesh.position.y = floorTop;
  floorMesh.receiveShadow = true;
  g.add(floorMesh);
  collisions.addFlatDeck(bx, bz, halfW - 0.1, halfD - 0.1, rotY, by + floorTop + 0.03);

  // Interior camera zone for smooth auto-zoom
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: halfW - 0.45, halfD: halfD - 0.45, rotY, minY: by + floorTop, maxY: by + floorTop + H - 0.1, maxCamDist: 3.8 });
  }

  // Hollow plaster walls with front doorway
  addBoxPart(g, bx, by, bz, rotY, collisions, W, H, wallT, 0, floorTop + H * 0.5, -halfD + wallT * 0.5, mats.plaster, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, -halfW + wallT * 0.5, floorTop + H * 0.5, 0, mats.plaster, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, halfW - wallT * 0.5, floorTop + H * 0.5, 0, mats.plaster, true, true);
  const sideW = (W - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, sideW, H, wallT, -doorW * 0.5 - sideW * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.plaster, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, sideW, H, wallT, doorW * 0.5 + sideW * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.plaster, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.06, H - doorH, wallT, 0, floorTop + doorH + (H - doorH) * 0.5, halfD - wallT * 0.5, mats.plaster, true, true);

  // Dark oak corner pilasters & belt trim
  for (const cx of [-halfW, halfW]) {
    for (const cz of [-halfD, halfD]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, H + 0.25, 0.32), mats.timberDark);
      p.position.set(cx, floorTop + H * 0.5, cz);
      p.castShadow = true;
      g.add(p);
    }
  }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.28, 0.24, D + 0.28), mats.timberDark);
  belt.position.y = floorTop + H;
  g.add(belt);

  // Openable oak door
  addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, halfD - wallT * 0.5, doorW, doorH, name, collisions, interactions, doorsList, false);
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });

  // Steep main gabled roof
  addGableRoof(g, W + 0.3, D + 0.3, floorTop + H + 0.1, 3.2, roofMat, mats.timberDark, 0.72);

  // SIGNATURE CYLINDRICAL ROUND TURRET attached to east corner with conical spire & finial!
  const tX = halfW + 0.95, tZ = -halfD + 1.65;
  const tR = 2.05, tH = 6.9;
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(tR + 0.18, tR + 0.32, 0.85, 18), mats.stone);
  tBase.position.set(tX, 0.42, tZ);
  tBase.castShadow = true;
  const tBody = new THREE.Mesh(new THREE.CylinderGeometry(tR, tR + 0.06, tH, 18), mats.stone);
  tBody.position.set(tX, 0.85 + tH * 0.5, tZ);
  tBody.castShadow = true;
  const tCollar = new THREE.Mesh(new THREE.CylinderGeometry(tR + 0.28, tR + 0.1, 0.42, 18), mats.timberDark);
  tCollar.position.set(tX, 0.85 + tH, tZ);
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(tR + 0.65, 4.4, 18), roofMat);
  tRoof.position.set(tX, 0.85 + tH + 2.35, tZ);
  tRoof.castShadow = true;
  const tFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.35, 6), mats.brass);
  tFinial.position.set(tX, 0.85 + tH + 4.95, tZ);
  const tOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.brass);
  tOrb.position.set(tX, 0.85 + tH + 5.15, tZ);
  g.add(tBase, tBody, tCollar, tRoof, tFinial, tOrb);
  const tw = localToWorld(bx, bz, rotY, tX, tZ);
  collisions.addCylinder(tw.x, tw.z, tR + 0.12, by, by + tH + 1);

  // Curved turret glow windows + front lantern + window boxes
  for (const ang of [0, Math.PI * 0.5, -Math.PI * 0.45]) {
    const wx = tX + Math.sin(ang) * (tR + 0.04);
    const wz = tZ + Math.cos(ang) * (tR + 0.04);
    addWindow(g, mats, wx, 5.2, wz, ang, 0.72, 1.25, -0.05);
  }
  addWindow(g, mats, -2.05, floorTop + 1.85, halfD + 0.05, 0, 1.05, 1.15, -0.35);
  addWindow(g, mats, 2.05, floorTop + 1.85, halfD + 0.05, 0, 1.05, 1.15, -0.35);
  addLantern(g, mats, bx, by, bz, rotY, 1.15, floorTop + 2.55, halfD + 0.55, lightPool);

  // Stone chimney + smoke
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.6, 0.98), mats.stone);
  chim.position.set(-halfW + 0.8, floorTop + H + 2.6, -halfD + 0.9);
  chim.castShadow = true;
  g.add(chim);
  const cw = localToWorld(bx, bz, rotY, -halfW + 0.8, -halfD + 0.9);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + floorTop + H + 4.0, z: cw.z });

  // Warm cozy interior: rug, dining table, chairs, shelf+jars, chandelier, fireplace & interactive bed!
  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, floorTop + H - 0.15, 0.1, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.3, floorTop, -halfD + 0.95, fireLights, lightPool, collisions);
  addInteractiveBed(interiorGrp, mats, bx, by, bz, rotY, halfW - 1.35, floorTop, -halfD + 1.5, 0, name, mats.fabricRed, collisions, interactions);
  addFurnishedLivingSet(interiorGrp, mats, bx, by, bz, rotY, -0.5, floorTop, 0.8, 2.8, 2.1, -halfD + 0.6, collisions);

  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}

// =========================================================================
// NEW ARCHITECTURAL DESIGN 3: Octagonal Royal Guild Pavilion Manor
// 8-sided stone & dark-timber base, steep octagonal dome roof with brass
// lantern cupola, pillared wraparound veranda, glowing hearth & bed!
// =========================================================================
export function buildOctagonManor({
  name,
  bx,
  by,
  bz,
  rotY = 0,
  roofColor = '#2d5c55',
  wallColor = '#d8cbb4',
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    map: mats.slate.map, normalMap: mats.slate.normalMap, roughnessMap: mats.slate.roughnessMap, aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.85, roughness: 0.66, metalness: 0.12, clearcoat: 0.0
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: mats.plaster.map, normalMap: mats.plaster.normalMap, roughnessMap: mats.plaster.roughnessMap, aoMap: mats.plaster.aoMap,
    aoMapIntensity: 0.72, roughness: 0.9
  });

  const floorTop = 0.34;
  const R = 4.9, H = 3.9;
  const doorW = 1.65, doorH = 2.5;

  // Wide octagonal stone terrace + oak floor
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.35, R + 1.6, 0.36, 8), mats.stone);
  plinth.position.y = 0.16;
  plinth.rotation.y = Math.PI / 8;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);
  collisions.addFlatDeck(bx, bz, R + 0.8, R + 0.8, rotY, by + floorTop + 0.03);
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: R - 1.1, halfD: R - 1.1, rotY, minY: by + floorTop, maxY: by + floorTop + H, maxCamDist: 4.1 });
  }

  // Hollow 8-sided outer wall ring (leave front +Z face open for doorway!)
  const sideLen = 2 * R * Math.sin(Math.PI / 8);
  const apothem = R * Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const wx = Math.sin(a) * apothem;
    const wz = Math.cos(a) * apothem;
    if (i === 0) {
      // Front doorway face
      const sw = (sideLen - doorW) * 0.5;
      if (sw > 0.1) {
        addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, 0.4, -doorW * 0.5 - sw * 0.5, floorTop + H * 0.5, wz, wallMat, true, true);
        addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, 0.4, doorW * 0.5 + sw * 0.5, floorTop + H * 0.5, wz, wallMat, true, true);
      }
      addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.1, H - doorH, 0.4, 0, floorTop + doorH + (H - doorH) * 0.5, wz, wallMat, true, true);
      addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, wz, doorW, doorH, name, collisions, interactions, doorsList, true);
      doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });
    } else {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(sideLen + 0.18, H, 0.42), i % 2 === 1 ? mats.stone : wallMat);
      seg.position.set(wx, floorTop + H * 0.5, wz);
      seg.rotation.y = a;
      seg.castShadow = true;
      seg.receiveShadow = true;
      g.add(seg);
      const wp = localToWorld(bx, bz, rotY, wx, wz);
      collisions.addBox({ cx: wp.x, cz: wp.z, halfW: sideLen * 0.5 + 0.05, halfD: 0.24, rotY: rotY + a, minY: by, maxY: by + H + 0.5 });
      if (i % 2 === 0) addWindow(g, mats, wx + Math.sin(a) * 0.24, floorTop + 1.95, wz + Math.cos(a) * 0.24, a, 1.05, 1.35, -0.4);
    }
    // Corner oak veranda pillars supporting broad eaves
    const ca = a + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, H + 0.15, 7), mats.timberDark);
    col.position.set(Math.sin(ca) * (R + 0.92), floorTop + H * 0.5, Math.cos(ca) * (R + 0.92));
    col.castShadow = true;
    g.add(col);
  }

  // Dramatic 8-sided pagoda/pavilion roof + gilded lantern cupola!
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(R + 1.95, 2.85, 8), roofMat);
  lowerRoof.position.y = floorTop + H + 1.35;
  lowerRoof.rotation.y = Math.PI / 8;
  lowerRoof.castShadow = true;
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.48, 1.55, 8), wallMat);
  cupola.position.y = floorTop + H + 2.95;
  const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.9, 8), roofMat);
  cupRoof.position.y = floorTop + H + 4.65;
  cupRoof.castShadow = true;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.4, 6), mats.brass);
  spire.position.y = floorTop + H + 6.1;
  g.add(lowerRoof, cupola, cupRoof, spire);

  addLantern(g, mats, bx, by, bz, rotY, -1.45, floorTop + 2.65, apothem + 0.95, lightPool);
  addLantern(g, mats, bx, by, bz, rotY, 1.45, floorTop + 2.65, apothem + 0.95, lightPool);

  // Interior chandelier, glowing fireplace, cozy bed + furnished living set
  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, floorTop + H - 0.15, 0, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, 0, floorTop, -apothem + 0.95, fireLights, lightPool, collisions);
  addInteractiveBed(interiorGrp, mats, bx, by, bz, rotY, 2.15, floorTop, -1.5, Math.PI * 0.25, name, mats.fabricRed, collisions, interactions);
  addFurnishedLivingSet(interiorGrp, mats, bx, by, bz, rotY, -1.1, floorTop, 0.85, 2.8, 2.4, null, collisions);

  const cw = localToWorld(bx, bz, rotY, 0, -apothem + 0.95);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + floorTop + H + 3.2, z: cw.z });
  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}

// =========================================================================
// NEW ARCHITECTURAL DESIGN 4: Tall 3-Story Stepped-Gable Noble Townhouse
// Medieval stepped stone front/back gables, tall shuttered bay windows,
// wrought-iron balcony, recessed oak door, fireplace & interactive bed!
// =========================================================================
export function buildSteppedTownhouse({
  name,
  bx,
  by,
  bz,
  rotY = 0,
  roofColor = '#364d63',
  wallColor = '#dfd2bc',
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    map: mats.slate.map, normalMap: mats.slate.normalMap, roughnessMap: mats.slate.roughnessMap, aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.85, roughness: 0.72, metalness: 0.08, clearcoat: 0.0
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: mats.plaster.map, normalMap: mats.plaster.normalMap, roughnessMap: mats.plaster.roughnessMap, aoMap: mats.plaster.aoMap,
    aoMapIntensity: 0.72, roughness: 0.9
  });

  const floorTop = 0.3;
  const W = 6.8, D = 8.4, H = 3.5;
  const halfW = W * 0.5, halfD = D * 0.5;
  const doorW = 1.45, doorH = 2.4;
  const wallT = 0.42;

  addBoxPart(g, bx, by, bz, rotY, null, W + 0.5, 0.32, D + 0.5, 0, 0.14, 0, mats.stone, true, true);
  const fMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, 0.06, D - 0.15), mats.floor);
  fMesh.position.y = floorTop;
  fMesh.receiveShadow = true;
  g.add(fMesh);
  collisions.addFlatDeck(bx, bz, halfW - 0.1, halfD - 0.1, rotY, by + floorTop + 0.03);
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: halfW - 0.45, halfD: halfD - 0.45, rotY, minY: by + floorTop, maxY: by + floorTop + H, maxCamDist: 3.6 });
  }

  // Ground stone walls + openable door
  addBoxPart(g, bx, by, bz, rotY, collisions, W, H, wallT, 0, floorTop + H * 0.5, -halfD + wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, -halfW + wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, halfW - wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  const sw = (W - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, -doorW * 0.5 - sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, doorW * 0.5 + sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.08, H - doorH, wallT, 0, floorTop + doorH + (H - doorH) * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, halfD - wallT * 0.5, doorW, doorH, name, collisions, interactions, doorsList, false);
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });

  // Tall 2nd + 3rd floor noble facade
  const uy = floorTop + H;
  const uH = 4.65;
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(W + 0.25, uH, D + 0.2), wallMat);
  upperBox.position.y = uy + uH * 0.5;
  upperBox.castShadow = true;
  upperBox.receiveShadow = true;
  g.add(upperBox);

  // Horizontal timber string-courses
  for (const sy of [uy, uy + 2.35, uy + uH]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.45, 0.2, D + 0.35), mats.timberDark);
    band.position.y = sy;
    g.add(band);
  }

  // Steep lengthwise gable roof
  const rGroup = new THREE.Group();
  rGroup.rotation.y = Math.PI / 2;
  addGableRoof(rGroup, D + 0.3, W + 0.3, uy + uH, 2.95, roofMat, mats.timberDark, 0.45);
  g.add(rGroup);

  // SIGNATURE STEPPED MEDIEVAL FRONT & BACK GABLE PARAPETS!
  for (const fz of [halfD + 0.14, -halfD - 0.14]) {
    const steps = [
      [W + 0.35, 0.85],
      [W * 0.78, 0.9],
      [W * 0.54, 0.9],
      [W * 0.3, 0.95],
      [1.05, 0.85]
    ];
    let sy = uy + uH + 0.25;
    for (const [swStep, shStep] of steps) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(swStep, shStep, 0.38), mats.stone);
      b.position.set(0, sy + shStep * 0.5, fz);
      b.castShadow = true;
      g.add(b);
      sy += shStep;
    }
  }

  // Tall shuttered windows + front wrought-iron Juliette balcony
  for (const wy of [uy + 1.15, uy + 3.45]) {
    for (const wx of [-1.65, 1.65]) {
      addWindow(g, mats, wx, wy, halfD + 0.12, 0, 1.0, 1.35, -0.35);
      addWindow(g, mats, wx, wy, -halfD - 0.12, Math.PI, 1.0, 1.35, -0.35);
    }
  }
  const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 0.85), mats.stone);
  balcFloor.position.set(0, uy + 0.15, halfD + 0.5);
  const balcRail = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 0.08), mats.iron);
  balcRail.position.set(0, uy + 1.05, halfD + 0.88);
  g.add(balcFloor, balcRail);
  for (let bxP = -1.75; bxP <= 1.75; bxP += 0.44) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.88, 0.05), mats.iron);
    bar.position.set(bxP, uy + 0.6, halfD + 0.88);
    g.add(bar);
  }
  addLantern(g, mats, bx, by, bz, rotY, 1.15, floorTop + 2.45, halfD + 0.55, lightPool);

  // Side chimney + smoke
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 0.9), mats.stone);
  chim.position.set(-halfW + 0.5, uy + uH + 2.4, -0.8);
  chim.castShadow = true;
  g.add(chim);
  const cw = localToWorld(bx, bz, rotY, -halfW + 0.5, -0.8);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + uy + uH + 4.1, z: cw.z });

  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, uy - 0.15, 0, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.25, floorTop, -1.2, fireLights, lightPool, collisions);
  addInteractiveBed(interiorGrp, mats, bx, by, bz, rotY, halfW - 1.3, floorTop, -halfD + 1.6, 0, name, mats.fabricRed, collisions, interactions);
  addFurnishedLivingSet(interiorGrp, mats, bx, by, bz, rotY, -0.3, floorTop, 1.3, 2.8, 2.4, -halfD + 0.62, collisions);

  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}

// =========================================================================
// NEW ARCHITECTURAL DESIGN 5: Arched-Arcade Stone Cloister Courtyard House
// Broad warm ashlar residence with 3-arch covered stone loggia, shallow
// hipped roof, iron wall sconces, glowing windows, fireplace & bed!
// =========================================================================
export function buildArchedCourtyardHouse({
  name,
  bx,
  by,
  bz,
  rotY = 0,
  roofColor = '#8d4834',
  wallColor = '#d5c7b0',
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    map: mats.slate.map, normalMap: mats.slate.normalMap, roughnessMap: mats.slate.roughnessMap, aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.85, roughness: 0.72, metalness: 0.06, clearcoat: 0.0
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: mats.plaster.map, normalMap: mats.plaster.normalMap, roughnessMap: mats.plaster.roughnessMap, aoMap: mats.plaster.aoMap,
    aoMapIntensity: 0.72, roughness: 0.9
  });

  const floorTop = 0.3;
  const W = 10.2, D = 6.8, H = 3.85;
  const halfW = W * 0.5, halfD = D * 0.5;
  const doorW = 1.65, doorH = 2.5;
  const wallT = 0.44;
  const loggiaD = 2.35;

  // Extended stone cloister platform
  addBoxPart(g, bx, by, bz, rotY, null, W + 0.6, 0.32, D + loggiaD + 0.5, 0, 0.14, loggiaD * 0.5, mats.stone, true, true);
  const fMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, 0.06, D - 0.15), mats.floor);
  fMesh.position.y = floorTop;
  fMesh.receiveShadow = true;
  g.add(fMesh);
  collisions.addFlatDeck(bx, bz, halfW - 0.1, halfD + loggiaD * 0.5, rotY, by + floorTop + 0.03);
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: halfW - 0.45, halfD: halfD - 0.45, rotY, minY: by + floorTop, maxY: by + floorTop + H, maxCamDist: 4.2 });
  }

  // Hollow main stone hall walls + front door
  addBoxPart(g, bx, by, bz, rotY, collisions, W, H, wallT, 0, floorTop + H * 0.5, -halfD + wallT * 0.5, wallMat, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, -halfW + wallT * 0.5, floorTop + H * 0.5, 0, wallMat, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, halfW - wallT * 0.5, floorTop + H * 0.5, 0, wallMat, true, true);
  const sw = (W - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, -doorW * 0.5 - sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, wallMat, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, doorW * 0.5 + sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, wallMat, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.08, H - doorH, wallT, 0, floorTop + doorH + (H - doorH) * 0.5, halfD - wallT * 0.5, wallMat, true, true);
  addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, halfD - wallT * 0.5, doorW, doorH, name, collisions, interactions, doorsList, true);
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });

  // SIGNATURE 4-PILLAR, 3-ARCH FRONT STONE LOGGIA COLONNADE!
  const lz = halfD + loggiaD - 0.3;
  for (let i = 0; i < 4; i++) {
    const px = -halfW + 0.45 + (i / 3) * (W - 0.9);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, H - 0.25, 0.48), mats.stone);
    col.position.set(px, floorTop + (H - 0.25) * 0.5, lz);
    col.castShadow = true;
    g.add(col);
    const wp = localToWorld(bx, bz, rotY, px, lz);
    collisions.addBox({ cx: wp.x, cz: wp.z, halfW: 0.28, halfD: 0.28, rotY, minY: by, maxY: by + H });
    if (i < 3) {
      const span = (W - 0.9) / 3;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(span * 0.5, 0.22, 7, 14, Math.PI), mats.stone);
      arch.position.set(px + span * 0.5, floorTop + H - 1.55, lz);
      arch.castShadow = true;
      g.add(arch);
    }
  }
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.38, 0.65), mats.stone);
  entablature.position.set(0, floorTop + H - 0.05, lz);
  g.add(entablature);

  // Broad shallow pyramid/hip roof spanning BOTH hall and stone loggia!
  const hipGeo = new THREE.ConeGeometry(Math.max(W, D + loggiaD) * 0.72, 3.05, 4);
  hipGeo.rotateY(Math.PI / 4);
  const hipRoof = new THREE.Mesh(hipGeo, roofMat);
  hipRoof.scale.set(1.12, 1.0, 0.92);
  hipRoof.position.set(0, floorTop + H + 1.48, loggiaD * 0.48);
  hipRoof.castShadow = true;
  g.add(hipRoof);

  // Front windows & twin lanterns inside arched arcade
  for (const wx of [-3.1, 3.1]) {
    addWindow(g, mats, wx, floorTop + 1.95, halfD + 0.05, 0, 1.2, 1.35, -0.4);
    addWindow(g, mats, wx, floorTop + 1.95, -halfD - 0.05, Math.PI, 1.2, 1.35, -0.4);
  }
  addLantern(g, mats, bx, by, bz, rotY, -1.9, floorTop + 2.55, lz - 0.38, lightPool);
  addLantern(g, mats, bx, by, bz, rotY, 1.9, floorTop + 2.55, lz - 0.38, lightPool);

  // Chimney + smoke
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.7, 1.0), mats.stone);
  chim.position.set(-halfW + 1.1, floorTop + H + 2.4, -halfD + 1.2);
  chim.castShadow = true;
  g.add(chim);
  const cw = localToWorld(bx, bz, rotY, -halfW + 1.1, -halfD + 1.2);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + floorTop + H + 3.9, z: cw.z });

  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, floorTop + H - 0.15, 0.1, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.35, floorTop, -halfD + 0.95, fireLights, lightPool, collisions);
  addInteractiveBed(interiorGrp, mats, bx, by, bz, rotY, halfW - 1.5, floorTop, -halfD + 1.45, 0, name, mats.fabricGreen, collisions, interactions);
  addFurnishedLivingSet(interiorGrp, mats, bx, by, bz, rotY, -0.35, floorTop, 0.85, 3.6, 2.4, -halfD + 0.65, collisions);

  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}

// Shared furnished living set for all 5 new architectural house types
// (woven rug, oak dining table, 2 chairs with solid colliders, candle, and back wall shelf with jars!)
function addFurnishedLivingSet(parent, mats, bx, by, bz, rotY, lx, floorTop, lz, rugW, rugD, shelfZ, collisions) {
  const rug = new THREE.Mesh(new THREE.BoxGeometry(rugW, 0.025, rugD), mats.rugPattern);
  rug.position.set(lx, floorTop + 0.015, lz);
  rug.receiveShadow = true;
  parent.add(rug);

  // Dining table
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.88), mats.timber);
  tTop.position.set(lx, floorTop + 0.78, lz);
  tTop.castShadow = true;
  parent.add(tTop);
  for (const dx of [-0.6, 0.6]) {
    for (const dz of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), mats.timberDark);
      leg.position.set(lx + dx, floorTop + 0.38, lz + dz);
      parent.add(leg);
    }
  }
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 6), mats.ceramic);
  candle.position.set(lx + 0.25, floorTop + 0.92, lz);
  parent.add(candle);
  const tw = localToWorld(bx, bz, rotY, lx, lz);
  collisions.addBox({ cx: tw.x, cz: tw.z, halfW: 0.74, halfD: 0.46, rotY, minY: by + floorTop, maxY: by + floorTop + 1.0 });

  // Flanking carved wooden chairs
  for (const sx of [-0.95, 0.95]) {
    const ch = new THREE.Group();
    ch.position.set(lx + sx, floorTop, lz);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), mats.timberDark);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.42), mats.timberDark);
    back.position.set(sx > 0 ? 0.18 : -0.18, 0.74, 0);
    ch.add(seat, back);
    for (const cx of [-0.16, 0.16]) {
      for (const cz of [-0.16, 0.16]) {
        const cl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), mats.timberDark);
        cl.position.set(cx, 0.23, cz);
        ch.add(cl);
      }
    }
    parent.add(ch);
  }

  // Wall shelf + ceramic jars when flat back wall present
  if (shelfZ !== null) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.42), mats.timberDark);
    shelf.position.set(0.35, floorTop + 1.52, shelfZ);
    parent.add(shelf);
    for (let j = 0; j < 4; j++) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.24 + (j % 2) * 0.07, 7), mats.ceramic);
      jar.position.set(-0.4 + j * 0.5, floorTop + 1.71, shelfZ);
      parent.add(jar);
    }
  }
}

// =========================================================================
// NEW ARCHITECTURAL DESIGN 2: Twin-Gable Timber & Terracotta Courtyard Villa
// Warm stone ground floor, cream half-timbered upper overhang, dual intersecting
// gable roofs, recessed doorway awning, flower boxes & cozy furnished interior!
// =========================================================================
export function buildTwinGableVilla({
  name,
  bx,
  by,
  bz,
  rotY = 0,
  roofColor = '#8f4632',
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    map: mats.slate.map,
    normalMap: mats.slate.normalMap,
    roughnessMap: mats.slate.roughnessMap,
    aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.85,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.74,
    metalness: 0.05,
    clearcoat: 0.0,
    clearcoatRoughness: 0.24
  });

  const floorTop = 0.3;
  const W = 9.4, D = 7.4, H = 3.55;
  const halfW = W * 0.5, halfD = D * 0.5;
  const doorW = 1.65, doorH = 2.45;
  const wallT = 0.42;

  // Stone base & oak floor
  addBoxPart(g, bx, by, bz, rotY, null, W + 0.6, 0.32, D + 0.6, 0, 0.14, 0, mats.stone, true, true);
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, 0.06, D - 0.15), mats.floor);
  floorMesh.position.y = floorTop;
  floorMesh.receiveShadow = true;
  g.add(floorMesh);
  collisions.addFlatDeck(bx, bz, halfW - 0.1, halfD - 0.1, rotY, by + floorTop + 0.03);
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: halfW - 0.45, halfD: halfD - 0.45, rotY, minY: by + floorTop, maxY: by + floorTop + H - 0.1, maxCamDist: 4.1 });
  }

  // Warm stone ground-floor walls
  addBoxPart(g, bx, by, bz, rotY, collisions, W, H, wallT, 0, floorTop + H * 0.5, -halfD + wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, -halfW + wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, halfW - wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  const sideW = (W - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, sideW, H, wallT, -doorW * 0.5 - sideW * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, sideW, H, wallT, doorW * 0.5 + sideW * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.08, H - doorH, wallT, 0, floorTop + doorH + (H - doorH) * 0.5, halfD - wallT * 0.5, mats.stone, true, true);

  // Overhanging upper cream-plaster half-timber story
  const uy = floorTop + H;
  const uH = 2.65;
  const uW = W + 0.65, uD = D + 0.55;
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(uW, uH, uD), mats.plaster);
  upperBox.position.y = uy + uH * 0.5;
  upperBox.castShadow = true;
  upperBox.receiveShadow = true;
  g.add(upperBox);
  for (const bxPos of [-uW * 0.49, -uW * 0.16, uW * 0.16, uW * 0.49]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, uH + 0.1, 0.24), mats.timberDark);
    beam.position.set(bxPos, uy + uH * 0.5, uD * 0.5 + 0.04);
    g.add(beam);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(uW + 0.16, 0.24, uD + 0.16), mats.timberDark);
  crossBeam.position.y = uy + 0.08;
  g.add(crossBeam);

  // TWIN INTERSECTING GABLE ROOFS (distinct villa silhouette!)
  addGableRoof(g, uW, uD, uy + uH, 2.95, roofMat, mats.timberDark, 0.7);
  const wingG = new THREE.Group();
  wingG.rotation.y = Math.PI / 2;
  addGableRoof(wingG, uD * 0.88, uW * 0.58, uy + uH + 0.02, 2.85, roofMat, mats.timberDark, 0.55);
  g.add(wingG);

  // Openable door + curved wooden awning + dual flanking lanterns
  addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, halfD - wallT * 0.5, doorW, doorH, name, collisions, interactions, doorsList, false);
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.55), roofMat);
  awning.position.set(0, floorTop + 2.88, halfD + 0.65);
  awning.rotation.x = 0.26;
  awning.castShadow = true;
  g.add(awning);
  addLantern(g, mats, bx, by, bz, rotY, -1.35, floorTop + 2.45, halfD + 0.48, lightPool);
  addLantern(g, mats, bx, by, bz, rotY, 1.35, floorTop + 2.45, halfD + 0.48, lightPool);

  // Ground + upper bright windows with floral planter boxes
  for (const wx of [-2.9, 2.9]) {
    addWindow(g, mats, wx, floorTop + 1.75, halfD + 0.05, 0, 1.15, 1.15, -0.4);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.34), mats.timber);
    box.position.set(wx, floorTop + 1.08, halfD + 0.22);
    g.add(box);
    const flowers = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 0.26), new THREE.MeshStandardMaterial({ color: '#c44658', roughness: 0.9 }));
    flowers.position.set(wx, floorTop + 1.24, halfD + 0.22);
    g.add(flowers);
    addWindow(g, mats, wx, uy + 1.35, uD * 0.5 + 0.05, 0, 1.05, 1.1, -0.32);
  }
  addWindow(g, mats, 0, uy + 1.35, uD * 0.5 + 0.05, 0, 1.25, 1.15, -0.32);

  // Dual stone chimneys (signature twin-chimney villa!)
  for (const sx of [-halfW + 1.0, halfW - 1.0]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.95), mats.stone);
    ch.position.set(sx, uy + uH + 1.9, -halfD + 1.1);
    ch.castShadow = true;
    g.add(ch);
  }
  const cw = localToWorld(bx, bz, rotY, -halfW + 1.0, -halfD + 1.1);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + uy + uH + 3.4, z: cw.z });

  // Interior: chandelier, roaring fireplace, cozy bed + furnished living set!
  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, uy - 0.05, 0.2, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.4, floorTop, -halfD + 0.95, fireLights, lightPool, collisions);
  addInteractiveBed(interiorGrp, mats, bx, by, bz, rotY, halfW - 1.45, floorTop, -halfD + 1.45, 0, name, mats.fabricGreen, collisions, interactions);
  addFurnishedLivingSet(interiorGrp, mats, bx, by, bz, rotY, -0.4, floorTop, 0.9, 3.4, 2.5, -halfD + 0.62, collisions);

  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}

// =========================================================================
// IRONVALE ARMORY — Grand Medieval Weapons Shop (Swords, Spears, Bows, Crossbows!)
// Features: hollow fortified stone-and-timber shop hall, double oak doors,
// hanging crossed-sword wrought-iron sign, outdoor display weapon rack ([E] Shop!),
// interior weapon walls displaying real 3D blades/spears/bows/crossbows, armor stand,
// sales counter ([E] Browse Weapons Shop), glowing hearth & auto-zoom interior!
// =========================================================================
export function buildArmoryShop({
  name = 'Ironvale Armory',
  bx,
  by,
  bz,
  rotY = Math.PI,
  mats,
  collisions,
  interactions,
  doorsList,
  fireLights,
  lightPool,
  smokeEmitters,
  interiorLODs
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(bx, by, bz);
  g.rotation.y = rotY;
  const interiorGrp = new THREE.Group();
  g.add(interiorGrp);

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: '#5b222a',
    map: mats.slate.map,
    normalMap: mats.slate.normalMap,
    roughnessMap: mats.slate.roughnessMap,
    aoMap: mats.slate.aoMap,
    aoMapIntensity: 0.88,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.68,
    metalness: 0.1,
    clearcoat: 0.0,
    clearcoatRoughness: 0.24
  });
  const bannerMat = new THREE.MeshStandardMaterial({ color: '#7a1f28', roughness: 0.88, side: THREE.DoubleSide });
  const steelDisplayMat = new THREE.MeshStandardMaterial({ color: '#dce6ee', roughness: 0.18, metalness: 0.94 });
  const cyanDisplayMat = new THREE.MeshStandardMaterial({ color: '#7af6ff', emissive: '#14c2e8', emissiveIntensity: 1.4, roughness: 0.14, metalness: 0.6 });

  const floorTop = 0.3;
  const W = 9.6, D = 7.6, H = 3.9;
  const halfW = W * 0.5, halfD = D * 0.5;
  const doorW = 2.0, doorH = 2.6;
  const wallT = 0.44;

  // Solid stone foundation + oak floor + front flagstone apron
  addBoxPart(g, bx, by, bz, rotY, null, W + 0.7, 0.32, D + 0.7, 0, 0.14, 0, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, 5.4, 0.16, 2.5, 0, 0.08, halfD + 1.35, mats.stone, false, true);
  const fMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.06, D - 0.16), mats.floor);
  fMesh.position.y = floorTop;
  fMesh.receiveShadow = true;
  g.add(fMesh);
  collisions.addFlatDeck(bx, bz, halfW + 0.1, halfD + 1.1, rotY, by + floorTop + 0.02);
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({ cx: bx, cz: bz, halfW: halfW - 0.45, halfD: halfD - 0.45, rotY, minY: by + floorTop, maxY: by + floorTop + H, maxCamDist: 4.1 });
  }

  // Hollow dressed-stone fortress shop walls + wide openable double doors
  addBoxPart(g, bx, by, bz, rotY, collisions, W, H, wallT, 0, floorTop + H * 0.5, -halfD + wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, -halfW + wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, wallT, H, D, halfW - wallT * 0.5, floorTop + H * 0.5, 0, mats.stone, true, true);
  const sw = (W - doorW) * 0.5;
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, -doorW * 0.5 - sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, collisions, sw, H, wallT, doorW * 0.5 + sw * 0.5, floorTop + H * 0.5, halfD - wallT * 0.5, mats.stone, true, true);
  addBoxPart(g, bx, by, bz, rotY, null, doorW + 0.12, H - doorH, wallT, 0, floorTop + doorH + (H - doorH) * 0.5, halfD - wallT * 0.5, mats.timberDark, true, true);

  addSwingingDoor(g, mats, bx, by + floorTop, bz, rotY, 0, halfD - wallT * 0.5, doorW, doorH, name, collisions, interactions, doorsList, true);
  doorsList[doorsList.length - 1].pivots.forEach((p) => { p.position.y = floorTop; });

  // Heavy oak corner buttresses & overhanging timber gable roof with brass crest finials
  for (const cx of [-halfW, halfW]) {
    for (const cz of [-halfD, halfD]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, H + 0.35, 0.42), mats.timberDark);
      col.position.set(cx, floorTop + H * 0.5, cz);
      col.castShadow = true;
      g.add(col);
    }
  }
  addGableRoof(g, W + 0.6, D + 0.5, floorTop + H + 0.05, 3.6, roofMat, mats.timberDark, 0.85);
  for (const sz of [-halfD - 0.15, halfD + 0.15]) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 1.05, 6), mats.brass);
    fin.position.set(0, floorTop + H + 4.05, sz);
    g.add(fin);
  }

  // Front entrance awning, warm flanking lanterns & crimson Armory banners
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.95), roofMat);
  awning.position.set(0, floorTop + 3.05, halfD + 0.88);
  awning.rotation.x = 0.25;
  awning.castShadow = true;
  g.add(awning);
  for (const lx of [-1.85, 1.85]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 0.18), mats.timberDark);
    post.position.set(lx, floorTop + 1.45, halfD + 1.65);
    post.castShadow = true;
    g.add(post);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.85), bannerMat);
    ban.position.set(lx * 1.65, floorTop + 2.35, halfD + 0.16);
    g.add(ban);
  }
  addLantern(g, mats, bx, by, bz, rotY, -1.55, floorTop + 2.6, halfD + 1.55, lightPool);
  addLantern(g, mats, bx, by, bz, rotY, 1.55, floorTop + 2.6, halfD + 1.55, lightPool);

  // SIGNATURE HANGING CROSSED-SWORDS ARMORY SIGN!
  const signG = new THREE.Group();
  signG.position.set(0, floorTop + 3.72, halfD + 1.52);
  const sBoard = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 14), mats.timberDark);
  sBoard.rotation.x = Math.PI / 2;
  const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 6, 16), mats.brass);
  signG.add(sBoard, sRim);
  for (const dir of [-1, 1]) {
    const swB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.03), steelDisplayMat);
    swB.rotation.z = dir * 0.65;
    swB.position.z = 0.08;
    const swG = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.04), mats.brass);
    swG.rotation.z = dir * 0.65;
    swG.position.set(dir * 0.18, -0.22, 0.08);
    signG.add(swB, swG);
  }
  g.add(signG);

  // Windows flanking the entrance
  for (const wx of [-3.15, 3.15]) {
    addWindow(g, mats, wx, floorTop + 2.0, halfD + 0.06, 0, 1.1, 1.15, -0.4);
  }

  // Chimney + smoke
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.8, 1.05), mats.stone);
  chim.position.set(-halfW + 1.0, floorTop + H + 2.8, -halfD + 1.1);
  chim.castShadow = true;
  g.add(chim);
  const cw = localToWorld(bx, bz, rotY, -halfW + 1.0, -halfD + 1.1);
  if (smokeEmitters) smokeEmitters.push({ x: cw.x, y: by + floorTop + H + 4.3, z: cw.z });

  // Helper to build a sleek decorative 3D weapon rack displaying Swords, Spears, Bows & Crossbows!
  const addWeaponRack = (parent, lx, ly, lz, rRotY = 0) => {
    const rg = new THREE.Group();
    rg.position.set(lx, ly, lz);
    rg.rotation.y = rRotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.42), mats.timberDark);
    frame.position.y = 0.07;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.12), mats.timberDark);
    topBar.position.y = 1.65;
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.1), mats.timberDark);
    midBar.position.y = 0.95;
    for (const px of [-1.18, 1.18]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.34), mats.timberDark);
      side.position.set(px, 0.88, 0);
      side.castShadow = true;
      rg.add(side);
    }
    rg.add(frame, topBar, midBar);

    // Sword 1 (steel) & Sword 2 (Aether glowing!)
    for (const [sx, bm] of [[-0.86, steelDisplayMat], [-0.46, cyanDisplayMat]]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.025), bm);
      bl.position.set(sx, 0.95, 0.08);
      const gd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), mats.brass);
      gd.position.set(sx, 1.56, 0.08);
      rg.add(bl, gd);
    }
    // Tall Spear / Halberd
    const spShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 2.25, 6), mats.timber);
    spShaft.position.set(0.02, 1.2, 0.08);
    const spTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), steelDisplayMat);
    spTip.position.set(0.02, 2.42, 0.08);
    rg.add(spShaft, spTip);
    // Curved Warbow
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.024, 6, 16, Math.PI * 0.9), mats.timber);
    bowArc.position.set(0.45, 1.12, 0.12);
    bowArc.rotation.z = Math.PI * 0.05;
    rg.add(bowArc);
    // Crossbow mounted on rack
    const xbStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.08), mats.timberDark);
    xbStock.position.set(0.92, 1.18, 0.14);
    const xbProd = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.04), steelDisplayMat);
    xbProd.position.set(0.92, 1.38, 0.17);
    rg.add(xbStock, xbProd);
    parent.add(rg);
  };

  // Outdoor display rack on right side of porch — players can press [E] right outside OR inside!
  addWeaponRack(g, 3.1, 0.14, halfD + 1.32, -0.15);
  const rackWorld = localToWorld(bx, bz, rotY, 3.1, halfD + 1.32);
  collisions.addBox({ cx: rackWorld.x, cz: rackWorld.z, halfW: 1.35, halfD: 0.35, rotY: rotY - 0.15, minY: by, maxY: by + 2.2 });
  if (interactions) {
    interactions.register({
      id: 'armory_rack_shop',
      position: new THREE.Vector3(rackWorld.x, by + 1.1, rackWorld.z),
      radius: 3.4,
      getLabel: () => 'Browse Ironvale Armory (Weapons Shop)',
      onInteract: (ctx) => ctx.ui.openModal('shop')
    });
  }

  // Interior: crimson carpet, roaring hearth, chandelier, sales counter ([E] Shop!), back weapon racks & armor dummy!
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.025, 3.2), bannerMat);
  rug.position.set(0, floorTop + 0.015, 0.8);
  rug.receiveShadow = true;
  interiorGrp.add(rug);
  addChandelier(interiorGrp, mats, bx, by, bz, rotY, 0, floorTop + H - 0.15, 0.2, lightPool);
  addFireplace(interiorGrp, mats, bx, by, bz, rotY, -halfW + 1.35, floorTop, -halfD + 0.98, fireLights, lightPool, collisions);
  addWeaponRack(interiorGrp, -0.2, floorTop, -halfD + 0.78, 0);
  addWeaponRack(interiorGrp, halfW - 0.85, floorTop, -0.2, -Math.PI / 2);

  // Shop Sales Counter
  const cW = 4.2, cD = 0.88, cH = 1.02;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(cW, cH, cD), mats.timberDark);
  counter.position.set(0.35, floorTop + cH * 0.5, -1.15);
  counter.castShadow = true;
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(cW + 0.18, 0.1, cD + 0.18), mats.timber);
  cTop.position.set(0.35, floorTop + cH + 0.05, -1.15);
  interiorGrp.add(counter, cTop);
  const cWorld = localToWorld(bx, bz, rotY, 0.35, -1.15);
  collisions.addBox({ cx: cWorld.x, cz: cWorld.z, halfW: cW * 0.5 + 0.1, halfD: cD * 0.5 + 0.1, rotY, minY: by + floorTop, maxY: by + floorTop + 1.3 });
  if (interactions) {
    interactions.register({
      id: 'armory_counter_shop',
      position: new THREE.Vector3(cWorld.x, by + floorTop + 1.1, cWorld.z),
      radius: 3.6,
      getLabel: () => 'Buy Weapons (Swords, Spears, Bows, Crossbows)',
      onInteract: (ctx) => ctx.ui.openModal('shop')
    });
  }

  // Armor mannequin stand displaying steel chestplate & helm inside shop
  const manG = new THREE.Group();
  manG.position.set(halfW - 1.5, floorTop, 1.5);
  const mBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.14, 10), mats.timberDark);
  mBase.position.y = 0.07;
  const mPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 6), mats.timber);
  mPole.position.y = 0.9;
  const mChest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), steelDisplayMat);
  mChest.position.y = 1.25;
  const mHelm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), steelDisplayMat);
  mHelm.position.y = 1.78;
  manG.add(mBase, mPole, mChest, mHelm);
  interiorGrp.add(manG);

  if (interiorLODs) interiorLODs.push({ group: interiorGrp, pos: new THREE.Vector3(bx, by + 2, bz) });
  return g;
}
