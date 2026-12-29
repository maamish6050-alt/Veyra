export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.pressedOnce = new Set();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    this.leftClickQueued = false;
    this.leftDown = false;
    this.leftReleaseQueued = false;
    this.pointerLocked = false;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.gameplayActive = false;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'F5'].includes(e.code)) {
        if (this.gameplayActive || e.code === 'Tab' || e.code === 'F5') {
          e.preventDefault();
        }
      }
      if (!this.keys.has(e.code)) {
        this.pressedOnce.add(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDragging = false;
      this.leftDown = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.gameplayActive) return;
      if (e.button === 0) {
        if (!this.pointerLocked) {
          this.isDragging = true;
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          try {
            if (this.domElement.requestPointerLock) {
              const p = this.domElement.requestPointerLock();
              if (p && typeof p.catch === 'function') p.catch(() => {});
            }
          } catch (_) {
            // Drag fallback continues cleanly
          }
        } else {
          this.leftClickQueued = true;
          this.leftDown = true;
        }
      } else if (e.button === 2) {
        this.isDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && this.leftDown) {
        this.leftDown = false;
        if (this.gameplayActive) this.leftReleaseQueued = true;
      }
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.gameplayActive) return;
      if (this.pointerLocked) {
        this.mouseDeltaX += e.movementX || 0;
        this.mouseDeltaY += e.movementY || 0;
      } else if (this.isDragging) {
        this.mouseDeltaX += (e.clientX - this.lastMouseX) * 1.35;
        this.mouseDeltaY += (e.clientY - this.lastMouseY) * 1.35;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    });

    this.domElement.addEventListener('contextmenu', (e) => {
      if (this.gameplayActive) e.preventDefault();
    });

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        if (!this.gameplayActive) return;
        this.wheelDelta += Math.sign(e.deltaY);
      },
      { passive: true }
    );
  }

  setGameplayActive(active) {
    this.gameplayActive = active;
    if (!active && document.pointerLockElement === this.domElement) {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }
    if (!active) {
      this.isDragging = false;
      this.leftClickQueued = false;
      this.leftDown = false;
      this.leftReleaseQueued = false;
    }
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumePress(code) {
    if (this.pressedOnce.has(code)) {
      this.pressedOnce.delete(code);
      return true;
    }
    return false;
  }

  consumeClick() {
    if (this.leftClickQueued) {
      this.leftClickQueued = false;
      return true;
    }
    return false;
  }

  isLeftDown() {
    return this.leftDown;
  }

  consumeLeftRelease() {
    if (this.leftReleaseQueued) {
      this.leftReleaseQueued = false;
      return true;
    }
    return false;
  }

  consumeMouseDelta() {
    const dx = this.mouseDeltaX;
    const dy = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return { dx, dy };
  }

  consumeWheel() {
    const d = this.wheelDelta;
    this.wheelDelta = 0;
    return d;
  }

  endFrame() {
    this.pressedOnce.clear();
  }
}
