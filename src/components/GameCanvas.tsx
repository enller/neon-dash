import React, { useEffect, useRef } from 'react';
import { synthAudio } from '../audio/synthAudio';
import { LEVEL_PALETTES } from '../data/themes';
import {
  drawBiomeBackground,
  drawBiomeJumpPad,
  drawBiomePlatform,
  drawBiomeSpike,
  drawGroundSegment,
} from '../game/renderBiome';
import { drawCubeSkin } from '../game/renderSkin';
import { GamePhase, LevelPalette, SkinDefinition } from '../types/game';

interface GameCanvasProps {
  phase: GamePhase;
  skin: SkinDefinition;
  runKey: number;
  reviveSignal: number;
  onScoreChange: (meters: number, speedMultiplier: number, levelLabel: string) => void;
  onCoinCollected: (runCoins: number) => void;
  onGameOver: (finalMeters: number, runCoins: number) => void;
}

interface SpikeEntity {
  id: number;
  x: number;
  y: number; // bottom Y
  w: number;
  h: number;
  paletteIndex: number;
}

interface PlatformEntity {
  id: number;
  x: number;
  y: number; // top Y
  w: number;
  h: number;
  paletteIndex: number;
}

interface JumpPadEntity {
  id: number;
  x: number;
  y: number; // bottom Y
  w: number;
  h: number;
  triggered: boolean;
  paletteIndex: number;
}

interface CeilingDecorEntity {
  id: number;
  x: number;
  w: number;
  h: number;
  paletteIndex: number;
}

interface PitRange {
  id: number;
  startX: number;
  endX: number;
}

interface CoinEntity {
  id: number;
  x: number;
  y: number; // center Y
  r: number;
  collected: boolean;
  bobOffset: number;
}

interface PortalEntity {
  id: number;
  x: number;
  levelNumber: number;
  paletteIndex: number;
  speedMultiplier: number;
  triggered: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vrot: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

interface WorldBanner {
  title: string;
  subtitle: string;
  color: string;
  life: number;
  maxLife: number;
}

const CUBE_SIZE = 38;
const GROUND_Y = 420;
const GRAVITY = 2650;
const JUMP_VELOCITY = -820;
const PAD_VELOCITY = -1140;
const BASE_SPEED = 415;
const PIXELS_PER_METER = 48;
const PORTAL_INTERVAL_METERS = 250;

function formatLevelLabel(levelNumber: number, palette: LevelPalette): string {
  const overdrive = levelNumber > LEVEL_PALETTES.length ? ' · OVERDRIVE' : '';
  return `NIVEL ${levelNumber} - ${palette.name.toUpperCase()}${overdrive}`;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  phase,
  skin,
  runKey,
  reviveSignal,
  onScoreChange,
  onCoinCollected,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  const skinRef = useRef<SkinDefinition>(skin);
  const callbacksRef = useRef({ onScoreChange, onCoinCollected, onGameOver });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  useEffect(() => {
    callbacksRef.current = { onScoreChange, onCoinCollected, onGameOver };
  }, [onScoreChange, onCoinCollected, onGameOver]);

  const inputHeldRef = useRef(false);
  const jumpBufferRef = useRef(0);

  const engineRef = useRef({
    worldX: 0,
    playerY: GROUND_Y - CUBE_SIZE,
    playerVy: 0,
    playerRot: 0,
    onGround: true,
    coyoteTimer: 0,
    speedMultiplier: 1.0,
    levelNumber: 1,
    paletteIndex: 0,
    spawnLevelNumber: 1,
    spawnPaletteIndex: 0,
    nextPortalMeters: PORTAL_INTERVAL_METERS,
    spawnCursorX: 740,
    spaceVoidStarted: false,
    spaceLastPlatY: GROUND_Y - 56,
    nextEntityId: 1,
    runCoins: 0,
    lastReportedMeters: -1,
    invulnTimer: 0,
    shakeTimer: 0,
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    dead: false,
    spikes: [] as SpikeEntity[],
    platforms: [] as PlatformEntity[],
    jumpPads: [] as JumpPadEntity[],
    ceilingDecors: [] as CeilingDecorEntity[],
    pitRanges: [] as PitRange[],
    coins: [] as CoinEntity[],
    portals: [] as PortalEntity[],
    particles: [] as Particle[],
    trail: [] as TrailPoint[],
    banner: null as WorldBanner | null,
    starOffsets: Array.from({ length: 48 }, (_, i) => ({
      x: (i * 197) % 1600,
      y: 35 + ((i * 89) % 340),
      size: (i % 3) + 1,
      speed: 0.12 + (i % 4) * 0.07,
    })),
  });

  // Reset world on new run
  useEffect(() => {
    const s = engineRef.current;
    s.worldX = 0;
    s.playerY = GROUND_Y - CUBE_SIZE;
    s.playerVy = 0;
    s.playerRot = 0;
    s.onGround = true;
    s.coyoteTimer = 0;
    s.speedMultiplier = 1.0;
    s.levelNumber = 1;
    s.paletteIndex = 0;
    s.spawnLevelNumber = 1;
    s.spawnPaletteIndex = 0;
    s.nextPortalMeters = PORTAL_INTERVAL_METERS;
    s.spawnCursorX = 760;
    s.spaceVoidStarted = false;
    s.spaceLastPlatY = GROUND_Y - 56;
    s.runCoins = 0;
    s.lastReportedMeters = 0;
    s.invulnTimer = 0;
    s.shakeTimer = 0;
    s.flashAlpha = 0;
    s.dead = false;
    s.spikes = [];
    s.platforms = [];
    s.jumpPads = [];
    s.ceilingDecors = [];
    s.pitRanges = [];
    s.coins = [];
    s.portals = [];
    s.particles = [];
    s.trail = [];
    s.banner = {
      title: 'NIVEL 1 - CIUDAD NEÓN',
      subtitle: 'Rascacielos digitales',
      color: LEVEL_PALETTES[0].accent,
      life: 2.0,
      maxLife: 2.0,
    };
    inputHeldRef.current = false;
    jumpBufferRef.current = 0;

    synthAudio.setSpeedMultiplier(1.0);
    callbacksRef.current.onScoreChange(0, 1.0, 'Nivel 1 · Ciudad Neón');
  }, [runKey]);

  // Immediate Revive handler when reviveSignal increments
  useEffect(() => {
    if (reviveSignal === 0) return;
    const s = engineRef.current;
    const playerWorldX = s.worldX;

    // Clear hazards in a generous safety corridor around and ahead of player
    s.spikes = s.spikes.filter((sp) => sp.x < playerWorldX - 80 || sp.x > playerWorldX + 440);
    s.jumpPads = s.jumpPads.filter((jp) => jp.x < playerWorldX - 80 || jp.x > playerWorldX + 440);

    // Check if player is currently over a pit or in space_station void
    const overPit = s.pitRanges.some(
      (pit) => playerWorldX + CUBE_SIZE > pit.startX - 40 && playerWorldX < pit.endX + 40
    );

    if (overPit || LEVEL_PALETTES[s.paletteIndex].biome === 'space_station') {
      // Spawn a safe rescue platform right beneath the player bridging forward cleanly
      s.platforms = s.platforms.filter(
        (pl) => pl.x + pl.w < playerWorldX - 80 || pl.x > playerWorldX + 360
      );
      s.platforms.push({
        id: s.nextEntityId++,
        x: playerWorldX - 70,
        y: GROUND_Y,
        w: 360,
        h: 30,
        paletteIndex: s.paletteIndex,
      });
    } else {
      s.platforms = s.platforms.filter(
        (pl) => pl.x + pl.w < playerWorldX - 80 || pl.x > playerWorldX + 440
      );
    }

    s.playerY = GROUND_Y - CUBE_SIZE;
    s.playerVy = 0;
    s.playerRot = 0;
    s.onGround = true;
    s.dead = false;
    s.invulnTimer = 1.45;
    s.shakeTimer = 0;
    s.flashAlpha = 0.45;
    s.flashColor = '#00F5D4';
    s.banner = {
      title: 'REVIVIDO · ¡SIGUE CORRIENDO!',
      subtitle: 'Escudo temporal activo',
      color: '#00F5D4',
      life: 1.6,
      maxLife: 1.6,
    };
    inputHeldRef.current = false;
    jumpBufferRef.current = 0;
  }, [reviveSignal]);

  // Keyboard controls (Space / ArrowUp / W)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (phaseRef.current === 'PLAYING') {
          e.preventDefault();
          if (!e.repeat) {
            jumpBufferRef.current = 0.1;
          }
          inputHeldRef.current = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputHeldRef.current = false;
      }
    };

    const onBlur = () => {
      inputHeldRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main 60 FPS requestAnimationFrame Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (
      x: number,
      y: number,
      count: number,
      color: string,
      speedMin: number,
      speedMax: number,
      gravity = 700,
      sizeBase = 5
    ) => {
      const s = engineRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        const maxLife = 0.35 + Math.random() * 0.45;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: sizeBase * (0.6 + Math.random() * 0.8),
          color,
          alpha: 1,
          life: maxLife,
          maxLife,
          gravity,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
        });
      }
    };

    const spawnChunk = () => {
      const s = engineRef.current;
      const currentMeters = s.spawnCursorX / PIXELS_PER_METER;
      const loopCycle = Math.floor((s.spawnLevelNumber - 1) / LEVEL_PALETTES.length);
      const speedScale = 1 + (s.speedMultiplier - 1) * 0.58;
      const pIdx = s.spawnPaletteIndex;
      const biome = LEVEL_PALETTES[pIdx].biome;
      const portalWorldX = s.nextPortalMeters * PIXELS_PER_METER;

      // Spawn transition portal every 250m
      if (currentMeters >= s.nextPortalMeters - 4) {
        const nextLevel = s.spawnLevelNumber + 1;
        const nextPalette = (nextLevel - 1) % LEVEL_PALETTES.length;
        const nextSpeed = Math.min(1.72, 1 + (nextLevel - 1) * 0.11);
        const px = Math.max(s.spawnCursorX + 90, portalWorldX);

        s.portals.push({
          id: s.nextEntityId++,
          x: px,
          levelNumber: nextLevel,
          paletteIndex: nextPalette,
          speedMultiplier: nextSpeed,
          triggered: false,
        });

        s.spawnLevelNumber = nextLevel;
        s.spawnPaletteIndex = nextPalette;
        s.nextPortalMeters += PORTAL_INTERVAL_METERS;
        s.spaceVoidStarted = false;
        s.spaceLastPlatY = GROUND_Y - 56;
        // Leave clean landing runway past the portal
        s.spawnCursorX = px + 280;
        return;
      }

      // If close to the next portal, leave clean runway before the portal
      if (s.spawnCursorX > portalWorldX - 240) {
        s.spawnCursorX = portalWorldX;
        return;
      }

      const x0 = s.spawnCursorX;
      const gapBase = 230 * speedScale;
      const roll = Math.random();

      // ============================================================
      // NIVEL 1: CIUDAD NEÓN (rascacielos, plataformas metálicas, pinchos simples)
      // ============================================================
      if (biome === 'neon_city') {
        if (roll < 0.34) {
          // Single or tight double neon spike
          const count = loopCycle > 0 && Math.random() < 0.5 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            s.spikes.push({ id: s.nextEntityId++, x: x0 + i * 34, y: GROUND_Y, w: 36, h: 38, paletteIndex: pIdx });
          }
          s.coins.push({
            id: s.nextEntityId++,
            x: x0 + (count * 34) / 2,
            y: GROUND_Y - 108,
            r: 13,
            collected: false,
            bobOffset: Math.random() * Math.PI * 2,
          });
          s.spawnCursorX += gapBase + count * 34 + 75;
        } else if (roll < 0.72) {
          // Metallic floating cyber platform
          const platW = 175 + Math.floor(Math.random() * 65);
          const platY = GROUND_Y - (84 + Math.floor(Math.random() * 20));
          s.platforms.push({ id: s.nextEntityId++, x: x0, y: platY, w: platW, h: 28, paletteIndex: pIdx });
          for (let c = 0; c < 3; c++) {
            s.coins.push({
              id: s.nextEntityId++,
              x: x0 + 38 + c * 46,
              y: platY - 34,
              r: 13,
              collected: false,
              bobOffset: c * 0.6,
            });
          }
          if (loopCycle > 0) {
            s.spikes.push({
              id: s.nextEntityId++,
              x: x0 + platW + 120 * speedScale,
              y: GROUND_Y,
              w: 36,
              h: 38,
              paletteIndex: pIdx,
            });
            s.spawnCursorX += platW + gapBase + 165;
          } else {
            s.spawnCursorX += platW + gapBase + 60;
          }
        } else {
          // Neon jump pad + high metallic platform
          s.jumpPads.push({ id: s.nextEntityId++, x: x0, y: GROUND_Y, w: 44, h: 14, triggered: false, paletteIndex: pIdx });
          const hpX = x0 + 180 * speedScale;
          const hpY = GROUND_Y - 165;
          const hpW = 180;
          s.platforms.push({ id: s.nextEntityId++, x: hpX, y: hpY, w: hpW, h: 28, paletteIndex: pIdx });
          for (let i = 0; i < 2; i++) {
            s.spikes.push({ id: s.nextEntityId++, x: x0 + 88 + i * 34, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });
          }
          s.coins.push({ id: s.nextEntityId++, x: hpX + hpW * 0.5, y: hpY - 36, r: 13, collected: false, bobOffset: 0.4 });
          s.spawnCursorX = hpX + hpW + gapBase + 75;
        }
        return;
      }

      // ============================================================
      // NIVEL 2: TEMPLO ANTIGUO (pinchos dobles, ladrillos con musgo, escaleras ascendentes)
      // ============================================================
      if (biome === 'ancient_temple') {
        if (roll < 0.34) {
          // Double spike stone trap
          const count = loopCycle > 0 && Math.random() < 0.45 ? 3 : 2;
          for (let i = 0; i < count; i++) {
            s.spikes.push({ id: s.nextEntityId++, x: x0 + i * 34, y: GROUND_Y, w: 34, h: 38, paletteIndex: pIdx });
          }
          s.coins.push({
            id: s.nextEntityId++,
            x: x0 + (count * 34) / 2,
            y: GROUND_Y - 118,
            r: 13,
            collected: false,
            bobOffset: 0.2,
          });
          s.spawnCursorX += gapBase + count * 34 + 90;
        } else if (roll < 0.76) {
          // Ascending stone block staircase (3 steps!)
          const stepGap = 92 * speedScale;
          const p1W = 110;
          const p2W = 115;
          const p3W = 135;
          const y1 = GROUND_Y - 72;
          const y2 = GROUND_Y - 138;
          const y3 = GROUND_Y - 202;

          const x1 = x0;
          const x2 = x1 + p1W + stepGap;
          const x3 = x2 + p2W + stepGap;

          s.platforms.push({ id: s.nextEntityId++, x: x1, y: y1, w: p1W, h: 28, paletteIndex: pIdx });
          s.platforms.push({ id: s.nextEntityId++, x: x2, y: y2, w: p2W, h: 28, paletteIndex: pIdx });
          s.platforms.push({ id: s.nextEntityId++, x: x3, y: y3, w: p3W, h: 28, paletteIndex: pIdx });

          // Double spike traps on floor under the temple staircase
          s.spikes.push({ id: s.nextEntityId++, x: x1 + p1W + 20, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });
          s.spikes.push({ id: s.nextEntityId++, x: x1 + p1W + 54, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });
          s.spikes.push({ id: s.nextEntityId++, x: x2 + p2W + 25, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });

          s.coins.push(
            { id: s.nextEntityId++, x: x2 + p2W * 0.5, y: y2 - 34, r: 13, collected: false, bobOffset: 0.3 },
            { id: s.nextEntityId++, x: x3 + p3W * 0.5, y: y3 - 34, r: 13, collected: false, bobOffset: 0.9 }
          );
          s.spawnCursorX = x3 + p3W + gapBase + 95;
        } else {
          // Temple stone bridge with double spike underneath & after
          const platW = 210;
          const platY = GROUND_Y - 96;
          s.platforms.push({ id: s.nextEntityId++, x: x0, y: platY, w: platW, h: 30, paletteIndex: pIdx });
          s.spikes.push({ id: s.nextEntityId++, x: x0 + 85, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });
          s.spikes.push({ id: s.nextEntityId++, x: x0 + 119, y: GROUND_Y, w: 34, h: 36, paletteIndex: pIdx });
          s.coins.push(
            { id: s.nextEntityId++, x: x0 + 60, y: platY - 34, r: 13, collected: false, bobOffset: 0 },
            { id: s.nextEntityId++, x: x0 + 145, y: platY - 34, r: 13, collected: false, bobOffset: 0.8 }
          );
          s.spawnCursorX = x0 + platW + gapBase + 90;
        }
        return;
      }

      // ============================================================
      // NIVEL 3: FÁBRICA INDUSTRIAL (huecos amplios, vigas de acero, trampolines de vapor)
      // ============================================================
      if (biome === 'industrial_factory') {
        if (roll < 0.38) {
          // Wide pit in the factory floor bridged by a steel girder or clean leap
          const pitW = Math.min(205, 145 * speedScale);
          if (x0 + pitW < portalWorldX - 260) {
            s.pitRanges.push({ id: s.nextEntityId++, startX: x0, endX: x0 + pitW });
            s.coins.push({
              id: s.nextEntityId++,
              x: x0 + pitW * 0.5,
              y: GROUND_Y - 88,
              r: 13,
              collected: false,
              bobOffset: 0.5,
            });
            s.spawnCursorX = x0 + pitW + gapBase * 0.85;
          } else {
            s.spikes.push({ id: s.nextEntityId++, x: x0, y: GROUND_Y, w: 36, h: 38, paletteIndex: pIdx });
            s.spawnCursorX = x0 + gapBase + 80;
          }
        } else if (roll < 0.72) {
          // Steam trampoline launching over a huge industrial pit onto a steel I-beam girder
          const pitStart = x0 + 62;
          const pitEnd = x0 + 365 * speedScale;
          if (pitEnd < portalWorldX - 240) {
            s.jumpPads.push({ id: s.nextEntityId++, x: x0, y: GROUND_Y, w: 46, h: 14, triggered: false, paletteIndex: pIdx });
            s.pitRanges.push({ id: s.nextEntityId++, startX: pitStart, endX: pitEnd });
            const beamX = x0 + 165 * speedScale;
            const beamY = GROUND_Y - 156;
            const beamW = 195;
            s.platforms.push({ id: s.nextEntityId++, x: beamX, y: beamY, w: beamW, h: 28, paletteIndex: pIdx });
            s.coins.push(
              { id: s.nextEntityId++, x: x0 + 100, y: GROUND_Y - 180, r: 13, collected: false, bobOffset: 0 },
              { id: s.nextEntityId++, x: beamX + beamW * 0.5, y: beamY - 36, r: 13, collected: false, bobOffset: 1.0 }
            );
            s.spawnCursorX = Math.max(pitEnd, beamX + beamW) + gapBase * 0.9;
          } else {
            s.spawnCursorX = x0 + gapBase;
          }
        } else {
          // Twin steel girder sequence over wide pit
          const pitStart = x0 + 35;
          const pitEnd = x0 + 440 * speedScale;
          if (pitEnd < portalWorldX - 240) {
            s.pitRanges.push({ id: s.nextEntityId++, startX: pitStart, endX: pitEnd });
            const b1X = x0 + 25;
            const b1W = 155;
            const b2X = b1X + b1W + 110 * speedScale;
            const b2W = 165;
            s.platforms.push({ id: s.nextEntityId++, x: b1X, y: GROUND_Y - 76, w: b1W, h: 28, paletteIndex: pIdx });
            s.platforms.push({ id: s.nextEntityId++, x: b2X, y: GROUND_Y - 122, w: b2W, h: 28, paletteIndex: pIdx });
            s.coins.push(
              { id: s.nextEntityId++, x: b1X + b1W * 0.5, y: GROUND_Y - 110, r: 13, collected: false, bobOffset: 0.2 },
              { id: s.nextEntityId++, x: b2X + b2W * 0.5, y: GROUND_Y - 156, r: 13, collected: false, bobOffset: 0.8 }
            );
            s.spawnCursorX = Math.max(pitEnd, b2X + b2W) + gapBase * 0.85;
          } else {
            s.spawnCursorX = x0 + gapBase;
          }
        }
        return;
      }

      // ============================================================
      // NIVEL 4: CAVERNA DE CRISTAL (estalactitas techo, cristales suelo, zigzag, saltos cortos rápidos)
      // ============================================================
      if (biome === 'crystal_cavern') {
        // Spawn hanging ceiling stalactites cleanly above the play lane
        s.ceilingDecors.push({
          id: s.nextEntityId++,
          x: x0 + 40,
          w: 38 + Math.random() * 26,
          h: 65 + Math.random() * 55,
          paletteIndex: pIdx,
        });

        if (roll < 0.44) {
          // Rapid sequence of short-hop glowing crystals!
          const hopCount = loopCycle > 0 ? 4 : 3;
          const hopSpacing = 175 * speedScale;
          for (let i = 0; i < hopCount; i++) {
            const sx = x0 + i * hopSpacing;
            s.spikes.push({
              id: s.nextEntityId++,
              x: sx,
              y: GROUND_Y,
              w: 36,
              h: 36,
              paletteIndex: pIdx,
            });
            if (i % 2 === 0) {
              s.coins.push({
                id: s.nextEntityId++,
                x: sx + 18,
                y: GROUND_Y - 96,
                r: 13,
                collected: false,
                bobOffset: i * 0.5,
              });
            }
          }
          s.spawnCursorX = x0 + hopCount * hopSpacing + gapBase * 0.65;
        } else if (roll < 0.85) {
          // Zigzag floating crystal platforms (low -> high -> low -> high)
          const pW = 120;
          const pGap = 92 * speedScale;
          const heights = [GROUND_Y - 76, GROUND_Y - 150, GROUND_Y - 88, GROUND_Y - 162];
          let cursor = x0;
          for (let i = 0; i < heights.length; i++) {
            s.platforms.push({
              id: s.nextEntityId++,
              x: cursor,
              y: heights[i],
              w: pW,
              h: 26,
              paletteIndex: pIdx,
            });
            // Crystal hazards on the cavern floor beneath
            if (i > 0) {
              s.spikes.push({
                id: s.nextEntityId++,
                x: cursor - 35,
                y: GROUND_Y,
                w: 36,
                h: 38,
                paletteIndex: pIdx,
              });
            }
            if (i % 2 === 1) {
              s.coins.push({
                id: s.nextEntityId++,
                x: cursor + pW * 0.5,
                y: heights[i] - 34,
                r: 13,
                collected: false,
                bobOffset: i * 0.7,
              });
            }
            cursor += pW + pGap;
          }
          s.spawnCursorX = cursor + gapBase * 0.75;
        } else {
          // Crystal cluster + jump pad over dense crystal bed
          s.jumpPads.push({ id: s.nextEntityId++, x: x0, y: GROUND_Y, w: 44, h: 14, triggered: false, paletteIndex: pIdx });
          for (let i = 0; i < 4; i++) {
            s.spikes.push({ id: s.nextEntityId++, x: x0 + 75 + i * 36, y: GROUND_Y, w: 36, h: 38, paletteIndex: pIdx });
          }
          const cpX = x0 + 205 * speedScale;
          s.platforms.push({ id: s.nextEntityId++, x: cpX, y: GROUND_Y - 168, w: 165, h: 26, paletteIndex: pIdx });
          s.coins.push({ id: s.nextEntityId++, x: cpX + 82, y: GROUND_Y - 204, r: 13, collected: false, bobOffset: 0.3 });
          s.spawnCursorX = cpX + 165 + gapBase * 0.8;
        }
        return;
      }

      // ============================================================
      // NIVEL 5: ESTACIÓN ESPACIAL (sin suelo continuo, plataformas de energía flotante)
      // ============================================================
      if (biome === 'space_station') {
        if (!s.spaceVoidStarted) {
          // Open space void from right after entry dock until 190px before next portal
          s.spaceVoidStarted = true;
          const voidStart = x0 + 40;
          const voidEnd = portalWorldX - 190;
          if (voidEnd > voidStart + 120) {
            s.pitRanges.push({
              id: s.nextEntityId++,
              startX: voidStart,
              endX: voidEnd,
            });
          }
          // Guaranteed first energy platform reachable right from the entry dock edge!
          const firstW = 185;
          const firstY = GROUND_Y - 58;
          s.platforms.push({
            id: s.nextEntityId++,
            x: x0 + 95,
            y: firstY,
            w: firstW,
            h: 26,
            paletteIndex: pIdx,
          });
          s.coins.push({
            id: s.nextEntityId++,
            x: x0 + 95 + firstW * 0.5,
            y: firstY - 34,
            r: 13,
            collected: false,
            bobOffset: 0.1,
          });
          s.spaceLastPlatY = firstY;
          s.spawnCursorX = x0 + 95 + firstW;
          return;
        }

        // Chain floating energy platforms across the space void
        const maxGap = Math.min(205, 138 * speedScale);
        const gap = 115 + Math.random() * (maxGap - 115);
        const nextX = x0 + gap;

        // If approaching the exit dock before the next portal, place a stepping platform leading back down cleanly
        if (nextX > portalWorldX - 310) {
          const exitW = 145;
          if (nextX < portalWorldX - 205) {
            s.platforms.push({
              id: s.nextEntityId++,
              x: nextX,
              y: GROUND_Y - 46,
              w: exitW,
              h: 26,
              paletteIndex: pIdx,
            });
          }
          s.spawnCursorX = portalWorldX - 180;
          return;
        }

        const useEnergyPad = roll < 0.25 && s.spaceLastPlatY > GROUND_Y - 120;
        if (useEnergyPad) {
          // Place an energy jump pad at the tail of a small deck launching to a high orbital platform
          const padPlatW = 120;
          const padPlatY = GROUND_Y - 52;
          s.platforms.push({
            id: s.nextEntityId++,
            x: nextX,
            y: padPlatY,
            w: padPlatW,
            h: 26,
            paletteIndex: pIdx,
          });
          s.jumpPads.push({
            id: s.nextEntityId++,
            x: nextX + padPlatW - 50,
            y: padPlatY,
            w: 42,
            h: 14,
            triggered: false,
            paletteIndex: pIdx,
          });
          const highX = nextX + padPlatW + 175 * speedScale;
          const highY = GROUND_Y - 182;
          const highW = 195;
          if (highX + highW < portalWorldX - 220) {
            s.platforms.push({
              id: s.nextEntityId++,
              x: highX,
              y: highY,
              w: highW,
              h: 26,
              paletteIndex: pIdx,
            });
            s.coins.push(
              { id: s.nextEntityId++, x: nextX + padPlatW + 75, y: GROUND_Y - 210, r: 13, collected: false, bobOffset: 0 },
              { id: s.nextEntityId++, x: highX + highW * 0.5, y: highY - 36, r: 13, collected: false, bobOffset: 0.7 }
            );
            s.spaceLastPlatY = highY;
            s.spawnCursorX = highX + highW;
          } else {
            s.spaceLastPlatY = padPlatY;
            s.spawnCursorX = nextX + padPlatW;
          }
        } else {
          // Standard reachable floating energy platform step (step up <= 68px, step down <= 95px)
          const deltaY = (Math.random() - 0.5) * 125;
          const nextY = Math.max(GROUND_Y - 168, Math.min(GROUND_Y - 34, s.spaceLastPlatY + deltaY));
          const platW = 155 + Math.floor(Math.random() * 85);

          s.platforms.push({
            id: s.nextEntityId++,
            x: nextX,
            y: nextY,
            w: platW,
            h: 26,
            paletteIndex: pIdx,
          });

          // Optional pylon spike on wide space platforms
          if (platW >= 205 && Math.random() < 0.55) {
            s.spikes.push({
              id: s.nextEntityId++,
              x: nextX + platW * 0.5 - 17,
              y: nextY,
              w: 34,
              h: 34,
              paletteIndex: pIdx,
            });
            s.coins.push({
              id: s.nextEntityId++,
              x: nextX + platW * 0.5,
              y: nextY - 96,
              r: 13,
              collected: false,
              bobOffset: 0.4,
            });
          } else {
            s.coins.push({
              id: s.nextEntityId++,
              x: nextX + platW * 0.5,
              y: nextY - 34,
              r: 13,
              collected: false,
              bobOffset: 0.4,
            });
          }

          s.spaceLastPlatY = nextY;
          s.spawnCursorX = nextX + platW;
        }
      }
    };

    const stepSimulation = (dt: number) => {
      const s = engineRef.current;
      const currentPhase = phaseRef.current;

      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 1.4);
      if (s.banner) {
        s.banner.life -= dt;
        if (s.banner.life <= 0) s.banner = null;
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.alpha = Math.max(0, p.life / p.maxLife);
      }

      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].alpha -= dt * 3.8;
        if (s.trail[i].alpha <= 0) s.trail.splice(i, 1);
      }

      if (currentPhase === 'MENU' || currentPhase === 'SHOP') {
        s.worldX += 140 * dt;
        return;
      }

      if (currentPhase !== 'PLAYING' || s.dead) {
        return;
      }

      if (s.invulnTimer > 0) {
        s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      }

      // Gradual speed progression + portal tier speed
      const metersNow = s.worldX / PIXELS_PER_METER;
      const progressiveBoost = Math.min(0.32, metersNow * 0.00018);
      const effectiveSpeed = BASE_SPEED * (s.speedMultiplier + progressiveBoost);

      const prevPlayerY = s.playerY;
      s.worldX += effectiveSpeed * dt;

      while (s.spawnCursorX < s.worldX + 1500) {
        spawnChunk();
      }

      // Prune passed entities behind camera
      const cullX = s.worldX - 380;
      s.spikes = s.spikes.filter((sp) => sp.x + sp.w > cullX);
      s.platforms = s.platforms.filter((pl) => pl.x + pl.w > cullX);
      s.jumpPads = s.jumpPads.filter((jp) => jp.x + jp.w > cullX);
      s.ceilingDecors = s.ceilingDecors.filter((cd) => cd.x + cd.w > cullX);
      s.pitRanges = s.pitRanges.filter((pit) => pit.endX > cullX);
      s.coins = s.coins.filter((cn) => !cn.collected && cn.x + cn.r > cullX);
      s.portals = s.portals.filter((pt) => pt.x + 80 > cullX);

      // Jump buffer & Coyote time
      if (jumpBufferRef.current > 0) {
        jumpBufferRef.current = Math.max(0, jumpBufferRef.current - dt);
      }
      if (s.onGround) {
        s.coyoteTimer = 0.05;
      } else {
        s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
      }

      const wantsJump = inputHeldRef.current || jumpBufferRef.current > 0;
      if (wantsJump && (s.onGround || s.coyoteTimer > 0)) {
        s.playerVy = JUMP_VELOCITY;
        s.onGround = false;
        s.coyoteTimer = 0;
        jumpBufferRef.current = 0;
        synthAudio.playJump();
        spawnBurst(
          s.worldX + CUBE_SIZE * 0.3,
          s.playerY + CUBE_SIZE,
          8,
          skinRef.current.primaryColor,
          60,
          190,
          350,
          4
        );
      }

      s.playerVy += GRAVITY * dt;
      s.playerY += s.playerVy * dt;

      const playerLeft = s.worldX;
      const playerRight = s.worldX + CUBE_SIZE;
      const playerTop = s.playerY;
      const playerBottom = s.playerY + CUBE_SIZE;
      const prevBottom = prevPlayerY + CUBE_SIZE;

      let landedThisFrame = false;

      // Check whether solid ground exists beneath player (outside any pitRange)
      const isFullyOverPit = s.pitRanges.some(
        (pit) => playerLeft > pit.startX + 4 && playerRight < pit.endX - 4
      );

      if (!isFullyOverPit && prevBottom <= GROUND_Y + 14 && playerBottom >= GROUND_Y) {
        s.playerY = GROUND_Y - CUBE_SIZE;
        s.playerVy = 0;
        landedThisFrame = true;
      }

      // Platform collision (land on top, or crash on side wall)
      for (let i = 0; i < s.platforms.length; i++) {
        const pl = s.platforms[i];
        if (playerRight > pl.x + 4 && playerLeft < pl.x + pl.w - 4) {
          if (s.playerVy >= 0 && prevBottom <= pl.y + 14 && playerBottom >= pl.y) {
            s.playerY = pl.y - CUBE_SIZE;
            s.playerVy = 0;
            landedThisFrame = true;
          } else if (
            s.invulnTimer <= 0 &&
            playerBottom > pl.y + 10 &&
            playerTop < pl.y + pl.h - 6 &&
            playerRight > pl.x + 4 &&
            playerLeft < pl.x + 18
          ) {
            triggerCrash();
            return;
          }
        }
      }

      // Fall into pit / deep space void
      if (s.playerY > GROUND_Y + 75) {
        if (s.invulnTimer > 0) {
          // Rescue bounce if invulnerable
          s.playerY = GROUND_Y - CUBE_SIZE;
          s.playerVy = JUMP_VELOCITY * 0.9;
        } else {
          triggerCrash();
          return;
        }
      }

      s.onGround = landedThisFrame;

      if (s.onGround) {
        const nearest90 = Math.round(s.playerRot / (Math.PI / 2)) * (Math.PI / 2);
        s.playerRot += (nearest90 - s.playerRot) * Math.min(1, dt * 24);
        if (Math.random() < 0.45) {
          s.particles.push({
            x: s.worldX + 2,
            y: s.playerY + CUBE_SIZE - 3,
            vx: -120 - Math.random() * 90,
            vy: -20 - Math.random() * 45,
            size: 2.5 + Math.random() * 2.5,
            color: skinRef.current.primaryColor,
            alpha: 0.9,
            life: 0.25,
            maxLife: 0.25,
            gravity: 150,
            rot: 0,
            vrot: 0,
          });
        }
      } else {
        s.playerRot += 6.9 * dt;
      }

      s.trail.push({
        x: s.worldX + CUBE_SIZE / 2,
        y: s.playerY + CUBE_SIZE / 2,
        alpha: 0.48,
      });

      // Jump pads collision
      for (let i = 0; i < s.jumpPads.length; i++) {
        const jp = s.jumpPads[i];
        if (
          !jp.triggered &&
          playerRight > jp.x &&
          playerLeft < jp.x + jp.w &&
          s.playerY + CUBE_SIZE >= jp.y - jp.h - 6 &&
          s.playerY <= jp.y + 4
        ) {
          jp.triggered = true;
          s.playerVy = PAD_VELOCITY;
          s.onGround = false;
          s.coyoteTimer = 0;
          synthAudio.playPadJump();
          spawnBurst(jp.x + jp.w / 2, jp.y - jp.h, 14, '#FFE600', 110, 310, 420, 4.5);
        }
      }

      // Coins collision
      for (let i = 0; i < s.coins.length; i++) {
        const cn = s.coins[i];
        if (cn.collected) continue;
        const cx = s.worldX + CUBE_SIZE / 2;
        const cy = s.playerY + CUBE_SIZE / 2;
        const dx = cx - cn.x;
        const dy = cy - cn.y;
        const hitDist = CUBE_SIZE * 0.55 + cn.r;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          cn.collected = true;
          s.runCoins += 1;
          synthAudio.playCoin();
          spawnBurst(cn.x, cn.y, 12, '#FFD166', 80, 240, 240, 4);
          callbacksRef.current.onCoinCollected(s.runCoins);
        }
      }

      // Portals collision (Level Transition!)
      for (let i = 0; i < s.portals.length; i++) {
        const pt = s.portals[i];
        if (!pt.triggered && s.worldX + CUBE_SIZE / 2 >= pt.x) {
          pt.triggered = true;
          s.levelNumber = pt.levelNumber;
          s.paletteIndex = pt.paletteIndex;
          s.speedMultiplier = pt.speedMultiplier;
          synthAudio.setSpeedMultiplier(pt.speedMultiplier);
          synthAudio.playPortal();
          const newPalette = LEVEL_PALETTES[pt.paletteIndex];
          s.flashAlpha = 0.4;
          s.flashColor = newPalette.accent;
          s.banner = {
            title: formatLevelLabel(pt.levelNumber, newPalette),
            subtitle: `${newPalette.subtitle} · VELOCIDAD x${pt.speedMultiplier.toFixed(2)}`,
            color: newPalette.accent,
            life: 2.5,
            maxLife: 2.5,
          };
          spawnBurst(pt.x, s.playerY + CUBE_SIZE / 2, 24, newPalette.accent, 140, 400, 200, 5);
          const totalMetersNow = Math.floor(s.worldX / PIXELS_PER_METER);
          callbacksRef.current.onScoreChange(
            totalMetersNow,
            s.speedMultiplier + progressiveBoost,
            `Nivel ${s.levelNumber} · ${newPalette.name}`
          );
        }
      }

      // Spikes collision
      if (s.invulnTimer <= 0) {
        const hitboxL = playerLeft + 6;
        const hitboxR = playerRight - 6;
        const hitboxT = s.playerY + 6;
        const hitboxB = s.playerY + CUBE_SIZE - 4;

        for (let i = 0; i < s.spikes.length; i++) {
          const sp = s.spikes[i];
          const spL = sp.x + sp.w * 0.22;
          const spR = sp.x + sp.w * 0.78;
          const spT = sp.y - sp.h * 0.74;
          const spB = sp.y;

          if (hitboxR > spL && hitboxL < spR && hitboxB > spT && hitboxT < spB) {
            triggerCrash();
            return;
          }
        }
      }

      const totalMeters = Math.floor(s.worldX / PIXELS_PER_METER);
      if (totalMeters !== s.lastReportedMeters) {
        s.lastReportedMeters = totalMeters;
        const activePalette = LEVEL_PALETTES[s.paletteIndex];
        callbacksRef.current.onScoreChange(
          totalMeters,
          s.speedMultiplier + progressiveBoost,
          `Nivel ${s.levelNumber} · ${activePalette.name}`
        );
      }
    };

    const triggerCrash = () => {
      const s = engineRef.current;
      if (s.dead) return;
      s.dead = true;
      s.shakeTimer = 0.36;
      s.flashAlpha = 0.5;
      s.flashColor = '#FF0054';
      synthAudio.playExplosion();
      spawnBurst(
        s.worldX + CUBE_SIZE / 2,
        s.playerY + CUBE_SIZE / 2,
        38,
        skinRef.current.primaryColor,
        140,
        540,
        900,
        6
      );
      spawnBurst(
        s.worldX + CUBE_SIZE / 2,
        s.playerY + CUBE_SIZE / 2,
        22,
        '#FFFFFF',
        90,
        420,
        750,
        4
      );
      const finalMeters = Math.floor(s.worldX / PIXELS_PER_METER);
      callbacksRef.current.onGameOver(finalMeters, s.runCoins);
    };

    const drawScene = (nowMs: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const s = engineRef.current;
      const palette: LevelPalette = LEVEL_PALETTES[s.paletteIndex];

      const scaleByHeight = rect.height / 540;
      const scaleByWidth = rect.width / 780;
      const scale = Math.min(scaleByHeight, Math.max(scaleByWidth, scaleByHeight * 0.56));

      const viewW = rect.width / scale;
      const viewH = rect.height / scale;

      const cameraOffsetY = viewH * 0.78 - GROUND_Y;
      const playerScreenX = Math.min(220, viewW * 0.24);
      const cameraX = s.worldX - playerScreenX;

      ctx.save();
      ctx.scale(dpr * scale, dpr * scale);

      if (s.shakeTimer > 0) {
        const mag = (s.shakeTimer / 0.36) * 10;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Draw Biome-Specific Parallax Sky, Buildings, Pyramids, Gears, Stalactites, Planets & Spaceships
      drawBiomeBackground(
        ctx,
        palette,
        s.worldX,
        viewW,
        viewH,
        GROUND_Y + cameraOffsetY,
        nowMs,
        s.starOffsets
      );

      // World-space transform
      ctx.save();
      ctx.translate(-cameraX, cameraOffsetY);

      // Draw Solid Ground Segments (skipping any pitRanges!)
      const groundTop = GROUND_Y;
      const groundHeight = Math.max(220, viewH - cameraOffsetY - groundTop + 60);
      const visibleLeft = cameraX - 40;
      const visibleRight = cameraX + viewW + 40;

      const overlappingPits = s.pitRanges
        .filter((pit) => pit.endX > visibleLeft && pit.startX < visibleRight)
        .sort((a, b) => a.startX - b.startX);

      let cursorSegX = visibleLeft;
      for (let i = 0; i < overlappingPits.length; i++) {
        const pit = overlappingPits[i];
        if (pit.startX > cursorSegX) {
          drawGroundSegment(ctx, palette, cursorSegX, pit.startX, groundTop, groundHeight);
        }
        // Subtle hazard edge glow at pit sides
        ctx.save();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pit.startX, groundTop);
        ctx.lineTo(pit.startX, groundTop + 85);
        ctx.moveTo(pit.endX, groundTop);
        ctx.lineTo(pit.endX, groundTop + 85);
        ctx.stroke();
        ctx.restore();

        cursorSegX = Math.max(cursorSegX, pit.endX);
      }
      if (cursorSegX < visibleRight) {
        drawGroundSegment(ctx, palette, cursorSegX, visibleRight, groundTop, groundHeight);
      }

      // Draw Ceiling Crystal Stalactites in world space (Level 4)
      for (let i = 0; i < s.ceilingDecors.length; i++) {
        const cd = s.ceilingDecors[i];
        const cTop = -cameraOffsetY;
        ctx.save();
        ctx.fillStyle = '#3B0764';
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cd.x, cTop);
        ctx.lineTo(cd.x + cd.w * 0.5, cTop + cd.h);
        ctx.lineTo(cd.x + cd.w, cTop);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw Portals
      for (let i = 0; i < s.portals.length; i++) {
        const pt = s.portals[i];
        const pPalette = LEVEL_PALETTES[pt.paletteIndex];
        const pulse = Math.sin(nowMs * 0.008) * 6;
        ctx.save();
        ctx.shadowColor = pPalette.accent;
        ctx.shadowBlur = 24;
        ctx.strokeStyle = pPalette.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(pt.x, GROUND_Y - 125, 22 + pulse * 0.25, 115, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `${pPalette.accent}33`;
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pt.x, GROUND_Y - 125, 10, 82, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Portal level tag directly above portal ring
        ctx.shadowBlur = 0;
        ctx.font = '700 12px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`NIVEL ${pt.levelNumber}`, pt.x, GROUND_Y - 252);
        ctx.restore();
      }

      // Draw Biome-Textured Platforms
      for (let i = 0; i < s.platforms.length; i++) {
        const pl = s.platforms[i];
        const plPalette = LEVEL_PALETTES[pl.paletteIndex] ?? palette;
        drawBiomePlatform(ctx, plPalette, pl, nowMs);
      }

      // Draw Biome Jump Pads / Steam Trampolines
      for (let i = 0; i < s.jumpPads.length; i++) {
        const jp = s.jumpPads[i];
        const jpPalette = LEVEL_PALETTES[jp.paletteIndex] ?? palette;
        drawBiomeJumpPad(ctx, jpPalette, jp, nowMs);
      }

      // Draw Biome Spikes / Glowing Crystals
      for (let i = 0; i < s.spikes.length; i++) {
        const sp = s.spikes[i];
        const spPalette = LEVEL_PALETTES[sp.paletteIndex] ?? palette;
        drawBiomeSpike(ctx, spPalette, sp);
      }

      // Draw Coins
      for (let i = 0; i < s.coins.length; i++) {
        const cn = s.coins[i];
        if (cn.collected) continue;
        const bob = Math.sin(nowMs * 0.006 + cn.bobOffset) * 4;
        const spinScaleX = 0.55 + Math.abs(Math.cos(nowMs * 0.005 + cn.bobOffset)) * 0.45;
        ctx.save();
        ctx.translate(cn.x, cn.y + bob);
        ctx.scale(spinScaleX, 1);
        ctx.shadowColor = '#FFD166';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#FFD166';
        ctx.strokeStyle = '#FFF3B0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, cn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#B45309';
        ctx.fillRect(-3, -6, 6, 12);
        ctx.restore();
      }

      // Draw Cube Trail
      for (let i = 0; i < s.trail.length; i++) {
        const tr = s.trail[i];
        ctx.save();
        ctx.globalAlpha = tr.alpha * 0.35;
        ctx.fillStyle = skinRef.current.primaryColor;
        const tSize = CUBE_SIZE * (0.45 + tr.alpha * 0.45);
        ctx.fillRect(tr.x - tSize / 2, tr.y - tSize / 2, tSize, tSize);
        ctx.restore();
      }

      // Draw Player Cube
      const drawPhase = phaseRef.current;
      if (!s.dead && (drawPhase === 'PLAYING' || drawPhase === 'MENU' || drawPhase === 'SHOP')) {
        const blinkHidden = s.invulnTimer > 0 && Math.floor(s.invulnTimer * 16) % 2 === 0;
        if (!blinkHidden) {
          ctx.save();
          ctx.translate(s.worldX + CUBE_SIZE / 2, s.playerY + CUBE_SIZE / 2);
          ctx.rotate(s.playerRot);
          drawCubeSkin(ctx, skinRef.current, CUBE_SIZE, true);

          if (s.invulnTimer > 0) {
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, CUBE_SIZE * 0.82, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Draw Particles
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      ctx.restore(); // end world transform

      // Prominent Level Transition Banner in screen space
      if (s.banner && drawPhase === 'PLAYING') {
        const alpha = Math.min(1, s.banner.life / 0.45);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';

        ctx.font = '800 22px Outfit, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = s.banner.color;
        ctx.shadowBlur = 16;
        ctx.fillText(s.banner.title, viewW / 2, viewH * 0.2);

        ctx.shadowBlur = 0;
        ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = s.banner.color;
        ctx.fillText(s.banner.subtitle, viewW / 2, viewH * 0.2 + 22);
        ctx.restore();
      }

      // Screen Flash Overlay
      if (s.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = s.flashAlpha;
        ctx.fillStyle = s.flashColor;
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      stepSimulation(dt);
      drawScene(now);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'PLAYING') return;
    e.preventDefault();
    inputHeldRef.current = true;
    jumpBufferRef.current = 0.1;
  };

  const handlePointerUp = () => {
    inputHeldRef.current = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="canvas-interactive fixed inset-0 w-full h-full block"
    />
  );
};
