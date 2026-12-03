// 控制端封装 —— 解码与输入会话。
//
// 底层解码来自 Gox 主仓 gx/agent.createImageDecoder (H.264→RGBA)，
// 显示由业务侧把 RGBA 交给 gx/gfx 的 canvas.putImageData() 完成。
// 本模块提供「喂包 → 出帧 → 输入批处理」的会话抽象。

import { createImageDecoder } from "gx/agent";

/**
 * 控制端查看器：把 H.264 base64 包喂给解码器，逐帧回调 RGBA ImageData。
 *
 * @param {object} opts
 *   - width, height   解码尺寸 (必须与被控端推流尺寸一致)
 *   - onFrame(img)    每帧回调，img = { width, height, data }
 * @returns {{write, decoder, close}}
 */
export function createViewer(opts = {}) {
  const decoder = createImageDecoder({ width: opts.width, height: opts.height });
  if (opts.onFrame) decoder.onFrame(opts.onFrame);

  return {
    decoder,
    /** 写入一个 H.264 (base64) 包。 */
    write(b64) {
      decoder.write(b64);
    },
    close() {
      if (typeof decoder.close === "function") decoder.close();
    },
  };
}

/**
 * 输入会话：把「相对鼠标 + 按键保持」收敛成幂等的状态机。
 *
 * FPS 指针锁定下只能用相对位移 (mouseMoveRel)，按键需 down/up 成对，
 * 重复 down 同一键会被忽略，避免连发。实际输入注入由注入器完成。
 *
 * @param {object} injector
 *   - look(dx, dy)     相对鼠标
 *   - keyDown(key) / keyUp(key)
 *   - move(x, y) / click(button)
 */
export class InputSession {
  constructor(injector = {}) {
    this.injector = injector;
    this.held = new Set();
    this.batch = [];
    this.batchSize = injector.batchSize || 0; // >0 时启用批量
  }

  /** 处理一条指令（来自信令 /cmd）。 */
  handle(cmd = {}) {
    const inj = this.injector;
    const queue = (fn) => {
      if (this.batchSize > 0) {
        this.batch.push(fn);
        if (this.batch.length >= this.batchSize) this.flush();
      } else {
        fn();
      }
    };

    switch (cmd.type || cmd.cmd) {
      case "look":
      case "mouseMoveRel":
        if (inj.look) queue(() => inj.look(cmd.dx || 0, cmd.dy || 0));
        break;
      case "move":
      case "mouseMove":
        if (inj.move) queue(() => inj.move(cmd.x || 0, cmd.y || 0));
        break;
      case "click":
        if (inj.click) queue(() => inj.click(cmd.button || "left"));
        break;
      case "down":
      case "keyDown":
        if (!this.held.has(cmd.key)) {
          this.held.add(cmd.key);
          if (inj.keyDown) queue(() => inj.keyDown(cmd.key));
        }
        break;
      case "up":
      case "keyUp":
        if (this.held.delete(cmd.key)) {
          if (inj.keyUp) queue(() => inj.keyUp(cmd.key));
        }
        break;
      default:
        break;
    }
  }

  /** 刷新批量输入（热路径之外可显式调用）。 */
  flush() {
    for (const fn of this.batch) fn();
    this.batch.length = 0;
    if (this.injector.flush) this.injector.flush();
  }

  /** 释放所有按住的键（失焦/断开时调用，防止按键卡住）。 */
  releaseAll() {
    for (const key of this.held) {
      if (this.injector.keyUp) this.injector.keyUp(key);
    }
    this.held.clear();
    this.flush();
  }
}
