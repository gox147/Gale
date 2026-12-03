# Gale — 游戏远程控制（被控端 / 控制端）

Gale 是独立的游戏远程控制运行时，主打低延迟、高画质的 2K/4K 串流。它基于 [Gox](https://github.com/14752222/Gox) 运行时构建，通过外挂模块的方式注册 `gx/agent` 能力。

> **架构边界**：Gox 主仓只提供运行时与标准库 API（`object` / `vm` / `stdlib`），不再内嵌任何远程控制业务代码。Gale 是本仓库的被控端/控制端实现；信令中继与 Sunshine 控制面在 [`Gale-Relay`](https://github.com/gox147/Gale-Relay) 仓库。

## 能力

| 能力 | API | 说明 |
|---|---|---|
| 截屏 | `captureScreen` / `captureScreenSync` | Linux X11 / Windows GDI，BGRX 原始数据 |
| 输入注入 | `mouseMove` / `mouseMoveRel` / `mouseClick` / `keyDown` / `keyUp` / `keyPress` / `typeText` / `wheel` / `inputBatch` / `flushInput` | 相对鼠标（游戏视角）、按键保持、批量输入 |
| 视频流 | `createVideoStream` | H.264/H.265 硬编优先 + 软编兜底，BGRX 直喂 ffmpeg，Annex-B AU 分包 |
| 解码显示 | `createImageDecoder` | 控制端 H.264 → RGBA → `canvas.putImageData()` |
| 能力探测 | `capabilities` / `canIUse` / `encoderInfo` / `screenSize` | 平台/编码器探测 |

## 快速开始

```bash
# 构建
go build -o gale .

# 被控端（在被控机器上，需 X11/GDI 显示环境）
./gale testdata/agent_game_demo.js

# 控制端（在控制机器上，先启动 Gale-Relay 中继）
./gale testdata/agent_game_viewer.js

# 交互式探索 API
./gale
```

依赖 `ffmpeg`（视频编解码），无 ffmpeg 时截屏/输入功能仍可用，视频流测试自动跳过。

## 演示脚本

| 脚本 | 用途 |
|---|---|
| `agent_demo.js` / `agent_viewer.js` | 基础截屏 + 输入 |
| `agent_game_demo.js` / `agent_game_viewer.js` | 游戏场景：相对鼠标 + 按键保持 + 画面显示 |
| `agent_4k_demo.js` / `agent_4k_viewer.js` | 4K H.264 推流 + 统计 |
| `agent_binary_demo.js` / `agent_binary_viewer.js` | WebSocket 二进制帧（避免 base64 带宽膨胀） |
| `agent_decode_test.js` | 解码链路自测 |

## 文档

- `docs/agent-guide.md` —— 被控端 API 完整指南
- `docs/optimization-report.md` —— 性能优化与实测数据
- `docs/4k60-competitive-streaming-roadmap.md` —— 4K60 竞技 FPS 串流路线分析（含 Moonlight/Sunshine 混合架构）

## 竞技 FPS 边界

现有 `gx/agent`（XGetImage + 用户态编码 + TCP）适合中低分辨率与一般远控；**4K60 竞技 FPS** 建议使用路线三混合架构：Gale（控制面/业务 UI）+ Gale-Relay 中的 `gx/sunshine` + Sunshine（GPU 零拷贝抓帧 + 硬编 + UDP/FEC）+ Moonlight（硬解 + GPU 上屏）。详见路线分析文档。

## 构建

```bash
go build ./...
go test ./agent/
GOOS=windows GOARCH=amd64 go build ./...
GOOS=darwin GOARCH=amd64 go build ./...
```
