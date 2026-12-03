// 信令客户端 —— 连接 Gale-Relay 中继 (WebSocket)，转发视频包与输入指令。
//
// 端点约定 (与 Gale-Relay 的 cmd/relay 一致):
//   ws://<host>:9000/agent   被控端
//   ws://<host>:9000/view    控制端
// 消息为 JSON：{ type, data?, ts? }。视频包用二进制帧时改走WebSocket.sendBinary。

const DEFAULT_URL = "ws://127.0.0.1:9000";

/**
 * 连接信令中继。
 *
 * @param {object} opts
 *   - url       中继根地址 (默认 ws://127.0.0.1:9000)
 *   - role      "agent"|"view" (决定连 /agent 还是 /view)
 *   - onMessage(msg)  收到消息回调
 * @returns {SignalingClient}
 */
export function connectSignaling(opts = {}) {
  const client = new SignalingClient(opts);
  client.connect();
  return client;
}

export class SignalingClient {
  constructor(opts = {}) {
    const base = (opts.url || DEFAULT_URL).replace(/\/$/, "");
    const role = opts.role === "agent" ? "agent" : "view";
    this.url = base + "/" + role;
    this.role = role;
    this.onMessage = opts.onMessage || (() => {});
    this.onOpen = opts.onOpen || (() => {});
    this.onClose = opts.onClose || (() => {});
    this.ws = null;
  }

  connect() {
    this.ws = new WebSocket(this.url);
    this.ws.onopen = () => this.onOpen();
    this.ws.onmessage = (ev) => {
      let msg;
      try {
        msg = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
      } catch (e) {
        return;
      }
      this.onMessage(msg);
    };
    this.ws.onerror = (ev) => {
      if (this.onError) this.onError(ev);
    };
    this.ws.onclose = (ev) => this.onClose(ev);
  }

  /** 发送一条结构化消息。 */
  send(type, payload = {}) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    this.ws.send(JSON.stringify({ type, ...payload, ts: Date.now() }));
    return true;
  }

  /** 广播（别名，语义同 send）。 */
  broadcast(type, payload) {
    return this.send(type, payload);
  }

  /** 发送二进制视频包（base64），避免文本帧 33% 膨胀。 */
  sendBinary(b64) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    this.ws.sendBinary(b64);
    return true;
  }

  close() {
    if (this.ws) this.ws.close();
  }
}
