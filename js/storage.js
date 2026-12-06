class GameStorage {
  static KEY = "spark_stage_state_v1";

  static load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.defaults();
      return { ...this.defaults(), ...JSON.parse(raw) };
    } catch {
      return this.defaults();
    }
  }

  static save(state) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  static defaults() {
    return {
      winnings: 0,
      streak: 0,
      bestStreak: 0,
      levelIndex: 0,
      highestLevelIndex: 0,
      roundsClearedInLevel: 0,
      theme: "tv",
      lang: "EN",
      soundOn: true,
      autoCheckFullWord: false
    };
  }
}
