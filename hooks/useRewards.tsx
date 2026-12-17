import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import {
  companionIds, decorationIds, isCompanion, jackpotPoints, prizes, riddlePoints, rollWheelPoints, wheelPrizes,
} from '../constants/Rewards';
import type { CompanionId, DecorationId, PrizeId, ShopPrize } from '../constants/Rewards';
import { challengeInterval, challengeRiddles, challengesById } from '../constants/Challenges';
import { clawGrabCost, clawToyIds, uncollectedClawToys } from '../constants/ClawToys';
import type { ClawToyId } from '../constants/ClawToys';
import type { Riddle } from '../constants/types';
import { matchesRiddleAnswer } from '../utils/riddleAnswers';
import { riddleScoringId } from '../utils/riddleIdentity';
import {
  addStreakFreeze, claimableStreakTokens, emptyStreak, localDate, playStreakDay, readStreak, streakFreezeCost, streakMilestones,
} from '../utils/streaks';
import type { StreakData, StreakRewardId } from '../utils/streaks';
import { addCorrectAnswer, emptyClaw, readClaw } from '../utils/clawProgress';
import type { ClawProgress } from '../utils/clawProgress';
import { emptyKeychainDrop, keychainCooldown, keychainDropDuration, keychainPrizes, readKeychainDrop, rollKeychainPrize } from '../utils/keychainDrops';
import type { KeychainDrop } from '../utils/keychainDrops';
import { getItem, setItem } from './storage';

const STORAGE_KEY = 'riddle-rewards';
const PLAYGROUND_STORAGE_KEY = 'riddle-rewards-playground';

interface Rewards {
  balance: number;
  tokens: number;
  freeSpins: number;
  lastSpin: number | null;
  activeChallengeId: string | null;
  riddlesUntilChallenge: number | null;
  advancedRiddles: string[];
  rewardedRiddles: string[];
  revealedRiddles: string[];
  owned: PrizeId[];
  active: DecorationId;
  companion: CompanionId | null;
  streak: StreakData;
  claw: ClawProgress;
  keychainDrop: KeychainDrop;
}

const initialRewards: Rewards = {
  balance: 0, rewardedRiddles: [], revealedRiddles: [], owned: ['classic'], active: 'classic', companion: null,
  tokens: 0, freeSpins: 0, lastSpin: null, activeChallengeId: null, riddlesUntilChallenge: null, advancedRiddles: [],
  streak: emptyStreak,
  claw: emptyClaw,
  keychainDrop: emptyKeychainDrop,
};
const playgroundStart: Rewards = { ...initialRewards, balance: 3000, tokens: 10, claw: { ...emptyClaw, grabs: 1 } };

type UpdateStatus = 'saved' | 'unchanged' | 'failed';
type ClawGrabResult = { status: 'saved'; toy: ClawToyId } | { status: 'unchanged' | 'failed' };
type GuessResult = { status: 'correct'; points: number } | { status: 'incorrect' | 'failed' };

interface RewardsContextValue {
  rewards: Rewards;
  ready: boolean;
  saveFailed: boolean;
  playground: boolean;
  checkGuess: (riddle: Riddle, guess: string) => Promise<GuessResult>;
  revealWithoutPoints: (riddleId: string) => Promise<boolean>;
  advanceRiddle: (riddleId: string) => Promise<UpdateStatus>;
  finishChallenge: () => Promise<UpdateStatus>;
  spinWheel: (testJackpot?: boolean) => Promise<number | null>;
  resetPlayground: () => Promise<UpdateStatus>;
  equipPrize: (id: PrizeId) => Promise<boolean>;
  hideCompanion: () => Promise<boolean>;
  recordToday: () => Promise<UpdateStatus>;
  claimStreakReward: (id: StreakRewardId) => Promise<UpdateStatus>;
  buyStreakFreeze: () => Promise<UpdateStatus>;
  grabClawToy: () => Promise<ClawGrabResult>;
  buyClawGrab: () => Promise<UpdateStatus>;
  equipClawToy: (id: ClawToyId) => Promise<UpdateStatus>;
  slideKeychain: () => Promise<UpdateStatus>;
  claimKeychainDrop: (offeredAt: number) => Promise<UpdateStatus>;
}

const RewardsContext = createContext<RewardsContextValue | null>(null);

function savedIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string').map(riddleScoringId))] : [];
}

async function loadRewards(storageKey: string, fallback: Rewards): Promise<Rewards> {
  const saved = await getItem(storageKey);

  try {
    const data = saved ? JSON.parse(saved) : null;
    let streak = fallback.streak;
    if (data?.streak) {
      streak = readStreak(data.streak);
    } else if (storageKey === STORAGE_KEY && streak === emptyStreak) {
      const legacy = await getItem('streak');
      if (legacy) {
        try {
          streak = readStreak(JSON.parse(legacy));
        } catch {
          // An invalid old streak should not affect the rest of the wallet.
        }
      }
    }
    if (!data) return streak === fallback.streak ? fallback : { ...fallback, streak };

    const savedPrizes = Array.isArray(data?.owned) ? data.owned : [];
    const owned = [...decorationIds, ...companionIds].filter(id => id === 'classic' || savedPrizes.includes(id));
    return {
      balance: Number.isSafeInteger(data?.balance) && data.balance >= 0 ? data.balance : 0,
      tokens: Number.isSafeInteger(data?.tokens) && data.tokens >= 0 ? data.tokens : 0,
      freeSpins: Number.isSafeInteger(data?.freeSpins) && data.freeSpins >= 0 ? data.freeSpins : 0,
      lastSpin: wheelPrizes.includes(data?.lastSpin) ? data.lastSpin : null,
      activeChallengeId: challengesById.has(data?.activeChallengeId) ? data.activeChallengeId : null,
      riddlesUntilChallenge: Number.isInteger(data?.riddlesUntilChallenge) && data.riddlesUntilChallenge >= 1
        && data.riddlesUntilChallenge <= 20 ? data.riddlesUntilChallenge : null,
      advancedRiddles: savedIds(data?.advancedRiddles),
      rewardedRiddles: savedIds(data?.rewardedRiddles),
      revealedRiddles: savedIds(data?.revealedRiddles),
      owned,
      active: decorationIds.find(id => id === data?.active && owned.includes(id)) ?? 'classic',
      companion: companionIds.find(id => id === data?.companion && owned.includes(id)) ?? null,
      streak,
      claw: data?.claw ? readClaw(data.claw) : fallback.claw,
      keychainDrop: readKeychainDrop(data?.keychainDrop),
    };
  } catch {
    return fallback;
  }
}

export function RewardsProvider({ children, playground = false }: PropsWithChildren<{ playground?: boolean }>) {
  const storageKey = playground ? PLAYGROUND_STORAGE_KEY : STORAGE_KEY;
  const startingRewards = playground ? playgroundStart : initialRewards;
  const [rewards, setRewards] = useState(startingRewards);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const pending = useRef<Promise<Rewards> | null>(null);

  useEffect(() => {
    pending.current ??= loadRewards(storageKey, startingRewards);
    void pending.current.then(data => {
      setRewards(data);
      setReady(true);
    });
  }, [startingRewards, storageKey]);

  function updateRewards(change: (current: Rewards) => Rewards): Promise<UpdateStatus> {
    const update = (pending.current ?? loadRewards(storageKey, startingRewards)).then(async (previous): Promise<{
      data: Rewards;
      status: UpdateStatus;
    }> => {
      async function saveChange(current: Rewards): Promise<{ data: Rewards; status: UpdateStatus }> {
        try {
          const next = change(current);
          if (next === current) {
            if (current !== previous) setRewards(current);
            return { data: current, status: 'unchanged' };
          }
          await setItem(storageKey, JSON.stringify(next));
          setRewards(next);
          setSaveFailed(false);
          return { data: next, status: 'saved' };
        } catch {
          setSaveFailed(true);
          return { data: current, status: 'failed' };
        }
      }

      if (Platform.OS !== 'web') return saveChange(previous);

      // Two browser tabs must read the latest save inside the same reward lock.
      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      const syncAndSave = async () => saveChange(await loadRewards(storageKey, previous));
      try {
        return locks ? await locks.request(storageKey, syncAndSave) : await syncAndSave();
      } catch {
        setSaveFailed(true);
        return { data: previous, status: 'failed' };
      }
    });
    pending.current = update.then(result => result.data);
    return update.then(result => result.status);
  }

  async function checkGuess(riddle: Riddle, guess: string): Promise<GuessResult> {
    const challenge = challengesById.get(riddle.id);
    const id = riddleScoringId(riddle.id);
    const correct = matchesRiddleAnswer(guess, challenge ?? riddle, Boolean(challenge));
    if (!correct && challenge) return { status: 'incorrect' };

    const points = challenge ? 0 : riddlePoints[riddle.difficulty];
    const status = await updateRewards(current => {
      if ((challenge && current.activeChallengeId !== id)
        || current.rewardedRiddles.includes(id) || current.revealedRiddles.includes(id)) {
        return current;
      }
      if (!correct) {
        return current.claw.correctInRow === 0 ? current : { ...current, claw: { ...current.claw, correctInRow: 0 } };
      }
      return {
        ...current,
        balance: current.balance + points,
        tokens: current.tokens + (challenge ? 1 : 0),
        rewardedRiddles: [...current.rewardedRiddles, id],
        claw: challenge ? current.claw : addCorrectAnswer(current.claw),
      };
    });
    if (status === 'failed') return { status };
    if (!correct) return { status: 'incorrect' };
    return { status: 'correct', points: status === 'saved' ? points : 0 };
  }

  async function revealWithoutPoints(riddleId: string): Promise<boolean> {
    const id = riddleScoringId(riddleId);
    const status = await updateRewards(current => {
      if (current.revealedRiddles.includes(id) || current.rewardedRiddles.includes(id)) return current;
      return {
        ...current,
        revealedRiddles: [...current.revealedRiddles, id],
        claw: challengesById.has(riddleId) ? current.claw : { ...current.claw, correctInRow: 0 },
      };
    });
    return status !== 'failed';
  }

  function advanceRiddle(riddleId: string) {
    const id = riddleScoringId(riddleId);
    return updateRewards(current => {
      if (current.activeChallengeId || current.advancedRiddles.includes(id)) return current;
      const remaining = (current.riddlesUntilChallenge ?? challengeInterval()) - 1;
      const advancedRiddles = [...current.advancedRiddles, id];
      if (remaining > 0) return { ...current, advancedRiddles, riddlesUntilChallenge: remaining };

      const available = challengeRiddles.filter(riddle => !current.rewardedRiddles.includes(riddle.id)
        && !current.revealedRiddles.includes(riddle.id));
      const challenge = available[Math.floor(Math.random() * available.length)];
      return {
        ...current, advancedRiddles, activeChallengeId: challenge?.id ?? null, riddlesUntilChallenge: challengeInterval(),
      };
    });
  }

  function finishChallenge() {
    return updateRewards(current => {
      const id = current.activeChallengeId;
      if (!id || (!current.rewardedRiddles.includes(id) && !current.revealedRiddles.includes(id))) return current;
      return { ...current, activeChallengeId: null };
    });
  }

  async function spinWheel(testJackpot = false): Promise<number | null> {
    let points: number | null = null;
    const status = await updateRewards(current => {
      const useFreeSpin = current.freeSpins > 0;
      if (!useFreeSpin && current.tokens === 0) return current;

      points = playground && testJackpot ? jackpotPoints : rollWheelPoints();
      return {
        ...current,
        tokens: current.tokens - (useFreeSpin ? 0 : 1),
        freeSpins: current.freeSpins - (useFreeSpin ? 1 : 0) + (points === jackpotPoints ? 1 : 0),
        balance: current.balance + points,
        lastSpin: points,
      };
    });
    return status === 'saved' ? points : null;
  }

  function resetPlayground() {
    if (!playground) return Promise.resolve<UpdateStatus>('unchanged');
    return updateRewards(() => playgroundStart);
  }

  async function equipPrize(id: PrizeId): Promise<boolean> {
    const status = await updateRewards(current => {
      if (current.active === id || current.companion === id) return current;
      const equipment = isCompanion(id) ? { companion: id } : { active: id };
      if (current.owned.includes(id)) return { ...current, ...equipment };

      const prize: ShopPrize = prizes[id];
      const wallet = prize.currency === 'tokens' ? 'tokens' : 'balance';
      if (current[wallet] < prize.cost) return current;

      return {
        ...current,
        [wallet]: current[wallet] - prize.cost,
        owned: [...current.owned, id],
        ...equipment,
      };
    });
    return status === 'saved';
  }

  async function hideCompanion(): Promise<boolean> {
    const status = await updateRewards(current => current.companion ? { ...current, companion: null } : current);
    return status === 'saved';
  }

  function recordToday() {
    const today = localDate();
    return updateRewards(current => {
      const streak = playStreakDay(current.streak, today);
      return streak === current.streak ? current : { ...current, streak };
    });
  }

  function claimStreakReward(id: StreakRewardId) {
    const today = localDate();
    return updateRewards(current => {
      const { streak } = current;
      if (id === 'tokens') {
        const tokens = claimableStreakTokens(streak);
        if (tokens <= 0) return current;
        return {
          ...current, tokens: current.tokens + tokens,
          streak: { ...streak, claimedTokenMilestones: streak.claimedTokenMilestones + tokens },
        };
      }

      const reward = streakMilestones.find(item => item.days === id);
      if (!reward || streak.best < id || streak.claimedDays.includes(id)) return current;
      const nextStreak = reward.kind === 'freeze' ? addStreakFreeze(streak, today) : streak;
      return {
        ...current,
        balance: current.balance + (reward.kind === 'points' ? reward.amount : 0),
        streak: {
          ...nextStreak,
          claimedDays: [...streak.claimedDays, id],
        },
      };
    });
  }

  function buyStreakFreeze() {
    const today = localDate();
    return updateRewards(current => current.balance >= streakFreezeCost ? {
      ...current, balance: current.balance - streakFreezeCost, streak: addStreakFreeze(current.streak, today),
    } : current);
  }

  async function grabClawToy(): Promise<ClawGrabResult> {
    let toy: ClawToyId | undefined;
    const status = await updateRewards(current => {
      const { claw } = current;
      if (claw.grabs === 0) return current;
      const available = uncollectedClawToys(claw.toys);
      toy = available[Math.floor(Math.random() * available.length)];
      if (!toy) return current;
      return { ...current, claw: { ...claw, grabs: claw.grabs - 1, toys: [...claw.toys, toy], helper: toy } };
    });
    if (status === 'saved' && toy) return { status, toy };
    return { status: status === 'failed' ? 'failed' : 'unchanged' };
  }

  function buyClawGrab() {
    return updateRewards(current => {
      const { claw } = current;
      if (current.tokens < clawGrabCost || claw.grabs + claw.toys.length >= clawToyIds.length) return current;
      return { ...current, tokens: current.tokens - clawGrabCost, claw: { ...claw, grabs: claw.grabs + 1 } };
    });
  }

  function equipClawToy(id: ClawToyId) {
    return updateRewards(current => {
      const { claw } = current;
      if (!claw.toys.includes(id)) return current;
      const helper = claw.helper === id ? null : id;
      return { ...current, claw: { ...claw, helper } };
    });
  }

  function slideKeychain() {
    return updateRewards(current => {
      const { offeredAt } = current.keychainDrop;
      const now = Date.now();
      if (!current.companion || (offeredAt !== null && now < offeredAt + keychainCooldown)) return current;
      return { ...current, keychainDrop: { offeredAt: now, prize: rollKeychainPrize() } };
    });
  }

  function claimKeychainDrop(offeredAt: number) {
    return updateRewards(current => {
      const drop = current.keychainDrop;
      if (!current.companion || !drop.prize || drop.offeredAt !== offeredAt || Date.now() >= offeredAt + keychainDropDuration) {
        return current;
      }
      const { points, tokens } = keychainPrizes[drop.prize];
      return {
        ...current,
        balance: current.balance + points,
        tokens: current.tokens + tokens,
        keychainDrop: { ...drop, prize: null },
      };
    });
  }

  return (
    <RewardsContext.Provider value={{
      rewards, ready, saveFailed, playground, checkGuess, revealWithoutPoints, equipPrize, hideCompanion,
      advanceRiddle, finishChallenge, spinWheel, resetPlayground,
      recordToday, claimStreakReward, buyStreakFreeze, grabClawToy, buyClawGrab, equipClawToy,
      slideKeychain, claimKeychainDrop,
    }}>
      {children}
    </RewardsContext.Provider>
  );
}

export function useRewards() {
  const context = useContext(RewardsContext);
  if (!context) throw new Error('useRewards requires a RewardsProvider');
  return context;
}
