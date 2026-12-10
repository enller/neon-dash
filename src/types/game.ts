export type GamePhase = 'MENU' | 'PLAYING' | 'GAME_OVER' | 'SHOP';

export type SkinPattern =
  | 'classic'
  | 'visor'
  | 'diamond'
  | 'reactor'
  | 'star'
  | 'cross'
  | 'circuit'
  | 'crown'
  | 'bolt'
  | 'prism';

export interface SkinDefinition {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pattern: SkinPattern;
  price: number;
}

export type BiomeId =
  | 'neon_city'
  | 'ancient_temple'
  | 'industrial_factory'
  | 'crystal_cavern'
  | 'space_station';

export interface LevelPalette {
  biome: BiomeId;
  levelBase: number;
  name: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  gridColor: string;
  groundFill: string;
  groundLine: string;
  accent: string;
  secondaryAccent: string;
  spikeFill: string;
  spikeStroke: string;
  platformFill: string;
  platformStroke: string;
}

export interface SaveData {
  highScore: number;
  coins: number;
  unlockedSkins: string[];
  selectedSkinId: string;
  isMuted: boolean;
}
