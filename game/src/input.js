// Ember Clash — input. Keyboard state with edge detection (pressed this
// frame) plus mouse position/clicks, so the title screen works with a mouse
// and the fight works with two keyboards on one screen.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this._canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.key)) e.preventDefault();
      if (!this.keys.has(e.key)) this.pressed.add(e.key);
      this.keys.add(e.key);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key));
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed.clear(); });
  }

  down(key) { return this.keys.has(key); }
  hit(key) { return this.pressed.has(key); }
  // Any of several keys held / pressed this frame.
  anyDown(keys) { return keys.some((k) => this.keys.has(k)); }
  anyHit(keys) { return keys.some((k) => this.pressed.has(k)); }
  // Call at the end of each frame: pressed-this-frame is one-frame data.
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
  // True when the mouse clicked inside a rectangle (canvas coords).
  clickedIn(x, y, w, h) {
    return this.mouse.clicked && this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
  }
  hoverIn(x, y, w, h) {
    return this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
  }
}

// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2: arrows move/jump/block, , jab, . kick, / special.
export const P1_KEYS = {
  left: ['a', 'A'], right: ['d', 'D'], jump: ['w', 'W'],
  block: ['s', 'S'], jab: ['f', 'F'], kick: ['g', 'G'], special: ['h', 'H'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'],
  block: ['ArrowDown'], jab: [','], kick: ['.'], special: ['/'],
};
