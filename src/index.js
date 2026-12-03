// Gale —— 游戏远程控制客户端 (goxjs 应用)
//
// 本包是纯 JS/ESM 客户端，所有底层能力来自 Gox 主仓的 gx/agent API
// (截屏 / 输入注入 / H.264·H.265 视频流 / 解码)。Gale 在其之上提供面向
// 「被控端 / 控制端 / 信令」的高层封装，业务应用直接 import 本包即可。
//
// 运行时要求: Gox >= 0.28 (gx/agent 由 Gox 主仓内置注册)。
// 用法:
//   import { createAgent, createViewer, connectSignaling } from "gale";
//
// 架构边界:
//   - API 实现在 Gox 主仓 (github.com/14752222/Gox, gx/agent 模块)
//   - 本包只做 JS 侧封装，不含任何 Go 代码
//   - 信令中继 / Sunshine 控制面在 Gale-Relay 仓库

export {
  createAgent,
  getCapabilities,
  pickEncoder,
} from "./agent.js";

export {
  createViewer,
  InputSession,
} from "./viewer.js";

export {
  connectSignaling,
  SignalingClient,
} from "./signaling.js";

export { GALE_VERSION } from "./version.js";
