class GameUI {
  constructor(onKeyPress) {
    this.onKeyPress = onKeyPress;
    this.boardEl = document.getElementById("board");
    this.keyboardEl = document.getElementById("keyboard");
    this.rankPill = document.getElementById("rank-pill");
    this.streakPill = document.getElementById("streak-pill");
    this.moneyPill = document.getElementById("money-pill");
    this.levelBadge = document.getElementById("level-badge");
    this.roundCounter = document.getElementById("round-counter");
    this.timerPill = document.getElementById("timer-pill");
    this.stageReaction = document.getElementById("stage-reaction");
    this.winBanner = document.getElementById("lingo-win-banner");
    this.mpStrip = document.getElementById("mp-strip");
    this.p1Card = document.getElementById("p1-card");
    this.p2Card = document.getElementById("p2-card");
    this.p1ScoreEl = document.getElementById("p1-score");
    this.p2ScoreEl = document.getElementById("p2-score");
    this.roomBadge = document.getElementById("room-badge");
    this.resultModal = document.getElementById("result-modal");
    this.payoutBadge = document.getElementById("payout-badge");
    this.resultTitle = document.getElementById("result-title");
    this.resultWord = document.getElementById("result-word");
    this.resultGrid = document.getElementById("result-grid");
    this.toastEl = document.getElementById("toast");
    this.buildKeyboard();
  }

  buildBoard(length) {
    const cfg = LEVEL_CONFIG[length] || LEVEL_CONFIG[5];
    this.boardEl.style.setProperty("--tile-size", `${cfg.tileSize}px`);
    this.boardEl.style.setProperty("--tile-font", `${cfg.fontSize}rem`);
    this.boardEl.innerHTML = "";

    for (let r = 0; r < MAX_ROWS; r++) {
      const row = document.createElement("div");
      row.className = "board-row";
      row.dataset.row = r;
      for (let c = 0; c < length; c++) {
        const tile = document.createElement("div");
        tile.className = "tile";
        tile.dataset.col = c;
        row.appendChild(tile);
      }
      this.boardEl.appendChild(row);
    }
  }

  renderActiveRow(rowIdx, length, currentGuess, knownLetters) {
    const rows = this.boardEl.querySelectorAll(".board-row");
    rows.forEach((row, idx) => {
      const tiles = row.querySelectorAll(".tile");
      if (idx !== rowIdx) {
        tiles.forEach((t) => t.classList.remove("active-row"));
        return;
      }
      tiles.forEach((tile, c) => {
        tile.classList.add("active-row");
        const typed = currentGuess[c];
        if (typed) {
          tile.textContent = typed;
          tile.classList.remove("ghost");
        } else if (knownLetters[c]) {
          tile.textContent = knownLetters[c];
          tile.classList.add("ghost");
        } else {
          tile.textContent = "";
          tile.classList.remove("ghost");
        }
      });
    });
  }

  revealEvaluatedRow(rowIdx, guess, statuses) {
    const row = this.boardEl.querySelector(`.board-row[data-row="${rowIdx}"]`);
    if (!row) return;
    const tiles = row.querySelectorAll(".tile");
    tiles.forEach((tile, idx) => {
      tile.classList.remove("active-row", "ghost");
      tile.textContent = guess[idx] || "";
      tile.classList.add(statuses[idx]);
    });
  }

  buildKeyboard() {
    const layout = [
      ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
      ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
      ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACK"]
    ];
    this.keyboardEl.innerHTML = "";
    layout.forEach((keys) => {
      const row = document.createElement("div");
      row.className = "kb-row";
      keys.forEach((k) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "kb-key" + (k.length > 1 ? " wide" : "");
        btn.dataset.key = k;
        btn.textContent = k === "BACK" ? "⌫" : k === "ENTER" ? "✓" : k;
        btn.addEventListener("click", () => this.onKeyPress(k));
        row.appendChild(btn);
      });
      this.keyboardEl.appendChild(row);
    });
  }

  resetKeyboardColors() {
    this.keyboardEl.querySelectorAll(".kb-key").forEach((b) => {
      b.classList.remove("correct", "present", "absent");
    });
  }

  updateKeyboardColors(guess, statuses) {
    const priority = { correct: 3, present: 2, absent: 1 };
    guess.split("").forEach((ch, idx) => {
      const btn = this.keyboardEl.querySelector(`.kb-key[data-key="${ch}"]`);
      if (!btn) return;
      const next = statuses[idx];
      const curr = btn.classList.contains("correct")
        ? "correct"
        : btn.classList.contains("present")
        ? "present"
        : btn.classList.contains("absent")
        ? "absent"
        : "";
      if (!curr || priority[next] > priority[curr]) {
        btn.classList.remove("correct", "present", "absent");
        btn.classList.add(next);
      }
    });
  }

  renderRoadmap(levelIndex) {
    document.querySelectorAll(".roadmap-node").forEach((node) => {
      const step = Number(node.dataset.step);
      node.classList.toggle("completed", step < levelIndex);
      node.classList.toggle("current", step === levelIndex);
    });
  }

  renderHUD({ stats, levelNode, roundsCleared, multiplayerEnabled, activePlayer, mpScores, roomLabel }) {
    const rank = [...STUDIO_RANKS].reverse().find((r) => stats.winnings >= r.min) || STUDIO_RANKS[0];
    this.rankPill.textContent = rank.title;
    this.streakPill.textContent = `🔥 ${stats.streak}`;
    this.moneyPill.textContent = `⭐ ${stats.winnings.toLocaleString()} pts`;
    this.levelBadge.textContent = levelNode.badge;
    this.roundCounter.textContent = `Round ${Math.min(roundsCleared + 1, levelNode.roundsToAdvance)}/${levelNode.roundsToAdvance}`;
    this.renderRoadmap(levelNode.id);

    this.mpStrip.classList.toggle("hidden", !multiplayerEnabled);
    this.p1Card.classList.toggle("active", activePlayer === 1);
    this.p2Card.classList.toggle("active", activePlayer === 2);
    this.p1ScoreEl.textContent = `P1: ${mpScores[1]} pts`;
    this.p2ScoreEl.textContent = `P2: ${mpScores[2]} pts`;
    this.roomBadge.textContent = roomLabel || "Local 2P";
  }

  renderTimer(secondsLeft) {
    this.timerPill.textContent = `⏱ ${secondsLeft}s`;
    this.timerPill.classList.toggle("urgent", secondsLeft <= 10);
  }

  setStageReaction(text) {
    this.stageReaction.textContent = text;
  }

  showWinBanner(show) {
    this.winBanner.classList.toggle("hidden", !show);
  }

  showResultModal({ won, payout, targetWord, gridText }) {
    this.payoutBadge.textContent = payout > 0 ? `+${payout} pts` : "0 pts";
    this.resultTitle.textContent = won ? "SPARK!" : "Time / Out of Rows";
    this.resultWord.textContent = `Target Word: ${targetWord}`;
    this.resultGrid.textContent = gridText;
    this.resultModal.classList.remove("hidden");
  }

  hideResultModal() {
    this.resultModal.classList.add("hidden");
  }

  showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove("hidden");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.add("hidden"), 2200);
  }
}
