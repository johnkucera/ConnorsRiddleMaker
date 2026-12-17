import { clawGoal, clawToyIds } from '../constants/ClawToys';
import type { ClawToyId } from '../constants/ClawToys';

export interface ClawProgress {
  correctInRow: number;
  grabs: number;
  toys: ClawToyId[];
  helper: ClawToyId | null;
}

export const emptyClaw: ClawProgress = { correctInRow: 0, grabs: 0, toys: [], helper: null };

export function readClaw(value: unknown): ClawProgress {
  if (!value || typeof value !== 'object') return emptyClaw;
  const { correctInRow, grabs, toys, helper } = value as Partial<ClawProgress>;
  const owned = Array.isArray(toys) ? clawToyIds.filter(id => toys.includes(id)) : [];
  return {
    correctInRow: typeof correctInRow === 'number' && Number.isSafeInteger(correctInRow) && correctInRow >= 0 ? correctInRow : 0,
    grabs: typeof grabs === 'number' && Number.isSafeInteger(grabs) && grabs >= 0 ? Math.min(grabs, clawToyIds.length - owned.length) : 0,
    toys: owned,
    helper: helper && owned.includes(helper) ? helper : null,
  };
}

export function addCorrectAnswer(claw: ClawProgress): ClawProgress {
  const correctInRow = claw.correctInRow + 1;
  const earnedGrab = correctInRow % clawGoal === 0 && claw.grabs + claw.toys.length < clawToyIds.length;
  return { ...claw, correctInRow, grabs: claw.grabs + (earnedGrab ? 1 : 0) };
}
