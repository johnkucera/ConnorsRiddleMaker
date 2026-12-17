export const keychainCooldown = 10 * 60 * 1000;
export const keychainDropDuration = 5 * 1000;

export const keychainPrizes = {
  token: { label: '1 token', tokens: 1, points: 0 },
  points15: { label: '15 points', tokens: 0, points: 15 },
  points20: { label: '20 points', tokens: 0, points: 20 },
} as const;

type KeychainPrizeId = keyof typeof keychainPrizes;
const prizeIds = Object.keys(keychainPrizes) as KeychainPrizeId[];

export interface KeychainDrop {
  offeredAt: number | null;
  prize: KeychainPrizeId | null;
}

export const emptyKeychainDrop: KeychainDrop = { offeredAt: null, prize: null };

export function readKeychainDrop(value: unknown): KeychainDrop {
  if (!value || typeof value !== 'object') return emptyKeychainDrop;
  const { offeredAt, prize } = value as Partial<KeychainDrop>;
  if (typeof offeredAt !== 'number' || !Number.isSafeInteger(offeredAt) || offeredAt < 0) return emptyKeychainDrop;
  return { offeredAt, prize: prizeIds.find(id => id === prize) ?? null };
}

export function rollKeychainPrize(): KeychainPrizeId {
  return prizeIds[Math.floor(Math.random() * prizeIds.length)];
}
