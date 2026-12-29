// Dynamic Combat VFX Engine for VEYRA
// Renders:
// - Glowing trailing curved sword slash ribbons behind all 3 combo swings
// - Shadow Dash blazing light-streak afterimage ribbons & spark trail
// - Whirlwind 360° twin glowing energy ring
// - Aether Wave soaring crescent energy blade projectile (with real hit detection!)
// - Sunleaf Mend rising golden-emerald healing aura ring
// - Pooled impact sparks flying off struck enemies

import * as THREE from 'three';

function createSlashArcGeometry(innerR = 0.72, outerR = 2.55, arcAngle = Math.PI * 0.92, segs = 22) {
  const pos = new Float32Array((segs + 1) * 2 * 3);
  const uv = new Float32Array((segs + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = -arcAngle * 0.5 + t * arcAngle;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Inner edge
    pos[i * 6] = sa * innerR;
    pos[i * 6 + 1] = 0;
    pos[i * 6 + 2] = ca * innerR;
    uv[i * 4] = t;
    uv[i * 4 + 1] = 0;
    // Outer edge
    pos[i * 6 + 3] = sa * outerR;
    pos[i * 6 + 4] = 0;
    pos[i * 6 + 5] = ca * outerR;
    uv[i * 4 + 2] = t;
    uv[i * 4 + 3] = 1;
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function makeSlashTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  // Smooth tapering crescent energy gradient (tail fades out -> blazing white leading edge!)
  const gX = ctx.createLinearGradient(0, 0, 256, 0);
  gX.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  gX.addColorStop(0.35, 'rgba(130,220,255,0.45)');
  gX.addColorStop(0.82, 'rgba(255,255,255,0.98)');
  gX.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = gX;
  ctx.fillRect(0, 0, 256, 64);

  const gY = ctx.createLinearGradient(0, 0, 0, 64);
  gY.addColorStop(0.0, 'rgba(0,0,0,1)');
  gY.addColorStop(0.45, 'rgba(0,0,0,0.0)');
  gY.addColorStop(0.95, 'rgba(0,0,0,0.0)');
  gY.addColorStop(1.0, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = gY;
  ctx.fillRect(0, 0, 256, 64);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SkillEffects {
  constructor(scene) {
    this.scene = scene;
    this.slashTex = makeSlashTexture();
    this.arcGeo = createSlashArcGeometry(0.68, 2.55, Math.PI * 0.96, 20);
    this.ringGeo = createSlashArcGeometry(1.1, 3.65, Math.PI * 1.98, 28);
    this.waveGeo = createSlashArcGeometry(0.55, 1.95, Math.PI * 0.68, 16);
    this.healRingGeo = new THREE.TorusGeometry(1.15, 0.08, 8, 28);
    this.healRingGeo.rotateX(Math.PI / 2);
    this.dashTrailGeo = new THREE.BoxGeometry(0.45, 1.35, 1.8);

    this.effects = [];
    this.projectiles = [];
    this.arrows = [];
    this.enemyProjectiles = [];
    this.aoeRings = [];
    this.sparks = [];

    // Shared monster ability geometries (fireball core/aura, ice shard, ground AoE telegraph!)
    this.fireCoreGeo = new THREE.SphereGeometry(0.42, 10, 8);
    this.fireAuraGeo = new THREE.SphereGeometry(0.68, 10, 8);
    this.iceShardGeo = new THREE.ConeGeometry(0.18, 1.15, 5);
    this.iceShardGeo.rotateX(Math.PI / 2);
    this.aoeOuterGeo = new THREE.RingGeometry(0.91, 1.0, 36);
    this.aoeOuterGeo.rotateX(-Math.PI / 2);
    this.aoeFillGeo = new THREE.CircleGeometry(1.0, 32);
    this.aoeFillGeo.rotateX(-Math.PI / 2);
    this.shockPillarGeo = new THREE.CylinderGeometry(0.55, 1.0, 1.0, 16, 1, true);
    this.shockPillarGeo.translate(0, 0.5, 0);

    // Shared 3D arrow & crossbow bolt geometries/materials
    this.arrowShaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.92, 5);
    this.arrowShaftGeo.rotateX(Math.PI / 2);
    this.arrowTipGeo = new THREE.ConeGeometry(0.032, 0.12, 4);
    this.arrowTipGeo.rotateX(Math.PI / 2);
    this.arrowFletchGeo = new THREE.BoxGeometry(0.095, 0.008, 0.18);
    this.boltShaftGeo = new THREE.CylinderGeometry(0.016, 0.014, 0.56, 5);
    this.boltShaftGeo.rotateX(Math.PI / 2);
    this.boltTipGeo = new THREE.ConeGeometry(0.036, 0.15, 4);
    this.boltTipGeo.rotateX(Math.PI / 2);
    this.spearStreakGeo = new THREE.ConeGeometry(0.18, 1.0, 6);
    this.spearStreakGeo.rotateX(Math.PI / 2);
    this.arrowShaftMat = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.86 });
    this.arrowTipMat = new THREE.MeshStandardMaterial({ color: '#cfd8df', roughness: 0.22, metalness: 0.92 });
    this.arrowTipTemperedMat = new THREE.MeshStandardMaterial({ color: '#7ff8ff', emissive: '#18c2e8', emissiveIntensity: 1.5, roughness: 0.15 });
    this.arrowFletchMat = new THREE.MeshStandardMaterial({ color: '#efe8d5', roughness: 0.9 });

    // Pooled small spark cubes
    const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.28);
    this.sparkPool = [];
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: '#ffdf88', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      m.visible = false;
      this.scene.add(m);
      this.sparkPool.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.35 });
    }
  }

  // Spawn glowing trailing sword slash ribbon right behind the swinging blade!
  spawnSlashArc(origin, yaw, comboIndex = 0, tempered = false) {
    const col = tempered ? '#4ef4ff' : comboIndex === 2 ? '#ffb85c' : '#ffe4a8';
    const mat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color: col,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(this.arcGeo, mat);
    mesh.position.set(origin.x, origin.y + 1.18, origin.z);
    // Tilt slash plane dynamically per combo hit!
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw + (comboIndex === 1 ? -0.15 : 0.15);
    if (comboIndex === 0) {
      mesh.rotation.z = 0.18;
      mesh.rotation.x = 0.08;
    } else if (comboIndex === 1) {
      mesh.rotation.z = -0.58;
      mesh.rotation.x = 0.12;
      mesh.scale.x = -1; // Backhand diagonal sweep!
    } else {
      mesh.rotation.z = Math.PI * 0.48; // Overhead dramatic cleave!
      mesh.scale.setScalar(1.18);
    }
    this.scene.add(mesh);
    this.effects.push({
      mesh, mat, life: 0.28, maxLife: 0.28, kind: 'slash',
      rotDir: comboIndex === 1 ? -1 : 1
    });
  }

  // Shadow Dash blazing trail behind character!
  spawnDashTrail(pos, yaw, tempered = false) {
    const col = tempered ? '#38eaff' : '#ffd278';
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const streak = new THREE.Mesh(this.dashTrailGeo, mat);
    streak.position.set(pos.x, pos.y + 0.95, pos.z);
    streak.rotation.y = yaw;
    this.scene.add(streak);
    this.effects.push({ mesh: streak, mat, life: 0.34, maxLife: 0.34, kind: 'dash' });
    this.spawnSparks(new THREE.Vector3(pos.x, pos.y + 0.9, pos.z), 5, col);
  }

  // Whirlwind 360° spinning twin blade ring!
  spawnWhirlwind(origin, tempered = false) {
    const col = tempered ? '#48f2ff' : '#ffcf7a';
    for (let k = 0; k < 2; k++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.slashTex,
        color: col,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const m = new THREE.Mesh(this.ringGeo, mat);
      m.position.set(origin.x, origin.y + 1.05 + k * 0.35, origin.z);
      m.rotation.x = k === 0 ? 0.14 : -0.14;
      this.scene.add(m);
      this.effects.push({ mesh: m, mat, life: 0.45, maxLife: 0.45, kind: 'spin', rotDir: k === 0 ? 1 : -1 });
    }
    this.spawnSparks(new THREE.Vector3(origin.x, origin.y + 1.1, origin.z), 12, col);
  }

  // Aether Wave crescent energy projectile!
  spawnAetherWave(origin, yaw, dmg, tempered = false) {
    const col = tempered ? '#54f6ff' : '#74e8ff';
    const mat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color: col,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const m = new THREE.Mesh(this.waveGeo, mat);
    m.position.set(origin.x + Math.sin(yaw) * 1.4, origin.y + 1.25, origin.z + Math.cos(yaw) * 1.4);
    m.rotation.y = yaw;
    m.rotation.z = 0.08;
    this.scene.add(m);
    this.projectiles.push({
      mesh: m,
      mat,
      vx: Math.sin(yaw) * 28,
      vz: Math.cos(yaw) * 28,
      life: 1.05,
      dmg,
      hitIds: new Set()
    });
  }

  // Spawn crisp piercing forward lance streak for Spear / Halberd / Trident strikes!
  spawnSpearThrust(origin, yaw, reach = 4.4, colorHex = '#ffe4a8') {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const m = new THREE.Mesh(this.spearStreakGeo, mat);
    m.scale.set(0.75, 0.75, Math.max(2.0, reach * 0.78));
    m.position.set(
      origin.x + Math.sin(yaw) * (reach * 0.52),
      origin.y + 1.24,
      origin.z + Math.cos(yaw) * (reach * 0.52)
    );
    m.rotation.y = yaw;
    this.scene.add(m);
    this.effects.push({ mesh: m, mat, life: 0.24, maxLife: 0.24, kind: 'dash' });
    this.spawnSparks(new THREE.Vector3(origin.x + Math.sin(yaw) * (reach * 0.85), origin.y + 1.24, origin.z + Math.cos(yaw) * (reach * 0.85)), 7, colorHex);
  }

  // Physical 3D Bow Arrow projectile with parabolic gravity arc, variable draw power & ground stickiness!
  spawnArrow(origin, dir, dmg = 26, tempered = false, power = 1.0, baseSpeed = null, glowColor = null) {
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(this.arrowShaftGeo, this.arrowShaftMat);
    const tip = new THREE.Mesh(this.arrowTipGeo, (tempered || glowColor) ? this.arrowTipTemperedMat : this.arrowTipMat);
    tip.position.z = 0.5;
    const f1 = new THREE.Mesh(this.arrowFletchGeo, this.arrowFletchMat);
    f1.position.z = -0.36;
    const f2 = new THREE.Mesh(this.arrowFletchGeo, this.arrowFletchMat);
    f2.rotation.z = Math.PI / 2;
    f2.position.z = -0.36;
    arrow.add(shaft, tip, f1, f2);

    const p = Math.max(0.35, Math.min(1, power));
    const speed = baseSpeed
      ? baseSpeed * (0.68 + p * 0.36)
      : (tempered ? 38 : 30) + p * (tempered ? 26 : 22);
    const vel = dir.clone().normalize().multiplyScalar(speed);
    arrow.position.copy(origin);
    arrow.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);
    this.scene.add(arrow);
    this.arrows.push({
      mesh: arrow,
      vel,
      dmg,
      power: p,
      gravityMult: 1.0,
      tempered: tempered || Boolean(glowColor),
      trailColor: glowColor || (tempered ? '#5cf6ff' : '#fff0b8'),
      trailAccum: 0,
      stuck: false,
      life: 4.5,
      hitIds: new Set()
    });
  }

  // High-Velocity Flat-Flying Crossbow Bolt projectile!
  spawnCrossbowBolt(origin, dir, dmg = 48, speed = 82, glowColor = null) {
    const bolt = new THREE.Group();
    const shaft = new THREE.Mesh(this.boltShaftGeo, this.arrowTipMat);
    const tip = new THREE.Mesh(this.boltTipGeo, glowColor ? this.arrowTipTemperedMat : this.arrowTipMat);
    tip.position.z = 0.32;
    const f1 = new THREE.Mesh(this.arrowFletchGeo, this.arrowFletchMat);
    f1.scale.set(0.75, 1, 0.7);
    f1.position.z = -0.22;
    bolt.add(shaft, tip, f1);

    const vel = dir.clone().normalize().multiplyScalar(speed);
    bolt.position.copy(origin);
    bolt.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);
    this.scene.add(bolt);
    this.arrows.push({
      mesh: bolt,
      vel,
      dmg,
      power: 1.0,
      gravityMult: 0.32, // Flatter, armor-piercing crossbow arc!
      tempered: Boolean(glowColor),
      trailColor: glowColor || '#ffe298',
      trailAccum: 0,
      stuck: false,
      life: 4.2,
      hitIds: new Set()
    });
  }

  // Monster Special Ability: Blazing Fireball / Arcane Orb with ember trail & blast explosion!
  spawnEnemyFireball(origin, dir, {
    speed = 19,
    dmg = 18,
    blastRadius = 3.8,
    color = '#ff6a18',
    coreColor = '#fff1a6',
    gravity = 0,
    attacker = 'Monster',
    scale = 1.0,
    onExplode = null
  } = {}) {
    const grp = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: coreColor });
    const auraMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const core = new THREE.Mesh(this.fireCoreGeo, coreMat);
    const aura = new THREE.Mesh(this.fireAuraGeo, auraMat);
    grp.add(core, aura);
    grp.scale.setScalar(scale);
    grp.position.copy(origin);
    this.scene.add(grp);

    const vel = dir.clone().normalize().multiplyScalar(speed);
    this.enemyProjectiles.push({
      kind: 'fireball',
      mesh: grp,
      coreMat,
      auraMat,
      vel,
      gravity,
      dmg,
      blastRadius,
      color,
      attacker,
      life: 4.2,
      trailAccum: 0,
      onExplode
    });
  }

  // Monster Special Ability: Piercing Frost / Crystal Shard bolt!
  spawnEnemyIceShard(origin, dir, {
    speed = 24,
    dmg = 14,
    color = '#70f2ff',
    attacker = 'Frostveil Wraith',
    onHit = null
  } = {}) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(this.iceShardGeo, mat);
    mesh.position.copy(origin);
    const vel = dir.clone().normalize().multiplyScalar(speed);
    mesh.lookAt(origin.x + vel.x, origin.y + vel.y, origin.z + vel.z);
    this.scene.add(mesh);
    this.enemyProjectiles.push({
      kind: 'ice',
      mesh,
      coreMat: mat,
      auraMat: null,
      vel,
      gravity: 0,
      dmg,
      blastRadius: 1.9,
      color,
      attacker,
      life: 3.4,
      trailAccum: 0,
      onExplode: onHit
    });
  }

  // Monster Special Ability: Telegraphed Ground AoE Danger Ring (fills 0->100%, then detonates!)
  spawnAoERing(x, y, z, radius = 5.5, duration = 1.25, color = '#ff5418', onDetonate = null) {
    const outerMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const outer = new THREE.Mesh(this.aoeOuterGeo, outerMat);
    outer.position.set(x, y + 0.14, z);
    outer.scale.setScalar(radius);

    const fill = new THREE.Mesh(this.aoeFillGeo, fillMat);
    fill.position.set(x, y + 0.16, z);
    fill.scale.setScalar(0.05);

    this.scene.add(outer, fill);
    this.aoeRings.push({
      outer,
      fill,
      outerMat,
      fillMat,
      x, y, z,
      radius,
      color,
      elapsed: 0,
      duration,
      onDetonate
    });
  }

  // Shockwave blast ring + rising energy pillar + sparks (used by Fireball, Magma Slam, Frost Nova & Lightning!)
  spawnShockwave(x, y, z, radius = 5.0, color = '#ff7224') {
    const rMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(this.ringGeo, rMat);
    ring.position.set(x, y + 0.28, z);
    ring.scale.setScalar(Math.max(0.4, radius * 0.24));
    this.scene.add(ring);
    this.effects.push({
      mesh: ring, mat: rMat, life: 0.52, maxLife: 0.52, kind: 'shockwave', targetScale: radius * 0.34
    });

    const pMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pillar = new THREE.Mesh(this.shockPillarGeo, pMat);
    pillar.position.set(x, y, z);
    pillar.scale.set(radius * 0.58, radius * 1.45, radius * 0.58);
    this.scene.add(pillar);
    this.effects.push({
      mesh: pillar, mat: pMat, life: 0.45, maxLife: 0.45, kind: 'pillar'
    });

    this.spawnSparks(new THREE.Vector3(x, y + 0.65, z), 16, color);
  }

  // Sunleaf Mend healing light aura!
  spawnHealAura(origin) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#7efaa0',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(this.healRingGeo, mat);
    ring.position.set(origin.x, origin.y + 0.15, origin.z);
    this.scene.add(ring);
    this.effects.push({ mesh: ring, mat, life: 0.72, maxLife: 0.72, kind: 'heal' });
    this.spawnSparks(new THREE.Vector3(origin.x, origin.y + 0.8, origin.z), 14, '#92ffb4');
  }

  spawnSparks(pos, count = 8, colorHex = '#ffe288') {
    let spawned = 0;
    for (let i = 0; i < this.sparkPool.length && spawned < count; i++) {
      const s = this.sparkPool[i];
      if (s.life > 0) continue;
      s.life = s.maxLife * (0.7 + Math.random() * 0.5);
      s.mesh.visible = true;
      s.mesh.position.copy(pos);
      s.mesh.material.color.set(colorHex);
      s.mesh.material.opacity = 1;
      const a = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 6.5;
      s.vel.set(Math.cos(a) * spd, 2.2 + Math.random() * 4.5, Math.sin(a) * spd);
      s.mesh.lookAt(pos.x + s.vel.x, pos.y + s.vel.y, pos.z + s.vel.z);
      spawned++;
    }
  }

  update(dt, onProjectileHit, getGroundY = null, playerPos = null) {
    // Update slash / dash / spin / heal / shockwave / pillar effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life -= dt;
      if (e.life <= 0) {
        this.scene.remove(e.mesh);
        e.mat.dispose();
        this.effects.splice(i, 1);
        continue;
      }
      const p = e.life / e.maxLife;
      if (e.kind === 'slash') {
        e.mat.opacity = p * p;
        e.mesh.rotation.y += dt * 7.8 * e.rotDir;
        e.mesh.scale.setScalar(1.0 + (1 - p) * 0.18);
      } else if (e.kind === 'dash') {
        e.mat.opacity = p * 0.55;
        e.mesh.scale.set(p, 1.0, 1.0 + (1 - p) * 0.8);
      } else if (e.kind === 'spin') {
        e.mat.opacity = p * 0.92;
        e.mesh.rotation.y += dt * 16 * e.rotDir;
        e.mesh.scale.setScalar(0.95 + (1 - p) * 0.35);
      } else if (e.kind === 'heal') {
        e.mat.opacity = p;
        e.mesh.position.y += dt * 2.7;
        e.mesh.scale.setScalar(0.85 + (1 - p) * 0.75);
      } else if (e.kind === 'shockwave') {
        e.mat.opacity = p * p;
        e.mesh.scale.setScalar(0.35 + (1 - p) * e.targetScale * 3.1);
      } else if (e.kind === 'pillar') {
        e.mat.opacity = p * 0.65;
        e.mesh.scale.y += dt * 8.0;
        e.mesh.scale.x *= 0.96;
        e.mesh.scale.z *= 0.96;
      }
    }

    // Update Aether Wave projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.mesh.scale.setScalar(1.0 + (1.05 - pr.life) * 0.45);
      pr.mat.opacity = Math.min(1, pr.life * 2.0);
      if (onProjectileHit) {
        const hit = onProjectileHit(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z, 2.35, pr.dmg, pr.hitIds);
        if (hit) this.spawnSparks(pr.mesh.position, 8, '#5cf6ff');
      }
      if (pr.life <= 0) {
        this.scene.remove(pr.mesh);
        pr.mat.dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update physical 3D bow arrows (gravity arc, hit detection & sticking into terrain!)
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }
      if (a.stuck) continue;
      a.vel.y -= (15.5 - a.power * 6.0) * (a.gravityMult ?? 1.0) * dt;
      a.mesh.position.addScaledVector(a.vel, dt);
      a.mesh.lookAt(
        a.mesh.position.x + a.vel.x,
        a.mesh.position.y + a.vel.y,
        a.mesh.position.z + a.vel.z
      );
      if (a.power > 0.72 || a.tempered) {
        a.trailAccum += dt;
        if (a.trailAccum >= 0.04) {
          a.trailAccum = 0;
          this.spawnSparks(a.mesh.position, 1, a.trailColor || (a.tempered ? '#5cf6ff' : '#fff0b8'));
        }
      }

      if (onProjectileHit) {
        const hit = onProjectileHit(a.mesh.position.x, a.mesh.position.y, a.mesh.position.z, 1.35, a.dmg, a.hitIds);
        if (hit) {
          this.spawnSparks(a.mesh.position, a.tempered ? 10 : 6, a.tempered ? '#5cf6ff' : '#ffd87a');
          this.scene.remove(a.mesh);
          this.arrows.splice(i, 1);
          continue;
        }
      }
      if (getGroundY) {
        const gy = getGroundY(a.mesh.position.x, a.mesh.position.z);
        if (a.mesh.position.y <= gy + 0.08) {
          a.mesh.position.y = gy + 0.08;
          a.stuck = true;
          a.life = Math.min(a.life, 3.2);
          this.spawnSparks(a.mesh.position, 4, '#d8cbb0');
        }
      }
    }

    // Update Monster Special Ability Projectiles (Fireballs & Ice Shards!)
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      if (ep.gravity) ep.vel.y -= ep.gravity * dt;
      ep.mesh.position.addScaledVector(ep.vel, dt);
      if (ep.kind === 'fireball') {
        ep.mesh.rotation.y += dt * 5;
        const pulse = 0.92 + Math.sin(ep.life * 28) * 0.12;
        ep.mesh.scale.setScalar(pulse);
        ep.trailAccum += dt;
        if (ep.trailAccum >= 0.045) {
          ep.trailAccum = 0;
          this.spawnSparks(ep.mesh.position, 1, ep.color);
        }
      }
      let hit = ep.life <= 0;
      if (!hit && playerPos) {
        const pd = Math.hypot(ep.mesh.position.x - playerPos.x, ep.mesh.position.z - playerPos.z);
        const py = Math.abs(ep.mesh.position.y - (playerPos.y + 1.0));
        if (pd < (ep.kind === 'fireball' ? 1.55 : 1.15) && py < 1.8) hit = true;
      }
      if (!hit && getGroundY) {
        const gy = getGroundY(ep.mesh.position.x, ep.mesh.position.z);
        if (ep.mesh.position.y <= gy + 0.3) hit = true;
      }
      if (hit) {
        const p = ep.mesh.position;
        if (ep.kind === 'fireball') this.spawnShockwave(p.x, p.y, p.z, ep.blastRadius, ep.color);
        else this.spawnSparks(p, 10, ep.color);
        if (ep.onExplode) ep.onExplode(p.x, p.y, p.z, ep.blastRadius, ep.dmg, ep.attacker);
        this.scene.remove(ep.mesh);
        ep.coreMat.dispose();
        if (ep.auraMat) ep.auraMat.dispose();
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Update Telegraphed Ground AoE Danger Rings
    for (let i = this.aoeRings.length - 1; i >= 0; i--) {
      const ao = this.aoeRings[i];
      ao.elapsed += dt;
      const t = Math.min(1, ao.elapsed / ao.duration);
      ao.fill.scale.setScalar(Math.max(0.05, t * ao.radius));
      ao.outerMat.opacity = 0.65 + Math.sin(ao.elapsed * 22) * 0.25;
      ao.fillMat.opacity = 0.14 + t * 0.34;
      if (t >= 1) {
        this.spawnShockwave(ao.x, ao.y, ao.z, ao.radius, ao.color);
        if (ao.onDetonate) ao.onDetonate(ao.x, ao.y, ao.z, ao.radius);
        this.scene.remove(ao.outer, ao.fill);
        ao.outerMat.dispose();
        ao.fillMat.dispose();
        this.aoeRings.splice(i, 1);
      }
    }

    // Update pooled sparks
    for (let i = 0; i < this.sparkPool.length; i++) {
      const s = this.sparkPool[i];
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 12 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.material.opacity = s.life / s.maxLife;
    }
  }
}
