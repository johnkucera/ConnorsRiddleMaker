export const clawGoal = 25;
export const clawGrabCost = 5;

export const clawToys = {
  seal: { name: 'Bubble Seal', emoji: '🦭', color: '#F9A8D4' },
  dino: { name: 'Jelly Dino', emoji: '🦕', color: '#86EFAC' },
  alien: { name: 'Pocket Alien', emoji: '👽', color: '#C4B5FD' },
  octopus: { name: 'Button Octopus', emoji: '🐙', color: '#FDA4AF' },
  panda: { name: 'Bamboo Panda', emoji: '🐼', color: '#93C5FD' },
  unicorn: { name: 'Twinkle Unicorn', emoji: '🦄', color: '#FDE68A' },
  fox: { name: 'Cinnamon Fox', emoji: '🦊', color: '#FDBA74' },
  koala: { name: 'Cloud Koala', emoji: '🐨', color: '#C7D2FE' },
  hedgehog: { name: 'Muffin Hedgehog', emoji: '🦔', color: '#FDCBB0' },
  duck: { name: 'Waffle Duck', emoji: '🐥', color: '#FDE68A' },
  sloth: { name: 'Sleepy Sloth', emoji: '🦥', color: '#E9D5FF' },
  turtle: { name: 'Mossy Turtle', emoji: '🐢', color: '#BBF7D0' },
  giraffe: { name: 'Sprinkle Giraffe', emoji: '🦒', color: '#FED7AA' },
  raccoon: { name: 'Bandit Raccoon', emoji: '🦝', color: '#BFDBFE' },
  penguin: { name: 'Snowball Penguin', emoji: '🐧', color: '#BAE6FD' },
  frog: { name: 'Jellybean Frog', emoji: '🐸', color: '#D9F99D' },
} as const;

export type ClawToyId = keyof typeof clawToys;
export const clawToyIds = Object.keys(clawToys) as ClawToyId[];

export function uncollectedClawToys(owned: ClawToyId[]) {
  return clawToyIds.filter(id => !owned.includes(id));
}
