// Gale 客户端能力一览 —— 展示 gale 包如何封装 Gox 的 gx/agent API。
//
// 运行: gox demo/showcase.js
// 说明: 本 demo 只读探能力，不需要中继/被控端；用于确认 Gox>=0.28 与
//       gx/agent API 可用。真实串流见 agent_game_demo.js / agent_game_viewer.js。

import {
  GALE_VERSION,
  getCapabilities,
  pickEncoder,
} from "../src/index.js";

console.log("=== Gale 客户端 v" + GALE_VERSION + " ===");

const caps = getCapabilities();
console.log("平台能力: " + JSON.stringify(caps, null, 2));

console.log("推荐编码器: " + pickEncoder("h265"));
console.log("推荐编码器(H264 优先): " + pickEncoder("h264"));

console.log("提示: 串流 demo 需要 Gale-Relay 中继，请先启动 relay 二进制。");
