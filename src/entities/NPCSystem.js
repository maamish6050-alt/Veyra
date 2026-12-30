// Living NPC System for all 8 Exact Turnaround Villagers of Greenhollow
// Each NPC lives near and visits their OWN dedicated house, walks natural daily routes,
// turns directly toward the player when approached, and performs expressive personality-driven
// TALKING ANIMATIONS during conversation!

import * as THREE from 'three';
import { TOWN_HEIGHT, getTerrainHeight } from '../world/terrainData.js';
import { NPC_DIALOGUES } from '../systems/DialogueData.js';
import { dampAngle } from '../utils/helpers.js';

const VILLAGER_SPECS = [
  {
    id: 'blacksmith',
    model: 'npc_blacksmith',
    dialogueKey: 'blacksmith',
    waypoints: [[23.0, 20.0], [26.0, 17.5], [18.5, 16.5], [22.0, 22.5]],
    speed: 1.5
  },
  {
    id: 'merchant',
    model: 'npc_merchant',
    dialogueKey: 'merchant',
    waypoints: [[24.5, -2.5], [14.0, -4.5], [11.5, 4.5], [26.0, -4.5]],
    speed: 1.75
  },
  {
    id: 'healer',
    model: 'npc_healer',
    dialogueKey: 'healer',
    waypoints: [[-18.0, -18.5], [-12.0, -12.0], [-19.5, -14.5], [-10.0, -8.0]],
    speed: 1.65
  },
  {
    id: 'guard',
    model: 'npc_guard',
    dialogueKey: 'guard',
    waypoints: [[-18.0, 44.0], [-28.0, 36.0], [-19.5, 22.0], [-18.0, 46.0]],
    speed: 1.9
  },
  {
    id: 'farmer',
    model: 'npc_farmer',
    dialogueKey: 'farmer',
    waypoints: [[64.0, 14.0], [58.0, 22.0], [64.0, 28.0], [64.0, 6.0]],
    speed: 1.85
  },
  {
    id: 'tavern_keeper',
    model: 'npc_tavern_keeper',
    dialogueKey: 'tavern_keeper',
    waypoints: [[-18.5, 15.0], [-12.5, 11.0], [-12.5, 7.2], [-18.0, 17.0]],
    speed: 1.6
  },
  {
    id: 'elder',
    model: 'npc_elder',
    dialogueKey: 'elder',
    waypoints: [[18.5, -19.5], [9.5, -13.5], [2.5, -12.0], [16.5, -15.5]],
    speed: 1.35
  },
  {
    id: 'cook',
    model: 'npc_cook',
    dialogueKey: 'cook',
    waypoints: [[9.5, 34.5], [4.0, 26.0], [10.5, 14.0], [7.5, 32.0]],
    speed: 1.68
  },
  // 8 UNIQUE Greenhollow townsfolk (zero duplicate twin clones!)
  { id: 't_woodcutter', model: 'npc_woodcutter', dialogueKey: 'townsfolk_miller', waypoints: [[42, -20], [32, -16], [42, -46], [41, -30]], speed: 1.85 },
  { id: 't_weaver', model: 'npc_weaver_f', dialogueKey: 'townsfolk_weaver', waypoints: [[-6, 6], [6, 4], [10, -4], [0, -7.5], [-6.5, -5.5]], speed: 1.75 },
  { id: 't_courier', model: 'npc_courier', dialogueKey: 'townsfolk_miller', waypoints: [[-36, 0], [-62, 0], [-88, -2], [-18, 0]], speed: 2.35 },
  { id: 't_herbalist', model: 'npc_herbalist', dialogueKey: 'townsfolk_weaver', waypoints: [[-10, -48], [-16, -64], [-4, -36], [-20, -42]], speed: 1.7 },
  { id: 't_watch_south', model: 'npc_watchman', dialogueKey: 'guard', waypoints: [[-36, 36], [-72, 36], [-28, 36], [-18, 44]], speed: 1.95 },
  { id: 't_stablehand', model: 'npc_stablehand', dialogueKey: 'townsfolk_miller', waypoints: [[-98, 18], [-88, 6], [-88, -16], [-94, 12]], speed: 1.9 },
  { id: 't_baker_help', model: 'npc_baker_girl', dialogueKey: 'townsfolk_weaver', waypoints: [[24, 52], [48, 30], [20, 42], [12, 48]], speed: 1.72 },
  { id: 't_scholar', model: 'npc_lorekeeper', dialogueKey: 'townsfolk_miller', waypoints: [[6, -15], [4, -9], [-1, -7.5], [-12, -13], [-4, -15], [12, -11]], speed: 1.4 },
  // 4 BRAND-NEW UNIQUE NPCs living in the 4 distinct houses!
  { id: 'astra_starweaver', model: 'npc_scholar', dialogueKey: 'scholar_astra', waypoints: [[16.0, -58.0], [10.0, -48.0], [4.0, -28.0], [14.0, -56.0]], speed: 1.58 },
  { id: 'cedric_goldthread', model: 'npc_tailor', dialogueKey: 'tailor_cedric', waypoints: [[36.0, 48.0], [26.0, 38.0], [18.0, 26.0], [34.0, 46.0]], speed: 1.65 },
  { id: 'tamsin_silkloom', model: 'npc_weaver_lady', dialogueKey: 'weaver_tamsin', waypoints: [[55.0, -12.0], [46.0, -8.0], [40.0, -12.0], [54.0, -10.0]], speed: 1.62 },
  { id: 'dorian_luteheart', model: 'npc_bard', dialogueKey: 'bard_dorian', waypoints: [[-122.0, 12.0], [-114.0, 8.0], [-102.0, 6.0], [-120.0, 10.0]], speed: 1.78 },
  // 8 NEW ROYAL DISTRICT RESIDENTS populating the houses around Highspire Citadel!
  { id: 'r_noble_east', model: 'npc_royal_noble', dialogueKey: 'royal_resident', waypoints: [[148, -105], [148, -90], [142, -72], [148, -105]], speed: 1.5 },
  { id: 'r_lady_rose', model: 'npc_royal_lady', dialogueKey: 'royal_resident', waypoints: [[142, -138], [132, -148], [118, -148], [142, -138]], speed: 1.48 },
  { id: 'r_guard_front', model: 'npc_royal_guard', dialogueKey: 'royal_guard_dlg', waypoints: [[84.5, -88.0], [89.2, -81.4], [95.3, -76.2], [89.2, -81.4]], speed: 1.65 },
  { id: 'r_guard_north', model: 'npc_royal_guard', dialogueKey: 'royal_guard_dlg', waypoints: [[102, -150], [122, -148], [140, -144], [102, -150]], speed: 1.68 },
  { id: 'r_gardener', model: 'npc_gardener', dialogueKey: 'royal_resident', waypoints: [[176, -84], [180, -104], [174, -122], [176, -84]], speed: 1.52 },
  { id: 'r_lady_west', model: 'npc_royal_lady', dialogueKey: 'royal_resident', waypoints: [[72, -108], [72, -124], [86, -138], [72, -108]], speed: 1.45 },
  { id: 'r_noble_south', model: 'npc_royal_noble', dialogueKey: 'royal_resident', waypoints: [[126, -64], [134, -68], [148, -63], [134, -68]], speed: 1.55 },
  { id: 'r_gardener_orch', model: 'npc_gardener', dialogueKey: 'royal_resident', waypoints: [[154, -162], [146, -168], [164, -160], [154, -162]], speed: 1.5 },
  // Master Armorer standing right outside Ironvale Armory Weapon Shop (-10, 28) facing square!
  { id: 'armorer_varek', model: 'npc_armorer', dialogueKey: 'armorer_varek', waypoints: [[-10.0, 21.0], [-7.8, 21.2], [-12.2, 21.2], [-10.0, 21.0]], speed: 1.25 }
];

export class NPCSystem {
  constructor(scene, registry, interactions, collisions) {
    this.npcs = [];
    this.talkingNpcId = null;
    this.collisions = collisions;

    for (const spec of VILLAGER_SPECS) {
      const rig = registry.createEntityVisual(spec.model);
      const start = spec.waypoints[0];
      const y = getTerrainHeight(start[0], start[1]);
      rig.root.position.set(start[0], y, start[1]);
      scene.add(rig.root);

      const npc = {
        ...spec,
        rig,
        pos: new THREE.Vector3(start[0], y, start[1]),
        wpIndex: 0,
        waitTimer: 1.2 + Math.random() * 2.5,
        yaw: 0
      };
      this.npcs.push(npc);

      const dlg = NPC_DIALOGUES[spec.dialogueKey];
      interactions.register({
        id: `npc_${spec.id}`,
        position: npc.pos,
        radius: 3.9,
        getLabel: () => `Speak to ${dlg.name}`,
        onInteract: (ctx) => {
          this.talkingNpcId = npc.id;
          ctx.ui.openDialogue(dlg, (action) => {
            if (action === 'accept_main_quest') {
              ctx.state.activateQuest('aethelgard');
              ctx.ui.showToast('Quest Updated: Awaken the 3 Ancient Monoliths');
            } else if (action === 'accept_forge_quest') {
              ctx.state.activateQuest('forge_blade');
              ctx.ui.showToast('Quest Added: Forge an Aether-Tempered Blade');
            } else if (action === 'gift_bread') {
              if (!ctx.state.gotFreeBread) {
                ctx.state.gotFreeBread = true;
                ctx.state.addItem('bread', 2);
                ctx.audio.playChime(587.33);
                ctx.ui.showToast('Received 2 Trail Bread!');
              } else {
                ctx.ui.showToast('Mira smiles warmly: "Safe travels, friend!"');
              }
            } else if (action === 'gift_stew') {
              ctx.state.heal(35);
              ctx.state.stamina = ctx.state.maxStamina;
              ctx.audio.playChime(523.25);
              ctx.ui.showToast('Hannah’s hot stew restored +35 HP & full Stamina!');
            } else if (action === 'heal_now') {
              ctx.state.heal(ctx.state.maxHp);
              ctx.audio.playChime(659.25);
              ctx.ui.showToast('Lyra healed your wounds completely!');
            } else if (action === 'buy_tonic') {
              if (ctx.state.gold >= 12) {
                ctx.state.gold -= 12;
                ctx.state.addItem('tonic', 1);
                ctx.audio.playChime(659.25);
                ctx.ui.showToast('Bought 1 Mossleaf Tonic!');
              } else ctx.ui.showToast('Need 12 Gold.');
            } else if (action === 'buy_bread') {
              if (ctx.state.gold >= 8) {
                ctx.state.gold -= 8;
                ctx.state.addItem('bread', 1);
                ctx.audio.playChime(587.33);
                ctx.ui.showToast('Bought 1 Trail Bread!');
              } else ctx.ui.showToast('Need 8 Gold.');
            } else if (action === 'buy_berry') {
              if (ctx.state.gold >= 6) {
                ctx.state.gold -= 6;
                ctx.state.addItem('berry', 2);
                ctx.audio.playChime(698.46);
                ctx.ui.showToast('Bought 2 Valley Berries!');
              } else ctx.ui.showToast('Need 6 Gold.');
            } else if (action === 'open_weapon_shop') {
              ctx.ui.closeDialogue();
              ctx.ui.openModal('shop');
            } else if (action === 'sell_crystal') {
              if (ctx.state.crystals >= 1) {
                ctx.state.crystals -= 1;
                ctx.state.gold += 35;
                ctx.audio.playChime(784);
                ctx.ui.showToast('Sold 1 Aether Crystal for 35 Gold!');
              } else ctx.ui.showToast('No Aether Crystals to sell.');
            }
          });
        }
      });
    }
  }

  clearTalking() {
    this.talkingNpcId = null;
  }

  update(dt, time, playerPos) {
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const isTalking = this.talkingNpcId === npc.id;
      const dSq = npc.pos.distanceToSquared(playerPos);

      // Keep actively talking NPC always visible & animated!
      if (!isTalking && dSq > 180 * 180) {
        npc.rig.root.visible = false;
        continue;
      }
      npc.rig.root.visible = true;
      const animateThisFrame = isTalking || dSq < 62 * 62 || ((Math.floor(time * 14) + i) % 3 === 0);

      // Helper: compute head yaw/pitch toward a world target point (player eyes or next waypoint!)
      const aimHeadAt = (tx, ty, tz, active = true) => {
        if (!npc.rig.setLookTarget) return;
        if (!active) {
          npc.rig.setLookTarget(0, 0, false);
          return;
        }
        const dxL = tx - npc.pos.x;
        const dzL = tz - npc.pos.z;
        const horizD = Math.max(0.25, Math.hypot(dxL, dzL));
        const dyL = ty - (npc.pos.y + 1.62);
        let relYaw = Math.atan2(dxL, dzL) - npc.yaw;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        // Negative X pitch lifts face upward (+Y), positive tilts downward
        const pitch = -Math.atan2(dyL, horizD);
        npc.rig.setLookTarget(relYaw, pitch, true);
      };

      // Expressive talking animation while in dialogue OR greeting wave when close!
      if (isTalking) {
        const targetYaw = Math.atan2(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
        npc.yaw = dampAngle(npc.yaw, targetYaw, 9, dt);
        npc.rig.root.rotation.y = npc.yaw;
        aimHeadAt(playerPos.x, playerPos.y + 1.62, playerPos.z, true);
        npc.rig.animate('talk', 0, dt, time);
        continue;
      }

      if (dSq < 4.8 * 4.8) {
        const targetYaw = Math.atan2(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
        npc.yaw = dampAngle(npc.yaw, targetYaw, 6, dt);
        npc.rig.root.rotation.y = npc.yaw;
        aimHeadAt(playerPos.x, playerPos.y + 1.62, playerPos.z, true);
        npc.rig.animate('idle', 0, dt, time);
        continue;
      }

      // Within 11m, NPCs naturally turn their head/face to glance at the player passing by!
      if (dSq < 11.0 * 11.0) {
        aimHeadAt(playerPos.x, playerPos.y + 1.62, playerPos.z, true);
      } else {
        const nextWp = npc.waypoints[npc.wpIndex];
        aimHeadAt(nextWp[0], npc.pos.y + 1.62, nextWp[1], false);
      }

      if (npc.waitTimer > 0) {
        npc.waitTimer -= dt;
        // Gentle idle gaze left/right when far away
        if (dSq >= 11.0 * 11.0 && npc.rig.setLookTarget) {
          npc.rig.setLookTarget(Math.sin(time * 0.55 + i * 2.1) * 0.34, 0, true);
        }
        if (animateThisFrame) npc.rig.animate('idle', 0, dt, time);
        continue;
      }

      const wp = npc.waypoints[npc.wpIndex];
      const dx = wp[0] - npc.pos.x;
      const dz = wp[1] - npc.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.8) {
        npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
        npc.waitTimer = 2.8 + Math.random() * 4.5;
        if (animateThisFrame) npc.rig.animate('idle', 0, dt, time);
      } else {
        const step = npc.speed * dt;
        npc.pos.x += (dx / dist) * step;
        npc.pos.z += (dz / dist) * step;
        this.collisions.resolveCircle(npc.pos, 0.36, npc.pos.y + 0.1, npc.pos.y + 1.7);
        const ty = getTerrainHeight(npc.pos.x, npc.pos.z);
        const sup = this.collisions.getSupportHeight(npc.pos.x, npc.pos.z, ty, npc.pos.y + 1.0, 2.2);
        npc.pos.y = Number.isFinite(sup) ? sup : TOWN_HEIGHT;
        npc.yaw = dampAngle(npc.yaw, Math.atan2(dx, dz), 7, dt);
        if (dSq >= 11.0 * 11.0) aimHeadAt(wp[0], npc.pos.y + 1.62, wp[1], true);
        npc.rig.root.position.copy(npc.pos);
        npc.rig.root.rotation.y = npc.yaw;
        if (animateThisFrame) npc.rig.animate('walk', npc.speed, dt, time);
      }
    }
  }
}
