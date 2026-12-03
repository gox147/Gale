// Gale 客户端 smoke test —— 在 CI 里用 gox 运行，验证：
//   1) gx/agent API 在 Gox 运行时中可用 (API 实现在 Gox 主仓)
//   2) gale 客户端封装能被正确 import
//
// 运行: gox test/smoke.js

import { capabilities, screenSize, encoderInfo, canIUse } from "gx/agent";
import { GALE_VERSION, getCapabilities, pickEncoder } from "../src/index.js";

let failed = 0;
function check(name, cond) {
  if (cond) {
    console.log("  PASS " + name);
  } else {
    console.log("  FAIL " + name);
    failed++;
  }
}

console.log("Gale smoke v" + GALE_VERSION);

const caps = capabilities();
check("gx/agent.capabilities 返回对象", caps !== null && typeof caps === "object");
check("gx/agent.canIUse 可用", typeof canIUse === "function");

const size = screenSize();
check("gx/agent.screenSize 有 width/height", size && size.width > 0 && size.height > 0);

const info = encoderInfo();
check("gx/agent.encoderInfo 有 codecs", info && Array.isArray(info.codecs));

const wrap = getCapabilities();
check("gale.getCapabilities 聚合了 screen", wrap && wrap.screen && wrap.screen.width > 0);
check("gale.pickEncoder 返回字符串", typeof pickEncoder("h265") === "string");

if (failed > 0) {
  console.log("SMOKE FAILED: " + failed + " 项");
  throw new Error("gale smoke failed");
}
console.log("SMOKE ALL PASS");
