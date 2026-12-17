import type { Difficulty } from './types';

export const riddlePoints: Record<Difficulty, number> = { easy: 5, medium: 10, tricky: 15 };

export interface ShopPrize {
  name: string;
  cost: number;
  emoji: string;
  background: string;
  accent: string | null;
  description: string;
  rare?: boolean;
  currency?: 'tokens';
}

export interface CompanionPrize extends ShopPrize {
  reaction: string;
  sound: 'squeak' | 'chirps' | 'bark' | 'chime' | 'croak' | 'peep' | 'splash' | 'meow';
  motion: 'bounce' | 'hop' | 'wiggle' | 'flutter' | 'waddle' | 'stretch';
}

export const decorations = {
  classic: {
    name: 'Classic',
    cost: 0,
    emoji: '❓',
    background: '#FFFFFF',
    accent: null,
    description: 'The original question-mark card.',
  },
  ocean: {
    name: 'Ocean',
    cost: 15,
    emoji: '🌊',
    background: '#E6F8FA',
    accent: '#155E75',
    description: 'A rolling wave and a deep blue border.',
  },
  sunset: {
    name: 'Sunset',
    cost: 30,
    emoji: '🌅',
    background: '#FFF0D9',
    accent: '#9A3412',
    description: 'A warm sky and a sunset badge.',
  },
  space: {
    name: 'Space',
    cost: 45,
    emoji: '🪐',
    background: '#EFE8FF',
    accent: '#4C1D95',
    description: 'A ringed planet and a purple border.',
  },
  crystal: {
    name: 'Crystal Frame',
    cost: 200,
    emoji: '💎',
    background: '#DDF9F3',
    accent: '#115E59',
    description: 'A sparkling gem on a mint-green card.',
  },
  rainbow: {
    name: 'Rainbow Frame',
    cost: 350,
    emoji: '🌈',
    background: '#FFF0F8',
    accent: '#9D174D',
    description: 'A rainbow on a rosy card with a berry border.',
  },
  crown: {
    name: 'Golden Crown',
    cost: 1000,
    emoji: '👑',
    background: '#FEF3C7',
    accent: '#92400E',
    description: 'A golden frame and a crown for your riddle cards.',
    rare: true,
  },
  startrail: {
    name: 'Startrail Frame', cost: 2, currency: 'tokens', emoji: '🌠',
    background: '#E6EDFF', accent: '#3730A3',
    description: 'A shooting star and an indigo border for your riddles.',
  },
} satisfies Record<string, ShopPrize>;

export const companions = {
  teddy: {
    name: 'Teddy Bear',
    cost: 300,
    emoji: '🧸',
    background: '#FFF0D9',
    accent: '#92400E',
    description: 'Tap for a happy bounce, a heart, and a toy squeak.',
    reaction: '💛',
    sound: 'squeak',
    motion: 'bounce',
  },
  bunny: {
    name: 'Pocket Bunny',
    cost: 500,
    emoji: '🐰',
    background: '#FFF0F8',
    accent: '#9D174D',
    description: 'A bunny that hops and chirps when you tap it.',
    reaction: 'Hop!',
    sound: 'chirps',
    motion: 'hop',
  },
  puppy: {
    name: 'Starlight Puppy',
    cost: 1000,
    emoji: '🐶',
    background: '#EFE8FF',
    accent: '#4C1D95',
    description: 'A rare puppy that wiggles and gives a little “Woof!”',
    reaction: 'Woof!',
    sound: 'bark',
    motion: 'wiggle',
    rare: true,
  },
  moth: {
    name: 'Moon Moth', cost: 3, currency: 'tokens', emoji: '🦋',
    background: '#EDE9FE', accent: '#5B21B6',
    description: 'A little night-flying friend that flutters and chimes when you tap it.',
    reaction: '✨',
    sound: 'chime',
    motion: 'flutter',
  },
  frog: {
    name: 'Puddle Frog', cost: 200, emoji: '🐸',
    background: '#E9FAD8', accent: '#3F6212',
    description: 'A tiny frog that hops twice and says “Ribbit!”',
    reaction: 'Ribbit!', sound: 'croak', motion: 'hop',
  },
  penguin: {
    name: 'Pip the Penguin', cost: 375, emoji: '🐧',
    background: '#E0F2FE', accent: '#075985',
    description: 'A penguin that waddles from side to side and peeps.',
    reaction: 'Peep!', sound: 'peep', motion: 'waddle',
  },
  otter: {
    name: 'Pebble Otter', cost: 450, emoji: '🦦',
    background: '#CCFBF1', accent: '#115E59',
    description: 'An otter that splashes and swings on its ring.',
    reaction: 'Splash!', sound: 'splash', motion: 'wiggle',
  },
  kitten: {
    name: 'Marshmallow Kitten', cost: 1000, emoji: '🐱',
    background: '#FCE7F3', accent: '#9D174D',
    description: 'A rare kitten that stretches and gives a tiny meow.',
    reaction: 'Meow!', sound: 'meow', motion: 'stretch', rare: true,
  },
} satisfies Record<string, CompanionPrize>;

export type DecorationId = keyof typeof decorations;
export type CompanionId = keyof typeof companions;
export type PrizeId = DecorationId | CompanionId;

export const prizes = { ...decorations, ...companions };
export const decorationIds = Object.keys(decorations) as DecorationId[];
export const companionIds = Object.keys(companions) as CompanionId[];
export const tokenPrizeIds: PrizeId[] = ['startrail', 'moth'];
export const wheelPoints = [15, 30, 50, 75, 100, 200] as const;
export const jackpotPoints = 500;
export const jackpotOdds = 50;
export const wheelPrizes = [...wheelPoints, jackpotPoints] as const;

export function rollWheelPoints(random = Math.random) {
  if (random() < 1 / jackpotOdds) return jackpotPoints;
  return wheelPoints[Math.floor(random() * wheelPoints.length)];
}

export function isCompanion(id: PrizeId): id is CompanionId {
  return Object.prototype.hasOwnProperty.call(companions, id);
}
