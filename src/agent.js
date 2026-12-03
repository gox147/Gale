// 被控端封装 —— 底层能力全部来自 Gox 主仓的 gx/agent API。
//
// 本模块不重新实现截屏/编码，只把 gx/agent 的原始 API 组织成
// 「创建即推流 + 输入分发」的被控端对象，业务侧无需关心信令细节。

import {
  capabilities,
  canIUse,
  screenSize,
  encoderInfo,
  createVideoStream,
} from "gx/agent";

/** 返回平台与能力快照（来自 gx/agent.capabilities）。 */
export function getCapabilities() {
  return {
    ...capabilities(),
    screen: screenSize(),
    encoders: encoderInfo(),
  };
}

/**
 * 根据编码器信息挑选最合适的 codec。
 * 硬编优先 H.265（同画质码率更低），无硬编回退 H.264。
 */
export function pickEncoder(prefer = "h265") {
  const info = encoderInfo();
  const codecs = (info && info.codecs) || [];
  // codecs[].name 是具体编码器名 (h264_nvenc / hevc_qsv / libopenh264)，
  // 逻辑格式在 codecs[].codec ("h264"/"h265")。判定要用 codec 而非 name。
  const hasHW = (codec) => codecs.some((c) => c.hardware && c.codec === codec);
  if (prefer === "h265" && hasHW("h265")) return "h265";
  if (hasHW("h264")) return "h264";
  return "h264"; // 软编兜底由 gx/agent.createVideoStream 内部处理
}

/**
 * 创建一个被控端。
 *
 * @param {object} opts
 *   - width, height   推流分辨率 (默认屏幕原生)
 *   - fps             帧率 (默认 30)
 *   - bitrate         码率 (默认 "12M")
 *   - codec           "h264"|"h265" (省略则自动选硬编)
 *   - signaling       SignalingClient 实例 (可选，onPacket 自动转发)
 * @returns {{start, stop, stats, onPacket, sendInput, capabilities}}
 */
export function createAgent(opts = {}) {
  const size = opts.width && opts.height ? opts : screenSize();
  const config = {
    width: opts.width || size.width,
    height: opts.height || size.height,
    fps: opts.fps || 30,
    bitrate: opts.bitrate || "12M",
    codec: opts.codec || pickEncoder(),
  };
  const signaling = opts.signaling || null;
  let stream = null;
  const inputHandlers = [];

  const agent = {
    config,

    /** 启动推流，返回是否成功。 */
    start() {
      if (stream) return true;
      stream = createVideoStream(config);
      stream.onPacket((b64) => {
        for (const fn of inputHandlers) fn({ type: "h264", data: b64, ts: Date.now() });
        if (signaling) signaling.broadcast("h264", { data: b64, ts: Date.now() });
      });
      return stream.start();
    },

    /** 停止推流。 */
    stop() {
      if (stream && typeof stream.stop === "function") stream.stop();
      stream = null;
    },

    /** 当前流统计。 */
    stats() {
      return stream ? stream.stats() : null;
    },

    /** 注册包回调（自定义传输时用）。 */
    onPacket(fn) {
      inputHandlers.push(fn);
      return agent;
    },

    /** 分发控制端发来的输入指令（相对鼠标 + 按键保持语义）。 */
    sendInput(cmd) {
      // 输入注入 API 由调用方 import 后传入，避免本模块承担热路径依赖。
      // 见 demo/game.js 的 handleCommand 示例。
      if (opts.onCommand) opts.onCommand(cmd);
    },

    capabilities: getCapabilities,
  };

  return agent;
}
