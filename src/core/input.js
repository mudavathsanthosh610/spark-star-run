export class InputManager {
  constructor(canvas, onClickCallback) {
    this.canvas = canvas;
    this.keys = {};
    this.pointer = { x: 0, y: 0, active: false };
    this.dashPressed = false;

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') this.dashPressed = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const bounds = canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - bounds.left) * (window.innerWidth / bounds.width);
      this.pointer.y = (e.clientY - bounds.top) * (window.innerHeight / bounds.height);
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) {
        this.dashPressed = true;
        return;
      }
      if (onClickCallback) onClickCallback(e.clientX, e.clientY);
      this.pointer.active = true;
    });

    canvas.addEventListener('mouseup', () => {
      this.pointer.active = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
