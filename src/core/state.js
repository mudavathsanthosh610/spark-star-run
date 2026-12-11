export class StateMachine {
  constructor(scenes) {
    this.scenes = scenes;
    this.current = null;
    this.currentName = '';
  }

  switch(name, params = {}) {
    this.currentName = name;
    this.current = this.scenes[name];
    if (this.current && this.current.enter) {
      this.current.enter(params);
    }
  }

  update(dt) {
    if (this.current && this.current.update) {
      this.current.update(dt);
    }
  }

  draw(ctx) {
    if (this.current && this.current.draw) {
      this.current.draw(ctx);
    }
  }
}
