// Modular Asset & Model Registry
// Designed so future custom GLTF/GLB character, NPC, and monster models can be
// registered here and swapped in cleanly without changing gameplay, physics, or AI code.

export class AssetRegistry {
  constructor() {
    this.modelFactories = new Map();
    this.gltfManifest = new Map();
    this.loadedAssets = new Map();
  }

  /**
   * Register a procedural fallback (or custom) factory for an entity key.
   * Factory signature: (options) => { root: THREE.Group, mixer?, parts: {}, animate(state, speed, dt) }
   */
  registerFactory(key, factoryFn) {
    this.modelFactories.set(key, factoryFn);
  }

  /**
   * Future hook: register an external GLB/GLTF asset path (e.g., player/NPC/monster ref models).
   * When GLTFLoader is enabled in Phase 2, instantiate() can load and bind these seamlessly.
   */
  registerExternalModel(key, { url, scale = 1, yOffset = 0, clips = {} }) {
    this.gltfManifest.set(key, { url, scale, yOffset, clips });
  }

  has(key) {
    return this.modelFactories.has(key) || this.loadedAssets.has(key);
  }

  createEntityVisual(key, options = {}) {
    const factory = this.modelFactories.get(key);
    if (!factory) {
      throw new Error(`[AssetRegistry] No visual factory registered for "${key}"`);
    }
    return factory(options);
  }

  listRegisteredModels() {
    return {
      procedural: Array.from(this.modelFactories.keys()),
      externalManifest: Array.from(this.gltfManifest.keys())
    };
  }
}
