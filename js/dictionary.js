class WordDictionary {
  static getPool(langCode, length) {
    const langSet = WORD_BANK[langCode] || WORD_BANK.EN;
    return langSet[length] || langSet[5];
  }

  static pickRandomWord(langCode, length, excludeWord = "") {
    const pool = this.getPool(langCode, length);
    const filtered = pool.filter((w) => w !== excludeWord);
    const list = filtered.length ? filtered : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  static isValidGuess(guess, langCode, length) {
    if (!guess || guess.length !== length) return false;
    return /^[A-Z]+$/.test(guess);
  }
}
