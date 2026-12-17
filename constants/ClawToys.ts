export const clawGoal = 25;
export const clawGrabCost = 5;

export const clawToys = {
  seal: { name: 'Bubble Seal', emoji: '🦭', color: '#F9A8D4' },
  dino: { name: 'Jelly Dino', emoji: '🦕', color: '#86EFAC' },
  alien: { name: 'Pocket Alien', emoji: '👽', color: '#C4B5FD' },
  octopus: { name: 'Button Octopus', emoji: '🐙', color: '#FDA4AF' },
  panda: { name: 'Bamboo Panda', emoji: '🐼', color: '#93C5FD' },
  unicorn: { name: 'Twinkle Unicorn', emoji: '🦄', color: '#FDE68A' },
} as const;

export type ClawToyId = keyof typeof clawToys;
export const clawToyIds = Object.keys(clawToys) as ClawToyId[];
