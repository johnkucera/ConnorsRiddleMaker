import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { getItem, setItem } from './storage';

const STORAGE_KEY = 'streak';

interface StreakData {
  current: number;
  lastDate: string; // YYYY-MM-DD
}

const emptyStreak: StreakData = { current: 0, lastDate: '' };
const StreakContext = createContext<{ streak: number; recordToday: () => void } | null>(null);

function formatDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

async function loadStreak(): Promise<StreakData> {
  const stored = await getItem(STORAGE_KEY);
  if (stored) {
    try {
      const data = JSON.parse(stored);
      if (Number.isInteger(data?.current) && data.current >= 0 && typeof data.lastDate === 'string') {
        return data;
      }
    } catch {
      // A malformed saved value can be replaced the next time a riddle is played.
    }
  }
  return emptyStreak;
}

export function StreakProvider({ children }: PropsWithChildren) {
  const [streak, setStreak] = useState(emptyStreak);
  const pending = useRef<Promise<StreakData> | null>(null);

  const getPendingStreak = useCallback(() => {
    pending.current ??= loadStreak();
    return pending.current;
  }, []);

  useEffect(() => {
    void getPendingStreak().then(setStreak);
  }, [getPendingStreak]);

  const recordToday = useCallback(() => {
    const date = new Date();
    const today = formatDate(date);
    date.setDate(date.getDate() - 1);
    const yesterday = formatDate(date);

    pending.current = getPendingStreak().then(async previous => {
      if (previous.lastDate === today) return previous;

      const next = {
        current: previous.lastDate === yesterday ? previous.current + 1 : 1,
        lastDate: today,
      };
      try {
        await setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (error) {
        console.warn('Could not save the riddle streak', error);
        return previous;
      }
      setStreak(next);
      return next;
    });
  }, [getPendingStreak]);

  return (
    <StreakContext.Provider value={{ streak: streak.current, recordToday }}>
      {children}
    </StreakContext.Provider>
  );
}

export function useStreak() {
  const context = useContext(StreakContext);
  if (!context) throw new Error('useStreak requires a StreakProvider');
  return context;
}
