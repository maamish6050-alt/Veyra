// Smooth Third-Person Open-World Character Controller
// Features: camera-relative WASD, smooth yaw facing, Sprint (stamina), Jump & Gravity,
// bridge/porch/floor/stair support snapping, sliding wall collisions, terrain-aware spring camera,
// blade attack swing, toggleable hip lantern torch (T), and surface-aware footsteps!

import * as THREE from 'three';
import { WORLD_PLAY_RADIUS, WATER_LEVEL, getTerrainHeight, getSurfaceType } from '../world/terrainData.js';
import { clamp, damp, dampAngle } from '../utils/helpers.js';

export class PlayerController {
  constructor({ scene, camera, input, collisions, audio, state, registry }) {
    this.scene = scene;
    this.registry = registry;
    this.camera = camera;
    this.input = input;
    this.collisions = collisions;
    this.audio = audio;
    this.state = state;

    this.modelKey = state.playerGender === 'female' ? 'player_female' : 'player';
    this.visual = registry.createEntityVisual(this.modelKey);
    this.mesh = this.visual.root;
    scene.add(this.mesh);

    // Spawn facing North (0 yaw looks along -Z toward fountain, Clock Tower & snow peaks!)
    this.position = new THREE.Vector3(0, getTerrainHeight(0, 11.5), 11.5);
    this.velocity = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.24;
    this.camDist = 6.8;
    this.camMode = 'tpp'; // 'tpp' | 'fpp'
    this._fppBlend = 0.0; // 0 = full TPP, 1 = full FPP (smooth glide!)
    this._smoothCamYaw = this.camYaw;
    this._smoothCamPitch = this.camPitch;
    this._smoothCamDist = this.camDist;
    this._smoothCollisionDist = this.camDist;
    this._bobPhase = 0;
    this._bobAmp = 0;
    this._smoothFov = 62;
    this._smoothBodyHidden = false;
    this.grounded = true;
    this.radius = 0.45;
    this.height = 1.85;
    this.stepTimer = 0;
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.dashTimer = 0;
    this.dashTrailAccum = 0;
    this.dashDirX = 0;
    this.dashDirZ = 0;
    this.lanternOn = false;
    this.hitCallback = null;
    this.onFallDamage = null;
    this.onToast = null;
    this.effects = null;
    this.weaponMode = 'none'; // Default unarmed! [X] = Sword, [Z] = Bow
    this.bowDrawing = false;
    this.bowCharge = 0; // 0..1 live draw tension!
    this._baseFov = 62;
    this._airPeakY = this.position.y;
    this._wasAirborne = false;
    this._aimDir = new THREE.Vector3();
    this._arrowOrigin = new THREE.Vector3();
    this.skills = {
      dash: { cd: 0, maxCd: 2.2, cost: 18 },
      whirlwind: { cd: 0, maxCd: 4.5, cost: 28 },
      wave: { cd: 0, maxCd: 3.8, cost: 24 },
      heal: { cd: 0, maxCd: 9.0, cost: 32 }
    };
    this.camPunch = 0;
    this._effectiveCamDist = this.camDist;
    this._inInterior = false;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this._camTarget = new THREE.Vector3();
    this._camDesired = new THREE.Vector3();
    this._smoothLookAt = new THREE.Vector3(this.position.x, this.position.y + 1.65, this.position.z);
    this._fppForward = new THREE.Vector3();
    this._fppPos = new THREE.Vector3();
    this._fppLook = new THREE.Vector3();
    this._snapCameraNext = true;
    this._fppSwingT = 0;
    this._fppShotT = 0;
    this._initFppViewmodel(scene);
  }

  _initFppViewmodel(scene) {
    // Crisp camera-attached FPP Sword & Recurve Bow viewmodel (zero body clipping!)
    this._fppRig = new THREE.Group();
    this._fppRig.visible = false;
    this.camera.add(this._fppRig);
    if (!this.camera.parent) scene.add(this.camera);

    const woodM = new THREE.MeshStandardMaterial({ color: '#6e4829', roughness: 0.72 });
    const gripM = new THREE.MeshStandardMaterial({ color: '#2c1f16', roughness: 0.8 });
    const brassM = new THREE.MeshStandardMaterial({ color: '#c4a24d', roughness: 0.3, metalness: 0.88 });
    this._fppBladeMat = new THREE.MeshStandardMaterial({ color: '#d4e0e8', roughness: 0.16, metalness: 0.94 });

    // First-person Sword
    this._fppSword = new THREE.Group();
    this._fppSword.position.set(0.38, -0.34, -0.58);
    this._fppSword.rotation.set(0.22, -0.34, 0.16);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), gripM);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.036), brassM);
    guard.position.y = 0.11;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.82, 0.014), this._fppBladeMat);
    blade.position.y = 0.52;
    this._fppSword.add(hilt, guard, blade);
    this._fppRig.add(this._fppSword);

    // First-person Recurve Bow (belly forward -Z toward target, string on viewer +Z side!)
    this._fppBow = new THREE.Group();
    this._fppBow.position.set(-0.3, -0.18, -0.62);
    this._fppBow.rotation.set(0.06, 0.16, 0.12);
    const r = 0.44, arc = Math.PI * 0.68;
    const stave = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 6, 20, arc), woodM);
    stave.rotation.order = 'XYZ';
    stave.rotation.z = -arc * 0.5;
    stave.rotation.y = Math.PI * 0.5; // +X -> -Z (belly faces forward away from viewer!)
    stave.position.z = r - 0.04;
    const bGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 7), gripM);
    bGrip.position.z = -0.04;
    this._fppString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.78, 4),
      new THREE.MeshStandardMaterial({ color: '#ece4d0', roughness: 0.9 })
    );
    this._fppString.position.z = 0.19;
    this._fppArrow = new THREE.Group();
    const aShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.66, 5), new THREE.MeshStandardMaterial({ color: '#8c6642', roughness: 0.85 }));
    aShaft.rotation.x = Math.PI / 2;
    aShaft.position.z = -0.08;
    const aTip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 4), this._fppBladeMat);
    aTip.rotation.x = -Math.PI / 2;
    aTip.position.z = -0.44;
    this._fppArrow.add(aShaft, aTip);
    this._fppBow.add(stave, bGrip, this._fppString, this._fppArrow);
    // First-person Spear / Halberd / Trident
    this._fppSpear = new THREE.Group();
    this._fppSpear.position.set(0.36, -0.3, -0.68);
    this._fppSpear.rotation.set(0.18, -0.14, 0.08);
    this._fppSpearHeadMat = new THREE.MeshStandardMaterial({ color: '#d4e0e8', roughness: 0.16, metalness: 0.94 });
    const fSpShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.85, 6), woodM);
    fSpShaft.rotation.x = Math.PI / 2;
    fSpShaft.position.z = -0.35;
    const fSpTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 4), this._fppSpearHeadMat);
    fSpTip.rotation.x = -Math.PI / 2;
    fSpTip.position.z = -1.36;
    this._fppSpear.add(fSpShaft, fSpTip);
    this._fppSpear.visible = false;
    this._fppRig.add(this._fppSpear);

    // First-person Heavy Crossbow
    this._fppCrossbow = new THREE.Group();
    this._fppCrossbow.position.set(0.24, -0.24, -0.6);
    this._fppXbProdMat = new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: 0.22, metalness: 0.9 });
    const fXbStock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.64), woodM);
    fXbStock.position.z = -0.1;
    const fXbProd = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 5, 16, Math.PI * 0.7), this._fppXbProdMat);
    fXbProd.rotation.order = 'XYZ';
    fXbProd.rotation.x = Math.PI / 2;
    fXbProd.rotation.z = Math.PI * 0.65;
    fXbProd.position.set(0, 0.02, -0.22);
    this._fppXbBolt = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.34, 4), this._fppBladeMat);
    this._fppXbBolt.rotation.x = -Math.PI / 2;
    this._fppXbBolt.position.set(0, 0.05, -0.38);
    this._fppCrossbow.add(fXbStock, fXbProd, this._fppXbBolt);
    this._fppCrossbow.visible = false;
    this._fppRig.add(this._fppCrossbow);

    this._fppRig.add(this._fppBow);
  }

  syncWeaponVisuals() {
    if (!this.visual?.setWeaponConfigs) return;
    const melee = this.state.getEquippedMelee();
    const ranged = this.state.getEquippedRanged();
    this.visual.setWeaponConfigs({ melee, ranged });
    if (this._fppBladeMat && melee.kind === 'sword') {
      this._fppBladeMat.color.set(melee.bladeColor || '#d4e0e8');
      this._fppBladeMat.emissive.set(melee.glowColor || (this.state.weaponTier >= 2 ? '#1ea8cc' : '#000000'));
      this._fppBladeMat.emissiveIntensity = melee.glowColor || this.state.weaponTier >= 2 ? 0.9 : 0.0;
    }
    if (this._fppSpearHeadMat && melee.kind === 'spear') {
      this._fppSpearHeadMat.color.set(melee.bladeColor || '#d4e0e8');
      this._fppSpearHeadMat.emissive.set(melee.glowColor || '#000000');
      this._fppSpearHeadMat.emissiveIntensity = melee.glowColor ? 1.0 : 0.0;
    }
    if (this._fppXbProdMat && ranged.kind === 'crossbow') {
      this._fppXbProdMat.color.set(ranged.accentColor || '#cfd8de');
      this._fppXbProdMat.emissive.set(ranged.glowColor || '#000000');
      this._fppXbProdMat.emissiveIntensity = ranged.glowColor ? 0.72 : 0.0;
    }
    // If holding a melee/ranged mode whose type changed (e.g., sword -> spear or bow -> crossbow), auto-switch!
    if (this.weaponMode === 'sword' || this.weaponMode === 'spear') {
      this.weaponMode = melee.kind;
    } else if (this.weaponMode === 'bow' || this.weaponMode === 'crossbow') {
      this.weaponMode = ranged.kind;
    }
    this.visual.setWeaponMode?.(this.weaponMode);
  }

  _setFppBodyHidden(hidden) {
    if (this._smoothBodyHidden === hidden) return;
    this._smoothBodyHidden = hidden;
    const parts = this.visual?.parts || {};
    if (parts.head) parts.head.visible = !hidden;
    if (parts.scarfPivot) parts.scarfPivot.visible = !hidden;
    if (parts.quiverGroup) parts.quiverGroup.visible = !hidden;
    if (parts.hairTailPivot) parts.hairTailPivot.visible = !hidden;
    // Hide the torso body/back meshes while keeping arms/weapons visible when drawn?
    // Cleanest zero-clip FPP: hide whole character body when unarmed; keep shadow & zero face-clip!
    if (this.mesh) this.mesh.visible = !hidden;
  }

  setCameraMode(mode = 'tpp') {
    const next = mode === 'fpp' ? 'fpp' : 'tpp';
    if (next === this.camMode) return;
    this.camMode = next;
    // Gently center pitch when switching into FPP so horizon starts natural
    if (next === 'fpp') {
      this.camPitch = clamp(this.camPitch, -1.32, 1.32);
    } else {
      this.camPitch = clamp(this.camPitch, -1.24, 1.15);
      if (this.camDist < 3.6) this.camDist = 6.2;
      this._setFppBodyHidden(false);
    }
    if (this.onToast) {
      this.onToast(next === 'fpp' ? 'First-Person Camera (FPP) • Press [P / F5] for TPP' : 'Third-Person Camera (TPP) • Press [P / F5] for FPP');
    }
  }

  toggleCameraMode() {
    this.setCameraMode(this.camMode === 'fpp' ? 'tpp' : 'fpp');
  }

  setCharacterModel(gender = 'male') {
    const key = gender === 'female' ? 'player_female' : 'player';
    if (key === this.modelKey && this.visual) return;
    this.modelKey = key;
    if (this.mesh) this.scene.remove(this.mesh);
    this.visual = this.registry.createEntityVisual(key);
    this.mesh = this.visual.root;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    if (this.visual.setWeaponMode) this.visual.setWeaponMode(this.weaponMode);
    this.syncWeaponVisuals();
    if (this.state.weaponTier >= 2 && this.visual.setWeaponTempered) this.visual.setWeaponTempered(true);
    if (this.visual.parts.lanternLight) {
      this.visual.parts.lanternLight.intensity = this.lanternOn ? 8.5 : 0;
    }
    this._smoothBodyHidden = false;
    this._setFppBodyHidden(this._fppBlend > 0.78);
    this.scene.add(this.mesh);
  }

  teleportTo(x, z) {
    const ty = getTerrainHeight(x, z);
    const support = this.collisions.getSupportHeight(x, z, ty, ty + 3, 4);
    this.position.set(x, support, z);
    this.velocity.set(0, 0, 0);
    this.grounded = true;
    this._wasAirborne = false;
    this._airPeakY = support;
    this.mesh.position.copy(this.position);
    this._snapCameraNext = true;
  }

  update(dt, time, sensitivity = 1.0, invertY = false) {
    const { dx, dy } = this.input.consumeMouseDelta();
    const wheel = this.input.consumeWheel();

    // [P / F5] Toggle First-Person (FPP) <-> Third-Person (TPP)!
    if (this.input.consumePress('KeyP') || this.input.consumePress('F5')) {
      this.toggleCameraMode();
    }

    // Raw mouse input drives target angles (clamped gently for silky FPP/TPP look!)
    const sensScale = this.camMode === 'fpp' ? 0.88 : 1.0;
    this.camYaw -= dx * 0.0028 * sensitivity * sensScale;
    const yDir = invertY ? -1 : 1;
    const minPitch = this.camMode === 'fpp' ? -1.36 : -1.24;
    const maxPitch = this.camMode === 'fpp' ? 1.32 : 1.15;
    this.camPitch = clamp(this.camPitch + dy * 0.0024 * sensitivity * yDir * sensScale, minPitch, maxPitch);

    // Scroll zoom seamlessly switches between TPP and FPP at closest range!
    if (wheel !== 0) {
      if (this.camMode === 'fpp') {
        if (wheel > 0) {
          this.camDist = 4.0;
          this.setCameraMode('tpp');
        }
      } else {
        const nextDist = this.camDist + wheel * 0.78;
        if (nextDist < 2.35 && wheel < 0) {
          this.setCameraMode('fpp');
        } else {
          this.camDist = clamp(nextDist, 2.6, 13.5);
        }
      }
    }

    // Frame-rate-independent exponential smoothing on mouse orbit angles (butter smooth, zero jitter!)
    const angleRate = this.camMode === 'fpp' ? 20.0 : 16.5;
    const angleAlpha = 1 - Math.exp(-angleRate * dt);
    this._smoothCamYaw += (this.camYaw - this._smoothCamYaw) * angleAlpha;
    this._smoothCamPitch += (this.camPitch - this._smoothCamPitch) * angleAlpha;

    // Toggle hip lantern torch (T)
    if (this.input.consumePress('KeyT')) {
      this.lanternOn = !this.lanternOn;
      if (this.visual.parts.lanternLight) {
        this.visual.parts.lanternLight.intensity = this.lanternOn ? 8.5 : 0;
      }
      this.audio.playChime(this.lanternOn ? 660 : 440);
    }

    // [X] Toggle Equipped Melee (Sword OR Spear!), [Z] Toggle Equipped Ranged (Bow OR Crossbow!)
    if (this.input.consumePress('KeyX')) {
      this.bowDrawing = false;
      this.bowCharge = 0;
      if (this.visual.setBowDraw) this.visual.setBowDraw(0);
      const melee = this.state.getEquippedMelee();
      const targetMode = melee.kind; // 'sword' | 'spear'
      this.weaponMode = this.weaponMode === targetMode ? 'none' : targetMode;
      this.syncWeaponVisuals();
      this.audio.playSwordSwing();
      if (this.onToast) {
        this.onToast(this.weaponMode !== 'none' ? `${melee.name} drawn!` : `${melee.name} sheathed.`);
      }
    }
    if (this.input.consumePress('KeyZ')) {
      this.bowDrawing = false;
      this.bowCharge = 0;
      if (this.visual.setBowDraw) this.visual.setBowDraw(0);
      const ranged = this.state.getEquippedRanged();
      const targetMode = ranged.kind; // 'bow' | 'crossbow'
      this.weaponMode = this.weaponMode === targetMode ? 'none' : targetMode;
      this.syncWeaponVisuals();
      this.audio.playChime(this.weaponMode !== 'none' ? 523.25 : 392);
      if (this.onToast) {
        this.onToast(
          this.weaponMode === 'bow'
            ? `${ranged.name} ready! Hold Click / F to draw & release.`
            : this.weaponMode === 'crossbow'
              ? `${ranged.name} ready! Click / F to fire flat bolts.`
              : `${ranged.name} stowed.`
        );
      }
    }

    // Update tempered blade glow if forged
    if (this.state.weaponTier >= 2) {
      this.visual.setWeaponTempered(true);
    }

    // Movement input vector relative to camera yaw
    let fwd = 0;
    let right = 0;
    if (this.input.isDown('KeyW') || this.input.isDown('ArrowUp')) fwd += 1;
    if (this.input.isDown('KeyS') || this.input.isDown('ArrowDown')) fwd -= 1;
    if (this.input.isDown('KeyD') || this.input.isDown('ArrowRight')) right += 1;
    if (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft')) right -= 1;

    const moving = fwd !== 0 || right !== 0;
    const wantsSprint = (this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight')) && moving && this.state.stamina > 2 && !this.bowDrawing;

    // Generous buffed SP stamina curve: sprint lasts ~4x longer and recovers briskly!
    if (wantsSprint) {
      this.state.stamina = Math.max(0, this.state.stamina - dt * 9.5);
    } else {
      this.state.stamina = Math.min(this.state.maxStamina, this.state.stamina + dt * 28.0);
    }

    // Tick skill cooldowns & combo window
    for (const k of Object.keys(this.skills)) {
      this.skills[k].cd = Math.max(0, this.skills[k].cd - dt);
    }
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.comboStep = 0;
    this.camPunch = Math.max(0, this.camPunch - dt * 4.5);

    const baseSpeed = this.bowDrawing ? 3.5 : (wantsSprint ? 12.2 : 6.6);
    let vxTarget = 0;
    let vzTarget = 0;
    if (moving) {
      const len = Math.hypot(fwd, right);
      fwd /= len;
      right /= len;
      // Camera forward vector projected onto XZ (uses smoothed yaw for zero wobble!)
      const fx = -Math.sin(this._smoothCamYaw);
      const fz = -Math.cos(this._smoothCamYaw);
      const rx = Math.cos(this._smoothCamYaw);
      const rz = -Math.sin(this._smoothCamYaw);
      vxTarget = (fx * fwd + rx * right) * baseSpeed;
      vzTarget = (fz * fwd + rz * right) * baseSpeed;
      if (this.camMode === 'tpp') {
        const moveAngle = Math.atan2(vxTarget, vzTarget);
        this.facingYaw = dampAngle(this.facingYaw, moveAngle, 12, dt);
      }
    }
    // In FPP, player body smoothly aligns with view direction for crisp strafing & ranged aim!
    if (this.camMode === 'fpp') {
      this.facingYaw = dampAngle(this.facingYaw, this._smoothCamYaw + Math.PI, 20, dt);
    }

    const accel = this.grounded ? 14 : 5;
    if (this.dashTimer > 0) {
      // High-speed Shadow Dash leaving blazing light-streak afterimage trail!
      this.dashTimer -= dt;
      this.dashTrailAccum += dt;
      this.velocity.x = this.dashDirX * 30.0;
      this.velocity.z = this.dashDirZ * 30.0;
      if (this.dashTrailAccum >= 0.032) {
        this.dashTrailAccum = 0;
        if (this.effects) this.effects.spawnDashTrail(this.position, this.facingYaw, this.state.weaponTier >= 2);
      }
      if (this.hitCallback) {
        this.hitCallback(this.position.x, this.position.y + 1.0, this.position.z, 2.2, this.state.weaponTier >= 2 ? 22 : 12);
      }
    } else {
      this.velocity.x = damp(this.velocity.x, vxTarget, accel, dt);
      this.velocity.z = damp(this.velocity.z, vzTarget, accel, dt);
    }

    // Jump
    if (this.grounded && this.input.consumePress('Space') && this.state.stamina > 6) {
      this.velocity.y = 8.4;
      this.grounded = false;
      this.state.stamina = Math.max(0, this.state.stamina - 6);
    }

    // Gravity
    this.velocity.y -= 21.0 * dt;

    // Integrate horizontal & resolve collisions
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.collisions.resolveCircle(this.position, this.radius, this.position.y + 0.1, this.position.y + this.height);

    // Soft world play boundary inside mountain ring
    const dWorld = Math.hypot(this.position.x, this.position.z);
    if (dWorld > WORLD_PLAY_RADIUS) {
      const s = WORLD_PLAY_RADIUS / dWorld;
      this.position.x *= s;
      this.position.z *= s;
    }

    // Vertical ground / bridge / porch / floor support detection
    this.position.y += this.velocity.y * dt;
    const terrainY = getTerrainHeight(this.position.x, this.position.z);
    const supportY = this.collisions.getSupportHeight(this.position.x, this.position.z, terrainY, this.position.y, 1.45);
    const swimFloor = WATER_LEVEL - 0.65;
    const floorY = Math.max(supportY, swimFloor);

    // Track airborne peak height for realistic FALL DAMAGE!
    const wasGrounded = this.grounded;
    if (this.position.y <= floorY) {
      this.position.y = floorY;
      this.velocity.y = 0;
      this.grounded = true;
    } else if (this.position.y - floorY < 0.25 && this.velocity.y <= 0) {
      this.position.y = floorY;
      this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
      if (!this._wasAirborne) {
        this._wasAirborne = true;
        this._airPeakY = this.position.y;
      } else if (this.position.y > this._airPeakY) {
        this._airPeakY = this.position.y;
      }
    }

    if (!wasGrounded && this.grounded && this._wasAirborne) {
      const drop = this._airPeakY - this.position.y;
      this._wasAirborne = false;
      this._airPeakY = this.position.y;
      const inWater = terrainY < WATER_LEVEL - 0.3 && Math.abs(this.position.y - swimFloor) < 0.45;
      if (drop > 4.6) {
        const rawDmg = Math.round((drop - 4.2) * 5.8);
        const dmg = inWater ? Math.round(rawDmg * 0.25) : rawDmg;
        if (dmg >= 4) {
          this.camPunch = 0.65;
          if (this.onFallDamage) this.onFallDamage(dmg, drop);
        }
      }
    }

    // Combat: [X] Sword/Spear Melee, [Z] Bow (hold & release) OR Crossbow (crisp flat bolt!)
    const tempered = this.state.weaponTier >= 2;
    const eqMelee = this.state.getEquippedMelee();
    const eqRanged = this.state.getEquippedRanged();
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    const pressedAttack = this.input.consumeClick() || this.input.consumePress('KeyF');
    const holdingBowInput = this.input.isLeftDown() || this.input.isDown('KeyF');
    const releasedBowInput = this.input.consumeLeftRelease();

    if (this.weaponMode === 'bow') {
      // Aim facing smoothly toward camera crosshair while drawing
      if (this.bowDrawing) {
        this.camera.getWorldDirection(this._aimDir);
        const aimYaw = Math.atan2(this._aimDir.x, this._aimDir.z);
        this.facingYaw = dampAngle(this.facingYaw, aimYaw, 18, dt);
        this.bowCharge = Math.min(1.0, this.bowCharge + dt * 1.38);
        if (this.visual.setBowDraw) this.visual.setBowDraw(this.bowCharge);
        if (!holdingBowInput || releasedBowInput) {
          const power = Math.max(0.38, this.bowCharge);
          const dmgBase = this.state.getEffectiveRangedDmg();
          const dmg = Math.round(dmgBase * (0.55 + power * 0.95));
          this.bowDrawing = false;
          this.bowCharge = 0;
          this.attackCooldown = eqRanged.cooldown || 0.28;
          this.state.stamina = Math.max(0, this.state.stamina - 4);
          this._arrowOrigin.set(
            this.position.x + this._aimDir.x * 0.85,
            this.position.y + 1.48,
            this.position.z + this._aimDir.z * 0.85
          );
          if (this.visual.setBowDraw) this.visual.setBowDraw(0);
          if (this.visual.triggerBowShot) this.visual.triggerBowShot(power);
          this._fppShotT = 1.0;
          if (this.audio.playBowRelease) this.audio.playBowRelease(power);
          else this.audio.playChime(tempered ? 784 : 659.25);
          this.camPunch = 0.14 + power * 0.18;
          if (this.effects && this.effects.spawnArrow) {
            this.effects.spawnArrow(this._arrowOrigin, this._aimDir, dmg, tempered || Boolean(eqRanged.glowColor), power, eqRanged.arrowSpeed, eqRanged.glowColor);
          }
        }
      } else if ((pressedAttack || holdingBowInput) && this.attackCooldown <= 0 && this.state.stamina >= 4) {
        this.bowDrawing = true;
        this.bowCharge = 0.08;
        if (this.visual.setBowDraw) this.visual.setBowDraw(0.08);
        if (this.audio.playBowDraw) this.audio.playBowDraw();
      }
    } else if (this.weaponMode === 'crossbow' && (pressedAttack || holdingBowInput) && this.attackCooldown <= 0) {
      if (this.state.stamina >= 4) {
        this.camera.getWorldDirection(this._aimDir);
        this.facingYaw = Math.atan2(this._aimDir.x, this._aimDir.z);
        this.attackCooldown = eqRanged.cooldown || 0.4;
        this.state.stamina = Math.max(0, this.state.stamina - 4);
        this._arrowOrigin.set(
          this.position.x + this._aimDir.x * 0.9,
          this.position.y + 1.46,
          this.position.z + this._aimDir.z * 0.9
        );
        if (this.visual.triggerCrossbowShot) this.visual.triggerCrossbowShot();
        this._fppShotT = 1.0;
        if (this.audio.playBowRelease) this.audio.playBowRelease(1.0);
        this.camPunch = 0.24;
        if (this.effects && this.effects.spawnCrossbowBolt) {
          this.effects.spawnCrossbowBolt(
            this._arrowOrigin,
            this._aimDir,
            this.state.getEffectiveRangedDmg(),
            eqRanged.arrowSpeed || 82,
            eqRanged.glowColor || (tempered ? '#5cf6ff' : null)
          );
        }
      }
    } else if (pressedAttack && this.attackCooldown <= 0) {
      if (this.weaponMode === 'sword' || this.weaponMode === 'spear') {
        if (this.state.stamina >= 6) {
          const isSpear = this.weaponMode === 'spear';
          const idx = isSpear ? 4 : this.comboStep;
          if (!isSpear) {
            this.comboStep = (this.comboStep + 1) % 3;
            this.comboResetTimer = 1.25;
          }
          const baseSpd = eqMelee.speed || 0.34;
          this.attackCooldown = isSpear ? baseSpd : (idx === 2 ? baseSpd * 1.55 : baseSpd);
          this.state.stamina = Math.max(0, this.state.stamina - 6);
          this.visual.triggerAttack(idx);
          this._fppSwingT = 1.0;
          this.audio.playSwordSwing();
          this.velocity.x += Math.sin(this.facingYaw) * (isSpear ? 4.8 : idx === 2 ? 6.5 : 3.2);
          this.velocity.z += Math.cos(this.facingYaw) * (isSpear ? 4.8 : idx === 2 ? 6.5 : 3.2);
          this.camPunch = isSpear ? 0.28 : idx === 2 ? 0.45 : 0.2;
          const vfxColor = eqMelee.glowColor || (tempered ? '#5ef6ff' : '#ffe4a8');
          if (this.effects) {
            if (isSpear && this.effects.spawnSpearThrust) {
              this.effects.spawnSpearThrust(this.position, this.facingYaw, eqMelee.reach, vfxColor);
            } else {
              this.effects.spawnSlashArc(this.position, this.facingYaw, idx, tempered || Boolean(eqMelee.glowColor));
            }
          }
          if (this.hitCallback) {
            const reach = eqMelee.reach || 2.9;
            const fwdDist = isSpear ? reach * 0.62 : 2.1;
            const hitX = this.position.x + Math.sin(this.facingYaw) * fwdDist;
            const hitZ = this.position.z + Math.cos(this.facingYaw) * fwdDist;
            const baseDmg = this.state.getEffectiveMeleeDmg();
            const hit = this.hitCallback(hitX, this.position.y + 1.0, hitZ, isSpear ? reach * 0.6 : (idx === 2 ? reach * 1.08 : reach * 0.96), idx === 2 ? baseDmg * 1.45 : baseDmg);
            if (hit && this.effects) {
              this.effects.spawnSparks(new THREE.Vector3(hitX, this.position.y + 1.2, hitZ), idx === 2 ? 14 : 8, vfxColor);
            }
          }
        }
      } else if (this.onToast) {
        this.attackCooldown = 0.6;
        this.onToast('Press [X] for Melee or [Z] for Ranged weapon. Visit Ironvale Armory to buy more!');
      }
    }

    // Smooth cinematic FOV zoom when drawing bow + tiny energetic sprint widen in FPP!
    const sprintFovBoost = (this.camMode === 'fpp' && wantsSprint) ? 5.5 : 0;
    const fppBase = this.camMode === 'fpp' ? 68 : this._baseFov;
    const targetFov = (this.bowDrawing ? (fppBase - this.bowCharge * 12.5) : (fppBase + sprintFovBoost));
    this._smoothFov += (targetFov - this._smoothFov) * (1 - Math.exp(-11 * dt));
    if (Math.abs(this.camera.fov - this._smoothFov) > 0.04) {
      this.camera.fov = this._smoothFov;
      this.camera.updateProjectionMatrix();
    }

    // Skill 1 [1 / C]: Shadow Dash (blazing light-streak dash!)
    if ((this.input.consumePress('Digit1') || this.input.consumePress('KeyC')) && this.skills.dash.cd <= 0 && this.state.stamina >= this.skills.dash.cost) {
      this.skills.dash.cd = this.skills.dash.maxCd;
      this.state.stamina -= this.skills.dash.cost;
      this.dashTimer = 0.22;
      this.dashTrailAccum = 0.04;
      this.dashDirX = moving ? vxTarget / baseSpeed : Math.sin(this.facingYaw);
      this.dashDirZ = moving ? vzTarget / baseSpeed : Math.cos(this.facingYaw);
      this.facingYaw = Math.atan2(this.dashDirX, this.dashDirZ);
      this.camPunch = 0.35;
      this.audio.playSwordSwing();
    }

    // Skill 2 [2 / R]: Whirlwind Arc (360° glowing spinning blade storm!)
    if ((this.input.consumePress('Digit2') || this.input.consumePress('KeyR')) && this.skills.whirlwind.cd <= 0 && this.state.stamina >= this.skills.whirlwind.cost) {
      this.skills.whirlwind.cd = this.skills.whirlwind.maxCd;
      this.state.stamina -= this.skills.whirlwind.cost;
      this.visual.triggerAttack(3);
      this.audio.playSwordSwing();
      this.camPunch = 0.48;
      if (this.effects) this.effects.spawnWhirlwind(this.position, tempered);
      if (this.hitCallback) {
        this.hitCallback(this.position.x, this.position.y + 1.0, this.position.z, 4.4, tempered ? 68 : 40);
      }
    }

    // Skill 3 [3 / V]: Aether Wave (crescent energy projectile!)
    if ((this.input.consumePress('Digit3') || this.input.consumePress('KeyV')) && this.skills.wave.cd <= 0 && this.state.stamina >= this.skills.wave.cost) {
      this.skills.wave.cd = this.skills.wave.maxCd;
      this.state.stamina -= this.skills.wave.cost;
      this.visual.triggerAttack(1);
      this.audio.playChime(659.25);
      if (this.effects) this.effects.spawnAetherWave(this.position, this.facingYaw, tempered ? 56 : 34, tempered);
    }

    // Skill 4 [4 / H]: Sunleaf Mend (instant healing pulse!)
    if ((this.input.consumePress('Digit4') || this.input.consumePress('KeyH')) && this.skills.heal.cd <= 0 && this.state.stamina >= this.skills.heal.cost) {
      this.skills.heal.cd = this.skills.heal.maxCd;
      this.state.stamina -= this.skills.heal.cost;
      this.state.heal(45);
      this.audio.playChime(523.25);
      if (this.effects) this.effects.spawnHealAura(this.position);
    }

    // Player head/face tracking follows where camera is looking (up to sky, down, left/right!)
    if (this.visual.setLookTarget) {
      const lookWorldYaw = Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
      let relYaw = lookWorldYaw - this.facingYaw;
      while (relYaw > Math.PI) relYaw -= Math.PI * 2;
      while (relYaw < -Math.PI) relYaw += Math.PI * 2;
      const clampedYaw = clamp(relYaw, -0.82, 0.82);
      const clampedPitch = clamp(this.camPitch * 0.72, -0.72, 0.44);
      this.visual.setLookTarget(clampedYaw, clampedPitch, true);
    }

    // Update character mesh & animations
    const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this.visual.animate(this.grounded ? (hSpeed > 0.35 ? 'walk' : 'idle') : 'jump', hSpeed, dt, time);

    // Footstep SFX
    if (this.grounded && hSpeed > 1.2) {
      this.stepTimer -= dt * (wantsSprint ? 1.45 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.38;
        this.audio.playFootstep(getSurfaceType(this.position.x, this.position.z, this.position.y), wantsSprint);
      }
    }

    // =========================================================================
    // SILKY-SMOOTH DUAL CAMERA ENGINE: Seamless FPP <-> TPP Blend
    // =========================================================================
    const interiorZone = this.collisions.getInteriorZoneAt(this.position.x, this.position.y + 1.0, this.position.z);
    this._inInterior = !!interiorZone;

    // Smooth FPP transition blend (0 = TPP, 1 = FPP)
    const targetFpp = this.camMode === 'fpp' ? 1.0 : 0.0;
    this._fppBlend += (targetFpp - this._fppBlend) * (1 - Math.exp(-12.5 * dt));
    if (Math.abs(targetFpp - this._fppBlend) < 0.002) this._fppBlend = targetFpp;

    // Hide character body smoothly once inside head-space so nothing ever clips near plane!
    this._setFppBodyHidden(this._fppBlend > 0.72);

    // Subtle organic FPP walk/sprint head-bob (silenced when standing still or drawing bow!)
    const bobTarget = (this.grounded && hSpeed > 0.6 && !this.bowDrawing)
      ? (wantsSprint ? 0.058 : 0.03) * Math.min(1, hSpeed / 6.5)
      : 0.0;
    this._bobAmp += (bobTarget - this._bobAmp) * (1 - Math.exp(-10 * dt));
    if (this._bobAmp > 0.001) {
      this._bobPhase += dt * (wantsSprint ? 12.2 : 8.4);
    }
    const bobY = Math.sin(this._bobPhase * 2) * this._bobAmp;
    const bobX = Math.cos(this._bobPhase) * this._bobAmp * 0.55;

    // --- 1. Compute Third-Person Target Position & LookAt ---
    const targetDist = interiorZone ? Math.min(this.camDist, interiorZone.maxCamDist) : this.camDist;
    this._smoothCamDist = damp(this._smoothCamDist, targetDist, interiorZone ? 10.0 : 6.5, dt);

    const effTppPitch = interiorZone ? clamp(this._smoothCamPitch, -0.45, 0.52) : this._smoothCamPitch;
    if (interiorZone && this.camMode === 'tpp' && this.camPitch > 0.52) {
      this.camPitch = damp(this.camPitch, 0.52, 8, dt);
    }

    const armPitch = Math.max(effTppPitch, -0.2);
    const skyTilt = Math.max(0, -effTppPitch - 0.2);

    this._camTarget.set(this.position.x, this.position.y + (interiorZone ? 1.52 : 1.65), this.position.z);
    const punchDist = Math.max(1.15, this._smoothCamDist - this.camPunch * 0.42);
    const horz = Math.cos(armPitch) * punchDist;
    const vert = Math.sin(armPitch) * punchDist;
    this._camDesired.set(
      this._camTarget.x + Math.sin(this._smoothCamYaw) * horz,
      this._camTarget.y + vert,
      this._camTarget.z + Math.cos(this._smoothCamYaw) * horz
    );

    const hitT = this.collisions.raycastCamera(this._camTarget, this._camDesired, interiorZone ? 0.36 : 0.28);
    // Asymmetric smooth collision damping: pulls IN fast against walls, recovers OUT smoothly!
    const colRate = hitT < this._smoothCollisionDist ? 26.0 : 7.5;
    this._smoothCollisionDist += (hitT - this._smoothCollisionDist) * (1 - Math.exp(-colRate * dt));
    const safeT = clamp(this._smoothCollisionDist, 0.14, 1.0);
    if (safeT < 0.999) {
      this._camDesired.lerpVectors(this._camTarget, this._camDesired, safeT);
    }

    if (interiorZone) {
      this.collisions.clampCameraToInterior(this._camDesired, interiorZone, 0.46);
    } else {
      const camGround = getTerrainHeight(this._camDesired.x, this._camDesired.z) + 0.65;
      if (this._camDesired.y < camGround) this._camDesired.y = camGround;
    }

    // Close-wall shoulder lift guard for TPP
    const camDistSq =
      (this._camDesired.x - this.position.x) ** 2 +
      (this._camDesired.z - this.position.z) ** 2;
    if (camDistSq < 0.92 * 0.92) {
      const lift = (0.92 - Math.sqrt(camDistSq)) * 0.58;
      this._camDesired.y += lift;
      if (interiorZone) {
        this._camDesired.y = Math.min(this._camDesired.y, interiorZone.maxY - 0.36);
      }
    }

    // Smoothly tilt TPP look target skyward when looking steeply up
    if (skyTilt > 0.001) {
      const lookDist = 14.0;
      const elev = Math.min(1.32, skyTilt * 1.15);
      const fwdX = -Math.sin(this._smoothCamYaw) * Math.cos(elev);
      const fwdZ = -Math.cos(this._smoothCamYaw) * Math.cos(elev);
      const fwdY = Math.sin(elev);
      const blend = Math.min(1, skyTilt / 0.22);
      const sx = this._camDesired.x + fwdX * lookDist;
      const sy = this._camDesired.y + fwdY * lookDist + 0.45;
      const sz = this._camDesired.z + fwdZ * lookDist;
      this._camTarget.set(
        this._camTarget.x + (sx - this._camTarget.x) * blend,
        this._camTarget.y + (sy - this._camTarget.y) * blend,
        this._camTarget.z + (sz - this._camTarget.z) * blend
      );
    }

    // --- 2. Compute First-Person Eye Position & Look Target ---
    const eyeHeight = (this.modelKey === 'player_female' ? 1.56 : 1.64) + bobY;
    const fppPitch = clamp(this._smoothCamPitch, -1.36, 1.32);
    const cosP = Math.cos(fppPitch);
    // Convention match with TPP: camYaw=0 looks along -Z, +camPitch looks DOWN!
    this._fppForward.set(
      -Math.sin(this._smoothCamYaw) * cosP,
      -Math.sin(fppPitch),
      -Math.cos(this._smoothCamYaw) * cosP
    );
    const rightX = Math.cos(this._smoothCamYaw);
    const rightZ = -Math.sin(this._smoothCamYaw);
    this._fppPos.set(
      this.position.x + rightX * bobX - Math.sin(this._smoothCamYaw) * 0.14,
      this.position.y + eyeHeight,
      this.position.z + rightZ * bobX - Math.cos(this._smoothCamYaw) * 0.14
    );
    if (interiorZone) {
      this.collisions.clampCameraToInterior(this._fppPos, interiorZone, 0.34);
    }
    this._fppLook.copy(this._fppPos).addScaledVector(this._fppForward, 12.0);
    // Subtle recoil punch tilt in FPP
    if (this.camPunch > 0.005) {
      this._fppLook.y += this.camPunch * 0.28;
    }

    // --- 3. Blend smoothly between TPP & FPP + Smooth Camera Follow ---
    const f = this._fppBlend * this._fppBlend * (3 - 2 * this._fppBlend); // smoothstep easing
    this._camDesired.lerp(this._fppPos, f);
    this._camTarget.lerp(this._fppLook, f);

    if (this._snapCameraNext) {
      this._snapCameraNext = false;
      this._smoothCamYaw = this.camYaw;
      this._smoothCamPitch = this.camPitch;
      this.camera.position.copy(this._camDesired);
      this._smoothLookAt.copy(this._camTarget);
    } else if (f > 0.98) {
      // Crisp ultra-responsive eye follow in FPP (mouse angles are already smoothly damped!)
      const fppPosAlpha = 1 - Math.exp(-32 * dt);
      this.camera.position.lerp(this._camDesired, fppPosAlpha);
      this._smoothLookAt.copy(this._camTarget);
    } else {
      const followRate = interiorZone || safeT < 0.92 ? 22 : 13.5;
      const posAlpha = 1 - Math.exp(-followRate * dt);
      const lookAlpha = 1 - Math.exp(-18.5 * dt);
      this.camera.position.lerp(this._camDesired, posAlpha);
      this._smoothLookAt.lerp(this._camTarget, lookAlpha);
    }

    if (interiorZone && f < 0.5) {
      this.collisions.clampCameraToInterior(this.camera.position, interiorZone, 0.42);
    }
    this.camera.lookAt(this._smoothLookAt);

    // Update crisp first-person weapon viewmodel (visible ONLY in FPP when Sword or Bow equipped!)
    if (this._fppRig) {
      this._fppSwingT = Math.max(0, this._fppSwingT - dt * 3.8);
      this._fppShotT = Math.max(0, this._fppShotT - dt * 3.4);
      const showVm = f > 0.72 && this.weaponMode !== 'none';
      this._fppRig.visible = showVm;
      if (showVm) {
        if (this._fppBladeMat && tempered) {
          this._fppBladeMat.color.set('#7ef4ff');
          this._fppBladeMat.emissive.set('#1ea8cc');
          this._fppBladeMat.emissiveIntensity = 0.75;
        }
        this._fppSword.visible = this.weaponMode === 'sword';
        this._fppSpear.visible = this.weaponMode === 'spear';
        this._fppBow.visible = this.weaponMode === 'bow';
        this._fppCrossbow.visible = this.weaponMode === 'crossbow';
        if (this._fppSword.visible) {
          const sw = Math.sin(this._fppSwingT * Math.PI);
          this._fppSword.position.set(0.38 - sw * 0.34, -0.34 + bobY * 0.6 + sw * 0.14, -0.58 - sw * 0.12);
          this._fppSword.rotation.set(0.22 - sw * 0.85, -0.34 + sw * 0.95, 0.16 + sw * 0.55);
        }
        if (this._fppSpear.visible) {
          const th = Math.sin(this._fppSwingT * Math.PI);
          this._fppSpear.position.set(0.36 - th * 0.1, -0.3 + bobY * 0.5 + th * 0.08, -0.68 - th * 0.48);
          this._fppSpear.rotation.set(0.18 - th * 0.18, -0.14, 0.08);
        }
        if (this._fppBow.visible) {
          const pull = this.bowCharge;
          const rec = this._fppShotT * 0.08;
          this._fppBow.position.set(-0.28 + pull * 0.08, -0.18 + bobY * 0.45 + pull * 0.04, -0.62 + rec);
          this._fppString.position.z = 0.19 + pull * 0.2;
          this._fppArrow.position.z = pull * 0.2;
          this._fppArrow.visible = this._fppShotT < 0.72;
        }
        if (this._fppCrossbow.visible) {
          const rec = this._fppShotT * 0.09;
          this._fppCrossbow.position.set(0.24, -0.24 + bobY * 0.4, -0.6 + rec);
          this._fppCrossbow.rotation.set(rec * 0.9, 0, 0);
          this._fppXbBolt.visible = this._fppShotT < 0.62;
        }
      }
    }
  }
}
