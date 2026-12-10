import { SaveData } from '../types/game';

const STORAGE_KEY = 'neon_dash_save_v1';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  coins: 0,
  unlockedSkins: ['cyber-cyan'],
  selectedSkinId: 'cyber-cyan',
  isMuted: false,
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      highScore: typeof parsed.highScore === 'number' && parsed.highScore >= 0 ? Math.floor(parsed.highScore) : 0,
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      unlockedSkins:
        Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? Array.from(new Set(['cyber-cyan', ...parsed.unlockedSkins]))
          : ['cyber-cyan'],
      selectedSkinId: typeof parsed.selectedSkinId === 'string' ? parsed.selectedSkinId : 'cyber-cyan',
      isMuted: Boolean(parsed.isMuted),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
