export class GameLoop {
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.dt = 1 / 60;
    this.lastTime = 0;
    this.accumulator = 0;
    this.frameMs = 16.6;
    this.fps = 60;
    this.fpsFrames = 0;
    this.fpsElapsed = 0;
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const start = performance.now();
      const frameDelta = Math.min(0.05, (now - this.lastTime) / 1000);
      this.accumulator += frameDelta;
      this.lastTime = now;

      while (this.accumulator >= this.dt) {
        this.updateFn(this.dt);
        this.accumulator -= this.dt;
      }

      this.renderFn();
      this.frameMs = performance.now() - start;
      this.fpsFrames++;
      this.fpsElapsed += frameDelta;
      if (this.fpsElapsed >= 0.5) {
        this.fps = this.fpsFrames / this.fpsElapsed;
        this.fpsFrames = 0;
        this.fpsElapsed = 0;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
