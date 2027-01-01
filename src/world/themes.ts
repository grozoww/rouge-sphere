import type { PlanetId } from '../core/types';
import type { RoomPlan } from './rooms';

/** Edge of a pool: r * (1 + a2 sin(2t+p2) + a3 sin(3t+p3) + a5 sin(5t+p5)). The ground shader uses the same formula. */
export type PoolShape = readonly [a2: number, a3: number, a5: number];

export interface Theme {
  layout: {
    /** Square metres of planet per prop. */
    areaPerProp: number;
    /** Weight of each PROP_IDS entry, in the same order. */
    propWeights: readonly number[];
    scale: readonly [number, number];
    pools: readonly [number, number];
    poolRadius: readonly [number, number];
    poolShape: PoolShape;
    /** A planet of rooms and corridors instead of open ground. */
    rooms?: RoomPlan;
  };
  light: {
    sun: string; sunIntensity: number;
    sky: string; ground: string; hemiIntensity: number;
    rim: string; rimIntensity: number;
  };
  /** `strength` 0..1: how much of the horizon the fog hides. */
  fog: { color: string; strength: number };
  sky: { deep: string; nebulaA: string; nebulaB: string; atmosphere: string; /** metres */ atmosphereHeight: number; aurora: number };
  moons: readonly { color: string; dark: string; size: number; ring?: string }[];
  /** Colours for the pools and the glowing veins of the ground. */
  glow: { vein: string; poolDeep: string; poolMid: string; poolHot: string; scorch: string };
  clutter: readonly { kind: ClutterKind; count: number; colors: readonly string[]; scale: readonly [number, number]; glow?: string; clump: number }[];
  ambient: { color: string; color2: string; count: number; size: number; rise: number; wind: number; wobble: number; additive: boolean; twinkle: number };
  dust: string;
}
export type ClutterKind = 'tuft' | 'cap' | 'pebble' | 'shard' | 'slab' | 'mound';

export const THEMES: Record<PlanetId, Theme> = {
  mossara: {
    layout: { areaPerProp: 88, propWeights: [3, 3, 2, 2.4], scale: [0.85, 1.45], pools: [7, 9], poolRadius: [2, 3.3], poolShape: [0.14, 0.1, 0.04] },
    light: { sun: '#ffe2ae', sunIntensity: 3.1, sky: '#7fd8c4', ground: '#1d2a1a', hemiIntensity: 1.15, rim: '#38ffc0', rimIntensity: 1.1 },
    fog: { color: '#2a5a48', strength: 0.75 },
    sky: { deep: '#04100f', nebulaA: '#0d4640', nebulaB: '#6a3a88', atmosphere: '#6dffb0', atmosphereHeight: 2.6, aurora: 0 },
    moons: [
      { color: '#d8a878', dark: '#4a2a3a', size: 46, ring: '#e8cfa0' }, { color: '#8fd0c0', dark: '#1c3a44', size: 17 },
      { color: '#c78fd8', dark: '#3a1f50', size: 24 }, { color: '#e8e0c0', dark: '#50483a', size: 9 },
      { color: '#7aa0e0', dark: '#1a2450', size: 30 }, { color: '#e0907a', dark: '#4a2020', size: 12 },
    ],
    glow: { vein: '#22e8b0', poolDeep: '#1c4a08', poolMid: '#6fc414', poolHot: '#e4ff5a', scorch: '#101a08' },
    clutter: [
      { kind: 'tuft', count: 6500, colors: ['#3f9a55', '#56ab4a', '#2f8562', '#7ab044'], scale: [0.55, 1.2], clump: 0.85 },
      { kind: 'cap', count: 700, colors: ['#1fd8b0', '#38b8e8', '#c060e8'], scale: [0.5, 1.2], glow: '#ffffff', clump: 0.85 },
      { kind: 'pebble', count: 500, colors: ['#3a4238', '#2c332e', '#4a4a3a'], scale: [0.5, 1.3], clump: 0.4 },
    ],
    ambient: { color: '#b8ff9a', color2: '#5affd8', count: 1300, size: 0.11, rise: 0.25, wind: 0.5, wobble: 0.6, additive: true, twinkle: 0.7 },
    dust: '#5f7a55',
  },
  ruinara: {
    layout: {
      areaPerProp: 290, propWeights: [3, 1.5, 1.7, 1.7, 2.4, 0, 0, 0], scale: [0.85, 1.3], pools: [6, 8], poolRadius: [1.8, 2.8], poolShape: [0.1, 0.07, 0.04],
      rooms: { count: 34, squares: 4, hall: 6, door: 5, walls: [5, 5, 6], pillar: 7 },
    },
    light: { sun: '#ffd08a', sunIntensity: 3.3, sky: '#9ad8c0', ground: '#3a2c1a', hemiIntensity: 1.15, rim: '#ffc45a', rimIntensity: 1.2 },
    fog: { color: '#5a5a30', strength: 0.7 },
    sky: { deep: '#0c0c14', nebulaA: '#4a3a1c', nebulaB: '#1a5a54', atmosphere: '#ffd27a', atmosphereHeight: 2.5, aurora: 0 },
    moons: [
      { color: '#e8b070', dark: '#4a2420', size: 50 }, { color: '#6ad0b0', dark: '#143a3a', size: 18, ring: '#f0e0a8' },
      { color: '#c89ae0', dark: '#3a1f50', size: 22 }, { color: '#f0e8c8', dark: '#5a5038', size: 10 },
      { color: '#8ab0d8', dark: '#1c2c50', size: 28 }, { color: '#d87a5a', dark: '#4a1c1c', size: 13 },
    ],
    glow: { vein: '#2ee6c0', poolDeep: '#4a2c0a', poolMid: '#b07a28', poolHot: '#ffe29a', scorch: '#2a2010' },
    clutter: [
      { kind: 'tuft', count: 9500, colors: ['#6f9a3a', '#8aa83e', '#4f8a44', '#a8a84a'], scale: [0.5, 1.15], clump: 0.9 },
      { kind: 'slab', count: 1500, colors: ['#8a8672', '#6c6a5a', '#a8a286'], scale: [0.4, 1.1], clump: 0.7 },
      { kind: 'pebble', count: 700, colors: ['#8a8672', '#5c5a4c', '#9c967c'], scale: [0.5, 1.3], clump: 0.5 },
    ],
    ambient: { color: '#ffe08a', color2: '#8affd0', count: 1200, size: 0.1, rise: 0.3, wind: 0.5, wobble: 0.7, additive: true, twinkle: 0.8 },
    dust: '#8a8260',
  },
  cindral: {
    layout: { areaPerProp: 98, propWeights: [3.2, 1.6, 1.5, 2.6], scale: [0.85, 1.55], pools: [8, 10], poolRadius: [2, 3.5], poolShape: [0.16, 0.09, 0.05] },
    light: { sun: '#ffc49a', sunIntensity: 3.3, sky: '#a8809c', ground: '#5a1e0a', hemiIntensity: 1.25, rim: '#ff5a22', rimIntensity: 1.6 },
    fog: { color: '#4a1c16', strength: 0.7 },
    sky: { deep: '#0c0508', nebulaA: '#6a1c14', nebulaB: '#3a1848', atmosphere: '#ff7a3c', atmosphereHeight: 2.2, aurora: 0 },
    moons: [
      { color: '#c8583a', dark: '#2a0c10', size: 52 }, { color: '#a89a98', dark: '#2a2024', size: 13 },
      { color: '#e8a050', dark: '#4a1c10', size: 25, ring: '#c87848' }, { color: '#7a6a80', dark: '#1c1424', size: 20 },
      { color: '#d8c8b8', dark: '#40302c', size: 8 }, { color: '#904048', dark: '#200a14', size: 32 },
    ],
    glow: { vein: '#ff4a10', poolDeep: '#7a0f02', poolMid: '#ff4a08', poolHot: '#ffd65a', scorch: '#060304' },
    clutter: [
      { kind: 'slab', count: 2000, colors: ['#2a262c', '#1c1a20', '#38303a', '#33262a'], scale: [0.5, 1.6], clump: 0.6 },
      { kind: 'pebble', count: 1500, colors: ['#3a343a', '#242026', '#4a3a3a'], scale: [0.5, 1.4], clump: 0.5 },
      { kind: 'shard', count: 420, colors: ['#ff5a1a', '#ff8a2a', '#d83a10'], scale: [0.35, 0.8], glow: '#ffffff', clump: 0.9 },
    ],
    ambient: { color: '#ff9a3a', color2: '#ff4a18', count: 1700, size: 0.1, rise: 1.7, wind: 0.8, wobble: 0.9, additive: true, twinkle: 1 },
    dust: '#6a5a58',
  },
  glacius: {
    layout: { areaPerProp: 105, propWeights: [2.8, 2.6, 2, 2.2], scale: [0.85, 1.6], pools: [8, 10], poolRadius: [2.1, 3.6], poolShape: [0.24, 0.1, 0.07] },
    light: { sun: '#dcecff', sunIntensity: 2.7, sky: '#8fc4ff', ground: '#1c2450', hemiIntensity: 1.2, rim: '#9a7aff', rimIntensity: 1.5 },
    fog: { color: '#2c4a7a', strength: 0.6 },
    sky: { deep: '#03061a', nebulaA: '#163a7a', nebulaB: '#3c2280', atmosphere: '#7fd4ff', atmosphereHeight: 2.4, aurora: 1 },
    moons: [
      { color: '#b8d8f0', dark: '#1c2c58', size: 40, ring: '#a8c8f8' }, { color: '#e8f0ff', dark: '#404c70', size: 15 },
      { color: '#8a7ae0', dark: '#1c1450', size: 27 }, { color: '#60c8d0', dark: '#0c3048', size: 10 },
      { color: '#d0a8d8', dark: '#3a2450', size: 20 }, { color: '#6090d8', dark: '#101c48', size: 34 },
    ],
    glow: { vein: '#58c8ff', poolDeep: '#04285a', poolMid: '#14c4e8', poolHot: '#d0fbff', scorch: '#6f9cc0' },
    clutter: [
      { kind: 'shard', count: 1900, colors: ['#6fb4e0', '#5a8fd0', '#8a8ae0', '#8cc8e8'], scale: [0.4, 1.25], clump: 0.85 },
      { kind: 'mound', count: 800, colors: ['#5f7c9c', '#557494', '#6d8aa8'], scale: [0.4, 1.2], clump: 0.6 },
      { kind: 'pebble', count: 700, colors: ['#3a4c6a', '#2c3a58', '#4c6080'], scale: [0.5, 1.3], clump: 0.4 },
    ],
    ambient: { color: '#e8f4ff', color2: '#a8d0ff', count: 2600, size: 0.1, rise: -1.3, wind: 1.6, wobble: 0.5, additive: false, twinkle: 0.15 },
    dust: '#b8d0e4',
  },
  arkholm: {
    layout: {
      areaPerProp: 270, propWeights: [1.6, 2.4, 2, 1.8, 0, 0, 0], scale: [0.9, 1.2], pools: [7, 9], poolRadius: [1.8, 2.9], poolShape: [0.08, 0.05, 0.03],
      rooms: { count: 36, squares: 4, hall: 6, door: 5, walls: [4, 4, 5], pillar: 6 },
    },
    light: { sun: '#c4ceff', sunIntensity: 2.9, sky: '#8f9ae0', ground: '#3a2030', hemiIntensity: 1.35, rim: '#b06cff', rimIntensity: 1.4 },
    fog: { color: '#2c2650', strength: 0.65 },
    sky: { deep: '#070714', nebulaA: '#3a1a4e', nebulaB: '#14285a', atmosphere: '#9a7cff', atmosphereHeight: 2.4, aurora: 0 },
    moons: [
      { color: '#e8e4f8', dark: '#3a3660', size: 54 }, { color: '#c85a7a', dark: '#3a1028', size: 20 },
      { color: '#7a8ad8', dark: '#1a2050', size: 26, ring: '#d8c8ff' }, { color: '#f0c890', dark: '#5a3820', size: 11 },
      { color: '#9a7ac8', dark: '#281a48', size: 30 }, { color: '#8ac8d8', dark: '#1c3a50', size: 13 },
    ],
    glow: { vein: '#a070ff', poolDeep: '#1c0a3e', poolMid: '#6a2cd0', poolHot: '#d8a8ff', scorch: '#14101c' },
    clutter: [
      { kind: 'tuft', count: 7000, colors: ['#3a6a58', '#4a7a5c', '#35586a', '#5a7a4a'], scale: [0.45, 1.0], clump: 0.92 },
      { kind: 'slab', count: 1100, colors: ['#6a7189', '#4c526a', '#8a90a8'], scale: [0.35, 0.9], clump: 0.75 },
      { kind: 'pebble', count: 900, colors: ['#6a7189', '#3f445a', '#7f86a0'], scale: [0.5, 1.2], clump: 0.5 },
    ],
    ambient: { color: '#ffb060', color2: '#b890ff', count: 1100, size: 0.1, rise: 0.5, wind: 0.5, wobble: 0.6, additive: true, twinkle: 0.8 },
    dust: '#6a6a88',
  },
  yulheim: {
    layout: { areaPerProp: 82, propWeights: [5, 0.8, 1.3, 1.1], scale: [0.85, 1.4], pools: [6, 8], poolRadius: [1.9, 3], poolShape: [0.12, 0.08, 0.05] },
    light: { sun: '#ffe0c4', sunIntensity: 2.3, sky: '#a8c0f4', ground: '#40406e', hemiIntensity: 1.15, rim: '#ff8fb0', rimIntensity: 1.3 },
    fog: { color: '#3c3f7c', strength: 0.6 },
    sky: { deep: '#070a26', nebulaA: '#22307e', nebulaB: '#7a3a78', atmosphere: '#ffa8c4', atmosphereHeight: 2.6, aurora: 1 },
    moons: [
      { color: '#fff2d8', dark: '#5a5078', size: 48 }, { color: '#e07a7a', dark: '#4a1c34', size: 16, ring: '#ffe0c8' },
      { color: '#a8c0f0', dark: '#28305c', size: 24 }, { color: '#8fd8b8', dark: '#1c4048', size: 11 },
      { color: '#d8b0e0', dark: '#40285c', size: 19 }, { color: '#f0c890', dark: '#503048', size: 30 },
    ],
    glow: { vein: '#ffc86a', poolDeep: '#2a0f06', poolMid: '#7a3a18', poolHot: '#ffd9a0', scorch: '#4a2a1c' },
    clutter: [
      { kind: 'mound', count: 1500, colors: ['#d4deee', '#c6d4ea', '#e0e8f4'], scale: [0.4, 1.5], clump: 0.6 },
      { kind: 'tuft', count: 1100, colors: ['#8a7a5c', '#9c8258', '#6c6a5a'], scale: [0.4, 0.8], clump: 0.9 },
      { kind: 'pebble', count: 320, colors: ['#6a7088', '#585c78', '#7c8298'], scale: [0.5, 1.4], clump: 0.6 },
      { kind: 'cap', count: 260, colors: ['#ff4a4a', '#ffc23a', '#3ad0ff', '#4ae878'], scale: [0.35, 0.6], glow: '#ffffff', clump: 0.9 },
    ],
    ambient: { color: '#ffffff', color2: '#cfdcff', count: 2400, size: 0.11, rise: -1, wind: 0.9, wobble: 0.8, additive: false, twinkle: 0.1 },
    dust: '#dfe8f6',
  },
};
