const MAX_ROWS = 5;

const LEVEL_CONFIG = {
  5: { label: "5 Letters", tileSize: 52, fontSize: 1.5, basePoints: 250, bonusPerRow: 50, hintCost: 75, secondsPerGuess: 50 },
  6: { label: "6 Letters", tileSize: 44, fontSize: 1.35, basePoints: 400, bonusPerRow: 75, hintCost: 120, secondsPerGuess: 65 },
  7: { label: "7 Letters", tileSize: 38, fontSize: 1.2, basePoints: 600, bonusPerRow: 100, hintCost: 160, secondsPerGuess: 75 }
};

const LEVEL_ROADMAP = [
  { id: 0, label: "1 · 5L", roundsToAdvance: 2, wordLength: 5, secondsPerGuess: 50, prizeMult: 1.0, badge: "LEVEL 1 · 5L" },
  { id: 1, label: "2 · Blitz", roundsToAdvance: 2, wordLength: 5, secondsPerGuess: 38, prizeMult: 1.25, badge: "LEVEL 2 · BLITZ" },
  { id: 2, label: "3 · 6L", roundsToAdvance: 2, wordLength: 6, secondsPerGuess: 65, prizeMult: 1.5, badge: "LEVEL 3 · 6L" },
  { id: 3, label: "4 · 7L", roundsToAdvance: 1, wordLength: 7, secondsPerGuess: 75, prizeMult: 2.0, badge: "LEVEL 4 · 7L" }
];

const STUDIO_RANKS = [
  { min: 0, title: "Rookie" },
  { min: 1500, title: "Contender" },
  { min: 4500, title: "Spotlight" },
  { min: 10000, title: "Prime Champion" }
];

const LANGUAGES = {
  EN: { code: "EN", label: "English" },
  "BN-LAT": { code: "BN-LAT", label: "Bengali (Roman)" }
};

// Optional Supabase credentials for remote live rooms (safe publishable key only)
const SUPABASE_CONFIG = {
  url: "https://YOUR_PROJECT.supabase.co",
  publishableKey: "YOUR_SUPABASE_PUBLISHABLE_KEY"
};
