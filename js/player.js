import { canWalk, spawn } from './world.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = spawn.x;
    this.y = spawn.y;
    this.facing = 'down';
    this.step = 0;
    this.moving = false;
  }

  move(world, dx, dy, seconds) {
    const distance = Math.hypot(dx, dy);
    this.moving = false;
    if (!distance) return;
    const x = this.x + dx / distance * 66 * seconds;
    const y = this.y + dy / distance * 66 * seconds;
    if (canWalk(world, x, this.y)) {
      this.moving ||= x !== this.x;
      this.x = x;
    }
    if (canWalk(world, this.x, y)) {
      this.moving ||= y !== this.y;
      this.y = y;
    }
    this.facing = dx ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (this.moving) this.step += seconds;
  }

  draw(ctx) {
    const x = Math.round(this.x);
    const y = Math.round(this.y);
    const stride = this.moving ? Math.floor(this.step * 11) % 2 * 2 - 1 : 0;
    const pixel = (color, ox, oy, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + ox, y + oy, w, h);
    };

    pixel('#202a24', -5, -1, 11, 3);
    pixel('#222836', -4, -6, 9, 5);
    pixel('#d74740', -3, -2 + stride, 3, 3);
    pixel('#d74740', 1, -2 - stride, 3, 3);
    pixel('#333b49', -5, -12, 11, 7);
    pixel('#476472', -4, -11, 9, 5);
    pixel('#667f80', -4, -11, 2, 4);
    pixel('#d6ab66', -4, -7, 9, 1);
    pixel('#241d20', -5, -21, 10, 10);
    pixel('#362923', -4, -20, 8, 4);
    pixel('#674832', -3, -20, 6, 1);
    if (this.facing === 'up') {
      pixel('#463226', -4, -17, 8, 5);
      pixel('#9a7949', -3, -10, 6, 4);
      return;
    }
    const offset = this.facing === 'left' ? -1 : this.facing === 'right' ? 1 : 0;
    pixel('#ab7551', -3 + offset, -16, 6, 5);
    pixel('#d49868', -2 + offset, -16, 4, 3);
    pixel('#252223', -2 + offset, -15, 1, 1);
    if (!offset) pixel('#252223', 2, -15, 1, 1);
  }
}

