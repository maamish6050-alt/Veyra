// Proximity Interaction Registry (doors, NPCs, monoliths, chests, anvil, tavern hearth, crystals)

export class InteractionSystem {
  constructor() {
    this.items = [];
    this.activeItem = null;
  }

  register(item) {
    this.items.push(item);
    return item;
  }

  update(playerPos) {
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.isAvailable && !it.isAvailable()) continue;
      const d = playerPos.distanceTo(it.position);
      const rad = it.radius || 3.2;
      if (d < rad && d < bestDist) {
        bestDist = d;
        best = it;
      }
    }
    this.activeItem = best;
    return best;
  }

  trigger(context) {
    if (!this.activeItem) return false;
    this.activeItem.onInteract(context);
    return true;
  }
}
