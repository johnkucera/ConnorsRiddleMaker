export const streakFreezeCost = 50;
export const streakTokenInterval = 100;

export const streakMilestones = [
  { days: 1, kind: 'points', amount: 5 },
  { days: 3, kind: 'points', amount: 15 },
  { days: 7, kind: 'points', amount: 30 },
  { days: 14, kind: 'freeze', amount: 1 },
  { days: 30, kind: 'points', amount: 100 },
  { days: 60, kind: 'points', amount: 200 },
] as const;

export type StreakRewardId = typeof streakMilestones[number]['days'] | 'tokens';

export interface StreakData {
  current: number;
  best: number;
  lastDate: string;
  freezes: number;
  claimedDays: number[];
  claimedTokenMilestones: number;
}

export const emptyStreak: StreakData = {
  current: 0, best: 0, lastDate: '', freezes: 0, claimedDays: [], claimedTokenMilestones: 0,
};

function count(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readStreak(value: unknown): StreakData {
  if (!value || typeof value !== 'object') return emptyStreak;
  const saved = value as Partial<StreakData>;
  const lastDate = typeof saved.lastDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.lastDate)
    && Number.isFinite(Date.parse(saved.lastDate)) ? saved.lastDate : '';
  const current = lastDate ? count(saved.current) : 0;
  const best = Math.max(current, count(saved.best));
  return {
    current,
    best,
    lastDate,
    freezes: count(saved.freezes),
    claimedDays: streakMilestones.filter(({ days }) => Array.isArray(saved.claimedDays) && saved.claimedDays.includes(days)).map(({ days }) => days),
    claimedTokenMilestones: Math.min(count(saved.claimedTokenMilestones), Math.floor(best / streakTokenInterval)),
  };
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function missedDays(streak: StreakData, today: string) {
  if (!streak.current || !streak.lastDate) return 0;
  return Math.max(0, (Date.parse(today) - Date.parse(streak.lastDate)) / 86400000 - 1);
}

export function activeStreak(streak: StreakData, today = localDate()) {
  return missedDays(streak, today) <= streak.freezes ? streak.current : 0;
}

export function playStreakDay(streak: StreakData, today: string): StreakData {
  if (streak.lastDate >= today) return streak;
  const kept = activeStreak(streak, today);
  const current = kept + 1;
  return {
    ...streak, current, best: Math.max(streak.best, current), lastDate: today,
    freezes: kept ? streak.freezes - missedDays(streak, today) : streak.freezes,
  };
}

export function addStreakFreeze(streak: StreakData, today: string): StreakData {
  return { ...streak, current: activeStreak(streak, today), freezes: streak.freezes + 1 };
}

export function claimableStreakTokens(streak: StreakData) {
  return Math.floor(streak.best / streakTokenInterval) - streak.claimedTokenMilestones;
}
