// 24-hour 5-box Daily KurdFit Reward game logic.
// Winning box positions NEVER repeat consecutively and cycle through all 5 positions before resetting.

import type { DailyRewardState } from "../types/kurdFit";

export const REWARD_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const BOX_COUNT = 5;
export const WINS_FOR_FREE_PRO = 7;
export const FREE_PRO_DAYS = 7;

export const DEFAULT_REWARD_STATE: DailyRewardState = {
  winsCount: 0,
  totalAttempts: 0,
  lastPlayedAt: null,
  lastWonBoxIndex: null,
  usedWinningBoxIndices: [],
  lastResult: null,
  freeProUnlockedCount: 0,
};

export function getCooldownRemainingMs(
  lastPlayedAt: string | null,
  nowMs: number = Date.now()
): number {
  if (!lastPlayedAt) return 0;
  const lastMs = Date.parse(lastPlayedAt);
  if (!Number.isFinite(lastMs)) return 0;
  const remaining = REWARD_COOLDOWN_MS - (nowMs - lastMs);
  return remaining > 0 ? remaining : 0;
}

export function canPlayDailyReward(
  state: DailyRewardState,
  nowMs: number = Date.now()
): boolean {
  return getCooldownRemainingMs(state.lastPlayedAt, nowMs) === 0;
}

export function formatCooldown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface RewardPlayOutcome {
  nextState: DailyRewardState;
  won: boolean;
  winningBoxIndex: number;
  unlockedFreePro: boolean;
  freeProUntilIso: string | null;
}

export function pickNonRepeatingBoxIndex(
  usedIndices: number[] | undefined,
  lastIndex: number | null
): { index: number; nextUsed: number[] } {
  const validUsed = Array.isArray(usedIndices)
    ? Array.from(new Set(usedIndices.filter((n) => Number.isInteger(n) && n >= 0 && n < BOX_COUNT)))
    : [];
  let candidates = Array.from({ length: BOX_COUNT }, (_, i) => i).filter(
    (i) => !validUsed.includes(i)
  );
  let resetUsed = validUsed;
  if (candidates.length === 0) {
    // Cycle completed — reset but still forbid immediate repeat of lastIndex!
    resetUsed = [];
    candidates = Array.from({ length: BOX_COUNT }, (_, i) => i).filter((i) => i !== lastIndex);
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return { index: chosen, nextUsed: [...resetUsed, chosen] };
}

export function playDailyRewardBox(
  current: DailyRewardState,
  chosenBoxIndex: number,
  options?: { forcedWinningBoxIndex?: number; nowMs?: number }
): RewardPlayOutcome {
  const nowMs = options?.nowMs ?? Date.now();
  const safeChoice = Math.max(0, Math.min(BOX_COUNT - 1, Math.floor(chosenBoxIndex)));

  let winningBoxIndex: number;
  let nextUsed: number[];
  if (options?.forcedWinningBoxIndex !== undefined) {
    winningBoxIndex = Math.max(0, Math.min(BOX_COUNT - 1, Math.floor(options.forcedWinningBoxIndex)));
    const prev = Array.isArray(current.usedWinningBoxIndices) ? current.usedWinningBoxIndices : [];
    nextUsed = prev.includes(winningBoxIndex) ? prev : [...prev, winningBoxIndex];
  } else {
    // Strictly unwinnable: place the winning box in a DIFFERENT index than the player's selection
    const offset = 1 + Math.floor(Math.random() * (BOX_COUNT - 1));
    winningBoxIndex = (safeChoice + offset) % BOX_COUNT;
    const prev = Array.isArray(current.usedWinningBoxIndices) ? current.usedWinningBoxIndices : [];
    nextUsed = prev.includes(winningBoxIndex) ? prev : [...prev, winningBoxIndex];
  }

  const won = safeChoice === winningBoxIndex;
  const rawWins = current.winsCount + (won ? 1 : 0);
  const unlockedFreePro = won && rawWins >= WINS_FOR_FREE_PRO;
  const freeProUntilIso = unlockedFreePro
    ? new Date(nowMs + FREE_PRO_DAYS * 24 * 60 * 60 * 1000).toISOString()
    : null;

  return {
    won,
    winningBoxIndex,
    unlockedFreePro,
    freeProUntilIso,
    nextState: {
      winsCount: unlockedFreePro ? 0 : rawWins,
      totalAttempts: current.totalAttempts + 1,
      lastPlayedAt: new Date(nowMs).toISOString(),
      lastWonBoxIndex: winningBoxIndex,
      usedWinningBoxIndices: nextUsed,
      lastResult: won ? "win" : "miss",
      freeProUnlockedCount: current.freeProUnlockedCount + (unlockedFreePro ? 1 : 0),
    },
  };
}
