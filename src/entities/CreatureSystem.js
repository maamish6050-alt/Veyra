// Original Creature Ecosystem for VEYRA
// Populates every habitat across the open world with 9 original species + farm sheep:
// peaceful herbivores, woodland critters, soaring drakelets, territorial forest beasts,
// mountain rams, glowing cave sentinels, rare spirit-stags, nocturnal obsidian stalkers,
// and the monumental Sunken Ruins boss: KHAR'VETH, RUINS WARDEN.

import * as THREE from 'three';
import { LOCATIONS, WATER_LEVEL, getTerrainHeight } from '../world/terrainData.js';
import { createSeededRandom } from '../utils/noise.js';
import { dampAngle } from '../utils/helpers.js';

const SPECIES_STATS = {
  farm_sheep: { name: 'Woolly Ewe', hp: 30, speed: 1.5, hostile: false, aggro: 0, dmg: 0, radius: 14, rewardGold: 2 },
  mossdeer: { name: 'Meadow Mossdeer', hp: 45, speed: 2.6, hostile: false, aggro: 0, flee: 8, dmg: 0, radius: 26, rewardGold: 8 },
  puffle: { name: 'Timber Puffle', hp: 20, speed: 2.1, hostile: false, aggro: 0, flee: 6, dmg: 0, radius: 18, rewardGold: 5 },
  drakelet: { name: 'Skylark Drakelet', hp: 60, speed: 7.5, hostile: false, flying: true, dmg: 0, radius: 48 },
  wispstag: { name: 'Aether Wispstag', hp: 100, speed: 3.8, hostile: false, flee: 10, dmg: 0, radius: 28, rewardCrystal: 1, rewardGold: 25 },
  craghorn: { name: 'Craghorn Ram', hp: 85, speed: 3.4, hostile: true, aggro: 11, dmg: 8, radius: 22, rewardGold: 12 },
  thornback: { name: 'Sylvan Thornback', hp: 95, speed: 4.1, hostile: true, aggro: 14, dmg: 11, radius: 26, rewardGold: 18 },
  cavecrawler: { name: 'Glimmer Cavecrawler', hp: 80, speed: 3.9, hostile: true, aggro: 15, dmg: 12, radius: 12, rewardCrystal: 1, rewardGold: 15 },
  obsidian_stalker: { name: 'Obsidian Stalker', hp: 140, speed: 5.2, hostile: true, aggro: 24, dmg: 16, radius: 34, rewardGold: 30, ability: 'fireball', abilityCd: 4.8 },
  ember_drake: { name: 'Emberfang Wyvern', hp: 155, speed: 4.8, hostile: true, hovering: true, aggro: 32, dmg: 15, radius: 32, rewardGold: 45, rewardCrystal: 1, ability: 'fireball', abilityCd: 3.3, fireColor: '#ff5e12' },
  cinder_golem: { name: 'Magma Cinder Golem', hp: 210, speed: 2.7, hostile: true, aggro: 28, dmg: 20, radius: 26, rewardGold: 55, rewardCrystal: 1, ability: 'magma_aoe', abilityCd: 4.2, fireColor: '#ff4808' },
  frost_wraith: { name: 'Frostveil Wraith', hp: 135, speed: 3.8, hostile: true, aggro: 28, dmg: 14, radius: 28, rewardGold: 40, rewardCrystal: 1, ability: 'frost_aoe', abilityCd: 3.8, fireColor: '#5cf0ff' },
  storm_shaman: { name: 'Tempest Rune Shaman', hp: 150, speed: 3.1, hostile: true, aggro: 30, dmg: 17, radius: 26, rewardGold: 52, rewardCrystal: 1, ability: 'lightning_aoe', abilityCd: 3.5, fireColor: '#bc68ff' },
  plague_spore: { name: 'Rotbloom Sporefiend', hp: 125, speed: 3.0, hostile: true, aggro: 25, dmg: 14, radius: 24, rewardGold: 36, rewardCrystal: 1, ability: 'poison_aoe', abilityCd: 3.6, fireColor: '#66f538' },
  sand_scorpion: { name: 'Ironclad Scorpior', hp: 165, speed: 4.3, hostile: true, aggro: 26, dmg: 18, radius: 26, rewardGold: 44, rewardCrystal: 1, ability: 'seismic_aoe', abilityCd: 3.9, fireColor: '#ffaa28' },
  solar_sentinel: { name: 'Aether Solar Sentinel', hp: 195, speed: 3.2, hostile: true, hovering: true, aggro: 30, dmg: 19, radius: 28, rewardGold: 62, rewardCrystal: 1, ability: 'solar_aoe', abilityCd: 3.7, fireColor: '#ffe04d' },
  ruins_warden: { name: "Khar'Veth, Ruins Warden", hp: 380, speed: 3.1, hostile: true, boss: true, aggro: 34, dmg: 22, radius: 22, rewardCrystal: 3, rewardGold: 120, ability: 'boss_aoe', abilityCd: 3.8, fireColor: '#3ef2ff' }
};

export class CreatureSystem {
  constructor(scene, registry, audio, state, ui) {
    this.scene = scene;
    this.audio = audio;
    this.state = state;
    this.ui = ui;
    this.creatures = [];
    this.boss = null;
    this.rng = createSeededRandom(7711);
    // Reusable scratch vectors (zero per-frame allocations!)
    this._tmpOrigin = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    // Shared HP bar geometry & materials across ALL hostile monsters (zero duplicate GPU mats!)
    this._hpBgGeo = new THREE.PlaneGeometry(1.45, 0.16);
    this._hpFgGeo = new THREE.PlaneGeometry(1.36, 0.1);
    this._hpBgMat = new THREE.MeshBasicMaterial({ color: '#141214', side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    this._hpFgMat = new THREE.MeshBasicMaterial({ color: '#e64234', side: THREE.DoubleSide });

    const spawns = [
      // Farm sheep inside Riverbend Stables paddock (x=-108, z=-6)
      ...[-103, -98, -101, -106].map((x, i) => ({ species: 'farm_sheep', x, z: 0 + (i % 2) * 5 })),
      // Meadow Mossdeer across Whispering Meadows & valley
      { species: 'mossdeer', x: -330, z: 105 },
      { species: 'mossdeer', x: -395, z: 138 },
      { species: 'mossdeer', x: -245, z: 62 },
      { species: 'mossdeer', x: 180, z: -70 },
      { species: 'mossdeer', x: -24, z: -260 },
      // Timber Puffles (moved cleanly outside Royal Castle!)
      { species: 'puffle', x: 175, z: -18 },
      { species: 'puffle', x: -120, z: 130 },
      { species: 'puffle', x: 240, z: 120 },
      { species: 'puffle', x: -190, z: -130 },
      // Flying Skylark Drakelets soaring over Lake Silvermere, Stormwatch & Valley
      { species: 'drakelet', x: 75, z: -410, alt: 46 },
      { species: 'drakelet', x: -45, z: -340, alt: 52 },
      { species: 'drakelet', x: 280, z: 260, alt: 48 },
      { species: 'drakelet', x: -60, z: 600, alt: 44 },
      // Rare luminous Aether Wispstag near Lake Silvermere (dry meadow shore!)
      { species: 'wispstag', x: 162, z: -335 },
      // Mountain Craghorn Rams on Frostbite Ridge, Sunspire Plateau & Outer Peaks
      { species: 'craghorn', x: -510, z: -455 },
      { species: 'craghorn', x: -555, z: -498 },
      { species: 'craghorn', x: -350, z: -475 },
      { species: 'craghorn', x: -640, z: -320 },
      { species: 'craghorn', x: 695, z: -30 },
      { species: 'craghorn', x: 660, z: 145 },
      { species: 'craghorn', x: 255, z: -560 },
      { species: 'craghorn', x: -620, z: 180 },
      // Sylvan Thornbacks across Elderwood Forest, West Meadows & South Woods
      { species: 'thornback', x: -355, z: 410 },
      { species: 'thornback', x: -425, z: 495 },
      { species: 'thornback', x: -245, z: 365 },
      { species: 'thornback', x: -520, z: 295 },
      { species: 'thornback', x: 310, z: 320 },
      { species: 'thornback', x: 185, z: 465 },
      { species: 'thornback', x: -285, z: -165 },
      { species: 'thornback', x: -485, z: 65 },
      { species: 'thornback', x: 295, z: -265 },
      // Glimmer Cavecrawlers inside Crystal Cavern & rocky grotto approaches
      { species: 'cavecrawler', x: LOCATIONS.crystalCavern.x + 8, z: LOCATIONS.crystalCavern.z + 2 },
      { species: 'cavecrawler', x: LOCATIONS.crystalCavern.x + 12, z: LOCATIONS.crystalCavern.z - 4 },
      { species: 'cavecrawler', x: LOCATIONS.crystalCavern.x - 26, z: LOCATIONS.crystalCavern.z + 18 },
      { species: 'cavecrawler', x: LOCATIONS.crystalCavern.x - 42, z: LOCATIONS.crystalCavern.z - 22 },
      { species: 'cavecrawler', x: 345, z: -415 },
      // Large dangerous Obsidian Stalkers roaming ALL quadrants of VEYRA
      { species: 'obsidian_stalker', x: -460, z: 340 },
      { species: 'obsidian_stalker', x: 380, z: -430 },
      { species: 'obsidian_stalker', x: 560, z: 310 },
      { species: 'obsidian_stalker', x: -280, z: 585 },
      { species: 'obsidian_stalker', x: -595, z: -195 },
      { species: 'obsidian_stalker', x: 645, z: -265 },
      { species: 'obsidian_stalker', x: -195, z: -430 },
      { species: 'obsidian_stalker', x: 195, z: 635 },
      // EMBERFANG WYVERNS (Fireball breath!) soaring across every compass direction
      { species: 'ember_drake', x: 148, z: 108 },
      { species: 'ember_drake', x: 460, z: 260 },
      { species: 'ember_drake', x: 640, z: -120 },
      { species: 'ember_drake', x: -215, z: 95 },
      { species: 'ember_drake', x: -345, z: -215 },
      { species: 'ember_drake', x: 245, z: -175 },
      { species: 'ember_drake', x: -165, z: 455 },
      { species: 'ember_drake', x: 355, z: 430 },
      { species: 'ember_drake', x: 75, z: -265 },
      { species: 'ember_drake', x: -515, z: 185 },
      // MAGMA CINDER GOLEMS (Telegraphed Magma AoE Slam + Fireball Lob!)
      { species: 'cinder_golem', x: 235, z: 185 },
      { species: 'cinder_golem', x: 525, z: -190 },
      { species: 'cinder_golem', x: 390, z: -95 },
      { species: 'cinder_golem', x: 625, z: 85 },
      { species: 'cinder_golem', x: -295, z: 215 },
      { species: 'cinder_golem', x: -495, z: -85 },
      { species: 'cinder_golem', x: 315, z: 410 },
      { species: 'cinder_golem', x: 45, z: 325 },
      { species: 'cinder_golem', x: 175, z: -515 },
      // FROSTVEIL WRAITHS (Frost Nova AoE + Piercing Ice Shards!)
      { species: 'frost_wraith', x: -440, z: -380 },
      { species: 'frost_wraith', x: -290, z: -340 },
      { species: 'frost_wraith', x: -545, z: -355 },
      { species: 'frost_wraith', x: -185, z: -255 },
      { species: 'frost_wraith', x: 245, z: -395 },
      { species: 'frost_wraith', x: -340, z: 585 },
      { species: 'frost_wraith', x: -640, z: -485 },
      { species: 'frost_wraith', x: 420, z: -520 },
      // TEMPEST RUNE SHAMANS (Lightning Strike AoE + Arcane Orb!)
      { species: 'storm_shaman', x: -165, z: 245 },
      { species: 'storm_shaman', x: 365, z: 350 },
      { species: 'storm_shaman', x: 165, z: 295 },
      { species: 'storm_shaman', x: -365, z: 195 },
      { species: 'storm_shaman', x: -165, z: -135 },
      { species: 'storm_shaman', x: 285, z: 45 },
      { species: 'storm_shaman', x: 545, z: 145 },
      { species: 'storm_shaman', x: 115, z: 525 },
      { species: 'storm_shaman', x: -465, z: 490 },
      { species: 'storm_shaman', x: 485, z: -395 },
      // NEW AOE MONSTERS RIGHT AROUND GREENHOLLOW'S OUTSKIRTS (68m–108m — instant action right past the village edge!)
      { species: 'plague_spore', x: 6, z: -96 },
      { species: 'sand_scorpion', x: -26, z: 86 },
      { species: 'ember_drake', x: 96, z: 54 },
      { species: 'solar_sentinel', x: 96, z: -48 },
      { species: 'plague_spore', x: -94, z: 62 },
      { species: 'sand_scorpion', x: -128, z: -72 },
      { species: 'frost_wraith', x: -92, z: -88 },
      { species: 'storm_shaman', x: 52, z: 88 },
      // NEW AOE MONSTERS ACROSS ALL OUTER REGIONS (Rotbloom Sporefiend, Ironclad Scorpior & Solar Sentinel!)
      { species: 'plague_spore', x: -185, z: 165 },
      { species: 'plague_spore', x: -310, z: 330 },
      { species: 'plague_spore', x: 215, z: 265 },
      { species: 'plague_spore', x: 140, z: -175 },
      { species: 'plague_spore', x: -245, z: -145 },
      { species: 'plague_spore', x: 355, z: 185 },
      { species: 'sand_scorpion', x: 185, z: 35 },
      { species: 'sand_scorpion', x: 445, z: -65 },
      { species: 'sand_scorpion', x: 585, z: 225 },
      { species: 'sand_scorpion', x: -375, z: 25 },
      { species: 'sand_scorpion', x: -530, z: -255 },
      { species: 'sand_scorpion', x: 155, z: 425 },
      { species: 'solar_sentinel', x: 330, z: 290 },
      { species: 'solar_sentinel', x: 495, z: 40 },
      { species: 'solar_sentinel', x: 430, z: -255 },
      { species: 'solar_sentinel', x: -310, z: -425 },
      { species: 'solar_sentinel', x: -420, z: 395 },
      { species: 'solar_sentinel', x: 645, z: -195 },
      // Boss Guardian: Khar'Veth at Sunken Ruins courtyard!
      { species: 'ruins_warden', x: LOCATIONS.sunkenRuins.x, z: LOCATIONS.sunkenRuins.z + 2 }
    ];

    for (const sp of spawns) {
      const def = SPECIES_STATS[sp.species];
      const rig = registry.createEntityVisual(sp.species);
      const gy = def.flying ? sp.alt : getTerrainHeight(sp.x, sp.z);
      rig.root.position.set(sp.x, gy, sp.z);
      scene.add(rig.root);

      // Lightweight floating world-space HP bar using SHARED geo & mats (zero duplicate GPU mats!)
      let hpBar = null;
      let hpFill = null;
      if (def.hostile && !def.boss) {
        hpBar = new THREE.Group();
        const bg = new THREE.Mesh(this._hpBgGeo, this._hpBgMat);
        hpFill = new THREE.Mesh(this._hpFgGeo, this._hpFgMat);
        hpFill.position.z = 0.01;
        hpBar.add(bg, hpFill);
        hpBar.position.y = def.hovering
          ? 4.35
          : sp.species === 'cinder_golem'
            ? 4.45
            : sp.species === 'storm_shaman' || sp.species === 'plague_spore'
              ? 3.2
              : sp.species === 'sand_scorpion'
                ? 2.85
                : 2.35;
        hpBar.visible = false;
        rig.root.add(hpBar);
      }

      const c = {
        species: sp.species,
        def,
        rig,
        hpBar,
        hpFill,
        homeX: sp.x,
        homeZ: sp.z,
        alt: sp.alt || 34,
        pos: new THREE.Vector3(sp.x, gy, sp.z),
        yaw: this.rng() * Math.PI * 2,
        hp: def.hp,
        maxHp: def.hp,
        alive: true,
        targetX: sp.x,
        targetZ: sp.z,
        waitTimer: this.rng() * 3,
        attackTimer: 0,
        abilityTimer: (def.abilityCd || 4.0) * (0.45 + this.rng() * 0.5),
        castAnimTimer: 0,
        hurtFlash: 0,
        orbitPhase: this.rng() * Math.PI * 2
      };
      this.creatures.push(c);
      if (def.boss) this.boss = c;
    }
  }

  handlePlayerAttack(hitX, hitY, hitZ, reach, dmg, hitIds = null) {
    let hitAny = false;
    for (const c of this.creatures) {
      if (!c.alive || c.def.flying) continue;
      if (hitIds && hitIds.has(c)) continue;
      const dist = Math.hypot(c.pos.x - hitX, c.pos.z - hitZ);
      const hitRad = c.def.boss ? reach + 2.0 : c.def.hovering ? reach + 1.45 : reach + 0.85;
      const yCheck = c.def.hovering ? 5.6 : 4.2;
      if (dist <= hitRad && Math.abs(c.pos.y - hitY) < yCheck) {
        if (hitIds) hitIds.add(c);
        hitAny = true;
        c.hp -= dmg;
        c.hurtFlash = 0.22;
        if (c.hpBar && c.hpFill) {
          c.hpBar.visible = c.hp > 0 && c.hp < c.maxHp;
          const pct = Math.max(0.01, c.hp / c.maxHp);
          c.hpFill.scale.x = pct;
          c.hpFill.position.x = -(1 - pct) * 0.68;
        }
        // Subtle knockback away from hit center
        if (!c.def.boss && dist > 0.1) {
          c.pos.x += ((c.pos.x - hitX) / dist) * 1.1;
          c.pos.z += ((c.pos.z - hitZ) / dist) * 1.1;
        }
        this.audio.playHit(c.def.boss);
        if (c.hp <= 0) {
          c.alive = false;
          c.rig.root.visible = false;
          if (c.def.rewardGold) this.state.gold += c.def.rewardGold;
          if (c.def.rewardCrystal) this.state.crystals += c.def.rewardCrystal;
          this.audio.playChime(c.def.boss ? 523.25 : 659.25);
          if (c.def.boss) {
            this.state.bossDefeated = true;
            this.ui.showToast(`Defeated ${c.def.name}! +${c.def.rewardGold} Gold & +3 Aether Crystals!`);
          } else {
            this.ui.showToast(`Defeated ${c.def.name} (+${c.def.rewardGold || 0} Gold)`);
          }
        }
      }
    }
    return hitAny;
  }

  update(dt, time, playerPos, onDamagePlayer, effects = null, cameraPos = null) {
    let activeBoss = null;
    const frameTick = Math.floor(time * 20);
    const tmpOrigin = this._tmpOrigin;
    const tmpDir = this._tmpDir;

    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[i];
      if (!c.alive) continue;

      const distP = Math.hypot(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
      const maxVis = c.def.boss ? 340 : c.def.flying ? 360 : 275;
      if (distP > maxVis) {
        c.rig.root.visible = false;
        continue;
      }
      c.rig.root.visible = true;
      if (c.hpBar && c.hpBar.visible && cameraPos) {
        c.hpBar.lookAt(cameraPos);
      }
      const animateThisFrame = distP < 72 || c.def.boss || ((frameTick + i) % 3 === 0);

      if (c.def.flying) {
        const a = time * 0.22 + c.orbitPhase;
        c.pos.x = c.homeX + Math.cos(a) * c.def.radius * 0.65;
        c.pos.z = c.homeZ + Math.sin(a) * c.def.radius * 0.55;
        c.pos.y = c.alt + Math.sin(time * 0.7 + c.orbitPhase) * 3.5;
        c.rig.root.position.copy(c.pos);
        c.rig.root.rotation.y = -a;
        if (animateThisFrame) c.rig.animate('fly', c.def.speed, dt, time);
        continue;
      }

      if (c.hurtFlash > 0) {
        c.hurtFlash -= dt;
        c.rig.root.scale.setScalar(1.0 + Math.sin(c.hurtFlash * 35) * 0.08);
      } else {
        c.rig.root.scale.setScalar(1.0);
      }

      c.attackTimer = Math.max(0, c.attackTimer - dt);
      c.abilityTimer = Math.max(0, c.abilityTimer - dt);
      c.castAnimTimer = Math.max(0, c.castAnimTimer - dt);
      const distHome = Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ);

      let moveSpeed = 0;
      let animState = c.castAnimTimer > 0 ? 'cast' : 'idle';

      // Boss HUD range
      if (c.def.boss && distP < 44) {
        activeBoss = c;
      }

      if (c.def.hostile && distP < c.def.aggro && distHome < 62) {
        // Turn smoothly toward player
        const reach = c.def.boss ? 4.4 : c.def.hovering ? 12.5 : c.def.ability === 'lightning_aoe' ? 11.0 : 2.5;
        const targetYaw = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
        c.yaw = dampAngle(c.yaw, targetYaw, 6, dt);

        // SPECIAL ABILITY AI (Fireballs, Magma AoE Slam, Frost Nova AoE, Lightning Strike AoE & Boss Volley!)
        if (effects && c.def.ability && c.abilityTimer <= 0 && distP < c.def.aggro - 1) {
          c.abilityTimer = c.def.abilityCd || 4.0;
          c.castAnimTimer = 0.95;
          animState = 'cast';
          const ab = c.def.ability;
          const col = c.def.fireColor || '#ff6218';
          const blastCallback = (ex, _ey, ez, radius, dmg, name) => {
            this.audio.playExplosion?.(radius >= 5.0);
            const hitD = Math.hypot(playerPos.x - ex, playerPos.z - ez);
            if (hitD <= radius) onDamagePlayer(dmg, `${name} (${ab.includes('aoe') ? 'Blast' : 'Fireball'})`);
          };

          if (ab === 'fireball') {
            tmpOrigin.set(c.pos.x + Math.sin(c.yaw) * 1.1, c.pos.y + (c.def.hovering ? 2.8 : 1.55), c.pos.z + Math.cos(c.yaw) * 1.1);
            tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 1.0) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
            this.audio.playFireballCast?.();
            effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
              speed: c.def.hovering ? 20 : 17.5,
              dmg: c.def.dmg + 4,
              blastRadius: 3.6,
              color: col,
              attacker: c.def.name,
              scale: c.def.hovering ? 1.18 : 0.95,
              onExplode: blastCallback
            });
          } else if (ab === 'magma_aoe') {
            // Alternating telegraphed Magma AoE under player OR arcing fireball lob!
            if (this.rng() < 0.62) {
              const tx = playerPos.x;
              const tz = playerPos.z;
              const ty = getTerrainHeight(tx, tz);
              this.audio.playAoESlam?.();
              effects.spawnAoERing(tx, ty, tz, 5.4, 1.35, col, (ax, _ay, az, rad) => {
                this.audio.playExplosion?.(true);
                if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                  onDamagePlayer(c.def.dmg + 6, `${c.def.name} (Magma Slam)`);
                }
              });
            } else {
              tmpOrigin.set(c.pos.x, c.pos.y + 2.8, c.pos.z);
              tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 3.2) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
              this.audio.playFireballCast?.();
              effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
                speed: 16.5, gravity: 7.2, dmg: c.def.dmg + 5, blastRadius: 4.5, color: col, attacker: c.def.name, scale: 1.25, onExplode: blastCallback
              });
            }
          } else if (ab === 'frost_aoe') {
            if (distP < 10.5) {
              this.audio.playAoESlam?.();
              const tx = c.pos.x, tz = c.pos.z;
              effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 7.6, 1.15, col, (ax, _ay, az, rad) => {
                this.audio.playExplosion?.(false);
                if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                  onDamagePlayer(c.def.dmg + 4, `${c.def.name} (Frost Nova)`);
                }
              });
            } else {
              tmpOrigin.set(c.pos.x, c.pos.y + 1.85, c.pos.z);
              tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 1.0) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
              this.audio.playChime(784);
              effects.spawnEnemyIceShard(tmpOrigin, tmpDir, {
                speed: 25, dmg: c.def.dmg, color: col, attacker: c.def.name,
                onHit: (ex, _ey, ez, rad, dmg, name) => {
                  if (Math.hypot(playerPos.x - ex, playerPos.z - ez) <= rad) onDamagePlayer(dmg, `${name} (Frost Shard)`);
                }
              });
            }
          } else if (ab === 'lightning_aoe') {
            // Double telegraphed arcane lightning strikes targeting player!
            const tx = playerPos.x;
            const tz = playerPos.z;
            this.audio.playChime(587.33);
            effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 4.4, 1.05, col, (ax, _ay, az, rad) => {
              this.audio.playExplosion?.(false);
              if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                onDamagePlayer(c.def.dmg + 7, `${c.def.name} (Lightning Strike)`);
              }
            });
            tmpOrigin.set(c.pos.x, c.pos.y + 2.4, c.pos.z);
            tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 1.0) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
            effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
              speed: 18, dmg: 12, blastRadius: 2.8, color: col, coreColor: '#f5deff', attacker: c.def.name, scale: 0.85, onExplode: blastCallback
            });
          } else if (ab === 'poison_aoe') {
            // Toxic expanding spore ring + flying poison glob!
            this.audio.playAoESlam?.();
            const tx = playerPos.x, tz = playerPos.z;
            effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 6.2, 1.25, col, (ax, _ay, az, rad) => {
              this.audio.playExplosion?.(false);
              if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                onDamagePlayer(c.def.dmg + 5, `${c.def.name} (Toxic Nova)`);
              }
            });
            tmpOrigin.set(c.pos.x, c.pos.y + 1.8, c.pos.z);
            tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 1.0) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
            effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
              speed: 15.5, dmg: 10, blastRadius: 2.8, color: col, coreColor: '#d9ff8f', attacker: c.def.name, scale: 0.78, onExplode: blastCallback
            });
          } else if (ab === 'seismic_aoe') {
            // Massive earth-shattering amber shockwave ring around scorpion/player!
            this.audio.playAoESlam?.();
            const tx = distP < 9 ? c.pos.x : playerPos.x;
            const tz = distP < 9 ? c.pos.z : playerPos.z;
            effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 6.8, 1.15, col, (ax, _ay, az, rad) => {
              this.audio.playExplosion?.(true);
              if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                onDamagePlayer(c.def.dmg + 7, `${c.def.name} (Seismic Slam)`);
              }
            });
          } else if (ab === 'solar_aoe') {
            // Blazing twin golden Solar Nova + high-speed sunbolt!
            this.audio.playChime(659.25);
            const tx = playerPos.x, tz = playerPos.z;
            effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 5.6, 1.2, col, (ax, _ay, az, rad) => {
              this.audio.playExplosion?.(true);
              if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                onDamagePlayer(c.def.dmg + 8, `${c.def.name} (Solar Nova)`);
              }
            });
            tmpOrigin.set(c.pos.x, c.pos.y + 2.6, c.pos.z);
            tmpDir.set(playerPos.x - tmpOrigin.x, (playerPos.y + 1.0) - tmpOrigin.y, playerPos.z - tmpOrigin.z).normalize();
            effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
              speed: 22, dmg: 14, blastRadius: 3.1, color: col, coreColor: '#ffffe0', attacker: c.def.name, scale: 0.96, onExplode: blastCallback
            });
          } else if (ab === 'boss_aoe') {
            // Boss alternates Runic Ground Slam AoE & 3-orb Fire/Aether fan volley!
            if (this.rng() < 0.55) {
              const tx = playerPos.x;
              const tz = playerPos.z;
              this.audio.playAoESlam?.();
              effects.spawnAoERing(tx, getTerrainHeight(tx, tz), tz, 6.8, 1.3, col, (ax, _ay, az, rad) => {
                this.audio.playExplosion?.(true);
                if (Math.hypot(playerPos.x - ax, playerPos.z - az) <= rad) {
                  onDamagePlayer(c.def.dmg + 8, `${c.def.name} (Runic Slam)`);
                }
              });
            } else {
              this.audio.playFireballCast?.();
              for (const spread of [-0.26, 0, 0.26]) {
                tmpOrigin.set(c.pos.x, c.pos.y + 3.4, c.pos.z);
                const baseYaw = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z) + spread;
                tmpDir.set(Math.sin(baseYaw), -0.1, Math.cos(baseYaw)).normalize();
                effects.spawnEnemyFireball(tmpOrigin, tmpDir, {
                  speed: 19.5, dmg: 16, blastRadius: 3.4, color: col, coreColor: '#dffeff', attacker: c.def.name, scale: 1.08, onExplode: blastCallback
                });
              }
            }
          }
        }

        if (distP > reach) {
          moveSpeed = c.def.speed;
          c.pos.x += ((playerPos.x - c.pos.x) / distP) * moveSpeed * dt;
          c.pos.z += ((playerPos.z - c.pos.z) / distP) * moveSpeed * dt;
          if (c.castAnimTimer <= 0) animState = 'walk';
        } else {
          if (c.castAnimTimer <= 0) animState = 'attack';
          if (c.attackTimer <= 0 && !c.def.hovering) {
            c.attackTimer = c.def.boss ? 1.85 : 1.35;
            onDamagePlayer(c.def.dmg, c.def.name);
          }
        }
      } else if (c.def.flee && distP < c.def.flee) {
        // Skittish herbivore flees away from player!
        const awayX = c.pos.x - playerPos.x;
        const awayZ = c.pos.z - playerPos.z;
        const len = Math.max(0.01, Math.hypot(awayX, awayZ));
        moveSpeed = c.def.speed * 1.45;
        c.pos.x += (awayX / len) * moveSpeed * dt;
        c.pos.z += (awayZ / len) * moveSpeed * dt;
        c.yaw = dampAngle(c.yaw, Math.atan2(awayX, awayZ), 8, dt);
        animState = 'walk';
      } else {
        // Peaceful roaming inside habitat radius
        if (c.waitTimer > 0) {
          c.waitTimer -= dt;
          animState = 'graze';
        } else {
          const dx = c.targetX - c.pos.x;
          const dz = c.targetZ - c.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.1) {
            const ang = this.rng() * Math.PI * 2;
            const r = this.rng() * c.def.radius * 0.75;
            c.targetX = c.homeX + Math.cos(ang) * r;
            c.targetZ = c.homeZ + Math.sin(ang) * r;
            c.waitTimer = 2.0 + this.rng() * 4.0;
          } else {
            moveSpeed = c.def.speed * 0.55;
            c.pos.x += (dx / d) * moveSpeed * dt;
            c.pos.z += (dz / d) * moveSpeed * dt;
            c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz), 4, dt);
            animState = 'walk';
          }
        }
      }

      // Snap cleanly to terrain (staying out of deep river!)
      const ty = getTerrainHeight(c.pos.x, c.pos.z);
      if (ty < WATER_LEVEL - 0.5) {
        c.pos.x = THREE.MathUtils.lerp(c.pos.x, c.homeX, dt * 1.5);
        c.pos.z = THREE.MathUtils.lerp(c.pos.z, c.homeZ, dt * 1.5);
      } else {
        c.pos.y = ty;
      }

      c.rig.root.position.copy(c.pos);
      c.rig.root.rotation.y = c.yaw;
      if (animateThisFrame) c.rig.animate(animState, moveSpeed, dt, time);
    }

    return activeBoss;
  }
}
