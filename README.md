<div align="center">

# Gale

**游戏远程控制客户端（goxjs / JavaScript）**

基于 [Gox](https://github.com/14752222/Gox)（Go 实现的 ES6 运行时）的纯 ESM 客户端应用。
主打低延迟、高画质的 2K/4K 串流，一套 JS 代码跑在桌面与移动端。

</div>

---

## 架构边界（重要）

**Gale 是客户端应用，所有底层 API 都在 Gox 主仓里**：

| 层 | 仓库 | 职责 |
|---|---|---|
| **API 实现** | [gox147/Gox](https://github.com/14752222/Gox) 的 `gx/agent` 模块 | 截屏 / 输入注入 / H.264·H.265 视频流 / 解码 —— 全部是 Gox 内置 API |
| **客户端** | **本仓库 Gale** | goxjs 写的 JS 应用，`import ... from "gx/agent"` 调用上面的 API |
| **服务端** | [gox147/Gale-Relay](https://github.com/gox147/Gale-Relay) | 信令中继 + Sunshine 控制面 |

> Gale 不含任何 Go 代码。它是 `package.json` + `src/`（JS 封装）+ `demo/`（gox 脚本）+ `test/` 的标准 goxjs 应用，与 [gox-ui](https://github.com/gox147/gox-ui) / gox-datav 同构。

## Gox 提供的 gx/agent API（清单）

这些 API 由 Gox 主仓实现并内置注册，Gale 客户端直接 import 使用：

| 类别 | API | 说明 |
|---|---|---|
| 截屏 | `captureScreen` / `captureScreenSync` | Linux X11 / Windows GDI，BGRX 原始数据 |
| 输入注入 | `mouseMove` / `mouseMoveRel` / `mouseClick` / `mouseDown` / `mouseUp` / `keyDown` / `keyUp` / `keyPress` / `typeText` / `wheel` / `inputBatch` / `flushInput` | 相对鼠标（游戏视角）、按键保持、批量输入 |
| 视频流 | `createVideoStream` | H.264/H.265 硬编优先 + 软编兜底，BGRX 直喂 ffmpeg，Annex-B AU 分包 |
| 解码显示 | `createImageDecoder` | 控制端 H.264 → RGBA → `canvas.putImageData()` |
| 能力探测 | `capabilities` / `canIUse` / `encoderInfo` / `screenSize` | 平台 / 编码器探测 |

## 快速开始

```bash
# 用 gox 运行（goxjs 应用的标准方式）
gox demo/showcase.js                  # 只读探能力，无需中继

# 完整串流（先启动 Gale-Relay 的 relay 二进制）
gox demo/agent_demo.js                # 被控端
gox demo/agent_viewer.js              # 控制端

# 游戏场景（相对鼠标 + 按键保持 + 画面显示）
gox demo/agent_game_demo.js           # 被控端
gox demo/agent_game_viewer.js         # 控制端

# 4K H.264 推流与统计
gox demo/agent_4k_demo.js
```

npm 包形态（goxjs）：

```bash
npm i gale
```

```js
import { createAgent, createViewer, connectSignaling } from "gale";
```

## 客户端封装（src/）

| 模块 | 导出 | 说明 |
|---|---|---|
| `src/agent.js` | `createAgent` / `getCapabilities` / `pickEncoder` | 被控端：创建推流 + 输入分发 |
| `src/viewer.js` | `createViewer` / `InputSession` | 控制端：解码回调 + 相对鼠标/按键幂等状态机 |
| `src/signaling.js` | `connectSignaling` / `SignalingClient` | 连接 Gale-Relay 中继，转发视频包与控制指令 |
| `src/index.js` | 聚合入口 | `import { ... } from "gale"` |

## Demo

| 脚本 | 用途 |
|---|---|
| `showcase.js` | 客户端能力一览（gale 封装示例） |
| `agent_demo.js` / `agent_viewer.js` | 基础截屏 + 输入（直接 import `gx/agent`） |
| `agent_game_demo.js` / `agent_game_viewer.js` | 游戏场景：相对鼠标 + 按键保持 + 画面显示 |
| `agent_4k_demo.js` / `agent_4k_viewer.js` | 4K H.264 推流 + 统计 |
| `agent_binary_demo.js` / `agent_binary_viewer.js` | WebSocket 二进制帧（避免 base64 带宽膨胀） |
| `agent_decode_test.js` | 解码链路自测 |

## 文档

- `docs/agent-guide.md` —— gx/agent API 完整指南（API 由 Gox 提供）
- `docs/optimization-report.md` —— 性能优化与实测数据
- `docs/4k60-competitive-streaming-roadmap.md` —— 4K60 竞技 FPS 串流路线分析

## 竞技 FPS 边界

`gox/agent`（XGetImage + 用户态编码 + TCP）适合一般远控；**4K60 竞技 FPS** 走路线三混合架构：Gale 客户端 + Gale-Relay 的 `gx/sunshine` 控制面 + Sunshine（GPU 零拷贝抓帧 + 硬编 + UDP/FEC）+ Moonlight（硬解 + GPU 上屏）。详见路线分析文档。
