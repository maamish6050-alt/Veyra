// Core VEYRA Game Engine
// Connects Three.js renderer + post-processing bloom, seamless world modules,
// entity registries, third-person player controller, living NPCs & creatures,
// procedural Web Audio ambience, UI/Menus/Map, and live cinematic menu camera.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { InputManager } from './InputManager.js';
import { AudioManager } from './AudioManager.js';
import { AssetRegistry } from './AssetRegistry.js';
import { LightPoolManager } from './LightPoolManager.js';
import { PerformanceMonitor } from './PerformanceMonitor.js';

import { createTextureLibrary, applyMaxAnisotropy } from '../world/textures.js';
import { createTerrain } from '../world/Terrain.js';
import { createWaterSystem } from '../world/Water.js';
import { createSkyAndAtmosphere } from '../world/SkyAndAtmosphere.js';
import { WeatherSystem } from '../world/WeatherSystem.js';
import { ColorGradingShader } from '../world/ColorGrading.js';
import { createVegetationSystem } from '../world/Vegetation.js';
import { CollisionSystem } from '../world/CollisionSystem.js';
import { buildGreenhollowTown } from '../world/GreenhollowTown.js';
import { buildLandmarks } from '../world/Landmarks.js';
import { buildRoyalCastle } from '../world/RoyalCastle.js';
import {
  LOCATIONS,
  WATERFALLS,
  getTerrainHeight,
  getWaterDistance,
  getRegionAt
} from '../world/terrainData.js';

import { registerEntityModels } from '../entities/EntityModels.js';
import { PlayerController } from '../entities/PlayerController.js';
import { NPCSystem } from '../entities/NPCSystem.js';
import { CreatureSystem } from '../entities/CreatureSystem.js';
import { SkillEffects } from '../combat/SkillEffects.js';
import { updateSharedFireTime } from '../utils/FireEffect.js';

import { InteractionSystem } from '../systems/InteractionSystem.js';
import { GameState } from '../systems/GameState.js';
import { UIManager } from '../ui/UIManager.js';

export class Game {
  constructor() {
    this.mode = 'loading'; // 'loading' | 'menu' | 'playing' | 'paused' | 'dead'
    this.quality = 'high';
    this.sensitivity = 1.0;
    this.invertY = false;
    this.lastTime = 0;
    this.elapsed = 0;
    this.lastRegionId = 'town';
    this.contextLost = false;
    this._farAwayPos = new THREE.Vector3(0, 999, 0);
    this._noop = () => {};
    this._perfUiAccum = 0;
    this.perf = new PerformanceMonitor();

    this.state = new GameState();
    this.audio = new AudioManager();
    this.registry = new AssetRegistry();
    registerEntityModels(this.registry);

    this.ui = new UIManager({
      onStart: (loadSave, gender) => this.startGame(loadSave, gender),
      onHeroGenderChange: (gender) => {
        this.state.playerGender = gender;
        if (this.player) this.player.setCharacterModel(gender);
      },
      onResume: () => this.resumeGame(),
      onSave: () => {
        this.state.weatherMode = this.weather ? this.weather.mode : 'auto';
        this.state.camMode = this.player ? this.player.camMode : 'tpp';
        const ok = this.state.saveToStorage(this.player.position);
        this.ui.showToast(ok ? 'Journey saved.' : 'Could not save to browser storage.');
      },
      onQuitToMenu: () => this.quitToMenu(),
      onRespawn: () => this.respawn(),
      onQualityChange: (q) => this.setQuality(q),
      onSensitivityChange: (v) => { this.sensitivity = v; },
      onVolumeChange: (v) => this.audio.setVolume(v),
      onTimeModeChange: (m) => { this.state.timeMode = m; },
      onWeatherModeChange: (w) => { if (this.weather) this.weather.setMode(w); },
      onInvertYChange: (inv) => { this.invertY = inv; },
      onAdaptiveLodChange: (enabled) => {
        this.perf.adaptiveEnabled = enabled;
        if (!enabled) {
          this.perf.setBaseQuality(this.quality);
          this._applyDynamicScale(this.perf.currentPR, this.perf.scaleLevel);
        }
      },
      onModalStateChange: (open) => {
        if (!open && this.npcs) this.npcs.clearTalking();
        if (this.mode === 'playing') {
          this.input.setGameplayActive(!open);
        }
      },
      onFastTravel: (loc) => {
        // Safe dry scenic viewpoints so fast-travel never drops players into lakes or instant boss hits!
        const safeSpawns = {
          town: [0, 11.5],
          twin_falls: [-145, -395],
          lake: [148, -362],
          stormwatch: [-60, 518],
          ruins: [404, 418],
          cavern: [460, -304]
        };
        const pt = safeSpawns[loc.id] || [loc.x, loc.z + 10];
        this.player.teleportTo(pt[0], pt[1]);
        if (loc.id === 'twin_falls') {
          this.player.camYaw = -0.58;
          this.player.facingYaw = Math.PI - 0.58;
        }
        this.ui.closeModal();
        this.ui.showRegionBanner(loc.name, `Traveled • ${loc.sub}`);
      },
      onRefreshInventory: () => {
        this.ui.renderInventory(this.state, (itemId) => {
          const used = this.state.useItem(itemId);
          if (used) {
            this.audio.playChime(587.33);
            this.ui.showToast(`Used ${used.name}.`);
          }
        });
      },
      onEquipWeapon: (wId) => {
        if (this.state.equipWeapon(wId)) {
          this.player?.syncWeaponVisuals();
          this.audio.playSwordSwing();
          this.ui.showToast(`Equipped ${this.state.getEquippedMelee().id === wId ? this.state.getEquippedMelee().name : this.state.getEquippedRanged().name}!`);
        }
      },
      onRefreshShop: () => {
        this.ui.renderWeaponShop(this.state, {
          onBuy: (wId) => {
            const res = this.state.buyWeapon(wId);
            if (res.ok) {
              this.player?.syncWeaponVisuals();
              this.player.weaponMode = res.weapon.kind;
              this.player?.syncWeaponVisuals();
              this.audio.playChime(659.25);
              this.ui.showToast(`Purchased & equipped ${res.weapon.name}!`);
            } else {
              this.ui.showToast(res.reason);
            }
          },
          onEquip: (wId) => {
            if (this.state.equipWeapon(wId)) {
              const w = this.state.getEquippedMelee().id === wId ? this.state.getEquippedMelee() : this.state.getEquippedRanged();
              this.player.weaponMode = w.kind;
              this.player?.syncWeaponVisuals();
              this.audio.playSwordSwing();
              this.ui.showToast(`Equipped ${w.name}!`);
            }
          }
        });
      },
      onRefreshMap: () => {
        this.ui.renderWorldMap(this.state, this.player.position, this.player.camYaw);
      },
      onRefreshQuests: () => {
        this.ui.renderQuests(this.state);
      }
    });

    this._init().catch((err) => {
      console.error('[VEYRA] Initialization failed:', err);
      this.ui.setLoadingProgress(100, `Error: ${err.message}`);
    });
  }

  async _yieldFrame(pct, msg) {
    this.ui.setLoadingProgress(pct, msg);
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 12)));
  }

  async _init() {
    const canvas = document.getElementById('game-canvas');
    this.input = new InputManager(canvas);

    await this._yieldFrame(15, 'Initializing 3D renderer…');
    this.perf.setBaseQuality(this.quality);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.perf.currentPR);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this._shadowFrame = 0;
    this._bloomActive = false;
    this._wetAccum = 0;
    this.renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Track true TOTAL draw calls & triangles across EffectComposer passes!
    this.renderer.info.autoReset = false;

    // Graceful WebGL context recovery guard
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.ui.showContextLost(true);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.ui.showContextLost(false);
    });

    this.scene = new THREE.Scene();
    // Near plane lowered to 0.09 so clothes/backpack NEVER vanish; far plane expanded to 4400m so every distant mountain stays visible!
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.09, 4400);

    // Smart fixed PointLight pool (zero shader recompiles, capped GPU light cost for high FPS!)
    this.lightPool = new LightPoolManager(this.scene, 4);

    // Post-processing cinematic pipeline: Render -> Controlled Bloom -> Weather Color Grading -> Output
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.35)), Math.max(1, Math.floor(window.innerHeight * 0.35))),
      0.17,
      0.42,
      1.15
    );
    this.composer.addPass(this.bloomPass);
    this.gradePass = new ShaderPass(ColorGradingShader);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(new OutputPass());

    await this._yieldFrame(28, 'Synthesizing procedural PBR textures…');
    this.textures = createTextureLibrary();
    applyMaxAnisotropy(this.textures, this.renderer);

    this.collisions = new CollisionSystem();
    this.interactions = new InteractionSystem();

    await this._yieldFrame(44, 'Sculpting mountains, valleys & riverbeds…');
    this.terrain = createTerrain(this.textures);
    this.terrain.setQuality(this.quality);
    this.scene.add(this.terrain.mesh);
    this.ui.setTerrainMapSource(this.terrain.macroCanvas);

    await this._yieldFrame(58, 'Filling crystal river, lake & Twin Falls…');
    this.sky = createSkyAndAtmosphere(this.scene, this.renderer, this.textures);
    this.weather = new WeatherSystem(this.scene, this.textures, this.audio, this.quality);
    this.water = createWaterSystem(this.textures);
    this.water.setQuality(this.quality);
    this.scene.add(this.water.group);

    await this._yieldFrame(70, 'Building Greenhollow village & interiors…');
    this.town = buildGreenhollowTown(this.textures, this.collisions, this.interactions, this.lightPool);
    this.scene.add(this.town.group);

    await this._yieldFrame(80, 'Raising Sunken Ruins & Crystal Cavern…');
    this.landmarks = buildLandmarks(this.textures, this.collisions, this.interactions, this.lightPool);
    this.scene.add(this.landmarks.group);
    this.castle = buildRoyalCastle(this.textures, this.collisions, this.lightPool, this.interactions);
    this.scene.add(this.castle.group);

    await this._yieldFrame(88, 'Planting alpine forests, meadows & crystals…');
    this.vegetation = createVegetationSystem(this.textures, this.collisions, this.quality);
    this.scene.add(this.vegetation.group);

    await this._yieldFrame(95, 'Awakening villagers & wild creatures…');
    this.player = new PlayerController({
      scene: this.scene,
      camera: this.camera,
      input: this.input,
      collisions: this.collisions,
      audio: this.audio,
      state: this.state,
      registry: this.registry
    });

    this.npcs = new NPCSystem(this.scene, this.registry, this.interactions, this.collisions);
    this.creatures = new CreatureSystem(this.scene, this.registry, this.audio, this.state, this.ui);
    this.effects = new SkillEffects(this.scene);
    this.player.effects = this.effects;
    this.player.hitCallback = (hx, hy, hz, reach, dmg, hitIds) => this.creatures.handlePlayerAttack(hx, hy, hz, reach, dmg, hitIds);
    this.player.onFallDamage = (dmg, drop) => {
      if (this.mode !== 'playing') return;
      const dead = this.state.damage(dmg);
      this.ui.flashDamage();
      this.audio.playHit(true);
      if (dead) {
        this.mode = 'dead';
        this.input.setGameplayActive(false);
        this.ui.showDeathModal();
      } else {
        this.ui.showToast(`Fall damage! -${dmg} HP (${Math.round(drop)}m drop)`);
      }
    };
    this.player.onToast = (msg) => this.ui.showToast(msg);

    window.addEventListener('resize', () => this._onResize());
    window.addEventListener('beforeunload', () => this._dispose());

    // Expose read-only inspection & LOD telemetry handle
    window.__VEYRA_DEBUG__ = {
      getState: () => ({
        mode: this.mode,
        playerPos: { x: +this.player.position.x.toFixed(2), y: +this.player.position.y.toFixed(2), z: +this.player.position.z.toFixed(2) },
        hp: this.state.hp,
        stamina: +this.state.stamina.toFixed(1),
        gold: this.state.gold,
        crystals: this.state.crystals,
        region: getRegionAt(this.player.position.x, this.player.position.z).name,
        hour: +this.state.hour.toFixed(2),
        doorsCount: this.town.doorsList.length,
        npcsCount: this.npcs.npcs.length,
        creaturesCount: this.creatures.creatures.length,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles
      }),
      getPerfStats: () => this._collectPerfStats(),
      setQuality: (q) => this.setQuality(q),
      setWeather: (w) => this.weather?.setMode(w),
      togglePerfHud: () => this.ui.togglePerfOverlay(),
      teleport: (x, z) => this.player.teleportTo(x, z),
      setTimeMode: (m) => { this.state.timeMode = m; },
      setCameraAngles: (yaw, pitch, dist) => {
        this.player.camYaw = yaw;
        this.player.camPitch = pitch;
        if (dist) this.player.camDist = dist;
      },
      setCameraMode: (mode) => this.player.setCameraMode(mode),
      startGame: () => this.startGame(false)
    };

    await this._yieldFrame(100, 'Welcome to VEYRA');
    this.ui.hideLoading();
    this.mode = 'menu';
    this.ui.showMainMenu(this.state.hasSave());

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  startGame(loadSave = false, gender = null) {
    this.audio.unlock();
    if (loadSave) {
      const pos = this.state.loadFromStorage();
      this.player.setCharacterModel(this.state.playerGender || 'male');
      this.player.syncWeaponVisuals();
      if (this.state.camMode) this.player.setCameraMode(this.state.camMode);
      if (this.weather && this.state.weatherMode) this.weather.setMode(this.state.weatherMode);
      if (pos) this.player.teleportTo(pos.x, pos.z);
      this.ui.showToast('Journey restored.');
    } else {
      this.state.reset();
      const chosen = gender || this.ui.selectedGender || 'male';
      this.state.playerGender = chosen;
      this.player.setCharacterModel(chosen);
      this.player.syncWeaponVisuals();
      this.player.teleportTo(0, 11.5);
      this.player.facingYaw = Math.PI;
      this.player.camYaw = 0;
      this.player.camPitch = 0.24;
      this.ui.showRegionBanner(LOCATIONS.townSquare.name, LOCATIONS.townSquare.sub);
    }
    this.mode = 'playing';
    this.ui.showHUD();
    this.input.setGameplayActive(true);
  }

  resumeGame() {
    this.mode = 'playing';
    this.ui.showPauseMenu(false);
    this.ui.showHUD();
    this.input.setGameplayActive(true);
  }

  pauseGame() {
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.showPauseMenu(true);
  }

  quitToMenu() {
    this.mode = 'menu';
    this.input.setGameplayActive(false);
    this.ui.showMainMenu(this.state.hasSave());
  }

  respawn() {
    this.state.hp = this.state.maxHp;
    this.state.stamina = this.state.maxStamina;
    this.player.teleportTo(0, 11.5);
    this.mode = 'playing';
    this.ui.showHUD();
    this.input.setGameplayActive(true);
    this.ui.showRegionBanner('Greenhollow', 'Awakened Safely');
  }

  _applyDynamicScale(pr, scaleLevel) {
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.vegetation.setLodScale(scaleLevel, this.camera);
    this.castle.setLodScale(scaleLevel, this.camera);
    const maxL = scaleLevel > 0.78 ? 4 : scaleLevel > 0.62 ? 3 : 2;
    this.lightPool.setMaxActive(maxL);
  }

  setQuality(q) {
    this.quality = q === 'medium' ? 'high' : q;
    this.perf.setBaseQuality(this.quality);
    this._applyDynamicScale(this.perf.currentPR, this.perf.scaleLevel);
    this.terrain.setQuality(this.quality);
    this.sky.setQuality(this.quality);
    this.water.setQuality(this.quality);
    this.weather.setQuality(this.quality);
    this.vegetation.setQuality(this.quality, this.camera);
    this.castle.setQuality(this.quality, this.camera);
    this.lightPool.setMaxActive(this.quality === 'ultra' ? 4 : this.quality === 'high' ? 4 : 2);
    this.renderer.shadowMap.enabled = this.quality !== 'low';
  }

  _collectPerfStats() {
    const pm = this.perf.getSummary();
    const vs = this.vegetation.stats;
    return {
      ...pm,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      activeLights: this.lightPool.getActiveCount(),
      lod0: vs.lod0,
      lod1: vs.lod1,
      lod2: vs.lod2,
      culled: vs.culled,
      grassVisible: vs.grassVisible,
      castleTier: this.castle.stats.tier,
      castleInterior: this.castle.stats.interiorVisible
    };
  }

  _dispose() {
    this.vegetation?.dispose();
    this.sky?.dispose();
    this.renderer?.dispose();
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  _handleGlobalKeys() {
    if (this.input.consumePress('F3')) {
      this.ui.togglePerfOverlay();
    }
    if (this.mode === 'menu' || this.mode === 'loading' || this.mode === 'dead') return;

    if (this.input.consumePress('Escape')) {
      if (this.ui.isModalOpen()) {
        this.ui.closeDialogue();
        this.ui.closeModal();
      } else if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (this.input.consumePress('KeyI') || this.input.consumePress('Tab')) {
      if (this.ui.currentModal === 'inventory') this.ui.closeModal();
      else this.ui.openModal('inventory');
    } else if (this.input.consumePress('KeyM')) {
      if (this.ui.currentModal === 'map') this.ui.closeModal();
      else this.ui.openModal('map');
    } else if (this.input.consumePress('KeyJ') || this.input.consumePress('KeyQ')) {
      if (this.ui.currentModal === 'quests') this.ui.closeModal();
      else this.ui.openModal('quests');
    } else if (this.input.consumePress('KeyB')) {
      if (this.ui.currentModal === 'shop') this.ui.closeModal();
      else if (Math.hypot(this.player.position.x - LOCATIONS.armory.x, this.player.position.z - LOCATIONS.armory.z) < 28) {
        this.ui.openModal('shop');
      } else {
        this.ui.showToast('Visit Ironvale Armory just south of Greenhollow fountain to shop weapons!');
      }
    }
  }

  _updateMenuCamera(t) {
    // Sweeping breathtaking panoramic showcase of Greenhollow, Fountain, Clock Tower, River & Twin Falls peaks!
    const angle = t * 0.085 + 0.55;
    const r = 68;
    const cx = Math.sin(angle) * r;
    const cz = Math.cos(angle) * r;
    const cy = Math.max(getTerrainHeight(cx, cz) + 12, 34) + Math.sin(t * 0.25) * 3.5;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(0, 12, -16);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    if (this.contextLost) return;

    const rawDtMs = now - this.lastTime;
    this.lastTime = now;
    const dt = Math.min(rawDtMs / 1000, 0.05);
    this.elapsed += dt;
    this.perf.recordFrame(rawDtMs);

    this._handleGlobalKeys();

    if (this.mode === 'menu') {
      this.state.advanceTime(dt * 0.25);
      updateSharedFireTime(this.elapsed);
      this._updateMenuCamera(this.elapsed);
      this.weather.update(dt, this.elapsed, this.camera.position, this.sky.state, false);
      this.sky.update(this.state.hour, this.elapsed, this.camera.position, this.weather.state, false);
      this.water.update(this.elapsed, dt, this.sky.state, this.weather.state.rainIntensity, this.camera.position);
      this.vegetation.update(this.elapsed, this.camera, this.weather.state.windStrength);
      this.town.update(this.elapsed, dt, this.sky.state, this.camera.position, 44, this.state.hour);
      this.landmarks.update(this.elapsed, this.camera.position);
      this.castle.update(this.elapsed, dt, this.camera);
      this.lightPool.update(this.camera.position, this.elapsed, this.sky.state.lanternGlow);
      this.npcs.update(dt, this.elapsed, this.camera.position);
      this.creatures.update(dt, this.elapsed, this._farAwayPos, this._noop);
    } else if (this.mode === 'playing') {
      const uiOpen = this.ui.isModalOpen();
      this.state.advanceTime(dt);
      updateSharedFireTime(this.elapsed);

      if (!uiOpen) {
        this.player.update(dt, this.elapsed, this.sensitivity, this.invertY);
      }

      const inInterior = !!this.player._inInterior;
      this.weather.update(dt, this.elapsed, this.player.position, this.sky.state, inInterior);
      this.sky.update(this.state.hour, this.elapsed, this.player.position, this.weather.state, inInterior);
      this.water.update(this.elapsed, dt, this.sky.state, this.weather.state.rainIntensity, this.camera.position);
      this.vegetation.update(this.elapsed, this.camera, this.weather.state.windStrength);

      // Dynamic material wetness throttled cleanly (~6Hz) so roofs, stone & terrain glisten smoothly!
      this._wetAccum += dt;
      if (this._wetAccum > 0.16) {
        this._wetAccum = 0;
        const wet = this.weather.state.wetness;
        this.terrain.setWetness(wet);
        this.town.setWetness(wet);
        this.castle.setWetness(wet);
      }

      const interiorDist = this.quality === 'ultra' ? 48 : this.quality === 'high' ? 34 : 22;
      this.town.update(this.elapsed, dt, this.sky.state, this.camera.position, interiorDist * this.perf.scaleLevel, this.state.hour);
      this.landmarks.update(this.elapsed, this.camera.position);
      this.castle.update(this.elapsed, dt, this.camera);
      this.lightPool.update(this.player.position, this.elapsed, this.sky.state.lanternGlow);
      this.npcs.update(dt, this.elapsed, this.player.position);
      this.effects.update(
        dt,
        (px, py, pz, r, dmg, hitIds) => this.creatures.handlePlayerAttack(px, py, pz, r, dmg, hitIds),
        (gx, gz) => getTerrainHeight(gx, gz),
        this.player.position
      );

      const adapt = this.perf.updateAdaptive(dt, !uiOpen);
      if (adapt.changed) {
        this._applyDynamicScale(adapt.pixelRatio, adapt.scaleLevel);
      }

      this._perfUiAccum += dt;
      if (this._perfUiAccum > 0.25) {
        this._perfUiAccum = 0;
        this.ui.updatePerfOverlay(this._collectPerfStats());
      }

      const activeBoss = this.creatures.update(
        dt,
        this.elapsed,
        this.player.position,
        (dmg, attacker) => {
          if (uiOpen) return;
          const dead = this.state.damage(dmg);
          this.ui.flashDamage();
          this.audio.playHit(true);
          if (dead) {
            this.mode = 'dead';
            this.input.setGameplayActive(false);
            this.ui.showDeathModal();
          } else if (attacker) {
            this.ui.showToast(`${attacker} struck you for ${dmg} HP!`);
          }
        },
        this.effects,
        this.camera.position
      );

      // Interaction check & [E] trigger
      const activeInteract = this.interactions.update(this.player.position);
      if (!uiOpen && activeInteract && this.input.consumePress('KeyE')) {
        this.interactions.trigger({
          state: this.state,
          audio: this.audio,
          ui: this.ui,
          player: this.player,
          sleep: (placeName) => {
            if (this._sleeping) return;
            this._sleeping = true;
            this.ui.playSleepFade(placeName, () => {
              this.state.heal(this.state.maxHp);
              this.state.stamina = this.state.maxStamina;
              // Always advance cleanly to crisp sunny morning (07:30)!
              const prevMode = this.state.timeMode;
              if (prevMode === 'night' || prevMode === 'sunset') this.state.timeMode = 'morning';
              this.state.advanceToHour(7.5);
              this.audio.playChime(440);
              this.ui.showToast(`Slept soundly in ${placeName}. Day ${this.state.day} — 07:30 AM (Full HP & SP!)`);
              this._sleeping = false;
            });
          }
        });
      }

      // Region discovery banner
      const region = getRegionAt(this.player.position.x, this.player.position.z);
      if (region.id !== this.lastRegionId) {
        this.lastRegionId = region.id;
        const isNew = !this.state.discoveredRegions.has(region.id);
        if (isNew) this.state.discoveredRegions.add(region.id);
        this.ui.showRegionBanner(region.name, isNew ? `Discovered • ${region.sub}` : region.sub);
      }

      // Spatialized ambient Web Audio (strictly localized waterfall plunge pool!)
      let wfDist = 9999;
      for (let i = 0; i < WATERFALLS.length; i++) {
        const d = Math.hypot(this.player.position.x - WATERFALLS[i].x, this.player.position.z - WATERFALLS[i].z);
        if (d < wfDist) wfDist = d;
      }
      const cavDist = Math.hypot(this.player.position.x - (LOCATIONS.crystalCavern.x + 8), this.player.position.z - LOCATIONS.crystalCavern.z);
      this.audio.updateAmbience(dt, {
        altitudeNorm: Math.max(0, (this.player.position.y - 10) / 140),
        riverDist: Math.max(0, getWaterDistance(this.player.position.x, this.player.position.z)),
        waterfallDist: wfDist,
        townDist: Math.hypot(this.player.position.x, this.player.position.z),
        inCavern: cavDist < 22,
        inInterior,
        rainIntensity: this.weather.state.rainIntensity,
        windStrength: this.weather.state.windStrength,
        dayFactor: this.sky.state.dayFactor
      });

      this.ui.updateHUD(
        dt,
        this.state,
        this.player.position,
        this.player.camYaw,
        region.name,
        activeInteract,
        activeBoss,
        this.input.pointerLocked,
        this.creatures.creatures,
        this.player.skills,
        this.player.weaponMode,
        this.weather.state
      );
    }

    // Update shadow map every 3rd frame on High, 4th on Ultra (massive shadow pass savings with zero visible lag!)
    const shadowInterval = this.quality === 'ultra' ? 4 : 3;
    if (this.renderer.shadowMap.enabled && ((this._shadowFrame++ % shadowInterval) === 0)) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    // Sync cinematic Color Grading pass to live weather & lightning
    if (this.gradePass && this.weather) {
      const ws = this.weather.state;
      this.gradePass.uniforms.uSaturation.value = ws.gradeSat;
      this.gradePass.uniforms.uContrast.value = ws.gradeContrast;
      this.gradePass.uniforms.uTint.value.copy(ws.gradeTint);
      this.gradePass.uniforms.uLightning.value = ws.lightningFlash;
    }
    // ULTRA always runs Bloom + Color Grade; HIGH runs it smoothly with smart FPS hysteresis; LOW renders direct!
    if (this.quality === 'ultra') {
      this._bloomActive = true;
    } else if (this.quality === 'high' && this.perf.scaleLevel >= 0.88) {
      if (!this._bloomActive && this.perf.fps >= 46) this._bloomActive = true;
      else if (this._bloomActive && this.perf.fps < 35) this._bloomActive = false;
    } else {
      this._bloomActive = false;
    }
    // Reset renderer stats ONCE per frame so Bloom EffectComposer still reports real draw calls & triangles!
    this.renderer.info.reset();
    if (this._bloomActive) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.input.endFrame();
  }
}
