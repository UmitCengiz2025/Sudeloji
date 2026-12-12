(function (global) {
  "use strict";

  class SudelojiWSClient {
    constructor(roomCode, role, handlers = {}) {
      this.roomCode = String(roomCode || "").trim();
      this.role = role;
      this.handlers = handlers;
      this.ws = null;
      this.closed = false;
      this.pingTimer = null;
      this.reconnectTimer = null;
    }

    connect() {
      this.closed = false;
      const proto = global.location.protocol === "https:" ? "wss:" : "ws:";
      const url = `${proto}//${global.location.host}/ws/${encodeURIComponent(this.roomCode)}/${encodeURIComponent(this.role)}`;
      this.ws = new WebSocket(url);

      this.ws.addEventListener("open", () => {
        if (this.handlers.onOpen) this.handlers.onOpen();
        this.pingTimer = global.setInterval(() => {
          this.send({ type: "ping", ts: Date.now() });
        }, 12000);
      });

      this.ws.addEventListener("message", (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (this.handlers.onMessage) this.handlers.onMessage(msg);
        } catch {}
      });

      this.ws.addEventListener("close", () => {
        if (this.pingTimer) { global.clearInterval(this.pingTimer); this.pingTimer = null; }
        if (this.handlers.onClose) this.handlers.onClose();
        if (!this.closed) {
          this.reconnectTimer = global.setTimeout(() => this.connect(), 2200);
        }
      });
    }

    send(obj) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(obj));
        return true;
      }
      return false;
    }

    close() {
      this.closed = true;
      if (this.pingTimer) { global.clearInterval(this.pingTimer); this.pingTimer = null; }
      if (this.reconnectTimer) { global.clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
      if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    }
  }

  global.SudelojiWSClient = SudelojiWSClient;
})(window);
