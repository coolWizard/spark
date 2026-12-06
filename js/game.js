class SparkGame {
  constructor() {
    this.stats = GameStorage.load();
    this.sound = new StageAudio(this.stats.soundOn);
    this.fx = new StageFX(document.getElementById("fx-canvas"));
    this.ui = new GameUI((k) => this.handleKey(k));
    this.roomClient = new SparkRoomClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey);

    this.multiplayerEnabled = false;
    this.activePlayer = 1;
    this.mpScores = { 1: 0, 2: 0 };
    this.roomLabel = "Local 2P";

    this.targetWord = "";
    this.currentLength = 5;
    this.currentRow = 0;
    this.currentGuess = "";
    this.knownLetters = [];
    this.guessHistory = [];
    this.roundOver = false;
    this.secondsLeft = 50;
    this.timerId = null;

    this.bindEvents();
    this.applyTheme(this.stats.theme);
    this.startRound();
  }

  bindEvents() {
    document.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "Enter") this.handleKey("ENTER");
      else if (e.key === "Backspace") this.handleKey("BACK");
      else if (/^[a-zA-Z]$/.test(e.key)) this.handleKey(e.key.toUpperCase());
    });

    document.getElementById("btn-check").addEventListener("click", () => this.submitGuess());
    document.getElementById("btn-hint").addEventListener("click", () => this.useHint());
    document.getElementById("btn-new").addEventListener("click", () => this.startRound(true));
    document.getElementById("btn-next-round").addEventListener("click", () => {
      this.ui.hideResultModal();
      this.startRound(true);
    });
    document.getElementById("btn-share").addEventListener("click", () => this.shareScorecard());

    const autoBtn = document.getElementById("btn-auto-check");
    autoBtn.setAttribute("aria-pressed", String(this.stats.autoCheckFullWord));
    autoBtn.textContent = `⚡ Auto: ${this.stats.autoCheckFullWord ? "ON" : "OFF"}`;
    autoBtn.addEventListener("click", () => {
      this.stats.autoCheckFullWord = !this.stats.autoCheckFullWord;
      GameStorage.save(this.stats);
      autoBtn.setAttribute("aria-pressed", String(this.stats.autoCheckFullWord));
      autoBtn.textContent = `⚡ Auto: ${this.stats.autoCheckFullWord ? "ON" : "OFF"}`;
    });

    const langSelect = document.getElementById("lang-select");
    langSelect.value = this.stats.lang;
    langSelect.addEventListener("change", (e) => {
      this.stats.lang = e.target.value;
      GameStorage.save(this.stats);
      this.startRound(true);
    });

    const themeSelect = document.getElementById("theme-select");
    themeSelect.value = this.stats.theme;
    themeSelect.addEventListener("change", (e) => {
      this.stats.theme = e.target.value;
      GameStorage.save(this.stats);
      this.applyTheme(this.stats.theme);
    });

    const soundBtn = document.getElementById("btn-sound");
    soundBtn.textContent = this.stats.soundOn ? "🔊" : "🔇";
    soundBtn.addEventListener("click", () => {
      this.stats.soundOn = !this.stats.soundOn;
      this.sound.enabled = this.stats.soundOn;
      GameStorage.save(this.stats);
      soundBtn.textContent = this.stats.soundOn ? "🔊" : "🔇";
    });

    // Multiplayer & Live Room Toggle
    const roomDrawer = document.getElementById("room-drawer");
    document.getElementById("btn-mp-toggle").addEventListener("click", () => {
      this.multiplayerEnabled = !this.multiplayerEnabled;
      roomDrawer.classList.toggle("hidden", !this.multiplayerEnabled);
      this.syncHUD();
    });

    document.getElementById("btn-join-room").addEventListener("click", () => this.joinLiveRoom());
    document.getElementById("btn-leave-room").addEventListener("click", () => this.leaveLiveRoom());
  }

  applyTheme(themeId) {
    document.body.className = `theme-${themeId}`;
    this.fx.setThemeParticles(themeId);
  }

  getCurrentLevelNode() {
    return LEVEL_ROADMAP[this.stats.levelIndex] || LEVEL_ROADMAP[0];
  }

  startRound(broadcastIfHost = false, forcedState = null) {
    clearInterval(this.timerId);
    const levelNode = this.getCurrentLevelNode();

    if (forcedState) {
      this.targetWord = forcedState.word;
      this.currentLength = forcedState.length;
      this.stats.lang = forcedState.lang;
    } else {
      this.currentLength = levelNode.wordLength;
      this.targetWord = WordDictionary.pickRandomWord(this.stats.lang, this.currentLength, this.targetWord);
    }

    this.currentRow = 0;
    this.currentGuess = "";
    this.guessHistory = [];
    this.roundOver = false;

    // Reveal first letter (plus 1 bonus letter on 6L/7L TV bonus rounds)
    this.knownLetters = Array(this.currentLength).fill("");
    this.knownLetters[0] = this.targetWord[0];
    if (this.currentLength >= 6) {
      const mid = Math.floor(this.currentLength / 2);
      this.knownLetters[mid] = this.targetWord[mid];
    }

    this.ui.showWinBanner(false);
    this.ui.hideResultModal();
    this.ui.resetKeyboardColors();
    this.ui.buildBoard(this.currentLength);
    this.ui.renderActiveRow(0, this.currentLength, "", this.knownLetters);

    this.secondsLeft = levelNode.secondsPerGuess;
    this.ui.renderTimer(this.secondsLeft);
    this.syncHUD();

    const extraNote = this.currentLength >= 6 ? " Bonus letter unlocked!" : "";
    this.ui.setStageReaction(
      this.multiplayerEnabled
        ? `Contestant ${this.activePlayer} takes the podium!${extraNote}`
        : `${levelNode.badge}: Starts with ${this.targetWord[0]}.${extraNote}`
    );

    if (broadcastIfHost && this.roomClient.channel && this.roomClient.playerNumber === 1) {
      this.roomClient.sendEvent("new_round", {
        word: this.targetWord,
        length: this.currentLength,
        lang: this.stats.lang
      });
    }

    this.timerId = setInterval(() => this.tickTimer(), 1000);
  }

  tickTimer() {
    if (this.roundOver) return;
    this.secondsLeft -= 1;
    this.ui.renderTimer(Math.max(0, this.secondsLeft));
    if (this.secondsLeft <= 0) {
      this.sound.playBuzzer();
      if (this.multiplayerEnabled) {
        this.advanceTurnAfterGuess("Buzzer! Turn passes to the next contestant.");
        this.secondsLeft = this.getCurrentLevelNode().secondsPerGuess;
        this.ui.renderTimer(this.secondsLeft);
      } else {
        this.finishRound(false, 0);
      }
    }
  }

  handleKey(key) {
    if (this.roundOver) return;
    if (this.roomClient.channel && this.roomClient.playerNumber !== this.activePlayer) {
      this.ui.showToast(`Waiting for Contestant ${this.activePlayer}...`);
      return;
    }

    if (key === "BACK") {
      if (this.currentGuess.length > 0) {
        this.sound.playKey(true);
        this.currentGuess = this.currentGuess.slice(0, -1);
        this.ui.renderActiveRow(this.currentRow, this.currentLength, this.currentGuess, this.knownLetters);
      }
      return;
    }

    if (key === "ENTER") {
      this.submitGuess();
      return;
    }

    if (/^[A-Z]$/.test(key) && this.currentGuess.length < this.currentLength) {
      this.sound.playKey(false);
      this.currentGuess += key;
      this.ui.renderActiveRow(this.currentRow, this.currentLength, this.currentGuess, this.knownLetters);

      if (this.stats.autoCheckFullWord && this.currentGuess.length === this.currentLength) {
        setTimeout(() => this.submitGuess(), 180);
      }
    }
  }

  evaluateGuess(guess, target) {
    const len = target.length;
    const statuses = Array(len).fill("absent");
    const counts = {};

    for (let i = 0; i < len; i++) {
      if (guess[i] === target[i]) {
        statuses[i] = "correct";
        this.knownLetters[i] = guess[i];
      } else {
        counts[target[i]] = (counts[target[i]] || 0) + 1;
      }
    }

    for (let i = 0; i < len; i++) {
      if (statuses[i] === "correct") continue;
      const ch = guess[i];
      if (counts[ch] > 0) {
        statuses[i] = "present";
        counts[ch] -= 1;
      }
    }
    return statuses;
  }

  submitGuess(remoteGuess = null) {
    if (this.roundOver) return;
    const guess = (remoteGuess || this.currentGuess).toUpperCase();

    if (!WordDictionary.isValidGuess(guess, this.stats.lang, this.currentLength)) {
      this.ui.showToast(`Enter all ${this.currentLength} letters`);
      return;
    }

    const statuses = this.evaluateGuess(guess, this.targetWord);
    this.guessHistory.push(statuses);
    this.ui.revealEvaluatedRow(this.currentRow, guess, statuses);
    this.ui.updateKeyboardColors(guess, statuses);
    statuses.forEach((st, idx) => this.sound.playTile(st, idx));

    if (!remoteGuess && this.roomClient.channel) {
      this.roomClient.sendEvent("guess_submitted", { guess });
    }

    if (guess === this.targetWord) {
      const cfg = LEVEL_CONFIG[this.currentLength] || LEVEL_CONFIG[5];
      const levelNode = this.getCurrentLevelNode();
      const rowsRemaining = MAX_ROWS - (this.currentRow + 1);
      const payout = Math.round((cfg.basePoints + rowsRemaining * cfg.bonusPerRow) * levelNode.prizeMult);
      this.finishRound(true, payout);
      return;
    }

    this.currentRow += 1;
    this.currentGuess = "";

    if (this.currentRow >= MAX_ROWS) {
      this.finishRound(false, 0);
      return;
    }

    this.ui.renderActiveRow(this.currentRow, this.currentLength, "", this.knownLetters);
    if (this.multiplayerEnabled) {
      this.advanceTurnAfterGuess();
    } else {
      this.ui.setStageReaction(`Row ${this.currentRow + 1} of ${MAX_ROWS} — keep building on your clues!`);
    }
  }

  advanceTurnAfterGuess(prefix = "") {
    this.activePlayer = this.activePlayer === 1 ? 2 : 1;
    this.syncHUD();
    this.ui.setStageReaction(
      `${prefix ? prefix + " " : ""}Over to Contestant ${this.activePlayer}!`
    );
  }

  useHint() {
    if (this.roundOver) return;
    const cfg = LEVEL_CONFIG[this.currentLength] || LEVEL_CONFIG[5];
    if (this.stats.winnings < cfg.hintCost) {
      this.ui.showToast(`Need ${cfg.hintCost} pts for a hint`);
      return;
    }

    const unrevealed = [];
    for (let i = 0; i < this.currentLength; i++) {
      if (!this.knownLetters[i]) unrevealed.push(i);
    }
    if (!unrevealed.length) {
      this.ui.showToast("All letter positions already known!");
      return;
    }

    const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    this.knownLetters[idx] = this.targetWord[idx];
    this.stats.winnings -= cfg.hintCost;
    GameStorage.save(this.stats);
    this.syncHUD();
    this.ui.renderActiveRow(this.currentRow, this.currentLength, this.currentGuess, this.knownLetters);
    this.ui.showToast(`Hint: Position ${idx + 1} is "${this.targetWord[idx]}" (-${cfg.hintCost} pts)`);
  }

  finishRound(won, payout) {
    this.roundOver = true;
    clearInterval(this.timerId);

    if (won) {
      this.sound.playWin();
      this.fx.burstWin();
      this.ui.showWinBanner(true);

      this.stats.winnings += payout;
      this.stats.streak += 1;
      this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);

      if (this.multiplayerEnabled) {
        this.mpScores[this.activePlayer] += payout;
      }

      // Level Roadmap progression
      const levelNode = this.getCurrentLevelNode();
      this.stats.roundsClearedInLevel += 1;
      if (this.stats.roundsClearedInLevel >= levelNode.roundsToAdvance) {
        this.stats.roundsClearedInLevel = 0;
        this.stats.levelIndex = Math.min(LEVEL_ROADMAP.length - 1, this.stats.levelIndex + 1);
        this.stats.highestLevelIndex = Math.max(this.stats.highestLevelIndex, this.stats.levelIndex);
      }

      this.ui.setStageReaction(
        this.multiplayerEnabled
          ? `Contestant ${this.activePlayer} hits SPARK with ${this.targetWord} (+${payout} pts)!`
          : `SPARK! You cracked ${this.targetWord} for +${payout} pts!`
      );
    } else {
      this.sound.playBuzzer();
      this.stats.streak = 0;
      this.stats.roundsClearedInLevel = 0;
      this.ui.setStageReaction(`The stage word was ${this.targetWord}. Ready for the next round!`);
    }

    GameStorage.save(this.stats);
    this.syncHUD();

    const gridText = this.buildEmojiGrid();
    setTimeout(() => {
      this.ui.showResultModal({
        won,
        payout,
        targetWord: this.targetWord,
        gridText
      });
    }, won ? 750 : 300);
  }

  buildEmojiGrid() {
    const map = { correct: "🟩", present: "🟨", absent: "⬛" };
    return this.guessHistory
      .map((row) => row.map((s) => map[s] || "⬛").join(""))
      .join("\n");
  }

  async shareScorecard() {
    const summary = `SPARK ${this.currentLength}L (${this.stats.lang}) · ${this.guessHistory.length}/${MAX_ROWS} · 🔥${this.stats.streak}`;
    const payload = `${summary}\n${this.buildEmojiGrid()}\nPlay SPARK: ${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: payload });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(payload);
      this.ui.showToast("Scorecard copied to clipboard!");
    } catch {
      this.ui.showToast(summary);
    }
  }

  syncHUD() {
    this.ui.renderHUD({
      stats: this.stats,
      levelNode: this.getCurrentLevelNode(),
      roundsCleared: this.stats.roundsClearedInLevel,
      multiplayerEnabled: this.multiplayerEnabled,
      activePlayer: this.activePlayer,
      mpScores: this.mpScores,
      roomLabel: this.roomLabel
    });
  }

  async joinLiveRoom() {
    const input = document.getElementById("room-code-input");
    const hint = document.getElementById("room-hint");
    const leaveBtn = document.getElementById("btn-leave-room");
    try {
      const res = await this.roomClient.joinRoom(input.value, {
        onStateChange: ({ roomCode, playerCount, playerNumber }) => {
          this.roomLabel = `${roomCode} (${playerCount}P · You: P${playerNumber})`;
          hint.textContent = `Connected to ${roomCode} as Contestant ${playerNumber}.`;
          this.syncHUD();
        },
        onRemoteEvent: (payload) => {
          if (payload.action === "new_round") {
            this.startRound(false, payload);
          } else if (payload.action === "guess_submitted" && payload.guess) {
            this.submitGuess(payload.guess);
          }
        }
      });
      leaveBtn.classList.remove("hidden");
      this.ui.showToast(`Joined ${res.roomCode} as P${res.playerNumber}`);
      if (res.playerNumber === 1) {
        this.startRound(true);
      }
    } catch (err) {
      hint.textContent = err.message;
      this.ui.showToast(err.message);
    }
  }

  async leaveLiveRoom() {
    await this.roomClient.leaveRoom();
    this.roomLabel = "Local 2P";
    document.getElementById("btn-leave-room").classList.add("hidden");
    document.getElementById("room-hint").textContent = "Left live room. Back in Local 2P mode.";
    this.syncHUD();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.sparkGame = new SparkGame();
});
