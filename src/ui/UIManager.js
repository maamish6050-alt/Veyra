// UIManager: Menus, HUD, Compass, Live Minimap & Full World Map (mapped 1:1 to 3D terrain!),
// Dialogue, Inventory, Quests, Settings, Controls, Boss Bar, Region Banners, and Toasts.

import { WORLD_MESH_SIZE, DISCOVERABLE_REGIONS, LOCATIONS } from '../world/terrainData.js';
import { INVENTORY_CAPACITY, INVENTORY_MAX_WEIGHT, WEAPON_CATALOG } from '../systems/GameState.js';

const $ = (id) => document.getElementById(id);

// Hand-crafted inline SVG RPG item icons (crisp at every resolution, consistent fantasy palette!)
const ITEM_ICONS = {
  bread: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M12 40c0-14 8-22 20-22s20 8 20 22c0 5-4 8-9 8H21c-5 0-9-3-9-8z" fill="#c98e46" stroke="#f5d198" stroke-width="2.5"/><path d="M22 26c3-2 5-3 7-3M30 23c3 0 6 1 9 4M19 36c4-2 8-2 12 0M36 36c4-2 8-2 10 0" stroke="#78491d" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="26" cy="29" rx="6" ry="3" fill="rgba(255,244,214,0.28)"/></svg>`,
  tonic: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><rect x="26" y="8" width="12" height="7" rx="2" fill="#8b6239" stroke="#d9b98b" stroke-width="2"/><path d="M27 15h10v8l12 19a11 11 0 0 1-9.3 16.5H24.3A11 11 0 0 1 15 42l12-19v-8z" fill="#1b3a30" stroke="#85e8a6" stroke-width="2.5"/><path d="M18.5 40h27l3 4.8A8 8 0 0 1 41.7 55H22.3a8 8 0 0 1-6.8-10.2L18.5 40z" fill="#3cd478"/><circle cx="27" cy="46" r="2.6" fill="rgba(220,255,232,0.8)"/><circle cx="36" cy="49" r="2" fill="rgba(220,255,232,0.7)"/><path d="M23 30l-3 5" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  berry: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M32 22c-2-8 6-13 13-13-1 7-6 12-13 13z" fill="#52b862"/><path d="M30 22c-6-6-14-6-18-1 5 6 12 6 18 1z" fill="#3b944b"/><circle cx="24" cy="36" r="10" fill="#4f56c4" stroke="#9ea6ff" stroke-width="2"/><circle cx="40" cy="36" r="10" fill="#4348ad" stroke="#9ea6ff" stroke-width="2"/><circle cx="32" cy="45" r="10.5" fill="#5d64de" stroke="#b6beff" stroke-width="2"/><circle cx="29" cy="41" r="2.6" fill="rgba(255,255,255,0.65)"/><circle cx="21" cy="32" r="2" fill="rgba(255,255,255,0.55)"/><circle cx="37" cy="32" r="2" fill="rgba(255,255,255,0.5)"/></svg>`,
  crystal: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><polygon points="32,5 50,24 41,58 23,58 14,24" fill="#1898b8" stroke="#8ff8ff" stroke-width="2.5"/><polygon points="32,5 50,24 32,32" fill="#5eeeff"/><polygon points="32,32 41,58 23,58" fill="#0d6580"/><polygon points="32,5 14,24 32,32" fill="#2ccce8"/><path d="M27 16l-6 9" stroke="rgba(255,255,255,0.75)" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  rune: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><polygon points="32,6 54,32 32,58 10,32" fill="#33224e" stroke="#cc9bff" stroke-width="2.5"/><path d="M32 14v36M22 25l10 7 10-7M22 39l10-7 10 7" stroke="#8ef6ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="32" cy="32" r="4.5" fill="#fff"/></svg>`,
  gold: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><circle cx="26" cy="38" r="14" fill="#c48c25" stroke="#fae095" stroke-width="2.2"/><circle cx="38" cy="26" r="14" fill="#e8b847" stroke="#fff0b8" stroke-width="2.4"/><circle cx="38" cy="26" r="9" fill="none" stroke="#8c5c10" stroke-width="1.8"/><path d="M38 20v12M34 24h8M34 28h8" stroke="#6b4408" stroke-width="2" stroke-linecap="round"/></svg>`,
  sword: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M49 9l6 6-26 26-8 2 2-8L49 9z" fill="#c9d6e3" stroke="#ffffff" stroke-width="1.8"/><path d="M49 9l6 6-26 26-3-3L49 9z" fill="#67e4ff" opacity="0.45"/><path d="M16 34l14 14" stroke="#d9b25f" stroke-width="5" stroke-linecap="round"/><path d="M21 43l-9 9" stroke="#5b3d24" stroke-width="5.5" stroke-linecap="round"/><circle cx="11" cy="53" r="4" fill="#f0c869" stroke="#fff2c2" stroke-width="1.5"/></svg>`,
  greatsword: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M48 6l10 10-29 29-11 3 3-11L48 6z" fill="#c8b6b0" stroke="#ffd8c8" stroke-width="2"/><path d="M48 6l10 10-29 29-5-5L48 6z" fill="#ff5a3c" opacity="0.5"/><path d="M12 32l18 18" stroke="#9e2e36" stroke-width="6" stroke-linecap="round"/><path d="M20 44L9 55" stroke="#4a2e20" stroke-width="6.5" stroke-linecap="round"/><circle cx="8" cy="56" r="4.5" fill="#d9b25f"/></svg>`,
  katana: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M54 8c-9 17-19 28-33 35l-4-3C31 32 42 20 51 6l3 2z" fill="#dce6ee" stroke="#ffe59e" stroke-width="1.6"/><path d="M15 35l10 10" stroke="#c89e46" stroke-width="4" stroke-linecap="round"/><path d="M19 42L8 53" stroke="#3a2232" stroke-width="5" stroke-linecap="round"/></svg>`,
  spear: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><line x1="10" y1="54" x2="46" y2="18" stroke="#855b38" stroke-width="4.5" stroke-linecap="round"/><polygon points="56,8 49,26 42,19" fill="#d8e4ee" stroke="#ffffff" stroke-width="1.5"/><circle cx="44" cy="20" r="3" fill="#d9b25f"/></svg>`,
  halberd: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><line x1="10" y1="55" x2="47" y2="18" stroke="#5e3c24" stroke-width="4.5" stroke-linecap="round"/><polygon points="56,8 49,25 43,19" fill="#dfe8ef" stroke="#fff" stroke-width="1.4"/><path d="M40 16c9 0 15 6 14 16-5-3-10-4-15-2l1-14z" fill="#c9d6e3" stroke="#ffd275" stroke-width="1.6"/></svg>`,
  trident: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><line x1="10" y1="55" x2="42" y2="23" stroke="#3d4352" stroke-width="4.5" stroke-linecap="round"/><path d="M35 19l11 11M36 20L50 6M42 26L57 11M46 30l12-12" stroke="#7af6ff" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="40" cy="25" r="3.5" fill="#e0bc56"/></svg>`,
  bow: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M24 8c22 10 22 38 0 48" fill="none" stroke="#9e6d3e" stroke-width="5" stroke-linecap="round"/><line x1="24" y1="9" x2="24" y2="55" stroke="#ece4d0" stroke-width="2"/><line x1="14" y1="32" x2="52" y2="32" stroke="#cfa872" stroke-width="2.5"/><polygon points="57,32 48,27 48,37" fill="#7af6ff"/></svg>`,
  crossbow: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M10 34h40" stroke="#784f2e" stroke-width="6" stroke-linecap="round"/><path d="M36 12c11 10 11 30 0 40" fill="none" stroke="#cfd8de" stroke-width="4.5" stroke-linecap="round"/><path d="M36 13L22 32l14 19" fill="none" stroke="#ece4d0" stroke-width="1.8"/><polygon points="58,34 48,29 48,39" fill="#ffe288"/></svg>`,
  cloak: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M22 12h20l11 10-7 32H18L11 22l11-10z" fill="#2c6343" stroke="#7dd49b" stroke-width="2.2"/><path d="M22 12l10 14 10-14" fill="#6e4b2c" stroke="#c8a26a" stroke-width="2"/><path d="M32 26v28" stroke="#183825" stroke-width="2.2"/><circle cx="32" cy="18" r="3" fill="#f0c869"/></svg>`,
  lantern: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M24 14c0-5 16-5 16 0" stroke="#d9b25f" stroke-width="3" fill="none"/><rect x="21" y="14" width="22" height="5" rx="2" fill="#8b6b34"/><rect x="20" y="19" width="24" height="27" rx="4" fill="#2a2216" stroke="#dfc07c" stroke-width="2.4"/><path d="M32 24c4 5 7 9 7 13a7 7 0 1 1-14 0c0-4 3-8 7-13z" fill="#ff9d3b"/><path d="M32 29c2 3 3.5 5 3.5 7.5a3.5 3.5 0 1 1-7 0c0-2.5 1.5-4.5 3.5-7.5z" fill="#fff2a8"/><rect x="19" y="46" width="26" height="6" rx="2" fill="#8b6b34"/></svg>`,
  pendant: `<svg viewBox="0 0 64 64" class="ITEM_CLS"><path d="M18 10c4 10 10 18 14 20 4-2 10-10 14-20" stroke="#dfc07c" stroke-width="2.5" fill="none"/><circle cx="32" cy="40" r="14" fill="#5e461d" stroke="#f7d683" stroke-width="2.5"/><path d="M32 30l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.8-7 3.8 1.5-7.5-5.5-5 7.5-1z" fill="#ffd978"/></svg>`
};

function renderItemSvg(iconKey, cls = 'slot-svg') {
  const tpl = ITEM_ICONS[iconKey] || ITEM_ICONS.gold;
  return tpl.replace('ITEM_CLS', cls);
}

const CAT_LABELS = {
  all: 'All',
  consumable: 'Consumable',
  weapon: 'Gear',
  material: 'Material',
  key: 'Key Relic'
};

export class UIManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.terrainCanvas = null;
    this.damageFlash = 0;
    this.currentModal = null;
    this.invCategory = 'all';
    this.invSelectedId = null;
    this.shopKind = 'all';
    this.selectedGender = 'male';
    this._bindButtons();
    this._initCompass();
  }

  setTerrainMapSource(canvas) {
    this.terrainCanvas = canvas;
  }

  _bindButtons() {
    $('btn-start').addEventListener('click', () => this.cb.onStart(false, this.selectedGender));
    $('btn-continue').addEventListener('click', () => this.cb.onStart(true, this.selectedGender));
    const btnM = $('btn-hero-male');
    const btnF = $('btn-hero-female');
    if (btnM && btnF) {
      const setHero = (g) => {
        this.selectedGender = g;
        btnM.classList.toggle('active', g === 'male');
        btnF.classList.toggle('active', g === 'female');
        if (this.cb.onHeroGenderChange) this.cb.onHeroGenderChange(g);
      };
      btnM.addEventListener('click', () => setHero('male'));
      btnF.addEventListener('click', () => setHero('female'));
    }
    $('btn-menu-settings').addEventListener('click', () => this.openModal('settings'));
    $('btn-menu-controls').addEventListener('click', () => this.openModal('controls'));

    $('btn-resume').addEventListener('click', () => this.cb.onResume());
    $('btn-pause-map').addEventListener('click', () => this.openModal('map'));
    $('btn-pause-inv').addEventListener('click', () => this.openModal('inventory'));
    $('btn-pause-quests').addEventListener('click', () => this.openModal('quests'));
    $('btn-pause-settings').addEventListener('click', () => this.openModal('settings'));
    $('btn-save-game').addEventListener('click', () => this.cb.onSave());
    $('btn-quit-menu').addEventListener('click', () => this.cb.onQuitToMenu());

    $('btn-close-settings').addEventListener('click', () => this.closeModal());
    $('btn-apply-settings').addEventListener('click', () => this.closeModal());
    $('btn-close-controls').addEventListener('click', () => this.closeModal());
    $('btn-close-inv').addEventListener('click', () => this.closeModal());
    $('btn-close-map').addEventListener('click', () => this.closeModal());
    $('btn-close-quests').addEventListener('click', () => this.closeModal());
    const closeShop = $('btn-close-shop');
    if (closeShop) closeShop.addEventListener('click', () => this.closeModal());
    $('btn-respawn').addEventListener('click', () => this.cb.onRespawn());

    const shopTabs = $('shop-tabs');
    if (shopTabs) {
      shopTabs.querySelectorAll('.inv-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.shopKind = btn.dataset.kind || 'all';
          shopTabs.querySelectorAll('.inv-tab').forEach((b) => b.classList.toggle('active', b === btn));
          if (this.cb.onRefreshShop) this.cb.onRefreshShop();
        });
      });
    }

    $('opt-quality').addEventListener('change', (e) => this.cb.onQualityChange(e.target.value));
    $('opt-sensitivity').addEventListener('input', (e) => this.cb.onSensitivityChange(parseFloat(e.target.value)));
    $('opt-volume').addEventListener('input', (e) => this.cb.onVolumeChange(parseFloat(e.target.value)));
    $('opt-time-mode').addEventListener('change', (e) => this.cb.onTimeModeChange(e.target.value));
    const wSel = $('opt-weather');
    if (wSel) wSel.addEventListener('change', (e) => this.cb.onWeatherModeChange && this.cb.onWeatherModeChange(e.target.value));
    $('opt-invert-y').addEventListener('change', (e) => this.cb.onInvertYChange(e.target.checked));
    $('opt-adaptive-lod').addEventListener('change', (e) => this.cb.onAdaptiveLodChange(e.target.checked));
    $('opt-perf-hud').addEventListener('change', (e) => this.setPerfVisible(e.target.checked));

    // RPG Inventory category filter tabs
    const tabs = $('inv-tabs');
    if (tabs) {
      tabs.querySelectorAll('.inv-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.invCategory = btn.dataset.cat || 'all';
          tabs.querySelectorAll('.inv-tab').forEach((b) => b.classList.toggle('active', b === btn));
          if (this.cb.onRefreshInventory) this.cb.onRefreshInventory();
        });
      });
    }
  }

  setPerfVisible(show) {
    $('perf-overlay').classList.toggle('hidden', !show);
    $('opt-perf-hud').checked = show;
  }

  togglePerfOverlay() {
    const next = $('perf-overlay').classList.contains('hidden');
    this.setPerfVisible(next);
  }

  updatePerfOverlay(stats) {
    const el = $('perf-overlay');
    if (el.classList.contains('hidden')) return;
    el.textContent =
      `FPS ${stats.fps} (${stats.frameMs}ms | spike ${stats.worstMs}ms)\n` +
      `Draws ${stats.drawCalls}  Tris ${(stats.triangles / 1000).toFixed(1)}k  DPR ${stats.pixelRatio}\n` +
      `LOD  L0:${stats.lod0} L1:${stats.lod1} L2:${stats.lod2} Culled:${stats.culled}\n` +
      `Grass ${stats.grassVisible}  Lights ${stats.activeLights}/4  Scale ${Math.round(stats.scaleLevel * 100)}%`;
  }

  showContextLost(lost) {
    $('context-lost-banner').classList.toggle('hidden', !lost);
  }

  playSleepFade(placeName, onMidpoint) {
    const el = $('sleep-overlay');
    $('sleep-title').textContent = `Resting in ${placeName}…`;
    el.classList.remove('hidden');
    void el.offsetWidth;
    el.classList.add('active');
    setTimeout(() => {
      if (onMidpoint) onMidpoint();
      $('sleep-title').textContent = 'Morning light returns to Veyra';
      setTimeout(() => {
        el.classList.remove('active');
        setTimeout(() => el.classList.add('hidden'), 680);
      }, 650);
    }, 680);
  }

  _initCompass() {
    this.compassMarks = [
      { label: 'N', deg: 0 },
      { label: 'NE', deg: 45 },
      { label: 'E', deg: 90 },
      { label: 'SE', deg: 135 },
      { label: 'S', deg: 180 },
      { label: 'SW', deg: 225 },
      { label: 'W', deg: 270 },
      { label: 'NW', deg: 315 }
    ];
    const strip = $('compass-strip');
    strip.innerHTML = '';
    this.compassEls = this.compassMarks.map((m) => {
      const el = document.createElement('span');
      el.className = 'compass-mark';
      el.textContent = m.label;
      strip.appendChild(el);
      return el;
    });
  }

  setLoadingProgress(pct, text) {
    $('loading-bar-fill').style.width = `${pct}%`;
    if (text) $('loading-status').textContent = text;
  }

  hideLoading() {
    $('loading-screen').classList.add('hidden');
  }

  showMainMenu(hasSave) {
    $('main-menu').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('pause-menu').classList.add('hidden');
    $('death-modal').classList.add('hidden');
    $('btn-continue').classList.toggle('hidden', !hasSave);
    this.closeDialogue();
    this.currentModal = null;
  }

  showHUD() {
    $('main-menu').classList.add('hidden');
    $('pause-menu').classList.add('hidden');
    $('death-modal').classList.add('hidden');
    $('hud').classList.remove('hidden');
  }

  showPauseMenu(show) {
    $('pause-menu').classList.toggle('hidden', !show);
  }

  showDeathModal() {
    $('death-modal').classList.remove('hidden');
  }

  openModal(name) {
    this.closeAllModals();
    this.currentModal = name;
    if (name === 'settings') $('settings-modal').classList.remove('hidden');
    if (name === 'controls') $('controls-modal').classList.remove('hidden');
    if (name === 'inventory') {
      this.cb.onRefreshInventory();
      $('inventory-modal').classList.remove('hidden');
    }
    if (name === 'map') {
      this.cb.onRefreshMap();
      $('map-modal').classList.remove('hidden');
    }
    if (name === 'quests') {
      this.cb.onRefreshQuests();
      $('quest-modal').classList.remove('hidden');
    }
    if (name === 'shop') {
      if (this.cb.onRefreshShop) this.cb.onRefreshShop();
      $('shop-modal')?.classList.remove('hidden');
    }
    this.cb.onModalStateChange(true);
  }

  closeAllModals() {
    ['settings-modal', 'controls-modal', 'inventory-modal', 'map-modal', 'quest-modal', 'shop-modal'].forEach((id) =>
      $(id)?.classList.add('hidden')
    );
  }

  closeModal() {
    this.closeAllModals();
    this.currentModal = null;
    this.cb.onModalStateChange(false);
  }

  isModalOpen() {
    return this.currentModal !== null || !$('dialogue-overlay').classList.contains('hidden');
  }

  showToast(msg) {
    const c = $('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.35s ease';
      setTimeout(() => el.remove(), 380);
    }, 3200);
  }

  showRegionBanner(name, sub) {
    const b = $('region-banner');
    $('region-banner-title').textContent = name.toUpperCase();
    $('region-banner-sub').textContent = sub.toUpperCase();
    b.classList.remove('hidden');
    // Restart animation cleanly
    b.style.animation = 'none';
    void b.offsetWidth;
    b.style.animation = 'bannerFade 4s ease forwards';
    clearTimeout(this._bannerTimeout);
    this._bannerTimeout = setTimeout(() => b.classList.add('hidden'), 4100);
  }

  flashDamage() {
    this.damageFlash = 1.0;
    $('damage-flash').style.opacity = '1';
  }

  openDialogue(dlg, onAction) {
    $('dialogue-speaker').textContent = dlg.name;
    $('dialogue-role').textContent = dlg.role;
    $('dialogue-text').textContent = dlg.greeting;
    const ch = $('dialogue-choices');
    ch.innerHTML = '';

    dlg.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'dialogue-choice';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        $('dialogue-text').textContent = opt.reply;
        if (opt.action) onAction(opt.action);
      });
      ch.appendChild(btn);
    });

    const leave = document.createElement('button');
    leave.className = 'dialogue-choice';
    leave.textContent = 'Farewell.';
    leave.addEventListener('click', () => this.closeDialogue());
    ch.appendChild(leave);

    $('dialogue-overlay').classList.remove('hidden');
    this.cb.onModalStateChange(true);
  }

  closeDialogue() {
    if ($('dialogue-overlay').classList.contains('hidden')) return;
    $('dialogue-overlay').classList.add('hidden');
    this.cb.onModalStateChange(this.currentModal !== null);
  }

  renderInventory(state, onUse) {
    const allEntries = state.getInventoryEntries();
    const filtered = this.invCategory === 'all'
      ? allEntries
      : allEntries.filter((e) => e.category === this.invCategory);

    // Header pills & character summary
    $('inv-gold').textContent = state.gold;
    $('inv-weapon').textContent = state.weaponName;
    $('inv-hp').textContent = `${Math.round(state.hp)}/${state.maxHp}`;
    const spEl = $('inv-sp');
    if (spEl) spEl.textContent = `${Math.round(state.stamina)}/${state.maxStamina}`;
    const atkEl = $('inv-atk');
    if (atkEl) atkEl.textContent = state.getEffectiveMeleeDmg();
    const defEl = $('inv-def');
    if (defEl) defEl.textContent = state.awakenedRunes.size >= 3 ? 22 : 14;
    const rankEl = $('inv-rank');
    if (rankEl) {
      rankEl.textContent = state.bossDefeated
        ? 'Champion of Veyra'
        : state.weaponTier >= 2
          ? 'Aether Knight'
          : 'Scout of Greenhollow';
    }
    const capEl = $('inv-capacity');
    if (capEl) capEl.textContent = `${allEntries.length} / ${INVENTORY_CAPACITY}`;
    const wtEl = $('inv-weight');
    if (wtEl) wtEl.textContent = `${state.getInventoryWeight().toFixed(1)} / ${INVENTORY_MAX_WEIGHT} kg`;

    // Left paper-doll equipment slots
    const eqWrap = $('inv-equip-slots');
    if (eqWrap) {
      eqWrap.innerHTML = '';
      const eqDefs = [
        { slot: 'weapon', label: 'Weapon' },
        { slot: 'armor', label: 'Armor' },
        { slot: 'charm', label: 'Charm' },
        { slot: 'lantern', label: 'Lantern' }
      ];
      for (const sd of eqDefs) {
        const eqItem = allEntries.find((e) => e.slot === sd.slot);
        const btn = document.createElement('button');
        btn.className = `equip-slot ${eqItem && this.invSelectedId === eqItem.id ? 'selected' : ''}`;
        if (eqItem) {
          btn.innerHTML = `${renderItemSvg(eqItem.iconKey, 'eq-icon')}<span class="eq-type">${sd.label}</span><span class="eq-name">${eqItem.name}</span>`;
          btn.addEventListener('click', () => {
            this.invSelectedId = eqItem.id;
            this.renderInventory(state, onUse);
          });
        }
        eqWrap.appendChild(btn);
      }
    }

    // Ensure valid selection inside current filtered list
    if (!this.invSelectedId || !allEntries.some((e) => e.id === this.invSelectedId)) {
      this.invSelectedId = (filtered[0] || allEntries[0])?.id || null;
    }

    // Center 5×4 RPG satchel slot grid
    const grid = $('inventory-grid');
    grid.innerHTML = '';
    for (let i = 0; i < INVENTORY_CAPACITY; i++) {
      const item = filtered[i];
      const slot = document.createElement('button');
      if (!item) {
        slot.className = 'inv-slot empty';
        slot.disabled = true;
        grid.appendChild(slot);
        continue;
      }
      const isSel = item.id === this.invSelectedId;
      slot.className = `inv-slot filled rarity-${item.rarity} ${isSel ? 'selected' : ''}`;
      slot.title = item.name;
      slot.innerHTML =
        `${renderItemSvg(item.iconKey, 'slot-svg')}` +
        (item.equipped ? `<span class="slot-eq-dot">EQ</span>` : '') +
        (!item.equipped && item.qty > 1 ? `<span class="slot-qty">×${item.qty}</span>` : '');
      slot.addEventListener('click', () => {
        this.invSelectedId = item.id;
        this.renderInventory(state, onUse);
      });
      if (item.consumable) {
        slot.addEventListener('dblclick', () => {
          onUse(item.id);
          this.renderInventory(state, onUse);
        });
      }
      grid.appendChild(slot);
    }

    // Right Item Inspector Panel
    const insp = $('inv-inspector');
    if (!insp) return;
    const sel = allEntries.find((e) => e.id === this.invSelectedId);
    if (!sel) {
      insp.innerHTML = '<div class="inspector-empty">Select an item to inspect its details.</div>';
      return;
    }

    const statHtml = (sel.stats || [])
      .map((s) => `<div class="insp-stat-chip"><span>${s.label}</span><b>${s.value}</b></div>`)
      .join('');
    const needHeal = sel.heal && state.hp < state.maxHp;
    const needSp = sel.sp && state.stamina < state.maxStamina;
    const canUse = sel.consumable && (needHeal || needSp);

    let actionHtml = '';
    if (sel.consumable) {
      actionHtml = `<button id="btn-insp-use" class="btn-primary" ${canUse ? '' : 'disabled'}>${canUse ? `USE (${sel.qty} LEFT)` : 'HP & SP FULL'}</button>`;
    } else if (sel.equippableWeapon) {
      actionHtml = `<button id="btn-insp-equip" class="btn-primary">EQUIP WEAPON</button>`;
    } else if (sel.equipped) {
      actionHtml = `<div class="insp-status-note">CURRENTLY EQUIPPED</div>`;
    } else if (sel.category === 'key') {
      actionHtml = `<div class="insp-status-note">QUEST RELIC • ${sel.qty} / 3</div>`;
    } else {
      actionHtml = `<div class="insp-status-note">${sel.id === 'aether_crystal' ? 'USE AT IRONBROOK FORGE' : 'CURRENCY & CRAFTING'}</div>`;
    }

    insp.innerHTML = `
      <div class="insp-preview rarity-${sel.rarity}">${renderItemSvg(sel.iconKey, 'insp-svg')}</div>
      <div class="insp-badges">
        <span class="rarity-badge ${sel.rarity}">${sel.rarity}</span>
        <span class="insp-cat">${CAT_LABELS[sel.category] || sel.category}</span>
      </div>
      <div class="insp-name">${sel.name}</div>
      <p class="insp-desc">${sel.desc}</p>
      <p class="insp-lore">"${sel.lore}"</p>
      <div class="insp-stats">${statHtml}</div>
      <div class="insp-actions">${actionHtml}</div>
    `;

    const useBtn = $('btn-insp-use');
    if (useBtn && sel.consumable) {
      useBtn.addEventListener('click', () => {
        onUse(sel.id);
        this.renderInventory(state, onUse);
      });
    }
    const eqBtn = $('btn-insp-equip');
    if (eqBtn && sel.equippableWeapon && this.cb.onEquipWeapon) {
      eqBtn.addEventListener('click', () => {
        this.cb.onEquipWeapon(sel.id);
        this.renderInventory(state, onUse);
      });
    }
  }

  renderWeaponShop(state, { onBuy, onEquip }) {
    const goldEl = $('shop-gold');
    if (goldEl) goldEl.textContent = state.gold;
    const grid = $('shop-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const items = this.shopKind === 'all'
      ? WEAPON_CATALOG
      : WEAPON_CATALOG.filter((w) => w.kind === this.shopKind);

    for (const w of items) {
      const owned = state.ownedWeapons.has(w.id);
      const equipped = state.equippedMelee === w.id || state.equippedRanged === w.id;
      const canAfford = state.gold >= w.price;

      const card = document.createElement('div');
      card.className = `shop-card rarity-${w.rarity}${equipped ? ' equipped' : ''}`;
      const stat2 = w.slot === 'melee'
        ? `<span class="shop-stat">REACH <b>${w.reach.toFixed(1)}m</b></span>`
        : `<span class="shop-stat">SPD <b>${w.arrowSpeed}</b></span>`;
      const btnCls = equipped ? 'equipped' : owned ? 'equip' : 'buy';
      const btnLbl = equipped ? '✓ EQUIPPED' : owned ? 'EQUIP' : `BUY • ${w.price}g`;

      card.innerHTML = `
        <div class="shop-card-icon">${renderItemSvg(w.iconKey, 'insp-svg')}</div>
        <div class="shop-card-top">
          <span class="rarity-badge ${w.rarity}">${w.rarity}</span>
          <span class="shop-kind-tag">${w.kind}</span>
        </div>
        <div class="shop-card-name">${w.name}</div>
        <div class="shop-card-desc">${w.desc}</div>
        <div class="shop-card-stats">
          <span class="shop-stat">DMG <b>+${w.dmg}</b></span>
          ${stat2}
          <span class="shop-stat"><b>[${w.slot === 'melee' ? 'X' : 'Z'}]</b></span>
        </div>
        <button type="button" class="shop-btn ${btnCls}" ${equipped || (!owned && !canAfford) ? 'disabled' : ''}>${btnLbl}</button>
      `;

      const btn = card.querySelector('.shop-btn');
      if (btn && !equipped) {
        btn.addEventListener('click', () => {
          if (owned) onEquip(w.id);
          else onBuy(w.id);
          this.renderWeaponShop(state, { onBuy, onEquip });
        });
      }
      grid.appendChild(card);
    }
  }

  renderQuests(state) {
    const list = $('quest-list');
    list.innerHTML = '';
    for (const q of Object.values(state.quests)) {
      const card = document.createElement('div');
      card.className = `quest-card ${q.done ? 'done' : ''}`;
      let extra = '';
      if (q.id === 'aethelgard') extra = ` (${state.awakenedRunes.size}/3 awakened)`;
      card.innerHTML = `<h4>${q.title}${q.done ? ' ✓' : extra}</h4><p>${q.desc}</p>`;
      list.appendChild(card);
    }
  }

  renderWorldMap(state, playerPos, playerYaw) {
    const canvas = $('worldmap-canvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const viewRange = 2200; // Full 10× valley + surrounding snow peaks!
    const toMapX = (wx) => ((wx + viewRange * 0.5) / viewRange) * w;
    const toMapY = (wz) => ((wz + viewRange * 0.5) / viewRange) * h;

    // Draw real baked terrain map cropped to 10× valley!
    if (this.terrainCanvas) {
      const srcSize = this.terrainCanvas.width;
      const cropFrac = viewRange / WORLD_MESH_SIZE;
      const sx = ((1 - cropFrac) * 0.5) * srcSize;
      const sw = cropFrac * srcSize;
      ctx.drawImage(this.terrainCanvas, sx, sx, sw, sw, 0, 0, w, h);
    }

    ctx.fillStyle = 'rgba(12, 18, 22, 0.22)';
    ctx.fillRect(0, 0, w, h);

    const markers = [
      { ...LOCATIONS.townSquare, col: '#f3d796' },
      { ...LOCATIONS.armory, col: '#ffd264' },
      { ...LOCATIONS.twinFalls, col: '#57ecff' },
      { ...LOCATIONS.lakeSilvermere, col: '#57ecff' },
      { ...LOCATIONS.stormwatchLake, col: '#57ecff' },
      { ...LOCATIONS.crystalCavern, col: '#57ecff' },
      { ...LOCATIONS.frostRidge, col: '#57ecff' },
      { ...LOCATIONS.sunspire, col: '#f5b86a' },
      { ...LOCATIONS.meadows, col: '#8ce08a' },
      { ...LOCATIONS.deepWoods, col: '#69b86c' },
      { ...LOCATIONS.sunkenRuins, col: '#ff6a4d' }
    ];
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    for (const m of markers) {
      const mx = toMapX(m.x);
      const my = toMapY(m.z);
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fillStyle = m.col;
      ctx.fill();
      ctx.strokeStyle = '#0c1014';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f4efe2';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 4;
      ctx.fillText(m.name, mx, my - 10);
      ctx.shadowBlur = 0;
    }

    const px = toMapX(playerPos.x);
    const py = toMapY(playerPos.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Fast-travel clickable sidebar list for effortless exploration across the 10× world!
    const ul = $('map-region-list');
    ul.innerHTML = '';
    for (const r of DISCOVERABLE_REGIONS) {
      const li = document.createElement('li');
      const found = state.discoveredRegions.has(r.id);
      li.className = found ? 'found' : '';
      li.style.cursor = 'pointer';
      li.title = 'Click to fast-travel here';
      li.textContent = `${found ? '◆' : '◇'} ${r.name}`;
      li.addEventListener('click', () => this.cb.onFastTravel && this.cb.onFastTravel(r));
      ul.appendChild(li);
    }
  }

  updateHUD(dt, state, playerPos, camYaw, regionName, activeInteract, activeBoss, pointerLocked, creatures, skills = null, weaponMode = 'none', weatherState = null) {
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
      $('damage-flash').style.opacity = String(this.damageFlash * 0.75);
    }

    // Vitals & stats
    const hpPct = (state.hp / state.maxHp) * 100;
    const hpFill = $('hp-fill');
    hpFill.style.width = `${hpPct}%`;
    hpFill.classList.toggle('low', hpPct < 30);
    $('hp-text').textContent = Math.round(state.hp);
    $('stamina-fill').style.width = `${(state.stamina / state.maxStamina) * 100}%`;
    $('stamina-text').textContent = Math.round(state.stamina);
    $('crystal-count').textContent = state.crystals;
    $('gold-count').textContent = state.gold;
    $('rune-count').textContent = `${state.awakenedRunes.size}/3`;
    $('clock-text').textContent = state.getClockText();
    $('clock-icon').textContent = state.hour >= 6 && state.hour < 19.5 ? '☀' : '☾';
    $('region-pill').textContent = regionName;
    const wp = $('weather-pill');
    if (wp && weatherState) {
      wp.textContent = `${weatherState.icon} ${weatherState.label}`;
    }

    // Quest tracker
    const qs = state.getActiveQuestSummary();
    $('qt-title').textContent = qs.title;
    $('qt-obj').textContent = qs.obj;

    // Interact prompt
    const prompt = $('interact-prompt');
    if (activeInteract && !this.isModalOpen()) {
      const lbl = typeof activeInteract.getLabel === 'function' ? activeInteract.getLabel({ state }) : 'Interact';
      $('interact-label').textContent = lbl;
      prompt.classList.remove('hidden');
    } else {
      prompt.classList.add('hidden');
    }

    // Boss HP bar
    const bHud = $('boss-hud');
    if (activeBoss) {
      bHud.classList.remove('hidden');
      $('boss-name').textContent = activeBoss.def.name.toUpperCase();
      $('boss-bar-fill').style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
    } else {
      bHud.classList.add('hidden');
    }

    // Compass ribbon synced to camera yaw (facing -Z is North = 0 deg)
    const headingDeg = (((-camYaw * 180) / Math.PI) % 360 + 360) % 360;
    this.compassMarks.forEach((m, i) => {
      let diff = m.deg - headingDeg;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      const el = this.compassEls[i];
      if (Math.abs(diff) <= 85) {
        el.style.display = 'block';
        el.style.left = `${50 + (diff / 85) * 48}%`;
      } else {
        el.style.display = 'none';
      }
    });

    // Update active Weapon Stance badge ([X] Sword / [Z] Bow / Unarmed)
    const stEl = $('weapon-stance');
    if (stEl) {
      const mW = state.getEquippedMelee();
      const rW = state.getEquippedRanged();
      stEl.className = `stance-pill ${weaponMode}`;
      if (weaponMode === 'sword') stEl.innerHTML = `SWORD: ${mW.name.toUpperCase()} • <b>LMB</b> Slash • <b>X</b> Sheathe`;
      else if (weaponMode === 'spear') stEl.innerHTML = `SPEAR: ${mW.name.toUpperCase()} • <b>LMB</b> Thrust • <b>X</b> Sheathe`;
      else if (weaponMode === 'bow') stEl.innerHTML = `BOW: ${rW.name.toUpperCase()} • <b>HOLD LMB</b> Draw • <b>Z</b> Stow`;
      else if (weaponMode === 'crossbow') stEl.innerHTML = `CROSSBOW: ${rW.name.toUpperCase()} • <b>LMB</b> Fire • <b>Z</b> Stow`;
      else stEl.innerHTML = `UNARMED • <b>X</b> ${mW.kind.toUpperCase()} • <b>Z</b> ${rW.kind.toUpperCase()} • Armory [E]`;
    }

    // Update Skill Bar cooldown overlays, numeric timer & SP-shortage dimming
    if (skills) {
      for (const [k, s] of Object.entries(skills)) {
        const slot = $(`sk-${k}`);
        if (!slot) continue;
        const pct = Math.min(1, s.cd / s.maxCd);
        slot.classList.toggle('cooling', pct > 0.01);
        slot.classList.toggle('no-sp', s.cost !== undefined && state.stamina < s.cost);
        const cdEl = slot.querySelector('.sk-cd');
        if (cdEl) cdEl.style.top = `${Math.round((1 - pct) * 100)}%`;
        const cdTxt = slot.querySelector('.sk-cd-text');
        if (cdTxt) cdTxt.textContent = s.cd > 0.08 ? `${s.cd.toFixed(1)}` : '';
      }
    }

    // Hide pointer hint when boss bar or region banner is displayed to keep HUD crystal clear
    $('pointer-hint').classList.toggle('hidden', pointerLocked || this.isModalOpen() || Boolean(activeBoss));

    // Live circular minimap
    const mm = $('minimap-canvas');
    const ctx = mm.getContext('2d');
    const mw = mm.width;
    const mh = mm.height;
    ctx.clearRect(0, 0, mw, mh);
    ctx.save();
    ctx.beginPath();
    ctx.arc(mw / 2, mh / 2, mw / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    const range = 140; // meters visible around player
    if (this.terrainCanvas) {
      const s = this.terrainCanvas.width;
      const frac = range / WORLD_MESH_SIZE;
      const u = (playerPos.x + WORLD_MESH_SIZE * 0.5) / WORLD_MESH_SIZE;
      const v = (playerPos.z + WORLD_MESH_SIZE * 0.5) / WORLD_MESH_SIZE;
      ctx.drawImage(this.terrainCanvas, (u - frac * 0.5) * s, (v - frac * 0.5) * s, frac * s, frac * s, 0, 0, mw, mh);
    }

    // Creature radar dots nearby
    for (const c of creatures) {
      if (!c.alive || c.def.flying) continue;
      const dx = ((c.pos.x - playerPos.x) / range) * mw;
      const dz = ((c.pos.z - playerPos.z) / range) * mh;
      if (Math.hypot(dx, dz) < mw * 0.48) {
        ctx.fillStyle = c.def.boss ? '#ff4a2e' : c.def.hostile ? '#ff9d4a' : '#8ef09e';
        ctx.beginPath();
        ctx.arc(mw / 2 + dx, mh / 2 + dz, c.def.boss ? 4.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center player arrow
    ctx.translate(mw / 2, mh / 2);
    ctx.rotate(-camYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
