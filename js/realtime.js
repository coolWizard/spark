class SparkRoomClient {
  constructor(supabaseUrl, publishableKey) {
    this.enabled = Boolean(
      window.supabase &&
      supabaseUrl &&
      publishableKey &&
      !supabaseUrl.includes("YOUR_PROJECT")
    );
    this.client = this.enabled
      ? window.supabase.createClient(supabaseUrl, publishableKey)
      : null;
    this.channel = null;
    this.roomCode = "";
    this.playerId = `p_${Math.random().toString(36).slice(2, 8)}`;
    this.playerNumber = 1;
  }

  async joinRoom(rawCode, { onStateChange, onRemoteEvent }) {
    if (!this.enabled) {
      throw new Error("Add your Supabase URL & Publishable Key in js/config.js first.");
    }

    const code = String(rawCode || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "")
      .slice(0, 12);

    if (code.length < 3) {
      throw new Error("Room code must be at least 3 characters.");
    }

    await this.leaveRoom();
    this.roomCode = code;

    this.channel = this.client.channel(`spark-room:${code}`, {
      config: {
        presence: { key: this.playerId },
        broadcast: { self: false }
      }
    });

    this.channel.on("presence", { event: "sync" }, () => {
      const state = this.channel.presenceState();
      const members = Object.keys(state).sort();
      const idx = members.indexOf(this.playerId);
      this.playerNumber = idx === 0 ? 1 : 2;
      if (typeof onStateChange === "function") {
        onStateChange({
          roomCode: this.roomCode,
          playerCount: members.length,
          playerNumber: this.playerNumber
        });
      }
    });

    this.channel.on("broadcast", { event: "game_event" }, ({ payload }) => {
      if (payload && typeof onRemoteEvent === "function") {
        onRemoteEvent(payload);
      }
    });

    await new Promise((resolve, reject) => {
      this.channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await this.channel.track({ joinedAt: Date.now() });
          resolve();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reject(new Error("Could not connect to live room."));
        }
      });
    });

    return { roomCode: this.roomCode, playerNumber: this.playerNumber };
  }

  async sendEvent(action, data = {}) {
    if (!this.channel) return;
    await this.channel.send({
      type: "broadcast",
      event: "game_event",
      payload: {
        action,
        senderId: this.playerId,
        ...data
      }
    });
  }

  async leaveRoom() {
    if (this.channel && this.client) {
      await this.client.removeChannel(this.channel);
    }
    this.channel = null;
    this.roomCode = "";
  }
}
